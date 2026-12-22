package game

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"math"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"google.golang.org/protobuf/proto"
	pb "mixture/proto/mutual_pb/pb"
	"mixture/src/common/printer"
	rules "mixture/src/game"
	"mixture/src/gateway_server"
)

const (
	// ClockMsPerGameHour 是 1 倍速下推进 1 游戏小时所需的真实毫秒数（120 秒 = 一日）。
	ClockMsPerGameHour = 5_000
	// ClockIdlePauseMs：连续这么久没有任何请求时，时钟只结算到最后一次活动后这么久，然后自动暂停。
	ClockIdlePauseMs = 120_000
	// MaxReceipts 是每个存档保留的幂等回执条数（最近的成功动作）。
	MaxReceipts = 64

	maxCachedRecords = 4096
	logPageDefault   = 10
	logPageMax       = 20
	logPageByteLimit = 3000
	eventMaxCount    = 5
	eventMaxBytes    = 600
)

// SessionKey 标识一个客户端连接：网关 ID + 会话 ID。
type SessionKey struct {
	GateID    int
	SessionID uint32
}

type sessionInfo struct {
	PlayerID string
	Slot     uint32
	Key      string
}

type cachedRecord struct {
	Doc   *SaveDocument
	State rules.State
}

// Service 是游戏业务的应用层：会话绑定、时钟结算、动作分发、版本并发和幂等回执。
//
// 模块系统保证同一个 actor_server 进程内所有协议处理都在 game 模块的单个 goroutine 里
// 串行执行；Service 自身再加一把互斥锁，方便单元测试直接并发调用。
type Service struct {
	mu       sync.Mutex
	store    Store
	now      func() time.Time
	sessions map[SessionKey]sessionInfo
	records  map[string]*cachedRecord
}

// NewService 创建业务服务。now 为 nil 时使用 time.Now（测试可注入假时钟）。
func NewService(store Store, now func() time.Time) *Service {
	if now == nil {
		now = time.Now
	}
	return &Service{
		store:    store,
		now:      now,
		sessions: make(map[SessionKey]sessionInfo),
		records:  make(map[string]*cachedRecord),
	}
}

// NewMongoService 创建使用 MongoDB 的生产服务。
func NewMongoService() *Service { return NewService(MongoStore{}, nil) }

var errRecordMissing = errors.New("game: save record missing")

func (s *Service) nowMs() int64 { return s.now().UnixMilli() }

// ---------------------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------------------

func tokenHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func newToken() (string, error) {
	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

func newPlayerID() (string, error) {
	buf := make([]byte, 8)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return "p_" + hex.EncodeToString(buf), nil
}

// validToken 校验客户端自带令牌：16..128 个 URL 安全字符。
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
	if id == "" || len(id) > 128 || strings.TrimSpace(id) == "" {
		return false
	}
	return true
}

func saveKey(playerID string, slot uint32) string {
	return playerID + ":" + itoa32(slot)
}

func itoa32(n uint32) string {
	// 简单无依赖的十进制输出，避免为这一个调用引入 strconv 的额外分支。
	if n == 0 {
		return "0"
	}
	var buf [10]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	return string(buf[i:])
}

func failState(resp *pb.S2CGameState, code pb.GameCode, msg string) *pb.S2CGameState {
	resp.Code = code
	resp.Message = msg
	return resp
}

func protocolVersion() string {
	if gateway_server.ProtocolDistributeInfo == nil {
		return ""
	}
	return gateway_server.ProtocolDistributeInfo.ProtoVersion
}

// ---------------------------------------------------------------------------
// 快照转换
// ---------------------------------------------------------------------------

