import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { limits } from "./worldmap.js";
import {
  BAT_ROOSTS,
  FIREFLY_ZONES,
  OWL_PERCHES,
  nightWildlife,
} from "./night-wildlife.js";
import {
  NIGHT_WILDLIFE_MEANS,
  createNightSchedule,
  isNightHour,
} from "./night-wildlife-schedule.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function inBounds({ x, z }) {
  return (
    x >= limits.west &&
    x <= limits.east &&
    z >= limits.north &&
    z <= limits.south
  );
}

test("夜间动物点位都在云溪界内，三组互不重名且数量克制", () => {
  assert.deepEqual(Object.keys(NIGHT_WILDLIFE_MEANS), [
    "fireflies",
    "bats",
    "owl",
  ]);
  assert.equal(FIREFLY_ZONES.length, 5);
  assert.equal(BAT_ROOSTS.length, 6);
  assert.equal(OWL_PERCHES.length, 6);
  for (const z of FIREFLY_ZONES) {
    assert.ok(inBounds(z), z.id);
    assert.ok(z.count >= 10 && z.count <= 20, z.id);
    assert.ok(z.w > 0 && z.d > 0 && z.y > 0, z.id);
  }
  for (const r of BAT_ROOSTS) {
    assert.ok(inBounds(r), r.id);
    assert.ok(r.y >= 5 && r.y <= 8, r.id);
    assert.ok(r.rx > 1 && r.rz > 1, r.id);
  }
  for (const p of OWL_PERCHES) {
    assert.ok(inBounds(p), p.id);
    assert.ok(p.h >= 3 && p.h <= 6, p.id);
  }
  const ids = [...FIREFLY_ZONES, ...BAT_ROOSTS, ...OWL_PERCHES].map(
    (v) => v.id,
  );
  assert.equal(new Set(ids).size, ids.length);
});

test("夜间访客等待来自指数分布，只在夜间触发且正在出现时不会连发", () => {
  assert.equal(isNightHour(17.99), false);
  assert.equal(isNightHour(18), true);
  assert.equal(isNightHour(23.9), true);
  assert.equal(isNightHour(0), true);
  assert.equal(isNightHour(5.99), true);
  assert.equal(isNightHour(6), false);
  const random = seeded(42);
  const schedule = createNightSchedule(random);
  const counts = { fireflies: 0, bats: 0, owl: 0 };
  const hits = { fireflies: [], bats: [], owl: [] };
  for (let i = 0; i < 4 * 60 * 60 * 4; i++) {
    const time = i * 0.25;
    for (const kind of schedule.update(0.25, 23)) {
      counts[kind]++;
      hits[kind].push(time);
    }
  }
  assert.ok(counts.fireflies > counts.owl, "萤火虫应比猫头鹰更常出现");
  assert.ok(counts.owl > counts.bats, "蝙蝠应最罕见");
  assert.ok(counts.fireflies > 150 && counts.bats > 50);
  const gaps = hits.fireflies.slice(1).map((t, i) => t - hits.fireflies[i]);
  assert.ok(Math.max(...gaps) / Math.min(...gaps) > 3, "等待间隔应明显不等");
  assert.ok(new Set(gaps.map((g) => g.toFixed(2))).size > 20);

  const day = createNightSchedule(seeded(42));
  const before = day.pending();
  for (let i = 0; i < 2000; i++) assert.deepEqual(day.update(0.25, 12), []);
  assert.deepEqual(day.pending(), before);

  const busy = { fireflies: true, bats: true, owl: true };
  const busyBefore = schedule.pending();
  for (let i = 0; i < 2000; i++)
    assert.deepEqual(schedule.update(0.25, 23, busy), []);
  assert.deepEqual(schedule.pending(), busyBefore);
  assert.ok(NIGHT_WILDLIFE_MEANS.fireflies < NIGHT_WILDLIFE_MEANS.owl);
  assert.ok(NIGHT_WILDLIFE_MEANS.owl < NIGHT_WILDLIFE_MEANS.bats);
});

test("夜间场景会在夜里偶现三种访客，白天全部隐藏", () => {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-120, 120, 100, -100, 0.1, 500);
  camera.position.set(0, 120, 80);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const view = nightWildlife(scene, camera, seeded(7));
  const starts = { fireflies: 0, bats: 0, owl: 0 };
  let previous = {};
  for (let i = 0; i < 6000; i++) {
    view.update(0.1, 22, { snow: 0, canopy: 1 }, i * 0.1, camera);
    const now = view.getActive();
    for (const kind of Object.keys(starts)) {
      if (now[kind] && !previous[kind]) starts[kind]++;
    }
    previous = now;
  }
  for (const kind of Object.keys(starts))
    assert.ok(starts[kind] >= 1, kind + " should appear at night");

  view.update(0.1, 12, { snow: 0, canopy: 1 }, 601, camera);
  assert.deepEqual(view.getActive(), {
    fireflies: false,
    bats: false,
    owl: false,
  });
  for (const obj of scene.children) assert.equal(obj.visible, false);
});

test("雨天不出现萤火虫，正在亮的光点会立即隐去", () => {
  const camera = new T.OrthographicCamera(-120, 120, 100, -100, 0.1, 500);
  camera.position.set(0, 120, 80);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const rainy = nightWildlife(new T.Scene(), camera, seeded(7));
  for (let i = 0; i < 3000; i++) {
    rainy.update(0.1, 22, { snow: 0, canopy: 1 }, i * 0.1, camera, {
      amount: 0.42,
    });
    assert.equal(rainy.getActive().fireflies, false);
  }

  const view = nightWildlife(new T.Scene(), camera, seeded(7));
  let active = false;
  for (let i = 0; i < 3000 && !active; i++) {
    view.update(0.1, 22, { snow: 0, canopy: 1 }, i * 0.1, camera);
    active = view.getActive().fireflies;
  }
  assert.equal(active, true);
  view.update(0.1, 22, { snow: 0, canopy: 1 }, 300, camera, { amount: 0.42 });
  assert.equal(view.getActive().fireflies, false);
});
