# 云溪镇服务器权威移动（interactive_server）

本文说明 `interactive_server` 的权威移动实现、协议、客户端接入顺序，以及多条
`interactive_server` 之间如何共享同一份角色位置。游戏动作、背包、时钟仍在
`actor_server/game`，见 [game_server.md](./game_server.md)。

> 本次只改服务端；`Client/` 仍是纯本地单机版。等 Cocos 客户端完成后按本文第 4 节接入。

## 1. 权威边界

```text
                         ┌─ actor_server/game（yunxi.game_saves）
                         │    背包、任务、时钟、动作；移动时只读位置
客户端 ── gateway_server ┤
                         │  C2SMoveEnter / Input / Sync
                         └─ interactive_server/movement（yunxi.player_presence）
                              认证、位置、输入速率、碰撞、地图机关、跨实例所有权
```

- 客户端**只能提交方向和是否奔跑**，请求里没有 `x/z/angle`。服务器根据自己记录的
  `last_tick_ms`、输入序号、速度和碰撞地图计算新位置，再用条件写保存。
- `actor_server` 读 `player_presence` 的位置来生成快照、检查交互距离；不能再凭
  `C2SGameCommand` 里的字段改位置。旧的 `C2SGameMove{x,z,angle}` 仍保留协议号和处理器，
  但只返回 `GAME_CODE_GAME_CODE_INVALID_REQUEST`，绝不写位置，旧客户端会收到明确错误。
- 客户端拿到的 `S2CGameState.hero.x/z/angle` 是 actor 某次读取的权威位置副本；
  实时位置以 `S2CMoveState` 为准，客户端不要把自己的本地坐标回传给服务器。

## 2. 协议与连接顺序

定义在 [movement.proto](../proto/mutual_pb/pb_src/movement.proto)，生成文件
`proto/mutual_pb/pb/movement.pb.go`。协议号 13–15 路由到 `interactive_server`，
16 `S2CMoveState` 由网关投递到当前 Session；`_Version_` 是 `20261222MoveV1`。

| 协议 | 号 | 目标 | 说明 |
| --- | ---: | --- | --- |
| `C2SMoveEnter` | 13 | interactive | `request_id, token, slot`；认证并取得/接管移动所有权 |
| `C2SMoveInput` | 14 | interactive | `request_id, seq, move_x, move_z, run, epoch`；一个约 50ms 的输入 |
| `C2SMoveSync` | 15 | interactive | `request_id, epoch`；只读位置并强制刷新地图机关 |
| `S2CMoveState` | 16 | 客户端 | 以上三者统一的响应 |

### 2.1 首次进入顺序（同一网关连接）

1. `C2SGameEnter{request_id, token, slot}` 发 `actor_server`，由它创建/恢复账号和存档。
   移动入口不会替玩家创建存档；没有 actor 存档时 `C2SMoveEnter` 返回 `NOT_FOUND`。
2. `C2SMoveEnter{request_id, token, slot}` 发 `interactive_server`。可复用 actor 的玩家
   `token`；如果 actor 首次生成过 token，客户端必须先保存它。成功响应给出
   `epoch, x, z, angle, last_seq=0, map_id, map_version, max_elapsed_ms`。
3. 以约 20Hz（每 50ms）连续发 `C2SMoveInput`。客户端保存自己使用的 `seq` 从 1 开始，
   每次新输入 `seq++`；`epoch` 使用最近一次 `C2SMoveEnter` 返回的值。
4. 客户端收到 `S2CMoveState` 后，以其中的 `x/z/angle` 校正本地的预测位置。响应是可靠的
   确认点：只有收到 `MOVE_CODE_OK` 且 `duplicate=false` 的那个 `seq` 才代表输入被接受。

`C2SMoveEnter` 同会话同 `request_id` 重试在仍持有所有权时不会再次推进 `epoch`，可安全用于
重试丢包的 Enter 响应；若这期间已被新的 Enter 接管，迟到的重试返回 `REPLACED`，不会
把所有权抢回来（要切回旧连接必须用新的 `request_id` 发起新的 Enter）。**同一存档新的
Enter 就是接管**：`epoch+1, last_seq=0`，旧会话立即失效；最后成功 Enter 的会话获胜。
不能把 `epoch` 当成客户端可以伪造的普通字段。

### 2.2 `C2SMoveInput` 字段与返回码

- `seq` 从 1 连续递增；`seq == 0` 或向量超出 `-127..127` 返回 `INVALID_REQUEST`。
- `move_x/move_z` 是数字摇杆。模长大于 127 时归一化，所以 `(127,127)` 不会让斜走更快；
  模长小于 127 会按比例减速。`(0,0)` 是合法的零输入，适合心跳/保持节奏。
