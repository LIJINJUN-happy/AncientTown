package game

// 衣橱与衣着规则。衣着是独立收藏，不占行囊格；每个部位只有当前穿戴的一件生效。
// 服务端与 Client/inventory/wardrobe.js 保持同一套 ID、名称、日常加成与文案。

// OutfitSlots 是首版开放的三个穿戴位（佩饰位预留给后续）。
var OutfitSlots = []string{"robe", "head", "feet"}

// SlotNames 是部位的中文名。
var SlotNames = map[string]string{"robe": "衣袍", "head": "头饰", "feet": "鞋履"}

// OutfitCostItem 是裁衣/打造所需的一件材料。
type OutfitCostItem struct {
	ID int
	N  int
}

// Outfit 是一件衣着定义。Repair 是修缮铜钱的百分比减免（5 表示 -5%）。
type Outfit struct {
	ID         int
	Name       string
	Slot       string
	Icon       string
	Grade      int
	Desc       string
	Gather     int
	Repair     int
	Commission int
	SourceKind string // initial / shop / craft / story / later
	SourceShop string // 商铺或制作地点 key（silkShop / smith）
	Price      int
	CraftCash  int
	CraftItems []OutfitCostItem
	SourceText string
}

// InitialOutfitIDs 是每个存档默认拥有的三件初始衣着。
var InitialOutfitIDs = []int{60001, 60011, 60021}

