import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene, Box3 } from "three";
import { villageLife } from "./village-life.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test("镇里新增牵牛、牵羊、赶驴、骑马和结伴的老少街坊", () => {
  const scene = new Scene();
  const village = villageLife(scene, () => true, seeded(1));
  assert.equal(village.actors.length, 7);
  assert.equal(
    village.actors.filter((actor) => actor.type === "herder").length,
    3,
  );
  assert.equal(
    village.actors.filter((actor) => actor.type === "rider").length,
    1,
  );
  assert.equal(
    village.actors.filter((actor) => actor.type === "stroller").length,
    3,
  );
  assert.deepEqual(
    village.actors.map((actor) => actor.root.name),
    ["牛伯", "小禾", "老赵", "顾客商", "周伯", "阿婆与小满", "阿豆"],
  );
  const names = village.actors.flatMap((actor) =>
    actor.members ? actor.members.map((m) => m.model.name) : [actor.root.name],
  );
  assert.ok(names.includes("阿婆") && names.includes("小满"));
  assert.ok(names.includes("周伯") && names.includes("阿豆"));
  for (const actor of village.actors) {
    assert.ok(actor.animal || actor.members?.length > 0);
    assert.ok(["herder", "rider", "stroller"].includes(actor.type));
    if (actor.type === "herder") {
      assert.ok(actor.animalRoot && actor.tow && actor.rope);
      assert.ok(!actor.root.children.includes(actor.animal));
    }
  }
});

test("白发、胡须、拐杖和儿童比例生效，不走固定路线的队伍会持续移动", () => {
  const scene = new Scene();
  const village = villageLife(scene, () => true, seeded(2));
  const elder = village.actors.find((actor) => actor.root.name === "周伯");
  assert.ok(elder.members[0].model.children[0].userData.recoloredHair > 1000);
  assert.ok(elder.members[0].model.userData.parts.cane);
  const pair = village.actors.find((actor) => actor.root.name === "阿婆与小满");
  const [grandma, child] = pair.members.map((m) => m.model);
  assert.ok(grandma.children[0].userData.recoloredHair > 1000);
  assert.ok(child.scale.x < grandma.scale.x * 0.75);
  assert.ok(child.children[0].scale.x > grandma.children[0].scale.x);
  const strollers = village.actors.filter((actor) => actor.type === "stroller");
  const before = strollers.map((actor) => [actor.actor.x, actor.actor.z]);
  for (let i = 0; i < 180; i++) village.update(1 / 60, i / 60);
  for (const [i, actor] of strollers.entries()) {
    assert.ok(Number.isFinite(actor.actor.x));
    assert.ok(Number.isFinite(actor.actor.heading));
    assert.ok(
      [
        actor.root.position.x,
        actor.root.position.y,
        actor.root.position.z,
      ].every(Number.isFinite),
    );
    assert.ok(
      Math.hypot(actor.actor.x - before[i][0], actor.actor.z - before[i][1]) >
        0.1,
      `${actor.root.name} should have started walking`,
    );
  }
  elder.root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(elder.root);
  assert.ok(box.max.y - box.min.y > 0.75);
});

test("带牲畜的四组只在偶现时段轮流上街，同一时间最多一组", () => {
  const village = villageLife(new Scene(), () => true, seeded(8));
  const animals = village.actors.slice(0, 4);
  assert.ok(animals.every((actor) => !actor.root.visible));
  let frames = 0,
    activeFrames = 0;
  const appeared = new Set();
  for (let i = 0; i < 12000; i++) {
    village.update(0.05, i * 0.05);
    frames++;
    const visible = animals.filter((actor) => actor.root.visible);
    assert.ok(visible.length <= 1);
    if (village.activeAnimal >= 0) {
      activeFrames++;
      appeared.add(village.activeAnimal);
      assert.equal(visible.length, 1);
    }
  }
  const fraction = activeFrames / frames;
  assert.ok(fraction > 0.15 && fraction < 0.55, `active fraction ${fraction}`);
  assert.ok(appeared.size >= 3, "四类带动物街坊都应有机会出现");
});

test("所有新增行走角色的路线随随机种子变化，不再固定同一条路线", () => {
  const a = villageLife(new Scene(), () => true, seeded(11));
  const b = villageLife(new Scene(), () => true, seeded(12));
  for (let i = 0; i < 1800; i++) {
    a.update(0.05, i * 0.05);
    b.update(0.05, i * 0.05);
  }
  const pa = a.actors.slice(4).map((actor) => actor.actor.x);
  const pb = b.actors.slice(4).map((actor) => actor.actor.x);
  assert.ok(pa.some((x, i) => Math.abs(x - pb[i]) > 0.2));
});