- 服务器允许的实际结算时间来源只有自己的 `last_tick_ms`；单次最多
  `max_elapsed_ms`（当前 100ms）。同一毫秒内连发很多新输入，`elapsed_ms` 都是 0，不会多走。
  时间倒退按 0 处理。发送频率高于 20Hz 不会超速；发送低于 10Hz 会因 100ms 上限损失位移，
  所以客户端要稳定约 50ms 一发。空闲很久后的第一个输入最多也只结算 100ms。
- `duplicate=true` 表示这个 `seq` 已处理过：返回当前权威位置，不再次移动、不推进
  `revision/last_seq`、不刷新时间锚点。客户端超时重发必须使用**相同的 seq 和 epoch**。
- 新 `seq` 必须等于 `last_seq+1`。跳号返回 `SEQUENCE_GAP` 且不改位置；响应带当前
  `last_seq` 和位置，客户端把待发输入重置为 `last_seq+1` 后继续即可。迟到的旧 seq
  返回 `OK + duplicate=true`，不会让坐标回滚。
- `blocked=true`：本次位移因碰撞小于请求的位移（可能仍沿墙滑动了一段）。
- `reset=true`：服务器发现当前位置对新地图机关已不合法（如开市后你正站在摊位上），
  已把角色送回固定出生点；客户端应直接使用响应坐标。
- `MOVE_CODE_REPLACED`：本连接的 `epoch` 已过期（另一个 Enter 抢占了所有权、或地图升级）；
  停止该移动循环，重新发 `C2SMoveEnter`（会从共享权威位置继续）。旧会话不能继续写。
- `MOVE_CODE_CONFLICT`：并发 CAS 失败，本次输入没有保存；先 `C2SMoveSync` 拿最新位置。
- `NOT_ENTERED`：先 `C2SMoveEnter`；`UNAUTHENTICATED`：token 无效或 actor 账号不存在；
  `NOT_FOUND`：actor 存档不存在，先 `C2SGameEnter`；`INTERNAL`：存储等错误。除明确的
  `duplicate=true` 外，失败响应都不代表位置已推进；可用相同 seq 重试（冲突先 Sync）。

### 2.3 与 actor 动作配合

1. `C2SGameCommand` 成功改变任务（例如修好桥、开市）后，客户端调用一次
   `C2SMoveSync{request_id, epoch}`。它会强制重新读取 actor 存档中的任务节点并刷新
   桥/摊位机关；如果机关关闭而角色站进去了，可能返回 `reset=true`。
2. 交互动作的距离校验完全在 actor：actor 每次取记录（包括已有缓存）都读
   `player_presence` 的最新坐标并覆盖内存快照，再把位置写回自己的快照。因此
   `C2SGameSync` 和 `C2SGameCommand` 响应中的 `hero.x/z` 会和移动位置一致。
   只有尚未 `C2SMoveEnter` 的玩家才继续使用 actor 的初始/旧存档出生坐标。
3. actor 读取 `player_presence` 失败时本次 `Sync/Command` 等会 `GAME_CODE_INTERNAL`，
   不会退回旧坐标放行。客户端重试即可。
4. 移动输入不改变 actor 的 `version`；actor 的背包/任务 `expected_version` 规则不变。
   `C2SMoveEnter` 的 `epoch` 与 actor 版本是两套独立栅栏。

### 2.4 Cocos 客户端预测与校正建议

- 收到 `C2SMoveEnter` 后把显示位置放到服务器坐标。每个 50ms 输入同时用同一份
  [地图数据](../src/movement/mapdata/yunxi.json)与相同规则本地预测；保存未确认的输入队列。
  收到响应后以服务器 `x/z/angle` 为基准，重放位置在该 seq 之后的未确认输入；误差小可插值，
  `reset` 或误差大直接拉到服务器位置。不要仅靠本地预测做任务交互。
- 地图改版时服务端 `map_version` 递增。`C2SMoveInput` 会返回 `REPLACED` 提示重新 Enter；
  客户端不要混用旧地图预测。地图 JSON 的 `id/version` 是最小校验版本信息。
- 移动中按 50ms 连续发（即使偶尔 0 向量）；暂停不动时可以停发，恢复后的第一个输入服务器
  最多只补 100ms。若需要非常平滑的起步，可保持零向量心跳。

## 3. 服务器规则与数据

### 3.1 碰撞地图

- 规则域：`Server/src/movement/`。`map.go` 负责 `Pass / Sanitize / Step`；
  `presence.go` 是跨进程位置存储；`directory.go` 只读 actor 的账号/存档最小视图。