// Outfits 的首批衣着与 Client/inventory/wardrobe.js 的 rows 一一对应。
var Outfits = []Outfit{
	{ID: 60001, Name: "青布衫", Slot: "robe", Icon: "robe", Grade: 0,
		Desc:       "诗落凝回镇时穿的旧衣。青布洗得发白，针脚却密实。",
		SourceKind: "initial"},
	{ID: 60002, Name: "绣梅春衫", Slot: "robe", Icon: "springRobe", Grade: 2,
		Desc:       "锦绣坊新裁的春衫，衣摆绣一枝白梅；走动时，袖口藏着微风。",
		Gather:     1,
		SourceKind: "shop", SourceShop: "silkShop", Price: 180},
	{ID: 60003, Name: "工匠围裳", Slot: "robe", Icon: "apron", Grade: 1,
		Desc:       "耐脏耐磨的工匠围裳，腰间可插刻刀与木尺。",
		Repair:     5,
		SourceKind: "craft", SourceShop: "silkShop", CraftCash: 80,
		CraftItems: []OutfitCostItem{{30001, 2}, {30011, 1}}},
	{ID: 60004, Name: "青藤行装", Slot: "robe", Icon: "armor", Grade: 2,
		Desc:       "老藤浸油编成的行装，轻便坚韧，适合山野行走。",
		SourceKind: "craft", SourceShop: "smith", CraftCash: 120,
		CraftItems: []OutfitCostItem{{30002, 4}, {30003, 2}}},
	{ID: 60005, Name: "归雁礼服", Slot: "robe", Icon: "warArmor", Grade: 4,
		Desc:       "暗红底色的归雁礼服，胸前嵌一面铜镜，映着旧灯的光。",
		SourceKind: "craft", SourceShop: "smith", CraftCash: 600,
		CraftItems: []OutfitCostItem{{30003, 6}, {30004, 2}, {30011, 1}}},
	{ID: 60006, Name: "归雁郡主袍", Slot: "robe", Icon: "officialRobe", Grade: 3,
		Desc:       "昭宁郡主归雁灯会受封时穿的礼服，襟口绣归雁，腰间可悬郡主印。",
		Commission: 2,
		SourceKind: "story", SourceText: "卷一 · 归雁灯会·实封后获得"},
	{ID: 60008, Name: "杏花小袄", Slot: "robe", Icon: "apricotRobe", Grade: 2,
		Desc:       "杏子色的春袄，领边与裙角绣着杏花，腰间束一条青玉色带。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 260},
	{ID: 60009, Name: "月白襦裙", Slot: "robe", Icon: "moonRobe", Grade: 2,
		Desc:       "月白襦裙衬着青灰裙缘，腰间系一根梅红丝绦，素净里带一点暖色。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 300},
	{ID: 60010, Name: "临江烟雨裙", Slot: "robe", Icon: "linjiangRobe", Grade: 2,
		Desc:       "烟蓝的裙身像临江水雾，裙缘沉作深青，腰间束一条暖金细带。",
		SourceKind: "shop", SourceShop: "hudongXiu", Price: 320},
	{ID: 60011, Name: "素布头巾", Slot: "head", Icon: "clothHat", Grade: 0,
		Desc:       "素布包头，挡尘也挡山风。",
		SourceKind: "initial"},
	{ID: 60012, Name: "梅枝木簪", Slot: "head", Icon: "hairpin", Grade: 1,
		Desc:       "梅枝削成的木簪，簪头雕着一朵小小的白梅。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 60},
	{ID: 60013, Name: "归雁金冠", Slot: "head", Icon: "crown", Grade: 3,
		Desc:       "归雁金冠，与归雁礼服、踏云靴相衬。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 260},
	{ID: 60014, Name: "杏花绢花", Slot: "head", Icon: "apricotHair", Grade: 1,
		Desc:       "两朵杏花绢花斜簪在鬓边，浅粉花瓣衬着一点金蕊。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 90},
	{ID: 60015, Name: "竹叶银簪", Slot: "head", Icon: "bambooPin", Grade: 2,
		Desc:       "银簪横贯发髻，簪头垂下两片青玉竹叶，走动时轻轻摇晃。",
		SourceKind: "shop", SourceShop: "qinglanWeavingShop", Price: 150},
	{ID: 60016, Name: "莲纹银簪", Slot: "head", Icon: "lotusPin", Grade: 2,
		Desc:       "银簪簪着一朵并蒂莲，浅粉花瓣下坠着一点青玉。",
		SourceKind: "shop", SourceShop: "hudongXiu", Price: 160},
	{ID: 60021, Name: "布鞋", Slot: "feet", Icon: "clothShoes", Grade: 0,
		Desc:       "千层底布鞋，走惯石板路。",
		SourceKind: "initial"},
	{ID: 60022, Name: "工匠靴", Slot: "feet", Icon: "boots", Grade: 1,
		Desc:       "结实的工匠靴，鞋头包着薄铁片。",
		SourceKind: "shop", SourceShop: "smith", Price: 90},
	{ID: 60023, Name: "踏云靴", Slot: "feet", Icon: "warBoots", Grade: 3,
		Desc:       "踏云靴，靴筒织着流云纹，轻便稳当。",
		SourceKind: "shop", SourceShop: "smith", Price: 240},
	{ID: 60024, Name: "杏花绣履", Slot: "feet", Icon: "embroideredShoes", Grade: 1,
		Desc:       "杏花纹的软缎绣履，鞋尖缀一点米白珠光。",
		SourceKind: "shop", SourceShop: "silkShop", Price: 90},
	{ID: 60025, Name: "青竹履", Slot: "feet", Icon: "bambooShoes", Grade: 1,
		Desc:       "青竹色的软底鞋，鞋沿压着一线浅金。",
		SourceKind: "shop", SourceShop: "qinglanWeavingShop", Price: 110},
	{ID: 60026, Name: "云头履", Slot: "feet", Icon: "cloudShoes", Grade: 1,
		Desc:       "水蓝鞋面绣着两朵云头，鞋沿滚一线米金。",
		SourceKind: "shop", SourceShop: "hudongXiu", Price: 110},
}

var outfitByID = func() map[int]*Outfit {
	m := make(map[int]*Outfit, len(Outfits))
	for i := range Outfits {
		m[Outfits[i].ID] = &Outfits[i]
	}
	return m
}()

// OutfitByID 查询衣着定义。
func OutfitByID(id int) (*Outfit, bool) {
	o, ok := outfitByID[id]
	return o, ok
}

// OutfitStats 是当前穿戴汇总的三类日常加成。
type OutfitStats struct {
	Gather     int
	Repair     int
	Commission int
}

// FreshOutfit 返回初始三个部位的穿戴。
func FreshOutfit() map[string]int {
	return map[string]int{"robe": 60001, "head": 60011, "feet": 60021}
}

// RestoreWardrobe 修复衣橱：补初始三件、清理未知 ID 与错部位/未解锁衣着；
// 已完成第一章的旧档自动补发云溪管事袍。与客户端 restoreWardrobe 保持同一行为。
func RestoreWardrobe(h *Hero) {
	out := make([]int, 0, len(InitialOutfitIDs)+len(h.Closet))
	seen := map[int]bool{}
	for _, id := range InitialOutfitIDs {
		out = append(out, id)
		seen[id] = true
	}
	for _, id := range h.Closet {
		if _, ok := outfitByID[id]; ok && !seen[id] {
			seen[id] = true
			out = append(out, id)
		}
	}
	if h.Quest == "end" && !seen[60006] {
		out = append(out, 60006)
		seen[60006] = true
	}
	h.Closet = out
	if h.Outfit == nil {
		h.Outfit = FreshOutfit()
		return
	}
	next := map[string]int{"robe": 0, "head": 0, "feet": 0}
	for _, slot := range OutfitSlots {
		id := h.Outfit[slot]
		if o, ok := outfitByID[id]; ok && o.Slot == slot && seen[id] {
			next[slot] = id
		}
	}
	h.Outfit = next
}

// UnlockOutfit 把一件衣着加入衣橱；已拥有或 ID 未知返回 false。
func UnlockOutfit(h *Hero, id int) bool {
	if _, ok := outfitByID[id]; !ok {
		return false
	}
	for _, v := range h.Closet {
		if v == id {
			return false
		}
	}
	h.Closet = append(h.Closet, id)
	return true
}

// OutfitStatsFor 汇总当前穿着的日常加成。
func OutfitStatsFor(h *Hero) OutfitStats {
	var total OutfitStats
	for _, slot := range OutfitSlots {
		o, ok := outfitByID[h.Outfit[slot]]
		if !ok || o.Slot != slot {
			continue
		}
		total.Gather += o.Gather
		total.Repair += o.Repair
		total.Commission += o.Commission
	}
	return total
}

// EquipOutfit 穿上一件已拥有的衣着。成功后写入随身账簿。
func EquipOutfit(h *Hero, id int) (string, error) {
	o, ok := outfitByID[id]
	if !ok {
		return "", ruleErr("没有这件衣着")
	}
	owned := false
	for _, v := range h.Closet {
		if v == id {
			owned = true
			break
		}
	}
	if !owned {
		return "", ruleErr("尚未获得这件衣着")
	}
	if h.Outfit[o.Slot] == id {
		return "", ruleErr("已经穿着这件衣着")
	}
	if h.Outfit == nil {
		h.Outfit = FreshOutfit()
	}
	h.Outfit[o.Slot] = id
	return logBag(h, "换上 "+o.Name), nil
}

// UnequipOutfit 卸下某个部位的衣着。
func UnequipOutfit(h *Hero, slot string) (string, error) {
	valid := false
	for _, s := range OutfitSlots {
		if s == slot {
			valid = true
			break
		}
	}
	o, ok := outfitByID[h.Outfit[slot]]
	if !valid || !ok {
		return "", ruleErr("这个部位没有穿衣着")
	}
	h.Outfit[slot] = 0
	return logBag(h, "卸下 "+o.Name), nil
}

// BuyOutfit 在对应商铺购买一件衣着（不占行囊格）。
func BuyOutfit(s *State, id int) (string, error) {
	h := &s.Hero
	o, ok := outfitByID[id]
	if !ok {
		return "", ruleErr("没有这件衣着")
	}
	if o.SourceKind != "shop" {
		return "", ruleErr("这件衣着不出售")
	}
	for _, v := range h.Closet {
		if v == id {
			return "", ruleErr("已经拥有这件衣着")
		}
	}
	shop, exists := Shops[o.SourceShop]
	if !exists || !Nearby(h, o.SourceShop) {
		name := "店"
		if exists {
			name = shop.Name
		}
		return "", ruleErr("请先到" + name)
	}
	if h.Coins < o.Price {
		return "", ruleErr("私钱不足")
	}
	h.Coins -= o.Price
	h.Closet = append(h.Closet, id)
	return logBag(h, shop.Name+" · 购入"+o.Name+" · 私钱 -"+itoa(o.Price)+" 文"), nil
}

// CraftOutfit 在锦绣坊/铁匠铺制作一件衣着，消耗私钱与行囊材料。
func CraftOutfit(s *State, id int) (string, error) {
	h := &s.Hero
	o, ok := outfitByID[id]
	if !ok {
		return "", ruleErr("没有这件衣着")
	}
	if o.SourceKind != "craft" {
		return "", ruleErr("这件衣着不能制作")
	}
	for _, v := range h.Closet {
		if v == id {
			return "", ruleErr("已经拥有这件衣着")
		}
	}
	shop, exists := Shops[o.SourceShop]
	if !exists || !Nearby(h, o.SourceShop) {
		name := "店"
		if exists {
			name = shop.Name
		}
		return "", ruleErr("请先到" + name)
	}
	if h.Coins < o.CraftCash {
		return "", ruleErr("私钱不足")
	}
	for _, cost := range o.CraftItems {
		if h.Bag.Goods[cost.ID] < cost.N {
			name := itoa(cost.ID)
			if it, ok := itemByID[cost.ID]; ok {
				name = it.Name
			}
			return "", ruleErr("材料不足：" + name)
		}
	}
	h.Coins -= o.CraftCash
	for _, cost := range o.CraftItems {
		change(&h.Bag, cost.ID, -cost.N)
	}
	h.Closet = append(h.Closet, id)
	msg := "制成衣着「" + o.Name + "」"
	if o.CraftCash > 0 {
		msg += " · 私钱 -" + itoa(o.CraftCash) + " 文"
	}
	return logBag(h, msg), nil
}
