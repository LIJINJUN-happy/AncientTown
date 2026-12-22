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
  combatStats,
  powerOf,
  setCount,
  freshOutfit,
  initialCloset,
} from "./wardrobe.js";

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

test("穿戴、卸下与归雁套装：属性汇总与战力", () => {
  const s = start(),
    p = s.hero;
  // 初始一套：青布衫 + 素布头巾 + 布鞋 -> 8/4/110/6，战力 197。
  assert.deepEqual(combatStats(p), {
    attack: 8,
    defense: 4,
    hp: 110,
    agility: 6,
  });
  assert.equal(powerOf(p), 197);
  assert.equal(equip(p, 60002), "尚未获得这件衣着");

  unlockOutfit(p, 60002);
  assert.match(equip(p, 60002), /^换上 绣梅春衫 · 战力 /);
  assert.equal(p.outfit.robe, 60002);
  assert.match(p.bag.ledger.at(-1), /换上 绣梅春衫/);
  assert.equal(equip(p, 60002), "已经穿着这件衣着");
  assert.equal(outfitStats(p).gather, 1);

  // 归雁三件套：2 件攻击 +2，3 件气血 +20 -> 20/13/160/7，战力 419。
  for (const id of [60005, 60013, 60023]) unlockOutfit(p, id);
  equip(p, 60005);
  equip(p, 60013);
  assert.equal(setCount(p), 2);
  assert.deepEqual(combatStats(p), {
    attack: 20,
    defense: 11,
    hp: 140,
    agility: 6,
  });
  equip(p, 60023);
  assert.equal(setCount(p), 3);
  assert.deepEqual(combatStats(p), {
    attack: 20,
    defense: 13,
    hp: 160,
    agility: 7,
  });
  assert.equal(powerOf(p), 419);

  assert.match(unequip(p, "feet"), /^卸下 踏云战靴 · 战力 /);
  assert.equal(p.outfit.feet, 0);
  assert.equal(setCount(p), 2);
  assert.equal(unequip(p, "feet"), "这个部位没有穿衣着");
  assert.equal(equip(p, 99999), "没有这件衣着");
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
  assert.equal(buyOutfit(s, 60007), "这件衣着不出售");
  assert.equal(craftOutfit(s, 60002), "这件衣着不能制作");
  assert.equal(craftOutfit(s, 60003), "材料不足：丝绸");
  grant(p, "测试", [[30011, 1]], 0, 0);
  assert.match(craftOutfit(s, 60003), /^制成衣着「工匠围裳」 · 私钱 -80 文$/);
  assert.equal(p.coins, 740);
  assert.equal(p.bag.goods[30001], 1);
  assert.equal(p.bag.goods[30011], undefined);
  assert.ok(p.closet.includes(60003));

  // 铁匠铺：藤甲猎装需要竹材×4、铁矿石×2、120 文。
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
  assert.match(craftOutfit(s, 60004), /^制成衣着「藤甲猎装」 · 私钱 -120 文$/);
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
  assert.equal(powerOf(restored.hero), powerOf(p));
  equip(p, 60001);
  assert.equal(p.outfit.robe, 60001);
  assert.ok(p.closet.includes(60002));
  assert.ok(p.closet.includes(60013));
});
