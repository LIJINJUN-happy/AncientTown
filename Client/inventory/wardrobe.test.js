import test from "node:test";
import assert from "node:assert/strict";
import { start, restore, cost, act, advance } from "../town.js";
import { grant, gather, yieldAt, trade } from "./economy.js";
import { locations } from "./catalog.js";
import {
  outfits,
  outfitSlots,
  equip,
  unequip,
  buyOutfit,
  craftOutfit,
  unlockOutfit,
  outfitStats,
  outfitList,
  freshOutfit,
  initialCloset,
} from "./wardrobe.js";
import * as wardrobe from "./wardrobe.js";

const place = (p, key) => {
  [p.x, p.z] = locations[key].at;
};

test("衣橱旧档自动补齐初始三件，并清理未知/错部位衣着", () => {
  const s = start();
  assert.deepEqual(s.hero.closet, initialCloset);
  assert.deepEqual(s.hero.outfit, freshOutfit());
  assert.equal(outfitSlots.length, 3);

  const legacy = structuredClone(s);
  delete legacy.hero.closet;
  delete legacy.hero.outfit;
  legacy.hero.coins = 0;
  const r = restore(legacy);
  assert.deepEqual(r.hero.closet, initialCloset);
  assert.deepEqual(r.hero.outfit, freshOutfit());
  assert.equal(r.hero.coins, 0);

  const bad = structuredClone(s);
  bad.hero.closet.push(60002, 99999, 60002, 60011);
  bad.hero.outfit = { robe: 60011, head: 99999, feet: 60023, unknown: 60013 };
  const fixed = restore(bad);
  assert.deepEqual(fixed.hero.closet, [...initialCloset, 60002]);
  assert.deepEqual(fixed.hero.outfit, { robe: 0, head: 0, feet: 0 });

  const empty = structuredClone(s);
  empty.hero.outfit = {};
  assert.deepEqual(restore(empty).hero.outfit, { robe: 0, head: 0, feet: 0 });

  // 第一章已完成的旧档自动补发云溪管事袍。
  const done = structuredClone(s);
  done.hero.quest = "end";
  assert.ok(restore(done).hero.closet.includes(60006));
});

test("穿戴与卸下只换外观，衣橱不再有战斗数值或套装加成", () => {
  const s = start(),
    p = s.hero;
  assert.deepEqual(outfitStats(p), { gather: 0, repair: 0, commission: 0 });
  assert.equal(wardrobe.combatStats, undefined);
  assert.equal(wardrobe.powerOf, undefined);
  assert.equal(wardrobe.outfitSets, undefined);
  assert.equal(outfitList.length, 18);
  assert.deepEqual(outfits.get(60001).look, {
    coat: "#789573",
    hem: "#4e6652",
    belt: "#a76047",
    gear: "pouch",
  });
  assert.ok(!wardrobe.outfits.has(60007));
  for (const o of outfitList)
    assert.deepEqual(Object.keys(o.stats).sort(), [
      "commission",
      "gather",
      "repair",
    ]);
  assert.equal(equip(p, 60002), "尚未获得这件衣着");

  unlockOutfit(p, 60002);
  assert.equal(equip(p, 60002), "换上 绣梅春衫");
  assert.equal(p.outfit.robe, 60002);
  assert.equal(p.bag.ledger.at(-1), "换上 绣梅春衫");
  assert.equal(equip(p, 60002), "已经穿着这件衣着");
  assert.equal(outfitStats(p).gather, 1);

  // 归雁三件只是盛装收藏，穿齐也不会增加任何战斗数值或额外加成。
  for (const id of [60005, 60013, 60023]) unlockOutfit(p, id);
  equip(p, 60005);
  equip(p, 60013);
  assert.deepEqual(outfitStats(p), { gather: 0, repair: 0, commission: 0 });
  assert.equal(equip(p, 60023), "换上 踏云靴");
  assert.deepEqual(outfitStats(p), { gather: 0, repair: 0, commission: 0 });
  assert.equal(unequip(p, "feet"), "卸下 踏云靴");
  assert.equal(p.outfit.feet, 0);
  assert.equal(unequip(p, "feet"), "这个部位没有穿衣着");
  assert.equal(equip(p, 99999), "没有这件衣着");
});

test("锦绣坊新增六件纯外观衣饰：正确入橱、可穿戴、无数值加成", () => {
  const added = [
    [60008, "杏花小袄", "robe", 260],
    [60009, "月白襦裙", "robe", 300],
    [60014, "杏花绢花", "head", 90],
    [60015, "竹叶银簪", "head", 150],
    [60024, "杏花绣履", "feet", 90],
    [60025, "青竹履", "feet", 110],
  ];
  const s = start(),
    p = s.hero;
  for (const [id, name, slot, price] of added) {
    const o = outfits.get(id);
    assert.ok(o, `缺少新衣着 ${id}`);
    assert.equal(o.name, name);
    assert.equal(o.slot, slot);
    assert.equal(o.source.kind, "shop");
    assert.equal(o.source.shop, "silkShop");
    assert.equal(o.source.price, price);
    assert.deepEqual(o.stats, { gather: 0, repair: 0, commission: 0 });
    assert.ok(o.look && !o.look.armor && !o.look.official);
  }

  p.coins = 2000;
  place(p, "silkShop");
  for (const [id, name, , price] of added) {
    assert.equal(buyOutfit(s, id), `锦绣坊 · 购入${name} · 私钱 -${price} 文`);
    assert.ok(p.closet.includes(id));
  }
  for (const [id, name, slot] of added) {
    assert.equal(equip(p, id), `换上 ${name}`);
    assert.equal(p.outfit[slot], id);
  }
  assert.equal(p.coins, 1000);
  assert.deepEqual(outfitStats(p), { gather: 0, repair: 0, commission: 0 });
});

