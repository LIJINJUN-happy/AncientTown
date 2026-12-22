package game

import "math"

// 衣橱与衣着规则。衣着是独立收藏，不占行囊格；每个部位只有当前穿戴的一件生效。
// 服务端与 Client/inventory/wardrobe.js 保持同一套 ID、数值、套装与文案。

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
	Attack     int
	Defense    int
	HP         int
	Agility    int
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
		Desc:    "诗落凝回镇时穿的旧衣。青布洗得发白，针脚却密实。",
		Defense: 1, HP: 5, SourceKind: "initial"},
	{ID: 60002, Name: "绣梅春衫", Slot: "robe", Icon: "springRobe", Grade: 2,
		Desc:    "锦绣坊新裁的春衫，衣摆绣一枝白梅；走动时，袖口藏着微风。",
		Defense: 2, HP: 10, Agility: 1, Gather: 1,
		SourceKind: "shop", SourceShop: "silkShop", Price: 180},
	{ID: 60003, Name: "工匠围裳", Slot: "robe", Icon: "apron", Grade: 1,
		Desc:    "耐脏耐磨的工匠围裳，腰间可插刻刀与木尺。",
		Defense: 2, HP: 10, Repair: 5,
		SourceKind: "craft", SourceShop: "silkShop", CraftCash: 80,
		CraftItems: []OutfitCostItem{{30001, 2}, {30011, 1}}},
	{ID: 60004, Name: "藤甲猎装", Slot: "robe", Icon: "armor", Grade: 2,
		Desc:   "老藤浸油编成，轻便坚韧，适合山野行走。",
		Attack: 2, Defense: 5, HP: 20, Agility: 2,
		SourceKind: "craft", SourceShop: "smith", CraftCash: 120,
		CraftItems: []OutfitCostItem{{30002, 4}, {30003, 2}}},
	{ID: 60005, Name: "归雁战甲", Slot: "robe", Icon: "warArmor", Grade: 4,
		Desc:   "归雁纹札甲，胸前护心铜镜映着旧灯的光。",
		Attack: 8, Defense: 8, HP: 30, Agility: -1,
		SourceKind: "craft", SourceShop: "smith", CraftCash: 600,
		CraftItems: []OutfitCostItem{{30003, 6}, {30004, 2}, {30011, 1}}},
	{ID: 60006, Name: "云溪管事袍", Slot: "robe", Icon: "officialRobe", Grade: 3,
		Desc:    "云溪第一位女管事的常服，襟口绣归雁，腰间可悬铜印。",
		Defense: 2, HP: 10, Agility: 1, Commission: 2,
		SourceKind: "story", SourceText: "第一章 · 归雁灯会完成后获得"},
	{ID: 60007, Name: "玄色夜行衣", Slot: "robe", Icon: "nightRobe", Grade: 3,
		Desc:   "玄色夜行衣，轻便无声；山匪清剿章节开放后可得。",
		Attack: 4, Defense: 3, HP: 15, Agility: 5,
		SourceKind: "later", SourceText: "山匪清剿章节（尚未开放）"},
	{ID: 60011, Name: "素布头巾", Slot: "head", Icon: "clothHat", Grade: 0,
		Desc:    "素布包头，挡尘也挡山风。",
		Defense: 1, HP: 5, SourceKind: "initial"},
	{ID: 60012, Name: "梅枝木簪", Slot: "head", Icon: "hairpin", Grade: 1,
		Desc: "梅枝削成的木簪，簪头雕着一朵小小的白梅。",
		HP:   5, Agility: 1, SourceKind: "shop", SourceShop: "silkShop", Price: 60},
	{ID: 60013, Name: "归雁金冠", Slot: "head", Icon: "crown", Grade: 3,
		Desc:   "归雁金冠，与归雁战甲、踏云战靴配成一套。",
		Attack: 2, Defense: 1, HP: 10, Agility: 1,
		SourceKind: "shop", SourceShop: "silkShop", Price: 260},
	{ID: 60021, Name: "布鞋", Slot: "feet", Icon: "clothShoes", Grade: 0,
		Desc:    "千层底布鞋，走惯石板路。",
		Agility: 1, SourceKind: "initial"},
	{ID: 60022, Name: "工匠靴", Slot: "feet", Icon: "boots", Grade: 1,
		Desc:    "结实的工匠靴，鞋头包着薄铁片。",
		Defense: 1, Agility: 1, SourceKind: "shop", SourceShop: "smith", Price: 90},
	{ID: 60023, Name: "踏云战靴", Slot: "feet", Icon: "warBoots", Grade: 3,
		Desc:    "踏云战靴，靴筒织着流云纹，轻便稳当。",
		Defense: 2, Agility: 2, SourceKind: "shop", SourceShop: "smith", Price: 240},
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

