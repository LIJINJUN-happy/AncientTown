// Package movement 是服务器权威移动的纯规则与共享持久化定义。
//
// 它不依赖网关或 MongoDB 会话，actor_server 用它读取权威位置，
// interactive_server 用它推进位置。地图数据 mapdata/yunxi.json 由
// test/movement/bake_map.mjs 从客户端真实场景生成，禁止手改。
package movement

import (
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"math"

	rules "mixture/src/game"
)

// MapID 是当前唯一地图的逻辑 ID。
const MapID = "yunxi"

//go:embed mapdata/yunxi.json
var yunxiMapJSON []byte

// Position 是地图平面上的权威位置。Angle 只用于表现朝向，不参与碰撞。
type Position struct {
	X     float64 `bson:"x" json:"x"`
	Z     float64 `bson:"z" json:"z"`
	Angle float64 `bson:"angle" json:"angle"`
}

// SceneState 是会影响碰撞/速度的服务器游戏进度。
// 它来自 actor_server 保存的任务状态，不能由客户端在移动包里提供。
type SceneState struct {
	BridgeRepaired bool `json:"bridge_repaired"`
	MarketOpen     bool `json:"market_open"`
}

// Bounds 是可行走区域的外框（与 Client/districts.js 的 limits 一致）。
type Bounds struct {
	West  float64 `json:"west"`
	East  float64 `json:"east"`
	North float64 `json:"north"`
	South float64 `json:"south"`
}

// Box 是一个带朝向的碰撞盒。HalfW/HalfD 已包含客户端 roads.js 的碰撞余量。
type Box struct {
	X     float64 `json:"x"`
	Z     float64 `json:"z"`
	HalfW float64 `json:"hw"`
	HalfD float64 `json:"hd"`
	Angle float64 `json:"angle"`
	cos   float64
	sin   float64
}

// Dock 是河面上不能算作水域的码头区域（客户端 river() 的例外）。
type Dock struct {
	XMin float64 `json:"x_min"`
	XMax float64 `json:"x_max"`
	ZMin float64 `json:"z_min"`
	ZMax float64 `json:"z_max"`
}

// Water 是一片椭圆形不可行走水域：湖心 X/Z，半轴 RX/RZ。
// 通用规则保留；当前云溪地图 waters 为空，落星湖只存在于临江镇独立页面。
type Water struct {
	X  float64 `json:"x"`
	Z  float64 `json:"z"`
	RX float64 `json:"rx"`
	RZ float64 `json:"rz"`
}

// River 描述河道与桥面缺口。规则与 Client/roads.js 的 river() 保持一致。
// CrossingsX 是桥位的带符号 x 坐标；西侧 -13 正对稻田水闸的桥已拆，不能按左右对称处理。
type River struct {
	ZMin              float64   `json:"z_min"`
	ZMax              float64   `json:"z_max"`
	CrossingsX        []float64 `json:"crossings_x"`
	CrossingHalfWidth float64   `json:"crossing_half_width"`
	CenterHalfWidth   float64   `json:"center_half_width"`
	BridgeZMin        float64   `json:"bridge_z_min"`
	BridgeZMax        float64   `json:"bridge_z_max"`
	Docks             []Dock    `json:"docks"`
}

type mapSpeeds struct {
	Walk float64 `json:"walk"`
	Run  float64 `json:"run"`
}

type mapTimings struct {
	MaxElapsedMS int64   `json:"max_elapsed_ms"`
	MaxSubstep   float64 `json:"max_substep"`
}

// Map 是一份不可变地图。Load 后只读使用，可被多个 goroutine 并发调用。
type Map struct {
	ID          string     `json:"id"`
	Version     uint32     `json:"version"`
	Source      string     `json:"source,omitempty"`
	Bounds      Bounds     `json:"bounds"`
	Spawn       Position   `json:"spawn"`
	Speeds      mapSpeeds  `json:"speeds"`
	Timings     mapTimings `json:"timings"`
	River       River      `json:"river"`
	Waters      []Water    `json:"waters,omitempty"`
	Boxes       []Box      `json:"boxes"`
	MarketBoxes []Box      `json:"market_boxes"`
}

// StepResult 是一次输入造成的位移摘要。
type StepResult struct {
	Moved   float64
	Blocked bool
	Reset   bool
}

