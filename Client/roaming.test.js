import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clearWalkPath,
  createRoamer,
  stepRoamer,
  stepSteerRoamer,
  steerToward,
} from "./roaming.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test("随机漫游每次换目标，起点与路线会随种子改变", () => {
  const random = seeded(3);
  const roamer = createRoamer({
    homeX: 0,
    homeZ: 0,
    radius: 5,
    speed: 2,
    pad: 0,
    restMin: 0.2,
    restMax: 0.5,
    startRadius: 1,
    heading: 0,
    pass: () => true,
    random,
  });
  const targets = new Set();
  let walking = 0;
  for (let i = 0; i < 1200; i++) {
    stepRoamer(roamer, 0.05, () => true, random);
    if (roamer.target)
      targets.add(
        `${roamer.target.x.toFixed(2)}:${roamer.target.z.toFixed(2)}`,
      );
    if (roamer.mode === "walk") walking++;
  }
  assert.ok(walking > 100);
  assert.ok(targets.size > 3, "should pick a fresh target each time");
  const a = createRoamer({
    homeX: 0,
    homeZ: 0,
    radius: 5,
    speed: 1,
    pass: () => true,
    random: seeded(1),
    heading: 0,
  });
  const b = createRoamer({
    homeX: 0,
    homeZ: 0,
    radius: 5,
    speed: 1,
    pass: () => true,
    random: seeded(2),
    heading: 0,
  });
  assert.ok(Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 0.01);
});

test("随机抽到的目标必须整段可行走，牵着牲畜时还要校验身后身位", () => {
  const inside = (x, z) => Math.abs(x) < 2 && Math.abs(z) < 2;
  const random = seeded(4);
  const roamer = createRoamer({
    homeX: 0,
    homeZ: 0,
    radius: 8,
    speed: 1,
    pad: 0,
    startRadius: 0.5,
    pass: inside,
    random,
  });
  for (let i = 0; i < 2000; i++) {
    stepRoamer(roamer, 0.05, inside, random);
    assert.ok(inside(roamer.x, roamer.z));
  }
  assert.equal(clearWalkPath(inside, 0, 0, 1.5, 0, { pad: 0, trail: 0 }), true);
  assert.equal(
    clearWalkPath((x, z) => z === 0 && x > 0.5 && x < 2, 1, 0, 1.9, 0, {
      pad: 0,
      trail: 1.5,
    }),
    false,
  );
});

test("带牲畜的领路人边前进边转向，被打断时不会留在原地摆头", () => {
  const random = seeded(15);
  const roamer = createRoamer({
    homeX: 0,
    homeZ: 0,
    radius: 5,
    speed: 0.4,
    pad: 0,
    restMin: 0.1,
    restMax: 0.25,
    startRadius: 0.3,
    heading: 0,
    turnRate: 1.2,
    forwardMinDot: -0.1,
    pass: () => true,
    random,
  });
  let prev = { x: roamer.x, z: roamer.z, heading: roamer.heading };
  let turnWithoutMove = 0;
  let turns = 0;
  for (let frame = 0; frame < 2400; frame++) {
    stepSteerRoamer(roamer, 0.05, () => true, random);
    const moved = Math.hypot(roamer.x - prev.x, roamer.z - prev.z);
    const turned = Math.abs(roamer.heading - prev.heading);
    if (turned > 0.01) turns++;
    if (turned > 0.01 && moved < 0.0005) turnWithoutMove++;
    assert.ok(turned <= 1.2 * 0.05 + 1e-9);
    prev = { x: roamer.x, z: roamer.z, heading: roamer.heading };
  }
  assert.ok(turns > 30);
  assert.equal(turnWithoutMove, 0);
  const blocked = {
    x: 0,
    z: 0,
    heading: 0.5,
    speed: 1,
    pad: 0.1,
    turnRate: 2,
    stride: 0,
    moving: 1,
  };
  assert.equal(
    steerToward(blocked, 2, 0, 0.05, () => false),
    "blocked",
  );
  assert.equal(blocked.heading, 0.5);
  assert.equal(blocked.x, 0);
});
