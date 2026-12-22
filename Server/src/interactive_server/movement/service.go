// Package movement 是 interactive_server 的权威地图移动模块。
//
// 客户端只提交方向和序号；这里决定每一步位移、碰撞、输入速率和所有权。
// 位置记录存放在共享的 player_presence 集合，多个 interactive_server 实例
// 通过对 epoch + revision 的条件写实现单写者栅栏；actor_server 只读该位置。
package movement

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"math"
	"strings"
	"sync"
	"time"

	pb "mixture/proto/mutual_pb/pb"
	core "mixture/src/movement"
)

const (
	// DefaultLeaseTTL 用于观测实例是否还活跃；接管成功与否以 epoch CAS 为准。
	DefaultLeaseTTL = 15 * time.Second
	// DefaultWorldTTL 是任务机关（桥/摊位）的无通知刷新间隔。游戏命令完成后
	// 客户端调用 C2SMoveSync 可立即强制刷新，不必等 TTL。
	DefaultWorldTTL = 250 * time.Millisecond
	maxClaimRetries = 8
)

// SessionKey 与 actor_server 相同：gateway ID + gateway 分配的会话 ID。
type SessionKey struct {
	GateID    int
	SessionID uint32
}

type sessionBinding struct {
	PlayerID       string
	Slot           uint32
	SaveKey        string
	Epoch          uint64
	EnterRequestID string
}

type worldEntry struct {
	scene core.SceneState
	atMs  int64
}

// Service 在模块 goroutine 内串行执行；mu 允许单测直接并发调用并明确内存可见性。
// 跨实例的正确性来自 PresenceStore 的条件写，而不是这把进程内锁。
type Service struct {
	mu        sync.Mutex
	gameMap   *core.Map
	store     core.PresenceStore
	directory core.Directory
	ownerID   string
	now       func() time.Time
	leaseTTL  time.Duration
	worldTTL  time.Duration
	sessions  map[SessionKey]sessionBinding
	worlds    map[string]worldEntry
}

// NewService 组装一个可测试的移动服务。ownerID 必须在并发运行的实例间唯一。
func NewService(gameMap *core.Map, store core.PresenceStore, directory core.Directory, ownerID string, now func() time.Time) *Service {
	if now == nil {
		now = time.Now
	}
	return &Service{
		gameMap: gameMap, store: store, directory: directory,
		ownerID: ownerID, now: now, leaseTTL: DefaultLeaseTTL, worldTTL: DefaultWorldTTL,
		sessions: make(map[SessionKey]sessionBinding), worlds: make(map[string]worldEntry),
	}
}

// NewMongoService 使用运行时 Mongo 客户端和从客户端烘焙的地图。
func NewMongoService(ownerID string) (*Service, error) {
	gameMap, err := core.DefaultMap()
	if err != nil {
		return nil, err
	}
	return NewService(gameMap, core.MongoPresenceStore{}, core.MongoDirectory{}, ownerID, time.Now), nil
}

func saveKey(playerID string, slot uint32) string {
	return fmt.Sprintf("%s:%d", playerID, slot)
}

func tokenHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// validToken 与 actor_server/game 的 token 约束完全相同，避免两个入口对身份格式解释不一致。
func validToken(token string) bool {
	if len(token) < 16 || len(token) > 128 {
		return false
	}
	for i := 0; i < len(token); i++ {
		c := token[i]
		ok := (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
			c == '-' || c == '_' || c == '.' || c == '~'
		if !ok {
			return false
		}
	}
	return true
}

func validRequestID(id string) bool {
	return id != "" && len(id) <= 128 && strings.TrimSpace(id) != ""
}

func fail(resp *pb.S2CMoveState, code pb.MoveCode, message string) *pb.S2CMoveState {
	resp.Code = code
	resp.Message = message
	return resp
}

func (s *Service) newState(requestID string, nowMs int64) *pb.S2CMoveState {
	return &pb.S2CMoveState{
		RequestId:    requestID,
		MapId:        s.gameMap.ID,
		MapVersion:   s.gameMap.Version,
		ServerTimeMs: nowMs,
		MaxElapsedMs: uint32(s.gameMap.Timings.MaxElapsedMS),
	}
}

func (s *Service) fillPosition(resp *pb.S2CMoveState, playerID string, slot uint32, doc *core.Presence, nowMs int64) {
	resp.PlayerId = playerID
	resp.Slot = slot
	resp.Epoch = doc.Epoch
	resp.MapId = doc.MapID
	resp.MapVersion = doc.MapVersion
	resp.X, resp.Z, resp.Angle = doc.X, doc.Z, doc.Angle
	resp.LastSeq = doc.LastSeq
	resp.Revision = doc.Revision
	resp.ServerTimeMs = nowMs
}

func (s *Service) leaseUntil(nowMs int64) int64 {
	return nowMs + s.leaseTTL.Milliseconds()
}

var errSnapshotMissing = errors.New("movement: game save snapshot missing")

// sceneFor 读取服务器任务进度并派生动态机关。force=true 会绕过缓存（Sync/Enter）。
func (s *Service) sceneFor(key string, now time.Time, force bool) (core.SceneState, error) {
	nowMs := now.UnixMilli()
	if e, ok := s.worlds[key]; ok && !force {
		if age := nowMs - e.atMs; age >= 0 && age < s.worldTTL.Milliseconds() {
			return e.scene, nil
		}
	}
	snapshot, found, err := s.directory.LoadSaveSnapshot(key)
	if err != nil {
		return core.SceneState{}, fmt.Errorf("movement: load world snapshot: %w", err)
	}
	if !found {
		return core.SceneState{}, errSnapshotMissing
	}
	scene := snapshot.Scene()
	s.worlds[key] = worldEntry{scene: scene, atMs: nowMs}
	return scene, nil
}

// Enter 认证玩家、取得/接管移动所有权并返回权威位置。
//
// 同一存档同时只允许最新一次成功 Enter 的 epoch 写入（last Enter wins）。
// 重试同一会话的同一个 request_id 不会重复接管，因此响应丢失后可安全重试。
func (s *Service) Enter(session SessionKey, req *pb.C2SMoveEnter) *pb.S2CMoveState {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := s.now()
	nowMs := now.UnixMilli()
	resp := s.newState(req.GetRequestId(), nowMs)
	if !validRequestID(req.GetRequestId()) {
		return fail(resp, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "缺少请求编号 request_id")
	}
	slot := req.GetSlot()
	if slot == 0 {
		slot = 1
	}
	if slot != 1 && slot != 2 {
		return fail(resp, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "存档位只能是 1 或 2")
	}

	// 同一连接的相同 Enter 重试：只要仍持有所有权就原样回当前状态，不推进 epoch。
	if bound, ok := s.sessions[session]; ok && bound.EnterRequestID == req.GetRequestId() {
		doc, err := s.store.LoadPresence(bound.SaveKey)
		if err != nil {
			return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取权威位置失败")
		}
		if doc != nil && doc.PlayerID == bound.PlayerID && doc.OwnerID == s.ownerID &&
			doc.Epoch == bound.Epoch && doc.MapID == s.gameMap.ID && doc.MapVersion == s.gameMap.Version {
			s.fillPosition(resp, bound.PlayerID, bound.Slot, doc, nowMs)
			resp.Code = pb.MoveCode_MOVE_CODE_OK
			return resp
		}
		// 这次 Enter 已执行过，但所有权后来被新 Enter 接管/地图升级。不能把迟到的
		// Enter 重发当作新的抢占意图，否则旧连接会意外踢掉新连接；玩家确实要切回时
		// 必须用新的 request_id 发起一次新的 Enter。
		return fail(resp, pb.MoveCode_MOVE_CODE_REPLACED, "该 Enter 已被后续接管或地图更新取代；如需重新取得控制请使用新的 request_id")
	}

	token := strings.TrimSpace(req.GetToken())
	if !validToken(token) {
		return fail(resp, pb.MoveCode_MOVE_CODE_UNAUTHENTICATED, "玩家凭证格式不正确")
	}
	playerID, found, err := s.directory.LookupPlayerID(tokenHash(token))
	if err != nil {
		logError("MoveEnterLookupPlayer", "err", err)
		return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取玩家账号失败")
	}
	if !found {
		return fail(resp, pb.MoveCode_MOVE_CODE_UNAUTHENTICATED, "玩家凭证不存在，请先完成游戏进入")
	}
	key := saveKey(playerID, slot)
	snapshot, found, err := s.directory.LoadSaveSnapshot(key)
	if err != nil {
		logError("MoveEnterLoadSave", "key", key, "err", err)
		return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取游戏存档失败")
	}
	if !found {
		return fail(resp, pb.MoveCode_MOVE_CODE_NOT_FOUND, "游戏存档尚未创建，请先调用 C2SGameEnter")
	}
	scene := snapshot.Scene()
	seed, _ := s.gameMap.Sanitize(core.Position{X: snapshot.X, Z: snapshot.Z, Angle: snapshot.Angle}, scene)

	for attempt := 0; attempt < maxClaimRetries; attempt++ {
		doc, err := s.store.LoadPresence(key)
		if err != nil {
			logError("MoveEnterLoadPresence", "key", key, "err", err)
			return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取权威位置失败")
		}
		if doc == nil {
			fresh := &core.Presence{
				ID: key, PlayerID: playerID, Slot: slot,
				MapID: s.gameMap.ID, MapVersion: s.gameMap.Version,
				X: seed.X, Z: seed.Z, Angle: seed.Angle,
				Epoch: 1, Revision: 1, OwnerID: s.ownerID,
				LastSeq: 0, LastTickMs: nowMs,
				LeaseUntilMs: s.leaseUntil(nowMs), UpdatedAtMs: nowMs,
			}
			if err := s.store.CreatePresence(fresh); err != nil {
				if errors.Is(err, core.ErrPresenceDuplicate) {
					continue
				}
				logError("MoveEnterCreatePresence", "key", key, "err", err)
				return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "创建权威位置失败")
			}
			s.worlds[key] = worldEntry{scene: scene, atMs: nowMs}
			s.sessions[session] = sessionBinding{
				PlayerID: playerID, Slot: slot, SaveKey: key, Epoch: fresh.Epoch, EnterRequestID: req.GetRequestId(),
			}
			s.fillPosition(resp, playerID, slot, fresh, nowMs)
			resp.Code = pb.MoveCode_MOVE_CODE_OK
			return resp
		}
		if doc.PlayerID != playerID || doc.Slot != slot {
			return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "权威位置记录与玩家不匹配")
		}
		next := *doc
		if doc.MapID != s.gameMap.ID || doc.MapVersion != s.gameMap.Version {
			// 地图升级：旧地图坐标不再可信，用 actor_server 保存的出生/合法位置重新净化。
			next.X, next.Z, next.Angle = seed.X, seed.Z, seed.Angle
		} else {
			clean, _ := s.gameMap.Sanitize(core.Position{X: doc.X, Z: doc.Z, Angle: doc.Angle}, scene)
			next.X, next.Z, next.Angle = clean.X, clean.Z, clean.Angle
		}
		next.MapID, next.MapVersion = s.gameMap.ID, s.gameMap.Version
		next.OwnerID = s.ownerID
		next.Epoch = doc.Epoch + 1
		if next.Epoch == 0 {
			next.Epoch = 1
		}
		next.Revision = doc.Revision + 1
		if next.Revision == 0 {
			next.Revision = 1
		}
		next.LastSeq = 0
		next.LastTickMs = nowMs
		next.LeaseUntilMs = s.leaseUntil(nowMs)
		next.UpdatedAtMs = nowMs
		matched, err := s.store.UpdatePresence(&next, doc.Epoch, doc.Revision)
		if err != nil {
			logError("MoveEnterClaim", "key", key, "err", err)
			return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "接管权威位置失败")
		}
		if !matched {
			continue // 另一个 Enter/输入先写了：重读并重新抢占，最后写入的 Enter 获胜。
		}
		s.worlds[key] = worldEntry{scene: scene, atMs: nowMs}
		s.sessions[session] = sessionBinding{
			PlayerID: playerID, Slot: slot, SaveKey: key, Epoch: next.Epoch, EnterRequestID: req.GetRequestId(),
		}
		s.fillPosition(resp, playerID, slot, &next, nowMs)
		resp.Code = pb.MoveCode_MOVE_CODE_OK
		return resp
	}
	return fail(resp, pb.MoveCode_MOVE_CODE_CONFLICT, "移动所有权竞争失败，请重试")
}

