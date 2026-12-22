// 真实链路端到端测试：客户端 TCP socket → gateway_server → actor_server/game →
// MongoDB/Memcached → 原路返回。默认跳过；先按 docs/game_server.md 启动网关与 actor
// 以及数据库/缓存，再执行：
//
//	$env:YUNXI_E2E_ADDR="127.0.0.1:7891"; go test ./test/game -run TestGameEndToEnd -v
package game_test

import (
	"bufio"
	"crypto/rand"
	"encoding/binary"
	"encoding/hex"
	"io"
	"net"
	"os"
	"strings"
	"testing"
	"time"

	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	pb "mixture/proto/mutual_pb/pb"
	"mixture/src/gateway_server"
)

type tcpClient struct {
	conn net.Conn
	r    *bufio.Reader
}

// wireMarshal / wireUnmarshal 跟随服务端 system.txt 的 protocolType：
// protobuf 模式用二进制；json 模式用标准 Protobuf JSON 映射。
func wireMarshal(msg proto.Message) ([]byte, error) {
	if gateway_server.ProtocolDistributeInfo.ProtocolType == "json" {
		return protojson.MarshalOptions{UseProtoNames: true}.Marshal(msg)
	}
	return proto.Marshal(msg)
}

func wireUnmarshal(data []byte, msg proto.Message) error {
	if gateway_server.ProtocolDistributeInfo.ProtocolType == "json" {
		return protojson.UnmarshalOptions{DiscardUnknown: true}.Unmarshal(data, msg)
	}
	return proto.Unmarshal(data, msg)
}

func dialGateway(t *testing.T, addr string) *tcpClient {
	t.Helper()
	conn, err := net.DialTimeout("tcp", addr, 3*time.Second)
	if err != nil {
		t.Fatalf("dial gateway: %v", err)
	}
	return &tcpClient{conn: conn, r: bufio.NewReader(conn)}
}

func (c *tcpClient) close() { _ = c.conn.Close() }

// call 发送一个协议并读取一个响应（协议号 2 字节大端 + payload）。
func (c *tcpClient) call(t *testing.T, name string, msg proto.Message) (string, []byte) {
	t.Helper()
	table := gateway_server.ProtocolDistributeInfo
	num, ok := table.ProtoNameMap[name]
	if !ok {
		t.Fatalf("protocol %s not registered", name)
	}
	payload, err := wireMarshal(msg)
	if err != nil {
		t.Fatalf("marshal %s: %v", name, err)
	}
	body := make([]byte, 2+len(payload))
	binary.BigEndian.PutUint16(body, num)
	copy(body[2:], payload)
	head := make([]byte, 2)
	binary.BigEndian.PutUint16(head, uint16(len(body)))
	_ = c.conn.SetDeadline(time.Now().Add(5 * time.Second))
	if _, err := c.conn.Write(append(head, body...)); err != nil {
		t.Fatalf("write %s: %v", name, err)
	}
	hdr := make([]byte, 2)
	if _, err := io.ReadFull(c.r, hdr); err != nil {
		t.Fatalf("read header: %v", err)
	}
	n := int(binary.BigEndian.Uint16(hdr))
	if n < 2 || n > int(gateway_server.MaxPacketBodySize) {
		t.Fatalf("bad response length %d", n)
	}
	respBody := make([]byte, n)
	if _, err := io.ReadFull(c.r, respBody); err != nil {
		t.Fatalf("read body: %v", err)
	}
	respNum := binary.BigEndian.Uint16(respBody[:2])
	respName := table.ProtoNumArray[respNum]
	return respName, respBody[2:]
}

func (c *tcpClient) stateCall(t *testing.T, name string, msg proto.Message) *pb.S2CGameState {
	t.Helper()
	respName, payload := c.call(t, name, msg)
	if respName != "S2CGameState" {
		t.Fatalf("%s response protocol = %q want S2CGameState", name, respName)
	}
	out := new(pb.S2CGameState)
	if err := wireUnmarshal(payload, out); err != nil {
		t.Fatalf("unmarshal %s response: %v", name, err)
	}
	return out
}

func (c *tcpClient) ackCall(t *testing.T, name string, msg proto.Message) *pb.S2CGameAck {
	t.Helper()
	respName, payload := c.call(t, name, msg)
	if respName != "S2CGameAck" {
		t.Fatalf("%s response protocol = %q want S2CGameAck", name, respName)
	}
	out := new(pb.S2CGameAck)
	if err := wireUnmarshal(payload, out); err != nil {
		t.Fatalf("unmarshal ack: %v", err)
	}
	return out
}

