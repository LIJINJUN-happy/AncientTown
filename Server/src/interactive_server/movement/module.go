package movement

import (
	"fmt"

	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	pb "mixture/proto/mutual_pb/pb"
	"mixture/src/common/printer"
	"mixture/src/common/server_common"
	"mixture/src/gateway_server"
)

// svc 在 interactive_server 的 movement 模块 goroutine 中串行处理协议。
var svc *Service

// ModInit 创建使用 MongoDB 权威位置的服务实例。每个进程以运行时的服务 ID
// 作为 ownerID；多个实例必须配置不同的 interactiveSerId，共享同一 Mongo。
func ModInit() error {
	owner := "interactive"
	if server_common.ServicePrt != nil {
		owner = fmt.Sprintf("interactive-%d", server_common.ServicePrt.ServerId)
	}
	service, err := NewMongoService(owner)
	if err != nil {
		return fmt.Errorf("movement: init service: %w", err)
	}
	svc = service
	printer.TextInfo("MoveModInit", "owner", owner, "map", svc.gameMap.ID, "mapVersion", svc.gameMap.Version)
	return nil
}

// ServerDown 的位置进度在每次成功输入时已经 CAS 落库，无需额外刷盘。
func ServerDown() error {
	printer.TextInfo("MoveMod", "ServerDown", "authoritative position is persisted per accepted input")
	return nil
}

// Register 注册 interactive_server 的移动协议。
func Register(mod *server_common.ServerModule) {
	mod.RegisterProtoHandleCaller("C2SMoveEnter", handleEnter)
	mod.RegisterProtoHandleCaller("C2SMoveInput", handleInput)
	mod.RegisterProtoHandleCaller("C2SMoveSync", handleSync)
}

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

func deliver(gateID int, sessionID uint32, msg proto.Message) {
	data, err := encodeResponse(msg)
	if err != nil {
		printer.TextError("MoveEncodeResponse", "err", err)
		return
	}
	limit := int(gateway_server.MaxPacketBodySize) - gateway_server.ProtoNumLen - gateway_server.SessionIdLen
	if len(data) > limit {
		printer.TextError("MoveResponseTooLarge", "size", len(data), "limit", limit)
		return
	}
	server_common.DeliveryMsg(gateID, sessionID, "S2CMoveState", data)
}

func handleEnter(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SMoveEnter)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, fail(&pb.S2CMoveState{}, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "C2SMoveEnter 解码失败"))
		return
	}
	deliver(gateID, sessionID, svc.Enter(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleInput(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SMoveInput)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, fail(&pb.S2CMoveState{}, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "C2SMoveInput 解码失败"))
		return
	}
	deliver(gateID, sessionID, svc.Input(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}

func handleSync(data []byte, gateID int, sessionID uint32) {
	req := new(pb.C2SMoveSync)
	if err := decodeRequest(data, req); err != nil {
		deliver(gateID, sessionID, fail(&pb.S2CMoveState{}, pb.MoveCode_MOVE_CODE_INVALID_REQUEST, "C2SMoveSync 解码失败"))
		return
	}
	deliver(gateID, sessionID, svc.Sync(SessionKey{GateID: gateID, SessionID: sessionID}, req))
}