func stateToPB(st *rules.State) *pb.GameSave {
	h := &st.Hero
	bag := &h.Bag
	pbBag := &pb.GameBag{
		Silver:   int32(bag.Silver),
		Merit:    int32(bag.Merit),
		Capacity: int32(bag.Capacity),
		Goods:    make(map[int32]int32, len(bag.Goods)),
		Waiting:  make(map[int32]int32, len(bag.Waiting)),
		Harvest:  make(map[string]int32, len(bag.Harvest)),
		Boost:    bag.Boost,
		Extra:    int32(bag.Extra),
	}
	for id, n := range bag.Goods {
		pbBag.Goods[int32(id)] = int32(n)
	}
	for id, n := range bag.Waiting {
		pbBag.Waiting[int32(id)] = int32(n)
	}
	pbBag.Unread = make([]int32, len(bag.Unread))
	for i, id := range bag.Unread {
		pbBag.Unread[i] = int32(id)
	}
	for k, v := range bag.Harvest {
		pbBag.Harvest[k] = int32(v)
	}
	pbBonds := make([]int32, len(h.Bonds))
	for i, v := range h.Bonds {
		pbBonds[i] = int32(v)
	}
	found := append([]string(nil), h.Found...)
	notes := append([]string(nil), h.Notes...)
	out := &pb.GameSave{
		Hero: &pb.GameHero{
			Quest: h.Quest, X: h.X, Z: h.Z, Angle: h.Angle, Fame: int32(h.Fame),
			Route: h.Route, Found: found, Notes: notes, Meal: int32(h.Meal),
			Coins: int32(h.Coins), Bag: pbBag, Bonds: pbBonds,
		},
		Day:    int32(st.Day),
		Hour:   st.Hour,
		Pop:    int32(st.Pop),
		Cash:   int32(st.Cash),
		Rice:   int32(st.Rice),
		Wood:   int32(st.Wood),
		Mood:   int32(st.Mood),
		Herbs:  int32(st.Herbs),
		Ore:    int32(st.Ore),
		Tea:    int32(st.Tea),
		Used:   make(map[int32]int32, len(st.Used)),
		Levels: make([]int32, len(st.Levels)),
		Job:    int32(st.Job),
		Stage:  int32(st.Stage),
		Due:    int32(st.Due),
		Done:   int32(st.Done),
	}
	for k, v := range st.Used {
		out.Used[int32(k)] = int32(v)
	}
	for i, v := range st.Levels {
		out.Levels[i] = int32(v)
	}
	// 注意：History / Bag.Ledger 不进入快照（4092 字节的包体限制），用 C2SGameLog 分页读取。
	return out
}

// fillSnapshot 把存档的展示字段写入响应。不修改 Code/Message/Token。
func (s *Service) fillSnapshot(resp *pb.S2CGameState, rec *cachedRecord, nowMs int64, events []string) {
	resp.PlayerId = rec.Doc.PlayerID
	resp.Slot = rec.Doc.Slot
	resp.Version = uint32(rec.Doc.Version)
	resp.ServerTimeMs = nowMs
	resp.State = stateToPB(&rec.State)
	resp.Clock = &pb.GameClockInfo{
		Running:      rec.Doc.Clock.Running,
		Speed:        rec.Doc.Clock.Speed,
		ServerTimeMs: nowMs,
	}
	resp.Events = limitEvents(events)
	resp.HistoryTotal = uint32(len(rec.State.History))
	resp.LedgerTotal = uint32(len(rec.State.Hero.Bag.Ledger))
	resp.Rank = rules.Rank(&rec.State.Hero)
	resp.Growth = rec.State.Growth()
	resp.ProtocolVersion = protocolVersion()
}

// limitEvents 限制单次响应携带的跨日事件条数与字节数，给 4092 B 的总包长留出余量。
// 完整镇志始终可以通过 C2SGameLog(kind=history) 分页读取。
func limitEvents(events []string) []string {
	if len(events) == 0 {
		return nil
	}
	if len(events) > eventMaxCount {
		events = events[len(events)-eventMaxCount:]
	}
	total := 0
	for _, e := range events {
		total += len(e)
	}
	for len(events) > 1 && total > eventMaxBytes {
		total -= len(events[0])
		events = events[1:]
	}
	out := append([]string(nil), events...)
	if len(out) == 1 && len(out[0]) > eventMaxBytes {
		// 极端情况下截断到 UTF-8 字符边界之内。
		cut := eventMaxBytes
		for cut > 0 && !utf8.RuneStart(out[0][cut]) {
			cut--
		}
		out[0] = out[0][:cut]
	}
	return out
}

// ---------------------------------------------------------------------------
// 记录加载/持久化
// ---------------------------------------------------------------------------

func normalizeDoc(doc *SaveDocument) {
	if doc.Clock.Speed == 0 {
		doc.Clock.Speed = 1
	}
	if doc.Receipts == nil {
		doc.Receipts = []Receipt{}
	}
}

