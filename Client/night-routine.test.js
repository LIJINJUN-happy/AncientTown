import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { resident } from "./villagers.js";
import { crowdWanderers, localWanderers } from "./ambient-crowd.js";
import { villageLife } from "./village-life.js";
import { nightWatch } from "./night-watch.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const straightRoute = (sx, sz, tx, tz, radius) =>
  Math.hypot(tx - sx, tz - sz) <= radius ? [] : [[tx, tz]];

function makeCrowd(count = 18) {
  const people = Array.from({ length: count }, () => null);
  for (let i = 6; i < count; i++) people[i] = resident(i);
  return crowdWanderers(people, () => true, seeded(5), {
    routeFrom: straightRoute,
    doors: [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
    ],
  });
}

test("21:00 后普通路人按各自作息逐步回家，深夜街上归零，黎明再从屋门出来", () => {
  const crowd = makeCrowd();
  let time = 0;
  const step = 0.05;
  const visibleCount = () =>
    [...crowd.states.values()].filter((state) => state.rendered).length;
  crowd.update(step, time, 18, 20.5);
  assert.equal(visibleCount(), 12);
  const leftAt = [];
  const wokeAt = [];
  let wasRendered = new Map(
    [...crowd.states].map(([i, state]) => [i, state.rendered]),
  );
  let wasLeaving = new Set();
  let start = 20.5;
  for (let frame = 0; frame < 2100; frame++) {
    time += step;
    // 加速走完 20:30 → 06:00，到 06:00 后保持清晨，让从门口回家的路径走完。
    const hour = frame < 1042 ? start + frame * 0.00833 : 6;
    crowd.update(step, time, 18, hour);
    for (const [i, state] of crowd.states) {
      if (state.leaving && !wasLeaving.has(i)) {
        wasLeaving.add(i);
        leftAt.push(hour);
      }
      if (state.rendered && !wasRendered.get(i)) wokeAt.push(hour);
      wasRendered.set(i, state.rendered);
    }
    if (hour >= 22) {
      assert.ok(leftAt.length >= 12, "all ordinary walkers should have left");
    }
  }
  assert.equal(leftAt.length, 12);
  assert.equal(wokeAt.length, 12);
  assert.ok(leftAt.every((h) => h >= 21));
  assert.ok(
    new Set(leftAt.map((h) => h.toFixed(2))).size > 5,
    "departures spread out",
  );
  assert.ok(Math.max(...leftAt) > 21.25, "not everyone leaves at 21:00 sharp");
  assert.ok(wokeAt.every((h) => h >= 5));
  assert.ok(
    new Set(wokeAt.map((h) => h.toFixed(2))).size > 3,
    "wake-up spread out",
  );
  assert.equal(visibleCount(), 12);
});

test("深夜二十二点后普通行人为零，极深夜保持空街", () => {
  const crowd = makeCrowd();
  let time = 0;
  // 先白天初始化，再直接跳到深夜并给足走回家的时间。
  crowd.update(0.05, time, 18, 20.5);
  for (let frame = 0; frame < 3000; frame++) {
    time += 0.05;
    crowd.update(0.05, time, 18, 23);
  }
  assert.equal([...crowd.states.values()].filter((s) => s.rendered).length, 0);
  for (let frame = 0; frame < 200; frame++) {
    time += 0.05;
    crowd.update(0.05, time, 18, 3.5);
  }
  assert.equal([...crowd.states.values()].filter((s) => s.rendered).length, 0);
});

test("周伯、阿婆与小满、阿豆夜里回家，牲畜队伍夜间不出门，天亮后恢复", () => {
  const doors = [
    { x: 2.2, z: 7.62 },
    { x: 9.2, z: 7.6 },
    { x: 6, z: 7.72 },
    { x: 4.4, z: 7.76 },
  ];
  const village = villageLife(new Scene(), () => true, seeded(8), {
    routeFrom: straightRoute,
    doors,
  });
  let time = 0;
  village.update(0.05, time, 20.5);
  const strollers = village.actors.slice(4);
  assert.equal(strollers.filter((a) => a.root.visible).length, 3);
  for (let frame = 0; frame < 1000; frame++) {
    time += 0.05;
    village.update(0.05, time, 22);
  }
  assert.equal(strollers.filter((a) => a.root.visible).length, 0);
  assert.equal(village.activeAnimal, -1, "no livestock team at night");
  for (let frame = 0; frame < 800; frame++) {
    time += 0.05;
    village.update(0.05, time, 5.8);
  }
  assert.equal(strollers.filter((a) => a.root.visible).length, 3);
  let appeared = false;
  for (let frame = 0; frame < 2000; frame++) {
    time += 0.05;
    village.update(0.05, time, 5.8);
    if (village.activeAnimal >= 0) {
      appeared = true;
      break;
    }
  }
  assert.equal(appeared, true, "livestock visits resume after dawn");
});

test("深夜只留下提灯更夫和两名夜归人，天亮前他们走回屋门再回家", () => {
  const doors = [
    { x: 5.2, z: 7.75 },
    { x: -1.4, z: 7.85 },
    { x: 11.5, z: 8 },
  ];
  const watch = nightWatch(new Scene(), () => true, seeded(6), {
    routeFrom: straightRoute,
    doors,
  });
  let time = 0;
  watch.update(0.05, time, 20.5);
  assert.ok(watch.actors.every((a) => !a.root.visible));
  assert.ok(watch.actors[0].lantern, "watchman carries a lantern");
  for (let frame = 0; frame < 100; frame++) {
    time += 0.05;
    watch.update(0.05, time, 21);
  }
  assert.equal(watch.actors[0].root.visible, true, "watchman comes out first");
  assert.equal(watch.actors[1].root.visible, false);
  for (let frame = 0; frame < 200; frame++) {
    time += 0.05;
    watch.update(0.05, time, 21.5);
  }
  assert.equal(watch.actors.filter((a) => a.root.visible).length, 3);
  for (let frame = 0; frame < 200; frame++) {
    time += 0.05;
    watch.update(0.05, time, 3);
  }
  assert.equal(watch.actors.filter((a) => a.root.visible).length, 3);
  for (let frame = 0; frame < 800; frame++) {
    time += 0.05;
    watch.update(0.05, time, 4.99);
  }
  assert.equal(watch.actors.filter((a) => a.root.visible).length, 0);
});

test("深夜加载不会先铺满路人：普通镇民初始就在屋里", () => {
  const m = resident(4);
  m.position.set(4, 0.021, 7.7);
  m.rotation.y = 0.4;
  const locals = localWanderers([{ m, kind: 4 }], () => true, seeded(10), {
    routeFrom: straightRoute,
    doors: [{ x: 4, z: 7.7 }],
  });
  locals.update(0.05, 0, 23);
  assert.equal(m.visible, false);
  const crowd = makeCrowd();
  crowd.update(0.05, 0, 18, 23);
  assert.equal([...crowd.states.values()].filter((s) => s.rendered).length, 0);
  const watch = nightWatch(new Scene(), () => true, seeded(6), {
    routeFrom: straightRoute,
    doors: [{ x: 5.2, z: 7.75 }],
  });
  watch.update(0.05, 0, 23);
  assert.equal(watch.actors.filter((a) => a.root.visible).length, 3);
});
