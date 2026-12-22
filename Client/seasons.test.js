import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DAYS_PER_SEASON,
  DAYS_PER_YEAR,
  SECONDS_PER_GAME_DAY,
  SECONDS_PER_GAME_HOUR,
  SEASONS,
  calendarAt,
  seasonLook,
} from "./seasons.js";

test("30 分钟一天，仍是 7 天一季、28 天一年", () => {
  assert.equal(SECONDS_PER_GAME_HOUR, 75);
  assert.equal(SECONDS_PER_GAME_DAY, 30 * 60);
  assert.equal(DAYS_PER_SEASON, 7);
  assert.equal(DAYS_PER_YEAR, 28);
  assert.deepEqual(SEASONS, ["春", "夏", "秋", "冬"]);
});

test("四季按累计游戏天数循环，而不是按现实日期", () => {
  assert.deepEqual(
    [0, 6, 7, 13, 14, 20, 21, 27, 28, 35].map(
      (day) => calendarAt(day, 12).season,
    ),
    ["春", "春", "夏", "夏", "秋", "秋", "冬", "冬", "春", "夏"],
  );
  assert.equal(calendarAt(27, 23).season, "冬");
  assert.equal(calendarAt(27, 23).dayOfSeason, 7);
  assert.equal(calendarAt(28, 0).year, 2);
  assert.equal(calendarAt(28, 0).season, "春");
  assert.equal(calendarAt(28, 0).dayOfSeason, 1);
  assert.equal(calendarAt(28, 0).seasonProgress, 0);
  // 一天中的小时会让季节内进度平滑推进，但季节标签仍只在换日时切换。
  assert.equal(calendarAt(7, 23.5).season, "夏");
  assert.ok(calendarAt(7, 23.5).seasonProgress > 0.139);
  assert.equal(calendarAt(7, 23.5).season, calendarAt(7, 0).season);
  assert.notEqual(
    calendarAt(7, 23.5).seasonProgress,
    calendarAt(7, 0).seasonProgress,
  );
});

test("四季场景参数连续、有限且落在 0..1", () => {
  let previous;
  for (let i = 0; i <= 28 * 24 * 2; i++) {
    const day = Math.floor(i / 48);
    const hour = (i % 48) / 2;
    const look = seasonLook(day, hour);
    for (const key of [
      "canopy",
      "spring",
      "autumn",
      "leaves",
      "snow",
      "snowfall",
      "petals",
    ]) {
      assert.ok(Number.isFinite(look[key]), `${key} at ${day}/${hour}`);
      assert.ok(
        look[key] >= 0 && look[key] <= 1,
        `${key}=${look[key]} at ${day}/${hour}`,
      );
    }
    assert.equal(look.tint.length, 3);
    assert.equal(look.blossomTint.length, 3);
    assert.ok(look.blossomTint.every((v) => Number.isFinite(v) && v >= 0));
    if (previous) {
      // 30 分钟采样下不应出现突变；跨年也一样。
      for (const key of [
        "canopy",
        "spring",
        "autumn",
        "leaves",
        "snow",
        "snowfall",
        "petals",
      ]) {
        assert.ok(
          Math.abs(look[key] - previous[key]) < 0.085,
          `${key} jumped at ${day}/${hour}`,
        );
      }
    }
    previous = look;
  }
  const endYear = seasonLook(28, 0);
  const start = seasonLook(0, 0);
  for (const key of [
    "canopy",
    "spring",
    "autumn",
    "leaves",
    "snow",
    "snowfall",
    "petals",
  ])
    assert.ok(
      Math.abs(endYear[key] - start[key]) < 1e-12,
      `${key} does not wrap`,
    );
});

test("春夏秋冬的变化符合要求：春舒、夏茂、秋叶少、冬雪由盛转轻", () => {
  const spring = seasonLook(2, 12);
  const lateSpring = seasonLook(6, 12);
  const summer = seasonLook(10, 12);
  const autumn = seasonLook(17, 12);
  const winterStart = seasonLook(22, 6);
  const winterEnd = seasonLook(27, 18);
  const earlySpring = seasonLook(0, 6);
  assert.ok(earlySpring.snow > 0.05, "早春清晨还有一点残雪");
  assert.ok(lateSpring.snow < 0.03, "晚春残雪应消融");
  assert.ok(seasonLook(0, 9).snow < 0.2, "初春上午进入游戏时不应还是隆冬雪原");
  assert.ok(
    spring.spring > 0.75 && spring.canopy < summer.canopy,
    "春天应新绿舒展、尚未到盛夏树冠",
  );
  assert.ok(
    summer.canopy >= spring.canopy &&
      summer.autumn < 0.01 &&
      summer.snowfall === 0,
  );
  assert.ok(autumn.autumn > 0.7 && autumn.leaves > 0.5);
  assert.equal(spring.leaves, 0, "春花与秋叶不是同一种效果");
  assert.ok(
    winterStart.snowfall > winterEnd.snowfall,
    "入冬大雪，冬末转为小雪",
  );
  assert.ok(
    winterEnd.snowfall > 0 && winterEnd.snow > 0.25,
    "冬末仍小雪飘飘并留有积雪",
  );
  assert.ok(winterEnd.snow > 0.7, "冬末仍有可见积雪，随后由春融消去");
  assert.equal(autumn.snowfall, 0);
});

test("春天气候不会让秋色或积雪粒子出现在盛夏", () => {
  const look = seasonLook(12, 15);
  assert.equal(look.spring, 0);
  assert.equal(look.autumn, 0);
  assert.equal(look.leaves, 0);
  assert.equal(look.snow, 0);
  assert.equal(look.snowfall, 0);
  assert.equal(look.petals, 0);
  assert.ok(
    look.tint[1] >= look.tint[0] && look.tint[1] >= look.tint[2],
    "盛夏应以浓绿为主",
  );
});
