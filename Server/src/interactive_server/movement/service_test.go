package movement

import (
	"errors"
	"math"
	"sync"
	"testing"
	"time"

	pb "mixture/proto/mutual_pb/pb"
	"mixture/src/gateway_server"
	core "mixture/src/movement"
)

const testToken = "movement-test-token-0123456789"

type testClock struct{ now time.Time }

func (c *testClock) add(ms int64)    { c.now = c.now.Add(time.Duration(ms) * time.Millisecond) }
func (c *testClock) time() time.Time { return c.now }

type testDirectory struct {
	mu      sync.Mutex
	players map[string]string
	saves   map[string]core.SaveSnapshot
}

func newTestDirectory() *testDirectory {
	return &testDirectory{players: map[string]string{}, saves: map[string]core.SaveSnapshot{}}
}

func (d *testDirectory) addSave(playerID string, slot uint32, quest string, p core.Position) {
	d.mu.Lock()
	defer d.mu.Unlock()
	d.saves[saveKey(playerID, slot)] = core.SaveSnapshot{X: p.X, Z: p.Z, Angle: p.Angle, Quest: quest}
}

func (d *testDirectory) setQuest(playerID string, slot uint32, quest string) {
	d.mu.Lock()
	defer d.mu.Unlock()
	k := saveKey(playerID, slot)
	s := d.saves[k]
	s.Quest = quest
	d.saves[k] = s
}

func (d *testDirectory) LookupPlayerID(hash string) (string, bool, error) {
	d.mu.Lock()
	defer d.mu.Unlock()
	id, ok := d.players[hash]
	return id, ok && id != "", nil
}

func (d *testDirectory) LoadSaveSnapshot(key string) (*core.SaveSnapshot, bool, error) {
	d.mu.Lock()
	defer d.mu.Unlock()
	s, ok := d.saves[key]
	if !ok {
		return nil, false, nil
	}
	out := s
	return &out, true, nil
}

type moveEnv struct {
	t     *testing.T
	m     *core.Map
	svc   *Service
	store *core.MemoryPresenceStore
	dir   *testDirectory
	clk   *testClock
}

var testSession = SessionKey{GateID: 1, SessionID: 42}

func newMoveEnv(t *testing.T) *moveEnv {
	t.Helper()
	m, err := core.DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	dir := newTestDirectory()
	dir.players[tokenHash(testToken)] = "p_test"
	dir.addSave("p_test", 1, "plan", m.Spawn)
	clk := &testClock{now: time.UnixMilli(1_700_000_000_000)}
	store := core.NewMemoryPresenceStore()
	svc := NewService(m, store, dir, "interactive-1", clk.time)
	return &moveEnv{t: t, m: m, svc: svc, store: store, dir: dir, clk: clk}
}

func (e *moveEnv) enter(session SessionKey, requestID string) *pb.S2CMoveState {
	e.t.Helper()
	resp := e.svc.Enter(session, &pb.C2SMoveEnter{RequestId: requestID, Token: testToken, Slot: 1})
	if resp.GetCode() != pb.MoveCode_MOVE_CODE_OK {
		e.t.Fatalf("Enter failed: code=%v message=%s", resp.GetCode(), resp.GetMessage())
	}
	return resp
}

func (e *moveEnv) input(session SessionKey, epoch, seq uint64, x, z int32, run bool) *pb.S2CMoveState {
	e.t.Helper()
	return e.svc.Input(session, &pb.C2SMoveInput{
		RequestId: "in", Seq: seq, MoveX: x, MoveZ: z, Run: run, Epoch: epoch,
	})
}

// clearRayStart 找到地图内部一段无遮挡、沿 +x 方向至少 distance 的起点。
func clearRayStart(t *testing.T, m *core.Map, scene core.SceneState, distance float64) core.Position {
	t.Helper()
	for z := m.Bounds.North + 0.7; z < m.Bounds.South-0.7; z += 0.31 {
		for x := m.Bounds.West + 0.7; x < m.Bounds.East-distance-0.7; x += 0.37 {
			ok := true
			for i := 0; i <= 80; i++ {
				if !m.Pass(x+distance*float64(i)/80, z, scene) {
					ok = false
					break
				}
			}
			if ok {
				return core.Position{X: x, Z: z, Angle: 0}
			}
		}
	}
	t.Fatal("map has no clear horizontal test ray")
	return core.Position{}
}