test("锦绣坊、铁匠铺购买与裁衣/打造：校验位置、私钱和材料", () => {
  const s = start(),
    p = s.hero;
  assert.equal(buyOutfit(s, 60002), "请先到锦绣坊");
  place(p, "general");
  assert.equal(buyOutfit(s, 60002), "请先到锦绣坊");
  p.coins = 1000;
  place(p, "silkShop");
  assert.match(buyOutfit(s, 60002), /^锦绣坊 · 购入绣梅春衫 · 私钱 -180 文$/);
  assert.equal(p.coins, 820);
  assert.ok(p.closet.includes(60002));
  assert.equal(buyOutfit(s, 60002), "已经拥有这件衣着");
  assert.equal(buyOutfit(s, 60007), "没有这件衣着");
  assert.equal(craftOutfit(s, 60002), "这件衣着不能制作");
  assert.equal(craftOutfit(s, 60003), "材料不足：丝绸");
  grant(p, "测试", [[30011, 1]], 0, 0);
  assert.match(craftOutfit(s, 60003), /^制成衣着「工匠围裳」 · 私钱 -80 文$/);
  assert.equal(p.coins, 740);
  assert.equal(p.bag.goods[30001], 1);
  assert.equal(p.bag.goods[30011], undefined);
  assert.ok(p.closet.includes(60003));

  // 铁匠铺：青藤行装需要竹材×4、铁矿石×2、120 文。
  place(p, "smith");
  assert.equal(craftOutfit(s, 60004), "材料不足：竹材");
  grant(
    p,
    "测试",
    [
      [30002, 4],
      [30003, 2],
    ],
    0,
    0,
  );
  assert.match(craftOutfit(s, 60004), /^制成衣着「青藤行装」 · 私钱 -120 文$/);
  assert.equal(p.coins, 620);
  assert.equal(p.bag.goods[30002], undefined);
  assert.equal(p.bag.goods[30003], undefined);
  assert.ok(p.closet.includes(60004));

  // 售价衣着：私钱不足时不扣款、不入衣橱。
  place(p, "silkShop");
  p.coins = 10;
  assert.equal(buyOutfit(s, 60013), "私钱不足");
  assert.ok(!p.closet.includes(60013));
  p.coins = 300;
  assert.match(buyOutfit(s, 60013), /^锦绣坊 · 购入归雁金冠 · 私钱 -260 文$/);
  assert.equal(p.coins, 40);
  assert.equal(outfits.get(60002).slot, "robe");
});

test("日常加成：采集 +1、修缮铜钱 -5%、委托私钱 +2，均只由当前衣着生效", () => {
  const s = start(),
    p = s.hero;
  const before = yieldAt(p, "mine");
  assert.deepEqual(before, [
    [30003, 3],
    [30004, 1],
  ]);
  unlockOutfit(p, 60002);
  equip(p, 60002);
  assert.deepEqual(yieldAt(p, "mine"), [
    [30003, 4],
    [30004, 1],
  ]);
  place(p, "mine");
  assert.match(gather(s, "mine"), /铁矿石 ×4/);
  assert.equal(p.bag.goods[30003], 4);
  assert.equal(p.bag.goods[30004], 1);
  assert.equal(gather(s, "mine"), "今天已采过，明日再来");

  // 工匠围裳：修缮价 50 -> 47（数学取整），威望 35 时 45 -> 42。
  unlockOutfit(p, 60003);
  equip(p, 60003);
  assert.equal(cost(s, 0).cash, 47);
  assert.equal(cost(s, 0).wood, 16);
  p.fame = 35;
  assert.equal(cost(s, 0).cash, 42);

  // 云溪管事袍：完成一节乡里委托多给 2 文私钱。
  unlockOutfit(p, 60006);
  equip(p, 60006);
  p.coins = 24;
  act(s, "accept");
  act(s, "deliver", 2);
  assert.equal(p.coins, 24 + 8 + 2);
  assert.match(p.bag.ledger.at(-1), /私钱 \+10 文/);
});

test("衣橱换装只改当前部位，不消耗/丢失衣着；状态可完整序列化", () => {
  const s = start(),
    p = s.hero;
  unlockOutfit(p, 60002);
  unlockOutfit(p, 60013);
  equip(p, 60002);
  equip(p, 60013);
  const snapshot = structuredClone(s);
  const restored = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored.hero.closet, snapshot.hero.closet);
  assert.deepEqual(restored.hero.outfit, snapshot.hero.outfit);
  assert.deepEqual(outfitStats(restored.hero), outfitStats(p));
  equip(p, 60001);
  assert.equal(p.outfit.robe, 60001);
  assert.ok(p.closet.includes(60002));
  assert.ok(p.closet.includes(60013));
});
