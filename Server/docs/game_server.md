# 云溪镇游戏业务服务端设计

本文对应《云溪镇 · 初入云溪》第一章在 `Server` 内的服务端实现：**行囊 / 商店 / 采集 / 兑换 / 衣橱衣着与日常加成**、
**18 节主线剧情与谜题 / 家书 / 请客**、**镇务经营 / 乡里委托 / 18 处地标**，以及**服务端权威时钟、
版本并发、幂等与持久化**。协议定义见 [game.proto](../proto/mutual_pb/pb_src/game.proto)。

> 范围说明：浏览器版目前仍用 `localStorage` 单机存档；`Client/src` 与 `Server/src/game` 是并行的两套规则，
> 由黄金对照测试锁定一致。客户端接入网络时需把 `main.js` 的本地操作和定时结算替换为本文协议（接入对照见第 8 节）。
>
> **移动已迁到 `interactive_server`**：角色位置改由 `player_presence` 权威保存，协议为
> `C2SMoveEnter/C2SMoveInput/C2SMoveSync/S2CMoveState`（13–16），详见
> [movement_server.md](./movement_server.md)。本文里的旧 `C2SGameMove/Move` 已停用，
> 现在仅返回兼容拒绝；actor 的交互距离/快照会读取移动服务保存的权威位置。

---

## 1. 设计目标与边界

| 目标 | 做法 |
| --- | --- |
| 规则与客户端一致 | Go 规则域逐函数复刻 `Client/town.js`、`journey.js`、`inventory/economy.js`、`districts.js`、`story.js`；用 Node 生成黄金存档逐字段对照（第 3 节） |
| 服务端权威 | 资源、背包格位、采集次数、委托期限、谜题答案、距离校验全部在服务端重算；位置权威在 `interactive_server`（见 movement_server.md），动作只使用该位置 |
| 可重试、不重复发奖 | 每个成功动作按 `request_id` 保存回执（protobuf 响应），重试原样回放并标记 `replayed=true`；规则拒绝不占回执 |
| 并发安全 | 存档文档 `version` 做 CAS（MongoDB filter 同时匹配 `_id` 与 `version`），新版本 = 旧版本 + 1 |
| 不丢旧进度 | 存档 `state_json` 与客户端 `localStorage` 存档同构；`DecodeSave` 复刻客户端的旧档修复规则（缺 `hero`、只有 6 个地标、资源缺失等） |
| 两册独立 | `slot ∈ {1,2}`，存档 `_id = player_id + ":" + slot`，互不影响 |
| 包长受限 | 4092 B 业务载荷上限内工作：快照不带 `history/ledger` 全文，日志和账簿用 `C2SGameLog` 分页读取；已用 18 节全流程测试逐条检查快照大小 |
| 双编码可用 | 同一份 `game.proto`：protobuf 用二进制，json 用 `protojson` 标准 JSON 映射；两种模式都跑通真实网关 e2e |

游戏不设战斗；明确不在本次范围：多人同镇、自由建屋、完整账号体系（当前是 bearer token）、
客户端改造。服务器权威移动已另行实现在 `interactive_server`。

---

## 2. 代码分层

```
Server/
├── proto/
│   ├── mutual_pb/pb_src/game.proto        # 游戏协议唯一源（新增）
│   ├── mutual_pb/pb/game.pb.go            # protoc-gen-go 生成（新增）
│   ├── mutual_pb/pb_src/allprotocol.json  # 协议号表：4..12（更新）
│   ├── mutual_json/json_src/allprotocol.json # JSON 模式使用同一份号码表（更新）
│   └── distribute_config.json             # CS_actor_server / CS_gateway_server 路由（更新）
├── src/
│   ├── game/                              # 纯规则域，不依赖网络/数据库/框架
│   │   ├── catalog.go                     # 30 件物品、7 商铺、7 采集点、6 个钱庄兑换
│   │   ├── model.go                       # State / Hero / Bag（json 字段与客户端存档同名）
│   │   ├── bag.go                         # Slots/Room/Grant/Claim/Trade/Gather/Exchange/UseItem
│   │   ├── journey.go                     # 18 节主线、21 个交互点、3 封家书、谜题、Complete/ReadNote/Eat
│   │   ├── town.go                        # 18 地标、3 个委托、Income/Advance/Act/DistrictOutput
│   │   ├── restore.go                     # DecodeSave：旧档修复、客户端存档导入校验
│   │   └── *_test.go + testdata/client_parity.json
│   ├── actor_server/game/                 # actor_server 的 game 模块（应用层）
│   │   ├── store.go                       # SaveDocument/PlayerDocument、Store、MongoStore、MemoryStore
│   │   ├── service.go                     # 会话、时钟、Enter/Command/Clock/Sync/Log、读取权威位置、快照转换
│   │   ├── module.go                      # 注册 6 个 C2S 处理器，按 protocolType 编解码并 DeliveryMsg
│   │   └── service_test.go                # 业务层/协议表/编码/包长测试
│   ├── actor_server/launch.go             # 创建 game 模块并 gamemod.Register(gameMod)
│   ├── movement/                          # 权威移动纯规则/地图数据/共享位置存储（见 movement_server.md）
│   ├── interactive_server/movement/       # 移动模块：Enter/Input/Sync、所有权、碰撞结算
│   └── database/mongo_cas.go              # MongoFindOneDecode、MongoUpdateOneMatch（CAS 基础）
├── test/game/
│   ├── parity_client.mjs                  # 调用客户端规则生成黄金存档（可重跑）
│   └── e2e_test.go                        # 真实 TCP → gateway → actor → Mongo/Memcached 测试（env 开关）
└── docs/game_server.md                    # 本文
```