// DefaultMap 返回内嵌的云溪镇地图。数据损坏属于构建错误，会返回 error。
func DefaultMap() (*Map, error) {
	return ParseMap(yunxiMapJSON)
}

// ParseMap 解析地图并预计算碰撞盒的三角函数。它不会信任外部输入。
func ParseMap(data []byte) (*Map, error) {
	var m Map
	if err := json.Unmarshal(data, &m); err != nil {
		return nil, fmt.Errorf("movement: decode map: %w", err)
	}
	if m.ID == "" || m.Version == 0 {
		return nil, errors.New("movement: map missing id/version")
	}
	if !finite(m.Spawn.X) || !finite(m.Spawn.Z) || !finite(m.Spawn.Angle) {
		return nil, errors.New("movement: map spawn not finite")
	}
	if m.Bounds.West >= m.Bounds.East || m.Bounds.North >= m.Bounds.South {
		return nil, errors.New("movement: invalid map bounds")
	}
	for i, w := range m.Waters {
		if !finite(w.X) || !finite(w.Z) || !finite(w.RX) || !finite(w.RZ) || w.RX <= 0 || w.RZ <= 0 {
			return nil, fmt.Errorf("movement: invalid water[%d]", i)
		}
	}
	if m.Speeds.Walk <= 0 || m.Speeds.Run < m.Speeds.Walk || m.Timings.MaxElapsedMS <= 0 || m.Timings.MaxSubstep <= 0 {
		return nil, errors.New("movement: invalid speeds/timings")
	}
	for i := range m.Boxes {
		if err := prepareBox(&m.Boxes[i]); err != nil {
			return nil, fmt.Errorf("movement: box[%d]: %w", i, err)
		}
	}
	for i := range m.MarketBoxes {
		if err := prepareBox(&m.MarketBoxes[i]); err != nil {
			return nil, fmt.Errorf("movement: market_box[%d]: %w", i, err)
		}
	}
	if !m.Pass(m.Spawn.X, m.Spawn.Z, SceneState{}) {
		return nil, errors.New("movement: spawn is not walkable")
	}
	return &m, nil
}

func prepareBox(b *Box) error {
	values := []float64{b.X, b.Z, b.HalfW, b.HalfD, b.Angle}
	for _, v := range values {
		if !finite(v) {
			return errors.New("non-finite collider value")
		}
	}
	if b.HalfW <= 0 || b.HalfD <= 0 {
		return errors.New("collider must have positive half extents")
	}
	b.cos, b.sin = math.Cos(b.Angle), math.Sin(b.Angle)
	return nil
}

func finite(v float64) bool { return !math.IsNaN(v) && !math.IsInf(v, 0) }

// SceneForQuest 从已经保存在服务端的任务节点推导地图机关。
// 与 Client/journey.js 的 finished() 相同：未知/已完成节点视为最后一步之后。
func SceneForQuest(quest string) SceneState {
	return SceneState{
		BridgeRepaired: finishedQuest(quest, "repair"),
		MarketOpen:     finishedQuest(quest, "open"),
	}
}

func finishedQuest(quest, id string) bool {
	cur, target := len(rules.Steps), -1
	for i := range rules.Steps {
		if rules.Steps[i].ID == quest {
			cur = i
		}
		if rules.Steps[i].ID == id {
			target = i
		}
	}
	return target >= 0 && cur > target
}

// InRiver 报告 (x,z) 是否被河水阻挡。它对应 Client/roads.js river(x,z,open,0)。
// 桥修好（BridgeRepaired）只打开中央 |x| < 0.7 的桥面，不会移除其它河道。
func (m *Map) inRiver(x, z float64, scene SceneState) bool {
	r := &m.River
	if !(z > r.ZMin && z < r.ZMax) {
		return false
	}
	ax := math.Abs(x)
	if ax < r.CenterHalfWidth {
		return !scene.BridgeRepaired && z > r.BridgeZMin && z < r.BridgeZMax
	}
	for _, c := range r.CrossingsX {
		if math.Abs(x-c) < r.CrossingHalfWidth {
			return false
		}
	}
	for _, d := range r.Docks {
		if x > d.XMin && x < d.XMax && z > d.ZMin && z < d.ZMax {
			return false
		}
	}
	return true
}

func boxHit(b *Box, x, z float64) bool {
	dx, dz := x-b.X, z-b.Z
	return math.Abs(dx*b.cos-dz*b.sin) < b.HalfW &&
		math.Abs(dx*b.sin+dz*b.cos) < b.HalfD
}