// loadOwned 读取当前会话拥有的位置记录并填充 resp 的身份/坐标。
// 返回 nil 时响应已填好错误码，调用方可直接返回 resp。
func (s *Service) loadOwned(resp *pb.S2CMoveState, session SessionKey, epoch uint64) (sessionBinding, *core.Presence) {
	binding, ok := s.sessions[session]
	if !ok {
		fail(resp, pb.MoveCode_MOVE_CODE_NOT_ENTERED, "请先调用 C2SMoveEnter")
		return binding, nil
	}
	if epoch != binding.Epoch {
		fail(resp, pb.MoveCode_MOVE_CODE_REPLACED, "移动会话已被新的 Enter 接管，请重新进入")
		return binding, nil
	}
	doc, err := s.store.LoadPresence(binding.SaveKey)
	if err != nil {
		logError("MoveLoadPresence", "key", binding.SaveKey, "err", err)
		fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取权威位置失败")
		return binding, nil
	}
	if doc == nil {
		fail(resp, pb.MoveCode_MOVE_CODE_NOT_FOUND, "权威位置记录不存在，请重新进入")
		return binding, nil
	}
	s.fillPosition(resp, binding.PlayerID, binding.Slot, doc, resp.GetServerTimeMs())
	if doc.Epoch != binding.Epoch || doc.OwnerID != s.ownerID {
		fail(resp, pb.MoveCode_MOVE_CODE_REPLACED, "移动会话已被新的 Enter 接管，请重新进入")
		return binding, nil
	}
	return binding, doc
}