func (s *Service) recordFromDoc(doc *SaveDocument) (*cachedRecord, error) {
	normalizeDoc(doc)
	st, err := rules.DecodeSave([]byte(doc.StateJSON))
	if err != nil {
		return nil, err
	}
	return &cachedRecord{Doc: doc, State: st}, nil
}

func (s *Service) getRecordLocked(info sessionInfo) (*cachedRecord, error) {
	if rec, ok := s.records[info.Key]; ok {
		return rec, nil
	}
	doc, err := s.store.LoadSave(info.Key)
	if err != nil {
		return nil, err
	}
	if doc == nil {
		return nil, errRecordMissing
	}
	rec, err := s.recordFromDoc(doc)
	if err != nil {
		return nil, err
	}
	s.records[info.Key] = rec
	s.evictRecordsLocked()
	return rec, nil
}

func (s *Service) evictRecordsLocked() {
	if len(s.records) <= maxCachedRecords {
		return
	}
	target := maxCachedRecords * 3 / 4
	for key := range s.records {
		if len(s.records) <= target {
			break
		}
		delete(s.records, key)
	}
}

// reloadRecord 丢弃内存缓存并从存储重新读取（CAS 冲突后的处理）。
func (s *Service) reloadRecord(rec *cachedRecord) bool {
	doc, err := s.store.LoadSave(rec.Doc.ID)
	if err != nil {
		printer.TextError("GameReloadRecord", "id", rec.Doc.ID, "err", err)
		return false
	}
	if doc == nil {
		return false
	}
	fresh, err := s.recordFromDoc(doc)
	if err != nil {
		printer.TextError("GameReloadDecode", "id", rec.Doc.ID, "err", err)
		return false
	}
	*rec = *fresh
	return true
}

// encodeState 把业务状态编成客户端同构 JSON 存入文档。
func encodeState(rec *cachedRecord) bool {
	data, err := json.Marshal(&rec.State)
	if err != nil {
		printer.TextError("GameEncodeState", "err", err)
		return false
	}
	rec.Doc.StateJSON = string(data)
	return true
}

// settle 结清从锚点到 nowMs 的游戏时钟，返回本次新写入镇志的行。
//
// 运行规则：
//   - 游戏小时 = 真实毫秒 × 速度 / 5,000（1 倍速 5 秒一小时，24 小时 = 2 分钟）。
//   - 如果距离上次请求已超过 ClockIdlePauseMs，仅结算到最后活动时间 + 该宽限期，然后暂停。
//   - 每次请求都刷新 LastActiveMs。
func (s *Service) settle(rec *cachedRecord, nowMs int64) []string {
	c := &rec.Doc.Clock
	if c.Speed == 0 {
		c.Speed = 1
	}
	var events []string
	wasIdle := c.LastActiveMs > 0 && nowMs-c.LastActiveMs > ClockIdlePauseMs
	if c.Running {
		end := nowMs
		if wasIdle {
			end = c.LastActiveMs + ClockIdlePauseMs
		}
		elapsed := end - c.AnchorMs
		if elapsed > 0 {
			hours := float64(elapsed) * float64(c.Speed) / float64(ClockMsPerGameHour)
			events = rec.State.Advance(hours)
			c.AnchorMs = end
		} else if elapsed < 0 {
			// 服务器时间被回拨：不倒退游戏时间，从当前时刻重新计算。
			c.AnchorMs = nowMs
		}
		if wasIdle {
			c.Running = false
		}
	}
	c.LastActiveMs = nowMs
	return events
}

// settleAndSaveLocked 对尚未结算的记录做结算并持久化（CAS 冲突时重新读取再试）。
// 返回本次结算新增的镇志行。
func (s *Service) settleAndSaveLocked(rec *cachedRecord, nowMs int64) []string {
	for attempt := 0; attempt < 3; attempt++ {
		events := s.settle(rec, nowMs)
		rec.Doc.UpdatedAtMs = nowMs
		if !encodeState(rec) {
			return events
		}
		matched, err := s.store.UpdateSave(rec.Doc, rec.Doc.Version)
		if err != nil {
			printer.TextError("GameSettleSave", "id", rec.Doc.ID, "err", err)
			return events
		}
		if matched {
			return events
		}
		if !s.reloadRecord(rec) {
			return events
		}
	}
	return nil
}