业务在 `actor_server` 中运行，有两个模块：原有 `user`（`C2STest`）与新增 `game`（`C2SGame*`）。
`gateway_server` 不改代码，只通过协议号表和路由表转发：4–9 给 actor、13–15 给
interactive、10–12 与 16 投递给客户端所在 Session。

---

## 3. 与客户端规则的对应关系

| 客户端 | Go | 复刻内容 |
| --- | --- | --- |
| `inventory/catalog.js` | `src/game/catalog.go` | 30 件物品（名称/价格/品质/描述/效果/堆叠上限 99、999、1）、7 个商店、7 个采集点与工具、3 个兑换项 |
| `inventory/economy.js` | `src/game/bag.go` | `freshBag/slots/room/change/grant/claim/nearby/yieldAt/gather/trade/exchange/use`；40→100 格、待领队列、未读标记、最近 40 笔账簿、工具/竹篮/一次性采集加成、捐赠、情谊、民心 |
| `inventory/wardrobe.js` | `src/game/wardrobe.go` | 21 件衣着的 ID/名称/部位/品质/说明/获取途径（初始/商铺/裁衣/主线）、`equip/unequip/buy_outfit/craft_outfit`、衣橱旧档修复；采集/修缮/委托三类日常加成的查询。已移除全部战斗数值与套装加成。其中青岚 2 件与临江 3 件的 `SourceShop` 是客户端邻镇织坊的本地柜台键，`source.region` 与邻镇柜台购买属于客户端展示/页面规则；服务端只校验衣橱定义一致性，不为邻镇坐标模拟商店 |
| `journey.js` | `src/game/journey.go` | 18 节主线表、`places`、`letters`、`recipes`、`canals`、`Solved/Rotate/Irrigate`、`Complete/ReadNote/Eat`、`Inventory/Objective/Interactions/Rank/Growth` |
| `story.js` | `src/game/journey.go` | 18 节标题/目标/对白/奖励/选项、三套谜题、三封家书、拼图答案；`steps` 顺序与稳定 ID 不变 |
| `town.js` + `districts.js` | `src/game/town.go` | `start/restore/date/cap/income/cost/prices/advance/act` 与 12 处新增地点的办理/消耗/产出/修缮 |
| `town.restore`、`restoreJourney`、`restoreBag` | `src/game/restore.go` | 旧档补齐 18 个地标、缺省资源、非法坐标/任务 ID 回退；连续重复、非法数量、未知物品、容量上下限等清洗 |

### 3.1 逐字段黄金对照（防止“看起来一样”）

`src/game/parity_test.go` 读取 `testdata/client_parity.json`。该文件的 `scenarios` 是 Node 直接运行
**客户端源码**得到的完整存档：两条开市路线的 18 节全流程、背包满格溢出与扩容、采集工具/次日刷新、
钱庄兑换、镇务接单/办理/修缮/跨日，以及衣橱（买衣、换装、裁衣、打造青藤行装与归雁礼服、卸下重穿、采集加成）。
Go 执行同一串操作后，把整份存档 JSON 解成 `any` 逐字段深比较
（客户端 `route:null` 与 Go 空串是唯一归一化），并对照 `rank/inventory/slots/room/income/cap/cost/谜题布尔值`。

重新生成：

```powershell
cd Server
node test/game/parity_client.mjs
go test ./src/game -run TestGoldenParityWithClient -v
```

当前结果：7 个场景全部一致；两条路线结算值也与客户端验收相同（主线威望 165、三封家书 +15 → 180、
开市人口 +3、民心 75/63、每日钱粮增量等）。

同一份 fixture 的 `story` 字段保存 `Client/story.js` 的 18 节文案（`pages/goal/action/reward`、选项、家书、谜题与章节名），
`TestStoryTextParityWithClient` 将其与 `Server/src/game/journey.go` 的 `Steps/Letters/Recipes/Canals` 逐字段比较，
并锁定主角设定：诗落凝是工匠之女，全篇由“女子不能成事”的质疑走向众人信服，结尾受举为云溪第一位女管事。
改动任一端的主线文字后都要重跑 `node test/game/parity_client.mjs` 与 `go test ./src/game`。

同一份 fixture 的 `wardrobe/base/outfits/sets` 字段保存全部衣着定义与套装，`TestWardrobeDefinitionsParityWithClient`
与 `Server/src/game/wardrobe.go` 的 `Outfits/OutfitSets/BaseCombat/InitialOutfitIDs` 逐字段比较（`look` 是纯客户端外观，不入对照）。

### 3.2 有意的服务端加固

