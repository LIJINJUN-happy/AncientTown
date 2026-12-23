package game

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

// 对照 Client/inventory/wardrobe.js 的衣着定义：ID、部位、日常加成与获取途径。
// 战斗数值已移除，这里同时锁住衣橱不再出现攻防等字段或套装数值。
type wardrobeFixture struct {
	Slots   []string `json:"slots"`
	Initial []int    `json:"initial"`
	Outfits []Outfit `json:"outfits"`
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
	// 快速锁定：只剩三类日常加成；归雁礼服纯观赏，取消的夜行衣不再存在。
	if o, _ := OutfitByID(60005); o.Gather != 0 || o.Repair != 0 || o.Commission != 0 {
		t.Fatalf("60005 daily bonuses = %+v", o)
	}
	if o, _ := OutfitByID(60002); o.Gather != 1 {
		t.Fatalf("60002 stats = %+v", o)
	}
	if _, ok := OutfitByID(60007); ok {
		t.Fatal("60007 玄色夜行衣 belongs to cancelled combat content and must be removed")
	}
}
