package game

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

// 本测试用 Node 侧客户端规则生成的黄金存档（test/game/parity_client.mjs →
// testdata/client_parity.json）逐字段对照 Go 规则域，确认两边数值与文案一致。
// 重新生成：在 Server 目录执行 node test/game/parity_client.mjs 。

type parityCheck struct {
	Rank      string          `json:"rank"`
	Inventory []string        `json:"inventory"`
	Slots     int             `json:"slots"`
	Room20001 *int            `json:"room_20001"`
	Income    IncomeResult    `json:"income"`
	Cap       int             `json:"cap"`
	Power     int             `json:"power"`
	Combat    combatCheck     `json:"combat"`
	Cost      Bill            `json:"cost"`
	Solved    map[string]bool `json:"solved"`
}

type combatCheck struct {
	Attack  int `json:"attack"`
	Defense int `json:"defense"`
	HP      int `json:"hp"`
	Agility int `json:"agility"`
}

type parityFixture struct {
	Scenarios map[string]json.RawMessage `json:"scenarios"`
	Checks    map[string]parityCheck     `json:"checks"`
}

func parityAt(s *State, key string) {
	pl, ok := Places[key]
	if !ok {
		panic("unknown parity place: " + key)
	}
	s.Hero.X, s.Hero.Z = pl.X, pl.Z
}

func paritySettled(s *State) *State {
	data, err := json.Marshal(s)
	if err != nil {
		panic(err)
	}
	out, err := DecodeSave(data)
	if err != nil {
		panic(err)
	}
	return &out
}

func parityCanal() []int {
	tiles := append([]int(nil), Canals...)
	for _, label := range []int{4, 1, 1, 2, 8, 9, 9, 6} {
		tiles[label-1] = Rotate(tiles[label-1])
	}
	return tiles
}

func parityPlayStory(t *testing.T, route string) *State {
	t.Helper()
	s := Start()
	goStep := func(key string, answer []int, choice string) {
		parityAt(&s, key)
		msg, err := s.Complete(key, answer, choice)
		if err != nil || msg == "" {
			t.Fatalf("complete %s (%s): %v %q", key, route, err, msg)
		}
		s = *paritySettled(&s)
	}
	answers := map[string][]int{"join": {1, 2, 0}, "herb": {2, 1}, "rubbing": {2, 3, 0, 1}, "canal": parityCanal()}
	goStep("lu", nil, "")
	goStep("gu", nil, "")
	goStep("oak", nil, "")
	goStep("beam", nil, "")
	goStep("pine", nil, "")
	goStep("bridge", answers["join"], "")
	goStep("shen", nil, "")
	goStep("sluice", answers["canal"], "")
	goStep("tang", nil, "")
	goStep("garden", answers["herb"], "")
	goStep("tang", nil, "")
	goStep("su", nil, "")
	goStep("stone", answers["rubbing"], "")
	goStep("su", nil, "")
	goStep("du", nil, route)
	order := "grain"
	if route == "trade" {
		order = "pot"
	}
	goStep(order, nil, "")
	goStep("stall", nil, "")
	goStep("lu", nil, "")
	goStep("home", nil, "")
	goStep("lights", nil, "")

	parityAt(&s, "stall")
	if _, err := s.Eat(); err != nil {
		t.Fatal(err)
	}
	parityAt(&s, "mine")
	if _, err := s.UseItem(20001); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Gather("mine"); err != nil {
		t.Fatal(err)
	}
	parityAt(&s, "general")
	if _, err := s.Hero.Trade("general", "buy", 20001, 2); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Hero.Trade("general", "sell", 30003, 1); err != nil {
		t.Fatal(err)
	}
	for _, id := range []string{"page1", "page2", "page3"} {
		parityAt(&s, id)
		if _, err := s.ReadNote(id); err != nil {
			t.Fatal(err)
		}
	}
	s.Advance(24)
	parityAt(&s, "stall")
	if _, err := s.Eat(); err != nil {
		t.Fatal(err)
	}
	return paritySettled(&s)
}

func parityBagOverflow(t *testing.T) *State {
	t.Helper()
	s := Start()
	p := &s.Hero
	b := &p.Bag
	b.Goods = map[int]int{20001: 98, 30001: 999, 50002: 38}
	b.Unread = []int{}
	Grant(p, "测试", []Drop{{20001, 4}, {30001, 1}}, 0, 0)
	parityAt(&s, "general")
	_, _ = p.Trade("general", "buy", 20001, 1)
	_, _ = p.Trade("general", "sell", 50002, 1)
	_, _ = p.Claim()
	_, _ = p.Trade("general", "sell", 50002, 1)
	_, _ = p.Claim()
	_, _ = p.Trade("general", "sell", 50002, 10)
	Grant(p, "测试", []Drop{{50006, 7}}, 0, 0)
	for i := 0; i < 7; i++ {
		_, _ = s.UseItem(50006)
	}
	return paritySettled(&s)
}

