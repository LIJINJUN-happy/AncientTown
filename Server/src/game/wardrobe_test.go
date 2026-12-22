package game

import (
	"encoding/json"
	"reflect"
	"strings"
	"testing"
)

func TestWardrobeDefaultsAndLegacyRestore(t *testing.T) {
	s := Start()
	if !reflect.DeepEqual(s.Hero.Closet, InitialOutfitIDs) {
		t.Fatalf("initial closet = %v", s.Hero.Closet)
	}
	if !reflect.DeepEqual(s.Hero.Outfit, FreshOutfit()) {
		t.Fatalf("initial outfit = %v", s.Hero.Outfit)
	}
	if len(Outfits) != 13 || len(OutfitSlots) != 3 {
		t.Fatalf("wardrobe catalog: outfits=%d slots=%d", len(Outfits), len(OutfitSlots))
	}

	// 旧档完全没有衣橱字段：补上初始三件。
	legacy := s.Clone()
	data, _ := json.Marshal(legacy)
	var m map[string]json.RawMessage
	_ = json.Unmarshal(data, &m)
	var hero map[string]json.RawMessage
	_ = json.Unmarshal(m["hero"], &hero)
	delete(hero, "closet")
	delete(hero, "outfit")
	m["hero"], _ = json.Marshal(hero)
	data, _ = json.Marshal(m)
	fixed, err := DecodeSave(data)
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(fixed.Hero.Closet, InitialOutfitIDs) || !reflect.DeepEqual(fixed.Hero.Outfit, FreshOutfit()) {
		t.Fatalf("legacy wardrobe restore wrong: closet=%v outfit=%v", fixed.Hero.Closet, fixed.Hero.Outfit)
	}

	// 未知 ID、重复 ID、错部位与未解锁衣着都要清理。
	bad := s.Clone()
	bad.Hero.Closet = append(bad.Hero.Closet, 60002, 99999, 60002, 60011)
	bad.Hero.Outfit = map[string]int{"robe": 60011, "head": 99999, "feet": 60023, "unknown": 60013}
	data, _ = json.Marshal(bad)
	fixed, _ = DecodeSave(data)
	if !reflect.DeepEqual(fixed.Hero.Closet, []int{60001, 60011, 60021, 60002}) {
		t.Fatalf("cleaned closet = %v", fixed.Hero.Closet)
	}
	if !reflect.DeepEqual(fixed.Hero.Outfit, map[string]int{"robe": 0, "head": 0, "feet": 0}) {
		t.Fatalf("cleaned outfit = %v", fixed.Hero.Outfit)
	}

	// 显式的空穿戴表保留为空，而不是重置为初始三件。
	empty := s.Clone()
	empty.Hero.Outfit = map[string]int{}
	data, _ = json.Marshal(empty)
	fixed, _ = DecodeSave(data)
	if !reflect.DeepEqual(fixed.Hero.Outfit, map[string]int{"robe": 0, "head": 0, "feet": 0}) {
		t.Fatalf("empty outfit = %v", fixed.Hero.Outfit)
	}

	// 已完成第一章的旧档自动得到云溪管事袍。
	done := s.Clone()
	done.Hero.Quest = "end"
	data, _ = json.Marshal(done)
	fixed, _ = DecodeSave(data)
	if !containsInt(fixed.Hero.Closet, 60006) {
		t.Fatalf("finished save should unlock 60006: %v", fixed.Hero.Closet)
	}
}

