import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Scene } from "three";
import { PAVED_AREAS } from "./surfaces.js";
import {
  addLinjiangAmbient,
  addQinglanAmbient,
  addYunxiAmbient,
} from "./ambient-life.js";

const pos = (object) => [
  object.position.x,
  object.position.y,
  object.position.z,
];

test("云溪河里有鱼影、荷上蜻蜓与跳水的青蛙，花间有蜂、安静处偶尔有蛇", () => {
  const scene = new Scene();
  const life = addYunxiAmbient(scene, { pass: () => true, random: () => 0.5 });
  assert.equal(life.fish.length, 5);
  assert.equal(life.pads.length, 11);
  assert.equal(life.dragonflies.length, 4);
  assert.equal(life.frogs.length, 2);
  assert.equal(life.bees.length, 24);
  assert.equal(life.snakes.length, 2);
  const anchors = [...life.dragonflies, ...life.frogs].map((a) => a.pad);
  assert.equal(new Set(anchors).size, 6, "蜻蜓与青蛙不共用停留的荷叶");
  for (const frog of life.frogs)
    assert.ok(
      Math.hypot(frog.water.x - frog.pad.x, frog.water.z - frog.pad.z) < 3,
      "青蛙落水点应紧邻自己的荷叶",
    );
  assert.ok(life.dragonflies.some((d) => d.landed));
  assert.ok(life.dragonflies.some((d) => !d.landed));
  assert.deepEqual(
    new Set(life.frogs.map((f) => f.stage)),
    new Set(["pad", "water"]),
  );
  const before = life.fish.map((f) => pos(f.group));
  const beeBefore = pos(life.bees[0].group);
  life.update(0.016, 6, 12, { x: 0, z: 0 });
  assert.notDeepEqual(
    life.fish.map((f) => pos(f.group)),
    before,
  );
  assert.notDeepEqual(pos(life.bees[0].group), beeBefore);
  for (const group of [
    ...life.fish.map((f) => f.group),
    ...life.dragonflies.map((d) => d.group),
    ...life.frogs.map((f) => f.group),
    ...life.bees.map((b) => b.group),
  ])
    assert.ok(pos(group).every(Number.isFinite));
  // 蛇第一处在约 15 秒后从安静草丛露面；人到跟前就躲开。
  life.update(0.016, 15, 10, { x: 0, z: 0 });
  assert.equal(life.snakes[0].active, true);
  life.update(0.016, 15, 10, { x: -31.2, z: -15.2 });
  assert.equal(life.snakes[0].active, false);
  // 夜里蜜蜂仍归巢（数值不炸），但 snake 不会在深夜出现。
  life.update(0.016, 15, 23, { x: 0, z: 0 });
  assert.equal(life.snakes[0].active, false);
  const world = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  assert.match(world, /addYunxiAmbient\(scene/);
  assert.match(world, /ambientLife\.update\(/);
});

test("云溪三处野花和蜜蜂在草地上，花瓣、盘旋和采蜜都不越过路沿", () => {
  // 玩家能走上石板路，单靠 pass 无法区分路面和草地。
  const life = addYunxiAmbient(new Scene(), {
    pass: () => true,
    random: () => 0.5,
  });
  function clearOfRoad({ x, z }, margin) {
    for (const area of PAVED_AREAS) {
      const dx = x - area.x,
        dz = z - area.z;
      const c = Math.cos(area.rotation),
        s = Math.sin(area.rotation);
      assert.ok(
        Math.abs(dx * c - dz * s) > area.along / 2 + margin ||
          Math.abs(dx * s + dz * c) > area.across / 2 + margin,
        `野花或蜜蜂太靠近路面 (${x}, ${z})`,
      );
    }
  }
  assert.deepEqual(
    life.flowerClusters.map((c) => c.flowers.length),
    [11, 9, 9],
  );
  for (const cluster of life.flowerClusters) {
    // 留出花瓣、采蜜时的摆动和翅膀的空间。
    for (const flower of cluster.flowers) clearOfRoad(flower, 0.2);
  }
  for (const bee of life.bees) {
    assert.ok(bee.anchor);
    clearOfRoad(bee.center, bee.radius + 0.12);
  }
});

test("临江新增大小鱼、乌龟、鹅和两头陆地猪，并继续保留鸭群", () => {
  const scene = new Scene();
  const life = addLinjiangAmbient(scene);
  assert.equal(life.fish.length, 10);
  assert.deepEqual(new Set(life.fish.map((f) => f.size)).size, 3);
  assert.ok(Math.max(...life.fish.map((f) => f.length)) >= 1.4);
  assert.ok(Math.min(...life.fish.map((f) => f.length)) <= 0.43);
  assert.equal(life.turtles.length, 3);
  assert.equal(life.geese.length, 2);
  assert.equal(life.pigs.length, 2);
  const before = life.fish.map((f) => pos(f.group));
  const pigBefore = pos(life.pigs[0].group);
  life.update(5);
  assert.notDeepEqual(
    life.fish.map((f) => pos(f.group)),
    before,
  );
  assert.notDeepEqual(pos(life.pigs[0].group), pigBefore);
  for (const group of [
    ...life.fish.map((f) => f.group),
    ...life.turtles.map((f) => f.group),
    ...life.geese.map((f) => f.group),
    ...life.pigs.map((f) => f.group),
  ])
    assert.ok(pos(group).every(Number.isFinite));
  for (const pig of life.pigs) {
    assert.ok(pig.group.position.y < 0.1);
    assert.ok(pig.group.position.z > 25 && pig.group.position.z < 32);
  }
});

test("青岚小鸡在草地跑、蝴蝶绕花飞，刺猬只是偶尔露一会儿", () => {
  const scene = new Scene();
  const life = addQinglanAmbient(scene);
  assert.equal(life.chicks.length, 8);
  assert.equal(life.butterflies.length, 10);
  assert.equal(life.hedgehogs.length, 1);
  assert.equal(life.hedgehogs[0].active, true);
  const before = pos(life.chicks[0].group);
  const butterflyBefore = pos(life.butterflies[0].group);
  life.update(4);
  assert.notDeepEqual(pos(life.chicks[0].group), before);
  assert.notDeepEqual(pos(life.butterflies[0].group), butterflyBefore);
  for (const group of [
    ...life.chicks.map((c) => c.group),
    ...life.hedgehogs.map((h) => h.group),
    ...life.butterflies.map((b) => b.group),
  ])
    assert.ok(pos(group).every(Number.isFinite));
  life.update(10);
  assert.equal(life.hedgehogs[0].active, false);
  assert.equal(life.hedgehogs[0].group.visible, false);
});
