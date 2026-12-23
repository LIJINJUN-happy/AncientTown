import test from "node:test";
import assert from "node:assert/strict";
import { INTERIORS, INTERIOR_BUILDERS } from "./interior.js";
import { TOWN_INTERIORS, TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";
import {
  INTERIOR_TALK_RANGE,
  INTERIOR_WALK_RADIUS,
  createInteriorWalk,
  interiorStairs,
} from "./interior-walk.js";

const rooms = { ...INTERIORS, ...TOWN_INTERIORS };
const builders = { ...INTERIOR_BUILDERS, ...TOWN_INTERIOR_BUILDERS };
const floors = {
  qinglanQinglou: ["qinglanQinglou2"],
  qinglanQinglou2: ["qinglanQinglou", "qinglanQinglou3"],
  qinglanQinglou3: ["qinglanQinglou2"],
};

test("三镇 48 间内景：从门口都能走到每位人物身边，活动区域连通且不与家具重叠", () => {
  assert.equal(Object.keys(builders).length, 48);
  assert.equal(Object.keys(rooms).length, 48);
  for (const [id, build] of Object.entries(builders)) {
    const entry = build();
    const walk = createInteriorWalk(id, entry, { rooms });
    walk.enter();
    assert.ok(walk.rects.length > 0, `${id} 应有家具/墙体碰撞`);
    assert.ok(walk.canStand(walk.x, walk.z), `${id} 入口应可站立`);

    let free = 0,
      reachable = 0;
    const component = walk.component(walk.nearestCell(walk.x, walk.z));
    for (let i = 0; i < walk.walkable.length; i++) {
      if (walk.walkable[i]) free++;
      if (component[i] !== -1) reachable++;
    }
    assert.ok(
      reachable / free >= 0.8,
      `${id} 只有 ${((reachable / free) * 100).toFixed(1)}% 的可行走地面能到达`,
    );

    for (const actor of entry.actors) {
      const x = actor.model.position.x,
        z = actor.model.position.z;
      const route = walk.routeNearest(x, z, INTERIOR_TALK_RANGE - 0.1);
      assert.ok(route, `${id} 走不到 ${actor.name}`);
      for (const [px, pz] of route)
        assert.ok(
          walk.canStand(px, pz),
          `${id} → ${actor.name} 的路线穿过了家具`,
        );
      if (route.length) {
        const [px, pz] = route.at(-1);
        assert.ok(
          Math.hypot(px - x, pz - z) <= INTERIOR_TALK_RANGE,
          `${id} 只能隔太远与 ${actor.name} 说话`,
        );
      }
    }
    const prompt = walk.getPrompt();
    assert.equal(prompt?.kind, "exit", `${id} 进门口应提示可离开`);
  }
});

test("室内步行由真实按键驱动：移动时始终合法，走到主理身边后触发交谈", () => {
  const entry = INTERIOR_BUILDERS.pharmacy();
  const talks = [];
  let exits = 0;
  const walk = createInteriorWalk("pharmacy", entry, {
    rooms,
    onTalk: (index) => talks.push(index),
    onExit: () => exits++,
  });
  walk.enter();
  assert.equal(walk.getPrompt().kind, "exit");
  walk.interact();
  assert.equal(exits, 1, "站在进门落点按 E 应能走出门外");
  entry.camera.updateMatrixWorld();
  walk.keydown({ code: "KeyW", key: "w" });
  for (let i = 0; i < 30; i++) {
    walk.update(1 / 60, i / 60, entry.camera, true);
    assert.ok(walk.canStand(walk.x, walk.z), "按键移动不应穿进柜台或货架");
  }
  walk.keyup({ code: "KeyW", key: "w" });
  assert.ok(
    Math.hypot(walk.x - walk.entrance.x, walk.z - walk.entrance.z) > 0.2,
    "按住 W 应让主角实际移动",
  );

  walk.enter();
  walk.goToActor(0);
  for (let i = 0; i < 600 && !talks.length; i++) {
    walk.update(0.1, i / 10, entry.camera, true);
    assert.ok(walk.canStand(walk.x, walk.z));
  }
  assert.deepEqual(talks, [0]);

  walk.enter();
  walk.moveVector(100, 100);
  assert.ok(walk.canStand(walk.x, walk.z));
  assert.ok(
    walk.x <= walk.bounds.maxX - INTERIOR_WALK_RADIUS + 1e-9 &&
      walk.z <= walk.bounds.maxZ - INTERIOR_WALK_RADIUS + 1e-9,
    "不能穿过外边界",
  );
});

test("倚翠楼三层都有楼梯：梯口可走到、提示指向正确楼层，按 E 后从对面梯口返回", () => {
  for (const [id, targets] of Object.entries(floors)) {
    assert.deepEqual(
      interiorStairs(id).map((stair) => stair.target),
      targets,
    );
    const entry = TOWN_INTERIOR_BUILDERS[id]();
    let chosen = null;
    const walk = createInteriorWalk(id, entry, {
      rooms: TOWN_INTERIORS,
      onStairs: (target) => (chosen = target),
    });
    walk.enter();
    assert.equal(walk.stairs.length, targets.length);
    for (const stair of walk.stairs) {
      assert.ok(
        walk.canStand(stair.ax, stair.az),
        `${id} ${stair.label} 站位不可走`,
      );
      const route = walk.routeNearest(stair.ax, stair.az, 0.1);
      assert.ok(route, `${id} 走不到 ${stair.label}`);
      assert.match(stair.label, /^(上楼|下楼) · /);
      assert.ok(
        entry.scene.getObjectByName("室内楼梯 · " + stair.id),
        `${id} 缺少可见楼梯模型`,
      );
    }

    const first = walk.stairs[0];
    walk.x = first.ax;
    walk.z = first.az;
    assert.deepEqual(walk.getPrompt(), {
      kind: "stairs",
      score: 0,
      label: first.label,
      target: first.target,
    });
    assert.equal(walk.interact(), true);
    assert.equal(chosen, first.target);

    for (const stair of walk.stairs) {
      const targetEntry = TOWN_INTERIOR_BUILDERS[stair.target]();
      const targetWalk = createInteriorWalk(stair.target, targetEntry, {
        rooms: TOWN_INTERIORS,
      });
      targetWalk.enter(id);
      const back = targetWalk.stairs.find(
        (candidate) => candidate.target === id,
      );
      assert.ok(back, `${stair.target} 没有返回 ${id} 的梯口`);
      assert.ok(
        Math.hypot(targetWalk.x - back.ax, targetWalk.z - back.az) < 1e-6,
        `${id} → ${stair.target} 应落在对应梯口`,
      );
      assert.ok(targetWalk.canStand(targetWalk.x, targetWalk.z));
      assert.equal(targetWalk.getPrompt().kind, "stairs");
      assert.equal(targetWalk.getPrompt().target, id);
    }
  }
  assert.equal(interiorStairs("pharmacy").length, 0);
});
