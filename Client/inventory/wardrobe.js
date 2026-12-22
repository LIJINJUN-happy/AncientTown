import { items, shops } from "./catalog.js";

// 衣着是独立的“衣橱收藏”，不占行囊格。每个部位只有当前穿戴的一件生效。
export const outfitSlots = ["robe", "head", "feet"];
export const slotNames = { robe: "衣袍", head: "头饰", feet: "鞋履" };
export const statNames = {
  attack: "攻击",
  defense: "防御",
  hp: "气血",
  agility: "身法",
};
export const baseCombat = { attack: 8, defense: 2, hp: 100, agility: 5 };

const stat = (
  attack = 0,
  defense = 0,
  hp = 0,
  agility = 0,
  gather = 0,
  repair = 0,
  commission = 0,
) => ({
  attack,
  defense,
  hp,
  agility,
  gather,
  repair,
  commission,
});
const source = (kind, extra = {}) => ({ kind, ...extra });

// id、名称、部位、图标、品质、说明、属性、获取方式与主角外观配色。
// 首批衣着：日常装偏采集/经营，战装偏攻防；归雁套装的 3 件合计见 outfitStats。
const rows = [
  {
    id: 60001,
    name: "青布衫",
    slot: "robe",
    icon: "robe",
    grade: 0,
    desc: "诗落凝回镇时穿的旧衣。青布洗得发白，针脚却密实。",
    stats: stat(0, 1, 5, 0),
    source: source("initial"),
    look: { coat: "#3e6d76", hem: "#29454d", belt: "#8a4733" },
  },
  {
    id: 60002,
    name: "绣梅春衫",
    slot: "robe",
    icon: "springRobe",
    grade: 2,
    desc: "锦绣坊新裁的春衫，衣摆绣一枝白梅；走动时，袖口藏着微风。",
    stats: stat(0, 2, 10, 1, 1),
    source: source("shop", { shop: "silkShop", price: 180 }),
    look: { coat: "#c45f70", hem: "#5b3344", belt: "#2f6b6f" },
  },
  {
    id: 60003,
    name: "工匠围裳",
    slot: "robe",
    icon: "apron",
    grade: 1,
    desc: "耐脏耐磨的工匠围裳，腰间可插刻刀与木尺。",
    stats: stat(0, 2, 10, 0, 0, 5),
    source: source("craft", {
      shop: "silkShop",
      cash: 80,
      items: [
        [30001, 2],
        [30011, 1],
      ],
    }),
    look: { coat: "#8b6a4c", hem: "#4b392b", belt: "#3c6b63" },
  },
  {
    id: 60004,
    name: "藤甲猎装",
    slot: "robe",
    icon: "armor",
    grade: 2,
    desc: "老藤浸油编成，轻便坚韧，适合山野行走。",
    stats: stat(2, 5, 20, 2),
    source: source("craft", {
      shop: "smith",
      cash: 120,
      items: [
        [30002, 4],
        [30003, 2],
      ],
    }),
    look: { coat: "#7a6a3d", hem: "#463b25", belt: "#573d2d", armor: true },
  },
  {
    id: 60005,
    name: "归雁战甲",
    slot: "robe",
    icon: "warArmor",
    grade: 4,
    desc: "归雁纹札甲，胸前护心铜镜映着旧灯的光。",
    stats: stat(8, 8, 30, -1),
    source: source("craft", {
      shop: "smith",
      cash: 600,
      items: [
        [30003, 6],
        [30004, 2],
        [30011, 1],
      ],
    }),
    look: { coat: "#7e3433", hem: "#392d31", belt: "#b78a47", armor: true },
  },
  {
    id: 60006,
    name: "云溪管事袍",
    slot: "robe",
    icon: "officialRobe",
    grade: 3,
    desc: "云溪第一位女管事的常服，襟口绣归雁，腰间可悬铜印。",
    stats: stat(0, 2, 10, 1, 0, 0, 2),
    source: source("story", { text: "第一章 · 归雁灯会完成后获得" }),
    look: { coat: "#82354b", hem: "#3a2b3b", belt: "#c59a52", official: true },
  },
  {
    id: 60007,
    name: "玄色夜行衣",
    slot: "robe",
    icon: "nightRobe",
    grade: 3,
    desc: "玄色夜行衣，轻便无声；山匪清剿章节开放后可得。",
    stats: stat(4, 3, 15, 5),
    source: source("later", { text: "山匪清剿章节（尚未开放）" }),
    look: { coat: "#303649", hem: "#1b1f2d", belt: "#757b96" },
  },
  {
    id: 60011,
    name: "素布头巾",
    slot: "head",
    icon: "clothHat",
    grade: 0,
    desc: "素布包头，挡尘也挡山风。",
    stats: stat(0, 1, 5, 0),
    source: source("initial"),
    look: { head: "cloth" },
  },
  {
    id: 60012,
    name: "梅枝木簪",
    slot: "head",
    icon: "hairpin",
    grade: 1,
    desc: "梅枝削成的木簪，簪头雕着一朵小小的白梅。",
    stats: stat(0, 0, 5, 1),
    source: source("shop", { shop: "silkShop", price: 60 }),
    look: { head: "wood" },
  },
  {
    id: 60013,
    name: "归雁金冠",
    slot: "head",
    icon: "crown",
    grade: 3,
    desc: "归雁金冠，与归雁战甲、踏云战靴配成一套。",
    stats: stat(2, 1, 10, 1),
    source: source("shop", { shop: "silkShop", price: 260 }),
    look: { head: "gold" },
  },
  {
    id: 60021,
    name: "布鞋",
    slot: "feet",
    icon: "clothShoes",
    grade: 0,
    desc: "千层底布鞋，走惯石板路。",
    stats: stat(0, 0, 0, 1),
    source: source("initial"),
    look: { shoe: "#40333a", sole: "#ae8d65" },
  },
  {
    id: 60022,
    name: "工匠靴",
    slot: "feet",
    icon: "boots",
    grade: 1,
    desc: "结实的工匠靴，鞋头包着薄铁片。",
    stats: stat(0, 1, 0, 1),
    source: source("shop", { shop: "smith", price: 90 }),
    look: { shoe: "#5b4033", sole: "#c5a06c" },
  },
  {
    id: 60023,
    name: "踏云战靴",
    slot: "feet",
    icon: "warBoots",
    grade: 3,
    desc: "踏云战靴，靴筒织着流云纹，轻便稳当。",
    stats: stat(0, 2, 0, 2),
    source: source("shop", { shop: "smith", price: 240 }),
    look: { shoe: "#2f3d52", sole: "#c6a55b" },
  },
];

