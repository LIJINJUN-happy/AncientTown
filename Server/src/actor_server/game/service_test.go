package game

import (
	"fmt"
	"math"
	"strings"
	"testing"
	"time"

	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	pb "mixture/proto/mutual_pb/pb"
	rules "mixture/src/game"
	"mixture/src/gateway_server"
	movement "mixture/src/movement"
)

type testClock struct{ now time.Time }

func (c *testClock) add(ms int64) { c.now = c.now.Add(time.Duration(ms) * time.Millisecond) }

func newTestEnv() (*Service, *MemoryStore, *testClock) {
	clk := &testClock{now: time.UnixMilli(1_700_000_000_000)}
	store := NewMemoryStore()
	svc := NewService(store, func() time.Time { return clk.now })
	return svc, store, clk
}

var testSession = SessionKey{GateID: 1, SessionID: 42}

func enterMust(t *testing.T, svc *Service, key SessionKey, token string, slot uint32) *pb.S2CGameState {
	t.Helper()
	resp := svc.Enter(key, &pb.C2SGameEnter{RequestId: "enter", Token: token, Slot: slot})
	if resp.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("Enter failed: %v %s", resp.GetCode(), resp.GetMessage())
	}
	return resp
}

// placeHero 模拟 interactive_server 的权威位置已经更新。actor 测试直接写
// 共享位置存储来准备场景，和客户端没有任何“上报坐标”的接口对应。
func placeHero(t *testing.T, svc *Service, playerID string, slot uint32, x, z, angle float64) {
	t.Helper()
	presence, ok := svc.presence.(*movement.MemoryPresenceStore)
	if !ok {
		t.Fatal("actor unit tests require the in-memory presence store")
	}
	id := fmt.Sprintf("%s:%d", playerID, slot)
	doc, err := presence.LoadPresence(id)
	if err != nil {
		t.Fatal(err)
	}
	if doc == nil {
		doc = &movement.Presence{
			ID: id, PlayerID: playerID, Slot: slot, MapID: "yunxi", MapVersion: 3,
			X: x, Z: z, Angle: angle, Epoch: 1, Revision: 1, OwnerID: "actor-test",
		}
		if err := presence.CreatePresence(doc); err != nil {
			t.Fatal(err)
		}
		return
	}
	oldEpoch, oldRevision := doc.Epoch, doc.Revision
	doc.X, doc.Z, doc.Angle = x, z, angle
	doc.Revision++
	matched, err := presence.UpdatePresence(doc, oldEpoch, oldRevision)
	if err != nil || !matched {
		t.Fatalf("place hero: matched=%v err=%v", matched, err)
	}
}

func TestEnterCreatesPlayerAndSlotsAreIndependent(t *testing.T) {
	svc, store, _ := newTestEnv()
	r := enterMust(t, svc, testSession, "", 1)
	if r.PlayerId == "" || !strings.HasPrefix(r.PlayerId, "p_") || r.Slot != 1 || r.Version != 1 {
		t.Fatalf("unexpected enter response: %+v", r)
	}
	if len(r.Token) < 16 || !validToken(r.Token) {
		t.Fatalf("server token invalid: %q", r.Token)
	}
	st := r.State
	if st.Hero.Quest != "letter" || st.Hero.Coins != 24 || st.Hero.Meal != -1 {
		t.Fatalf("new hero wrong: %+v", st.Hero)
	}
	if st.Day != 0 || st.Hour != 9 || st.Pop != 28 || st.Cash != 320 || st.Rice != 186 || st.Wood != 96 || st.Mood != 86 {
		t.Fatalf("new town wrong: %+v", st)
	}
	if len(st.Levels) != 18 || st.Levels[0] != 1 {
		t.Fatalf("levels = %v", st.Levels)
	}
	if st.Hero.Bag.Capacity != 40 || len(st.Hero.Bag.Goods) != 5 || st.Hero.Bag.Goods[20001] != 3 {
		t.Fatalf("bag = %+v", st.Hero.Bag)
	}
	if r.Clock == nil || r.Clock.Running || r.Clock.Speed != 1 || r.Clock.ServerTimeMs == 0 {
		t.Fatalf("clock = %+v", r.Clock)
	}
	if r.HistoryTotal != 2 || r.LedgerTotal != 0 || r.Rank != "异乡人" || r.Growth != "水患初歇" {
		t.Fatalf("derived: %+v", r)
	}
	if len(st.History) != 0 || len(st.Hero.Bag.Ledger) != 0 {
		t.Fatal("snapshots must not carry full history/ledger")
	}

	// 同一 token 再次进入：同一玩家、同一存档，不重复发令牌。
	key2 := SessionKey{GateID: 1, SessionID: 43}
	r2 := enterMust(t, svc, key2, r.Token, 1)
	if r2.PlayerId != r.PlayerId || r2.Token != "" || r2.Version != 1 {
		t.Fatalf("re-enter mismatch: %+v", r2)
	}
	if !proto.Equal(r.State, r2.State) {
		t.Fatal("re-enter should return identical state")
	}

	// 第二册与第一册完全独立。
	key3 := SessionKey{GateID: 1, SessionID: 44}
	r3 := enterMust(t, svc, key3, r.Token, 2)
	if r3.PlayerId != r.PlayerId || r3.Slot != 2 || r3.Token != "" || r3.Version != 1 {
		t.Fatalf("slot 2 enter: %+v", r3)
	}
	// 修改第一册不影响第二册。
	res := svc.Command(key2, &pb.C2SGameCommand{RequestId: "c1", ExpectedVersion: 1, Action: "complete", Place: "lu"})
	if res.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("complete letter: %v %s", res.GetCode(), res.GetMessage())
	}
	r3again := enterMust(t, svc, key3, r.Token, 2)
	if r3again.State.Hero.Quest != "letter" || r3again.Version != 1 {
		t.Fatalf("slot 2 was affected by slot 1: %+v", r3again)
	}

	// 客户端自带的随机令牌：首次即创建账号，响应不回显令牌；重试得到同一账号。
	myToken := "abcdefghijklmnopqrstuvwxyz0123456789_-"
	k4 := SessionKey{GateID: 1, SessionID: 45}
	r4 := enterMust(t, svc, k4, myToken, 1)
	if r4.Token != "" || r4.PlayerId == r.PlayerId || r4.Version != 1 {
		t.Fatalf("client token enter: %+v", r4)
	}
	k5 := SessionKey{GateID: 1, SessionID: 46}
	r5 := enterMust(t, svc, k5, myToken, 0) // slot 0 视为 1
	if r5.PlayerId != r4.PlayerId || r5.Slot != 1 || !proto.Equal(r4.State, r5.State) {
		t.Fatalf("client token retry: %+v vs %+v", r5, r4)
	}

	// 不合法输入。
	for _, tc := range []struct {
		req  *pb.C2SGameEnter
		code pb.GameCode
	}{
		{&pb.C2SGameEnter{Slot: 3}, pb.GameCode_GAME_CODE_INVALID_REQUEST},
		{&pb.C2SGameEnter{Token: "short", Slot: 1}, pb.GameCode_GAME_CODE_UNAUTHENTICATED},
		{&pb.C2SGameEnter{Token: strings.Repeat("x", 20) + "!bad", Slot: 1}, pb.GameCode_GAME_CODE_UNAUTHENTICATED},
	} {
		resp := svc.Enter(SessionKey{GateID: 1, SessionID: 99}, tc.req)
		if resp.GetCode() != tc.code {
			t.Fatalf("enter %+v code=%v want %v", tc.req, resp.GetCode(), tc.code)
		}
	}
	if len(store.players) != 2 {
		t.Fatalf("players=%d want 2", len(store.players))
	}
	if len(store.saves) != 3 {
		t.Fatalf("saves=%d want 3", len(store.saves))
	}
}