- `timber` 节点同一处木料不能重复拾取（客户端界面只显示未拾取项，但原 `complete` 对重复 `at` 不设防）。
- 所有“失败”在 Go 中返回 `RuleError`，由服务层转为 `GAME_CODE_RULE_REJECTED`，**不推进版本**；客户端用
  返回文案判断的做法不再用于服务端。
- 待领 `Claim` 按物品 ID 升序领取，保证不同进程/重启后的结果确定（客户端按 JS 对象插入顺序）。
- 旧 `C2SGameMove` 已停用并返回 `GAME_CODE_INVALID_REQUEST`；位置、输入速率和碰撞的
  服务端规则见 [movement_server.md](./movement_server.md)。
- 服务端持久化的负数 `day/pop` 等有下限兜底，`DecodeSave` 后 `Job` 越界归 0。

---

## 4. 协议

### 4.1 协议号与路由（已写入 `allprotocol.json` 两份、`distribute_config.json`）

| 协议 | 号 | 方向/目标 | 说明 |
| --- | ---: | --- | --- |
| `C2SGameEnter` | 4 | 客户端 → `actor_server` | 进入 / 新建玩家；返回 `S2CGameState` |
| `C2SGameCommand` | 5 | 客户端 → `actor_server` | 提交动作；返回 `S2CGameState` |
| `C2SGameMove` | 6 | 客户端 → `actor_server` | 已废弃；一律拒绝并返回 `S2CGameAck`，不再写位置 |
| `C2SGameClock` | 7 | 客户端 → `actor_server` | 设置时钟 / 心跳；返回 `S2CGameState` |
| `C2SGameSync` | 8 | 客户端 → `actor_server` | 拉快照；返回 `S2CGameState` |
| `C2SGameLog` | 9 | 客户端 → `actor_server` | 分页读 `history/ledger`；返回 `S2CGameLogPage` |
| `S2CGameState` | 10 | `gateway_server` → 客户端 | 快照 + 结果 |
| `S2CGameAck` | 11 | `gateway_server` → 客户端 | 旧 Move 的兼容拒绝回执 |
| `S2CGameLogPage` | 12 | `gateway_server` → 客户端 | 日志页 |

原有 `C2STest=1`、`S2CTestRet=2`、`S2CBroadcast=3` 未动。移动协议号 13–16 及
`_Version_=20261222MoveV1` 见 [movement_server.md](./movement_server.md)。

客户端 TCP/WS 包（模式 1）：`[2B 大端 bodyLen][2B protoNum][payload]`，`bodyLen = 2 + len(payload)`，
`bodyLen ≤ 4094`，即业务 payload ≤ 4092 B。`DeliveryMsg` 与 gateway 会拒绝/丢弃超限包，所以
**游戏快照不携带镇志与账簿全文**：`GameSave.history`、`GameBag.ledger` 恒为空，`S2CGameState` 只给
`history_total` / `ledger_total`，用 `C2SGameLog` 取内容（offset 从最新往前，limit 默认 10 最大 20，
每页再受 3000 B 预算限制）。全流程测试中最大快照 protobuf 525 B / JSON 1238 B；极端状态
（30 种物品、40+40 条长日志、10 条跨日事件，含衣橱字段）下 protobuf 1940 B / JSON 2932 B，仍在 4092 B 内。

### 4.2 返回码 `GameCode`

| 值 | 枚举 | 含义 |
| ---: | --- | --- |
| 0 | `GAME_CODE_OK` | 成功 |
| 1 | `GAME_CODE_INVALID_REQUEST` | 缺/错参数：未知动作、缺 `request_id`、非法坐标、非法存档位、非法速度、非法日志 kind |
| 2 | `GAME_CODE_UNAUTHENTICATED` | token 格式非法 |
| 3 | `GAME_CODE_NOT_ENTERED` | 当前网关 Session 尚未成功 `C2SGameEnter` |
| 4 | `GAME_CODE_VERSION_CONFLICT` | `expected_version` 过期；响应仍带最新 `state/version` |
| 5 | `GAME_CODE_RULE_REJECTED` | 规则拒绝，`message` 为中文原因（如“私钱不足”“今天已采过，明日再来”） |
| 6 | `GAME_CODE_NOT_FOUND` | 会话有效但数据库里的存档不在了（通常不会出现） |
| 7 | `GAME_CODE_INTERNAL` | 存储/序列化等内部错误，可重试 |

`S2CGameState` 关键字段：`code, message, request_id, player_id, token, slot, version, server_time_ms, state,
clock{running,speed,server_time_ms}, replayed, events[], history_total, ledger_total, rank, growth, protocol_version`。

- `message`：成功时是该动作的提示文案（与客户端一致，如 `半幅桥图 · 威望 +8 · 白面馒头 ×1` 的同类格式）；失败时是原因。
- `events`：本次请求因**服务端时钟跨日**新产生的镇志行（`Advance` 写入的）；最多 5 条、合计 ≤600 B，超出时只保留最近的几条，完整内容用 `C2SGameLog` 分页读取。
- `replayed=true`：命中 `request_id` 回执，`state` 是首次执行后的快照（历史版本，不是最新）。
- `state.hour` 是 `server_time_ms` 时刻的值；`clock` 用于客户端在两次同步间按 `speed` 外推。
- `state.hero.route` 空串表示客户端 `null`；`meal=-1` 表示从未请客。
- `rank/growth` 是规则域当前称号（`异乡人/热心乡邻/乡里名人/云溪义士`、`水患初歇/两岸重连/稻香复归/百业初兴/万家灯火`）。

