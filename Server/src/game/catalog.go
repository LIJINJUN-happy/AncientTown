// Package game 是《云溪镇 · 初入云溪》的纯规则域。
//
// 它与客户端 Client/inventory/catalog.js、economy.js、journey.js、town.js、
// districts.js、story.js 保持同一套物品、地点、任务与数值。包内不依赖网络、
// 存储和框架，所有函数只读写 GameState，便于单测以及将来在其它服务中复用。
package game

// Item 是行囊中的普通物品（货币和任务道具单独记录，不占格）。
type Item struct {
	ID       int
	Name     string
	Icon     string
	Price    int
	Grade    int // 0 凡品 .. 4 绝品
	Desc     string
	Effect   string // yield / mood / bond / speed / expand / donate，空为无即时效果
	Value    int    // 数值效果
	ValueStr string // 效果参数为字符串时使用（bond 情谊对象、donate 镇库字段）
	Category string // 道具 / 材料
	Limit    int    // 每格堆叠上限
}

// Items 的顺序和客户端 catalog.js 的 rows 完全一致。
var Items = []Item{
	{20001, "白面馒头", "bun", 5, 0, "下一次个人采集多得 1 份。", "yield", 1, "", "道具", 99},
	{20002, "糯米团", "bun", 8, 0, "下一次个人采集多得 2 份。", "yield", 2, "", "道具", 99},
	{20003, "阳春面", "bowl", 15, 1, "与邻里分享，民心 +2。", "mood", 2, "", "道具", 99},
	{20004, "桂花糕", "cake", 20, 1, "赠予杜芸，情谊 +3。", "bond", 1, "", "道具", 99},
	{20005, "清蒸鲈鱼", "fish", 50, 2, "分给渡口的乡亲，民心 +6。", "mood", 6, "", "道具", 99},
	{20006, "龙井茶", "cup", 30, 1, "下一次个人采集多得 3 份。", "yield", 3, "", "道具", 99},
	{20007, "粗制药散", "flask", 12, 0, "分给乡亲，民心 +1。", "mood", 1, "", "道具", 99},
	{20008, "金疮药", "flask", 30, 1, "送至义诊棚，民心 +4。", "mood", 4, "", "道具", 99},
	{20009, "养气丹", "flask", 80, 2, "襄助义诊，民心 +9。", "mood", 9, "", "道具", 99},
	{20010, "轻身散", "flask", 60, 2, "游戏运行时的 60 秒内，行走和奔跑速度提高 20%。", "speed", 60, "", "道具", 99},
	{20011, "蕴灵丸", "flask", 200, 3, "下一次个人采集多得 6 份。", "yield", 6, "", "道具", 99},
	{20012, "平安香囊", "pouch", 40, 2, "赠予顾棠，情谊 +3。", "bond", 5, "", "道具", 99},
	// 注：bond 的 Value 是情谊下标（1=杜芸，5=顾棠），效果固定 +3。
	{30001, "松木", "wood", 12, 0, "可捐给镇库，折 1 捆木材。", "donate", 1, "wood", "材料", 999},
	{30002, "竹材", "bamboo", 16, 0, "柔韧的青竹，木匠与货商常来收购。", "", 0, "", "材料", 999},
	{30003, "铁矿石", "ore", 24, 1, "可捐给镇库，折 1 份铁矿。", "donate", 1, "ore", "材料", 999},
	{30004, "铜矿石", "ore", 40, 2, "带有赤色斑纹的原矿，可在铁匠铺出售。", "", 0, "", "材料", 999},
	{30005, "紫苏", "leaf", 10, 0, "清香的药草，可捐给镇库。", "donate", 1, "herbs", "材料", 999},
	{30006, "白芷", "root", 18, 1, "北岭采得的药根，可捐给镇库。", "donate", 1, "herbs", "材料", 999},
	{30007, "人参", "root", 300, 3, "北岭珍品，偶有药农带来药铺。", "", 0, "", "材料", 999},
	{30008, "稻米", "rice", 8, 0, "可捐给镇库，折 1 石粮。", "donate", 1, "rice", "材料", 999},
	{30009, "茶叶", "leaf", 20, 1, "清早摘下的嫩芽，可捐给镇库。", "donate", 1, "tea", "材料", 999},
	{30010, "鲫鱼", "fish", 16, 0, "芦湾鲜鱼，可换钱或捐作口粮。", "donate", 1, "rice", "材料", 999},
	{30011, "丝绸", "silk", 80, 2, "锦绣坊织出的绸缎，可供商铺收购。", "", 0, "", "材料", 999},
	{30012, "桃子", "peach", 12, 0, "桃源果庄的鲜果，可捐作口粮。", "donate", 1, "rice", "材料", 999},
	{50001, "粗制鱼竿", "rod", 100, 1, "随身携带，芦湾捕鱼产量 +3。", "", 0, "", "道具", 1},
	{50002, "铁斧", "axe", 150, 1, "随身携带，林场伐木产量 +2。", "", 0, "", "道具", 1},
	{50003, "铁镐", "pick", 180, 1, "随身携带，矿场采矿产量 +2。", "", 0, "", "道具", 1},
	{50004, "药锄", "hoe", 120, 1, "随身携带，药园采药产量 +2。", "", 0, "", "道具", 1},
	{50005, "采集竹篮", "basket", 300, 2, "随身携带，每次个人采集产量 +1。", "", 0, "", "道具", 1},
	{50006, "行囊扩充袋", "pouch", 500, 3, "使用后增加 10 格，最多 100 格。", "expand", 10, "", "道具", 1},
}