func TestCommandFlowIdempotencyAndVersion(t *testing.T) {
	svc, _, clk := newTestEnv()
	e := enterMust(t, svc, testSession, "", 1)

	// 未进入的会话不能提交命令。
	other := SessionKey{GateID: 1, SessionID: 777}
	if r := svc.Command(other, &pb.C2SGameCommand{RequestId: "x", ExpectedVersion: 1, Action: "complete", Place: "lu"}); r.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("not entered code=%v", r.GetCode())
	}
	// 缺请求编号/未知动作：无效请求，版本不变。
	if r := svc.Command(testSession, &pb.C2SGameCommand{ExpectedVersion: 1, Action: "complete", Place: "lu"}); r.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST {
		t.Fatalf("missing request id code=%v", r.GetCode())
	}
	if r := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "hack", ExpectedVersion: 1, Action: "delete_all"}); r.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST {
		t.Fatalf("unknown action code=%v", r.GetCode())
	}
	// 距离不足/地点不对：规则拒绝且不涨版本。
	if r := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "far", ExpectedVersion: 1, Action: "complete", Place: "gu"}); r.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED || r.Version != 1 {
		t.Fatalf("remote complete: code=%v version=%d msg=%s", r.GetCode(), r.Version, r.Message)
	}

	cmd := &pb.C2SGameCommand{RequestId: "c1", ExpectedVersion: 1, Action: "complete", Place: "lu"}
	r := svc.Command(testSession, cmd)
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.Version != 2 {
		t.Fatalf("complete letter: code=%v v=%d msg=%s", r.GetCode(), r.Version, r.Message)
	}
	if !strings.HasPrefix(r.Message, "半幅桥图 · 威望 +8 · 白面馒头 ×1") {
		t.Fatalf("complete message = %q", r.Message)
	}
	if r.State.Hero.Quest != "plan" || r.State.Hero.Fame != 8 || r.State.Hero.Coins != 24 {
		t.Fatalf("after letter state: quest=%s fame=%d", r.State.Hero.Quest, r.State.Hero.Fame)
	}
	if r.Clock == nil || !r.Clock.Running || r.Clock.Speed != 1 {
		t.Fatalf("clock should auto start after first story step: %+v", r.Clock)
	}
	if r.Replayed {
		t.Fatal("first execution must not be marked replayed")
	}

	// 同一 request_id 重试：返回完全相同的旧响应，不再发奖。
	r2 := svc.Command(testSession, cmd)
	if !r2.Replayed || r2.Version != 2 || !proto.Equal(r.State, r2.State) || r2.Message != r.Message {
		t.Fatalf("replay mismatch: replayed=%v v=%d", r2.Replayed, r2.Version)
	}
	if got := svc.records[e.PlayerId+":1"].State.Hero.Fame; got != 8 {
		t.Fatalf("fame after replay = %d want 8", got)
	}
	if got := svc.records[e.PlayerId+":1"].State.Hero.Coins; got != 24 {
		t.Fatalf("coins after replay = %d want 24", got)
	}

	// 新请求但版本落后 → 冲突，并返回最新快照。
	c := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "c-stale", ExpectedVersion: 1, Action: "complete", Place: "lu"})
	if c.GetCode() != pb.GameCode_GAME_CODE_VERSION_CONFLICT || c.Version != 2 || c.State.Hero.Quest != "plan" {
		t.Fatalf("stale version: code=%v v=%d", c.GetCode(), c.Version)
	}

	// 时钟不动时版本不变。
	clk.add(5000)
	s := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "s1"})
	if s.Version != 2 || s.State.Hero.Quest != "plan" {
		t.Fatalf("sync changed version: %d", s.Version)
	}

	// 走到顾青处完成 plan（位置由 authoritative presence 更新，客户端不能上报）。
	placeHero(t, svc, e.PlayerId, 1, -1.44, 7.83, 0)
	r3 := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "c2", ExpectedVersion: 2, Action: "complete", Place: "gu"})
	if r3.GetCode() != pb.GameCode_GAME_CODE_OK || r3.Version != 3 || r3.State.Hero.Quest != "timber" {
		t.Fatalf("complete plan: code=%v v=%d msg=%s", r3.GetCode(), r3.Version, r3.Message)
	}
	// 采集：成功 +1 版本；同日重复被拒且版本不变。
	placeHero(t, svc, e.PlayerId, 1, 19.8, -20, 0)
	g := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "g1", ExpectedVersion: 3, Action: "gather", Place: "mine"})
	if g.GetCode() != pb.GameCode_GAME_CODE_OK || g.Version != 4 || g.State.Hero.Bag.Goods[30003] != 3 || g.State.Ore != 0 {
		t.Fatalf("gather: code=%v v=%d goods=%v ore=%d", g.GetCode(), g.Version, g.State.Hero.Bag.Goods, g.State.Ore)
	}
	g2 := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "g2", ExpectedVersion: 4, Action: "gather", Place: "mine"})
	if g2.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED || g2.Message != "今天已采过，明日再来" || g2.Version != 4 {
		t.Fatalf("second gather: code=%v msg=%s v=%d", g2.GetCode(), g2.Message, g2.Version)
	}
	// 未结算时间进入的请求状态可见：Sync 覆盖全部字段。
	s = svc.Sync(testSession, &pb.C2SGameSync{})
	if s.State.Hero.Bag.Goods[30003] != 3 || s.State.Hero.Quest != "timber" || s.Version != 4 {
		t.Fatalf("sync state wrong: %+v", s.State.Hero.Bag)
	}

	// 使用/捐赠：把采集到的铁矿石捐给镇库，个人威望 +1。
	use := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "u1", ExpectedVersion: 4, Action: "use", ItemId: 30003})
	if use.GetCode() != pb.GameCode_GAME_CODE_OK || use.Version != 5 || use.State.Ore != 1 || use.State.Hero.Fame != 15 || use.State.Hero.Bag.Merit != 0 {
		t.Fatalf("use donate: code=%v msg=%s v=%d ore=%d", use.GetCode(), use.Message, use.Version, use.State.Ore)
	}
	// 缺参数/不可用物品等规则拒绝。
	use2 := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "u2", ExpectedVersion: 5, Action: "use", ItemId: 99999})
	if use2.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED || use2.Version != 5 {
		t.Fatalf("bad use: code=%v v=%d", use2.GetCode(), use2.Version)
	}
}

