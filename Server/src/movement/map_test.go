package movement

import (
	"encoding/json"
	"math"
	"os"
	"testing"
)

type parityProbe struct {
	X            float64 `json:"x"`
	Z            float64 `json:"z"`
	BridgeClosed bool    `json:"bridge_closed"`
	BridgeOpen   bool    `json:"bridge_open"`
	MarketOpen   bool    `json:"market_open"`
	AllFinished  bool    `json:"all_finished"`
}

type parityFixture struct {
	MapVersion uint32        `json:"map_version"`
	Probes     []parityProbe `json:"probes"`
}

// TestClientParity 使用 Client/roads.js 自己生成的探针验证 Go 碰撞规则。
// 修改客户端场景/碰撞后重跑 test/movement/bake_map.mjs，再运行本测试。
func TestClientParity(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile("../../test/movement/map_parity.json")
	if err != nil {
		t.Fatal(err)
	}
	var fx parityFixture
	if err := json.Unmarshal(data, &fx); err != nil {
		t.Fatal(err)
	}
	if fx.MapVersion != m.Version {
		t.Fatalf("fixture map version %d != baked %d; rerun bake_map.mjs", fx.MapVersion, m.Version)
	}
	scenes := []struct {
		name  string
		quest string
		want  func(p parityProbe) bool
	}{
		{"bridge_closed", "plan", func(p parityProbe) bool {
			return p.BridgeClosed
		}},
		{"bridge_open", "farmer", func(p parityProbe) bool {
			return p.BridgeOpen
		}},
		{"market_open", "bowl", func(p parityProbe) bool {
			return p.MarketOpen
		}},
		{"all_finished", "end", func(p parityProbe) bool {
			return p.AllFinished
		}},
	}
	for _, scene := range scenes {
		wantScene := SceneForQuest(scene.quest)
		bad := 0
		for _, p := range fx.Probes {
			got := m.Pass(p.X, p.Z, wantScene)
			if got != scene.want(p) {
				bad++
				if bad <= 8 {
					t.Errorf("%s (%v,%v): Go Pass=%v, client=%v", scene.name, p.X, p.Z, got, scene.want(p))
				}
			}
		}
		if bad > 0 {
			t.Errorf("%s: %d/%d probe mismatches", scene.name, bad, len(fx.Probes))
		}
	}
}

func TestSceneForQuest(t *testing.T) {
	for _, tc := range []struct {
		quest          string
		bridge, market bool
	}{
		{"letter", false, false},
		{"plan", false, false},
		{"repair", false, false},
		{"farmer", true, false},
		{"water", true, false},
		{"open", true, false},
		{"bowl", true, true},
		{"house", true, true},
		{"festival", true, true},
		{"end", true, true},
	} {
		got := SceneForQuest(tc.quest)
		if got.BridgeRepaired != tc.bridge || got.MarketOpen != tc.market {
			t.Errorf("quest %s: got %+v want bridge=%v market=%v", tc.quest, got, tc.bridge, tc.market)
		}
	}
}

func TestPassRulesAndDynamicGates(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	closed, open := SceneForQuest("plan"), SceneForQuest("farmer")
	if m.Pass(0, 4, closed) {
		t.Fatal("broken central bridge must block river crossing")
	}
	if !m.Pass(0, 4, open) {
		t.Fatal("repaired central bridge must be walkable")
	}
	if m.Pass(5, 4, closed) {
		t.Fatal("open water outside the bridge/dock exceptions must stay blocked")
	}
	if m.Pass(m.Bounds.East+1, 0, closed) || m.Pass(math.NaN(), 0, closed) || m.Pass(0, math.Inf(1), closed) {
		t.Fatal("out-of-range / non-finite positions must be rejected")
	}
	// 开市后新增的摊位在开市前可走，开市后不可走。
	beforeMarket := SceneForQuest("open")
	market := SceneForQuest("bowl")
	if !m.Pass(10, 0.35, beforeMarket) {
		t.Fatal("test point should be free before market opens")
	}
	if m.Pass(10, 0.35, market) {
		t.Fatal("market stall must block after market opens")
	}
	// 青岚镇、临江镇与落星湖已迁到各自的页面；它们在云溪地图里都在边界之外。
	if m.Pass(-75, -16, closed) || m.Pass(98, 36, closed) || m.Pass(118, 16, closed) {
		t.Fatal("neighbour towns and lake must not be walkable in the Yunxi map")
	}
}

func TestRemovedSluiceBridgeStaysBlocked(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	// 稻田水闸正对的西侧 x=-13 木桥已拆；-26、13、26 三座保留。
	for _, quest := range []string{"plan", "farmer", "end"} {
		scene := SceneForQuest(quest)
		if m.Pass(-13, 4, scene) {
			t.Fatalf("quest %s: removed bridge at x=-13 must be open water", quest)
		}
		for _, x := range []float64{-26, 13, 26} {
			if !m.Pass(x, 4, scene) {
				t.Fatalf("quest %s: remaining bridge at x=%v must stay walkable", quest, x)
			}
		}
	}
}

