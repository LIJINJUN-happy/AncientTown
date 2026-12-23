import { items, shops } from "./catalog.js";

// 衣着是独立的“衣橱收藏”，不占行囊格。每个部位只有当前穿戴的一件生效。
export const outfitSlots = ["robe", "head", "feet"];
export const slotNames = { robe: "衣袍", head: "头饰", feet: "鞋履" };
export const outfitRegionLabels = Object.freeze({
  yunxi: "云溪",
  qinglan: "青岚",
  linjiang: "临江",
});
// 邻镇的衣饰不占云溪商铺坐标表，只在对应屋内的柜台出售。
export const regionalOutfitChannels = Object.freeze({
  qinglan: {
    name: "青岚织坊",
    page: "qinglan.html",
    interior: "qinglanWeavingShop",
  },
  linjiang: { name: "湖东绣坊", page: "linjiang.html", interior: "hudongXiu" },
});
export function outfitRegion(o) {
  return o?.source?.region || "yunxi";
}
export function outfitRegionName(o) {
  return outfitRegionLabels[outfitRegion(o)] || "";
}
export function outfitChannelName(o) {
  const region = outfitRegion(o);
  if (region !== "yunxi") return regionalOutfitChannels[region]?.name || "";
  return shops[o?.source?.shop]?.name || "";
}
const stat = (gather = 0, repair = 0, commission = 0) => ({
  gather,
  repair,
  commission,
});
const source = (kind, extra = {}) => ({ kind, ...extra });