- 地图 `Server/src/movement/mapdata/yunxi.json` 由
  `node test/movement/bake_map.mjs` 从 `Client/land.js`、`garden.js`、`roads.js` 的真实场景生成：
  352 个建筑/树/内置障碍盒（含望川瀑山脚和潭岸）、5 个开市后的摊位、河道缺口与码头区域、`walk=3.05`、
  `run=5.8`、`max_substep=0.095`、`max_elapsed_ms=100`。地图 `version=7`，
  边界为 `west=-62, east=62, north=-58, south=72`（与 `Client/worldmap.js` 的 `limits` 一致）；
  跨河桥缺口改为带符号的 `crossings_x=[-26,13,26]`（原先正对稻田水闸的 `x=-13` 桥已拆，那里仍是河面），`waters=[]`——青岚镇、临江镇已拆成独立页面，
  云溪这张地图不再包含它们和落星湖。
  禁止手改该生成文件。
- `test/movement/map_parity.json` 是脚本从 `Client/roads.js roads(scene,hero).pass()` 得到的
  golden 探针（454 点 × 4 个任务阶段，含临街树木移栽前后的位置及 `x=-13、-26、13、26` 桥位）。`src/movement` 的测试逐点对照 Go 规则，防止两边漂移。
  客户端以后改场景或碰撞后必须重新运行脚本并跑测试。
- 云溪县衙、北衙街与南市新街的房屋仍通过 `house().userData.house` 收集；旧固定碰撞块、县衙院墙与
  云溪两座牌坊柱统一由 `Client/worldmap.js` 的 `extraBlocks` 提供，`roads.js` 与 `bake_map.mjs`
  读同一份清单。`Map.Pass` 保留通用的椭圆水域 `inWater` 支持，但当前 `waters=[]`；云溪内
  `yamen/southMarket` 两处探索叙事点不是碰撞对象。邻镇与落星湖只在客户端的独立页面场景出现。
- 动态机关只由服务器存档里的任务节点推导：`finished(quest,"repair")` 打开中央桥面，
  `finished(quest,"open")` 才启用五个摊位障碍；任务节点顺序与 `rules.Steps` 一致。
  机关缓存 250ms，`C2SMoveSync` 强制刷新（不是客户端能提供的标志）。
- `Step` 与客户端 `roads.move` 一样按 ≤0.095 的微步走并逐轴滑动；起点若已不合法
  （例如任务推进后机关合拢）`Sanitize` 会送回固定出生点 `(5.15,6.74)` 并标记 `reset`。
- 位置只有二维 `x/z`，`angle` 由服务器按实际位移 `atan2(dx,dz)` 计算；`y` 由客户端按
  同一地图规则渲染。当前服务器规则使用基础步行/奔跑速度，**尚未接入轻身散加成**
  （actor 目前也没有扣减 `bag.boost` 的权威逻辑，这次不把它混入移动）。

### 3.2 持久化与一致性

Mongo 库 `yunxi` 新增集合 `player_presence`，`_id="<player_id>:<slot>"`，与存档一一对应：

```text
player_id, slot, map_id, map_version, x, z, angle,
last_seq, revision, epoch, owner_id, last_tick_ms, lease_until_ms, updated_at_ms
```

- 每个接受的新 input 都在一次条件写里同时保存新位置、`last_seq`、`revision+1`、
  `last_tick_ms`、`lease_until_ms`。过滤器是 `{_id, epoch:old, revision:old}`；
  匹配失败就不会写。输入回 OK 前已经写完，写库失败返回 `INTERNAL` 且不改状态。
- `revision` 是每次实际写入递增的修订号（位置 CAS 栅栏），`version` 仍是 actor 的
  业务动作版本。两者互不替代。
- `lease_until_ms` 每次接受输入续期 15 秒，用于观测实例活跃度；当前接管是
  **Last Enter Wins**，不等待租约过期。若以后需要崩溃自动接管/排他锁，可在此之上扩展。
- `actor_server` 在 `Enter/Command/Sync/Clock`（以及日志读取的缓存加载）读取最新
  `player_presence`；`Event/Move` 等已没有旧的坐标写入口。`state_json` 中的
  `hero.x/z/angle` 是随动作保存的缓存/出生兜底，不再是权威来源。
- 旧存档第一次进入移动时以 actor 存档的 `hero.x/z` 为种子，但会先按当前地图
  `Sanitize`；旧客户端曾用被废弃 Move 改过的“仍可行走”的作弊坐标无法追溯区分，
  新档/迁移后的存档开始受新规则保护。

## 4. 多台 interactive_server 的所有权

当前实现的是**同一个角色只允许一个所有者**的跨实例栅栏，适合以后把不同网关接到不同
`interactive_server`、重连跨实例或某台实例重启：

1. `interactive_server` 的 `ServerId` 组成 `owner_id`（`interactive-<id>`）。Enter 时从共享
   Mongo 读取 `player_presence`，在 `{_id, epoch, revision}` 条件写中把 `owner_id` 换成自己、
   `epoch+1`、`last_seq=0`，位置从当前记录继续；新玩家首次 Enter 用 `epoch=revision=1` 插入。