// itemByID 提供 O(1) 的物品查询。
var itemByID = func() map[int]Item {
	m := make(map[int]Item, len(Items))
	for _, it := range Items {
		m[it.ID] = it
	}
	return m
}()

// ItemByID 查询物品定义。
func ItemByID(id int) (Item, bool) {
	it, ok := itemByID[id]
	return it, ok
}

// shopOrder 保持与客户端 catalog.js shops 对象的键顺序一致。
var shopOrder = []string{"general", "bank", "pharmacy", "smith", "grainShop", "teahouse", "silkShop"}

// Shop 是商铺或钱庄。Stock 为 nil 表示该地点不经营买卖（钱庄用非 nil 空切片占位）。
type Shop struct {
	Key   string
	Name  string
	At    [2]float64
	Stock []int
	All   bool // 杂货铺收购全部普通物品
}

// Shops 与客户端 catalog.js 的 shops 保持一致。
var Shops = map[string]*Shop{
	"general":   {Key: "general", Name: "云溪杂货铺", At: [2]float64{4.2, 8.24}, Stock: []int{20001, 20002, 20003, 20004, 20005, 20012, 50001, 50005, 50006}, All: true},
	"bank":      {Key: "bank", Name: "云溪钱庄", At: [2]float64{-4, 0}, Stock: []int{}},
	"pharmacy":  {Key: "pharmacy", Name: "回春药铺", At: [2]float64{-21.45, -3.63}, Stock: []int{20007, 20008, 20009, 20010, 20011, 30005, 30006, 30007, 50004}},
	"smith":     {Key: "smith", Name: "铁匠铺", At: [2]float64{22, -3.7}, Stock: []int{50002, 50003, 30003, 30004, 30001, 30002}},
	"grainShop": {Key: "grainShop", Name: "丰年米铺", At: [2]float64{-32.5, -3.65}, Stock: []int{30008, 20001, 20002, 20003, 30010, 30012}},
	"teahouse":  {Key: "teahouse", Name: "听雨茶楼", At: [2]float64{-11, 21}, Stock: []int{20004, 20006, 30009, 30012}},
	"silkShop":  {Key: "silkShop", Name: "锦绣坊", At: [2]float64{16, 22}, Stock: []int{30011, 20012, 50006}},
}

// sourceOrder 保持与客户端 catalog.js sources 对象的键顺序一致。
var sourceOrder = []string{"herbs", "mine", "grove", "lake", "peach", "tea", "rice"}

// Source 是个人采集点，每天限一次，收入诗落凝行囊而不是镇库。
type Source struct {
	Key   string
	Name  string
	At    [2]float64
	Drops []Drop
	Tool  int // 生效的随身工具，0 表示无
}

// Drop 是采集或奖励掉落的一堆物品。
type Drop struct {
	ID int
	N  int
}

// Sources 与客户端 catalog.js 的 sources 保持一致。
var Sources = map[string]*Source{
	"herbs": {Key: "herbs", Name: "百草园", At: [2]float64{-14, -19.35}, Drops: []Drop{{30005, 3}, {30006, 1}}, Tool: 50004},
	"mine":  {Key: "mine", Name: "青石矿场", At: [2]float64{19.8, -20}, Drops: []Drop{{30003, 3}, {30004, 1}}, Tool: 50003},
	"grove": {Key: "grove", Name: "松风林场", At: [2]float64{35, -4.7}, Drops: []Drop{{30001, 4}, {30002, 2}}, Tool: 50002},
	"lake":  {Key: "lake", Name: "芦湾渔场", At: [2]float64{-29, 8.1}, Drops: []Drop{{30010, 3}}, Tool: 50001},
	"peach": {Key: "peach", Name: "桃源果庄", At: [2]float64{-30, 21}, Drops: []Drop{{30012, 4}}},
	"tea":   {Key: "tea", Name: "云雾茶园", At: [2]float64{0, -21.8}, Drops: []Drop{{30009, 3}}},
	"rice":  {Key: "rice", Name: "稻香田", At: [2]float64{-10, 0.4}, Drops: []Drop{{30008, 5}}},
}

// Offer 是钱庄的一项兑换。From/To 可以是货币字段名（coins/silver/merit）
// 或物品 ID 的十进制字符串。
type Offer struct {
	From       string
	FromAmount int
	To         string
	ToAmount   int
}

// Offers 与客户端 catalog.js 的 offers 顺序一一对应（index 从 0 开始）。
var Offers = []Offer{
	{"coins", 1000, "silver", 1},
	{"silver", 1, "coins", 1000},
	{"merit", 5, "20012", 1},
	{"merit", 15, "20011", 1},
	{"merit", 25, "50005", 1},
	{"silver", 1, "50006", 2},
}

// MoneyOrder 是界面中货币的展示顺序。
var MoneyOrder = []string{"coins", "silver", "merit"}

// MoneyLabel 返回货币中文名；不是货币时返回名称。
func MoneyLabel(key string) string {
	switch key {
	case "coins":
		return "铜钱"
	case "silver":
		return "银两"
	case "merit":
		return "功勋"
	}
	if id, ok := parseInt(key); ok {
		if it, exists := itemByID[id]; exists {
			return it.Name
		}
	}
	return key
}

// LocationAt 统一查询店铺与采集点坐标（对应客户端 locations）。
func LocationAt(key string) (x, z float64, ok bool) {
	if sh, exists := Shops[key]; exists {
		return sh.At[0], sh.At[1], true
	}
	if src, exists := Sources[key]; exists {
		return src.At[0], src.At[1], true
	}
	return 0, 0, false
}
