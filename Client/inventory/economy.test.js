import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape } from "../land.js";
import { roads } from "../roads.js";
import { start, restore, advance, act } from "../town.js";
import { complete, inventory } from "../journey.js";
import { items, locations, shops, sources } from "./catalog.js";
import {
  grant,
  slots,
  room,
  trade,
  gather,
  nearby,
  claim,
  exchange,
  use,
} from "./economy.js";
const place = (p, key) => {
  [p.x, p.z] = locations[key].at;
};
test("新旧两册存档独立，私钱、剧情和空库存不会被重置", () => {
  const original = start(),
    legacy = structuredClone(original);
  delete legacy.hero.bag;
  legacy.hero.coins = 0;
  legacy.hero.quest = "plan";
  const s = restore(legacy);
  assert.equal(s.hero.coins, 0);
  assert.equal(s.hero.bag.capacity, 40);
  assert.ok(inventory(s.hero).some(([name]) => name === "半幅桥图"));
  s.hero.bag.goods = {};
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).hero.bag.goods, {});
  assert.ok(original.hero.bag.goods[20001]);
});
test("限次任务奖励只发一次，不能交易或使用剧情物品", () => {
  const s = start(),
    p = s.hero;
  complete(s, "lu");
  const before = structuredClone(p);
  complete(s, "lu");
  assert.deepEqual(p, before);
  assert.equal(p.fame, 8); // 原有 5 点 + 原先记在功勋里的 3 点
  assert.equal(p.bag.merit, 0);
  assert.equal(p.bag.goods[20001], 4);
  place(p, "general");
  const snap = structuredClone(s);
  trade(p, "general", "sell", 40001, 1);
  use(s, 40001);
  assert.deepEqual(s, snap);
  act(s, "accept");
  act(s, "deliver", 2);
  act(s, "deliver", 2);
  assert.equal(p.fame, 13); // 再办成委托：+5 点威望
  assert.equal(p.bag.merit, 0);
  assert.equal(p.coins, 32);
});
test("背包按格堆叠，溢出奖励可部分补领，扩容封顶", () => {
  const s = start(),
    p = s.hero,
    b = p.bag;
  b.goods = { 20001: 98, 30001: 999, 50002: 38 };
  assert.equal(slots(b), 40);
  assert.equal(room(b, 20001), 1);
  grant(p, "测试", [
    [20001, 4],
    [30001, 1],
  ]);
  assert.deepEqual(b.waiting, { 20001: 3, 30001: 1 });
  place(p, "general");
  const before = structuredClone(p);
  trade(p, "general", "buy", 20001, 1);
  assert.deepEqual(p, before);
  trade(p, "general", "sell", 50002, 1);
  claim(p);
  assert.deepEqual(b.waiting, { 30001: 1 });
  trade(p, "general", "sell", 50002, 1);
  claim(p);
  assert.deepEqual(b.waiting, {});
  trade(p, "general", "sell", 50002, 10);
  grant(p, "测试", [[50006, 7]]);
  for (let i = 0; i < 7; i++) use(s, 50006);
  assert.equal(b.capacity, 100);
  assert.equal(b.goods[50006], 1);
});
test("批量交易校验距离、店铺、价格、数量与库存，个人消费不动镇库", () => {
  const s = start(),
    p = s.hero;
  const before = structuredClone(s);
  trade(p, "general", "buy", 20001, 1);
  assert.deepEqual(s, before);
  place(p, "general");
  for (const n of [-1, 0, 1.5, Infinity, 100])
    trade(p, "general", "buy", 20001, n);
  trade(p, "general", "sell", 20001, 4);
  trade(p, "general", "buy", 30008, 1);
  assert.equal(p.coins, 24);
  trade(p, "general", "buy", 20001, 3);
  assert.equal(p.coins, 9);
  assert.equal(p.bag.goods[20001], 6);
  trade(p, "general", "sell", 20001, 5);
  assert.equal(p.coins, 19);
  assert.equal(s.cash, 320);
  assert.equal(items.size, 30);
  for (const id of items.keys())
    assert.ok(Object.values(shops).some((x) => x.stock.includes(id)));
});
test("钱庄兑换双向守恒，银两可换行囊扩容袋，不再产生功勋", () => {
  const p = start().hero;
  p.coins = 2003;
  place(p, "bank");
  exchange(p, 0, 2);
  assert.equal(p.bag.silver, 2);
  assert.equal(p.coins, 3);
  exchange(p, 1, 1);
  exchange(p, 2, 1);
  assert.equal(p.coins, 1003);
  assert.equal(p.bag.silver, 0);
  assert.equal(p.bag.goods[50006], 2);
  assert.equal(p.fame, 0);
  assert.equal(p.bag.merit, 0);
});
test("旧档中的功勋会折算成威望，重复读档不会再次增加", () => {
  const legacy = start();
  legacy.hero.fame = 20;
  legacy.hero.bag.merit = 5;
  const restored = restore(JSON.parse(JSON.stringify(legacy)));
  assert.equal(restored.hero.fame, 25);
  assert.equal(restored.hero.bag.merit, 0);
  const again = restore(JSON.parse(JSON.stringify(restored)));
  assert.equal(again.hero.fame, 25);
  assert.equal(again.hero.bag.merit, 0);
});
test("个人采集独立结算，工具与一次性加成生效，捐赠入镇库", () => {
  const s = start(),
    p = s.hero,
    b = p.bag;
  place(p, "mine");
  grant(p, "测试", [
    [50003, 1],
    [50005, 1],
  ]);
  use(s, 20001);
  gather(s, "mine");
  gather(s, "mine");
  assert.equal(b.goods[30003], 7);
  assert.equal(b.extra, 0);
  assert.equal(s.ore, 0);
  use(s, 30003);
  assert.equal(s.ore, 1);
  assert.equal(p.fame, 1);
  assert.equal(b.merit, 0);
  advance(s, 24);
  gather(s, "mine");
  assert.equal(b.goods[30003], 12);
  for (const key in sources) {
    place(p, key);
    gather(s, key);
    assert.equal(b.harvest[key], s.day);
  }
});
test("断桥时所有商铺和个人采集点可从渡口步行抵达", () => {
  const scene = new Scene();
  landscape(scene);
  for (const [key, d] of Object.entries(locations)) {
    const p = start().hero,
      grid = roads(scene, p);
    const path = grid.route(...d.at, 1);
    assert.ok(path, key);
    for (const [x, z] of path) grid.move(x - p.x, z - p.z);
    assert.ok(nearby(p, key), key);
  }
});