2. 本进程内存只绑定 `(gateway_id, session_id) -> (player_id, slot, epoch)`；位置权威始终在
   Mongo。旧实例下一次读取会发现 `epoch/owner_id` 变了并返回 `REPLACED`；即使它内存里还
   拿旧位置继续计算，条件写也不会匹配，不可能覆盖新所有者的记录。
3. 两台实例同时处理同一个新玩家 Enter/输入时，CAS 只让一个写入成功，另一个重读后再试；
   Enter 竞争重试最多 8 次。`seq` 在每个新 epoch 从 1 重新开始，旧 epoch 的包不可重放。
4. 实例重启后内存 session 全部丢失，客户端先重新 actor Enter，再移动 Enter 即可从
   `player_presence` 恢复最后确认位置；actor 的背包/任务从 Mongo 存档恢复。

这不是完整的多人游戏同步层：本服务只保存**自己的角色位置**，还没有其他玩家位置广播、
视野/AOI、房间匹配、同屏实体权威或其他游戏的实时战斗状态。真正做多人时，应让每个角色
始终归属一个实例（可按 `player_id` 或地图分区路由），实例之间通过独立内部协议/RPC 或
消息队列发布位置事件，由网关或专门同步服务按房间转发；不要在多个实例同时模拟同一角色，
也不要让客户端直接把“别人”的坐标当作权威状态。本实现的 epoch/CAS 所有权和 position
记录就是该分片模型的基础。当前没有新增服务间 RPC 总线；跨实例协同点只有共享 Mongo。

## 5. 测试与启动

```powershell
cd Server
node test/movement/bake_map.mjs           # 仅客户端地图/碰撞发生变化时重生成
go test ./src/movement ./src/interactive_server/movement ./src/actor_server/game ./src/game
go build ./...
```

`src/movement`：448×4 点客户端 parity、动态桥/摊位、区域边界、斜走/限时/穿墙/非法起点重置。
`src/interactive_server/movement`：Enter 认证/重试/两册独立、权威位移与奔跑、重复 seq/跳号/
迟到包/非法向量/错误 epoch、时间上限/倒退、桥与摊位机关 Sync、失败落库不确认、重启恢复、
两个 Service 共享存储的 epoch 接管与旧写栅栏、协议号/路由。
`src/actor_server/game`：旧 Move 一律拒绝；actor 的快照和交互读取权威位置；位置存储读取
失败时 fail-closed；原有 rule/时钟/回执/全流程测试继续通过。

真实网关 e2e（`test/game/e2e_test.go`）需要 Mongo 27017、memcached 11211，并按
`net_sql.db` 配置启动 `actor_server 1`、`gateway_server 1`、`interactive_server 1`
（以及 `log/moduleLog` 目录）：

```powershell
$env:YUNXI_E2E_ADDR = "127.0.0.1:7891"
go test ./test/game -run TestGameEndToEnd -count=1 -v
```

该 e2e 走真实 TCP→gateway：actor Enter→完成第一节→旧 Move 被拒→移动 Enter→真实 50ms+
输入/重复/跳号→actor 快照读取权威位置→Sync→断线重连且两个会话分别重入→新 epoch 继续走。
`system.txt` 切到 `protocolType=json` 后重启三个服务，同一 e2e 也通过（protojson 映射）。

## 6. 剩余边界（不要误认为已经解决）

- 交互命令与移动输入不是同一个数据库事务：actor 在校验动作时读取最新位置，但一个动作
  正在执行时并发接受的移动不会反过来撤销该动作。角色不可能凭空瞬移；需要强一致的
  “先停止移动再交互/抢占交互”可在后续用按玩家串行化的 actor/网关流或 Mongo 事务加固。
- 移动读的任务机关有 250ms 缓存；`C2SMoveSync` 立即刷新。客户端不调用 Sync 时，最多
  滞后一个缓存周期（只可能少开障碍，不会因客户端伪造机关而多开）。
- 每个活跃输入一次 Mongo 条件写（含零向量心跳）；这优先保证跨实例单写者正确性。
  大世界高并发时可改成本实例内存积分+租约内批量确认，但必须保留 epoch fencing、
  临界区/租约校验和断线后位置不倒退，或者按玩家分片到唯一实例再定期写入。
- bearer token 仍是持有即身份；生产要 TLS/WSS、正式登录与限流。不要记录 token。
  客户端自动化脚本只要发送合规意图仍能“正常走路”，权威移动防的是改坐标、穿墙、超速，
  并不防止合法输入意义上的外挂/机器人，也不保护前端资源被仿制。
- 尚未修改 `Client/`（浏览器版本地 `localStorage` 仍是旧单机），也没有实现其他玩家
  广播、聊天/房间、战斗等多人玩法。
