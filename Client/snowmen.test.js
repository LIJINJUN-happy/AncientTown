import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { limits } from "./worldmap.js";
import { seasonLook } from "./seasons.js";
import { snowmanPlan } from "./snowman-schedule.js";
import { createSnowmen, SNOWMAN_SITES } from "./snowmen.js";

test("雪人候选点有 24 个、互不重叠且都在云溪界内", () => {
  assert.equal(SNOWMAN_SITES.length, 24);
  assert.equal(
    new Set(SNOWMAN_SITES.map((s) => `${s.x},${s.z}`)).size,
    SNOWMAN_SITES.length,
  );
  for (const site of SNOWMAN_SITES) {
    assert.ok(site.x >= limits.west && site.x <= limits.east);
    assert.ok(site.z >= limits.north && site.z <= limits.south);
  }
});

test("冬季雪人日只显示日程选中的 3–4 个雪人，雪停或非冬季全部隐藏", () => {
  const scene = new T.Scene();
  const view = createSnowmen(scene);
  assert.equal(view.groups.length, SNOWMAN_SITES.length);
  for (const group of view.groups) {
    assert.equal(group.visible, false);
    assert.equal(group.userData.snowman, true);
  }

  const look = seasonLook(26, 12); // 第一年冬月初六：第一年的雪人日
  const plan = snowmanPlan(look, SNOWMAN_SITES.length);
  assert.ok(plan && plan.count >= 3 && plan.count <= 4);
  view.update(look);
  const shown = [];
  view.groups.forEach((group, i) => {
    assert.equal(group.visible, plan.sites.includes(i));
    if (group.visible) {
      shown.push(i);
      const size = new T.Box3().setFromObject(group).getSize(new T.Vector3());
      assert.ok(size.y > 1 && size.y < 1.7, `snowman height ${size.y}`);
      assert.equal(group.position.x, SNOWMAN_SITES[i].x);
      assert.equal(group.position.z, SNOWMAN_SITES[i].z);
      assert.ok(group.position.y > -0.5 && group.position.y < 0.5);
    }
  });
  assert.deepEqual(
    shown.sort((a, b) => a - b),
    [...plan.sites].sort((a, b) => a - b),
  );

  view.update({ ...look, snowfall: 0 });
  for (const group of view.groups) assert.equal(group.visible, false);
  view.update(look);
  assert.ok(view.groups.some((group) => group.visible));
  view.update({ ...look, seasonIndex: 1 });
  for (const group of view.groups) assert.equal(group.visible, false);
});