func TestClockSpeedPauseAndIdleAutoPause(t *testing.T) {
	svc, _, clk := newTestEnv()
	enterMust(t, svc, testSession, "", 1)
	// 未完成第一节时也可以手动启动时钟。
	start := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "k0", ExpectedVersion: 1, Running: true, Speed: 1})
	if start.GetCode() != pb.GameCode_GAME_CODE_OK || start.Version != 1 || !start.Clock.Running {
		t.Fatalf("manual start: %+v", start)
	}
	if start.Clock.Speed != 1 {
		t.Fatalf("speed = %d", start.Clock.Speed)
	}
	clk.add(ClockMsPerGameHour) // 1x 下 75 秒 = 1 游戏小时
	s := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "k1"})
	if math.Abs(s.State.Hour-10) > 1e-6 || s.Version != 1 || !s.Clock.Running {
		t.Fatalf("after 75s at 1x: hour=%v running=%v version=%d", s.State.Hour, s.Clock.Running, s.Version)
	}
	// 5 倍速：15 秒 = 1 游戏小时。
	c := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "k2", ExpectedVersion: 1, Running: true, Speed: 5})
	if c.GetCode() != pb.GameCode_GAME_CODE_OK || c.Clock.Speed != 5 {
		t.Fatalf("set speed 5: %+v", c)
	}
	clk.add(ClockMsPerGameHour / 5)
	s = svc.Sync(testSession, &pb.C2SGameSync{})
	if math.Abs(s.State.Hour-11) > 1e-6 || s.State.Day != 0 {
		t.Fatalf("after 15s at 5x: hour=%v day=%d", s.State.Hour, s.State.Day)
	}
	// 暂停后时间不再走。
	if p := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "k3", ExpectedVersion: 1, Running: false, Speed: 5}); p.Clock.Running {
		t.Fatalf("pause failed: %+v", p.Clock)
	}
	clk.add(60_000)
	s = svc.Sync(testSession, &pb.C2SGameSync{})
	if math.Abs(s.State.Hour-11) > 1e-6 || s.Clock.Running {
		t.Fatalf("paused clock advanced: hour=%v running=%v", s.State.Hour, s.Clock.Running)
	}
	// 非法速度/过期版本。
	if r := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "bad", Running: true, Speed: 3}); r.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST {
		t.Fatalf("speed 3 accepted: %v", r.GetCode())
	}
	if r := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "bad2", ExpectedVersion: 99, Running: true, Speed: 1}); r.GetCode() != pb.GameCode_GAME_CODE_VERSION_CONFLICT {
		t.Fatalf("clock conflict code=%v", r.GetCode())
	}
	// 重新以 1 倍速运行，然后 180 秒没有任何请求：仍只结算 120 秒（现在是 1.6 游戏小时）并自动暂停。
	run := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "k4", ExpectedVersion: 1, Running: true, Speed: 1})
	if !run.Clock.Running || run.Clock.Speed != 1 {
		t.Fatalf("resume: %+v", run.Clock)
	}
	clk.add(180_000)
	s = svc.Sync(testSession, &pb.C2SGameSync{})
	wantDay := int32(0)
	wantHour := 12.6
	if s.State.Day != wantDay || math.Abs(s.State.Hour-wantHour) > 1e-6 {
		t.Fatalf("idle settle: day=%d hour=%v want %d/%v", s.State.Day, s.State.Hour, wantDay, wantHour)
	}
	if s.Clock.Running {
		t.Fatal("clock should auto pause after idle grace")
	}
	if len(s.Events) != 0 {
		t.Fatalf("120s idle grace should no longer span a whole day: %v", s.Events)
	}
	clk.add(60_000)
	s2 := svc.Sync(testSession, &pb.C2SGameSync{})
	if s2.State.Day != wantDay || math.Abs(s2.State.Hour-wantHour) > 1e-6 {
		t.Fatalf("auto-paused clock kept advancing: day=%d hour=%v", s2.State.Day, s2.State.Hour)
	}
}