### 4.3 Enter

```jsonc
// 首次进入：建议客户端本地生成 32 字节随机令牌（16..128 位 URL 安全字符）
{"request_id":"enter-1","token":"<client-generated-token>","slot":1}
```

- `slot`：0 视为 1；只接受 1 或 2（两册独立）。新玩家 + 新档返回版本 1 的 `town.start()` 初始状态。
- `token` 为空：服务端生成 24 随机字节的 base64url 令牌（32 字符），**仅在这次响应**的 `token` 中返回；
  客户端必须保存。若请求丢失又用空 token 重试，会产生新账号；所以推荐客户端自带随机 token。
- 服务端只保存 `sha256(token)`（`players._id`），不落盘明文；`player_id` 形如 `p_xxxxxxxxxxxxxxxx`。
- 进入成功后，当前 `(gate_id, session_id)` 才与 `player_id + slot` 绑定；之后 Command/Sync/Log 无需带 token。
- 重连、换网关连接或 actor 重启后必须再次 `Enter`（用旧 token 可恢复）。

### 4.4 Command 动作表

`C2SGameCommand`：`request_id, expected_version, action, place, answer[], choice, shop, side, item_id,
quantity, index, note_id, slot`。**只提交动作，不上传资源/库存/奖励**。

| action | 用到的字段 | 对应客户端 | 说明 |
| --- | --- | --- | --- |
| `complete` | `place`, `answer[]`, `choice` | `journey.complete` | 完成当前主线节点。需 `place∈step.at`、`distance≤1.32`、谜题答案正确、`choose` 的 `choice∈{kitchen,trade}`；`timber` 每次拾一份，三份齐才推进；`order` 虽只有一条目标，但服务端允许 `grain/pot` 任一（与客户端 `complete` 一致） |
| `read_note` | `note_id` | `journey.readNote` | `page1/page2/page3`，距离校验、5 威望 + 6 私钱，三封给木雁（任务物品） |
| `eat` | — | `journey.eat` | 开市后、面摊旁、每游戏日一次、2 文私钱；`meal` 记录游戏日 |
| `use` | `item_id` | `economy.use` | 普通物品即时效果：采集加成、民心、情谊、轻身、扩容、捐赠；任务物品/工具不可使用 |
| `trade` | `shop`, `side`(`buy/sell`), `item_id`, `quantity` | `economy.trade` | 距离+商铺库存+价格+格位+私钱/持有量校验；卖价为标价一半向下取整；`general.all=true` 只影响收购 |
| `gather` | `place` | `economy.gather` | 采集点 key（`herbs/mine/grove/lake/peach/tea/rice`）；距离、每日一次、工具/竹篮/`extra`/衣着 `gather` 加成；入诗落凝行囊不动镇库 |
| `claim` | — | `economy.claim` | 领取 `waiting` 待领队列 |
| `exchange` | `index`, `quantity` | `economy.exchange` | 钱庄 `offers[index]`；`n∈[1,999]`、需在钱庄旁、物品需格位 |
| `work` | `index` (6..17) | `town.act("work", i)` | 新增地点每日一次，按等级产出，扣对应库存；`mood` 已满会被拒 |
| `build` | `index` (0..17) | `town.act("build", i)` | 等级 <4；`cash = floor(level×50/45(威望≥35) × (100-衣着 repair)/100)`（至少 1 文）、`wood=level×16` |
| `buy` / `sell` / `feast` | — | `town.act` | 市集买米 20 石 / 卖米 20 石得 16 文 / 百家宴（民心 <100） |
| `accept` | — | `town.act("accept")` | 当前委托未接取时 stage=1 |
| `deliver` | `index` | `town.act("deliver", i)` | 需已接取且 `index == Jobs[job].Target`；扣资源、发奖励（私钱 8+衣着 commission、威望+5、物品×2），重复完成给 40 文 |
| `equip` | `item_id` | `wardrobe.equip` | 穿上一件已拥有的衣着；会占对应部位（robe/head/feet），写随身账簿「换上 X」 |
| `unequip` | `slot` | `wardrobe.unequip` | 卸下 robe/head/feet 的当前衣着；部位为空时拒绝 |
| `buy_outfit` | `item_id` | `wardrobe.buyOutfit` | 在对应商铺旁购入衣着：不占行囊格，不入 `goods`，只进 `closet`；需未拥有且私钱足够 |
| `craft_outfit` | `item_id` | `wardrobe.craftOutfit` | 在锦绣坊/铁匠铺旁按配方制作衣着：扣私钱与行囊材料，只进 `closet`；需未拥有 |