// id、名称、部位、图标、品质、说明、日常加成、获取方式与主角外观配色。
// 衣着没有战斗或其他数值对抗：只有少数具有采集、修缮或委托私钱加成。
const rows = [
  {
    id: 60001,
    name: "青布衫",
    slot: "robe",
    icon: "robe",
    grade: 0,
    desc: "诗落凝回镇时穿的旧衣。青布洗得发白，针脚却密实。",
    stats: stat(),
    source: source("initial"),
    look: { coat: "#789573", hem: "#4e6652", belt: "#a76047", gear: "pouch" },
  },
  {
    id: 60002,
    name: "绣梅春衫",
    slot: "robe",
    icon: "springRobe",
    grade: 2,
    desc: "锦绣坊新裁的春衫，衣摆绣一枝白梅；走动时，袖口藏着微风。",
    stats: stat(1),
    source: source("shop", { shop: "silkShop", price: 180 }),
    look: { coat: "#c45f70", hem: "#5b3344", belt: "#2f6b6f", gear: "sachet" },
  },
  {
    id: 60003,
    name: "工匠围裳",
    slot: "robe",
    icon: "apron",
    grade: 1,
    desc: "耐脏耐磨的工匠围裳，腰间可插刻刀与木尺。",
    stats: stat(0, 5),
    source: source("craft", {
      shop: "silkShop",
      cash: 80,
      items: [
        [30001, 2],
        [30011, 1],
      ],
    }),
    look: { coat: "#8b6a4c", hem: "#4b392b", belt: "#3c6b63", gear: "tools" },
  },
  {
    id: 60004,
    name: "青藤行装",
    slot: "robe",
    icon: "armor",
    grade: 2,
    desc: "老藤浸油编成的行装，轻便坚韧，适合山野行走。",
    stats: stat(),
    source: source("craft", {
      shop: "smith",
      cash: 120,
      items: [
        [30002, 4],
        [30003, 2],
      ],
    }),
    look: {
      coat: "#7a6a3d",
      hem: "#463b25",
      belt: "#573d2d",
      armor: true,
      gear: "roll",
    },
  },
  {
    id: 60005,
    name: "归雁礼服",
    slot: "robe",
    icon: "warArmor",
    grade: 4,
    desc: "暗红底色的归雁礼服，胸前嵌一面铜镜，映着旧灯的光。",
    stats: stat(),
    source: source("craft", {
      shop: "smith",
      cash: 600,
      items: [
        [30003, 6],
        [30004, 2],
        [30011, 1],
      ],
    }),
    look: {
      coat: "#7e3433",
      hem: "#392d31",
      belt: "#b78a47",
      armor: true,
      gear: "none",
    },
  },
  {
    id: 60006,
    name: "归雁郡主袍",
    slot: "robe",
    icon: "officialRobe",
    grade: 3,
    desc: "昭宁郡主归雁灯会受封时穿的礼服，襟口绣归雁，腰间可悬郡主印。",
    stats: stat(0, 0, 2),
    source: source("story", { text: "卷一 · 归雁灯会·实封后获得" }),
    look: {
      coat: "#82354b",
      hem: "#3a2b3b",
      belt: "#c59a52",
      official: true,
      gear: "none",
    },
  },
  {
    id: 60008,
    name: "杏花小袄",
    slot: "robe",
    icon: "apricotRobe",
    grade: 2,
    desc: "杏子色的春袄，领边与裙角绣着杏花，腰间束一条青玉色带。",
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 260 }),
    look: {
      coat: "#d68f6b",
      hem: "#98584a",
      belt: "#4d776b",
      gear: "sachet",
    },
  },
  {
    id: 60009,
    name: "月白襦裙",
    slot: "robe",
    icon: "moonRobe",
    grade: 2,
    desc: "月白襦裙衬着青灰裙缘，腰间系一根梅红丝绦，素净里带一点暖色。",
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 300 }),
    look: {
      coat: "#cdd9d0",
      hem: "#72877f",
      belt: "#9d4e63",
      gear: "none",
    },
  },
  {
    id: 60010,
    name: "临江烟雨裙",
    slot: "robe",
    icon: "linjiangRobe",
    grade: 2,
    desc: "烟蓝的裙身像临江水雾，裙缘沉作深青，腰间束一条暖金细带。",
    stats: stat(),
    source: source("shop", {
      shop: "hudongXiu",
      region: "linjiang",
      price: 320,
    }),
    look: {
      coat: "#567b87",
      hem: "#314b58",
      belt: "#c29360",
      gear: "none",
    },
  },
  {
    id: 60011,
    name: "素布头巾",
    slot: "head",
    icon: "clothHat",
    grade: 0,
    desc: "素布包头，挡尘也挡山风。",
    stats: stat(),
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
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 60 }),
    look: { head: "wood" },
  },
  {
    id: 60013,
    name: "归雁金冠",
    slot: "head",
    icon: "crown",
    grade: 3,
    desc: "归雁金冠，与归雁礼服、踏云靴相衬。",
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 260 }),
    look: { head: "gold" },
  },
  {
    id: 60014,
    name: "杏花绢花",
    slot: "head",
    icon: "apricotHair",
    grade: 1,
    desc: "两朵杏花绢花斜簪在鬓边，浅粉花瓣衬着一点金蕊。",
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 90 }),
    look: { head: "apricot" },
  },
  {
    id: 60015,
    name: "竹叶银簪",
    slot: "head",
    icon: "bambooPin",
    grade: 2,
    desc: "银簪横贯发髻，簪头垂下两片青玉竹叶，走动时轻轻摇晃。",
    stats: stat(),
    source: source("shop", {
      shop: "qinglanWeavingShop",
      region: "qinglan",
      price: 150,
    }),
    look: { head: "bamboo" },
  },
  {
    id: 60016,
    name: "莲纹银簪",
    slot: "head",
    icon: "lotusPin",
    grade: 2,
    desc: "银簪簪着一朵并蒂莲，浅粉花瓣下坠着一点青玉。",
    stats: stat(),
    source: source("shop", {
      shop: "hudongXiu",
      region: "linjiang",
      price: 160,
    }),
    look: { head: "lotus" },
  },
  {
    id: 60021,
    name: "布鞋",
    slot: "feet",
    icon: "clothShoes",
    grade: 0,
    desc: "千层底布鞋，走惯石板路。",
    stats: stat(),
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
    stats: stat(),
    source: source("shop", { shop: "smith", price: 90 }),
    look: { shoe: "#5b4033", sole: "#c5a06c" },
  },
  {
    id: 60023,
    name: "踏云靴",
    slot: "feet",
    icon: "warBoots",
    grade: 3,
    desc: "踏云靴，靴筒织着流云纹，轻便稳当。",
    stats: stat(),
    source: source("shop", { shop: "smith", price: 240 }),
    look: { shoe: "#2f3d52", sole: "#c6a55b" },
  },
  {
    id: 60024,
    name: "杏花绣履",
    slot: "feet",
    icon: "embroideredShoes",
    grade: 1,
    desc: "杏花纹的软缎绣履，鞋尖缀一点米白珠光。",
    stats: stat(),
    source: source("shop", { shop: "silkShop", price: 90 }),
    look: { shoe: "#9a534c", sole: "#d2b080" },
  },
  {
    id: 60025,
    name: "青竹履",
    slot: "feet",
    icon: "bambooShoes",
    grade: 1,
    desc: "青竹色的软底鞋，鞋沿压着一线浅金。",
    stats: stat(),
    source: source("shop", {
      shop: "qinglanWeavingShop",
      region: "qinglan",
      price: 110,
    }),
    look: { shoe: "#476b5d", sole: "#cdb181" },
  },
  {
    id: 60026,
    name: "云头履",
    slot: "feet",
    icon: "cloudShoes",
    grade: 1,
    desc: "水蓝鞋面绣着两朵云头，鞋沿滚一线米金。",
    stats: stat(),
    source: source("shop", {
      shop: "hudongXiu",
      region: "linjiang",
      price: 110,
    }),
    look: { shoe: "#355f6d", sole: "#cfb781" },
  },
];