func TestOneGameDayTakesThirtyMinutesAtNormalSpeed(t *testing.T) {
	if ClockMsPerGameHour != 75_000 || ClockMsPerGameHour*24 != 30*60*1000 {
		t.Fatalf("expected 30 minutes/day at speed 1, got %d ms per game hour", ClockMsPerGameHour)
	}
	svc, _, clk := newTestEnv()
	enterMust(t, svc, testSession, "", 1)
	if r := svc.Clock(testSession, &pb.C2SGameClock{RequestId: "day-timer", ExpectedVersion: 1, Running: true, Speed: 1}); r.GetCode() != pb.GameCode_GAME_CODE_OK || !r.Clock.Running {
		t.Fatalf("start clock: %+v", r)
	}
	var s *pb.S2CGameState
	// 每 5 秒一次心跳，避免触发 120 秒无请求自动暂停；共 360 次 = 30 分钟。
	for i := 0; i < 360; i++ {
		clk.add(5_000)
		s = svc.Sync(testSession, &pb.C2SGameSync{RequestId: fmt.Sprintf("day-tick-%d", i)})
		if s.GetCode() != pb.GameCode_GAME_CODE_OK {
			t.Fatalf("tick %d: %v %s", i, s.GetCode(), s.GetMessage())
		}
	}
	if s.State.Day != 1 || math.Abs(s.State.Hour-9) > 1e-6 {
		t.Fatalf("after 30 active minutes: day=%d hour=%v, want day=1 hour=9", s.State.Day, s.State.Hour)
	}
}

func TestPersistenceRestartAndReceiptReplay(t *testing.T) {
	svc, store, clk := newTestEnv()
	e := enterMust(t, svc, testSession, "", 1)
	first := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "c1", ExpectedVersion: 1, Action: "complete", Place: "lu"})
	if first.GetCode() != pb.GameCode_GAME_CODE_OK || first.Version != 2 {
		t.Fatalf("first complete: %v %s", first.GetCode(), first.Message)
	}
	// “重启”：新的 Service 实例共用同一存储，内存会话和缓存全部丢失。
	svc2 := NewService(store, func() time.Time { return clk.now })
	if r := svc2.Command(testSession, &pb.C2SGameCommand{RequestId: "c1", ExpectedVersion: 1, Action: "complete", Place: "lu"}); r.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("fresh service should require Enter, got %v", r.GetCode())
	}
	e2 := enterMust(t, svc2, testSession, e.Token, 1)
	if e2.Version != 2 || e2.State.Hero.Quest != "plan" || !e2.Clock.Running {
		t.Fatalf("state after restart: v=%d quest=%s clock=%+v", e2.Version, e2.State.Hero.Quest, e2.Clock)
	}
	// 重试重启前已完成的请求：命中持久化的幂等回执，不重复发奖。
	replay := svc2.Command(testSession, &pb.C2SGameCommand{RequestId: "c1", ExpectedVersion: 1, Action: "complete", Place: "lu"})
	if !replay.Replayed || replay.Version != 2 || !strings.HasPrefix(replay.Message, "半幅桥图") {
		t.Fatalf("persisted replay: replayed=%v v=%d msg=%s", replay.Replayed, replay.Version, replay.Message)
	}
	if got := svc2.records[e.PlayerId+":1"].State.Hero.Fame; got != 8 {
		t.Fatalf("fame after replay=%d", got)
	}
	// 位置未同步时 still 在原处（出生点），不能远程完成顾青。
	far := svc2.Command(testSession, &pb.C2SGameCommand{RequestId: "c2", ExpectedVersion: 2, Action: "complete", Place: "gu"})
	if far.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED || far.Version != 2 {
		t.Fatalf("remote after restart: %v v=%d", far.GetCode(), far.Version)
	}
	placeHero(t, svc2, e.PlayerId, 1, -1.44, 7.83, 0)
	ok := svc2.Command(testSession, &pb.C2SGameCommand{RequestId: "c2b", ExpectedVersion: 2, Action: "complete", Place: "gu"})
	if ok.GetCode() != pb.GameCode_GAME_CODE_OK || ok.Version != 3 {
		t.Fatalf("after move: %v %s", ok.GetCode(), ok.Message)
	}
	// 重新加载的 Service 看到最新版本。
	svc3 := NewService(store, func() time.Time { return clk.now })
	e3 := enterMust(t, svc3, SessionKey{GateID: 1, SessionID: 500}, e.Token, 1)
	if e3.Version != 3 || e3.State.Hero.Quest != "timber" {
		t.Fatalf("third load: v=%d quest=%s", e3.Version, e3.State.Hero.Quest)
	}
	// 持久化文档里保存的是与客户端同构的完整 JSON（含日志）。
	doc, _ := store.LoadSave(e.PlayerId + ":1")
	if !strings.Contains(doc.StateJSON, `"history":`) || !strings.Contains(doc.StateJSON, `"ledger":`) {
		t.Fatalf("state json should contain full logs: %.120s", doc.StateJSON)
	}
	if doc.Version != 3 || len(doc.Receipts) != 2 {
		t.Fatalf("doc version=%d receipts=%d", doc.Version, len(doc.Receipts))
	}
}

