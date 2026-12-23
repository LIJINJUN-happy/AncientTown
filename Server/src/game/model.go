package game

import "encoding/json"

// State 是完整的一份可序列化城镇存档，字段名与客户端 localStorage 中的存档一致。
// 服务端持久化、旧档导入和协议快照都以它为准。
type State struct {
	Hero    Hero        `json:"hero"`
	Day     int         `json:"day"`
	Hour    float64     `json:"hour"`
	Pop     int         `json:"pop"`
	Cash    int         `json:"cash"`
	Rice    int         `json:"rice"`
	Wood    int         `json:"wood"`
	Mood    int         `json:"mood"`
	Herbs   int         `json:"herbs"`
	Ore     int         `json:"ore"`
	Tea     int         `json:"tea"`
	Used    map[int]int `json:"used"`
	Levels  []int       `json:"levels"`
	Job     int         `json:"job"`
	Stage   int         `json:"stage"`
	Due     int         `json:"due"`
	Done    int         `json:"done"`
	History []string    `json:"history"`
}

// Hero 是诗落凝的个人状态。Task 道具不直接存，由 Quest/Found/Notes 推导。
type Hero struct {
	Quest  string         `json:"quest"`
	X      float64        `json:"x"`
	Z      float64        `json:"z"`
	Angle  float64        `json:"angle"`
	Fame   int            `json:"fame"`
	Route  string         `json:"route"` // "" / kitchen / trade；空串对应客户端的 null
	Found  []string       `json:"found"`
	Notes  []string       `json:"notes"`
	Meal   int            `json:"meal"`
	Coins  int            `json:"coins"`
	Bag    Bag            `json:"bag"`
	Bonds  []int          `json:"bonds"`
	Closet []int          `json:"closet"` // 已解锁的衣着 ID
	Outfit map[string]int `json:"outfit"` // 部位 → 当前穿着的衣着 ID（0 为空）
}

// Bag 是诗落凝的随身行囊，与镇库分开记录。
type Bag struct {
	Silver   int            `json:"silver"`
	Merit    int            `json:"merit"` // 旧档兼容：读取时并入 Fame 并清零，不再作为独立货币
	Capacity int            `json:"capacity"`
	Goods    map[int]int    `json:"goods"`
	Waiting  map[int]int    `json:"waiting"` // 奖励溢出待领
	Unread   []int          `json:"unread"`
	Harvest  map[string]int `json:"harvest"` // 采集点 key -> 最近采集的游戏日
	Ledger   []string       `json:"ledger"`  // 最近 40 笔随身收支
	Boost    float64        `json:"boost"`   // 轻身散剩余秒数
	Extra    int            `json:"extra"`   // 下一次采集加成
}

// Clone 返回深拷贝（通过 JSON，存档字段均为可序列化基础类型）。
func (s *State) Clone() *State {
	if s == nil {
		return nil
	}
	data, err := json.Marshal(s)
	if err != nil {
		panic("game: state clone marshal: " + err.Error())
	}
	out := new(State)
	if err := json.Unmarshal(data, out); err != nil {
		panic("game: state clone unmarshal: " + err.Error())
	}
	out.Normalize()
	return out
}

// Normalize 补齐 nil 集合，避免新增字段或旧档缺字段时在遍历 map/slice 处出现 nil 特判遗漏。
// 它只处理空值，不改动任何业务规则。
func (s *State) Normalize() {
	if s.Used == nil {
		s.Used = map[int]int{}
	}
	if s.Levels == nil {
		s.Levels = []int{}
	}
	if s.History == nil {
		s.History = []string{}
	}
	s.Hero.Normalize()
}

// Normalize 补齐英雄与行囊中的空集合。
func (h *Hero) Normalize() {
	if h.Found == nil {
		h.Found = []string{}
	}
	if h.Notes == nil {
		h.Notes = []string{}
	}
	if h.Bonds == nil {
		h.Bonds = []int{}
	}
	if h.Closet == nil {
		h.Closet = append([]int(nil), InitialOutfitIDs...)
	}
	if h.Outfit == nil {
		h.Outfit = FreshOutfit()
	}
	h.Bag.Normalize()
}

// Normalize 补齐行囊中的空集合。
func (b *Bag) Normalize() {
	if b.Goods == nil {
		b.Goods = map[int]int{}
	}
	if b.Waiting == nil {
		b.Waiting = map[int]int{}
	}
	if b.Unread == nil {
		b.Unread = []int{}
	}
	if b.Harvest == nil {
		b.Harvest = map[string]int{}
	}
	if b.Ledger == nil {
		b.Ledger = []string{}
	}
}

// Finished 报告某主线节点是否已经完成。
// 与 journey.js 的 finished 相同：按节点在 steps 中的固定顺序比较当前 quest。
// 未知的 quest（包括 "end"）视为全部完成。
func (s *State) Finished(id string) bool {
	h := &s.Hero
	cur, ok := stepIndex[h.Quest]
	if !ok {
		cur = len(Steps)
	}
	target, ok := stepIndex[id]
	if !ok {
		return false
	}
	return cur > target
}
