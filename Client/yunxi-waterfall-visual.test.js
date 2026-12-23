import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Scene } from "three";
import { roads } from "./roads.js";
import { createJourney } from "./journey.js";
import { buildYunxiWaterfallVisual } from "./yunxi-waterfall-visual.js";

test("云溪观景台右侧新增可见的远望瀑布：高崖、动态水帘、青潭、白沫与涟漪", () => {
  const scene = new Scene();
  const wf = buildYunxiWaterfallVisual(scene);
  assert.equal(wf.root.name, "观景台右侧望川瀑");
  assert.ok(wf.crags.length >= 12);
  assert.equal(wf.falls.length, 6);
  assert.ok(wf.foam.length >= 12);
  assert.equal(wf.ripples.length, wf.falls.length * 2);
  assert.ok(wf.root.children.length >= 35);
  wf.update(2);
  for (const fall of wf.falls)
    assert.equal(fall.material.uniforms.uTime.value, 2);

  // 它在观景台（x=39, z=62.4）右手边的空地；有高度、有宽，不再只是点进去才看得见。
  wf.root.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(wf.root);

  assert.ok(box.max.x < 66.5 && box.max.x - box.min.x > 22);
  assert.ok(wf.root.rotation.y === Math.PI);
  assert.ok(box.max.y > 22 && box.max.z < 72);
  const [main, west, lower, east, ...split] = wf.falls.map((f) =>
    new Box3().setFromObject(f.mesh),
  );
  assert.ok(main.max.y - main.min.y >= 3.62 * 5);
  assert.ok(main.max.x - main.min.x >= 5.5);
  assert.ok(Math.abs(west.min.y - lower.max.y) < 0.1);
  for (const drop of split) assert.ok(Math.abs(east.min.y - drop.max.y) < 0.1);
  const grid = roads(scene, createJourney());
  for (const point of [
    [39, 60.4],
    [42.2, 63],
    [54, 71],
    [46, 58],
  ])
    assert.ok(grid.pass(...point));
  for (const point of [
    [54, 64],
    [54, 60],
    [48, 63],
  ])
    assert.ok(!grid.pass(...point));
  const world = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  assert.match(world, /buildYunxiWaterfallVisual\(scene\)/);
  assert.match(world, /boundaryWaterfall\.update\(\s*ambientTime,/);
});