func TestLegacyMoveRejectedAndLogPaging(t *testing.T) {
	svc, _, _ := newTestEnv()
	e := enterMust(t, svc, testSession, "", 1)
	// 旧 Move 接口一律拒绝，即使坐标看起来在合法范围内；actor 不能再改位置。
	for _, req := range []*pb.C2SGameMove{
		{RequestId: "legacy", X: 1.25, Z: 2.5, Angle: 0.75},
		{X: math.NaN(), Z: 0}, {X: 19.8, Z: -20},
	} {
		ack := rejectLegacyMove(req)
		if ack.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST || ack.GetRequestId() != req.GetRequestId() {
			t.Fatalf("legacy move %+v was not rejected: %+v", req, ack)
		}
	}
	before := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "before"})
	if before.GetState().GetHero().GetX() != 5.15 || before.GetState().GetHero().GetZ() != 6.74 || before.Version != 1 {
		t.Fatalf("legacy move changed authoritative position: %+v", before.GetState().GetHero())
	}
	// 只为日志分页测试准备记录。
	rec := svc.records[e.PlayerId+":1"]
	if rec.State.Hero.X != 5.15 {
		t.Fatal("unexpected cached position")
	}

	// 直接构造长日志，验证分页、倒序与字节预算。
	rec.State.History = make([]string, 25)
	for i := range rec.State.History {
		rec.State.History[i] = fmt.Sprintf("history-%02d", i)
	}
	rec.State.Hero.Bag.Ledger = make([]string, 45)
	for i := range rec.State.Hero.Bag.Ledger {
		rec.State.Hero.Bag.Ledger[i] = fmt.Sprintf("ledger-%02d", i)
	}
	p1 := svc.Log(testSession, &pb.C2SGameLog{RequestId: "l1", Kind: "history", Limit: 10})
	if p1.GetCode() != pb.GameCode_GAME_CODE_OK || p1.Total != 25 || len(p1.Lines) != 10 || p1.Lines[0] != "history-24" || p1.Lines[9] != "history-15" || p1.NextOffset != 10 {
		t.Fatalf("log page1: %+v", p1)
	}
	p2 := svc.Log(testSession, &pb.C2SGameLog{Kind: "history", Offset: 10, Limit: 10})
	if len(p2.Lines) != 10 || p2.Lines[0] != "history-14" || p2.NextOffset != 20 {
		t.Fatalf("log page2: %+v", p2)
	}
	p3 := svc.Log(testSession, &pb.C2SGameLog{Kind: "history", Offset: 20, Limit: 10})
	if len(p3.Lines) != 5 || p3.Lines[4] != "history-00" || p3.NextOffset != 25 {
		t.Fatalf("log page3: %+v", p3)
	}
	p4 := svc.Log(testSession, &pb.C2SGameLog{Kind: "history", Offset: 25})
	if len(p4.Lines) != 0 || p4.NextOffset != 25 || p4.Offset != 25 {
		t.Fatalf("log page4: %+v", p4)
	}
	if p := svc.Log(testSession, &pb.C2SGameLog{Kind: "history", Limit: 999}); len(p.Lines) != 20 {
		t.Fatalf("limit cap failed: %d", len(p.Lines))
	}
	led := svc.Log(testSession, &pb.C2SGameLog{Kind: "ledger", Limit: 3})
	if len(led.Lines) != 3 || led.Total != 45 || led.Lines[0] != "ledger-44" {
		t.Fatalf("ledger page: %+v", led)
	}
	if r := svc.Log(testSession, &pb.C2SGameLog{Kind: "nonsense"}); r.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST {
		t.Fatalf("bad kind: %v", r.GetCode())
	}
	if r := svc.Log(SessionKey{GateID: 1, SessionID: 888}, &pb.C2SGameLog{}); r.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("log not entered: %v", r.GetCode())
	}
	// 单行 ~400 字节，20 行超过 3000 字节预算 → 本页自动少于 20 行。
	big := strings.Repeat("云", 133) // 399 bytes
	for i := range rec.State.History {
		rec.State.History[i] = big
	}
	pbPage := svc.Log(testSession, &pb.C2SGameLog{Kind: "history", Limit: 20})
	used := 0
	for _, line := range pbPage.Lines {
		used += len(line)
	}
	if len(pbPage.Lines) >= 20 || used > logPageByteLimit {
		t.Fatalf("byte budget not applied: lines=%d bytes=%d", len(pbPage.Lines), used)
	}
}

// failingPresenceReader 模拟共享位置存储暂时不可用：actor 不能退回旧坐标继续放行交互。
type failingPresenceReader struct{}

func (failingPresenceReader) LoadPresence(string) (*movement.Presence, error) {
	return nil, fmt.Errorf("injected presence read failure")
}
func (failingPresenceReader) CreatePresence(*movement.Presence) error {
	return fmt.Errorf("unavailable")
}
func (failingPresenceReader) UpdatePresence(*movement.Presence, uint64, uint64) (bool, error) {
	return false, fmt.Errorf("unavailable")
}

