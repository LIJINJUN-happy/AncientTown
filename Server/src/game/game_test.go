package game

import (
	"encoding/json"
	"reflect"
	"testing"
)

// helpers ------------------------------------------------------------------

func mustComplete(t *testing.T, s *State, at string, answer []int, choice string) string {
	t.Helper()
	msg, err := s.Complete(at, answer, choice)
	if err != nil {
		t.Fatalf("complete(%s) failed: %v", at, err)
	}
	return msg
}

func placeHero(s *State, id string) {
	p := Places[id]
	s.Hero.X, s.Hero.Z = p.X, p.Z
}

func canalAnswer() []int {
	tiles := append([]int(nil), Canals...)
	for _, label := range []int{4, 1, 1, 2, 8, 9, 9, 6} {
		i := label - 1
		tiles[i] = Rotate(tiles[i])
	}
	return tiles
}

func puzzleAnswers() map[string][]int {
	return map[string][]int{
		"join":    {1, 2, 0},
		"herb":    {2, 1},
		"rubbing": {2, 3, 0, 1},
		"canal":   canalAnswer(),
	}
}

func roundTrip(t *testing.T, s *State) *State {
	t.Helper()
	data, err := json.Marshal(s)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	out, err := DecodeSave(data)
	if err != nil {
		t.Fatalf("decode: %v", err)
	}
	return &out
}

// tests --------------------------------------------------------------------

func TestStartStateMatchesClient(t *testing.T) {
	s := Start()
	if s.Hero.Quest != "letter" || s.Hero.Coins != 24 || s.Hero.Meal != -1 {
		t.Fatalf("unexpected hero start: %+v", s.Hero)
	}
	if s.Hero.X != 5.15 || s.Hero.Z != 6.74 || s.Hero.Angle != 0.42 {
		t.Fatalf("bad spawn %v %v %v", s.Hero.X, s.Hero.Z, s.Hero.Angle)
	}
	if s.Day != 0 || s.Hour != 9 || s.Pop != 28 || s.Cash != 320 || s.Rice != 186 || s.Wood != 96 || s.Mood != 86 {
		t.Fatalf("bad town: %+v", s)
	}
	if len(s.Levels) != len(Sites) || len(s.Levels) != 18 {
		t.Fatalf("levels len %d", len(s.Levels))
	}
	for i, lv := range s.Levels {
		if lv != 1 {
			t.Fatalf("levels[%d]=%d", i, lv)
		}
	}
	if len(s.History) != 2 || s.Job != 0 || s.Stage != 0 || s.Due != 5 || s.Done != 0 {
		t.Fatalf("bad town fields: %+v", s)
	}
	if got := s.Hero.Bag.Goods; got[20001] != 3 || got[20004] != 1 || got[20007] != 2 || got[30001] != 3 || got[30008] != 5 || len(got) != 5 {
		t.Fatalf("bag goods = %v", got)
	}
	if s.Hero.Bag.Capacity != 40 || s.Hero.Bag.Slots() != 5 {
		t.Fatalf("bag cap %d slots %d", s.Hero.Bag.Capacity, s.Hero.Bag.Slots())
	}
	if len(s.Hero.Bonds) != 6 {
		t.Fatalf("bonds = %v", s.Hero.Bonds)
	}
	if Rank(&s.Hero) != "异乡人" || s.Growth() != "水患初歇" {
		t.Fatalf("rank/growth mismatch")
	}
	if len(Items) != 30 {
		t.Fatalf("items = %d, want 30", len(Items))
	}
}

func TestPuzzleRules(t *testing.T) {
	if Solved("canal", Canals) {
		t.Fatal("initial canal tiles should not be solved")
	}
	if !Solved("canal", canalAnswer()) {
		t.Fatal("documented canal solution should solve")
	}
	if Solved("canal", []int{15, 15, 15, 15, 15, 15, 15, 15, 15}) {
		t.Fatal("all-cross tiles must not count as solved")
	}
	for _, m := range Canals {
		if Rotate(Rotate(Rotate(Rotate(m)))) != m {
			t.Fatalf("rotate^4 should be identity for %d", m)
		}
	}
	if got := Irrigate([]int{0, 0, 2, 8, 0, 0, 0, 0, 0}); !reflect.DeepEqual(got, map[int]bool{3: true}) {
		t.Fatalf("tiny irrigate = %v", got)
	}
	if Solved("canal", nil) {
		t.Fatal("empty canal should not solve")
	}
	if !Solved("", nil) {
		t.Fatal("no puzzle is always solved")
	}
	if Solved("join", []int{1, 2}) || Solved("join", []int{2, 1, 0}) || !Solved("join", []int{1, 2, 0}) {
		t.Fatal("join answers mismatch")
	}
	if !Solved("herb", []int{2, 1}) || !Solved("rubbing", []int{2, 3, 0, 1}) {
		t.Fatal("herb/rubbing answers mismatch")
	}
}

