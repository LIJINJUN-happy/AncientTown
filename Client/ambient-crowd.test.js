import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape } from "./land.js";
import { roads } from "./roads.js";
import { createJourney } from "./journey.js";
import { houseDoorways } from "./doorways.js";
import { resident } from "./villagers.js";
import { crowdWanderers, localWanderers } from "./ambient-crowd.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makePeople(count = 18) {
  const people = Array.from({ length: count }, () => null);
  for (let i = 6; i < count; i++) people[i] = resident(i);
  return people;
}

test("原有行走乡民改用随机漫游：状态分散、位置会持续变化", () => {
  const people = makePeople();
  const crowd = crowdWanderers(people, () => true, seeded(5));
  for (let frame = 0; frame < 300; frame++)
    crowd.update(1 / 30, frame / 30, 18);
  assert.equal(crowd.states.size, 12);
  assert.ok(
    new Set([...crowd.states.values()].map((s) => s.roamer.homeX)).size > 3,
  );
  let moved = 0;
  for (let i = 6; i < 18; i++) {
    const m = people[i];
    assert.equal(m.visible, true);
    assert.ok(
      [m.position.x, m.position.y, m.position.z].every(Number.isFinite),
    );
    assert.ok(Number.isFinite(m.rotation.y));
    const r = crowd.states.get(i).roamer;
    if (Math.hypot(r.x - r.homeX, r.z - r.homeZ) > 0.1) moved++;
  }
  assert.ok(moved >= 7, `only ${moved}/12 wanderers are away from home`);
  const other = makePeople();
  const crowdB = crowdWanderers(other, () => true, seeded(6));
  for (let frame = 0; frame < 300; frame++)
    crowdB.update(1 / 30, frame / 30, 18);
  assert.ok(
    people.some((m, i) =>
      i >= 6
        ? Math.hypot(
            m.position.x - other[i].position.x,
            m.position.z - other[i].position.z,
          ) > 0.2
        : false,
    ),
  );
});

test("人多了从门口走出，人少了走到门口才隐藏，不会半路消失", () => {
  const people = makePeople(8);
  const doors = [
    { x: 2, z: 0 },
    { x: -2, z: 0 },
  ];
  const routeFrom = (sx, sz, tx, tz, radius) =>
    Math.hypot(tx - sx, tz - sz) <= radius ? [] : [[tx, tz]];
  const crowd = crowdWanderers(people, () => true, seeded(7), {
    routeFrom,
    doors,
  });
  for (let frame = 0; frame < 90; frame++) crowd.update(1 / 30, frame / 30, 7);
  assert.equal(people[6].visible, true);
  assert.equal(people[7].visible, false);
  assert.equal(crowd.states.size, 1);

  crowd.update(0, 3, 8);
  assert.equal(people[7].visible, true);
  const arrived = crowd.states.get(7);
  assert.equal(arrived.arriving, true);
  assert.ok(
    Math.min(
      ...doors.map((d) =>
        Math.hypot(d.x - arrived.roamer.x, d.z - arrived.roamer.z),
      ),
    ) < 0.01,
  );
  let enteredHome = false;
  for (let frame = 0; frame < 600; frame++) {
    crowd.update(1 / 30, 3 + frame / 30, 8);
    if (!arrived.arriving) {
      enteredHome = true;
      break;
    }
  }
  assert.equal(enteredHome, true);
  assert.equal(people[7].visible, true);

  crowd.update(0, 23, 7);
  assert.equal(people[7].visible, true, "must still be visible while leaving");
  assert.equal(arrived.leaving, true);
  let framesUntilHidden = 0;
  while (people[7].visible && framesUntilHidden < 600) {
    crowd.update(1 / 30, 23 + framesUntilHidden / 30, 7);
    framesUntilHidden++;
  }
  assert.equal(people[7].visible, false);
  assert.ok(framesUntilHidden > 1, "leaving should take some walking time");
  assert.ok(
    Math.min(
      ...doors.map((d) =>
        Math.hypot(d.x - arrived.roamer.x, d.z - arrived.roamer.z),
      ),
    ) < 0.2,
    "should only disappear at a doorway",
  );
  assert.equal(arrived.rendered, false);
  assert.equal(crowd.states.get(6).rendered, true);
});

test("真实房屋能取到可站立的门前落脚点", () => {
  const scene = new Scene();
  landscape(scene);
  const grid = roads(scene, createJourney());
  const doors = houseDoorways(scene, grid.pass);
  assert.ok(doors.length > 40, `found ${doors.length} doorways`);
  for (const door of doors) assert.equal(grid.pass(door.x, door.z, 0.14), true);
});

test("原固定站立的七个镇民也会在各自原地附近随机走动", () => {
  const m = resident(4);
  m.position.set(0, 0.022, 0);
  m.rotation.y = -1.4;
  const locals = localWanderers([{ m, kind: 4 }], () => true, seeded(9));
  for (let i = 0; i < 300; i++) locals.update(1 / 30, i / 30);
  assert.ok(Number.isFinite(m.position.x));
  assert.ok(Math.hypot(m.position.x, m.position.z) > 0.1);
});