服务端校验顺序：会话 → 基本参数 → 回执 → `expected_version` → 结算时钟 → 规则校验 → `version+1` → CAS 保存 → 回执。
`message` 的拒绝/成功文案来自 `RuleError` 或动作返回值，例如：`私钱不足`、`行囊空间不足`、`本店不经营此物`、
`今天已采过，明日再来`、`今日已办理，明日再来`、`民心已满`、`距离太远，请走近一些`、`楔子得锁住桥板。按从下到上的顺序再试一次。`、
`尚未获得这件衣着`、`请先到锦绣坊`、`材料不足：丝绸`、`已经拥有这件衣着`。

### 4.5 Clock / Sync / Log（移动见 movement_server.md）

- **旧 Move**：`C2SGameMove{x,z,angle}` 已停用。处理器仍解码并回 `S2CGameAck`，但固定是
  `GAME_CODE_GAME_CODE_INVALID_REQUEST`，不会修改位置或推进版本；新移动只能走 interactive_server 的
  `C2SMoveEnter / C2SMoveInput / C2SMoveSync`，回执是 `S2CMoveState`。交互距离/快照现在读取
  `player_presence` 的服务器权威坐标。
- **Clock**：`C2SGameClock{request_id, expected_version(0 不校验), running, speed(1/2/5 或 0 保持), sync_only}`。
  `sync_only=true` 时不改设置，只结算并返回快照（心跳）。运行中建议每 5 秒发一次心跳；读日志不触发结算、不算活跃。
- **Sync**：`C2SGameSync{request_id}`。结算时钟 + 持久化 + 返回快照，不改变版本号。
- **Log**：`C2SGameLog{kind:"history"|"ledger", offset, limit}`。最新在前；`kind` 空视为 `history`；
  `limit` 默认 10、最大 20；`next_offset` 供翻页；到末尾后 `lines=[]` 且 `next_offset==offset`；单页行总字节 ≤3000 B。

### 4.6 JSON 模式示例

`system.txt` 的 `protocolType=json` 时（actor 与 gateway 必须一致，并重启），载荷是标准 Protobuf JSON：

```jsonc
// C2SGameCommand（protojson 接受 snake_case 或 lowerCamelCase 输入）
{"request_id":"cmd-1001","expected_version":2,"action":"gather","place":"mine"}

// S2CGameState（输出 UseProtoNames=true、EmitUnpopulated=true）
{
  "code":"GAME_CODE_OK",
  "message":"青石矿场 · 铁矿石 ×3 · 铜矿石 ×1",
  "request_id":"cmd-1001","player_id":"p_1a2b3c4d5e6f7a8b","slot":1,"version":3,
  "server_time_ms":"1700000000000",
  "state":{ "hero":{ "quest":"plan", "...":"..." }, "day":0, "hour":9, "...":"..." },
  "clock":{"running":true,"speed":1,"server_time_ms":"1700000000000"},
  "replayed":false,"events":[],"history_total":2,"ledger_total":3,
  "rank":"异乡人","growth":"水患初歇","protocol_version":"20261222MoveV1"
}
```

注意 protojson 会把 64 位整数（`int64 server_time_ms`）输出为字符串、枚举输出为符号名。protobuf 模式为二进制编码，
字段号见 `game.proto`。本地二进制全链路与 JSON 全链路均通过 `test/game/e2e_test.go`。

---

## 5. 一致性、时钟与并发

### 5.1 版本 `version`

- 新存档 `version = 1`；每个成功的 `C2SGameCommand` 恰好 `+1`（包括 `timber` 的前两份拾取这种“部分推进也算成功”的动作）。
- 规则拒绝、无效请求、冲突、`Clock/Sync/Log` 和全部移动输入（包括 `C2SMoveEnter`）都不改变 actor 的版本。
- 客户端每次发 Command 必须带它看到的最新 `version` 作为 `expected_version`。收到 4（冲突）时用响应里的 `state/version` 覆盖本地并提示用户重试；收到其他失败同理。
- 时钟流逝（小时变化、跨日结算）**不增加版本**，避免“每 5 秒心跳就换版本”导致动作永远过期。服务端在应用动作前先按同一 `now` 结算最新状态，动作基于结算后的资源判定。
- 读日志不结算时钟，避免“看账本让时间走”。

### 5.2 幂等回执

- `request_id` 必填、长度 1..128。首次成功动作后，把完整 `S2CGameState` 用 `proto.Marshal` 存入
  `game_saves.receipts[{request_id, version, response_pb, created_at_ms}]`；每档只保留最近 64 条。
- 同一存档再次收到同一 `request_id`（即使 `expected_version` 已过期、哪怕换了连接重新 Enter）→ 直接返回首次响应，
  `replayed=true`，不重复扣/发任何资源。存储的是 protobuf，重放时按当前协议的编码器重新编码（故切换 protobuf/JSON 也能重放）。
- 规则拒绝不写回执。客户端重试“被拒绝”的请求会重新校验（例如补够钱后再买同一请求号）；如果希望语义固定，可为每次新的尝试换 request_id（推荐所有请求都用新的 UUID）。
- 回执按存档隔离；slot 1 / slot 2 的同名 request_id 互不影响。

### 5.3 CAS 与失败恢复

`MongoStore.UpdateSave(doc, expectedVersion)` 执行：

```js
db.game_saves.updateOne({_id: doc._id, version: expectedVersion}, {$set: {version, state_json, clock, receipts, updated_at_ms}})
```