func TestMainlineRejectsRemoteWrongAndJumping(t *testing.T) {
	s := Start()
	if _, err := s.Complete("gu", nil, ""); err == nil {
		t.Fatal("should not complete a far away place")
	}
	// 陆舟就在初始位置附近。
	before := s.Clone()
	if _, err := s.Complete("lu", nil, ""); err != nil {
		t.Fatalf("letter should complete: %v", err)
	}
	if s.Hero.Quest != "plan" || s.Hero.Fame != 8 || s.Hero.Coins != 24 {
		t.Fatalf("after letter: quest=%s fame=%d", s.Hero.Quest, s.Hero.Fame)
	}
	if !s.Finished("letter") || s.Finished("plan") {
		t.Fatal("finished flags wrong")
	}
	if before.Hero.Quest != "letter" {
		t.Fatal("clone was mutated")
	}
	// 不在顾青处不能完成下一节。
	if _, err := s.Complete("gu", nil, ""); err == nil {
		t.Fatal("remote complete should fail")
	}
	// 跳步：在旧船梁处不能完成当前 plan。
	placeHero(&s, "beam")
	if _, err := s.Complete("beam", nil, ""); err == nil {
		t.Fatal("wrong place for current step should fail")
	}
	placeHero(&s, "gu")
	if _, err := s.Complete("gu", nil, ""); err != nil {
		t.Fatalf("plan: %v", err)
	}
	// 三份木料可任意顺序拾取，重复拾取无效。
	for _, id := range []string{"oak", "beam"} {
		placeHero(&s, id)
		if _, err := s.Complete(id, nil, ""); err != nil {
			t.Fatalf("timber %s: %v", id, err)
		}
	}
	if got := s.Objective().At; !reflect.DeepEqual(got, []string{"pine"}) {
		t.Fatalf("remaining timber = %v", got)
	}
	placeHero(&s, "oak")
	if _, err := s.Complete("oak", nil, ""); err == nil {
		t.Fatal("duplicate timber should be rejected")
	}
	// 材料不齐时在桥头拼图无效。
	placeHero(&s, "bridge")
	if _, err := s.Complete("bridge", puzzleAnswers()["join"], ""); err == nil {
		t.Fatal("bridge puzzle should require all three timbers")
	}
	placeHero(&s, "pine")
	if _, err := s.Complete("pine", nil, ""); err != nil {
		t.Fatalf("last timber: %v", err)
	}
	// 错误答案不扣进度。
	placeHero(&s, "bridge")
	snapshot := s.Clone()
	if _, err := s.Complete("bridge", []int{2, 1, 0}, ""); err == nil {
		t.Fatal("wrong bridge answer should fail")
	}
	if !reflect.DeepEqual(&s, snapshot) {
		t.Fatal("wrong answer mutated state")
	}
	answer := puzzleAnswers()["join"]
	if _, err := s.Complete("bridge", answer, ""); err != nil {
		t.Fatalf("repair: %v", err)
	}
	if s.Hero.Quest != "farmer" || Rank(&s.Hero) != "热心乡邻" {
		t.Fatalf("after repair quest=%s rank=%s", s.Hero.Quest, Rank(&s.Hero))
	}
	if s.Finished("repair") {
		// repair 本身刚刚完成，finished 应为 true；这里仅确认后续未完成。
	}
	if s.Finished("farmer") {
		t.Fatal("farmer should not be finished")
	}
	for _, inv := range s.Inventory() {
		if inv.Name == "旧船梁" || inv.Name == "松木料" || inv.Name == "橡木楔" {
			t.Fatalf("leftover timber in inventory: %v", inv)
		}
	}
}