// persistSettledLocked 持久化已经结算过的状态（不改变版本号）。
// 若发生 CAS 冲突则重新读取并结算，返回 false 表示调用方持有的状态已被替换。
func (s *Service) persistSettledLocked(rec *cachedRecord, nowMs int64) bool {
	rec.Doc.UpdatedAtMs = nowMs
	if !encodeState(rec) {
		return false
	}
	matched, err := s.store.UpdateSave(rec.Doc, rec.Doc.Version)
	if err != nil {
		printer.TextError("GamePersist", "id", rec.Doc.ID, "err", err)
		return false
	}
	if matched {
		return true
	}
	if s.reloadRecord(rec) {
		_ = s.settleAndSaveLocked(rec, nowMs)
	}
	return false
}

func findReceipt(doc *SaveDocument, requestID string) *Receipt {
	for i := len(doc.Receipts) - 1; i >= 0; i-- {
		if doc.Receipts[i].RequestID == requestID {
			return &doc.Receipts[i]
		}
	}
	return nil
}

func appendReceipt(doc *SaveDocument, receipt Receipt) {
	doc.Receipts = append(doc.Receipts, receipt)
	if len(doc.Receipts) > MaxReceipts {
		doc.Receipts = append([]Receipt(nil), doc.Receipts[len(doc.Receipts)-MaxReceipts:]...)
	}
}

func replayReceipt(receipt *Receipt, requestID string) *pb.S2CGameState {
	out := new(pb.S2CGameState)
	if err := proto.Unmarshal(receipt.ResponsePB, out); err != nil {
		printer.TextError("GameReceiptDecode", "request_id", requestID, "err", err)
		return failState(&pb.S2CGameState{RequestId: requestID}, pb.GameCode_GAME_CODE_INTERNAL, "幂等回执损坏")
	}
	out.RequestId = requestID
	out.Replayed = true
	return out
}

// ---------------------------------------------------------------------------
// Enter
// ---------------------------------------------------------------------------

// Enter 进入游戏：解析/创建玩家账号，载入指定存档位（不存在则新建），
// 绑定当前网关会话并返回完整快照。旧档在首次进入时由 DecodeSave 自动补齐。
func (s *Service) Enter(session SessionKey, req *pb.C2SGameEnter) *pb.S2CGameState {
	s.mu.Lock()
	defer s.mu.Unlock()
	nowMs := s.nowMs()
	resp := &pb.S2CGameState{RequestId: req.GetRequestId()}

	slot := req.GetSlot()
	if slot == 0 {
		slot = 1
	}
	if slot != 1 && slot != 2 {
		return failState(resp, pb.GameCode_GAME_CODE_INVALID_REQUEST, "存档位只能是 1 或 2")
	}
	token := strings.TrimSpace(req.GetToken())
	generated := false
	if token == "" {
		t, err := newToken()
		if err != nil {
			return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "无法生成玩家凭证")
		}
		token = t
		generated = true
	} else if !validToken(token) {
		return failState(resp, pb.GameCode_GAME_CODE_UNAUTHENTICATED, "玩家凭证格式不正确")
	}
	hash := tokenHash(token)
	player, err := s.store.LoadPlayer(hash)
	if err != nil {
		printer.TextError("GameEnterLoadPlayer", "err", err)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取玩家账号失败")
	}
	if player == nil {
		pid, perr := newPlayerID()
		if perr != nil {
			return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "无法生成玩家编号")
		}
		player = &PlayerDocument{ID: hash, PlayerID: pid, CreatedAtMs: nowMs}
		if cerr := s.store.CreatePlayer(player); cerr != nil {
			if !errors.Is(cerr, ErrDuplicateKey) {
				printer.TextError("GameEnterCreatePlayer", "err", cerr)
				return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "创建玩家账号失败")
			}
			// 并发创建：改为读取已有账号。
			player, err = s.store.LoadPlayer(hash)
			if err != nil || player == nil {
				return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取玩家账号失败")
			}
		}
	}
	key := saveKey(player.PlayerID, slot)
	doc, err := s.store.LoadSave(key)
	if err != nil {
		printer.TextError("GameEnterLoadSave", "err", err, "key", key)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取存档失败")
	}
	if doc == nil {
		// 新存档：对应客户端 town.js 的 start()。
		fresh := rules.Start()
		data, merr := json.Marshal(&fresh)
		if merr != nil {
			return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "初始化存档失败")
		}
		doc = &SaveDocument{
			ID: key, PlayerID: player.PlayerID, Slot: slot, Version: 1,
			StateJSON: string(data),
			Clock:     SaveClock{Running: false, Speed: 1, AnchorMs: nowMs, LastActiveMs: nowMs},
			Receipts:  []Receipt{}, CreatedAtMs: nowMs, UpdatedAtMs: nowMs,
		}
		if cerr := s.store.CreateSave(doc); cerr != nil {
			if !errors.Is(cerr, ErrDuplicateKey) {
				printer.TextError("GameEnterCreateSave", "err", cerr)
				return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "创建存档失败")
			}
			doc, err = s.store.LoadSave(key)
			if err != nil || doc == nil {
				return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取存档失败")
			}
		}
	}
	rec, err := s.recordFromDoc(doc)
	if err != nil {
		printer.TextError("GameEnterDecode", "err", err, "key", key)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "存档数据损坏，无法读取")
	}
	s.records[key] = rec
	events := s.settleAndSaveLocked(rec, nowMs)

	s.sessions[session] = sessionInfo{PlayerID: player.PlayerID, Slot: slot, Key: key}
	resp.Code = pb.GameCode_GAME_CODE_OK
	s.fillSnapshot(resp, rec, nowMs, events)
	if generated {
		resp.Token = token
	}
	return resp
}

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

