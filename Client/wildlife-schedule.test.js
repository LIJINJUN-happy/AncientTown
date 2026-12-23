import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWildlifeSchedule,
  exponentialWait,
  isDaylightHour,
  WILDLIFE_MEANS,
} from "./wildlife-schedule.js";
import { CAT_COATS, DOG_COATS } from "./wildlife-models.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test("四只狗里三只是街坊流浪狗，元宝固定在杂货铺门口", () => {
  assert.equal(DOG_COATS.length, 4);
  assert.equal(DOG_COATS.filter((dog) => dog.role === "guard").length, 1);
  assert.equal(DOG_COATS.filter((dog) => dog.role === "wander").length, 3);
  const guard = DOG_COATS.find((dog) => dog.role === "guard");
  assert.equal(guard.name, "元宝");
  assert.equal(guard.shop, "云溪杂货铺");
  for (const dog of DOG_COATS) {
    assert.ok(dog.home.every(Number.isFinite));
    // 外观调校：狗在旧尺寸上收小约一成，但仍比猫大一圈。
    assert.ok(dog.scale >= 0.7 && dog.scale <= 0.76);
  }
  assert.equal(new Set(DOG_COATS.map((dog) => dog.name)).size, 4);
});

test("两只流浪猫各有街巷落脚点，不跟狗抢看门的位置", () => {
  assert.equal(CAT_COATS.length, 2);
  assert.deepEqual(
    CAT_COATS.map((cat) => cat.name),
    ["橘座", "乌梅"],
  );
  for (const cat of CAT_COATS) {
    assert.equal(cat.role, "wander");
    assert.equal(cat.species, "cat");
    assert.ok(cat.roam > 2 && cat.speed > 0);
    assert.ok(cat.home.every(Number.isFinite));
    assert.ok(cat.scale >= 0.55 && cat.scale <= 0.58);
    assert.ok(
      !DOG_COATS.some(
        (dog) => dog.home[0] === cat.home[0] && dog.home[1] === cat.home[1],
      ),
    );
  }
});

test("偶现等待来自指数分布，不是固定时长", () => {
  const random = seeded(9);
  const waits = Array.from({ length: 20000 }, () =>
    exponentialWait(10, random),
  );
  const mean = waits.reduce((a, b) => a + b, 0) / waits.length;
  assert.ok(Math.abs(mean - 10) < 0.25, `mean=${mean}`);
  assert.ok(Math.min(...waits) < 0.2);
  assert.ok(Math.max(...waits) > 40);
  assert.ok(new Set(waits.map((v) => v.toFixed(3))).size > 12000);
  assert.notDeepEqual(
    createWildlifeSchedule(seeded(1)).pending(),
    createWildlifeSchedule(seeded(2)).pending(),
  );
});

test("白天随机等待，夜间不触发，正在飞的那类不会连发", () => {
  assert.equal(isDaylightHour(5.99), false);
  assert.equal(isDaylightHour(6), true);
  assert.equal(isDaylightHour(17.99), true);
  assert.equal(isDaylightHour(18), false);
  const random = seeded(42);
  const schedule = createWildlifeSchedule(random);
  const counts = { birds: 0, geese: 0, eagle: 0 };
  const hits = { birds: [], geese: [], eagle: [] };
  for (let i = 0; i < 4 * 60 * 60 * 4; i++) {
    const time = i * 0.25;
    for (const kind of schedule.update(0.25, 12)) {
      counts[kind]++;
      hits[kind].push(time);
    }
  }
  assert.ok(counts.birds > counts.geese, "小鸟应比大雁更常见");
  assert.ok(counts.geese > counts.eagle, "老鹰最罕见");
  assert.ok(counts.birds > 250 && counts.eagle > 20);
  const gaps = hits.birds.slice(1).map((t, i) => t - hits.birds[i]);
  assert.ok(Math.max(...gaps) / Math.min(...gaps) > 3, "等待间隔应明显不等");
  assert.ok(new Set(gaps.map((g) => g.toFixed(2))).size > 20);

  const night = createWildlifeSchedule(seeded(42));
  for (let i = 0; i < 2000; i++) assert.deepEqual(night.update(0.25, 23), []);
  const busy = { birds: true, geese: true, eagle: true };
  const before = schedule.pending();
  for (let i = 0; i < 2000; i++)
    assert.deepEqual(schedule.update(0.25, 12, busy), []);
  assert.deepEqual(schedule.pending(), before);
  assert.deepEqual(Object.keys(WILDLIFE_MEANS), ["birds", "geese", "eagle"]);
});