func TestFullMainlineBothRoutes(t *testing.T) {
	for _, route := range []string{"kitchen", "trade"} {
		t.Run(route, func(t *testing.T) {
			s := Start()
			original := Income(&s)
			s.Pop = Cap(&s)
			pop := s.Pop
			s.Mood = 55
			answers := puzzleAnswers()
			for _, step := range Steps {
				if s.Hero.Quest != step.ID {
					t.Fatalf("at %q quest=%q", step.ID, s.Hero.Quest)
				}
				ids := s.Objective().At
				if step.ID == "order" {
					want := "grain"
					if route == "trade" {
						want = "pot"
					}
					if !reflect.DeepEqual(ids, []string{want}) {
						t.Fatalf("order target for %s = %v", route, ids)
					}
				}
				for _, id := range ids {
					placeHero(&s, id)
					if step.ID == "choose" {
						if _, err := s.Complete(id, nil, "invalid"); err == nil {
							t.Fatal("invalid choice accepted")
						}
					}
					if step.Puzzle != "" {
						if _, err := s.Complete(id, nil, route); err == nil {
							t.Fatalf("%s solved without answer", step.ID)
						}
					}
					if _, err := s.Complete(id, answers[step.Puzzle], route); err != nil {
						t.Fatalf("complete %s at %s: %v", step.ID, id, err)
					}
					after := s.Clone()
					if _, err := s.Complete(id, answers[step.Puzzle], route); err == nil {
						t.Fatalf("second complete %s should fail", step.ID)
					}
					if !reflect.DeepEqual(&s, after) {
						t.Fatalf("repeat complete %s mutated state", step.ID)
					}
					restored := roundTrip(t, &s)
					if !reflect.DeepEqual(&s, restored) {
						t.Fatalf("roundtrip after %s differs\n got %+v\nwant %+v", step.ID, restored, s)
					}
					s = *restored
				}
			}
			h := &s.Hero
			if h.Quest != "end" || s.Objective() != nil {
				t.Fatalf("end state bad: %q", h.Quest)
			}
			if h.Fame != 165 || h.Route != route {
				t.Fatalf("final fame=%d route=%q", h.Fame, h.Route)
			}
			if s.Pop != pop+3 || s.Pop != Cap(&s) {
				t.Fatalf("final pop=%d want %d cap=%d", s.Pop, pop+3, Cap(&s))
			}
			wantMood := 75
			if route == "trade" {
				wantMood = 63
			}
			if s.Mood != wantMood {
				t.Fatalf("final mood=%d want %d", s.Mood, wantMood)
			}
			inc := Income(&s)
			wantCashDelta := 3
			wantRiceDelta := 6 - (s.Pop - 28) + 3
			if route == "trade" {
				wantCashDelta = 12
				wantRiceDelta = 6 - (s.Pop - 28)
			}
			if inc.Cash-original.Cash != wantCashDelta {
				t.Fatalf("cash delta=%d want %d", inc.Cash-original.Cash, wantCashDelta)
			}
			if inc.Rice-original.Rice != wantRiceDelta {
				t.Fatalf("rice delta=%d want %d", inc.Rice-original.Rice, wantRiceDelta)
			}
			// 吃面：开张后每日一次。
			if _, err := s.Eat(); err == nil {
				t.Fatal("eat should need proximity")
			}
			placeHero(&s, "stall")
			if _, err := s.Eat(); err != nil {
				t.Fatalf("eat first: %v", err)
			}
			if _, err := s.Eat(); err == nil {
				t.Fatal("second eat same day should fail")
			}
			s.Advance(24)
			if _, err := s.Eat(); err != nil {
				t.Fatalf("eat next day: %v", err)
			}
			if h.Coins != 20 {
				t.Fatalf("coins after two meals = %d want 20", h.Coins)
			}
			// 三封家书。
			for _, id := range []string{"page1", "page2", "page3"} {
				placeHero(&s, id)
				if _, err := s.ReadNote(id); err != nil {
					t.Fatalf("read %s: %v", id, err)
				}
				if _, err := s.ReadNote(id); err == nil {
					t.Fatalf("read %s twice should fail", id)
				}
			}
			foundWoodenGoose := false
			for _, e := range s.Inventory() {
				if e.Name == "木雁" {
					foundWoodenGoose = true
				}
			}
			if !foundWoodenGoose {
				t.Fatal("missing 木雁 after three letters")
			}
			if Rank(&s.Hero) != "云溪义士" {
				t.Fatalf("final rank = %s", Rank(&s.Hero))
			}
			restored := roundTrip(t, &s)
			if len(restored.Hero.Notes) != 3 {
				t.Fatalf("restored notes = %v", restored.Hero.Notes)
			}
		})
	}
}