func TestActorReadsAuthoritativePresenceAndFailsClosed(t *testing.T) {
	svc, _, _ := newTestEnv()
	e := enterMust(t, svc, testSession, "", 1)
	// 完成第一节后到达顾青的位置由 interactive_server 记录，actor 只读。
	if r := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "letter", ExpectedVersion: 1, Action: "complete", Place: "lu"}); r.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("complete letter: %v %s", r.GetCode(), r.Message)
	}
	if r := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "too-far", ExpectedVersion: 2, Action: "complete", Place: "gu"}); r.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED {
		t.Fatalf("should be too far before authoritative move: %v", r.GetCode())
	}
	placeHero(t, svc, e.PlayerId, 1, -1.44, 7.83, 0.4)
	s := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "at-gu"})
	if s.GetCode() != pb.GameCode_GAME_CODE_OK || s.State.Hero.X != -1.44 || s.State.Hero.Z != 7.83 || s.State.Hero.Angle != 0.4 {
		t.Fatalf("snapshot did not read authoritative presence: %+v", s.State.GetHero())
	}
	if s.Version != 2 {
		t.Fatalf("reading presence must not change version: %d", s.Version)
	}
	if r := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "at-gu-now", ExpectedVersion: 2, Action: "complete", Place: "gu"}); r.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("command at authoritative position: %v %s", r.GetCode(), r.Message)
	}
	// 原始 game_saves 中的坐标可能因其它请求的 CAS 保存而较旧；下一次读取仍要由
	// presence 覆盖，不能用旧存档的快照放行或把客户端拉回旧地点。
	doc, _ := svc.store.LoadSave(e.PlayerId + ":1")
	if doc == nil || !strings.Contains(doc.StateJSON, `"x":-1.44`) {
		t.Fatalf("latest persisted game save should carry last refreshed position: %s", doc.StateJSON)
	}
	// presence 读取失败时同步直接失败，不沿用内存里的旧坐标。
	svc.presence = failingPresenceReader{}
	if failed := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "presence-down"}); failed.GetCode() != pb.GameCode_GAME_CODE_INTERNAL {
		t.Fatalf("presence outage must fail closed: %v", failed.GetCode())
	}
	if failed := svc.Command(testSession, &pb.C2SGameCommand{RequestId: "presence-down-cmd", ExpectedVersion: 3, Action: "gather", Place: "mine"}); failed.GetCode() != pb.GameCode_GAME_CODE_INTERNAL {
		t.Fatalf("command during presence outage must fail closed: %v", failed.GetCode())
	}
}

func solveCanal() []int {
	tiles := append([]int(nil), rules.Canals...)
	for _, label := range []int{4, 1, 1, 2, 8, 9, 9, 6} {
		i := label - 1
		tiles[i] = rules.Rotate(tiles[i])
	}
	return tiles
}

func TestFullChapterThroughServiceAndPacketBudget(t *testing.T) {
	for _, route := range []string{"kitchen", "trade"} {
		t.Run(route, func(t *testing.T) {
			svc, _, _ := newTestEnv()
			e := enterMust(t, svc, testSession, "", 1)
			version := e.Version
			answers := map[string][]int32{
				"join":    {1, 2, 0},
				"herb":    {2, 1},
				"rubbing": {2, 3, 0, 1},
			}
			c := solveCanal()
			answers["canal"] = make([]int32, len(c))
			for i, v := range c {
				answers["canal"][i] = int32(v)
			}
			cmdNo := 0
			biggestProto, biggestJSON := 0, 0
			checkSize := func(resp *pb.S2CGameState) {
				data, err := proto.Marshal(resp)
				if err != nil {
					t.Fatal(err)
				}
				if len(data) > biggestProto {
					biggestProto = len(data)
				}
				if len(data) > 4092 {
					t.Fatalf("protobuf snapshot %d exceeds payload limit 4092", len(data))
				}
				j, err := protojson.MarshalOptions{UseProtoNames: true, EmitUnpopulated: true}.Marshal(resp)
				if err != nil {
					t.Fatal(err)
				}
				if len(j) > biggestJSON {
					biggestJSON = len(j)
				}
				if len(j) > 4092 {
					t.Fatalf("json snapshot %d exceeds payload limit 4092", len(j))
				}
			}
			checkSize(e)
			for _, step := range rules.Steps {
				rec := svc.records[e.PlayerId+":1"]
				obj := rec.State.Objective()
				if obj == nil {
					t.Fatalf("no objective at step %s", step.ID)
				}
				ids := obj.At
				if step.ID == "order" {
					want := "grain"
					if route == "trade" {
						want = "pot"
					}
					if len(ids) != 1 || ids[0] != want {
						t.Fatalf("order target = %v want %s", ids, want)
					}
				}
				for _, id := range ids {
					pl, ok := rules.Places[id]
					if !ok {
						t.Fatalf("unknown place %s", id)
					}
					placeHero(t, svc, e.PlayerId, 1, pl.X, pl.Z, 0)
					cmdNo++
					cmd := &pb.C2SGameCommand{
						RequestId: fmt.Sprintf("play-%s-%d", route, cmdNo), ExpectedVersion: version,
						Action: "complete", Place: id, Answer: answers[step.Puzzle], Choice: route,
					}
					resp := svc.Command(testSession, cmd)
					if resp.GetCode() != pb.GameCode_GAME_CODE_OK {
						t.Fatalf("complete %s at %s: %v %s", step.ID, id, resp.GetCode(), resp.Message)
					}
					if resp.Version != version+1 {
						t.Fatalf("version after %s = %d want %d", step.ID, resp.Version, version+1)
					}
					version = resp.Version
					checkSize(resp)
				}
			}
			final := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "final"})
			checkSize(final)
			st := final.State
			if st.Hero.Quest != "end" || st.Hero.Fame != 165 || st.Hero.Route != route {
				t.Fatalf("final hero: quest=%s fame=%d route=%s", st.Hero.Quest, st.Hero.Fame, st.Hero.Route)
			}
			if st.Pop != 31 || st.Pop > int32(rules.Cap(&svc.records[e.PlayerId+":1"].State)) {
				t.Fatalf("final pop=%d", st.Pop)
			}
			if final.LedgerTotal != 18 {
				t.Fatalf("ledger total = %d want 18", final.LedgerTotal)
			}
			t.Logf("route=%s biggest snapshot: protobuf=%d json=%d bytes", route, biggestProto, biggestJSON)
			// 账簿分页仍可读。
			led := svc.Log(testSession, &pb.C2SGameLog{RequestId: "led", Kind: "ledger", Limit: 20})
			if led.GetCode() != pb.GameCode_GAME_CODE_OK || led.Total != 18 || len(led.Lines) != 18 {
				t.Fatalf("ledger page at end: %+v", led)
			}
		})
	}
}