func nearly(a, b float64) bool { return math.Abs(a-b) < 1e-9 }

func TestEnterAuthRetryAndSlotIsolation(t *testing.T) {
	e := newMoveEnv(t)

	if r := e.input(testSession, 0, 1, 127, 0, false); r.GetCode() != pb.MoveCode_MOVE_CODE_NOT_ENTERED {
		t.Fatalf("input before enter: %v", r.GetCode())
	}
	if r := e.svc.Enter(testSession, &pb.C2SMoveEnter{Token: testToken, Slot: 1}); r.GetCode() != pb.MoveCode_MOVE_CODE_INVALID_REQUEST {
		t.Fatalf("Enter without request_id: %v", r.GetCode())
	}
	if r := e.svc.Enter(testSession, &pb.C2SMoveEnter{RequestId: "badslot", Token: testToken, Slot: 3}); r.GetCode() != pb.MoveCode_MOVE_CODE_INVALID_REQUEST {
		t.Fatalf("Enter bad slot: %v", r.GetCode())
	}
	if r := e.svc.Enter(testSession, &pb.C2SMoveEnter{RequestId: "short", Token: "short", Slot: 1}); r.GetCode() != pb.MoveCode_MOVE_CODE_UNAUTHENTICATED {
		t.Fatalf("Enter short token: %v", r.GetCode())
	}
	if r := e.svc.Enter(testSession, &pb.C2SMoveEnter{RequestId: "unknown", Token: "unknown-token-0123456789", Slot: 1}); r.GetCode() != pb.MoveCode_MOVE_CODE_UNAUTHENTICATED {
		t.Fatalf("Enter unknown token: %v", r.GetCode())
	}
	if r := e.svc.Enter(SessionKey{GateID: 1, SessionID: 99}, &pb.C2SMoveEnter{RequestId: "slot2", Token: testToken, Slot: 2}); r.GetCode() != pb.MoveCode_MOVE_CODE_NOT_FOUND {
		t.Fatalf("Enter missing slot 2 save: %v", r.GetCode())
	}

	entered := e.enter(testSession, "enter-1")
	if entered.GetPlayerId() != "p_test" || entered.GetSlot() != 1 || entered.GetEpoch() != 1 ||
		entered.GetLastSeq() != 0 || entered.GetRevision() != 1 || entered.GetMapId() != "yunxi" ||
		!nearly(entered.GetX(), e.m.Spawn.X) || !nearly(entered.GetZ(), e.m.Spawn.Z) ||
		entered.GetElapsedMs() != 0 || entered.GetMaxElapsedMs() != 100 {
		t.Fatalf("unexpected Enter state: %+v", entered)
	}
	// 同会话同 request_id 重试必须返回同一 epoch/revision，不能重新抢占。
	e.clk.add(50)
	retry := e.enter(testSession, "enter-1")
	if retry.GetEpoch() != 1 || retry.GetRevision() != 1 || retry.GetLastSeq() != 0 || retry.GetServerTimeMs() != e.clk.now.UnixMilli() {
		t.Fatalf("Enter retry changed ownership: %+v", retry)
	}
	if got := len(e.store.Snapshot()); got != 1 {
		t.Fatalf("presence docs=%d want 1", got)
	}
	// 新 request_id 的 Enter 会重新接管：epoch 增加、序号归零。
	again := e.enter(testSession, "enter-2")
	if again.GetEpoch() != 2 || again.GetLastSeq() != 0 || again.GetRevision() != 2 {
		t.Fatalf("re-Enter should reset seq and bump epoch: %+v", again)
	}
	// slot 2 是独立记录/独立坐标；切过去不会修改 slot 1。
	e.dir.addSave("p_test", 2, "letter", core.Position{X: 6.15, Z: 6.74, Angle: 0.2})
	k2 := SessionKey{GateID: 1, SessionID: 43}
	s2 := e.svc.Enter(k2, &pb.C2SMoveEnter{RequestId: "enter-slot2", Token: testToken, Slot: 2})
	if s2.GetCode() != pb.MoveCode_MOVE_CODE_OK || s2.GetSlot() != 2 || !nearly(s2.GetX(), 6.15) {
		t.Fatalf("slot 2 Enter: %+v", s2)
	}
	if s1, _ := e.store.LoadPresence("p_test:1"); s1 == nil || s1.Epoch != 2 {
		t.Fatalf("slot 1 ownership was affected by slot 2: %+v", s1)
	}
}