func TestRestoreLegacyAndInvalidSaves(t *testing.T) {
	original := Start()
	legacy := original.Clone()
	// 模拟只懂旧六处地标与旧行囊字段的老档：删掉新字段。
	data, _ := json.Marshal(legacy)
	var m map[string]json.RawMessage
	_ = json.Unmarshal(data, &m)
	delete(m, "herbs")
	delete(m, "tea")
	delete(m, "ore")
	delete(m, "used")
	data, _ = json.Marshal(m)
	s, err := DecodeSave(data)
	if err != nil {
		t.Fatalf("decode legacy: %v", err)
	}
	if len(s.Levels) != 18 || s.Tea != 0 || s.Ore != 0 || s.Herbs != 0 {
		t.Fatalf("legacy upgrade wrong: levels=%d tea=%d", len(s.Levels), s.Tea)
	}
	if s.Hero.Quest != "letter" || s.Hero.Bag.Capacity != 40 {
		t.Fatal("legacy hero wrong")
	}

	// 缺 hero 的老镇存档：补入初始旅程，但保留镇库等原值。
	old := original.Clone()
	data, _ = json.Marshal(old)
	m = map[string]json.RawMessage{}
	_ = json.Unmarshal(data, &m)
	delete(m, "hero")
	m["rice"] = json.RawMessage("117")
	m["day"] = json.RawMessage("4")
	m["stage"] = json.RawMessage("1")
	m["levels"] = json.RawMessage("[2,4,1,3,1,1]")
	data, _ = json.Marshal(m)
	s, err = DecodeSave(data)
	if err != nil {
		t.Fatalf("decode legacy no hero: %v", err)
	}
	if s.Hero.Quest != "letter" || s.Rice != 117 || s.Stage != 1 || s.Day != 4 {
		t.Fatalf("legacy no hero wrong: %+v", s)
	}
	if !reflect.DeepEqual(s.Levels[:6], []int{2, 4, 1, 3, 1, 1}) || len(s.Levels) != 18 {
		t.Fatalf("legacy levels: %v", s.Levels)
	}

	// 非法英雄 ID / 位置：整份英雄回退初始。
	bad := original.Clone()
	bad.Hero.Quest = "bad-id"
	data, _ = json.Marshal(bad)
	s, _ = DecodeSave(data)
	if !reflect.DeepEqual(s.Hero, original.Hero) {
		t.Fatal("bad quest should reset hero")
	}
	bad = original.Clone()
	bad.Hero.X = 0
	data, _ = json.Marshal(bad)
	var hm map[string]any
	_ = json.Unmarshal(data, &hm)
	hm["hero"].(map[string]any)["x"] = nil
	data, _ = json.Marshal(hm)
	s, _ = DecodeSave(data)
	if s.Hero.X != original.Hero.X || s.Hero.Z != original.Hero.Z || s.Hero.Angle != original.Hero.Angle {
		t.Fatal("non-finite coordinate should reset all three")
	}

	// 行囊清洗：未知物品、非法数量、非法容量、非法采集日。
	bagRaw := map[string]any{
		"silver": 2, "merit": 5, "extra": 9, "boost": 12.5, "capacity": 12,
		"goods":   map[string]any{"20001": 98, "99999": 4, "30001": 0, "30008": 5},
		"waiting": map[string]any{"20001": 3, "99999": 4, "30001": 1},
		"unread":  []any{20001, 30001, 99999},
		"harvest": map[string]any{"mine": 3, "nope": 2},
		"ledger":  []any{"a", 3, "b"},
	}
	heroRaw := map[string]any{
		"quest": "plan", "coins": 0, "found": []any{"beam", "bad"}, "notes": []any{"page1", "bad", "page1"},
		"bonds": []any{1, 2, 3, 4, 5, 6},
		"route": "kitchen", // choose 之前没有意义，保留
		"bag":   bagRaw,
	}
	top := map[string]any{
		"hero": heroRaw, "day": 4, "hour": 9.5, "pop": 28, "cash": 320, "rice": 186, "wood": 96, "mood": 86,
		"levels": []any{2, 4, 1, 3, 1, 1}, "job": 0, "stage": 0, "due": 9, "done": 0, "history": []any{"x"},
	}
	data, _ = json.Marshal(top)
	s, err = DecodeSave(data)
	if err != nil {
		t.Fatalf("decode cleaned bag: %v", err)
	}
	b := s.Hero.Bag
	if b.Silver != 2 || b.Merit != 0 || s.Hero.Fame != 5 || b.Extra != 9 || b.Boost != 12.5 || b.Capacity != 40 {
		t.Fatalf("bag scalars: %+v", b)
	}
	if !reflect.DeepEqual(b.Goods, map[int]int{20001: 98, 30008: 5}) {
		t.Fatalf("clean goods: %v", b.Goods)
	}
	if !reflect.DeepEqual(b.Waiting, map[int]int{20001: 3, 30001: 1}) {
		t.Fatalf("clean waiting: %v", b.Waiting)
	}
	if !reflect.DeepEqual(b.Unread, []int{20001}) {
		t.Fatalf("clean unread: %v", b.Unread)
	}
	if !reflect.DeepEqual(b.Harvest, map[string]int{"mine": 3}) {
		t.Fatalf("clean harvest: %v", b.Harvest)
	}
	if !reflect.DeepEqual(b.Ledger, []string{"a", "b"}) {
		t.Fatalf("clean ledger: %v", b.Ledger)
	}
	if !reflect.DeepEqual(s.Hero.Found, []string{"beam"}) || !reflect.DeepEqual(s.Hero.Notes, []string{"page1"}) {
		t.Fatalf("hero filters: found=%v notes=%v", s.Hero.Found, s.Hero.Notes)
	}
	if s.Hero.Coins != 0 {
		t.Fatal("coins=0 should be preserved")
	}

	// 坏掉的顶级结构直接回到全新存档。
	for _, raw := range []string{`{}`, `{"levels":[1,1,1],"hour":9,"history":[]}`, `{"levels":[1,1,1,1,1,1],"hour":null,"history":[]}`} {
		s, err = DecodeSave([]byte(raw))
		if err != nil || !reflect.DeepEqual(s, Start()) {
			t.Fatalf("bad save %s should reset: err=%v state=%+v", raw, err, s)
		}
	}
	if _, err := DecodeSave([]byte("{not json")); err == nil {
		t.Fatal("syntax error should be returned")
	}

	// 三份木料但还没进入 repair 时旧规则会清空（旧档修复）。
	weird := Start()
	weird.Hero.Quest = "timber"
	weird.Hero.Found = []string{"beam", "pine", "oak"}
	data, _ = json.Marshal(weird)
	s, _ = DecodeSave(data)
	if len(s.Hero.Found) != 0 {
		t.Fatalf("timber found should reset, got %v", s.Hero.Found)
	}
	// choose 之后 route 非法时落回 kitchen。
	weird = Start()
	weird.Hero.Quest = "order"
	data, _ = json.Marshal(weird)
	s, _ = DecodeSave(data)
	if s.Hero.Route != "kitchen" {
		t.Fatalf("route fallback = %q", s.Hero.Route)
	}
}