func TestCodecSupportsBothProtocolModes(t *testing.T) {
	old := gateway_server.ProtocolDistributeInfo.ProtocolType
	defer func() { gateway_server.ProtocolDistributeInfo.ProtocolType = old }()

	gateway_server.ProtocolDistributeInfo.ProtocolType = "json"
	for _, payload := range []string{
		`{"request_id":"j1","expected_version":3,"action":"complete","place":"lu","answer":[1,2]}`,
		`{"requestId":"j2","expectedVersion":4,"action":"complete","place":"gu"}`,
	} {
		req := new(pb.C2SGameCommand)
		if err := decodeRequest([]byte(payload), req); err != nil {
			t.Fatalf("json decode %s: %v", payload, err)
		}
		if req.GetAction() != "complete" || req.GetPlace() == "" {
			t.Fatalf("json decoded fields: %+v", req)
		}
	}
	resp := &pb.S2CGameState{
		Code: pb.GameCode_GAME_CODE_OK, RequestId: "j", Version: 7, Message: "好",
		State: &pb.GameSave{Hero: &pb.GameHero{Quest: "letter", Bag: &pb.GameBag{Goods: map[int32]int32{20001: 3}}}},
	}
	data, err := encodeResponse(resp)
	if err != nil {
		t.Fatalf("json encode: %v", err)
	}
	if !strings.Contains(string(data), `"expected_version"`) && !strings.Contains(string(data), `"request_id"`) {
		t.Fatalf("json should use snake_case field names: %s", data)
	}
	if !strings.Contains(string(data), `"GAME_CODE_OK"`) {
		t.Fatalf("json enum should be symbolic: %s", data)
	}
	back := new(pb.S2CGameState)
	if err := protojson.Unmarshal(data, back); err != nil {
		t.Fatalf("json roundtrip: %v", err)
	}
	if back.GetVersion() != 7 || back.GetState().GetHero().GetBag().GetGoods()[20001] != 3 {
		t.Fatalf("json roundtrip lost fields: %+v", back)
	}

	gateway_server.ProtocolDistributeInfo.ProtocolType = "protobuf"
	req := new(pb.C2SGameCommand)
	if err := decodeRequest([]byte(`{"request_id":"x"}`), req); err == nil {
		t.Fatal("protobuf mode should reject JSON payload")
	}
	bin, _ := encodeResponse(resp)
	back = new(pb.S2CGameState)
	if err := decodeRequest(bin, back); err != nil || back.GetVersion() != 7 {
		t.Fatalf("protobuf roundtrip: %v %+v", err, back)
	}
}

func TestWardrobeCommandsThroughService(t *testing.T) {
	svc, _, _ := newTestEnv()
	e := enterMust(t, svc, testSession, "", 1)
	if len(e.State.Hero.Closet) != 3 || e.State.Hero.Closet[0] != 60001 ||
		e.State.Hero.Outfit["robe"] != 60001 || e.State.Hero.Outfit["head"] != 60011 ||
		e.State.Hero.Outfit["feet"] != 60021 {
		t.Fatalf("initial wardrobe snapshot wrong: closet=%v outfit=%v", e.State.Hero.Closet, e.State.Hero.Outfit)
	}
	cmd := func(id string, version uint32, action string, item int32, slot string) *pb.S2CGameState {
		t.Helper()
		return svc.Command(testSession, &pb.C2SGameCommand{
			RequestId: id, ExpectedVersion: version, Action: action, ItemId: item, Slot: slot,
		})
	}
	// 出生点不在锦绣坊：购买被拒；未拥有的衣着不能穿。
	if r := cmd("w-far", 1, "buy_outfit", 60002, ""); r.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED ||
		r.GetMessage() != "请先到锦绣坊" || r.GetVersion() != 1 {
		t.Fatalf("buy far: code=%v msg=%q v=%d", r.GetCode(), r.GetMessage(), r.GetVersion())
	}
	if r := cmd("w-unowned", 1, "equip", 60005, ""); r.GetCode() != pb.GameCode_GAME_CODE_RULE_REJECTED ||
		r.GetMessage() != "尚未获得这件衣着" || r.GetVersion() != 1 {
		t.Fatalf("equip unowned: code=%v msg=%q", r.GetCode(), r.GetMessage())
	}

	// 测试夹具直接给私钱并模拟 interactive_server 的权威位置。
	rec := svc.records[e.PlayerId+":1"]
	rec.State.Hero.Coins = 1000
	pl := rules.Places["silkShop"]
	placeHero(t, svc, e.PlayerId, 1, pl.X, pl.Z, 0)

	r := cmd("w-buy", 1, "buy_outfit", 60002, "")
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetVersion() != 2 ||
		r.GetMessage() != "锦绣坊 · 购入绣梅春衫 · 私钱 -180 文" ||
		r.GetState().Hero.Coins != 820 || !containsInt32(r.GetState().Hero.Closet, 60002) {
		t.Fatalf("buy outfit: code=%v v=%d msg=%q coins=%d", r.GetCode(), r.GetVersion(), r.GetMessage(), r.GetState().Hero.Coins)
	}
	r = cmd("w-equip", 2, "equip", 60002, "")
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetVersion() != 3 ||
		!strings.HasPrefix(r.GetMessage(), "换上 绣梅春衫 · 战力 ") ||
		r.GetState().Hero.Outfit["robe"] != 60002 {
		t.Fatalf("equip outfit: code=%v v=%d msg=%q robe=%d", r.GetCode(), r.GetVersion(), r.GetMessage(), r.GetState().Hero.Outfit["robe"])
	}
	// 锦绣坊买丝绸后裁工匠围裳。
	r = svc.Command(testSession, &pb.C2SGameCommand{
		RequestId: "w-silk", ExpectedVersion: 3, Action: "trade",
		Shop: "silkShop", Side: "buy", ItemId: 30011, Quantity: 1,
	})
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetState().Hero.Coins != 740 {
		t.Fatalf("buy silk: code=%v msg=%q coins=%d", r.GetCode(), r.GetMessage(), r.GetState().Hero.Coins)
	}
	r = cmd("w-craft", 4, "craft_outfit", 60003, "")
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetVersion() != 5 ||
		r.GetMessage() != "制成衣着「工匠围裳」 · 私钱 -80 文" ||
		r.GetState().Hero.Coins != 660 || r.GetState().Hero.Bag.Goods[30001] != 1 ||
		!containsInt32(r.GetState().Hero.Closet, 60003) {
		t.Fatalf("craft outfit: code=%v v=%d msg=%q coins=%d", r.GetCode(), r.GetVersion(), r.GetMessage(), r.GetState().Hero.Coins)
	}
	r = cmd("w-equip-apron", 5, "equip", 60003, "")
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetState().Hero.Outfit["robe"] != 60003 {
		t.Fatalf("equip apron: code=%v msg=%q", r.GetCode(), r.GetMessage())
	}
	r = cmd("w-takeoff-feet", 6, "unequip", 0, "feet")
	if r.GetCode() != pb.GameCode_GAME_CODE_OK || r.GetVersion() != 7 || r.GetState().Hero.Outfit["feet"] != 0 {
		t.Fatalf("unequip feet: code=%v v=%d feet=%d", r.GetCode(), r.GetVersion(), r.GetState().Hero.Outfit["feet"])
	}
	// 换装后新的快照同样通过重复请求与重进恢复（缓存/存储均写入新字段）。
	sync := svc.Sync(testSession, &pb.C2SGameSync{RequestId: "w-sync"})
	if sync.GetState().Hero.Outfit["robe"] != 60003 || sync.GetState().Hero.Outfit["feet"] != 0 ||
		sync.GetState().Hero.Outfit["head"] != 60011 || len(sync.GetState().Hero.Closet) != 5 {
		t.Fatalf("sync wardrobe snapshot: outfit=%v closet=%v", sync.GetState().Hero.Outfit, sync.GetState().Hero.Closet)
	}
}

