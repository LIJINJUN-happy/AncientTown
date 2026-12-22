import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  DRY,
  RAIN_KINDS,
  rainAgeHours,
  rainAt,
  rainDaysForYear,
} from "./rain-schedule.js";
import { rainWeather } from "./rain-weather.js";

test("春雨与夏雨各 1–2 天，秋冬无雨，同年稳定、隔年变化", () => {
  const seenKinds = new Set();
  let twoDaySpring = false;
  let oneDaySummer = false;
  for (let year = 1; year <= 40; year++) {
    for (const season of [0, 1]) {
      const days = rainDaysForYear(year, season);
      assert.ok(days.length >= 1 && days.length <= 2, `${year}/${season}`);
      assert.equal(new Set(days.map((d) => d.dayOfSeason)).size, days.length);
      for (const d of days) {
        assert.ok(d.dayOfSeason >= 1 && d.dayOfSeason <= 7);
        if (season === 0) assert.equal(d.kind, "drizzle");
        else {
          assert.ok(d.kind === "light" || d.kind === "heavy");
          seenKinds.add(d.kind);
        }
      }
      assert.deepEqual(days, rainDaysForYear(year, season));
      if (season === 0 && days.length === 2) twoDaySpring = true;
      if (season === 1 && days.length === 1) oneDaySummer = true;
    }
    for (const season of [2, 3])
      assert.deepEqual(rainDaysForYear(year, season), []);
  }
  assert.ok(twoDaySpring && oneDaySummer);
  assert.deepEqual(seenKinds, new Set(["light", "heavy"]));
  assert.notDeepEqual(rainDaysForYear(1, 0), rainDaysForYear(2, 0));
  assert.ok(Object.keys(RAIN_KINDS).every((k) => RAIN_KINDS[k].amount > 0));
});

test("rainAt 只命中雨日，支持验收用雨天覆盖，其他季节保持干燥", () => {
  const springs = rainDaysForYear(1, 0);
  const wet = springs[0];
  const state = rainAt({
    year: 1,
    seasonIndex: 0,
    dayOfSeason: wet.dayOfSeason,
  });
  assert.equal(state.kind, "drizzle");
  const dryDay = [1, 2, 3, 4, 5, 6, 7].find(
    (d) => !springs.some((x) => x.dayOfSeason === d),
  );
  assert.equal(
    rainAt({ year: 1, seasonIndex: 0, dayOfSeason: dryDay }).kind,
    "dry",
  );
  assert.equal(rainAt({ year: 1, seasonIndex: 2, dayOfSeason: 1 }).kind, "dry");
  assert.equal(rainAt({ year: 1, seasonIndex: 3, dayOfSeason: 1 }).kind, "dry");
  assert.deepEqual(rainAt(null), { ...DRY });
  assert.equal(
    rainAt({ year: 1, seasonIndex: 3, dayOfSeason: 1 }, "heavy").kind,
    "heavy",
  );
  assert.equal(
    rainAt({ year: 1, seasonIndex: 0, dayOfSeason: dryDay }, "light").amount,
    RAIN_KINDS.light.amount,
  );
  assert.ok(RAIN_KINDS.heavy.amount > RAIN_KINDS.light.amount);
  assert.ok(RAIN_KINDS.light.amount > RAIN_KINDS.drizzle.amount);
});

test("rainWeather 雨丝与雨脚按雨量显隐，持续更新不产生非有限坐标", () => {
  const scene = new T.Scene();
  const view = rainWeather(scene);
  const camera = new T.OrthographicCamera(-20, 20, 14, -14, 0.1, 100);
  camera.position.set(0, 30, 30);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const target = new T.Vector3(0, 0, 0);
  view.update({ kind: "dry", amount: 0 }, 0.016, 1, target, camera, 1);
  assert.equal(view.lines.visible, false);
  assert.equal(view.splashes.visible, false);

  view.update({ kind: "drizzle", amount: 0.42 }, 0.016, 1, target, camera, 1);
  assert.equal(view.lines.visible, true);
  const drizzleCount = view.lines.geometry.drawRange.count;
  assert.ok(drizzleCount > 0);
  view.update({ kind: "heavy", amount: 0.9 }, 0.016, 1.1, target, camera, 1);
  const heavyCount = view.lines.geometry.drawRange.count;
  assert.ok(heavyCount > drizzleCount);
  for (let i = 0; i < 20; i++)
    view.update(
      { kind: "heavy", amount: 0.9 },
      0.016,
      1.2 + i * 0.016,
      target,
      camera,
      1,
    );
  const positions = view.lines.geometry.attributes.position.array;
  for (let i = 0; i < heavyCount; i += 37)
    assert.ok(Number.isFinite(positions[i]), "rain position finite");

  view.update({ kind: "dry", amount: 0 }, 0.016, 2, target, camera, 1);
  assert.equal(view.lines.visible, false);
  assert.equal(view.splashes.visible, false);
});

test("连续雨日的雨龄会累计，不会在午夜归零；非雨日为 0", () => {
  const springDay = { year: 3, seasonIndex: 0, dayOfSeason: 3 };
  assert.equal(rainAt(springDay).kind, "drizzle");
  assert.equal(rainAgeHours(springDay, 10), 34); // 前一天也是雨日
  assert.equal(
    rainAgeHours({ year: 3, seasonIndex: 0, dayOfSeason: 2 }, 10),
    10,
  );
  assert.equal(
    rainAgeHours({ year: 3, seasonIndex: 0, dayOfSeason: 1 }, 10),
    0,
  );
  assert.equal(
    rainAgeHours({ year: 3, seasonIndex: 0, dayOfSeason: 2 }, 7, "heavy"),
    7,
  );
  // 第 9 年春末第 7 天接夏季第 1 天也是连雨；跨季雨龄继续累计。
  assert.equal(
    rainAt({ year: 9, seasonIndex: 1, dayOfSeason: 1 }).kind !== "dry",
    true,
  );
  assert.equal(
    rainAgeHours({ year: 9, seasonIndex: 1, dayOfSeason: 1 }, 2),
    26,
  );
});