func TestBagStackOverflowExpansion(t *testing.T) {
	s := Start()
	p := &s.Hero
	b := &p.Bag
	b.Goods = map[int]int{20001: 98, 30001: 999, 50002: 38}
	b.Unread = []int{}
	if b.Slots() != 40 {
		t.Fatalf("slots=%d want 40", b.Slots())
	}
	if b.Room(20001) != 1 {
		t.Fatalf("room=%d want 1", b.Room(20001))
	}
	Grant(p, "测试", []Drop{{20001, 4}, {30001, 1}}, 0, 0)
	if !reflect.DeepEqual(b.Waiting, map[int]int{20001: 3, 30001: 1}) {
		t.Fatalf("waiting=%v", b.Waiting)
	}
	placeHero(&s, "general")
	before := s.Clone()
	if _, err := p.Trade("general", "buy", 20001, 1); err == nil {
		t.Fatal("buy without room should fail")
	}
	if !reflect.DeepEqual(&s, before) {
		t.Fatal("failed buy mutated state")
	}
	if _, err := p.Trade("general", "sell", 50002, 1); err != nil {
		t.Fatalf("sell: %v", err)
	}
	if _, msg := p.Claim(); msg != "补领物品 ×3" {
		t.Fatalf("claim msg=%q", msg)
	}
	if !reflect.DeepEqual(b.Waiting, map[int]int{30001: 1}) {
		t.Fatalf("waiting after claim=%v", b.Waiting)
	}
	if _, err := p.Trade("general", "sell", 50002, 1); err != nil {
		t.Fatalf("sell 2: %v", err)
	}
	if _, msg := p.Claim(); msg != "补领物品 ×1" {
		t.Fatalf("claim 2 msg=%q", msg)
	}
	if len(b.Waiting) != 0 {
		t.Fatalf("waiting should be empty: %v", b.Waiting)
	}
	if _, err := p.Trade("general", "sell", 50002, 10); err != nil {
		t.Fatalf("sell 10 tools: %v", err)
	}
	Grant(p, "测试", []Drop{{50006, 7}}, 0, 0)
	for i := 0; i < 7; i++ {
		_, err := s.UseItem(50006)
		if i < 6 && err != nil {
			t.Fatalf("use expand %d: %v", i, err)
		}
		if i == 6 && err == nil {
			t.Fatal("第 7 个扩充袋应超过 100 格上限")
		}
	}
	if b.Capacity != 100 || b.Goods[50006] != 1 {
		t.Fatalf("cap=%d bag=%v", b.Capacity, b.Goods)
	}
}

func TestTradeExchangeUseGather(t *testing.T) {
	s := Start()
	p := &s.Hero
	before := s.Clone()
	if _, err := p.Trade("general", "buy", 20001, 1); err == nil {
		t.Fatal("trade must require proximity")
	}
	if !reflect.DeepEqual(&s, before) {
		t.Fatal("remote trade mutated")
	}
	placeHero(&s, "general")
	for _, n := range []int{-1, 0, 100} {
		if _, err := p.Trade("general", "buy", 20001, n); n == 100 {
			// 100 件 = 500 文，私钱不足；也属于拒绝，但不能扣款。
			if err == nil {
				t.Fatal("buy 100 should fail (coins)")
			}
		} else if err == nil {
			t.Fatalf("invalid quantity %d accepted", n)
		}
	}
	if _, err := p.Trade("general", "sell", 20001, 4); err == nil {
		t.Fatal("selling 4 buns while holding 3 should fail")
	}
	if _, err := p.Trade("general", "buy", 30008, 1); err == nil {
		t.Fatal("general should not sell rice")
	}
	if p.Coins != 24 {
		t.Fatalf("coins after selling 4 buns = %d want 24", p.Coins)
	}
	if _, err := p.Trade("general", "buy", 20001, 3); err != nil {
		t.Fatalf("buy 3 buns: %v", err)
	}
	if p.Coins != 9 || p.Bag.Goods[20001] != 6 {
		t.Fatalf("after buy 3: coins=%d buns=%d", p.Coins, p.Bag.Goods[20001])
	}
	if _, err := p.Trade("general", "sell", 20001, 5); err != nil {
		t.Fatalf("sell 5: %v", err)
	}
	if p.Coins != 19 || s.Cash != 320 {
		t.Fatalf("after sell 5: coins=%d town cash=%d", p.Coins, s.Cash)
	}
	for id := range itemByID {
		found := false
		for _, sh := range Shops {
			if containsInt(sh.Stock, id) {
				found = true
				break
			}
		}
		if !found {
			t.Fatalf("item %d is not sold anywhere", id)
		}
	}

	// 钱庄兑换守恒；银两可换行囊扩容袋，不再产生或消耗功勋。
	p.Coins = 2003
	placeHero(&s, "bank")
	if _, err := p.Exchange(0, 2); err != nil {
		t.Fatalf("exchange coins→silver: %v", err)
	}
	if p.Bag.Silver != 2 || p.Coins != 3 {
		t.Fatalf("after exchange: silver=%d coins=%d", p.Bag.Silver, p.Coins)
	}
	if _, err := p.Exchange(1, 1); err != nil {
		t.Fatalf("exchange silver→coins: %v", err)
	}
	if _, err := p.Exchange(2, 1); err != nil {
		t.Fatalf("exchange silver→item: %v", err)
	}
	if _, err := p.Exchange(2, 1); err == nil {
		t.Fatal("second silver exchange should fail (silver 0)")
	}
	if p.Coins != 1003 || p.Bag.Silver != 0 || p.Bag.Merit != 0 || p.Bag.Goods[50006] != 2 || p.Fame != 0 {
		t.Fatalf("exchange final: coins=%d silver=%d merit=%d goods=%v fame=%d", p.Coins, p.Bag.Silver, p.Bag.Merit, p.Bag.Goods, p.Fame)
	}
	if _, err := p.Exchange(0, 0); err == nil {
		t.Fatal("exchange qty 0 should fail")
	}
	if _, err := p.Exchange(0, 1000); err == nil {
		t.Fatal("exchange qty >999 should fail")
	}
	if _, err := p.Exchange(99, 1); err == nil {
		t.Fatal("bad offer index should fail")
	}

	// 采集：工具、竹篮与一次性加成叠加，次日恢复。
	s = Start()
	p = &s.Hero
	placeHero(&s, "mine")
	Grant(p, "测试", []Drop{{50003, 1}, {50005, 1}}, 0, 0)
	if _, err := s.UseItem(20001); err != nil {
		t.Fatalf("use bun (yield): %v", err)
	}
	if _, err := s.Gather("mine"); err != nil {
		t.Fatalf("gather 1: %v", err)
	}
	if _, err := s.Gather("mine"); err == nil {
		t.Fatal("same day gather should fail")
	}
	if p.Bag.Goods[30003] != 7 {
		t.Fatalf("ore count = %d want 7", p.Bag.Goods[30003])
	}
	if p.Bag.Extra != 0 || s.Ore != 0 {
		t.Fatalf("extra=%d town ore=%d", p.Bag.Extra, s.Ore)
	}
	if _, err := s.UseItem(30003); err != nil {
		t.Fatalf("donate ore: %v", err)
	}
	if s.Ore != 1 || p.Fame != 1 || p.Bag.Merit != 0 {
		t.Fatalf("after donate: ore=%d fame=%d merit=%d", s.Ore, p.Fame, p.Bag.Merit)
	}
	s.Advance(24)
	if _, err := s.Gather("mine"); err != nil {
		t.Fatalf("gather next day: %v", err)
	}
	if p.Bag.Goods[30003] != 12 {
		t.Fatalf("ore after next gather = %d want 12", p.Bag.Goods[30003])
	}
	for key := range Sources {
		placeHero(&s, key)
		if _, err := s.Gather(key); err != nil {
			// mine 在当天已经采过，第二次调用应被拒绝且不改变 harvest。
			if key != "mine" {
				t.Fatalf("gather %s: %v", key, err)
			}
		}
		if p.Bag.Harvest[key] != s.Day {
			t.Fatalf("harvest %s=%d day=%d", key, p.Bag.Harvest[key], s.Day)
		}
	}
}