func TestAuthoritativeInputMovesAndRateCaps(t *testing.T) {
	e := newMoveEnv(t)
	start := clearRayStart(t, e.m, core.SceneForQuest("plan"), 4.0)
	e.dir.addSave("p_test", 1, "plan", start)
	entered := e.enter(testSession, "enter")
	if !nearly(entered.GetX(), start.X) || !nearly(entered.GetZ(), start.Z) {
		t.Fatalf("seed position not loaded: %+v", entered)
	}

	// 50ms 步行：3.05 × 0.05 = 0.1525。位移与朝向由服务器计算，请求里没有目标坐标。
	e.clk.add(50)
	r := e.input(testSession, 1, 1, 127, 0, false)
	if r.GetCode() != pb.MoveCode_MOVE_CODE_OK || r.GetElapsedMs() != 50 || r.GetBlocked() || r.GetDuplicate() || r.GetLastSeq() != 1 {
		t.Fatalf("first input: %+v", r)
	}
	if !nearly(r.GetX()-start.X, 0.1525) || !nearly(r.GetZ(), start.Z) || !nearly(r.GetAngle(), math.Pi/2) {
		t.Fatalf("first input position: x=%v z=%v angle=%v", r.GetX(), r.GetZ(), r.GetAngle())
	}
	if r.GetRevision() != 2 {
		t.Fatalf("accepted input must advance revision, got %d", r.GetRevision())
	}
	doc, _ := e.store.LoadPresence("p_test:1")
	if doc == nil || !nearly(doc.X, r.GetX()) || !nearly(doc.Z, r.GetZ()) || doc.LastSeq != 1 {
		t.Fatalf("ack was not persisted: %+v", doc)
	}

	// 50ms 奔跑：5.8 × 0.05 = 0.29。
	e.clk.add(50)
	r = e.input(testSession, 1, 2, 127, 0, true)
	if r.GetCode() != pb.MoveCode_MOVE_CODE_OK || r.GetElapsedMs() != 50 || !nearly(r.GetX()-start.X, 0.1525+0.29) {
		t.Fatalf("run input: %+v", r)
	}

	// 同一毫秒内连续发 20 个新序号：每个都收到回执，但服务器结算时长都为 0，不产生位移。
	beforeSpam := r.GetX()
	for seq := uint64(3); seq <= 22; seq++ {
		r = e.input(testSession, 1, seq, 127, 0, true)
		if r.GetCode() != pb.MoveCode_MOVE_CODE_OK || r.GetElapsedMs() != 0 || r.GetLastSeq() != seq {
			t.Fatalf("spam seq %d: %+v", seq, r)
		}
	}
	if !nearly(r.GetX(), beforeSpam) {
		t.Fatalf("rapid inputs earned extra distance: before=%v after=%v", beforeSpam, r.GetX())
	}
	// 即使真实过去了 10 秒，单个输入最多只结算 100ms。
	e.clk.add(10_000)
	r = e.input(testSession, 1, 23, 127, 0, true)
	if r.GetElapsedMs() != 100 || !nearly(r.GetX()-beforeSpam, 0.58) {
		t.Fatalf("dt must be capped at 100ms: elapsed=%d x=%v", r.GetElapsedMs(), r.GetX())
	}
	// 时间倒退：不产生负位移，也不报错。
	prev := r.GetX()
	e.clk.add(-500)
	r = e.input(testSession, 1, 24, 127, 0, true)
	if r.GetCode() != pb.MoveCode_MOVE_CODE_OK || r.GetElapsedMs() != 0 || !nearly(r.GetX(), prev) {
		t.Fatalf("backward clock: %+v", r)
	}
}

