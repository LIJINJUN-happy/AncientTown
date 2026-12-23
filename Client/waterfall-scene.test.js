import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Scene } from "three";
import { buildWaterfallScene, WATERFALL_VIEWS } from "./waterfall-scene.js";

test("望川瀑是独立的大幅悬瀑场景：三重水帘、巨岩、深潭、水雾都随帧更新", () => {
  const scene = new Scene();
  const wf = buildWaterfallScene(scene);
  assert.equal(wf.falls.length, 3);
  assert.ok(wf.crags.length >= 8);
  assert.ok(Math.max(...wf.crags.map((crag) => crag.height)) >= 24);
  assert.ok(wf.foam.length >= 24);
  assert.equal(wf.ripples.length, 7);
  assert.ok(scene.children.length > 60);
  assert.equal(wf.pool.material.map, null, "Node 无 canvas 时仍可用纯色兜底");
  const mesh = scene.children.find(
    (child) => child.geometry?.attributes?.color,
  );
  assert.ok(mesh, "主岩有高度明暗渐变");

  const before = wf.mist.positions.slice(0, 30);
  const sprayBefore = wf.spray.positions.slice(0, 15);
  const foamBefore = wf.foam[0].mesh.scale.x;
  wf.update(2.5);
  assert.equal(wf.falls[1].material.uniforms.uTime.value, 2.5);
  assert.ok(wf.mist.positions.slice(0, 30).some((v, i) => v !== before[i]));
  assert.ok(
    wf.spray.positions.slice(0, 15).some((v, i) => v !== sprayBefore[i]),
  );
  assert.notEqual(wf.foam[0].mesh.scale.x, foamBefore);
  assert.ok(
    [...wf.mist.positions, ...wf.spray.positions].every(Number.isFinite),
  );
});

test("望川瀑三个观景位齐全，云溪旧假水帘已撤去并接入独立页", () => {
  assert.deepEqual(Object.keys(WATERFALL_VIEWS).sort(), [
    "pool",
    "summit",
    "terrace",
  ]);
  for (const view of Object.values(WATERFALL_VIEWS)) {
    assert.ok(view.position.every(Number.isFinite));
    assert.ok(view.target.every(Number.isFinite));
    assert.ok(view.fov > 30 && view.fov < 70);
  }
  const main = readFileSync(new URL("./main.js", import.meta.url), "utf8");
  const expansion = readFileSync(
    new URL("./yunxi-expansion.js", import.meta.url),
    "utf8",
  );
  const vite = readFileSync(
    new URL("./vite.config.js", import.meta.url),
    "utf8",
  );
  assert.match(
    main,
    /if \(id === "yunxiWaterfall"\)[\s\S]{0,160}waterfall\.html/,
  );
  assert.match(main, /waterfall-banner/);
  assert.match(vite, /waterfall: resolve\(root, "waterfall\.html"\)/);
  assert.doesNotMatch(expansion, /function buildWaterfallScenery/);
  assert.match(expansion, /waterfall\.html/);
  // 返回云溪：根相对链接必须解析到 "/"（可带?slot=2），不能被截成 "?slot=2" 又回到本页。
  const page = new URL("http://localhost:5173/waterfall.html?slot=2&view=pool");
  const back = new URL("./", page);
  assert.equal(back.pathname, "/");
  back.searchParams.set("slot", "2");
  assert.equal(back.href, "http://localhost:5173/?slot=2");
  const script = readFileSync(new URL("./waterfall.js", import.meta.url), "utf8");
  assert.match(script, /link\.setAttribute\("href", url\.href\)/);
  assert.doesNotMatch(script, /url\.pathname\.split/);
});