func TestWardrobeEquipStatsAndSets(t *testing.T) {
	s := Start()
	p := &s.Hero
	// 初始：青布衫 + 素布头巾 + 布鞋 -> 8/4/110/6，战力 197。
	if got := CombatStatsFor(p); got != (OutfitStats{Attack: 8, Defense: 4, HP: 110, Agility: 6}) {
		t.Fatalf("initial combat = %+v", got)
	}
	if got := PowerOf(p); got != 197 {
		t.Fatalf("initial power = %d", got)
	}
	if _, err := EquipOutfit(p, 60002); err == nil || err.Error() != "尚未获得这件衣着" {
		t.Fatalf("equip unowned err = %v", err)
	}

	UnlockOutfit(p, 60002)
	if msg, err := EquipOutfit(p, 60002); err != nil || !strings.HasPrefix(msg, "换上 绣梅春衫 · 战力 ") {
		t.Fatalf("equip 60002: msg=%q err=%v", msg, err)
	}
	if _, err := EquipOutfit(p, 60002); err == nil || err.Error() != "已经穿着这件衣着" {
		t.Fatalf("repeat equip err = %v", err)
	}
	if got := OutfitStatsFor(p).Gather; got != 1 {
		t.Fatalf("spring robe gather = %d", got)
	}

	for _, id := range []int{60005, 60013, 60023} {
		UnlockOutfit(p, id)
	}
	for _, id := range []int{60005, 60013} {
		if msg, err := EquipOutfit(p, id); err != nil {
			t.Fatalf("equip %d: %q %v", id, msg, err)
		}
	}
	if got := SetCount(p, "归雁"); got != 2 {
		t.Fatalf("set count = %d want 2", got)
	}
	if got := CombatStatsFor(p); got != (OutfitStats{Attack: 20, Defense: 11, HP: 140, Agility: 6}) {
		t.Fatalf("2-piece shadowless set = %+v", got)
	}
	if msg, err := EquipOutfit(p, 60023); err != nil {
		t.Fatalf("equip 60023: %q %v", msg, err)
	}
	if got := SetCount(p, "归雁"); got != 3 {
		t.Fatalf("set count = %d want 3", got)
	}
	if got := CombatStatsFor(p); got != (OutfitStats{Attack: 20, Defense: 13, HP: 160, Agility: 7}) {
		t.Fatalf("full set = %+v", got)
	}
	if got := PowerOf(p); got != 419 {
		t.Fatalf("full set power = %d want 419", got)
	}
	if msg, err := UnequipOutfit(p, "feet"); err != nil || !strings.HasPrefix(msg, "卸下 踏云战靴 · 战力 ") {
		t.Fatalf("unequip: %q %v", msg, err)
	}
	if _, err := UnequipOutfit(p, "feet"); err == nil || err.Error() != "这个部位没有穿衣着" {
		t.Fatalf("second unequip err = %v", err)
	}
	if _, err := EquipOutfit(p, 99999); err == nil || err.Error() != "没有这件衣着" {
		t.Fatalf("bad equip err = %v", err)
	}
}

