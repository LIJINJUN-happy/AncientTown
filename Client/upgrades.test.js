import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { spots } from "./land.js";
import { buildUpgrades, levelName, levelNames } from "./upgrades.js";

test("18 处镇务地标各有四档等级名称，升级层按 level 显隐", () => {
  assert.equal(levelNames.length, 18);
  for (const [i, names] of levelNames.entries()) {
    assert.equal(names.length, 4, "site " + i);
    assert.equal(new Set(names).size, 4);
    assert.equal(levelName(i, 4), names[3]);
  }
  const scene = new Scene();
  let levels = new Array(18).fill(1);
  const update = buildUpgrades(scene, {
    spotX: (i) => spots[i][0],
    spotZ: (i) => spots[i][2],
    levels: () => levels,
  });
  assert.equal(scene.children.length, 55);
  assert.equal(scene.children.filter((m) => m.visible).length, 1); // 只有 1 级稻香田
  for (const { geometry } of scene.children) {
    if (!geometry) continue;
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
    if (geometry.attributes.uv)
      assert.equal(
        geometry.attributes.uv.count,
        geometry.attributes.position.count,
      );
  }
  levels = new Array(18).fill(4);
  update(levels);
  assert.equal(scene.children.filter((m) => m.visible).length, 52);
  // 只升高稻香田：四档样貌互斥，只剩“金穗丰年”一层。
  levels = new Array(18).fill(1);
  levels[0] = 2;
  update(levels);
  assert.equal(scene.children.filter((m) => m.visible).length, 1);
  levels[0] = 4;
  update(levels);
  assert.equal(scene.children.filter((m) => m.visible).length, 1);
});