返回 `matched==0` 表示别的请求/进程推进了版本。`Command` 会重新读取存档：若同一 request_id 已被另一进程完成则回放；
否则返回 4 + 最新快照。时间结算/位置同步不涨版本，也用当前版本做 CAS；冲突时重读并重新结算（最多 3 次）。

`Service` 内部有内存缓存（`records`，最多 4096 档，超出按任意顺序淘汰；淘汰后按 session 的存档 key 重新读库）和
`(gate_id, session_id) → (player_id, slot)` 会话表。actor 进程重启后两者清空，客户端需用 token 重新 Enter（数据仍在 MongoDB）。

### 5.4 服务端时钟

| 项 | 规则 |
| --- | --- |
| 基本速度 | 1 倍速：1 游戏小时 = 75000 ms，24 小时 = 1800 s（30 分钟）；速度只能是 1、2、5（对应 30/15/6 分钟一天），`hours = elapsed_ms × speed / 75000` |
| 初始 | `clock.running=false, speed=1`；玩家完成 `letter` 节点（`hero.quest` 从 `letter` 变 `plan`）后自动 `running=true, speed=保持`；之前也可以手动 `C2SGameClock(running=true)` 启动 |
| 暂停/继续 | `C2SGameClock{running:false}` 停止；`running:true` 以当前 `speed` 继续；继续时重新锚定当前时刻 |
| 结算时机 | `Enter / Command / Clock / Sync` 会结算；`Log` 与已废弃的 `Move` 不结算也不刷新活跃时间 |
| 空闲自动暂停 | 距上次请求超过 120 s，则只结算到 `last_active+120s` 并暂停，之后时间不再走；120 s 宽限期是真实时间，不随速度变，在新时钟下 1× 只推进 1.6 游戏小时、5× 推进 8 游戏小时，不再等于一整天 |
| 心跳 | 活跃页面每 5 秒 `C2SGameSync` 或 `C2SGameClock(sync_only=true)` 一次；切到后台停止心跳即可自然暂停；回前台可先 Sync 再恢复 |
| 跨日结算 | 与客户端 `advance(s,hours)` 完全一致：当日 `income → day++ → 加钱木粮 → 缺粮扣民心/可能减人口、否则加民心/每 3 日可能迁入 1 人 → 写镇志 → 到期轮换委托并写逾期`；一次请求跨多日按顺序逐日；新增镇志行进 `S2CGameState.events` |
| 时间回拨 | 若服务端时间 < 时钟锚点，不倒退游戏时间，重新锚定当前时刻 |

`state.hour` 是快照时刻的值；客户端如需平滑显示，可用 `快照.hour + (当前本地时间 − server_time_ms) × speed / 75000` 估算，但一切以服务端 Sync 为准。

### 5.5 会话与身份

- `Enter` 成功后，会话表绑定 `(gate_id, session_id)`；`gateway_server` 每次重连分配新的 session ID，所以换连接/重连后必须先 `Enter`。
- 当前是“持有令牌即玩家”的 bearer 模型（适合单机/内网/后续接入正式登录）。不要在日志或前端明文展示 token；生产环境请叠加 TLS 与登录体系。
- `token` 需为 16..128 位 `A-Z a-z 0-9 - _ . ~`；服务端不会把客户端传入的 token 回显在响应里（只有服务端新生成时返回一次）。

---

## 6. 持久化（MongoDB）

沿用框架在 `main.go` 初始化的读写分离 Mongo 客户端（`actorSerConfig` 的 `mongoRead/WriteAddress`，默认本地 `127.0.0.1:27017`）。

数据库 `yunxi`：

| 集合 | `_id` | 文档字段 |
| --- | --- | --- |
| `players` | `sha256(token)` 十六进制 | `player_id`（`p_`+16 hex）、`created_at_ms` |
| `game_saves` | `<player_id>:<slot>` | `player_id, slot, version(uint64), state_json(string), clock{running,speed,anchor_ms,last_active_ms}, receipts[{request_id,version,response_pb,created_at_ms}], created_at_ms, updated_at_ms` |
| `player_presence` | `<player_id>:<slot>` | `map_id,map_version,x,z,angle,last_seq,revision,epoch,owner_id,last_tick_ms,lease_until_ms,updated_at_ms`；由 interactive_server 权威写入，字段见 movement_server.md |

- `state_json` 与客户端 `localStorage` 的存档字段同名同义：`hero{quest,x,z,angle,fame,route,found,notes,meal,coins,bonds,bag,closet,outfit}`
  （其中 `bag{silver,merit,capacity,goods,waiting,unread,harvest,ledger,boost,extra}`；`merit` 只作旧档兼容，读取时 1:1 并入 `fame` 并清零，界面不再显示功勋）、`day,hour,pop,cash,rice,wood,mood,herbs,ore,tea,used,levels,job,stage,due,done,history`。
  可以直接把这份 JSON 丢给客户端的 `restore()` 得到同一份存档（`route:""` 对应 `null`、`route` 的 choose 规则会归一）。