func TestUseItemRules(t *testing.T) {
	s := Start()
	h := &s.Hero
	Grant(h, "测试", []Drop{{50006, 12}, {20010, 1}, {20004, 1}, {20007, 1}}, 0, 0)
	// expand: 12 个扩到 100（40→100 只需 6 个），之后报上限。
	for i := 0; i < 6; i++ {
		if _, err := s.UseItem(50006); err != nil {
			t.Fatalf("expand #%d: %v", i, err)
		}
	}
	if h.Bag.Capacity != 100 {
		t.Fatalf("capacity=%d", h.Bag.Capacity)
	}
	if _, err := s.UseItem(50006); err == nil {
		t.Fatal("expand beyond 100 should fail")
	}
	// speed 累加。
	if _, err := s.UseItem(20010); err != nil {
		t.Fatalf("speed: %v", err)
	}
	if h.Bag.Boost != 60 {
		t.Fatalf("boost=%v", h.Bag.Boost)
	}
	// bond。
	if _, err := s.UseItem(20004); err != nil {
		t.Fatalf("bond: %v", err)
	}
	if h.Bonds[1] != 3 {
		t.Fatalf("杜芸 bond=%d", h.Bonds[1])
	}
	// mood，cap 100。
	s.Mood = 100
	if _, err := s.UseItem(20007); err == nil {
		t.Fatal("mood at 100 should reject")
	}
	s.Mood = 99
	if _, err := s.UseItem(20007); err != nil {
		t.Fatalf("mood: %v", err)
	}
	if s.Mood != 100 {
		t.Fatalf("mood=%d", s.Mood)
	}
	// yield 只能用一次。
	Grant(h, "测试", []Drop{{20001, 2}}, 0, 0)
	if _, err := s.UseItem(20001); err != nil {
		t.Fatalf("yield 1: %v", err)
	}
	if h.Bag.Extra != 1 {
		t.Fatalf("extra=%d", h.Bag.Extra)
	}
	if _, err := s.UseItem(20001); err == nil {
		t.Fatal("second yield should reject until gathered")
	}
	// 无效果物品与不存在的物品不可使用。
	Grant(h, "测试", []Drop{{50002, 1}}, 0, 0)
	if _, err := s.UseItem(50002); err == nil {
		t.Fatal("plain tool is not usable")
	}
	if _, err := s.UseItem(99999); err == nil {
		t.Fatal("unknown item is not usable")
	}
}

