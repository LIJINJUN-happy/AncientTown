package game

import (
	"bytes"
	"encoding/json"
	"math"
	"strconv"
	"strings"
)

// DecodeSave 解析一份存档 JSON 并修复到合法状态，行为对齐客户端
// town.js 的 restore → journey.js 的 restoreJourney → economy.js 的 restoreBag。
//
// 它同时接受客户端 localStorage 里的旧档（缺少 hero、levels 只有前 6 项、
// 新增资源缺失、行囊缺字段等）。JSON 语法错误会返回 error；语法正确但整体
// 结构不可救药（例如 levels/history/hour 非法）时按客户端规则返回全新存档。
func DecodeSave(data []byte) (State, error) {
	var top map[string]json.RawMessage
	if err := json.Unmarshal(data, &top); err != nil {
		return State{}, err
	}
	if top == nil {
		return Start(), nil
	}
	// town.restore 的前置门槛：levels 至少 6 项、history 是数组、hour 是有限数。
	levelsRaw, hasLevels := top["levels"]
	historyRaw, hasHistory := top["history"]
	hourRaw, hasHour := top["hour"]
	if !hasLevels || !hasHistory || !hasHour || !isJSONFiniteNumber(hourRaw) {
		return Start(), nil
	}
	var levelElems []json.RawMessage
	if err := json.Unmarshal(levelsRaw, &levelElems); err != nil || len(levelElems) < 6 {
		return Start(), nil
	}
	var history []string
	if err := json.Unmarshal(historyRaw, &history); err != nil {
		return Start(), nil
	}

	base := Start()
	usedRaw := top["used"]
	// hero 单独修复（quest 缺失/非法时整份 hero 回退为初始英雄）。
	if raw, ok := top["hero"]; ok {
		base.Hero = decodeHero(raw)
	}
	delete(top, "hero")
	delete(top, "levels")
	delete(top, "used")
	delete(top, "history")

	// 其余顶层字段直接覆盖初始值（与 {...start(), ...data} 的浅覆盖一致）。
	rest, err := json.Marshal(top)
	if err == nil {
		if e := json.Unmarshal(rest, &base); e == nil {
			// 已成功覆盖；hours 等字段仍由下面的显式校验兜底。
		}
	}
	base.Hour = parseFiniteFloat(hourRaw)
	// 与客户端一致：levels = sites.map((_, i) => data.levels[i] ?? 1)。
	base.Levels = make([]int, len(Sites))
	for i := range base.Levels {
		base.Levels[i] = 1
	}
	for i := 0; i < len(levelElems) && i < len(base.Levels); i++ {
		if isJSONNull(levelElems[i]) {
			continue
		}
		if n, ok := jsonInt(levelElems[i]); ok {
			base.Levels[i] = n
		}
	}
	base.Used = parseUsed(usedRaw)
	base.History = history
	base.Normalize()

	// 基础数值字段的兜底：避免旧档或手工改档造成负数天数/人口等导致死循环。
	if base.Day < 0 {
		base.Day = 0
	}
	if base.Job < 0 || base.Job >= len(Jobs) {
		base.Job = 0
	}
	if base.Due < 0 {
		base.Due = 0
	}
	for k, v := range base.Used {
		if k < 0 || k >= len(Sites) {
			delete(base.Used, k)
		} else {
			base.Used[k] = v
		}
	}
	return base, nil
}