// inWater 报告 (x,z) 是否落在湖面椭圆内。与 Client/worldmap.js 的 inWater(x,z,0) 一致。
func (m *Map) inWater(x, z float64) bool {
	for i := range m.Waters {
		w := &m.Waters[i]
		u, v := (x-w.X)/w.RX, (z-w.Z)/w.RZ
		if u*u+v*v < 1 {
			return true
		}
	}
	return false
}

// Pass 是服务器唯一的可行走判断：有限坐标、地图边界、动态河道、建筑/树/摊位。
// 它不接受客户端的任何碰撞标志或位置。
func (m *Map) Pass(x, z float64, scene SceneState) bool {
	if !finite(x) || !finite(z) {
		return false
	}
	if x < m.Bounds.West || x > m.Bounds.East || z < m.Bounds.North || z > m.Bounds.South {
		return false
	}
	if m.inRiver(x, z, scene) {
		return false
	}
	if m.inWater(x, z) {
		return false
	}
	for i := range m.Boxes {
		if boxHit(&m.Boxes[i], x, z) {
			return false
		}
	}
	if scene.MarketOpen {
		for i := range m.MarketBoxes {
			if boxHit(&m.MarketBoxes[i], x, z) {
				return false
			}
		}
	}
	return true
}

// Sanitize 返回一个一定合法的权威位置：非法/卡进关闭后的机关时回到服务器固定出生点。
func (m *Map) Sanitize(pos Position, scene SceneState) (Position, bool) {
	if finite(pos.X) && finite(pos.Z) && finite(pos.Angle) && m.Pass(pos.X, pos.Z, scene) {
		return pos, false
	}
	return m.Spawn, true
}

// Step 在给定服务器结算时长内推进位置并处理碰撞。
//
// moveX/moveZ 是意图向量，不要求归一化：它们会按模长上限 1 缩放，所以斜向不会更快。
// 每个子步最多 max_substep（客户端为 0.095），先尝试整体，再分别沿两轴滑动；
// 与 roads.js 的 move() 一致。dtMS 超过地图上限会被截断，调用方还应保证
// “每个输入只结算一次”的幂等性。
func (m *Map) Step(pos Position, moveX, moveZ, dtMS float64, run bool, scene SceneState) (Position, StepResult) {
	if !finite(moveX) || !finite(moveZ) || !finite(dtMS) || !finite(pos.X) || !finite(pos.Z) || !finite(pos.Angle) {
		return pos, StepResult{}
	}
	if dtMS <= 0 {
		return pos, StepResult{}
	}
	if dtMS > float64(m.Timings.MaxElapsedMS) {
		dtMS = float64(m.Timings.MaxElapsedMS)
	}
	// 非法起点从服务器出生点重新开始，绝不在障碍物内部继续积分。
	reset := false
	if !m.Pass(pos.X, pos.Z, scene) {
		pos = m.Spawn
		reset = true
	}
	base := pos
	length := math.Hypot(moveX, moveZ)
	if length == 0 {
		return pos, StepResult{Reset: reset}
	}
	if length > 1 {
		moveX, moveZ = moveX/length, moveZ/length
	}
	speed := m.Speeds.Walk
	if run {
		speed = m.Speeds.Run
	}
	distance := speed * dtMS / 1000
	dx, dz := moveX*distance, moveZ*distance
	intended := math.Hypot(dx, dz)
	if intended == 0 {
		return pos, StepResult{}
	}
	n := int(math.Ceil(intended / m.Timings.MaxSubstep))
	if n < 1 {
		n = 1
	}
	sx, sz := dx/float64(n), dz/float64(n)
	for i := 0; i < n; i++ {
		if m.Pass(pos.X+sx, pos.Z+sz, scene) {
			pos.X += sx
			pos.Z += sz
			continue
		}
		if m.Pass(pos.X+sx, pos.Z, scene) {
			pos.X += sx
		}
		if m.Pass(pos.X, pos.Z+sz, scene) {
			pos.Z += sz
		}
	}
	moved := math.Hypot(pos.X-base.X, pos.Z-base.Z)
	if moved > 0.0001 {
		pos.Angle = math.Atan2(pos.X-base.X, pos.Z-base.Z)
	}
	return pos, StepResult{Moved: moved, Blocked: intended-moved > 1e-9, Reset: reset}
}