func TestSequenceDuplicateGapAndValidation(t *testing.T) {
	e := newMoveEnv(t)
	start := clearRayStart(t, e.m, core.SceneForQuest("plan"), 2.0)
	e.dir.addSave("p_test", 1, "plan", start)
	e.enter(testSession, "enter")

	gap := e.input(testSession, 1, 2, 127, 0, false)
	if gap.GetCode() != pb.MoveCode_MOVE_CODE_SEQUENCE_GAP || gap.GetLastSeq() != 0 || gap.GetRevision() != 1 || !nearly(gap.GetX(), start.X) {
		t.Fatalf("gap before seq 1: %+v", gap)
	}
	e.clk.add(50)
	first := e.input(testSession, 1, 1, 127, 0, false)
	if first.GetCode() != pb.MoveCode_MOVE_CODE_OK || first.GetLastSeq() != 1 || first.GetRevision() != 2 {
		t.Fatalf("seq1: %+v", first)
	}
	// 重复的 seq1 只回当前位置，不移动、不推进 revision、不刷新时间锚点。
	e.clk.add(50)
	dup := e.input(testSession, 1, 1, 127, 0, false)
	if dup.GetCode() != pb.MoveCode_MOVE_CODE_OK || !dup.GetDuplicate() || dup.GetElapsedMs() != 0 ||
		dup.GetLastSeq() != 1 || dup.GetRevision() != 2 || !nearly(dup.GetX(), first.GetX()) {
		t.Fatalf("duplicate seq1: %+v", dup)
	}
	// 距 seq1 实际结算已经 100ms（不是距重复包 50ms），因此这次结算 100ms。
	e.clk.add(50)
	second := e.input(testSession, 1, 2, 127, 0, false)
	if second.GetCode() != pb.MoveCode_MOVE_CODE_OK || second.GetElapsedMs() != 100 || second.GetRevision() != 3 {
		t.Fatalf("seq2 after duplicate: %+v", second)
	}
	// 迟到的旧 seq 不允许把位置回滚。
	late := e.input(testSession, 1, 1, -127, 0, true)
	if late.GetCode() != pb.MoveCode_MOVE_CODE_OK || !late.GetDuplicate() || late.GetLastSeq() != 2 ||
		!nearly(late.GetX(), second.GetX()) || !nearly(late.GetZ(), second.GetZ()) {
		t.Fatalf("late old seq rolled state back: %+v", late)
	}
	// 跳过 seq3 直接发 seq4：拒绝且状态不变；补发 seq3 后可继续。
	skip := e.input(testSession, 1, 4, 127, 0, false)
	if skip.GetCode() != pb.MoveCode_MOVE_CODE_SEQUENCE_GAP || skip.GetLastSeq() != 2 || skip.GetRevision() != 3 {
		t.Fatalf("gap after seq2: %+v", skip)
	}
	badVec := e.input(testSession, 1, 3, 128, 0, false)
	if badVec.GetCode() != pb.MoveCode_MOVE_CODE_INVALID_REQUEST || badVec.GetRevision() != 3 {
		t.Fatalf("out-of-range vector: %+v", badVec)
	}
	if zero := e.input(testSession, 1, 0, 127, 0, false); zero.GetCode() != pb.MoveCode_MOVE_CODE_INVALID_REQUEST {
		t.Fatalf("seq0 code: %v", zero.GetCode())
	}
	if wrong := e.input(testSession, 99, 3, 127, 0, false); wrong.GetCode() != pb.MoveCode_MOVE_CODE_REPLACED {
		t.Fatalf("wrong epoch input: %v", wrong.GetCode())
	}
	if wrong := e.svc.Sync(testSession, &pb.C2SMoveSync{RequestId: "bad-sync", Epoch: 99}); wrong.GetCode() != pb.MoveCode_MOVE_CODE_REPLACED {
		t.Fatalf("wrong epoch sync: %v", wrong.GetCode())
	}
	e.clk.add(50)
	third := e.input(testSession, 1, 3, 127, 0, false)
	if third.GetCode() != pb.MoveCode_MOVE_CODE_OK || third.GetLastSeq() != 3 || third.GetRevision() != 4 {
		t.Fatalf("seq3 after gap: %+v", third)
	}
	// Sync 刷新世界，但不推进 seq、位置或时间锚点。
	sync := e.svc.Sync(testSession, &pb.C2SMoveSync{RequestId: "sync-1", Epoch: 1})
	if sync.GetCode() != pb.MoveCode_MOVE_CODE_OK || sync.GetLastSeq() != 3 || sync.GetRevision() != 4 ||
		!nearly(sync.GetX(), third.GetX()) || sync.GetReset_() {
		t.Fatalf("Sync changed movement state: %+v", sync)
	}
	if sync2 := e.svc.Sync(testSession, &pb.C2SMoveSync{RequestId: "sync-2", Epoch: 1}); sync2.GetRevision() != 4 {
		t.Fatalf("Sync should not advance revision: %+v", sync2)
	}
}