var validActions = map[string]bool{
	"complete": true, "read_note": true, "eat": true, "use": true,
	"trade": true, "gather": true, "claim": true, "exchange": true,
	"work": true, "build": true, "buy": true, "sell": true, "feast": true,
	"accept": true, "deliver": true,
}

func dispatchCommand(st *rules.State, req *pb.C2SGameCommand) (string, error) {
	switch req.GetAction() {
	case "complete":
		answer := make([]int, len(req.GetAnswer()))
		for i, v := range req.GetAnswer() {
			answer[i] = int(v)
		}
		return st.Complete(req.GetPlace(), answer, req.GetChoice())
	case "read_note":
		return st.ReadNote(req.GetNoteId())
	case "eat":
		return st.Eat()
	case "use":
		return st.UseItem(int(req.GetItemId()))
	case "trade":
		return st.Hero.Trade(req.GetShop(), req.GetSide(), int(req.GetItemId()), int(req.GetQuantity()))
	case "gather":
		return st.Gather(req.GetPlace())
	case "claim":
		n, msg := st.Hero.Claim()
		if n == 0 {
			return "", &rules.RuleError{Msg: msg}
		}
		return msg, nil
	case "exchange":
		return st.Hero.Exchange(int(req.GetIndex()), int(req.GetQuantity()))
	case "work", "build", "buy", "sell", "feast", "accept", "deliver":
		return st.Act(req.GetAction(), int(req.GetIndex()))
	default:
		return "", &rules.RuleError{Msg: "未知动作"}
	}
}

