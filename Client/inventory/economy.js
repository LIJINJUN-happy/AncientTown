import { items, shops, sources, locations, offers, money } from "./catalog.js";
import { outfitStats } from "./wardrobe.js";
const valid = (n) => Number.isSafeInteger(n) && n > 0;
const count = (n) => (valid(n) ? n : 0);
const clean = (table) =>
  Object.fromEntries(
    Object.entries(table ?? {}).filter(
      ([key, n]) => items.has(+key) && valid(n),
    ),
  );
export function freshBag() {
  return {
    silver: 0,
    // 旧档的功勋字段只用于迁移；读取时会并入诗落凝的威望并清零。
    merit: 0,
    capacity: 40,
    goods: { 20001: 3, 20004: 1, 20007: 2, 30001: 3, 30008: 5 },
    waiting: {},
    unread: [],
    harvest: {},
    ledger: [],
    boost: 0,
    extra: 0,
  };
}
export function restoreBag(p) {
  const bag = p.bag;
  p.coins = count(p.coins);
  if (!bag || !bag.goods) {
    p.bag = freshBag();
    return;
  }
  const restored = {
    ...freshBag(),
    goods: clean(bag.goods),
    waiting: clean(bag.waiting),
  };
  for (const key of ["silver", "merit", "extra"])
    restored[key] = count(bag[key]);
  restored.boost = Number.isFinite(bag.boost) ? Math.max(0, bag.boost) : 0;
  restored.capacity = Math.min(100, Math.max(40, count(bag.capacity)));
  restored.harvest = Object.fromEntries(
    Object.entries(bag.harvest ?? {}).filter(
      ([id, d]) => Object.hasOwn(sources, id) && Number.isInteger(d),
    ),
  );
  if (Array.isArray(bag.unread))
    restored.unread = bag.unread.filter((id) => restored.goods[id]);
  if (Array.isArray(bag.ledger))
    restored.ledger = bag.ledger
      .filter((v) => typeof v === "string")
      .slice(-40);
  // 旧档的「功勋」不再是一种独立货币：1 点补进 1 点个人威望，之后恒为 0。
  if (restored.merit) {
    p.fame =
      (Number.isInteger(p.fame) && p.fame >= 0 ? p.fame : 0) + restored.merit;
    restored.merit = 0;
  }
  p.bag = restored;
}
export function slots(bag) {
  return Object.entries(bag.goods).reduce(
    (sum, [id, n]) => sum + Math.ceil(n / items.get(+id).limit),
    0,
  );
}
export function room(bag, id) {
  const limit = items.get(id).limit;
  return (
    (bag.capacity - slots(bag)) * limit +
    ((limit - ((bag.goods[id] || 0) % limit)) % limit)
  );
}
function change(bag, id, n) {
  const next = (bag.goods[id] || 0) + n;
  if (next) bag.goods[id] = next;
  else {
    delete bag.goods[id];
    bag.unread = bag.unread.filter((v) => v !== id);
  }
  if (n > 0 && !bag.unread.includes(id)) bag.unread.push(id);
}
export function log(p, msg) {
  p.bag.ledger.push(msg);
  p.bag.ledger = p.bag.ledger.slice(-40);
  return msg;
}
// Rewards overflow to a separate collection queue. Purchases never overflow.
export function grant(p, source, drops, fame = 0, coins = 0) {
  const bag = p.bag,
    lines = [];
  if (coins) {
    p.coins += coins;
    lines.push("私钱 +" + coins + " 文");
  }
  if (fame) {
    p.fame += fame;
    lines.push("威望 +" + fame);
  }
  for (const [id, n] of drops) {
    const fits = Math.min(room(bag, id), n);
    if (fits) change(bag, id, fits);
    if (fits < n) bag.waiting[id] = (bag.waiting[id] || 0) + n - fits;
    lines.push(
      items.get(id).name +
        " ×" +
        n +
        (fits < n ? "（待领 " + (n - fits) + "）" : ""),
    );
  }
  return log(p, source + " · " + lines.join(" · "));
}
export function claim(p) {
  let n = 0;
  for (const [id, total] of Object.entries(p.bag.waiting)) {
    const fits = Math.min(total, room(p.bag, +id));
    if (!fits) continue;
    change(p.bag, +id, fits);
    n += fits;
    if (total === fits) delete p.bag.waiting[id];
    else p.bag.waiting[id] -= fits;
  }
  return n ? log(p, "补领物品 ×" + n) : "请先腾出行囊空间";
}
export const nearby = (p, key) => {
  const at = locations[key]?.at;
  return !!at && Math.hypot(p.x - at[0], p.z - at[1]) <= 1.32;
};
export function yieldAt(p, key) {
  const source = sources[key],
    g = p.bag.goods;
  const bonus =
    (g[50005] ? 1 : 0) +
    (source.tool && g[source.tool] ? (key === "lake" ? 3 : 2) : 0) +
    p.bag.extra +
    outfitStats(p).gather;
  return source.drops.map(([id, n], i) => [id, n + (i === 0 ? bonus : 0)]);
}
export function gather(s, key) {
  const p = s.hero,
    b = p.bag;
  if (!Object.hasOwn(sources, key) || !nearby(p, key)) return "请先走到采集点";
  if (b.harvest[key] === s.day) return "今天已采过，明日再来";
  const result = grant(p, sources[key].name, yieldAt(p, key));
  b.harvest[key] = s.day;
  b.extra = 0;
  return result;
}
export function trade(p, key, side, id, n) {
  const shop = shops[key],
    item = items.get(id),
    b = p.bag;
  if (!shop?.stock || !nearby(p, key)) return "请先到店";
  if (!valid(n) || !item || !["buy", "sell"].includes(side)) return "无法交易";
  const buy = side === "buy";
  if (!shop.stock.includes(id) && (buy || !shop.all)) return "本店不经营此物";
  const cost = (buy ? item.price : Math.floor(item.price / 2)) * n;
  if (!Number.isSafeInteger(cost)) return "数量有误";
  if (buy) {
    if (p.coins < cost) return "私钱不足";
    if (n > room(b, id)) return "行囊空间不足";
  } else if ((b.goods[id] || 0) < n) return "持有数量不足";
  change(b, id, buy ? n : -n);
  p.coins += buy ? -cost : cost;
  return log(
    p,
    shop.name +
      " · " +
      (buy ? "购入" : "出售") +
      item.name +
      " ×" +
      n +
      " · 私钱 " +
      (buy ? "-" : "+") +
      cost +
      " 文",
  );
}
export function exchange(p, index, n) {
  const offer = offers[index],
    b = p.bag;
  if (!nearby(p, "bank") || !offer || !valid(n) || n > 999) return "无法兑换";
  const [from, a, to, z] = offer,
    src = from === "coins" ? p : b;
  const label = (k) => money.find((m) => m[0] === k)?.[1] || items.get(k).name;
  if (src[from] < a * n) return label(from) + "不足";
  if (items.has(to)) {
    if (room(b, to) < z * n) return "行囊空间不足";
    change(b, to, z * n);
  } else (to === "coins" ? p : b)[to] += z * n;
  src[from] -= a * n;
  return log(
    p,
    "钱庄 · " + label(from) + " -" + a * n + " · " + label(to) + " +" + z * n,
  );
}
export function use(s, id) {
  const p = s.hero,
    b = p.bag,
    item = items.get(id);
  if (!item || !b.goods[id] || !item.effect) return "不可使用";
  const { effect, value } = item;
  switch (effect) {
    case "expand":
      if (b.capacity >= 100) return "已达到 100 格上限";
      b.capacity = Math.min(100, b.capacity + value);
      break;
    case "donate":
      s[value]++;
      p.fame++;
      break;
    case "bond":
      p.bonds[value] += 3;
      break;
    case "yield":
      if (b.extra) return "已有采集加成，采集后再用";
      b.extra = value;
      break;
    case "speed":
      b.boost += value;
      break;
    case "mood":
      if (s.mood >= 100) return "民心已满";
      s.mood = Math.min(100, s.mood + value);
      break;
    default:
      return "不可使用";
  }
  change(b, id, -1);
  return log(
    p,
    (effect === "donate" ? "捐赠" : "使用") +
      item.name +
      " · " +
      (effect === "donate" ? "镇库 +1，威望 +1" : item.desc),
  );
}