export const outfits = new Map(rows.map((o) => [o.id, o]));
export const outfitList = rows;
export const initialCloset = [60001, 60011, 60021];
export const outfitSets = [
  {
    name: "归雁",
    ids: [60005, 60013, 60023],
    tiers: [
      { count: 2, stats: { attack: 2 } },
      { count: 3, stats: { hp: 20 } },
    ],
  },
];

export function freshOutfit() {
  return { robe: 60001, head: 60011, feet: 60021 };
}

export function outfitName(id) {
  return outfits.get(+id)?.name || "";
}

// 旧档没有衣橱字段时补上初始三件；有字段则清理未知 ID、错部位与未解锁衣着。
export function restoreWardrobe(hero) {
  let closet = Array.isArray(hero.closet)
    ? hero.closet.filter((id) => Number.isInteger(id) && outfits.has(id))
    : [];
  closet = [...new Set([...initialCloset, ...closet])];
  if (hero.quest === "end" && !closet.includes(60006)) closet.push(60006);
  hero.closet = closet;
  if (hero.outfit && typeof hero.outfit === "object") {
    const next = { robe: 0, head: 0, feet: 0 };
    for (const slot of outfitSlots) {
      const id = Number(hero.outfit[slot]);
      if (closet.includes(id) && outfits.get(id)?.slot === slot)
        next[slot] = id;
    }
    hero.outfit = next;
  } else {
    hero.outfit = freshOutfit();
  }
  return hero;
}

export function unlockOutfit(hero, id) {
  if (!outfits.has(+id)) return false;
  if (!Array.isArray(hero.closet)) hero.closet = [...initialCloset];
  if (hero.closet.includes(+id)) return false;
  hero.closet.push(+id);
  return true;
}

// 返回当前穿戴的全部属性（不含基础战斗四维）；套装效果也在这里合并。
export function outfitStats(hero) {
  const total = stat();
  const worn = hero?.outfit || {};
  for (const slot of outfitSlots) {
    const o = outfits.get(+worn[slot]);
    if (!o || o.slot !== slot) continue;
    for (const key of Object.keys(total)) total[key] += o.stats[key] || 0;
  }
  for (const set of outfitSets) {
    const count = set.ids.filter((id) =>
      Object.values(worn).includes(id),
    ).length;
    for (const tier of set.tiers)
      if (count >= tier.count)
        for (const [key, n] of Object.entries(tier.stats)) total[key] += n;
  }
  return total;
}

export function combatStats(hero) {
  const s = outfitStats(hero);
  return {
    attack: baseCombat.attack + s.attack,
    defense: baseCombat.defense + s.defense,
    hp: baseCombat.hp + s.hp,
    agility: baseCombat.agility + s.agility,
  };
}

export function powerOf(hero) {
  const s = combatStats(hero);
  return Math.round(s.attack * 10 + s.defense * 8 + s.hp * 0.5 + s.agility * 5);
}

export function setCount(hero, name = "归雁") {
  const set = outfitSets.find((x) => x.name === name);
  if (!set) return 0;
  const worn = Object.values(hero?.outfit || {});
  return set.ids.filter((id) => worn.includes(id)).length;
}

export function dailyText(statObj) {
  const parts = [];
  if (statObj.gather) parts.push("采集产量 +" + statObj.gather);
  if (statObj.repair) parts.push("修缮铜钱 -" + statObj.repair + "%");
  if (statObj.commission)
    parts.push("乡里委托私钱 +" + statObj.commission + " 文");
  return parts.join(" · ");
}