// Input 结清一个移动意图。seq 必须从 1 连续递增；重发已处理 seq 返回 duplicate=true
// 且不移动、不推进时间。同一输入的位移、序号、时间锚点和位置在同一个 CAS 中提交。
func (s *Service) Input(session SessionKey, req *pb.C2SMoveInput) *pb.S2CMoveState {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := s.now()
	nowMs := now.UnixMilli()
	resp := s.newState(req.GetRequestId(), nowMs)
	binding, doc := s.loadOwned(resp, session, req.GetEpoch())
	if doc == nil {
		return resp
	}
	if req.GetSeq() == 0 {
		return fail(resp, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "输入序号 seq 必须从 1 开始")
	}
	if req.GetMoveX() < -127 || req.GetMoveX() > 127 || req.GetMoveZ() < -127 || req.GetMoveZ() > 127 {
		return fail(resp, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "移动向量必须在 -127..127 之间")
	}
	if doc.MapID != s.gameMap.ID || doc.MapVersion != s.gameMap.Version {
		return fail(resp, pb.MoveCode_MOVE_CODE_REPLACED, "地图已更新，请重新调用 C2SMoveEnter")
	}
	if req.GetSeq() < doc.LastSeq || req.GetSeq() == doc.LastSeq {
		resp.Duplicate = true
		resp.Code = pb.MoveCode_MOVE_CODE_OK
		return resp
	}
	if doc.LastSeq == math.MaxUint64 || req.GetSeq() > doc.LastSeq+1 {
		fail(resp, pb.MoveCode_MOVE_CODE_SEQUENCE_GAP, "输入序号不连续；请从 last_seq+1 继续")
		resp.LastSeq = doc.LastSeq
		return resp
	}
	scene, err := s.sceneFor(binding.SaveKey, now, false)
	if err != nil {
		if errors.Is(err, errSnapshotMissing) {
			return fail(resp, pb.MoveCode_MOVE_CODE_NOT_FOUND, "游戏存档不存在，请重新进入游戏")
		}
		logError("MoveInputLoadScene", "key", binding.SaveKey, "err", err)
		return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取地图状态失败")
	}

	clean, _ := s.gameMap.Sanitize(core.Position{X: doc.X, Z: doc.Z, Angle: doc.Angle}, scene)
	dtMS := nowMs - doc.LastTickMs
	if dtMS < 0 {
		dtMS = 0
	}
	if dtMS > s.gameMap.Timings.MaxElapsedMS {
		dtMS = s.gameMap.Timings.MaxElapsedMS
	}
	nextPos, step := s.gameMap.Step(clean, float64(req.GetMoveX())/127, float64(req.GetMoveZ())/127, float64(dtMS), req.GetRun(), scene)
	if !step.Reset {
		// Sanitize 已经判断过本轮机关下的起点；若它重置了位置，Step 的 Reset 也可能
		// 因 dtMS==0 的早退而丢失，用起点是否变化补上这个标记。
		step.Reset = clean != core.Position{X: doc.X, Z: doc.Z, Angle: doc.Angle}
	}
	next := *doc
	next.X, next.Z, next.Angle = nextPos.X, nextPos.Z, nextPos.Angle
	next.LastSeq = req.GetSeq()
	next.Revision++
	next.LastTickMs = nowMs
	next.UpdatedAtMs = nowMs
	next.LeaseUntilMs = s.leaseUntil(nowMs)
	matched, err := s.store.UpdatePresence(&next, doc.Epoch, doc.Revision)
	if err != nil {
		logError("MoveInputPersist", "key", binding.SaveKey, "err", err)
		return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "保存权威位置失败")
	}
	if !matched {
		latest, lerr := s.store.LoadPresence(binding.SaveKey)
		if lerr == nil && latest != nil && (latest.Epoch != binding.Epoch || latest.OwnerID != s.ownerID) {
			return fail(resp, pb.MoveCode_MOVE_CODE_REPLACED, "移动会话已被新的 Enter 接管，请重新进入")
		}
		return fail(resp, pb.MoveCode_MOVE_CODE_CONFLICT, "权威位置并发更新，本次输入未生效，请重新同步")
	}
	s.fillPosition(resp, binding.PlayerID, binding.Slot, &next, nowMs)
	resp.Code = pb.MoveCode_MOVE_CODE_OK
	resp.Blocked = step.Blocked
	resp.ElapsedMs = uint32(dtMS)
	resp.Reset_ = step.Reset
	return resp
}