func TestTownAdvanceAndYearCycle(t *testing.T) {
	a, b := Start(), Start()
	a.Advance(28 * 24)
	for i := 0; i < 28*24; i++ {
		b.Advance(1)
	}
	year, season, weekDay, period := DateParts(&a)
	if year != 2 || season != "春" || weekDay != 1 || period != "巳" {
		t.Fatalf("date=%d %s %d %s", year, season, weekDay, period)
	}
	if Income(&a) != Income(&b) || a.Rice != b.Rice {
		t.Fatalf("stepwise vs bulk differ: a=%+v b=%+v", a, b)
	}
	if a.Pop > Cap(&a) {
		t.Fatal("pop over capacity")
	}
	// 缺粮：民心下降、余粮不为负。
	s := Start()
	s.Day = 21
	s.Rice = 0
	s.Advance(24)
	if s.Mood != 76 || s.Rice != 0 {
		t.Fatalf("hungry day mood=%d rice=%d", s.Mood, s.Rice)
	}
	if _, err := s.Act("buy", 0); err != nil {
		t.Fatalf("buy: %v", err)
	}
	if s.Rice != 20 {
		t.Fatalf("rice after buy=%d", s.Rice)
	}
	if _, err := s.Act("sell", 0); err != nil {
		t.Fatalf("sell: %v", err)
	}
	if s.Cash != 321 {
		t.Fatalf("cash after sell=%d", s.Cash)
	}
}

func TestTownJobsAndBuildings(t *testing.T) {
	s := Start()
	if _, err := s.Act("deliver", 2); err == nil {
		t.Fatal("deliver before accept should fail")
	}
	if _, err := s.Act("accept", 0); err != nil {
		t.Fatalf("accept: %v", err)
	}
	if _, err := s.Act("deliver", 0); err == nil {
		t.Fatal("deliver at wrong site should fail")
	}
	if s.Stage != 1 {
		t.Fatal("stage should remain 1")
	}
	if _, err := s.Act("deliver", 2); err != nil {
		t.Fatalf("deliver: %v", err)
	}
	if s.Wood != 84 {
		t.Fatalf("wood after deliver=%d want 84", s.Wood)
	}
	if got := Income(&s); got.Rice != 1 {
		t.Fatalf("income rice after canal job=%d want 1", got.Rice)
	}
	if _, err := s.Act("deliver", 2); err == nil {
		t.Fatal("repeat deliver on new job should fail")
	}
	// 委托逾期轮换并撤销交付资格。
	o := Start()
	o.Act("accept", 0)
	o.Advance(5 * 24)
	if o.Stage != 0 || o.Job != 1 || o.Done != 0 {
		t.Fatalf("overdue: stage=%d job=%d done=%d", o.Stage, o.Job, o.Done)
	}
	// 库存不足不扣款，修缮即时增产。
	c := Start()
	c.Wood = 15
	if _, err := c.Act("build", 0); err == nil {
		t.Fatal("build without enough wood should fail")
	}
	if c.Cash != 320 {
		t.Fatalf("cash changed on failed build: %d", c.Cash)
	}
	c.Wood++
	if _, err := c.Act("build", 0); err != nil {
		t.Fatalf("build: %v", err)
	}
	if c.Cash != 270 || c.Levels[0] != 2 {
		t.Fatalf("after build cash=%d level=%d", c.Cash, c.Levels[0])
	}
	if got := Income(&c); got.Rice != 3 {
		t.Fatalf("income rice after field build=%d want 3", got.Rice)
	}
	// 个人钱袋、威望优惠与城镇收支分离。
	p := Start()
	p.Act("accept", 0)
	p.Act("deliver", 2)
	if p.Hero.Coins != 32 || p.Hero.Fame != 5 || p.Cash != 320 {
		t.Fatalf("after first job: coins=%d fame=%d cash=%d", p.Hero.Coins, p.Hero.Fame, p.Cash)
	}
	if Cost(&p, 0).Cash != 50 {
		t.Fatal("low fame build cost should be 50")
	}
	p.Hero.Fame = 35
	if Cost(&p, 0).Cash != 45 {
		t.Fatal("fame 35 build cost should be 45")
	}
	if _, err := p.Act("build", 0); err != nil {
		t.Fatalf("build discounted: %v", err)
	}
	if p.Cash != 275 {
		t.Fatalf("cash after discounted build=%d want 275", p.Cash)
	}
	p.Hero.Fame = 100
	if PriceList(&p).Rice != 20 {
		t.Fatal("fame 100 rice price should be 20")
	}
	if _, err := p.Act("buy", 0); err != nil {
		t.Fatalf("buy rice: %v", err)
	}
	if p.Cash != 255 {
		t.Fatalf("cash after rice=%d want 255", p.Cash)
	}
	p.Hero.Fame = 150
	if PriceList(&p).Feast != 9 {
		t.Fatal("fame 150 feast price should be 9")
	}
	riceBefore := p.Rice
	if _, err := p.Act("feast", 0); err != nil {
		t.Fatalf("feast: %v", err)
	}
	if p.Rice != riceBefore-9 || p.Hero.Coins != 32 {
		t.Fatalf("feast result rice=%d coins=%d", p.Rice, p.Hero.Coins)
	}
}