- **首次进入新档**：`state_json` = `rules.Start()` 序列化；后续每次成功 Command/时钟结算会更新 `state_json` 与 `clock`。位置推进只写 `player_presence`；actor 读快照/命令前从那里取最新坐标覆盖 `state_json` 中的位置缓存，actor 写存档不会覆盖 `player_presence`。
- 成功的 `C2SGameCommand` 在返回 OK 前完成 `UpdateSave`（CAS 成功才返回 OK；写入失败返回 `GAME_INTERNAL` 并重新加载数据库快照）。`Enter/Clock/Sync` 的结算写入若失败会记录日志并返回当前内存快照；下一次请求仍会走同一 CAS 逻辑，不会越过版本校验。这些方法/命令读取 `player_presence` 失败时直接返回 `GAME_INTERNAL`，不会退回缓存里的旧坐标。
- 建议索引：`_id` 已自动唯一索引；`players._id` 即 token 哈希查询。如需按玩家列存档可自建 `{player_id:1, slot:1}`。
- `Memcached` 未用于游戏状态（避免缓存与 CAS 不一致）；沿用框架启动流程即可。
- `MemCacheConnectClientInit`/`MongoDBConnectClientInit` 在 actor 启动时必须能连通（`net_sql.db` 的 actorSerId=1 配置）。测试/本地可用自己的 Mongo & memcached 实例。

---

## 7. 构建、运行与测试

### 7.1 自动测试

```powershell
cd Server
gofmt -l src                                   # 应为空
go build ./...
go test ./src/game ./src/actor_server/game ./src/movement ./src/interactive_server/movement
go test ./src/...                             # 含全部服务层/移动测试，无需数据库
node test/game/parity_client.mjs               # 可选：重新生成黄金存档后重跑 TestGoldenParityWithClient
```

- `src/game`：21 个测试函数，覆盖两条主线路线、全部谜题/拒绝路径、旧档修复、背包溢出/扩容、交易/兑换/采集/使用、镇务/委托/地标/跨年、交互与任务物品、衣橱/购买与裁衣/三类日常加成；`TestGoldenParityWithClient` 与客户端存档逐字段对照（含 wardrobe 场景），`TestStoryTextParityWithClient` 对齐 18 节主线文案，`TestWardrobeDefinitionsParityWithClient` 对齐 21 件衣着并锁定无战斗字段。
- `src/actor_server/game`：覆盖 Enter/账号/两册独立、版本冲突、回执重放（含重启后）、时钟 1×/5×/暂停/空闲自动暂停、日志分页与字节预算、18 节全流程及响应包长、最坏情况包长、JSON/protobuf 双编码、协议表号与路由；位置测试改为从权威 `player_presence` 读取，并验证旧 Move 拒绝与位置存储故障 fail-closed。
- `src/movement` 与 `src/interactive_server/movement`：地图/规则客户端对照、输入速率与碰撞、动态桥/摊位、所有权 epoch 栅栏、重启恢复和落库失败不确认；详见 [movement_server.md](./movement_server.md)。

### 7.2 真实链路 e2e（可选）

`test/game/e2e_test.go` 默认 `t.Skip`，需要本地有 Mongo(27017)、memcached(11211)，并按 `net_sql.db` 默认配置启动 `actor_server 1`、`gateway_server 1` 与 `interactive_server 1`：

```powershell
# 假设三者在运行；Server 目录下
$env:YUNXI_E2E_ADDR = "127.0.0.1:7891"
go test ./test/game -run TestGameEndToEnd -count=1 -v
```

e2e 覆盖：TCP 分包格式 → `C2SGameSync(未进入=NOT_ENTERED)` → actor Enter → 第一节 → 回执重放 → 过期版本冲突 → 旧 Move 被拒且位置不变 → 移动 Enter → 真实等待后的服务器位移 → actor 快照读取权威位置 → 重复/跳号 → 移动 Sync → **断开重连后 actor/interactive 分别重入并从共享权威位置继续**。
把 `system.txt` 的 `protocolType` 改为 `json`、重启 actor+gateway+interactive 后同一测试改用 `protojson` 编码，两边均通过。

启动提示：本次 e2e 需要启动 interactive_server（默认端口 9999）；网关还会去连 modularized(7691)/web(7991)，日志中的这类重试信息不影响测试；另外需保证 `log/moduleLog` 目录存在（`main.go` 的 `printer.CreateLogger` 要求）。详细启动与清理方式见 [movement_server.md](./movement_server.md)。

### 7.3 协议修改流程

1. 修改 `proto/mutual_pb/pb_src/game.proto`（字段号只增不改；不要复用已发布的字段号/协议号）。
2. `cd proto/mutual_pb/pb_src && protoc -I . --go_out=../ ./game.proto`（脚本 `script/win/protobuf.bat` / `script/unix/protobuf.sh` 已包含）。
3. 新增消息时同时更新两份 `allprotocol.json`（保持旧号不动，按顺序追加新号）与 `distribute_config.json` 的
   `CS_actor_server`（客户端请求）/`CS_gateway_server`（服务端回包），并在 `module.go` 的 `Register` 与对应 handler 中注册。
4. 跑第 7.1、7.2 节测试。

---

## 8. 客户端接入清单（后续改 Client 时）