// Command 执行一个业务动作。
//
// 处理顺序：会话 → 参数 → 幂等回执 → 版本校验 → 结算时钟 → 规则判定 → 版本+1 →
// 持久化（CAS on expectedVersion）→ 幂等回执。规则拒绝不推进版本、不产生回执。
func (s *Service) Command(session SessionKey, req *pb.C2SGameCommand) *pb.S2CGameState {
	s.mu.Lock()
	defer s.mu.Unlock()
	nowMs := s.nowMs()
	resp := &pb.S2CGameState{RequestId: req.GetRequestId()}

	if !validRequestID(req.GetRequestId()) {
		return failState(resp, pb.GameCode_GAME_CODE_INVALID_REQUEST, "缺少请求编号 request_id")
	}
	if !validActions[req.GetAction()] {
		return failState(resp, pb.GameCode_GAME_CODE_INVALID_REQUEST, "未知动作："+req.GetAction())
	}
	info, entered := s.sessions[session]
	if !entered {
		return failState(resp, pb.GameCode_GAME_CODE_NOT_ENTERED, "请先进入游戏（C2SGameEnter）")
	}
	rec, err := s.getRecordLocked(info)
	if err != nil {
		if errors.Is(err, errRecordMissing) {
			return failState(resp, pb.GameCode_GAME_CODE_NOT_FOUND, "存档不存在，请重新进入游戏")
		}
		printer.TextError("GameCommandLoad", "err", err)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取存档失败")
	}
	// 幂等：先查回执，再做版本校验（重试请求携带的 expected_version 往往已经过期）。
	if receipt := findReceipt(rec.Doc, req.GetRequestId()); receipt != nil {
		return replayReceipt(receipt, req.GetRequestId())
	}
	if uint64(req.GetExpectedVersion()) != rec.Doc.Version {
		events := s.settleAndSaveLocked(rec, nowMs)
		resp.Code = pb.GameCode_GAME_CODE_VERSION_CONFLICT
		resp.Message = "状态版本已变化，请以最新状态为准"
		s.fillSnapshot(resp, rec, nowMs, events)
		return resp
	}

	wasLetter := rec.State.Hero.Quest == "letter"
	events := s.settle(rec, nowMs)
	msg, ruleFailure := dispatchCommand(&rec.State, req)
	if ruleFailure != nil {
		if !s.persistSettledLocked(rec, nowMs) {
			events = nil // 记录被重新加载，旧事件不再对应当前快照
		}
		resp.Code = pb.GameCode_GAME_CODE_RULE_REJECTED
		resp.Message = ruleFailure.Error()
		s.fillSnapshot(resp, rec, nowMs, events)
		return resp
	}

	oldVersion := rec.Doc.Version
	rec.Doc.Version = oldVersion + 1
	// 对应客户端 tick：第一段剧情完成后，无需手动点时间按钮，时钟自动开始走。
	if wasLetter && rec.State.Hero.Quest != "letter" && !rec.Doc.Clock.Running {
		rec.Doc.Clock.Running = true
		if rec.Doc.Clock.Speed == 0 {
			rec.Doc.Clock.Speed = 1
		}
		rec.Doc.Clock.AnchorMs = nowMs
		rec.Doc.Clock.LastActiveMs = nowMs
	}
	if !encodeState(rec) {
		rec.Doc.Version = oldVersion
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "存档序列化失败")
	}
	rec.Doc.UpdatedAtMs = nowMs
	resp.Code = pb.GameCode_GAME_CODE_OK
	resp.Message = msg
	s.fillSnapshot(resp, rec, nowMs, events)

	payload, merr := proto.Marshal(resp)
	if merr != nil {
		rec.Doc.Version = oldVersion
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "响应序列化失败")
	}
	appendReceipt(rec.Doc, Receipt{
		RequestID: req.GetRequestId(), Version: rec.Doc.Version,
		ResponsePB: payload, CreatedAtMs: nowMs,
	})

	matched, uerr := s.store.UpdateSave(rec.Doc, oldVersion)
	if uerr != nil {
		printer.TextError("GameCommandSave", "id", rec.Doc.ID, "err", uerr)
		if s.reloadRecord(rec) {
			s.fillSnapshot(resp, rec, nowMs, nil)
		}
		resp.Code = pb.GameCode_GAME_CODE_INTERNAL
		resp.Message = "存档写入失败，请稍后重试"
		return resp
	}
	if !matched {
		// 发生并发写：重新读取后先看是不是同一 request_id 已被其他进程完成，否则返回冲突。
		if s.reloadRecord(rec) {
			if receipt := findReceipt(rec.Doc, req.GetRequestId()); receipt != nil {
				return replayReceipt(receipt, req.GetRequestId())
			}
			conflictEvents := s.settleAndSaveLocked(rec, nowMs)
			conflict := &pb.S2CGameState{
				RequestId: req.GetRequestId(),
				Code:      pb.GameCode_GAME_CODE_VERSION_CONFLICT,
				Message:   "状态版本已变化，请以最新状态为准",
			}
			s.fillSnapshot(conflict, rec, nowMs, conflictEvents)
			return conflict
		}
		resp.Code = pb.GameCode_GAME_CODE_INTERNAL
		resp.Message = "存档写入冲突，请重试"
		return resp
	}
	return resp
}

// ---------------------------------------------------------------------------
// Move / Clock / Sync
// ---------------------------------------------------------------------------

func validPosition(x, z, angle float64) bool {
	if math.IsNaN(x) || math.IsNaN(z) || math.IsNaN(angle) || math.IsInf(x, 0) || math.IsInf(z, 0) || math.IsInf(angle, 0) {
		return false
	}
	return x >= rules.Limits.West && x <= rules.Limits.East &&
		z >= rules.Limits.North && z <= rules.Limits.South
}