// decodeHero 对齐 journey.js restoreJourney（含 restoreBag 调用）。
func decodeHero(raw json.RawMessage) Hero {
	base := CreateJourney()
	if len(raw) == 0 || isJSONNull(raw) {
		return base
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil {
		return base
	}
	questRaw, ok := obj["quest"]
	if !ok {
		return base
	}
	var quest string
	if err := json.Unmarshal(questRaw, &quest); err != nil {
		return base
	}
	_, known := stepIndex[quest]
	if !known && quest != "end" {
		return base
	}
	h := base
	h.Quest = quest

	// 坐标：任一非有限则三个一起回到初始出生点。
	coordsOK := true
	for _, key := range []string{"x", "z", "angle"} {
		v, exists := obj[key]
		if !exists {
			continue
		}
		f, ok := jsonFloat(v)
		if !ok {
			coordsOK = false
			continue
		}
		switch key {
		case "x":
			h.X = f
		case "z":
			h.Z = f
		case "angle":
			h.Angle = f
		}
	}
	if !coordsOK || !finite(h.X) || !finite(h.Z) || !finite(h.Angle) {
		h.X, h.Z, h.Angle = base.X, base.Z, base.Angle
	}

	if v, ok := obj["fame"]; ok {
		if n, valid := jsonInt(v); valid && n >= 0 {
			h.Fame = n
		} else {
			h.Fame = 0
		}
	}
	if v, ok := obj["route"]; ok {
		if s, valid := jsonString(v); valid {
			h.Route = s
		}
	}
	if v, ok := obj["found"]; ok {
		h.Found = uniqueStrings(v, timberPlaces())
	}
	if v, ok := obj["notes"]; ok {
		allowed := make([]string, 0, len(Letters))
		for id := range Letters {
			allowed = append(allowed, id)
		}
		h.Notes = uniqueStrings(v, allowed)
	}
	if v, ok := obj["meal"]; ok {
		if n, valid := jsonInt(v); valid {
			h.Meal = n
		}
	}
	if v, ok := obj["coins"]; ok {
		h.Coins = countFromRaw(v)
	}
	if v, ok := obj["bonds"]; ok {
		var elems []json.RawMessage
		if json.Unmarshal(v, &elems) == nil && len(elems) == 6 {
			bonds := make([]int, 6)
			valid := true
			for i, e := range elems {
				n, ok := jsonInt(e)
				if !ok {
					valid = false
					break
				}
				bonds[i] = n
			}
			if valid {
				h.Bonds = bonds
			}
		}
	}
	if v, ok := obj["bag"]; ok {
		h.Bag = decodeBag(v)
	} else {
		h.Bag = FreshBag()
	}
	// 旧档的「功勋」不再是一种独立货币：1 点并入 1 点个人威望，之后恒为 0。
	if h.Bag.Merit > 0 {
		h.Fame += h.Bag.Merit
		h.Bag.Merit = 0
	}
	if v, ok := obj["closet"]; ok {
		var elems []json.RawMessage
		if json.Unmarshal(v, &elems) == nil {
			closet := make([]int, 0, len(elems))
			for _, e := range elems {
				if n, valid := jsonInt(e); valid {
					closet = append(closet, n)
				}
			}
			h.Closet = closet
		}
	}
	if v, ok := obj["outfit"]; ok && !isJSONNull(v) {
		var rawOutfit map[string]json.RawMessage
		if json.Unmarshal(v, &rawOutfit) == nil {
			next := map[string]int{"robe": 0, "head": 0, "feet": 0}
			for _, slot := range OutfitSlots {
				if raw, exists := rawOutfit[slot]; exists {
					if n, valid := jsonInt(raw); valid {
						next[slot] = n
					}
				}
			}
			h.Outfit = next
		}
	}
	// restoreJourney 的收尾修正。
	if len(h.Found) == 3 && h.Quest == "timber" {
		h.Found = []string{}
	}
	if stepIndexAt(h.Quest) > stepIndexAt("choose") {
		if h.Route != "kitchen" && h.Route != "trade" {
			h.Route = "kitchen"
		}
	}
	RestoreWardrobe(&h)
	return h
}

func stepIndexAt(id string) int {
	if i, ok := stepIndex[id]; ok {
		return i
	}
	return len(Steps)
}

func timberPlaces() []string {
	if step, ok := StepByID("timber"); ok {
		return step.At
	}
	return nil
}

// decodeBag 对齐 economy.js restoreBag。
func decodeBag(raw json.RawMessage) Bag {
	fresh := FreshBag()
	if len(raw) == 0 || isJSONNull(raw) {
		return fresh
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil {
		return fresh
	}
	goodsRaw, hasGoods := obj["goods"]
	if !hasGoods || isJSONNull(goodsRaw) {
		return fresh
	}
	bag := fresh
	if g, ok := cleanCounts(goodsRaw, func(id int) bool { _, exists := ItemByID(id); return exists }); ok {
		bag.Goods = g
	} else {
		return fresh
	}
	if w, ok := cleanCounts(obj["waiting"], func(id int) bool { _, exists := ItemByID(id); return exists }); ok {
		bag.Waiting = w
	}
	countKeys := []string{"silver", "merit", "extra"}
	for _, key := range countKeys {
		n := 0
		if v, ok := obj[key]; ok {
			n = countFromRaw(v)
		}
		switch key {
		case "silver":
			bag.Silver = n
		case "merit":
			bag.Merit = n
		case "extra":
			bag.Extra = n
		}
	}
	bag.Boost = 0
	if v, ok := obj["boost"]; ok {
		if f, valid := jsonFloat(v); valid && finite(f) && f > 0 {
			bag.Boost = f
		}
	}
	capacity := 40
	if v, ok := obj["capacity"]; ok {
		capacity = minInt(100, maxInt(40, countFromRaw(v)))
	}
	bag.Capacity = capacity
	if v, ok := obj["harvest"]; ok {
		harvest := map[string]int{}
		var hm map[string]json.RawMessage
		if json.Unmarshal(v, &hm) == nil {
			for id, dv := range hm {
				if _, exists := Sources[id]; !exists {
					continue
				}
				if n, valid := jsonInt(dv); valid {
					harvest[id] = n
				}
			}
		}
		bag.Harvest = harvest
	}
	if v, ok := obj["unread"]; ok {
		unread := []int{}
		var elems []json.RawMessage
		if json.Unmarshal(v, &elems) == nil {
			for _, e := range elems {
				id, valid := jsonInt(e)
				if valid && bag.Goods[id] > 0 {
					unread = append(unread, id)
				}
			}
		}
		bag.Unread = unread
	}
	if v, ok := obj["ledger"]; ok {
		ledger := []string{}
		var elems []json.RawMessage
		if json.Unmarshal(v, &elems) == nil {
			for _, e := range elems {
				if s, valid := jsonString(e); valid {
					ledger = append(ledger, s)
				}
			}
		}
		bag.Ledger = trimLast(ledger, 40)
	}
	bag.Normalize()
	return bag
}

// cleanCounts 把 {"20001":3,...} 清理为合法物品 ID → 正整数数量。
// 第二个返回值表示原字段是否是可解析的对象（null/缺失视为空并通过）。
func cleanCounts(raw json.RawMessage, allowed func(int) bool) (map[int]int, bool) {
	out := map[int]int{}
	if len(raw) == 0 || isJSONNull(raw) {
		return out, true
	}
	var m map[string]json.RawMessage
	if err := json.Unmarshal(raw, &m); err != nil {
		return out, false
	}
	for k, v := range m {
		id, err := strconv.Atoi(k)
		if err != nil || !allowed(id) {
			continue
		}
		n, ok := jsonInt(v)
		if !ok || n <= 0 {
			continue
		}
		out[id] = n
	}
	return out, true
}

// parseUsed 宽容解析 used：只保留 0..17 的站点下标与整数游戏日。
func parseUsed(raw json.RawMessage) map[int]int {
	out := map[int]int{}
	if len(raw) == 0 || isJSONNull(raw) {
		return out
	}
	var m map[string]json.RawMessage
	if json.Unmarshal(raw, &m) != nil {
		return out
	}
	for k, v := range m {
		idx, err := strconv.Atoi(k)
		if err != nil || idx < 0 || idx >= len(Sites) {
			continue
		}
		if n, ok := jsonInt(v); ok {
			out[idx] = n
		}
	}
	return out
}

// uniqueStrings 解析 JSON 字符串数组并去重、白名单过滤（对应客户端 unique）。
func uniqueStrings(raw json.RawMessage, allowed []string) []string {
	out := []string{}
	var elems []json.RawMessage
	if json.Unmarshal(raw, &elems) != nil {
		return out
	}
	seen := map[string]bool{}
	for _, e := range elems {
		s, ok := jsonString(e)
		if !ok || seen[s] || !containsString(allowed, s) {
			continue
		}
		seen[s] = true
		out = append(out, s)
	}
	return out
}

func isJSONNull(raw json.RawMessage) bool {
	return strings.TrimSpace(string(raw)) == "null"
}

func jsonString(raw json.RawMessage) (string, bool) {
	var s string
	if err := json.Unmarshal(raw, &s); err != nil {
		return "", false
	}
	return s, true
}

func jsonFloat(raw json.RawMessage) (float64, bool) {
	s := strings.TrimSpace(string(raw))
	if s == "" || s == "null" {
		return 0, false
	}
	f, err := strconv.ParseFloat(s, 64)
	if err != nil || !finite(f) {
		return 0, false
	}
	return f, true
}

// jsonInt 解析 JSON 整数（接受 1.0 这类整值浮点，但拒绝小数与溢出）。
func jsonInt(raw json.RawMessage) (int, bool) {
	f, ok := jsonFloat(raw)
	if !ok || f != math.Trunc(f) || math.Abs(f) > 9007199254740991 { // Number.MAX_SAFE_INTEGER
		return 0, false
	}
	if f > float64(math.MaxInt) || f < float64(math.MinInt) {
		return 0, false
	}
	return int(f), true
}

func countFromRaw(raw json.RawMessage) int {
	if n, ok := jsonInt(raw); ok && n > 0 {
		return n
	}
	return 0
}

func isJSONFiniteNumber(raw json.RawMessage) bool {
	s := strings.TrimSpace(string(raw))
	if s == "" || s == "null" {
		return false
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var v any
	if err := dec.Decode(&v); err != nil {
		return false
	}
	if _, ok := v.(json.Number); !ok {
		return false
	}
	f, err := strconv.ParseFloat(s, 64)
	return err == nil && finite(f)
}

func parseFiniteFloat(raw json.RawMessage) float64 {
	f, ok := jsonFloat(raw)
	if !ok {
		return 9
	}
	return f
}