1. **令牌 & 两册**：每个浏览器生成并存一个长期随机 token（如 32 字节 hex/base64url）；`slot` 1 对应现
   `yunxi.save.v1` 的独立账号空间，2 对应第二册。首次加载发 `C2SGameEnter{token, slot}`，保存响应的
   `state / version / clock`。断线重连/刷新页面重新 `Enter`（token 不变）。
2. **不要上传存档**：`main.js` 里的 `act(...) / complete(...) / use(...) / trade(...) / gather(...) / exchange(...) / claim(...) / eat(...)` 都改为
   组装 `C2SGameCommand`（动作名相同，参数见 4.4 表）。本地乐观 UI 可以保留，但收到响应以 `state` 为准，失败时回滚。
3. **移动**：Cocos 客户端按 [movement_server.md](./movement_server.md) 接入 `C2SMoveEnter → C2SMoveInput(50ms/seq) → C2SMoveSync`；客户端只发送方向/奔跑意图，不能再用 `C2SGameMove` 上报坐标。位置先以权威回执为准，可以按同一份地图做预测与校正。
4. **时钟**：删掉本地 `advance(s, dt)` 作为权威结算。`tick(dt)` 只做动画/时间显示外推；`letter` 完成后服务端自动启动时钟；页面可见时每 5 秒 `C2SGameSync` 心跳，隐藏/打开侧栏/对话时停止心跳（自然暂停），恢复时先 Sync。速度按钮发 `C2SGameClock{speed, running:true}`，暂停发 `running:false`。当前本地浏览器版按 75 秒=1 游戏小时（30 分钟一天）运行，服务端 `ClockMsPerGameHour=75000` 与之对齐；Cocos 接入后只显示服务器的 `day/hour` 与同一套季节推导，不能再自己计时做权威结算。
5. **日志**：`B` 行囊的「账簿」与镇志面板调用 `C2SGameLog{kind:"ledger"|"history", offset, limit}` 翻页；`S2CGameState` 的 `history_total/ledger_total` 可用于显示条数。
6. **任务物品**：`hero.bag` 仍不存任务物品；用 `state.hero.quest/found/notes` 按客户端 `journey.inventory` 推导（或由服务端快照的 `rank/growth` 辅助 UI）。
7. **请求编号**：每个用户动作生成新的 UUID/递增随机号（如 `crypto.randomUUID()`）；网络重试必须复用同一 request_id；收到 `replayed` 不重复提示奖励，也不要把旧的 `state` 再写回（除非确认它就是你刚发请求的响应）。
8. **冲突处理**：收到 `GAME_CODE_VERSION_CONFLICT` 用响应 `state` 刷新 UI 后提示“状态已更新”；通常只在多标签页/多设备同时操作同一个 slot 时出现。请确保同一册同时只开一个页面（同客户端约定）。
9. **兼容老本地档**：服务端 `rules.DecodeSave` 已能修复客户端存档 JSON。若要支持“把浏览器旧档迁到服务端”，建议后续加一个一次性迁移接口/脚本，把 `DecodeSave` 结果作为首份状态写入并递增版本；不要信任客户端上传的金钱/物品数额。

---

## 9. 已知边界与后续

- 单玩家单档模型：同一 slot 的并发客户端由版本冲突保护，没有城镇共享/权限/加速投票。
- 角色位置由 `interactive_server` 权威计算（输入速率、碰撞、跨实例 epoch），actor 用该位置做距离校验；跨服多人广播/其他玩家同步仍未实现，已知边界见 [movement_server.md](./movement_server.md) 第 6 节。
- 回合制时间推进以请求为触发点；没有后台 goroutine 定时结算。心跳驱动，每档每 5 秒一次 MongoDB 写；规模扩大时可把心跳/时钟落库做合并或缓存。
- actor 进程内会话与缓存不跨进程共享；每个 gateway 对应一个 actor 实例时行为最佳。多 actor 写同档靠 CAS 返回冲突，客户端重试即可。没有做分布式锁/分片路由。
- 第一章 18 节与 `end` 是终态；下一章需在 `Steps` 的 `end` 前插入新节点并迁移旧 `end`，不要改既有节点 ID/顺序（同客户端约定）。
- 服务端默认不提供 HTTP 导入接口/管理后台；`state_json` 可以用客户端 `restore()` 直接读取，便于导出调试。
- 协议未设 rate limit；网关已有连接数/包长/denylist 基础防护，公网部署前应按 `gateway_server` 文档配置白名单、TLS 与鉴权。

---

## 10. 快速索引

- 规则：`Server/src/game/`
- 业务入口：`Server/src/actor_server/game/service.go`（`Service.Enter/Command/Clock/Sync/Log`）
- 移动：`Server/src/movement/`、`Server/src/interactive_server/movement/`、[movement_server.md](./movement_server.md)
- 处理器：`Server/src/actor_server/game/module.go`
- 路由与号：`Server/proto/distribute_config.json`、`Server/proto/mutual_pb/pb_src/allprotocol.json`
- 黄金对照：`Server/test/game/parity_client.mjs` → `Server/src/game/testdata/client_parity.json`
- 真机 e2e：`Server/test/game/e2e_test.go`
