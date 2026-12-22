import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTowns } from "./othertowns.js";
import {
  linjiangLake,
  qinglanLandscape,
  linjiangLandscape,
} from "./townpages.js";

function checkScene(scene) {
  for (const { geometry } of scene.children) {
    if (!geometry) continue;
    assert.ok(geometry.attributes.position, "mesh without position");
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
    if (geometry.attributes.uv)
      assert.equal(
        geometry.attributes.uv.count,
        geometry.attributes.position.count,
      );
  }
}

test("邻镇独立页面：各有自己的场景、风格建筑与风物导览", () => {
  assert.deepEqual(
    otherTowns.map((t) => t.id),
    ["qinglan", "linjiang"],
  );
  for (const town of otherTowns) {
    assert.equal(town.file, town.id + ".html");
    assert.ok(town.spots.length >= 4);
    assert.ok(town.weather.length === 2);
    const ids = town.spots.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const spot of town.spots) {
      assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.z), spot.id);
      assert.ok(spot.pages.length >= 3, spot.id);
      for (const p of spot.pages) assert.ok(p.includes("｜"), spot.id);
    }
  }

  const qinglan = new Scene();
  qinglanLandscape(qinglan);
  const q = qinglan.children.map((o) => o.userData.style).filter(Boolean);
  assert.equal(q.filter((s) => s === "qinglan-mountain").length, 12);
  assert.equal(q.filter((s) => s === "linjiang-water").length, 0);
  checkScene(qinglan);

  const linjiang = new Scene();
  linjiangLandscape(linjiang);
  const l = linjiang.children.map((o) => o.userData.style).filter(Boolean);
  assert.equal(l.filter((s) => s === "linjiang-water").length, 9);
  assert.equal(l.filter((s) => s === "linjiang-tower").length, 1);
  assert.equal(l.filter((s) => s === "linjiang-pavilion").length, 1);
  assert.equal(l.filter((s) => s === "qinglan-mountain").length, 0);
  checkScene(linjiang);
  assert.ok(linjiangLake.rx > 0 && linjiangLake.rz > 0);
});