func TestDynamicBridgeAndMarketCollision(t *testing.T) {
	e := newMoveEnv(t)
	// 桥南侧：桥未修时，沿 +z 行走只能停在河边，最多走到 z<2.18。
	e.dir.addSave("p_test", 1, "plan", core.Position{X: 0, Z: 2.0, Angle: 0})
	e.enter(testSession, "enter")
	seq := uint64(0)
	step := func() *pb.S2CMoveState {
		seq++
		e.clk.add(50)
		return e.input(testSession, 1, seq, 0, 127, false)
	}
	blocked := false
	for i := 0; i < 12; i++ {
		r := step()
		if r.GetCode() != pb.MoveCode_MOVE_CODE_OK {
			t.Fatalf("walk to closed bridge: %+v", r)
		}
		if r.GetBlocked() {
			blocked = true
		}
		if r.GetZ() >= 2.18 {
			t.Fatalf("crossed broken bridge at step %d: %+v", i, r)
		}
		if !e.m.Pass(r.GetX(), r.GetZ(), core.SceneForQuest("plan")) {
			t.Fatalf("server returned an unwalkable position: %+v", r)
		}
	}
	if !blocked {
		t.Fatal("walking into river was never reported blocked")
	}
	beforeSync, _ := e.store.LoadPresence("p_test:1")
	// actor_server 把任务推进到 repair 之后；Sync 强制刷新地图机关，无需等缓存 TTL。
	e.dir.setQuest("p_test", 1, "farmer")
	synced := e.svc.Sync(testSession, &pb.C2SMoveSync{RequestId: "bridge-fixed", Epoch: 1})
	if synced.GetCode() != pb.MoveCode_MOVE_CODE_OK || synced.GetReset_() || synced.GetRevision() != beforeSync.Revision {
		t.Fatalf("Sync after repair: %+v", synced)
	}
	crossed := false
	for i := 0; i < 35; i++ {
		r := step()
		if r.GetCode() != pb.MoveCode_MOVE_CODE_OK || r.GetReset_() {
			t.Fatalf("walk to repaired bridge: %+v", r)
		}
		if !e.m.Pass(r.GetX(), r.GetZ(), core.SceneForQuest("farmer")) {
			t.Fatalf("crossed an obstacle after repair: %+v", r)
		}
		if r.GetZ() > 5.82 {
			crossed = true
			break
		}
	}
	if !crossed {
		t.Fatalf("did not cross repaired bridge; z=%v", synced.GetZ())
	}

	// 开市前 (10,0.35) 可站立；actor 推进到 open 之后 Sync，机关关闭把角色送回出生点。
	m := newMoveEnv(t)
	m.dir.addSave("p_test", 1, "open", core.Position{X: 10, Z: 0.35, Angle: 0})
	pre := m.enter(testSession, "enter-market")
	if pre.GetCode() != pb.MoveCode_MOVE_CODE_OK || !nearly(pre.GetX(), 10) {
		t.Fatalf("market pre-open Enter: %+v", pre)
	}
	m.dir.setQuest("p_test", 1, "bowl")
	opened := m.svc.Sync(testSession, &pb.C2SMoveSync{RequestId: "market-open", Epoch: pre.GetEpoch()})
	if opened.GetCode() != pb.MoveCode_MOVE_CODE_OK || !opened.GetReset_() ||
		!nearly(opened.GetX(), m.m.Spawn.X) || !nearly(opened.GetZ(), m.m.Spawn.Z) {
		t.Fatalf("opening market should evacuate blocked stall position: %+v", opened)
	}
	stored, _ := m.store.LoadPresence("p_test:1")
	if stored == nil || !nearly(stored.X, m.m.Spawn.X) || !nearly(stored.Z, m.m.Spawn.Z) {
		t.Fatalf("reset was not persisted: %+v", stored)
	}
}