test("牵牲畜的队伍从屋门出来，领路人先进门、牲畜沿足迹跟到门口才隐去", () => {
  const doors = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
  ];
  const routeFrom = (sx, sz, tx, tz, radius) =>
    Math.hypot(tx - sx, tz - sz) <= radius ? [] : [[tx, tz]];
  const village = villageLife(new Scene(), () => true, seeded(8), {
    routeFrom,
    doors,
  });
  let steps = 0;
  while (village.activeAnimal < 0 && steps++ < 1200)
    village.update(0.05, steps * 0.05);
  assert.ok(village.activeAnimal >= 0);
  const entry = village.actors[village.activeAnimal];
  assert.equal(entry.type, "herder");
  assert.equal(entry.root.visible, true);
  assert.equal(entry.arriving, true, "should enter from a doorway first");
  let sawLeaving = false,
    sawLeaderGone = false,
    sawTow = false,
    guard = 0;
  while (village.activeAnimal >= 0 && guard++ < 6000) {
    village.update(0.05, steps++ * 0.05);
    if (entry.tow.visible) sawTow = true;
    if (entry.leaving) {
      sawLeaving = true;
      if (entry.leaderGone) {
        sawLeaderGone = true;
        assert.equal(entry.root.visible, false);
        assert.equal(entry.animalRoot.visible, true);
      } else assert.equal(entry.root.visible, true);
    }
  }
  assert.equal(village.activeAnimal, -1);
  assert.ok(sawLeaving && sawLeaderGone && sawTow);
  assert.equal(entry.root.visible, false);
  assert.equal(entry.animalRoot.visible, false);
  assert.ok(
    Math.min(
      ...doors.map((d) => Math.hypot(d.x - entry.actor.x, d.z - entry.actor.z)),
    ) < 0.3,
  );
  assert.ok(
    Math.min(
      ...doors.map((d) => Math.hypot(d.x - entry.tow.x, d.z - entry.tow.z)),
    ) < 0.3,
  );
});

test("四组带牲畜队伍在真实路线里只有前进时才改朝向，没有原地转整组的帧", () => {
  const village = villageLife(new Scene(), () => true, seeded(4));
  let previous = null,
    activeIndex = -1,
    changedHeading = 0,
    turnedInPlace = 0,
    sawHerder = false,
    behindChecks = 0,
    aheadChecks = 0,
    ropeChecked = false;
  for (let frame = 0; frame < 18000; frame++) {
    village.update(0.05, frame * 0.05);
    if (village.activeAnimal < 0) {
      previous = null;
      activeIndex = -1;
      continue;
    }
    const entry = village.actors[village.activeAnimal];
    if (entry.type === "herder") sawHerder = true;
    if (entry.type === "herder" && entry.root.visible && entry.tow.visible) {
      const gx = entry.tow.x - entry.actor.x,
        gz = entry.tow.z - entry.actor.z,
        gap = Math.hypot(gx, gz);
      if (gap > 0.15) {
        const dot =
          (gx * Math.sin(entry.actor.heading) +
            gz * Math.cos(entry.actor.heading)) /
          gap;
        behindChecks++;
        if (dot > 0.35) aheadChecks++;
      }
      if (!ropeChecked && entry.rope.visible) {
        assert.ok(
          Array.from(entry.rope.geometry.attributes.position.array).every(
            Number.isFinite,
          ),
        );
        ropeChecked = true;
      }
    }
    if (activeIndex === village.activeAnimal && previous) {
      const moved = Math.hypot(
        entry.actor.x - previous.x,
        entry.actor.z - previous.z,
      );
      const dh = Math.abs(
        Math.atan2(
          Math.sin(entry.actor.heading - previous.heading),
          Math.cos(entry.actor.heading - previous.heading),
        ),
      );
      if (dh > 0.015) {
        changedHeading++;
        if (moved < 0.0005) turnedInPlace++;
      }
    }
    previous = {
      x: entry.actor.x,
      z: entry.actor.z,
      heading: entry.actor.heading,
    };
    activeIndex = village.activeAnimal;
  }
  assert.ok(sawHerder);
  assert.ok(changedHeading > 20, "should have made guided turns");
  assert.equal(turnedInPlace, 0, "heading should only change while moving");
  assert.ok(behindChecks > 100, "follower should trail for a meaningful time");
  assert.equal(aheadChecks, 0, "livestock should follow behind its leader");
  assert.equal(ropeChecked, true, "dynamic rope should be positioned");
});
