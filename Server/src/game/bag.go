package game

import (
	"math"
	"sort"
	"strings"
)

// FreshBag 对应客户端 economy.js 的 freshBag()。
func FreshBag() Bag {
	return Bag{
		Capacity: 40,
		Goods: map[int]int{
			20001: 3, // 白面馒头
			20004: 1, // 桂花糕
			20007: 2, // 粗制药散
			30001: 3, // 松木
			30008: 5, // 稻米
		},
		Waiting: map[int]int{},
		Unread:  []int{},
		Harvest: map[string]int{},
		Ledger:  []string{},
	}
}

// Slots 返回行囊已占用的格数：每格按物品的堆叠上限计算。
func (b *Bag) Slots() int {
	sum := 0
	for id, n := range b.Goods {
		if n <= 0 {
			continue
		}
		limit := 1
		if it, ok := ItemByID(id); ok && it.Limit > 0 {
			limit = it.Limit
		}
		sum += (n + limit - 1) / limit
	}
	return sum
}

// Room 返回行囊对指定物品还能容纳的件数（对应 economy.js room）。
func (b *Bag) Room(id int) int {
	it, ok := ItemByID(id)
	if !ok || it.Limit <= 0 {
		return 0
	}
	return (b.Capacity-b.Slots())*it.Limit + ((it.Limit - (b.Goods[id] % it.Limit)) % it.Limit)
}

// change 增减物品并维护未读标记，对应 economy.js 的 change。
func change(b *Bag, id, n int) {
	next := b.Goods[id] + n
	if next != 0 {
		b.Goods[id] = next
	} else {
		delete(b.Goods, id)
		out := b.Unread[:0]
		for _, v := range b.Unread {
			if v != id {
				out = append(out, v)
			}
		}
		b.Unread = out
	}
	if n > 0 && !containsInt(b.Unread, id) {
		b.Unread = append(b.Unread, id)
	}
}

// logBag 追加一行随身账簿并保留最近 40 笔。
func logBag(h *Hero, msg string) string {
	h.Bag.Ledger = append(h.Bag.Ledger, msg)
	h.Bag.Ledger = trimLast(h.Bag.Ledger, 40)
	return msg
}

// Grant 发放奖励。物品超出格位时进入 waiting 待领队列；铜钱和功勋立即到账。
// 文案与客户端 economy.js grant 保持一致，并写入随身账簿。
func Grant(h *Hero, source string, drops []Drop, merit, coins int) string {
	bag := &h.Bag
	lines := make([]string, 0, len(drops)+2)
	if coins != 0 {
		h.Coins += coins
		lines = append(lines, "私钱 +"+itoa(coins)+" 文")
	}
	if merit != 0 {
		bag.Merit += merit
		lines = append(lines, "功勋 +"+itoa(merit))
	}
	for _, d := range drops {
		it, ok := ItemByID(d.ID)
		name := itoa(d.ID)
		if ok {
			name = it.Name
		}
		fits := minInt(bag.Room(d.ID), d.N)
		if fits > 0 {
			change(bag, d.ID, fits)
		}
		if fits < d.N {
			bag.Waiting[d.ID] += d.N - fits
		}
		line := name + " ×" + itoa(d.N)
		if fits < d.N {
			line += "（待领 " + itoa(d.N-fits) + "）"
		}
		lines = append(lines, line)
	}
	return logBag(h, source+" · "+strings.Join(lines, " · "))
}

// Claim 从待领队列领取能放进当前行囊的物品。返回补领总数与提示文案。
// 为了让同一份存档在不同进程/重启后得到一致结果，按物品 ID 升序依次尝试。
// （客户端用 JS 对象的插入顺序，正常游玩两者结果一致；极端满格时可能领取顺序不同。）
func (h *Hero) Claim() (int, string) {
	bag := &h.Bag
	ids := make([]int, 0, len(bag.Waiting))
	for id, total := range bag.Waiting {
		if total > 0 {
			ids = append(ids, id)
		}
	}
	sort.Ints(ids)
	n := 0
	for _, id := range ids {
		total := bag.Waiting[id]
		fits := minInt(total, bag.Room(id))
		if fits <= 0 {
			continue
		}
		change(bag, id, fits)
		n += fits
		if total == fits {
			delete(bag.Waiting, id)
		} else {
			bag.Waiting[id] = total - fits
		}
	}
	if n == 0 {
		return 0, "请先腾出行囊空间"
	}
	return n, logBag(h, "补领物品 ×"+itoa(n))
}