func TestWardrobeBuyCraftAndBonuses(t *testing.T) {
	s := Start()
	p := &s.Hero
	parityAt(&s, "general")
	if _, err := BuyOutfit(&s, 60002); err == nil || err.Error() != "请先到锦绣坊" {
		t.Fatalf("buy away from shop err = %v", err)
	}
	parityAt(&s, "silkShop")
	p.Coins = 1000
	msg, err := BuyOutfit(&s, 60002)
	if err != nil || msg != "锦绣坊 · 购入绣梅春衫 · 私钱 -180 文" || p.Coins != 820 {
		t.Fatalf("buy spring robe: %q %v coins=%d", msg, err, p.Coins)
	}
	if !containsInt(p.Closet, 60002) {
		t.Fatal("bought outfit missing from closet")
	}
	if _, err := BuyOutfit(&s, 60002); err == nil || err.Error() != "已经拥有这件衣着" {
		t.Fatalf("duplicate buy err = %v", err)
	}
	if _, err := BuyOutfit(&s, 60007); err == nil || err.Error() != "这件衣着不出售" {
		t.Fatalf("later outfit buy err = %v", err)
	}
	if _, err := CraftOutfit(&s, 60003); err == nil || err.Error() != "材料不足：丝绸" {
		t.Fatalf("craft without silk err = %v", err)
	}
	Grant(p, "测试", []Drop{{30011, 1}}, 0, 0)
	msg, err = CraftOutfit(&s, 60003)
	if err != nil || msg != "制成衣着「工匠围裳」 · 私钱 -80 文" || p.Coins != 740 {
		t.Fatalf("craft apron: %q %v coins=%d", msg, err, p.Coins)
	}
	if p.Bag.Goods[30001] != 1 || p.Bag.Goods[30011] != 0 || !containsInt(p.Closet, 60003) {
		t.Fatalf("apron crafting resources wrong: goods=%v closet=%v", p.Bag.Goods, p.Closet)
	}

	parityAt(&s, "smith")
	if _, err := CraftOutfit(&s, 60004); err == nil || err.Error() != "材料不足：竹材" {
		t.Fatalf("craft without bamboo err = %v", err)
	}
	Grant(p, "测试", []Drop{{30002, 4}, {30003, 2}}, 0, 0)
	msg, err = CraftOutfit(&s, 60004)
	if err != nil || msg != "制成衣着「藤甲猎装」 · 私钱 -120 文" || p.Coins != 620 {
		t.Fatalf("craft rattan armor: %q %v coins=%d", msg, err, p.Coins)
	}
	if p.Bag.Goods[30002] != 0 || p.Bag.Goods[30003] != 0 {
		t.Fatalf("armor crafting left materials: %v", p.Bag.Goods)
	}

	parityAt(&s, "silkShop")
	p.Coins = 10
	if _, err := BuyOutfit(&s, 60013); err == nil || err.Error() != "私钱不足" {
		t.Fatalf("poor buy err = %v", err)
	}
	if containsInt(p.Closet, 60013) {
		t.Fatal("failed buy added outfit")
	}

	// 日常加成：采集 +1。
	UnlockOutfit(p, 60002)
	p.Outfit["robe"] = 60002
	wantYield := []Drop{{30003, 4}, {30004, 1}}
	if got := YieldAt(p, "mine"); !reflect.DeepEqual(got, wantYield) {
		t.Fatalf("yield with spring robe = %v", got)
	}
	parityAt(&s, "mine")
	msg, err = s.Gather("mine")
	if err != nil || !strings.Contains(msg, "铁矿石 ×4") || p.Bag.Goods[30003] != 4 || p.Bag.Goods[30004] != 1 {
		t.Fatalf("gather with bonus: %q %v goods=%v", msg, err, p.Bag.Goods)
	}
	if _, err := s.Gather("mine"); err == nil || err.Error() != "今天已采过，明日再来" {
		t.Fatalf("second gather err = %v", err)
	}

	// 工匠围裳：修缮 50→47，威望 35 后 45→42。
	UnlockOutfit(p, 60003)
	p.Outfit["robe"] = 60003
	if got := Cost(&s, 0); got.Cash != 47 || got.Wood != 16 {
		t.Fatalf("repair discount cost = %+v", got)
	}
	p.Fame = 35
	if got := Cost(&s, 0); got.Cash != 42 {
		t.Fatalf("fame 35 combined cost = %+v", got)
	}

	// 云溪管事袍：完成委托多 2 文私钱。
	UnlockOutfit(p, 60006)
	p.Outfit["robe"] = 60006
	p.Coins = 24
	Grant(p, "测试", []Drop{{30001, 20}}, 0, 0)
	if _, err := s.Act("accept", 0); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Act("deliver", 2); err != nil {
		t.Fatal(err)
	}
	if p.Coins != 34 {
		t.Fatalf("commission bonus coins = %d want 34", p.Coins)
	}
	if last := p.Bag.Ledger[len(p.Bag.Ledger)-1]; !strings.Contains(last, "私钱 +10 文") {
		t.Fatalf("commission ledger = %q", last)
	}
}

func TestWardrobeRoundTripPreservesOutfit(t *testing.T) {
	s := Start()
	p := &s.Hero
	UnlockOutfit(p, 60002)
	UnlockOutfit(p, 60013)
	for _, id := range []int{60002, 60013} {
		if msg, err := EquipOutfit(p, id); err != nil {
			t.Fatalf("equip %d: %q %v", id, msg, err)
		}
	}
	out := roundTrip(t, &s)
	if !reflect.DeepEqual(out.Hero.Closet, s.Hero.Closet) || !reflect.DeepEqual(out.Hero.Outfit, s.Hero.Outfit) {
		t.Fatalf("roundtrip lost wardrobe: %v / %v", out.Hero.Closet, out.Hero.Outfit)
	}
	if PowerOf(&out.Hero) != PowerOf(p) {
		t.Fatal("power changed after roundtrip")
	}
}
