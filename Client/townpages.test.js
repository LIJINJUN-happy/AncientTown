import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTowns } from "./othertowns.js";
import {
  linjiangLake,
  qinglanLandscape,
  linjiangLandscape,
} from "./townpages.js";
import { shiguLandscape } from "./shigu-scene.js";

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
    ["qinglan", "linjiang", "shigu"],
  );
  for (const town of otherTowns) {
    assert.equal(town.file, town.id + ".html");
    assert.ok(town.spots.length >= 4);
    assert.ok(town.weather.length === 2);
    const ids = [...town.spots, ...(town.npcs || [])].map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const spot of town.spots) {
      assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.z), spot.id);
      assert.ok(spot.pages.length >= 3, spot.id);
      for (const p of spot.pages) assert.ok(p.includes("｜"), spot.id);
    }
    assert.ok(
      (town.npcs || []).length >= 6,
      town.id + " should have townsfolk",
    );
    for (const npc of town.npcs) {
      assert.ok(Number.isFinite(npc.x) && Number.isFinite(npc.z), npc.id);
      assert.ok(npc.pages.length >= 2, npc.id);
      for (const p of npc.pages) assert.ok(p.includes("｜"), npc.id);
    }
  }
  assert.equal(otherTowns[0].spots.length, 22);
  assert.equal(otherTowns[0].npcs.length, 11);
  assert.equal(otherTowns[1].spots.length, 20);
  assert.equal(otherTowns[1].npcs.length, 14);
  assert.equal(otherTowns[2].spots.length, 14);
  assert.equal(otherTowns[2].npcs.length, 12);

  const qinglan = new Scene();
  qinglanLandscape(qinglan);
  const q = qinglan.children.map((o) => o.userData.style).filter(Boolean);
  assert.equal(q.filter((s) => s === "qinglan-mountain").length, 30);
  assert.equal(q.filter((s) => s === "qinglan-stone").length, 3);
  assert.equal(q.filter((s) => s === "linjiang-water").length, 0);
  checkScene(qinglan);
  const qfeatures = {};
  qinglan.traverse((obj) => {
    const feature = obj.userData.feature;
    if (feature) qfeatures[feature] = (qfeatures[feature] || 0) + 1;
  });
  assert.equal(qfeatures["qinglan-quarry-yard"], 1);
  assert.equal(qfeatures["qinglan-quarry-hoist"], 1);
  assert.equal(qfeatures["qinglan-mine-wall"], 1);
  assert.equal(qfeatures["qinglan-mine-track"], 1);

  const linjiang = new Scene();
  linjiangLandscape(linjiang);
  const l = linjiang.children.map((o) => o.userData.style).filter(Boolean);
  assert.equal(l.filter((s) => s === "linjiang-water").length, 24);
  assert.equal(l.filter((s) => s === "linjiang-shrine").length, 1);
  assert.equal(l.filter((s) => s === "linjiang-tower").length, 1);
  assert.equal(l.filter((s) => s === "linjiang-pavilion").length, 3);
  assert.equal(l.filter((s) => s === "qinglan-mountain").length, 0);
  checkScene(linjiang);
  assert.ok(linjiangLake.rx > 18.5 && linjiangLake.rz > 11.5);
  const features = {};
  linjiang.traverse((obj) => {
    const feature = obj.userData.feature;
    if (feature) features[feature] = (features[feature] || 0) + 1;
  });
  assert.equal(features["linjiang-paddy"], 7);
  assert.equal(features.scarecrow, 1);
  assert.equal(features["fish-drying-rack"], 3);
  assert.equal(features["fishing-net"], 1);
  assert.equal(features["fishing-jetty"], 1);
  assert.equal(features["fish-basket"], 8);

  // 石鼓镇：独立的盐埠外景，与青岚、临江不共用一套山石 / 湖水。
  const shigu = new Scene();
  shiguLandscape(shigu);
  checkScene(shigu);
  const sg = shigu.children.map((o) => o.userData.style).filter(Boolean);
  assert.equal(sg.filter((s) => s === "shigu-salt-house").length, 34);
  assert.equal(sg.filter((s) => s === "shigu-drum-tower").length, 1);
  assert.equal(sg.filter((s) => s === "shigu-drum-terrace").length, 1);
  assert.equal(sg.filter((s) => s === "shigu-salt-pans").length, 1);
  assert.equal(sg.filter((s) => s === "shigu-tea-stall").length, 1);
  assert.equal(sg.filter((s) => s === "qinglan-mountain").length, 0);
  assert.equal(sg.filter((s) => s === "linjiang-water").length, 0);
  assert.ok(shigu.userData.shiguRoam.rects.length > 15);
  assert.ok(shigu.userData.shiguGlows.length > 20);
});
