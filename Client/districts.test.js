import { test } from "node:test";
import assert from "node:assert/strict";
import { start, restore, act, advance, sites } from "./town.js";
import { districts, limits, output } from "./districts.js";
import { spots } from "./land.js";
import { pan } from "./navigation.js";
test("六处地标的旧存档补齐新地标，并保留原有进度", () => {
  const old = {
    ...start(),
    day: 4,
    stage: 1,
    levels: [2, 4, 1, 3, 1, 1],
    rice: 117,
  };
  for (const k of ["herbs", "tea", "ore", "used"]) delete old[k];
  const s = restore(old);
  assert.equal(s.levels.length, 18);
  assert.deepEqual(s.levels.slice(0, 6), old.levels);
  assert.equal(s.stage, 1);
  assert.equal(s.rice, 117);
  assert.deepEqual([s.tea, s.ore, s.herbs], [0, 0, 0]);
  act(s, "work", 9);
  const reloaded = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(reloaded.herbs, 4);
  assert.equal(reloaded.used[9], 4);
});
test("采集、施药、锻造和烹茶按库存结算，材料缺少时不扣费", () => {
  const s = start();
  const initial = structuredClone(s);
  assert.equal(act(s, "work", 7), "铁矿不足");
  assert.deepEqual(s, initial);
  for (const id of [9, 6, 10, 7, 11, 12]) act(s, "work", id);
  assert.deepEqual([s.herbs, s.ore, s.tea], [1, 1, 1]);
  assert.deepEqual([s.cash, s.wood, s.mood], [377, 94, 93]);
  act(s, "work", 8);
  assert.deepEqual([s.rice, s.cash], [206, 362]);
});
test("每个新增地点独立限次，次日恢复，修缮后产量提升", () => {
  districts.forEach((d, j) => {
    const i = j + 6,
      s = { ...start(), ore: 10, tea: 10, herbs: 10, mood: 40 };
    const [[key, n]] = Object.entries(d.gain);
    const before = s[key];
    act(s, "work", i);
    assert.equal(s[key] - before, n, d.name);
    const once = structuredClone(s);
    act(s, "work", i);
    assert.deepEqual(s, once);
    advance(s, 24);
    act(s, "build", i);
    assert.equal(output(s, i)[key], n + d.bonus);
    const after = s[key];
    act(s, "work", i);
    assert.equal(s[key] - after, n + d.bonus);
  });
});
test("地图边界覆盖所有地点，旋转后沿视野移动，越界时保持镜头朝向", () => {
  assert.equal(spots.length, sites.length);
  for (const [x, , z] of spots)
    assert.ok(
      x >= limits.west &&
        x <= limits.east &&
        z >= limits.north &&
        z <= limits.south,
    );
  const camera = { position: { x: 20, z: 38 } },
    controls = { target: { x: 0, z: 0 }, getAzimuthalAngle: () => Math.PI / 2 };
  pan(camera, controls, 0, 1, 5);
  assert.equal(controls.target.x, -5);
  assert.ok(Math.abs(controls.target.z) < 1e-8);
  pan(camera, controls, 1, 1, 200);
  assert.deepEqual(controls.target, { x: limits.west, z: limits.north });
  assert.deepEqual(camera.position, {
    x: 20 + limits.west,
    z: 38 + limits.north,
  });
});
