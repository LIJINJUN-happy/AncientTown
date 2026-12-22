package game

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

// 对照 Client/inventory/wardrobe.js 的衣着定义：ID、部位、数值、获取途径与套装。
// 场景测试之外的这件测试保证未在当前流程中用到的衣着（如玄色夜行衣）也没有文案/数值漂移。
type wardrobeFixture struct {
	Slots   []string       `json:"slots"`
	Initial []int          `json:"initial"`
	Base    OutfitStats    `json:"base"`
	Outfits []Outfit       `json:"outfits"`
	Sets    []OutfitSetDef `json:"sets"`
}

func TestWardrobeDefinitionsParityWithClient(t *testing.T) {
	data, err := os.ReadFile(filepath.Join("testdata", "client_parity.json"))
	if err != nil {
		t.Fatalf("read parity fixture: %v", err)
	}
	var envelope struct {
		Wardrobe wardrobeFixture `json:"wardrobe"`
	}
	if err := json.Unmarshal(data, &envelope); err != nil {
		t.Fatalf("decode wardrobe fixture: %v", err)
	}
	fx := envelope.Wardrobe
	if !reflect.DeepEqual(fx.Slots, OutfitSlots) {
		t.Fatalf("wardrobe slots differ: %v vs %v", fx.Slots, OutfitSlots)
	}
	if !reflect.DeepEqual(fx.Initial, InitialOutfitIDs) {
		t.Fatalf("initial closet differs: %v vs %v", fx.Initial, InitialOutfitIDs)
	}
	if fx.Base != BaseCombat {
		t.Fatalf("base combat differs: %+v vs %+v", fx.Base, BaseCombat)
	}
	if len(fx.Outfits) != len(Outfits) {
		t.Fatalf("outfit count differs: %d vs %d", len(fx.Outfits), len(Outfits))
	}
	for i := range Outfits {
		got, want := fx.Outfits[i], Outfits[i]
		if len(got.CraftItems) != len(want.CraftItems) ||
			(len(got.CraftItems) > 0 && !reflect.DeepEqual(got.CraftItems, want.CraftItems)) {
			t.Fatalf("outfit %d craft items differ: %v vs %v", want.ID, got.CraftItems, want.CraftItems)
		}
		got.CraftItems, want.CraftItems = nil, nil
		if !reflect.DeepEqual(got, want) {
			t.Fatalf("outfit %d (%s) differs:\nclient=%+v\nserver=%+v", want.ID, want.Name, got, want)
		}
	}
	if !reflect.DeepEqual(fx.Sets, OutfitSets) {
		t.Fatalf("outfit sets differ:\nclient=%+v\nserver=%+v", fx.Sets, OutfitSets)
	}
	// 快速锁定关键设计：战甲有攻击、日常有采集/修缮/委托、三件套合计 2/3 件生效。
	if o, _ := OutfitByID(60005); o.Attack != 8 || o.Defense != 8 {
		t.Fatalf("60005 stats = %+v", o)
	}
	if o, _ := OutfitByID(60002); o.Gather != 1 || o.Attack != 0 {
		t.Fatalf("60002 stats = %+v", o)
	}
	if got := PowerOf(&Hero{Outfit: map[string]int{"robe": 60005, "head": 60013, "feet": 60023}}); got != 419 {
		// Hero 只给衣橱字段也能算：基础四维 + 归雁套。
		t.Fatalf("归雁全套战力=%d want 419", got)
	}
}
