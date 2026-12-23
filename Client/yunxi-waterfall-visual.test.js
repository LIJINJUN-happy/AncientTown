import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Scene } from "three";
import { buildYunxiWaterfallVisual } from "./yunxi-waterfall-visual.js";

test("云溪观景台右侧新增可见的远望瀑布：高崖、动态水帘、青潭、白沫与涟漪", () => {
  const scene = new Scene();
  const wf = buildYunxiWaterfallVisual(scene);
  assert.equal(wf.root.name, "观景台右侧望川瀑");
  assert.equal(wf.crags.length, 7);
  assert.equal(wf.falls.length, 3);
  assert.ok(wf.foam.length >= 12);
  assert.equal(wf.ripples.length, 4);
  assert.ok(wf.root.children.length >= 35);
  wf.update(2);
  for (const fall of wf.falls)
    assert.equal(fall.material.uniforms.uTime.value, 2);

  // 它在观景台（x=39, z=62.4）右手边的空地；有高度、有宽，不再只是点进去才看得见。
  wf.root.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(wf.root);
  assert.ok(box.min.x > 41 && box.max.x < 48, "瀑布应在观景台右侧");
  assert.ok(box.min.z > 60 && box.max.z < 67, "瀑布应在观景台近侧的可见空地");
  assert.ok(box.max.y - box.min.y > 4, "山体与水帘应有明显高度");
  assert.ok(box.max.x - box.min.x > 4, "高山应有足够体量");

  const world = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  assert.match(world, /buildYunxiWaterfallVisual\(scene\)/);
  assert.match(world, /boundaryWaterfall\.update\(ambientTime\)/);
});