func findOpenArea(m *Map, scene SceneState, radius float64) (float64, float64) {
	for z := m.Bounds.North + radius; z < m.Bounds.South-radius; z += 0.37 {
		for x := m.Bounds.West + radius; x < m.Bounds.East-radius; x += 0.41 {
			ok := true
			for _, d := range [][2]float64{{0, 0}, {radius, 0}, {-radius, 0}, {0, radius}, {0, -radius}} {
				if !m.Pass(x+d[0], z+d[1], scene) {
					ok = false
					break
				}
			}
			if ok {
				return x, z
			}
		}
	}
	return 0, 0
}

func TestStepNormalizesDiagonalAndCapsTime(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	scene := SceneState{}
	x, z := findOpenArea(m, scene, 1.2)
	if x == 0 && z == 0 {
		t.Fatal("no open area")
	}
	start := Position{X: x, Z: z}
	got, res := m.Step(start, 1, 1, 100, false, scene)
	if res.Blocked {
		t.Fatal("open-area step unexpectedly blocked")
	}
	want := m.Speeds.Walk * 0.1
	if math.Abs(res.Moved-want) > 1e-9 {
		t.Fatalf("diagonal step moved %.9f want %.9f", res.Moved, want)
	}
	if math.Abs(math.Hypot(got.X-start.X, got.Z-start.Z)-want) > 1e-9 {
		t.Fatalf("diagonal speed became faster than %.3f", m.Speeds.Walk)
	}
	// 超长 dt 也只结算地图规定的上限。
	start2 := Position{X: x, Z: z}
	_, res2 := m.Step(start2, 1, 0, 60_000, true, scene)
	if res2.Moved > m.Speeds.Run*float64(m.Timings.MaxElapsedMS)/1000+1e-9 {
		t.Fatalf("dt not capped: moved %v", res2.Moved)
	}
	// 零向量不移动、不转向。
	angle := 0.75
	start3 := Position{X: x, Z: z, Angle: angle}
	got3, res3 := m.Step(start3, 0, 0, 100, true, scene)
	if got3 != start3 || res3.Moved != 0 || res3.Reset {
		t.Fatalf("zero input changed state: %+v %+v", got3, res3)
	}
	// 负/非有限时间没有位移。
	if _, r := m.Step(start3, 1, 0, -5, false, scene); r.Moved != 0 {
		t.Fatal("negative dt moved")
	}
	if _, r := m.Step(start3, 1, 0, math.NaN(), false, scene); r.Moved != 0 {
		t.Fatal("NaN dt moved")
	}
}

func TestStepCollidesWithRenderedBuildingBox(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	scene := SceneState{}
	// 找一个在可行走区外缘的静态盒子：从左侧沿 +x 朝它走，应该被挡住而不能穿过。
	for _, b := range m.Boxes {
		start := Position{X: b.X - b.HalfW - 0.06, Z: b.Z}
		if !m.Pass(start.X, start.Z, scene) || m.Pass(b.X, b.Z, scene) {
			continue
		}
		p := start
		for i := 0; i < 80; i++ {
			p, _ = m.Step(p, 1, 0, 100, false, scene)
		}
		if p.X >= b.X-b.HalfW+1e-6 {
			t.Fatalf("walked through box at %.3f,%.3f to %.3f,%.3f", b.X, b.Z, p.X, p.Z)
		}
		if !m.Pass(p.X, p.Z, scene) {
			t.Fatalf("ended inside collider: %+v", p)
		}
		return
	}
	t.Skip("no exposed edge box found in generated map")
}

func TestStepResetsIllegalStartToSpawn(t *testing.T) {
	m, err := DefaultMap()
	if err != nil {
		t.Fatal(err)
	}
	scene := SceneForQuest("plan")
	illegal := Position{X: 0, Z: 4, Angle: 1}
	got, res := m.Step(illegal, 0, 0, 50, false, scene)
	if !res.Reset || got != m.Spawn {
		t.Fatalf("zero input from blocked point: got=%+v result=%+v", got, res)
	}
	got, res = m.Step(illegal, 1, 0, 50, false, scene)
	if !res.Reset || !m.Pass(got.X, got.Z, scene) {
		t.Fatalf("move from blocked point did not reset to spawn: %+v %+v", got, res)
	}
	x, z := findOpenArea(m, scene, 0)
	cleanPos := Position{X: x, Z: z}
	if clean, reset := m.Sanitize(cleanPos, scene); reset || clean != cleanPos {
		t.Fatal("Sanitize changed a valid position")
	}
}