// Nearby 报告诗落凝是否站在某个店铺/采集点的交互半径内（客户端 reach=1.32）。
func Nearby(h *Hero, key string) bool {
	x, z, ok := LocationAt(key)
	if !ok {
		return false
	}
	return distanceBetween(h.X, h.Z, x, z) <= Reach
}

// YieldAt 计算某采集点本次的产出：竹篮 +1、对应工具 +2（芦湾鱼竿 +3）、
// 另加一次性采集加成 extra。只有第一项掉落享受加成。
func YieldAt(h *Hero, key string) []Drop {
	src, ok := Sources[key]
	if !ok {
		return nil
	}
	g := h.Bag.Goods
	bonus := 0
	if g[50005] > 0 {
		bonus++
	}
	if src.Tool != 0 && g[src.Tool] > 0 {
		if key == "lake" {
			bonus += 3
		} else {
			bonus += 2
		}
	}
	bonus += h.Bag.Extra
	bonus += OutfitStatsFor(h).Gather
	out := make([]Drop, len(src.Drops))
	for i, d := range src.Drops {
		if i == 0 {
			d.N += bonus
		}
		out[i] = d
	}
	return out
}

// Gather 执行个人采集：每日每点一次，收入诗落凝行囊，不动镇库。
func (s *State) Gather(key string) (string, error) {
	src, ok := Sources[key]
	if !ok || !Nearby(&s.Hero, key) {
		return "", ruleErr("请先走到采集点")
	}
	b := &s.Hero.Bag
	if day, harvested := b.Harvest[key]; harvested && day == s.Day {
		return "", ruleErr("今天已采过，明日再来")
	}
	result := Grant(&s.Hero, src.Name, YieldAt(&s.Hero, key), 0, 0)
	b.Harvest[key] = s.Day
	b.Extra = 0
	return result, nil
}

// Trade 在指定商铺买入或卖出物品。买入需要私钱与格位，卖出的价格是标价的一半向下取整。
func (h *Hero) Trade(key, side string, id, n int) (string, error) {
	shop, ok := Shops[key]
	if !ok || shop.Stock == nil || !Nearby(h, key) {
		return "", ruleErr("请先到店")
	}
	it, itemOK := ItemByID(id)
	if !validCount(n) || !itemOK || (side != "buy" && side != "sell") {
		return "", ruleErr("无法交易")
	}
	buy := side == "buy"
	if !containsInt(shop.Stock, id) && (buy || !shop.All) {
		return "", ruleErr("本店不经营此物")
	}
	unit := it.Price
	if !buy {
		unit /= 2
	}
	if unit > 0 && n > math.MaxInt/unit {
		return "", ruleErr("数量有误")
	}
	cost := unit * n
	b := &h.Bag
	if buy {
		if h.Coins < cost {
			return "", ruleErr("私钱不足")
		}
		if n > b.Room(id) {
			return "", ruleErr("行囊空间不足")
		}
	} else if b.Goods[id] < n {
		return "", ruleErr("持有数量不足")
	}
	delta := n
	if !buy {
		delta = -n
	}
	change(b, id, delta)
	if buy {
		h.Coins -= cost
	} else {
		h.Coins += cost
	}
	sign := "-"
	verb := "购入"
	if !buy {
		sign = "+"
		verb = "出售"
	}
	return logBag(h, shop.Name+" · "+verb+it.Name+" ×"+itoa(n)+" · 私钱 "+sign+itoa(cost)+" 文"), nil
}