// OutfitStats 是穿戴汇总后的全部属性（含日常加成与套装效果）。
type OutfitStats struct {
	Attack     int
	Defense    int
	HP         int
	Agility    int
	Gather     int
	Repair     int
	Commission int
}

// OutfitSetTier 是套装件数达到 Count 时增加的属性。
type OutfitSetTier struct {
	Count int
	Stats OutfitStats
}

// OutfitSetDef 是一套衣着的部件与档位奖励（对齐 wardrobe.js 的 outfitSets）。
type OutfitSetDef struct {
	Name  string
	IDs   []int
	Tiers []OutfitSetTier
}

// OutfitSets 目前只有归雁套装。
var OutfitSets = []OutfitSetDef{
	{Name: "归雁", IDs: []int{60005, 60013, 60023}, Tiers: []OutfitSetTier{
		{Count: 2, Stats: OutfitStats{Attack: 2}},
		{Count: 3, Stats: OutfitStats{HP: 20}},
	}},
}

// BaseCombat 是裸装时的基础战斗四维。
var BaseCombat = OutfitStats{Attack: 8, Defense: 2, HP: 100, Agility: 5}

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

// OutfitStatsFor 汇总当前穿着的属性与套装效果。
func OutfitStatsFor(h *Hero) OutfitStats {
	var total OutfitStats
	for _, slot := range OutfitSlots {
		o, ok := outfitByID[h.Outfit[slot]]
		if !ok || o.Slot != slot {
			continue
		}
		total.Attack += o.Attack
		total.Defense += o.Defense
		total.HP += o.HP
		total.Agility += o.Agility
		total.Gather += o.Gather
		total.Repair += o.Repair
		total.Commission += o.Commission
	}
	for _, set := range OutfitSets {
		count := 0
		for _, id := range set.IDs {
			for _, worn := range h.Outfit {
				if worn == id {
					count++
					break
				}
			}
		}
		for _, tier := range set.Tiers {
			if count >= tier.Count {
				total.Attack += tier.Stats.Attack
				total.Defense += tier.Stats.Defense
				total.HP += tier.Stats.HP
				total.Agility += tier.Stats.Agility
				total.Gather += tier.Stats.Gather
				total.Repair += tier.Stats.Repair
				total.Commission += tier.Stats.Commission
			}
		}
	}
	return total
}

// CombatStatsFor 返回含基础四维的最终战斗属性。
func CombatStatsFor(h *Hero) OutfitStats {
	s := OutfitStatsFor(h)
	return OutfitStats{
		Attack:  BaseCombat.Attack + s.Attack,
		Defense: BaseCombat.Defense + s.Defense,
		HP:      BaseCombat.HP + s.HP,
		Agility: BaseCombat.Agility + s.Agility,
	}
}

// PowerOf 是展示用战力评分（不参与实际伤害计算）。
func PowerOf(h *Hero) int {
	s := CombatStatsFor(h)
	return int(math.Round(float64(s.Attack*10+s.Defense*8+s.Agility*5) + float64(s.HP)*0.5))
}

// SetCount 返回某套装的当前部件数。
func SetCount(h *Hero, name string) int {
	for _, set := range OutfitSets {
		if set.Name != name {
			continue
		}
		count := 0
		for _, id := range set.IDs {
			for _, worn := range h.Outfit {
				if worn == id {
					count++
					break
				}
			}
		}
		return count
	}
	return 0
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
	return logBag(h, "换上 "+o.Name+" · 战力 "+itoa(PowerOf(h))), nil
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
	return logBag(h, "卸下 "+o.Name+" · 战力 "+itoa(PowerOf(h))), nil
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