// Sync 读取当前位置并强制刷新地图机关。
// 如果任务推进使机关关闭而角色正站在其中，会把角色送回服务器出生点并 CAS 保存。
// 读取不会推进 seq、时间锚点或额外位移。
func (s *Service) Sync(session SessionKey, req *pb.C2SMoveSync) *pb.S2CMoveState {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := s.now()
	nowMs := now.UnixMilli()
	resp := s.newState(req.GetRequestId(), nowMs)
	binding, doc := s.loadOwned(resp, session, req.GetEpoch())
	if doc == nil {
		return resp
	}
	scene, err := s.sceneFor(binding.SaveKey, now, true)
	if err != nil {
		if errors.Is(err, errSnapshotMissing) {
			return fail(resp, pb.MoveCode_MOVE_CODE_NOT_FOUND, "游戏存档不存在，请重新进入游戏")
		}
		return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "读取地图状态失败")
	}
	next := *doc
	clean, reset := s.gameMap.Sanitize(core.Position{X: doc.X, Z: doc.Z, Angle: doc.Angle}, scene)
	if doc.MapID != s.gameMap.ID || doc.MapVersion != s.gameMap.Version {
		// 地图升级但不改变 epoch 的容忍路径：回到固定出生点，客户端看见 reset 后自行校正。
		clean, reset = s.gameMap.Spawn, true
		next.MapID, next.MapVersion = s.gameMap.ID, s.gameMap.Version
	}
	if reset || next.MapID != doc.MapID || next.MapVersion != doc.MapVersion {
		next.X, next.Z, next.Angle = clean.X, clean.Z, clean.Angle
		next.Revision++
		next.UpdatedAtMs = nowMs
		next.LeaseUntilMs = s.leaseUntil(nowMs)
		matched, err := s.store.UpdatePresence(&next, doc.Epoch, doc.Revision)
		if err != nil {
			return fail(resp, pb.MoveCode_MOVE_CODE_INTERNAL, "保存权威位置失败")
		}
		if !matched {
			return fail(resp, pb.MoveCode_MOVE_CODE_CONFLICT, "权威位置并发更新，请重试 C2SMoveSync")
		}
		doc = &next
		s.fillPosition(resp, binding.PlayerID, binding.Slot, doc, nowMs)
		resp.Reset_ = true
	}
	resp.Code = pb.MoveCode_MOVE_CODE_OK
	return resp
}