func parityGather(t *testing.T) *State {
	t.Helper()
	s := Start()
	p := &s.Hero
	parityAt(&s, "mine")
	Grant(p, "测试", []Drop{{50003, 1}, {50005, 1}}, 0, 0)
	_, _ = s.UseItem(20001)
	_, _ = s.Gather("mine")
	_, _ = s.Gather("mine")
	_, _ = s.UseItem(30003)
	s.Advance(24)
	_, _ = s.Gather("mine")
	for _, key := range sourceOrder {
		parityAt(&s, key)
		_, _ = s.Gather(key)
	}
	return paritySettled(&s)
}

func parityExchange(t *testing.T) *State {
	t.Helper()
	s := Start()
	p := &s.Hero
	p.Coins = 2003
	p.Bag.Merit = 5
	parityAt(&s, "bank")
	_, _ = p.Exchange(0, 2)
	_, _ = p.Exchange(1, 1)
	_, _ = p.Exchange(2, 1)
	_, _ = p.Exchange(2, 1)
	_, _ = p.Exchange(3, 1)
	_, _ = p.Exchange(4, 1)
	_, _ = p.Exchange(5, 1)
	return paritySettled(&s)
}

func parityTown(t *testing.T) *State {
	t.Helper()
	s := Start()
	_, _ = s.Act("accept", 0)
	_, _ = s.Act("deliver", 2)
	for _, id := range []int{9, 6, 10, 7, 11, 12} {
		_, _ = s.Act("work", id)
	}
	_, _ = s.Act("work", 8)
	_, _ = s.Act("build", 0)
	_, _ = s.Act("build", 1)
	s.Advance(24 * 7)
	_, _ = s.Act("accept", 0)
	_, _ = s.Act("deliver", 2)
	_, _ = s.Act("feast", 0)
	_, _ = s.Act("sell", 0)
	_, _ = s.Act("buy", 0)
	return paritySettled(&s)
}

// parityWardrobe 逐项复现 parity_client.mjs 的 wardrobe 场景：
// 买衣、换装、采集加成、裁衣、打造战甲、归雁三件套与卸下/重穿。
func parityWardrobe(t *testing.T) *State {
	t.Helper()
	s := Start()
	p := &s.Hero
	p.Coins = 3000
	must := func(msg string, err error) string {
		t.Helper()
		if err != nil {
			t.Fatalf("wardrobe step %s: %v", msg, err)
		}
		return msg
	}
	parityAt(&s, "silkShop")
	must(BuyOutfit(&s, 60002))
	must(EquipOutfit(p, 60002))
	must(BuyOutfit(&s, 60012))
	must(EquipOutfit(p, 60012))
	parityAt(&s, "mine")
	if _, err := s.Gather("mine"); err != nil {
		t.Fatalf("gather with spring robe: %v", err)
	}
	parityAt(&s, "silkShop")
	if _, err := p.Trade("silkShop", "buy", 30011, 2); err != nil {
		t.Fatalf("buy silk: %v", err)
	}
	must(CraftOutfit(&s, 60003))
	must(EquipOutfit(p, 60003))
	parityAt(&s, "smith")
	if _, err := p.Trade("smith", "buy", 30002, 4); err != nil {
		t.Fatalf("buy bamboo: %v", err)
	}
	if _, err := p.Trade("smith", "buy", 30003, 8); err != nil {
		t.Fatalf("buy iron: %v", err)
	}
	if _, err := p.Trade("smith", "buy", 30004, 2); err != nil {
		t.Fatalf("buy copper: %v", err)
	}
	must(BuyOutfit(&s, 60022))
	must(EquipOutfit(p, 60022))
	must(BuyOutfit(&s, 60023))
	must(CraftOutfit(&s, 60004))
	must(EquipOutfit(p, 60004))
	must(CraftOutfit(&s, 60005))
	must(EquipOutfit(p, 60005))
	parityAt(&s, "silkShop")
	must(BuyOutfit(&s, 60013))
	must(EquipOutfit(p, 60013))
	must(UnequipOutfit(p, "feet"))
	must(EquipOutfit(p, 60023))
	return paritySettled(&s)
}