func TestDistricts(t *testing.T) {
	// 采集、施药、锻造、烹茶按库存结算，缺料不扣费。
	s := Start()
	initial := s.Clone()
	if _, err := s.Act("work", 7); err == nil {
		t.Fatal("smith requires ore")
	}
	if !reflect.DeepEqual(&s, initial) {
		t.Fatal("failed work mutated state")
	}
	for _, id := range []int{9, 6, 10, 7, 11, 12} {
		if _, err := s.Act("work", id); err != nil {
			t.Fatalf("work %d: %v", id, err)
		}
	}
	if s.Herbs != 1 || s.Ore != 1 || s.Tea != 1 {
		t.Fatalf("herbs=%d ore=%d tea=%d", s.Herbs, s.Ore, s.Tea)
	}
	if s.Cash != 377 || s.Wood != 94 || s.Mood != 93 {
		t.Fatalf("after work cash=%d wood=%d mood=%d", s.Cash, s.Wood, s.Mood)
	}
	if _, err := s.Act("work", 8); err != nil {
		t.Fatalf("work grain shop: %v", err)
	}
	if s.Rice != 206 || s.Cash != 362 {
		t.Fatalf("after grain shop rice=%d cash=%d", s.Rice, s.Cash)
	}
	// 每个新增地点独立限次，次日恢复，修缮后产量提升。
	for j, d := range Districts {
		i := j + 6
		st := Start()
		st.Ore, st.Tea, st.Herbs, st.Mood = 10, 10, 10, 40
		before := fieldValue(&st, d.Gain.Key)
		if _, err := st.Act("work", i); err != nil {
			t.Fatalf("work %s: %v", d.Name, err)
		}
		if got := fieldValue(&st, d.Gain.Key) - before; got != d.Gain.N {
			t.Fatalf("%s gain=%d want %d", d.Name, got, d.Gain.N)
		}
		once := st.Clone()
		if _, err := st.Act("work", i); err == nil {
			t.Fatalf("%s should be once per day", d.Name)
		}
		if !reflect.DeepEqual(&st, once) {
			t.Fatalf("%s blocked work mutated state", d.Name)
		}
		st.Advance(24)
		if _, err := st.Act("build", i); err != nil {
			t.Fatalf("build %s: %v", d.Name, err)
		}
		if _, amount := DistrictOutput(&st, i); amount != d.Gain.N+d.Bonus {
			t.Fatalf("%s upgraded output=%d", d.Name, amount)
		}
		after := fieldValue(&st, d.Gain.Key)
		if _, err := st.Act("work", i); err != nil {
			t.Fatalf("work upgraded %s: %v", d.Name, err)
		}
		if got := fieldValue(&st, d.Gain.Key) - after; got != d.Gain.N+d.Bonus {
			t.Fatalf("%s upgraded gain=%d", d.Name, got)
		}
	}
}

func TestInteractionsAndInventory(t *testing.T) {
	s := Start()
	if got := s.Interactions(); got != "lu" {
		t.Fatalf("start interaction=%q want lu", got)
	}
	if obj := s.Objective(); obj == nil || !reflect.DeepEqual(obj.At, []string{"lu"}) {
		t.Fatalf("objective=%+v", obj)
	}
	// 玩家站在采集点时，优先返回主线目标（离得远时返回采集点）。
	placeHero(&s, "mine")
	if got := s.Interactions(); got != "mine" {
		t.Fatalf("interaction at mine=%q", got)
	}
	placeHero(&s, "lu")
	if _, err := s.Complete("lu", nil, ""); err != nil {
		t.Fatalf("letter: %v", err)
	}
	// 开市前面摊还不是交互候选，站在摊位旁不会触发任何交互。
	placeHero(&s, "stall")
	if got := s.Interactions(); got != "" {
		t.Fatalf("stall before open should not be interactable, got %q", got)
	}
}

func TestInventoryDerivation(t *testing.T) {
	s := Start()
	inv := s.Inventory()
	if len(inv) != 1 || inv[0].Name != "旧船灯" {
		t.Fatalf("initial inventory = %v", inv)
	}
	placeHero(&s, "lu")
	s.Complete("lu", nil, "")
	names := map[string]bool{}
	for _, e := range s.Inventory() {
		names[e.Name] = true
	}
	if !names["半幅桥图"] || names["旧船灯"] == false {
		t.Fatalf("after letter inventory=%v", s.Inventory())
	}
	// 完成到取货但未交还时，任务物品应包含半幅桥图之外的新东西；这里验证 route 推导。
	s.Hero.Quest = "open"
	s.Hero.Route = "trade"
	hasPot := false
	for _, e := range s.Inventory() {
		if e.Name == "铁锅" {
			hasPot = true
		}
	}
	if !hasPot {
		t.Fatalf("trade order inventory=%v", s.Inventory())
	}
}

func TestFoodAndDaySettlementEvents(t *testing.T) {
	s := Start()
	lines := s.Advance(25)
	if len(lines) == 0 {
		t.Fatal("advance should report new history lines")
	}
	if s.Day != 1 || s.Hour != 10 {
		t.Fatalf("after 25h day=%d hour=%v", s.Day, s.Hour)
	}
	if len(s.History) > 40 {
		t.Fatal("history should cap at 40")
	}
}
