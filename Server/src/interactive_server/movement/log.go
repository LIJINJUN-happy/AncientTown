package movement

import "mixture/src/common/printer"

// logError 用于业务错误路径。printer 的全局 logger 只在完整进程启动时注入，
// 单元测试直接调用 Service 时没有 logger；日志失败绝不能把已校验的写入变成 panic。
func logError(msg string, args ...any) {
	defer func() { _ = recover() }()
	printer.TextError(msg, args...)
}