// normalizeClientJSON 把客户端存档与 Go 存档的已知表示差异拉齐：
// 客户端 route 初值是 null，Go 用空串表示。
func normalizeClientJSON(t *testing.T, raw []byte) any {
	t.Helper()
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var v any
	if err := dec.Decode(&v); err != nil {
		t.Fatalf("decode fixture: %v", err)
	}
	if m, ok := v.(map[string]any); ok {
		if hero, ok := m["hero"].(map[string]any); ok {
			if hero["route"] == nil {
				hero["route"] = ""
			}
		}
	}
	return v
}

func decodeUseNumber(t *testing.T, raw []byte) any {
	t.Helper()
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var v any
	if err := dec.Decode(&v); err != nil {
		t.Fatalf("decode go json: %v", err)
	}
	return v
}

func TestGoldenParityWithClient(t *testing.T) {
	path := filepath.Join("testdata", "client_parity.json")
	data, err := os.ReadFile(path)
	if err != nil {
		t.Skipf("parity fixture not available: %v", err)
	}
	var fx parityFixture
	if err := json.Unmarshal(data, &fx); err != nil {
		t.Fatalf("fixture: %v", err)
	}
	cases := map[string]func(*testing.T) *State{
		"story_kitchen": func(t *testing.T) *State { return parityPlayStory(t, "kitchen") },
		"story_trade":   func(t *testing.T) *State { return parityPlayStory(t, "trade") },
		"bag_overflow":  parityBagOverflow,
		"gather":        parityGather,
		"exchange":      parityExchange,
		"town":          parityTown,
		"wardrobe":      parityWardrobe,
	}
	for name, produce := range cases {
		t.Run(name, func(t *testing.T) {
			rawJS, ok := fx.Scenarios[name]
			if !ok {
				t.Fatalf("scenario %s missing in fixture", name)
			}
			st := produce(t)
			rawGo, err := json.Marshal(st)
			if err != nil {
				t.Fatal(err)
			}
			got := decodeUseNumber(t, rawGo)
			want := normalizeClientJSON(t, rawJS)
			if !reflect.DeepEqual(got, want) {
				// 给出第一处差异，便于定位。
				gm, wm := got.(map[string]any), want.(map[string]any)
				for k := range wm {
					if !reflect.DeepEqual(gm[k], wm[k]) {
						gb, _ := json.Marshal(gm[k])
						wb, _ := json.Marshal(wm[k])
						t.Fatalf("scenario %s differs at %q\n got %s\nwant %s", name, k, gb, wb)
					}
				}
				t.Fatalf("scenario %s differs", name)
			}
			check, ok := fx.Checks[name]
			if !ok {
				t.Fatalf("checks %s missing", name)
			}
			if gotRank := Rank(&st.Hero); gotRank != check.Rank {
				t.Fatalf("rank=%q want %q", gotRank, check.Rank)
			}
			inv := st.Inventory()
			names := make([]string, len(inv))
			for i, e := range inv {
				names[i] = e.Name
			}
			if !reflect.DeepEqual(names, check.Inventory) {
				t.Fatalf("inventory=%v want %v", names, check.Inventory)
			}
			if got := st.Hero.Bag.Slots(); got != check.Slots {
				t.Fatalf("slots=%d want %d", got, check.Slots)
			}
			if check.Room20001 != nil {
				if got := st.Hero.Bag.Room(20001); got != *check.Room20001 {
					t.Fatalf("room(20001)=%d want %d", got, *check.Room20001)
				}
			}
			if got := Income(st); got != check.Income {
				t.Fatalf("income=%+v want %+v", got, check.Income)
			}
			if got := Cap(st); got != check.Cap {
				t.Fatalf("cap=%d want %d", got, check.Cap)
			}
			if got := PowerOf(&st.Hero); got != check.Power {
				t.Fatalf("power=%d want %d", got, check.Power)
			}
			if got := CombatStatsFor(&st.Hero); got.Attack != check.Combat.Attack ||
				got.Defense != check.Combat.Defense || got.HP != check.Combat.HP ||
				got.Agility != check.Combat.Agility {
				t.Fatalf("combat=%+v want %+v", got, check.Combat)
			}
			if got := Cost(st, 0); got != check.Cost {
				t.Fatalf("cost=%+v want %+v", got, check.Cost)
			}
			solved := map[string]bool{
				"join":          Solved("join", []int{1, 2, 0}),
				"herb":          Solved("herb", []int{2, 1}),
				"rubbing":       Solved("rubbing", []int{2, 3, 0, 1}),
				"canal":         Solved("canal", parityCanal()),
				"initial_canal": Solved("canal", Canals),
			}
			if !reflect.DeepEqual(solved, check.Solved) {
				t.Fatalf("solved=%v want %v", solved, check.Solved)
			}
		})
	}
}
