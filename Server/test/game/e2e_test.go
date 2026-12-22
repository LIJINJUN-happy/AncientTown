// 真实链路端到端测试：客户端 TCP socket → gateway_server → actor_server/game 与
// interactive_server/movement → MongoDB/Memcached → 原路返回。默认跳过；先按
// docs/movement_server.md 启动网关、actor_server 1、interactive_server 1 与 Mongo/memcached，
// 再执行：
//
//	$env:YUNXI_E2E_ADDR="127.0.0.1:7891"; go test ./test/game -run TestGameEndToEnd -v
package game_test

import (
	"bufio"
	"crypto/rand"
	"encoding/binary"
	"encoding/hex"
	"io"
	"math"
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

func (c *tcpClient) moveCall(t *testing.T, name string, msg proto.Message) *pb.S2CMoveState {
	t.Helper()
	respName, payload := c.call(t, name, msg)
	if respName != "S2CMoveState" {
		t.Fatalf("%s response protocol = %q want S2CMoveState", name, respName)
	}
	out := new(pb.S2CMoveState)
	if err := wireUnmarshal(payload, out); err != nil {
		t.Fatalf("unmarshal movement response: %v", err)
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

func closeFloat(a, b float64) bool { return math.Abs(a-b) < 1e-8 }

// TestGameEndToEnd 覆盖两次网关路由的协作：
// actor_server 仍是游戏状态/动作所有者；interactive_server 是位置所有者。
// 不合法/重复的输入都不能改位置，actor 的快照与交互读取 interactive 的权威位置。
func TestGameEndToEnd(t *testing.T) {
	addr := os.Getenv("YUNXI_E2E_ADDR")
	if addr == "" {
		t.Skip("set YUNXI_E2E_ADDR (e.g. 127.0.0.1:7891) and start gateway_server + actor_server + interactive_server to run")
	}
	token := randomToken(t)
	c := dialGateway(t, addr)
	defer c.close()

	// 1) 未进入游戏时，业务请求应被拒绝。
	pre := c.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "pre"})
	if pre.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("sync before enter: code=%v msg=%s", pre.GetCode(), pre.GetMessage())
	}
	// 移动接口要求 actor 已经创建玩家+存档；只有 token 但不能凭空创建新身份。
	if r := c.moveCall(t, "C2SMoveEnter", &pb.C2SMoveEnter{RequestId: "move-before-game", Token: randomToken(t), Slot: 1}); r.GetCode() != pb.MoveCode_MOVE_CODE_UNAUTHENTICATED {
		t.Fatalf("move enter with unknown token: code=%v msg=%s", r.GetCode(), r.GetMessage())
	}

	// 2) 首次进入：服务端建立账号+存档，返回完整快照。
	enter := c.stateCall(t, "C2SGameEnter", &pb.C2SGameEnter{RequestId: "e1", Token: token, Slot: 1})
	if enter.GetCode() != pb.GameCode_GAME_CODE_OK {
		t.Fatalf("enter: code=%v msg=%s", enter.GetCode(), enter.GetMessage())
	}
	if enter.GetPlayerId() == "" || enter.GetVersion() != 1 || enter.GetState().GetHero().GetQuest() != "letter" {
		t.Fatalf("enter snapshot: %+v", enter)
	}
	if enter.GetState().GetHero().GetX() != 5.15 || enter.GetState().GetHero().GetZ() != 6.74 {
		t.Fatalf("fresh spawn mismatch: %+v", enter.GetState().GetHero())
	}

	// 3) 完成第一节；回执重放、过期版本冲突仍由 actor_server 负责。
	cmd1 := &pb.C2SGameCommand{RequestId: "e2e-1-" + token, ExpectedVersion: 1, Action: "complete", Place: "lu"}
	r1 := c.stateCall(t, "C2SGameCommand", cmd1)
	if r1.GetCode() != pb.GameCode_GAME_CODE_OK || r1.GetVersion() != 2 || r1.GetState().GetHero().GetQuest() != "plan" {
		t.Fatalf("complete letter: code=%v v=%d msg=%s", r1.GetCode(), r1.GetVersion(), r1.GetMessage())
	}
	r1b := c.stateCall(t, "C2SGameCommand", cmd1)
	if !r1b.GetReplayed() || r1b.GetVersion() != 2 || r1b.GetMessage() != r1.GetMessage() {
		t.Fatalf("receipt replay: replayed=%v v=%d", r1b.GetReplayed(), r1b.GetVersion())
	}
	stale := c.stateCall(t, "C2SGameCommand", &pb.C2SGameCommand{
		RequestId: "e2e-stale-" + token, ExpectedVersion: 1, Action: "complete", Place: "lu",
	})
	if stale.GetCode() != pb.GameCode_GAME_CODE_VERSION_CONFLICT || stale.GetVersion() != 2 {
		t.Fatalf("stale version: code=%v v=%d", stale.GetCode(), stale.GetVersion())
	}

	// 4) 客户端仍可以发旧 C2SGameMove（兼容路由），但 actor 必须拒绝，位置不变。
	legacy := c.ackCall(t, "C2SGameMove", &pb.C2SGameMove{RequestId: "legacy-" + token, X: -1.44, Z: 7.83, Angle: 0})
	if legacy.GetCode() != pb.GameCode_GAME_CODE_INVALID_REQUEST || !strings.Contains(legacy.GetMessage(), "已停用") {
		t.Fatalf("legacy client-authored move was not rejected: %+v", legacy)
	}
	unchanged := c.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "after-legacy"})
	if unchanged.GetCode() != pb.GameCode_GAME_CODE_OK || unchanged.GetState().GetHero().GetX() != 5.15 || unchanged.GetState().GetHero().GetZ() != 6.74 {
		t.Fatalf("legacy move changed position: %+v", unchanged.GetState().GetHero())
	}

	// 5) 新移动协议走 gateway → interactive_server，位置从共享存档快照初始化。
	me := c.moveCall(t, "C2SMoveEnter", &pb.C2SMoveEnter{RequestId: "move-enter-" + token, Token: token, Slot: 1})
	if me.GetCode() != pb.MoveCode_MOVE_CODE_OK || me.GetEpoch() == 0 || me.GetMapId() != "yunxi" ||
		me.GetMapVersion() != 1 || me.GetLastSeq() != 0 || !closeFloat(me.GetX(), 5.15) || !closeFloat(me.GetZ(), 6.74) {
		t.Fatalf("move enter: %+v", me)
	}

	// 6) 真实等待后发送一个向北的意图。客户端没有上报任何目标坐标。
	time.Sleep(70 * time.Millisecond)
	in1 := c.moveCall(t, "C2SMoveInput", &pb.C2SMoveInput{
		RequestId: "move-1-" + token, Seq: 1, MoveX: 0, MoveZ: 127, Epoch: me.GetEpoch(),
	})
	if in1.GetCode() != pb.MoveCode_MOVE_CODE_OK || in1.GetLastSeq() != 1 || in1.GetElapsedMs() == 0 ||
		in1.GetElapsedMs() > me.GetMaxElapsedMs() || in1.GetZ() <= 6.74 || !closeFloat(in1.GetX(), 5.15) {
		t.Fatalf("first authoritative input: %+v", in1)
	}
	if moved := in1.GetZ() - 6.74; moved > 3.05*float64(in1.GetElapsedMs())/1000+1e-6 {
		t.Fatalf("moved %.6f beyond server time budget (%dms): %+v", moved, in1.GetElapsedMs(), in1)
	}
	// actor 快照不再返回自己的旧坐标，而是读取 interactive_server 的权威位置。
	after := c.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "after-move-" + token})
	hero := after.GetState().GetHero()
	if after.GetCode() != pb.GameCode_GAME_CODE_OK || after.GetVersion() != 2 ||
		!closeFloat(hero.GetX(), in1.GetX()) || !closeFloat(hero.GetZ(), in1.GetZ()) || !closeFloat(hero.GetAngle(), in1.GetAngle()) {
		t.Fatalf("actor snapshot did not hydrate authoritative position: %+v from %+v", hero, in1)
	}

	// 7) 相同 seq 的重发：回当前坐标且 duplicate=true，不再次移动。
	dup := c.moveCall(t, "C2SMoveInput", &pb.C2SMoveInput{
		RequestId: "move-1-duplicate-" + token, Seq: 1, MoveX: 127, MoveZ: 127, Run: true, Epoch: me.GetEpoch(),
	})
	if dup.GetCode() != pb.MoveCode_MOVE_CODE_OK || !dup.GetDuplicate() || dup.GetLastSeq() != 1 ||
		!closeFloat(dup.GetX(), in1.GetX()) || !closeFloat(dup.GetZ(), in1.GetZ()) {
		t.Fatalf("duplicate seq changed state: %+v", dup)
	}
	// 8) 跳过 seq2 直接发 seq4：拒绝且返回可续发的 last_seq。
	gap := c.moveCall(t, "C2SMoveInput", &pb.C2SMoveInput{
		RequestId: "move-gap-" + token, Seq: 4, MoveX: 127, MoveZ: 0, Epoch: me.GetEpoch(),
	})
	if gap.GetCode() != pb.MoveCode_MOVE_CODE_SEQUENCE_GAP || gap.GetLastSeq() != 1 || !closeFloat(gap.GetX(), in1.GetX()) {
		t.Fatalf("sequence gap accepted: %+v", gap)
	}
	time.Sleep(60 * time.Millisecond)
	in2 := c.moveCall(t, "C2SMoveInput", &pb.C2SMoveInput{
		RequestId: "move-2-" + token, Seq: 2, MoveX: 0, MoveZ: -127, Run: true, Epoch: me.GetEpoch(),
	})
	if in2.GetCode() != pb.MoveCode_MOVE_CODE_OK || in2.GetLastSeq() != 2 || in2.GetElapsedMs() == 0 || in2.GetZ() >= in1.GetZ() {
		t.Fatalf("second authoritative input: %+v", in2)
	}
	// Sync 刷新地图状态并回显当前权威位置，不产生位移或推进 seq。
	ms := c.moveCall(t, "C2SMoveSync", &pb.C2SMoveSync{RequestId: "move-sync-" + token, Epoch: me.GetEpoch()})
	if ms.GetCode() != pb.MoveCode_MOVE_CODE_OK || ms.GetLastSeq() != 2 || ms.GetReset_() ||
		!closeFloat(ms.GetX(), in2.GetX()) || !closeFloat(ms.GetZ(), in2.GetZ()) {
		t.Fatalf("move sync: %+v", ms)
	}

	// 9) 断开并重连：actor Enter 和移动 Enter 都要重新做，但位置由共享权威记录恢复。
	c.close()
	c2 := dialGateway(t, addr)
	defer c2.close()
	if r := c2.stateCall(t, "C2SGameSync", &pb.C2SGameSync{RequestId: "pre2"}); r.GetCode() != pb.GameCode_GAME_CODE_NOT_ENTERED {
		t.Fatalf("new connection should not inherit actor session: %v", r.GetCode())
	}
	enter2 := c2.stateCall(t, "C2SGameEnter", &pb.C2SGameEnter{RequestId: "e2", Token: token, Slot: 0})
	if enter2.GetCode() != pb.GameCode_GAME_CODE_OK || enter2.GetVersion() != 2 || enter2.GetState().GetHero().GetQuest() != "plan" ||
		!closeFloat(enter2.GetState().GetHero().GetX(), in2.GetX()) || !closeFloat(enter2.GetState().GetHero().GetZ(), in2.GetZ()) {
		t.Fatalf("re-enter after reconnect lost authoritative position: %+v", enter2.GetState().GetHero())
	}
	me2 := c2.moveCall(t, "C2SMoveEnter", &pb.C2SMoveEnter{RequestId: "move-enter-2-" + token, Token: token, Slot: 2})
	if me2.GetCode() != pb.MoveCode_MOVE_CODE_NOT_FOUND {
		t.Fatalf("slot 2 has no game save and must not invent one: %+v", me2)
	}
	me2 = c2.moveCall(t, "C2SMoveEnter", &pb.C2SMoveEnter{RequestId: "move-enter-3-" + token, Token: token, Slot: 1})
	if me2.GetCode() != pb.MoveCode_MOVE_CODE_OK || me2.GetEpoch() <= me.GetEpoch() || me2.GetLastSeq() != 0 ||
		!closeFloat(me2.GetX(), in2.GetX()) || !closeFloat(me2.GetZ(), in2.GetZ()) {
		t.Fatalf("movement re-enter after reconnect: %+v", me2)
	}
	time.Sleep(60 * time.Millisecond)
	in3 := c2.moveCall(t, "C2SMoveInput", &pb.C2SMoveInput{
		RequestId: "move-3-" + token, Seq: 1, MoveX: 0, MoveZ: 127, Epoch: me2.GetEpoch(),
	})
	if in3.GetCode() != pb.MoveCode_MOVE_CODE_OK || in3.GetLastSeq() != 1 || in3.GetZ() <= me2.GetZ() {
		t.Fatalf("move after re-enter: %+v", in3)
	}
}
