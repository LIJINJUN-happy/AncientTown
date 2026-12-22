import test from "node:test";
import assert from "node:assert/strict";
import { snowmanDaysForYear, snowmanPlan } from "./snowman-schedule.js";
import { seasonLook } from "./seasons.js";

const SITE_COUNT = 24;

test("每个冬天 1–2 个雪人日，每次 3 或 4 处；同年稳定，多年有变化", () => {
  let sawThree = false;
  let sawFour = false;
  let sawTwoDays = false;
  for (let year = 1; year <= 80; year++) {
    const days = snowmanDaysForYear(year);
    assert.ok(days.length >= 1 && days.length <= 2, `year ${year}`);
    assert.equal(new Set(days.map((d) => d.dayOfSeason)).size, days.length);
    assert.deepEqual(days, snowmanDaysForYear(year));
    if (days.length === 2) sawTwoDays = true;
    for (const entry of days) {
      assert.ok(entry.dayOfSeason >= 1 && entry.dayOfSeason <= 7);
      assert.ok(entry.count === 3 || entry.count === 4);
      if (entry.count === 3) sawThree = true;
      else sawFour = true;
    }
  }
  assert.ok(sawThree && sawFour && sawTwoDays);
  assert.notDeepEqual(snowmanDaysForYear(1), snowmanDaysForYear(2));
});

test("雪人只在冬季有积雪且正在下雪时出现，地点为不重复的 3–4 个", () => {
  const picksByYear = new Set();
  for (let year = 1; year <= 30; year++) {
    const days = snowmanDaysForYear(year);
    for (let dayOfSeason = 1; dayOfSeason <= 7; dayOfSeason++) {
      const day = (year - 1) * 28 + 21 + (dayOfSeason - 1);
      const look = seasonLook(day, 12);
      const plan = snowmanPlan(look, SITE_COUNT);
      const expected = days.find((d) => d.dayOfSeason === dayOfSeason);
      if (!expected) {
        assert.equal(plan, null, `${year}/${dayOfSeason}`);
        continue;
      }
      assert.ok(plan, `${year}/${dayOfSeason} should be a snowman day`);
      assert.equal(plan.count, expected.count);
      assert.equal(plan.sites.length, expected.count);
      assert.equal(new Set(plan.sites).size, expected.count);
      for (const i of plan.sites) assert.ok(i >= 0 && i < SITE_COUNT);
      assert.deepEqual(plan.sites, snowmanPlan(look, SITE_COUNT).sites);
      if (dayOfSeason === days[0].dayOfSeason)
        picksByYear.add(plan.sites.join(","));
    }
  }
  assert.ok(picksByYear.size > 5, "不同年份的地点应会变化");

  const activeLook = seasonLook(26, 12); // 第一年冬月初六，雪人日
  assert.ok(snowmanPlan(activeLook, SITE_COUNT));
  assert.equal(
    snowmanPlan({ ...activeLook, seasonIndex: 0 }, SITE_COUNT),
    null,
  );
  assert.equal(snowmanPlan({ ...activeLook, snow: 0.2 }, SITE_COUNT), null);
  assert.equal(snowmanPlan({ ...activeLook, snowfall: 0 }, SITE_COUNT), null);
  assert.equal(snowmanPlan(null, SITE_COUNT), null);
});