function addLedger(hero, msg) {
  hero.bag.ledger.push(msg);
  hero.bag.ledger = hero.bag.ledger.slice(-40);
  return msg;
}

function removeGoods(hero, id, n) {
  const b = hero.bag,
    next = (b.goods[id] || 0) - n;
  if (next > 0) b.goods[id] = next;
  else {
    delete b.goods[id];
    b.unread = b.unread.filter((v) => v !== id);
  }
}

function near(hero, at) {
  return Math.hypot(hero.x - at[0], hero.z - at[1]) <= 1.32;
}

export function equip(hero, id) {
  const o = outfits.get(+id);
  if (!o) return "没有这件衣着";
  if (!hero.closet?.includes(o.id)) return "尚未获得这件衣着";
  if (hero.outfit[o.slot] === o.id) return "已经穿着这件衣着";
  hero.outfit[o.slot] = o.id;
  return addLedger(hero, "换上 " + o.name + " · 战力 " + powerOf(hero));
}

export function unequip(hero, slot) {
  const o = outfits.get(hero.outfit?.[slot]);
  if (!outfitSlots.includes(slot) || !o) return "这个部位没有穿衣着";
  hero.outfit[slot] = 0;
  return addLedger(hero, "卸下 " + o.name + " · 战力 " + powerOf(hero));
}

export function buyOutfit(s, id) {
  const hero = s.hero,
    o = outfits.get(+id);
  if (!o) return "没有这件衣着";
  if (o.source.kind !== "shop") return "这件衣着不出售";
  if (hero.closet.includes(o.id)) return "已经拥有这件衣着";
  const shop = shops[o.source.shop];
  if (!shop || !near(hero, shop.at)) return "请先到" + (shop?.name || "店");
  if (hero.coins < o.source.price) return "私钱不足";
  hero.coins -= o.source.price;
  hero.closet.push(o.id);
  return addLedger(
    hero,
    shop.name + " · 购入" + o.name + " · 私钱 -" + o.source.price + " 文",
  );
}

export function craftOutfit(s, id) {
  const hero = s.hero,
    o = outfits.get(+id);
  if (!o) return "没有这件衣着";
  if (o.source.kind !== "craft") return "这件衣着不能制作";
  if (hero.closet.includes(o.id)) return "已经拥有这件衣着";
  const shop = shops[o.source.shop];
  if (!shop || !near(hero, shop.at)) return "请先到" + (shop?.name || "店");
  const src = o.source;
  if (hero.coins < src.cash) return "私钱不足";
  for (const [itemId, n] of src.items)
    if ((hero.bag.goods[itemId] || 0) < n)
      return "材料不足：" + (items.get(itemId)?.name || itemId);
  hero.coins -= src.cash;
  for (const [itemId, n] of src.items) removeGoods(hero, itemId, n);
  hero.closet.push(o.id);
  return addLedger(
    hero,
    "制成衣着「" +
      o.name +
      "」" +
      (src.cash ? " · 私钱 -" + src.cash + " 文" : ""),
  );
}

export function sourceText(o) {
  const src = o.source;
  if (src.kind === "initial") return "初始衣着";
  if (src.kind === "shop")
    return (shops[src.shop]?.name || "商铺") + " 有售 · " + src.price + " 文";
  if (src.kind === "craft") return (shops[src.shop]?.name || "工坊") + " 制作";
  return src.text || "后续章节开放";
}

// 供行囊界面核对裁衣/购买条件。
export function outfitRequirement(s, id) {
  const o = outfits.get(+id),
    hero = s.hero;
  if (!o) return "";
  const src = o.source;
  if (src.kind === "shop") {
    const shop = shops[src.shop];
    return (
      (shop?.name || "商铺") +
      " · " +
      src.price +
      " 文" +
      (near(hero, shop.at) ? "（已到店）" : "（需前往）")
    );
  }
  if (src.kind === "craft") {
    const shop = shops[src.shop];
    const parts = src.items.map(
      ([iid, n]) =>
        (items.get(iid)?.name || iid) +
        " ×" +
        n +
        "（有 " +
        (hero.bag.goods[iid] || 0) +
        "）",
    );
    if (src.cash) parts.push("私钱 " + src.cash + " 文");
    return (
      (shop?.name || "工坊") +
      " · " +
      parts.join(" · ") +
      (near(hero, shop.at) ? "" : "（需前往）")
    );
  }
  return src.text || "";
}

export function canAffordOutfit(s, id) {
  const o = outfits.get(+id),
    hero = s.hero;
  if (!o) return false;
  if (o.source.kind === "shop") return hero.coins >= o.source.price;
  if (o.source.kind === "craft") {
    if (hero.coins < o.source.cash) return false;
    return o.source.items.every(([iid, n]) => (hero.bag.goods[iid] || 0) >= n);
  }
  return false;
}