func TestMultipleInteractiveServersUseEpochFencing(t *testing.T) {
	e := newMoveEnv(t)
	start := clearRayStart(t, e.m, core.SceneForQuest("plan"), 3.0)
	e.dir.addSave("p_test", 1, "plan", start)
	svcB := NewService(e.m, e.store, e.dir, "interactive-2", e.clk.time)
	sessionA := SessionKey{GateID: 1, SessionID: 42}
	sessionB := SessionKey{GateID: 2, SessionID: 77}
	enterA := e.enter(sessionA, "enter-a")
	e.clk.add(50)
	movedA := e.input(sessionA, enterA.GetEpoch(), 1, 127, 0, false)
	if movedA.GetCode() != pb.MoveCode_MOVE_CODE_OK {
		t.Fatalf("A first move: %+v", movedA)
	}
	// 另一个网关路由到另一台 interactive_server，用同一玩家 token/存档重新 Enter。
	// 新实例从共享 Mongo 读取 A 已移动后的坐标，而不是 actor 存档里的旧出生点。
	enterB := svcB.Enter(sessionB, &pb.C2SMoveEnter{RequestId: "enter-b", Token: testToken, Slot: 1})
	if enterB.GetCode() != pb.MoveCode_MOVE_CODE_OK || enterB.GetEpoch() != 2 || enterB.GetLastSeq() != 0 ||
		!nearly(enterB.GetX(), movedA.GetX()) || !nearly(enterB.GetZ(), movedA.GetZ()) {
		t.Fatalf("B Enter should take over from shared authoritative state: %+v", enterB)
	}
	// A 迟到的“上次 Enter 重试”不能暗中把所有权抢回来；只有新的 Enter request_id 才算新意图。
	staleEnter := e.svc.Enter(sessionA, &pb.C2SMoveEnter{RequestId: "enter-a", Token: testToken, Slot: 1})
	if staleEnter.GetCode() != pb.MoveCode_MOVE_CODE_REPLACED {
		t.Fatalf("stale Enter retry must not steal ownership back: %+v", staleEnter)
	}
	if doc, _ := e.store.LoadPresence("p_test:1"); doc == nil || doc.Epoch != 2 || doc.OwnerID != "interactive-2" {
		t.Fatalf("stale Enter retry changed ownership: %+v", doc)
	}
	// A 的旧会话已失去所有权：即使继续发输入，也不能写入新位置/刷新 revision。
	e.clk.add(50)
	stale := e.input(sessionA, enterA.GetEpoch(), 2, 127, 0, false)
	if stale.GetCode() != pb.MoveCode_MOVE_CODE_REPLACED {
		t.Fatalf("A must be fenced after B Enter: %+v", stale)
	}
	doc, _ := e.store.LoadPresence("p_test:1")
	if doc == nil || doc.Epoch != 2 || doc.OwnerID != "interactive-2" || !nearly(doc.X, movedA.GetX()) || doc.LastSeq != 0 {
		t.Fatalf("stale A changed the shared record: %+v", doc)
	}
	// B 的 seq 从 1 重新开始；位置从 A 最后确认的地方继续。
	movedB := svcB.Input(sessionB, &pb.C2SMoveInput{RequestId: "b1", Seq: 1, MoveX: 127, MoveZ: 0, Epoch: 2})
	if movedB.GetCode() != pb.MoveCode_MOVE_CODE_OK || movedB.GetLastSeq() != 1 ||
		!nearly(movedB.GetX()-movedA.GetX(), 0.1525) || movedB.GetRevision() != doc.Revision+1 {
		t.Fatalf("B move after takeover: %+v", movedB)
	}
	// B 重试自己同一个 Enter request_id 不重复接管。
	retryB := svcB.Enter(sessionB, &pb.C2SMoveEnter{RequestId: "enter-b", Token: testToken, Slot: 1})
	if retryB.GetEpoch() != 2 || retryB.GetLastSeq() != 1 || !nearly(retryB.GetX(), movedB.GetX()) {
		t.Fatalf("B Enter retry: %+v", retryB)
	}
	// A 重新 Enter = 玩家从旧连接切回：Last Enter Wins，epoch 到 3。
	enterA2 := e.enter(sessionA, "enter-a-again")
	if enterA2.GetEpoch() != 3 || enterA2.GetLastSeq() != 0 || !nearly(enterA2.GetX(), movedB.GetX()) {
		t.Fatalf("A re-Enter: %+v", enterA2)
	}
	e.clk.add(50)
	if r := svcB.Input(sessionB, &pb.C2SMoveInput{RequestId: "b-stale", Seq: 2, MoveX: 127, MoveZ: 0, Epoch: 2}); r.GetCode() != pb.MoveCode_MOVE_CODE_REPLACED {
		t.Fatalf("B should now be fenced: %+v", r)
	}
	movedA2 := e.input(sessionA, enterA2.GetEpoch(), 1, 127, 0, false)
	if movedA2.GetCode() != pb.MoveCode_MOVE_CODE_OK || movedA2.GetLastSeq() != 1 {
		t.Fatalf("A move after reclaim: %+v", movedA2)
	}
	// A 的旧新序号不能重放：同 epoch 的 seq1 只返回 duplicate。
	dupA := e.input(sessionA, enterA2.GetEpoch(), 1, -127, 0, true)
	if dupA.GetCode() != pb.MoveCode_MOVE_CODE_OK || !dupA.GetDuplicate() || !nearly(dupA.GetX(), movedA2.GetX()) {
		t.Fatalf("reclaimed session duplicate replay: %+v", dupA)
	}
}

