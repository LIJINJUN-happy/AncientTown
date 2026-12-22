package game

import "mixture/src/common/printer"

// gameLogError 在业务错误路径记录日志。全局 logger 只在完整进程启动时注入；
// 单元测试直接调用 Service 时没有它，日志失败不能反过来影响请求的返回码。
func gameLogError(msg string, args ...any) {
	defer func() { _ = recover() }()
	printer.TextError(msg, args...)
}