func randomToken(t *testing.T) string {
	t.Helper()
	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		t.Fatal(err)
	}
	return "e2e-" + hex.EncodeToString(buf)
}

func TestGameEndToEnd(t *testing.T) {
	addr := os.Getenv("YUNXI_E2E_ADDR")
	if addr == "" {
		t.Skip("set YUNXI_E2E_ADDR (e.g. 127.0.0.1:7891) and start gateway_server + actor_server to run")
	}
	token := randomToken(t)
	c := dialGateway(t, addr)
	defer c.close()

	// 1) 未进入游戏时，业务请求应被拒绝。
	pre := c.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "pre"})
	if pre.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("sync before enter: code=%v msg=%s", pre.GetCode(), pre.GetMessage())
	}

	// 2) 首次进入：服务端建立账号+存档，返回完整快照。
	enter := c.stateCall(t, "C2SGameEnter", &pb.C2SGameEnter{RequestId: "e1", Token: token, Slot: 1})
	if enter.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("enter: code=%v msg=%s", enter.GetCode(), enter.GetMessage())
	}
	if enter.GetPlayerId() == "" || enter.GetVersion() != 1 || enter.GetState().GetHero().GetQuest() != "letter" {
		t.Fatalf("enter snapshot: %+v", enter)
	}
	if enter.Token != "" {
		t.Fatal("client supplied token should not be echoed")
	}
	if enter.GetState().GetDay() != 0 || enter.GetState().GetHour() != 9 || enter.GetState().GetPop() != 28 {
		t.Fatalf("fresh town wrong: %+v", enter.GetState())
	}
	if enter.GetState().GetHero().GetBag().GetGoods()[20001] != 3 || len(enter.GetState().GetLevels()) != 18 {
		t.Fatalf("fresh bag/levels wrong")
	}
	if enter.GetClock().GetRunning() {
		t.Fatal("clock should start paused until first story step")
	}

	// 3) 完成第一节（陆舟就在出生点交互半径内）。
	cmd1 := &pb.C2SGameCommand{RequestId: "e2e-1-" + token, ExpectedVersion: 1, Action: "complete", Place: "lu"}
	r1 := c.stateCall(t, "C2SGameCommand", cmd1)
	if r1.GetCode() != pb.GameCode_GAME_CODE_OK || r1.GetVersion() != 2 || r1.GetState().GetHero().GetQuest() != "plan" {
		t.Fatalf("complete letter: code=%v v=%d msg=%s", r1.GetCode(), r1.GetVersion(), r1.GetMessage())
	}
	if !strings.Contains(r1.GetMessage(), "半幅桥图") || !r1.GetClock().GetRunning() {
		t.Fatalf("complete letter response: %s clock=%+v", r1.GetMessage(), r1.GetClock())
	}
	// 4) 重试同一 request_id：只回放，不再发奖。
	r1b := c.stateCall(t, "C2SGameCommand", cmd1)
	if !r1b.GetReplayed() || r1b.GetVersion() != 2 || r1b.GetMessage() != r1.GetMessage() ||
		r1b.GetState().GetHero().GetFame() != r1.GetState().GetHero().GetFame() {
		t.Fatalf("replay: replayed=%v v=%d", r1b.GetReplayed(), r1b.GetVersion())
	}
	// 5) 过期版本 → 冲突，response 带最新快照。
	stale := c.stateCall(t, "C2SGameCommand", &pb.C2SGameCommand{
		RequestId: "e2e-stale-" + token, ExpectedVersion: 1, Action: "complete", Place: "lu",
	})
	if stale.GetCode() != pb.GameCode_GAME_CODE_VERSION_CONFLICT || stale.GetVersion() != 2 {
		t.Fatalf("stale version: code=%v v=%d", stale.GetCode(), stale.GetVersion())
	}
	// 6) 同步位置后完成第二节。
	ack := c.ackCall(t, "C2SGameMove", &pb.C2SGameMove{RequestId: "m1-" + token, X: -1.44, Z: 7.83, Angle: 0})
	if ack.GetCode() != pb.GameCode_GAME_CODE_OK || ack.GetVersion() != 2 {
		t.Fatalf("move ack: %+v", ack)
	}
	r2 := c.stateCall(t, "C2SGameCommand", &pb.C2SGameCommand{
		RequestId: "e2e-2-" + token, ExpectedVersion: 2, Action: "complete", Place: "gu",
	})
	if r2.GetCode() != pb.GameCode_GAME_CODE_OK || r2.GetVersion() != 3 || r2.GetState().GetHero().GetQuest() != "timber" {
		t.Fatalf("complete plan: code=%v v=%d msg=%s", r2.GetCode(), r2.GetVersion(), r2.GetMessage())
	}
	// 7) 移动到矿场并采集。
	if ack = c.ackCall(t, "C2SGameMove", &pb.C2SGameMove{RequestId: "m2-" + token, X: 19.8, Z: -20, Angle: 0}); ack.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("move 2: %+v", ack)
	}
	g := c.stateCall(t, "C2SGameCommand", &pb.C2SGameCommand{
		RequestId: "e2e-gather-" + token, ExpectedVersion: 3, Action: "gather", Place: "mine",
	})
	if g.GetCode() != pb.GameCode_GAME_CODE_OK || g.GetVersion() != 4 || g.GetState().GetHero().GetBag().GetGoods()[30003] != 3 || g.GetState().GetOre() != 0 {
		t.Fatalf("gather: code=%v v=%d msg=%s", g.GetCode(), g.GetVersion(), g.GetMessage())
	}
	// 8) 日志分页：账本应有 3 笔（第一节、第二节、矿场采集）。
	logRespName, logPayload := c.call(t, "C2SGameLog", &pb.C2SGameLog{RequestId: "log-" + token, Kind: "ledger", Limit: 10})
	if logRespName != "S2CGameLogPage" {
		t.Fatalf("log response protocol = %s", logRespName)
	}
	page := new(pb.S2CGameLogPage)
	if err := wireUnmarshal(logPayload, page); err != nil {
		t.Fatal(err)
	}
	if page.GetCode() != pb.GameCode_GAME_CODE_OK || page.GetTotal() != 3 || len(page.GetLines()) != 3 {
		t.Fatalf("ledger page: %+v", page)
	}
	if !strings.Contains(page.GetLines()[0], "青石矿场") {
		t.Fatalf("newest ledger line = %q", page.GetLines()[0])
	}
	// 9) Sync 返回最新状态，版本不因读取而增加。
	sync := c.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "sync-" + token})
	if sync.GetCode() != pb.GameCode_GAME_CODE_OK || sync.GetVersion() != 4 || sync.GetState().GetHero().GetQuest() != "timber" {
		t.Fatalf("sync: %+v", sync)
	}
	if sync.GetState().GetHero().GetX() != 19.8 || sync.GetState().GetHero().GetZ() != -20 {
		t.Fatalf("hero position not persisted: %v,%v", sync.GetState().GetHero().GetX(), sync.GetState().GetHero().GetZ())
	}

	// 10) 断开并用同一 token 重新连接：进度、位置、背包都从 MongoDB 恢复。
	c.close()
	c2 := dialGateway(t, addr)
	defer c2.close()
	if r := c2.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "pre2"}); r.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("new connection should not inherit session: %v", r.GetCode())
	}
	enter2 := c2.stateCall(t, "C2SGameEnter", &pb.C2SGameEnter{RequestId: "e2", Token: token, Slot: 0})
	if enter2.GetCode() != pb.GameCode_GAME_CODE_OK || enter2.GetVersion() != 4 || enter2.GetState().GetHero().GetQuest() != "timber" {
		t.Fatalf("re-enter after reconnect: code=%v v=%d quest=%s", enter2.GetCode(), enter2.GetVersion(), enter2.GetState().GetHero().GetQuest())
	}
	if enter2.GetState().GetHero().GetBag().GetGoods()[30003] != 3 || enter2.GetState().GetHero().GetX() != 19.8 {
		t.Fatal("bag/position lost after reconnect")
	}
	if enter2.GetPlayerId() != enter.GetPlayerId() {
		t.Fatal("player id changed after reconnect")
	}
	// 11) 第二册是独立的初始存档。
	enter3 := c2.stateCall(t, "C2SGameEnter", &pb.C2SGameEnter{RequestId: "e3", Token: token, Slot: 2})
	if enter3.GetCode() != pb.GameCode_GAME_CODE_OK || enter3.GetVersion() != 1 || enter3.GetState().GetHero().GetQuest() != "letter" {
		t.Fatalf("slot 2 should be independent fresh save: code=%v v=%d quest=%s", enter3.GetCode(), enter3.GetVersion(), enter3.GetState().GetHero().GetQuest())
	}
	if enter3.GetPlayerId() != enter.GetPlayerId() {
		t.Fatal("slot 2 should belong to the same player")
	}
}
