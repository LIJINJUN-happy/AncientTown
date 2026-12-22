package interactive_server

import (
	"mixture/src/common/printer"
	"mixture/src/common/server_common"
	movement "mixture/src/interactive_server/movement"
	"os"
	"strconv"
	"sync"
)

var interactiveSer = new(server_common.ServerInfo)

func Run() {
	defer func() {
		if r := recover(); r != nil {
			printer.PanicStack(r)
			os.Exit(1)
		}
	}()

	//创建进程监听服务以及进程接收的数据后的处理逻辑
	id, _ := strconv.Atoi(os.Args[2])
	if err := interactiveSer.InitInfo("interactiveSer", id); err != nil {
		panic(err)
	}
	interactiveSer.RegisterMonitorLogic(server_common.TranspondProtoPack)

	//加载模块功能（模块关闭同步）
	var modWaitGroup sync.WaitGroup

	//服务器权威移动：只接收移动意图，位置/碰撞/输入速率由服务器决定。
	//详见 docs/movement_server.md。
	movementMod := server_common.CreateMod("movement", 4096, movement.ModInit, movement.ServerDown, &modWaitGroup)
	movement.Register(movementMod)

	modWaitGroup.Wait()
}