func TestRestartRestoresPersistedPositionAndRejectsStaleAck(t *testing.T) {
	e := newMoveEnv(t)
	start := clearRayStart(t, e.m, core.SceneForQuest("plan"), 2.0)
	e.dir.addSave("p_test", 1, "plan", start)
	entered := e.enter(testSession, "enter")
	e.clk.add(50)
	moved := e.input(testSession, entered.GetEpoch(), 1, 127, 0, false)
	if moved.GetCode() != pb.MoveCode_MOVE_CODE_OK {
		t.Fatalf("move: %+v", moved)
	}

	// 模拟 interactive_server 重启：同一 ownerID 的新实例，内存会话全部丢失。
	svc2 := NewService(e.m, e.store, e.dir, "interactive-1", e.clk.time)
	if r := svc2.Input(testSession, &pb.C2SMoveInput{Seq: 2, MoveX: 127, MoveZ: 0, Epoch: 1}); r.GetCode() != pb.MoveCode_MOVE_CODE_NOT_ENTERED {
		t.Fatalf("after restart without Enter: %v", r.GetCode())
	}
	entered2 := svc2.Enter(testSession, &pb.C2SMoveEnter{RequestId: "enter-after-restart", Token: testToken, Slot: 1})
	if entered2.GetCode() != pb.MoveCode_MOVE_CODE_OK || entered2.GetEpoch() != 2 || entered2.GetLastSeq() != 0 ||
		!nearly(entered2.GetX(), moved.GetX()) || !nearly(entered2.GetZ(), moved.GetZ()) {
		t.Fatalf("position after restart: %+v", entered2)
	}
	e.clk.add(50)
	moved2 := svc2.Input(testSession, &pb.C2SMoveInput{Seq: 1, MoveX: 127, MoveZ: 0, Epoch: 2})
	if moved2.GetCode() != pb.MoveCode_MOVE_CODE_OK || !nearly(moved2.GetX()-moved.GetX(), 0.1525) {
		t.Fatalf("move after restart: %+v", moved2)
	}
}