// Move 同步林川位置（客户端预测，服务端只做有限值与舆图边界校验）。
// 位置不消耗版本号；响应带回当前版本与权威坐标。
func (s *Service) Move(session SessionKey, req *pb.C2SGameMove) *pb.S2CGameAck {
	s.mu.Lock()
	defer s.mu.Unlock()
	nowMs := s.nowMs()
	ack := &pb.S2CGameAck{RequestId: req.GetRequestId()}
	info, entered := s.sessions[session]
	if !entered {
		ack.Code = pb.GameCode_GAME_CODE_NOT_ENTERED
		ack.Message = "请先进入游戏（C2SGameEnter）"
		return ack
	}
	if !validPosition(req.GetX(), req.GetZ(), req.GetAngle()) {
		ack.Code = pb.GameCode_GAME_CODE_INVALID_REQUEST
		ack.Message = "坐标不合法"
		return ack
	}
	rec, err := s.getRecordLocked(info)
	if err != nil {
		if errors.Is(err, errRecordMissing) {
			ack.Code = pb.GameCode_GAME_CODE_NOT_FOUND
			ack.Message = "存档不存在，请重新进入游戏"
		} else {
			printer.TextError("GameMoveLoad", "err", err)
			ack.Code = pb.GameCode_GAME_CODE_INTERNAL
			ack.Message = "读取存档失败"
		}
		return ack
	}
	ok := false
	for attempt := 0; attempt < 2; attempt++ {
		_ = s.settle(rec, nowMs)
		rec.State.Hero.X = req.GetX()
		rec.State.Hero.Z = req.GetZ()
		rec.State.Hero.Angle = req.GetAngle()
		rec.Doc.UpdatedAtMs = nowMs
		if !encodeState(rec) {
			break
		}
		matched, uerr := s.store.UpdateSave(rec.Doc, rec.Doc.Version)
		if uerr != nil {
			printer.TextError("GameMoveSave", "err", uerr)
			break
		}
		if matched {
			ok = true
			break
		}
		if !s.reloadRecord(rec) {
			break
		}
	}
	if !ok {
		ack.Code = pb.GameCode_GAME_CODE_INTERNAL
		ack.Message = "位置同步失败"
		return ack
	}
	ack.Code = pb.GameCode_GAME_CODE_OK
	ack.Version = uint32(rec.Doc.Version)
	ack.ServerTimeMs = nowMs
	ack.X, ack.Z, ack.Angle = rec.State.Hero.X, rec.State.Hero.Z, rec.State.Hero.Angle
	return ack
}

// Clock 设置/同步服务端时钟。sync_only 或再次提交相同 running 状态时可作为心跳。
func (s *Service) Clock(session SessionKey, req *pb.C2SGameClock) *pb.S2CGameState {
	s.mu.Lock()
	defer s.mu.Unlock()
	nowMs := s.nowMs()
	resp := &pb.S2CGameState{RequestId: req.GetRequestId()}
	info, entered := s.sessions[session]
	if !entered {
		return failState(resp, pb.GameCode_GAME_CODE_NOT_ENTERED, "请先进入游戏（C2SGameEnter）")
	}
	speed := req.GetSpeed()
	if speed != 0 && speed != 1 && speed != 2 && speed != 5 {
		return failState(resp, pb.GameCode_GAME_CODE_INVALID_REQUEST, "速度只能是 1、2 或 5")
	}
	rec, err := s.getRecordLocked(info)
	if err != nil {
		if errors.Is(err, errRecordMissing) {
			return failState(resp, pb.GameCode_GAME_CODE_NOT_FOUND, "存档不存在，请重新进入游戏")
		}
		printer.TextError("GameClockLoad", "err", err)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取存档失败")
	}
	if req.GetExpectedVersion() != 0 && uint64(req.GetExpectedVersion()) != rec.Doc.Version {
		events := s.settleAndSaveLocked(rec, nowMs)
		resp.Code = pb.GameCode_GAME_CODE_VERSION_CONFLICT
		resp.Message = "状态版本已变化，请以最新状态为准"
		s.fillSnapshot(resp, rec, nowMs, events)
		return resp
	}
	events := s.settle(rec, nowMs)
	if !req.GetSyncOnly() {
		if speed != 0 {
			rec.Doc.Clock.Speed = speed
		}
		if rec.Doc.Clock.Speed == 0 {
			rec.Doc.Clock.Speed = 1
		}
		rec.Doc.Clock.Running = req.GetRunning()
		if rec.Doc.Clock.Running {
			rec.Doc.Clock.AnchorMs = nowMs
		}
		rec.Doc.Clock.LastActiveMs = nowMs
	}
	if !s.persistSettledLocked(rec, nowMs) {
		events = nil
	}
	resp.Code = pb.GameCode_GAME_CODE_OK
	s.fillSnapshot(resp, rec, nowMs, events)
	return resp
}

