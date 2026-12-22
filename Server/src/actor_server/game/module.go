package game

import (
	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	"mixture/proto/mutual_pb/pb"
	"mixture/src/common/printer"
	"mixture/src/common/server_common"
	"mixture/src/gateway_server"
)

// svc 是 game 模块在 actor_server 进程内的唯一业务服务实例。
// 所有处理器都会在 game 模块 goroutine 中串行执行。
var svc *Service

// ModInit 在 actor_server 启动时初始化游戏模块。
func ModInit() error {
	svc = NewMongoService()
	printer.TextInfo("GameModInit", "db", GameDBName, "players", PlayersCollection, "saves", SavesCollection)
	return nil
}

// ServerDown 在服务退出时调用。每个成功请求都已同步落库，无需额外刷盘。
func ServerDown() error {
	printer.TextInfo("GameMod", "ServerDown", "all state is persisted per request")
	return nil
}

// Register 把所有游戏协议注册到 actor_server 的 game 模块上。
func Register(mod *server_common.ServerModule) {
	mod.RegisterProtoHandleCaller("C2SGameEnter", handleEnter)
	mod.RegisterProtoHandleCaller("C2SGameCommand", handleCommand)
	mod.RegisterProtoHandleCaller("C2SGameMove", handleMove)
	mod.RegisterProtoHandleCaller("C2SGameClock", handleClock)
	mod.RegisterProtoHandleCaller("C2SGameSync", handleSync)
	mod.RegisterProtoHandleCaller("C2SGameLog", handleLog)
}

// isJSONMode 返回当前部署使用的线上编码（由 system.txt 的 protocolType 决定）。
// 两种编码使用同一份 .proto 定义：protobuf 用 proto.Marshal/Unmarshal，
// JSON 用标准 Protobuf JSON 映射（protojson，字段名兼容 snake_case 与 lowerCamelCase）。
func isJSONMode() bool {
	return gateway_server.ProtocolDistributeInfo != nil &&
		gateway_server.ProtocolDistributeInfo.ProtocolType == "json"
}

func decodeRequest(data []byte, msg proto.Message) error {
	if isJSONMode() {
		return protojson.UnmarshalOptions{DiscardUnknown: true}.Unmarshal(data, msg)
	}
	return proto.Unmarshal(data, msg)
}

func encodeResponse(msg proto.Message) ([]byte, error) {
	if isJSONMode() {
		return protojson.MarshalOptions{UseProtoNames: true, EmitUnpopulated: true}.Marshal(msg)
	}
	return proto.Marshal(msg)
}

func deliver(gateID int, sessionID uint32, protoName string, msg proto.Message) {
	data, err := encodeResponse(msg)
	if err != nil {
		printer.TextError("GameEncodeResponse", "proto", protoName, "err", err)
		return
	}
	limit := int(gateway_server.MaxPacketBodySize) - gateway_server.ProtoNumLen - gateway_server.SessionIdLen
	if len(data) > limit {
		printer.TextError("GameResponseTooLarge", "proto", protoName, "size", len(data), "limit", limit)
		return
	}
	server_common.DeliveryMsg(gateID, sessionID, protoName, data)
}

func handleEnter(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameEnter)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameState", failState(&pb.S2CGameState{}, pb.GameCode_GAME_CODE_INVALID_REQUEST, "C2SGameEnter 解码失败"))
		return
	}
	deliver(gateID, sessionID, "S2CGameState", svc.Enter(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleCommand(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameCommand)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameState", failState(&pb.S2CGameState{}, pb.GameCode_GAME_CODE_INVALID_REQUEST, "C2SGameCommand 解码失败"))
		return
	}
	deliver(gateID, sessionID, "S2CGameState", svc.Command(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleMove(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameMove)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameAck", &pb.S2CGameAck{Code: pb.GameCode_GAME_CODE_INVALID_REQUEST, Message: "C2SGameMove 解码失败"})
		return
	}
	// 旧协议允许客户端直接改坐标，已经永久停用。保留回执只是为了让旧客户端
	// 得到明确错误而不是一直等超时；新客户端只使用 interactive_server 的移动协议。
	deliver(gateID, sessionID, "S2CGameAck", rejectLegacyMove(req))
}

func rejectLegacyMove(req *pb.C2SGameMove) *pb.S2CGameAck {
	return &pb.S2CGameAck{
		Code:      pb.GameCode_GAME_CODE_INVALID_REQUEST,
		Message:   "C2SGameMove 已停用，请使用 interactive_server 的 C2SMoveEnter / C2SMoveInput",
		RequestId: req.GetRequestId(),
	}
}

func handleClock(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameClock)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameState", failState(&pb.S2CGameState{}, pb.GameCode_GAME_CODE_INVALID_REQUEST, "C2SGameClock 解码失败"))
		return
	}
	deliver(gateID, sessionID, "S2CGameState", svc.Clock(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleSync(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameSync)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameState", failState(&pb.S2CGameState{}, pb.GameCode_GAME_CODE_INVALID_REQUEST, "C2SGameSync 解码失败"))
		return
	}
	deliver(gateID, sessionID, "S2CGameState", svc.Sync(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleLog(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SGameLog)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, "S2CGameLogPage", &pb.S2CGameLogPage{Code: pb.GameCode_GAME_CODE_INVALID_REQUEST, Message: "C2SGameLog 解码失败"})
		return
	}
	deliver(gateID, sessionID, "S2CGameLogPage", svc.Log(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}