// failUpdateStore 模拟位置写库失败，用于确认未落库的输入绝不回 OK。
type failUpdateStore struct {
	*core.MemoryPresenceStore
	mu   sync.Mutex
	fail bool
}

func (s *failUpdateStore) UpdatePresence(doc *core.Presence, expectedEpoch, expectedRevision uint64) (bool, error) {
	s.mu.Lock()
	fail := s.fail
	s.mu.Unlock()
	if fail {
		return false, errors.New("injected storage failure")
	}
	return s.MemoryPresenceStore.UpdatePresence(doc, expectedEpoch, expectedRevision)
}

func TestFailedPersistenceIsNotAcknowledged(t *testing.T) {
	e := newMoveEnv(t)
	start := clearRayStart(t, e.m, core.SceneForQuest("plan"), 2.0)
	e.dir.addSave("p_test", 1, "plan", start)
	store := &failUpdateStore{MemoryPresenceStore: core.NewMemoryPresenceStore()}
	svc := NewService(e.m, store, e.dir, "interactive-1", e.clk.time)
	entered := svc.Enter(testSession, &pb.C2SMoveEnter{RequestId: "enter", Token: testToken, Slot: 1})
	if entered.GetCode() != pb.MoveCode_MOVE_CODE_OK {
		t.Fatalf("enter: %+v", entered)
	}
	store.mu.Lock()
	store.fail = true
	store.mu.Unlock()
	e.clk.add(50)
	failed := svc.Input(testSession, &pb.C2SMoveInput{Seq: 1, MoveX: 127, MoveZ: 0, Epoch: entered.GetEpoch()})
	if failed.GetCode() != pb.MoveCode_MOVE_CODE_INTERNAL {
		t.Fatalf("store failure must not return OK: %+v", failed)
	}
	doc, _ := store.LoadPresence("p_test:1")
	if doc == nil || doc.LastSeq != 0 || doc.Revision != 1 || !nearly(doc.X, start.X) {
		t.Fatalf("failed input mutated stored state: %+v", doc)
	}
	// 客户端用同一 seq 重试（先恢复存储）。服务端上次没有推进 seq，所以这是正常的新输入。
	store.mu.Lock()
	store.fail = false
	store.mu.Unlock()
	e.clk.add(40)
	ok := svc.Input(testSession, &pb.C2SMoveInput{Seq: 1, MoveX: 127, MoveZ: 0, Epoch: entered.GetEpoch()})
	if ok.GetCode() != pb.MoveCode_MOVE_CODE_OK || ok.GetElapsedMs() != 90 || ok.GetLastSeq() != 1 {
		t.Fatalf("retry after storage recovery: %+v", ok)
	}
}

func TestProtocolNumbersAndRoutes(t *testing.T) {
	// 这个测试读实际路由表；go test 可能以任意工作目录运行，但 gateway_server 的
	// 初始化器会把相对路径解析到 Server 根目录。
	info := gateway_server.ProtocolDistributeInfo
	want := map[string]uint16{"C2SMoveEnter": 13, "C2SMoveInput": 14, "C2SMoveSync": 15, "S2CMoveState": 16}
	for name, num := range want {
		if info.ProtoNameMap[name] != num || info.ProtoNumArray[num] != name {
			t.Fatalf("protocol %s number mismatch: map=%d array=%q", name, info.ProtoNameMap[name], info.ProtoNumArray[num])
		}
		target := "interactive_server"
		if name == "S2CMoveState" {
			target = "gateway_server"
		}
		if got := info.ProtoDistributeArray[num]; got != target {
			t.Fatalf("%s routed to %q want %q", name, got, target)
		}
	}
	if info.ProtoVersion != "20261222MoveV1" {
		t.Fatalf("protocol version=%q", info.ProtoVersion)
	}
}