func containsInt32(s []int32, v int32) bool {
	for _, x := range s {
		if x == v {
			return true
		}
	}
	return false
}

func TestWorstCaseSnapshotStillFitsPacketBudget(t *testing.T) {
	st := rules.Start()
	st.Hero.Quest = "end"
	st.Hero.Route = "kitchen"
	st.Hero.Found = []string{"beam", "pine", "oak"}
	st.Hero.Notes = []string{"page1", "page2", "page3"}
	for _, it := range rules.Items {
		st.Hero.Bag.Goods[it.ID] = it.Limit
		st.Hero.Bag.Waiting[it.ID] = it.Limit
		st.Hero.Bag.Unread = append(st.Hero.Bag.Unread, it.ID)
	}
	for i := 0; i < 18; i++ {
		st.Used[i] = 3_000_000
		st.Levels[i] = 4
	}
	st.Hero.Bag.Capacity = 100
	st.Hero.Bag.Boost = 123.456
	st.Day = 365
	st.Hour = 23.5
	st.Pop = 55
	st.Cash, st.Rice, st.Wood, st.Herbs, st.Ore, st.Tea = 9_999_999, 9_999_999, 9_999_999, 999_999, 999_999, 999_999
	st.Mood = 100
	st.Finished("festival")
	long := strings.Repeat("灯", 60)
	st.History = make([]string, 40)
	st.Hero.Bag.Ledger = make([]string, 40)
	for i := range st.History {
		st.History[i] = long
		st.Hero.Bag.Ledger[i] = long
	}
	events := make([]string, 10)
	for i := range events {
		events[i] = long
	}
	rec := &cachedRecord{
		Doc: &SaveDocument{ID: "p_x:1", PlayerID: "p_1234567890abcdef", Slot: 1, Version: 1 << 30,
			Clock: SaveClock{Running: true, Speed: 5}},
		State: st,
	}
	svc := NewService(NewMemoryStore(), nil)
	resp := &pb.S2CGameState{Code: pb.GameCode_GAME_CODE_OK, Message: strings.Repeat("长", 100), Replayed: true}
	svc.fillSnapshot(resp, rec, 1_700_000_000_000, events)
	protoSize := proto.Size(resp)
	jsonData, err := protojson.MarshalOptions{UseProtoNames: true, EmitUnpopulated: true}.Marshal(resp)
	if err != nil {
		t.Fatal(err)
	}
	t.Logf("worst-case snapshot: protobuf=%d json=%d bytes", protoSize, len(jsonData))
	if protoSize > 4092 || len(jsonData) > 4092 {
		t.Fatalf("worst-case snapshot exceeds payload budget: protobuf=%d json=%d", protoSize, len(jsonData))
	}
}

func TestProtocolTablesRegisterGameMessages(t *testing.T) {
	info := gateway_server.ProtocolDistributeInfo
	want := map[string]uint16{
		"C2SGameEnter": 4, "C2SGameCommand": 5, "C2SGameMove": 6, "C2SGameClock": 7,
		"C2SGameSync": 8, "C2SGameLog": 9, "S2CGameState": 10, "S2CGameAck": 11, "S2CGameLogPage": 12,
		"C2STest": 1, "S2CTestRet": 2, "S2CBroadcast": 3,
	}
	for name, num := range want {
		if got, ok := info.ProtoNameMap[name]; !ok || got != num {
			t.Fatalf("protocol %s number=%d ok=%v want %d", name, got, ok, num)
		}
		if info.ProtoNumArray[num] != name {
			t.Fatalf("ProtoNumArray[%d]=%q want %s", num, info.ProtoNumArray[num], name)
		}
	}
	for _, name := range []string{"C2SGameEnter", "C2SGameCommand", "C2SGameMove", "C2SGameClock", "C2SGameSync", "C2SGameLog"} {
		if got := info.ProtoDistributeArray[info.ProtoNameMap[name]]; got != "actor_server" {
			t.Fatalf("%s routed to %q", name, got)
		}
	}
	for _, name := range []string{"S2CGameState", "S2CGameAck", "S2CGameLogPage"} {
		if got := info.ProtoDistributeArray[info.ProtoNameMap[name]]; got != "gateway_server" {
			t.Fatalf("%s routed to %q", name, got)
		}
	}
}