// moneyRef 返回货币字段的指针和中文名；不是货币时 ok=false。
func moneyRef(h *Hero, key string) (amount *int, label string, ok bool) {
	switch key {
	case "coins":
		return &h.Coins, "铜钱", true
	case "silver":
		return &h.Bag.Silver, "银两", true
	case "merit":
		return &h.Bag.Merit, "功勋", true
	}
	return nil, MoneyLabel(key), false
}

// Exchange 在钱庄按固定报价兑换。index 是 Offers 的下标，n ∈ [1, 999]。
func (h *Hero) Exchange(index, n int) (string, error) {
	b := &h.Bag
	if !Nearby(h, "bank") || index < 0 || index >= len(Offers) || !validCount(n) || n > 999 {
		return "", ruleErr("无法兑换")
	}
	o := Offers[index]
	fromLabel, toLabel := MoneyLabel(o.From), MoneyLabel(o.To)
	need := o.FromAmount * n
	if fromPtr, _, isMoney := moneyRef(h, o.From); isMoney {
		if *fromPtr < need {
			return "", ruleErr(fromLabel + "不足")
		}
	} else if fromID, ok := parseInt(o.From); ok {
		if b.Goods[fromID] < need {
			return "", ruleErr(fromLabel + "不足")
		}
	} else {
		return "", ruleErr("无法兑换")
	}
	gain := o.ToAmount * n
	if toID, ok := parseInt(o.To); ok {
		if b.Room(toID) < gain {
			return "", ruleErr("行囊空间不足")
		}
		change(b, toID, gain)
	} else if toPtr, _, isMoney := moneyRef(h, o.To); isMoney {
		*toPtr += gain
	} else {
		return "", ruleErr("无法兑换")
	}
	if fromPtr, _, isMoney := moneyRef(h, o.From); isMoney {
		*fromPtr -= need
	} else if fromID, ok := parseInt(o.From); ok {
		change(b, fromID, -need)
	}
	return logBag(h, "钱庄 · "+fromLabel+" -"+itoa(need)+" · "+toLabel+" +"+itoa(gain)), nil
}

// addTownField 把物品兑换成镇库资源。
func addTownField(s *State, key string, n int) bool {
	switch key {
	case "wood":
		s.Wood += n
	case "ore":
		s.Ore += n
	case "herbs":
		s.Herbs += n
	case "rice":
		s.Rice += n
	case "tea":
		s.Tea += n
	case "cash":
		s.Cash += n
	case "mood":
		s.Mood = minInt(100, s.Mood+n)
	default:
		return false
	}
	return true
}

// UseItem 使用或捐赠一件物品。所有效果与原客户端 economy.js use 一致。
func (s *State) UseItem(id int) (string, error) {
	it, ok := ItemByID(id)
	b := &s.Hero.Bag
	if !ok || b.Goods[id] <= 0 || it.Effect == "" {
		return "", ruleErr("不可使用")
	}
	switch it.Effect {
	case "expand":
		if b.Capacity >= 100 {
			return "", ruleErr("已达到 100 格上限")
		}
		b.Capacity = minInt(100, b.Capacity+it.Value)
	case "donate":
		if !addTownField(s, it.ValueStr, 1) {
			return "", ruleErr("不可使用")
		}
		b.Merit++
	case "bond":
		if it.Value < 0 || it.Value >= len(s.Hero.Bonds) {
			return "", ruleErr("不可使用")
		}
		s.Hero.Bonds[it.Value] += 3
	case "yield":
		if b.Extra != 0 {
			return "", ruleErr("已有采集加成，采集后再用")
		}
		b.Extra = it.Value
	case "speed":
		b.Boost += float64(it.Value)
	case "mood":
		if s.Mood >= 100 {
			return "", ruleErr("民心已满")
		}
		s.Mood = minInt(100, s.Mood+it.Value)
	default:
		return "", ruleErr("不可使用")
	}
	change(b, id, -1)
	prefix := "使用"
	desc := it.Desc
	if it.Effect == "donate" {
		prefix = "捐赠"
		desc = "镇库 +1，功勋 +1"
	}
	return logBag(&s.Hero, prefix+it.Name+" · "+desc), nil
}