export const outfits = new Map(rows.map((o) => [o.id, o]));
export const outfitList = rows;
export const initialCloset = [60001, 60011, 60021];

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

// 返回当前穿戴的日常加成：采集、修缮、委托。衣着不再提供任何战斗数值。
export function outfitStats(hero) {
  const total = stat();
  const worn = hero?.outfit || {};
  for (const slot of outfitSlots) {
    const o = outfits.get(+worn[slot]);
    if (!o || o.slot !== slot) continue;
    for (const key of Object.keys(total)) total[key] += o.stats[key] || 0;
  }
  return total;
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
  return addLedger(hero, "换上 " + o.name);
}

export function unequip(hero, slot) {
  const o = outfits.get(hero.outfit?.[slot]);
  if (!outfitSlots.includes(slot) || !o) return "这个部位没有穿衣着";
  hero.outfit[slot] = 0;
  return addLedger(hero, "卸下 " + o.name);
}

export function buyOutfit(s, id) {
  const hero = s.hero,
    o = outfits.get(+id);
  if (!o) return "没有这件衣着";
  if (o.source.kind !== "shop") return "这件衣着不出售";
  if (hero.closet.includes(o.id)) return "已经拥有这件衣着";
  if (outfitRegion(o) !== "yunxi")
    return (
      "请前往" + outfitRegionName(o) + "镇的" + outfitChannelName(o) + "购买"
    );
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

// 只有站在青岚织坊 / 湖东绣坊的柜台前才能调用；这里只收衣入橱与扣私钱，
// 不写 hero.outfit，所以买下一件不会把身上正穿的衣服换掉。
export function buyRegionalOutfit(s, id, region) {
  const hero = s.hero,
    o = outfits.get(+id);
  if (!o) return "没有这件衣着";
  const channel = regionalOutfitChannels[region];
  if (!channel || o.source.kind !== "shop" || outfitRegion(o) !== region)
    return "这里买不到这件衣着";
  if (!Array.isArray(hero.closet)) return "请先回云溪打开一次衣橱";
  if (hero.closet.includes(o.id)) return "已经拥有这件衣着";
  if (hero.coins < o.source.price) return "私钱不足";
  hero.coins -= o.source.price;
  hero.closet.push(o.id);
  return addLedger(
    hero,
    channel.name + " · 购入" + o.name + " · 私钱 -" + o.source.price + " 文",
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
    return (outfitChannelName(o) || "商铺") + " 有售 · " + src.price + " 文";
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
    if (outfitRegion(o) !== "yunxi")
      return (
        outfitRegionName(o) +
        " · " +
        outfitChannelName(o) +
        " · " +
        src.price +
        " 文（需前往" +
        outfitRegionName(o) +
        "镇）"
      );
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