// Sync 拉取最新快照并结算时钟（心跳/读操作）。
func (s *Service) Sync(session SessionKey, req *pb.C2SGameSync) *pb.S2CGameState {
	s.mu.Lock()
	defer s.mu.Unlock()
	nowMs := s.nowMs()
	resp := &pb.S2CGameState{RequestId: req.GetRequestId()}
	info, entered := s.sessions[session]
	if !entered {
		return failState(resp, pb.GameCode_GAME_CODE_NOT_ENTERED, "请先进入游戏（C2SGameEnter）")
	}
	rec, err := s.getRecordLocked(info)
	if err != nil {
		if errors.Is(err, errRecordMissing) {
			return failState(resp, pb.GameCode_GAME_CODE_NOT_FOUND, "存档不存在，请重新进入游戏")
		}
		printer.TextError("GameSyncLoad", "err", err)
		return failState(resp, pb.GameCode_GAME_CODE_INTERNAL, "读取存档失败")
	}
	events := s.settleAndSaveLocked(rec, nowMs)
	resp.Code = pb.GameCode_GAME_CODE_OK
	s.fillSnapshot(resp, rec, nowMs, events)
	return resp
}

// Log 分页读取镇志/账簿（最新在前）。不结算时钟、不修改版本。
func (s *Service) Log(session SessionKey, req *pb.C2SGameLog) *pb.S2CGameLogPage {
	s.mu.Lock()
	defer s.mu.Unlock()
	resp := &pb.S2CGameLogPage{RequestId: req.GetRequestId()}
	info, entered := s.sessions[session]
	if !entered {
		resp.Code = pb.GameCode_GAME_CODE_NOT_ENTERED
		resp.Message = "请先进入游戏（C2SGameEnter）"
		return resp
	}
	rec, err := s.getRecordLocked(info)
	if err != nil {
		if errors.Is(err, errRecordMissing) {
			resp.Code = pb.GameCode_GAME_CODE_NOT_FOUND
			resp.Message = "存档不存在，请重新进入游戏"
		} else {
			printer.TextError("GameLogLoad", "err", err)
			resp.Code = pb.GameCode_GAME_CODE_INTERNAL
			resp.Message = "读取存档失败"
		}
		return resp
	}
	kind := req.GetKind()
	if kind == "" {
		kind = "history"
	}
	var newestFirst []string
	switch kind {
	case "history":
		hist := rec.State.History
		newestFirst = make([]string, len(hist))
		for i := range hist {
			newestFirst[i] = hist[len(hist)-1-i]
		}
	case "ledger":
		led := rec.State.Hero.Bag.Ledger
		newestFirst = make([]string, len(led))
		for i := range led {
			newestFirst[i] = led[len(led)-1-i]
		}
	default:
		resp.Code = pb.GameCode_GAME_CODE_INVALID_REQUEST
		resp.Message = "kind 只能是 history 或 ledger"
		return resp
	}
	limit := int(req.GetLimit())
	if limit <= 0 {
		limit = logPageDefault
	}
	if limit > logPageMax {
		limit = logPageMax
	}
	offset := int(req.GetOffset())
	total := len(newestFirst)
	lines := make([]string, 0, limit)
	if offset < 0 {
		offset = 0
	}
	used := 0
	for i := offset; i < total && len(lines) < limit; i++ {
		line := newestFirst[i]
		if len(lines) > 0 && used+len(line) > logPageByteLimit {
			break
		}
		lines = append(lines, line)
		used += len(line)
	}
	resp.Code = pb.GameCode_GAME_CODE_OK
	resp.Kind = kind
	resp.Lines = lines
	resp.Total = uint32(total)
	resp.Offset = uint32(offset)
	resp.NextOffset = uint32(offset + len(lines))
	return resp
}
