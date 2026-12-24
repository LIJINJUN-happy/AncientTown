import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { qinglanLandscape } from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import {
  QINGLAN_CREEK,
  qinglanCreekInWater,
  qinglanCreekZ,
} from "./qinglan-creek.js";

test("青岚中溪从笔直河带改成延绵多弯的窄溪，桥心仍对齐旧路", () => {
  let min = Infinity,
    max = -Infinity,
    turns = 0,
    lastSlope = 0;
  let previous = qinglanCreekZ(QINGLAN_CREEK.xMin);
  for (let x = QINGLAN_CREEK.xMin + 0.25; x <= QINGLAN_CREEK.xMax; x += 0.25) {
    const z = qinglanCreekZ(x);
    min = Math.min(min, z);
    max = Math.max(max, z);
    const slope = Math.sign(z - previous);
    if (slope && lastSlope && slope !== lastSlope) turns++;
    if (slope) lastSlope = slope;
    previous = z;
    assert.ok(qinglanCreekInWater(x, z, 0), "溪心不能断流");
    assert.ok(z - QINGLAN_CREEK.halfWidth > 0.75, "水边不要越出旧河廊");
    assert.ok(z + QINGLAN_CREEK.halfWidth < 7.25, "水边不要越出旧河廊");
  }
  assert.ok(max - min >= 1.8, "河道应有明显摆动");
  assert.ok(turns >= 10, "应有多处连续弯道，而不是一条折线");
  assert.ok(QINGLAN_CREEK.halfWidth < 3.23, "窄溪应比旧直河更窄");
  for (const x of [-86, -58]) assert.equal(qinglanCreekZ(x), 4);
  // 水磨渠口仍在新溪的北岸上（旧引水渠在这里汇入溪流）。
  const mouth = qinglanCreekZ(-46.2) - QINGLAN_CREEK.halfWidth;
  assert.ok(mouth > 0.6 && mouth - QINGLAN_CREEK.bank < 0.6);
});

test("弯曲溪流与桥面/水磨的关系在场景和漫步地图中一致", () => {
  const scene = new Scene();
  qinglanLandscape(scene);
  const features = {};
  const water = scene.children.find(
    (obj) => obj.userData.feature === "qinglan-creek-water",
  );
  const bank = scene.children.find(
    (obj) => obj.userData.feature === "qinglan-creek-bank",
  );
  assert.ok(water?.userData.surface === "canal");
  assert.ok(bank);
  scene.traverse((obj) => {
    const f = obj.userData.feature;
    if (f) features[f] = (features[f] || 0) + 1;
  });
  assert.equal(features["qinglan-creek-water"], 1);
  assert.equal(features["qinglan-creek-bank"], 1);
  assert.ok(features["qinglan-creek-stones"] >= 1);
  assert.ok(features["qinglan-creek-reeds"] >= 1);
  for (const obj of [water, bank]) {
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      assert.ok(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)));
  }
  const map = createTownRoam("qinglan", scene);
  for (const x of [-150, -120, -105, -78, -30, -18]) {
    const z = qinglanCreekZ(x);
    assert.equal(map.pass(x, z, 0), false, `溪心应为水 ${x}`);
  }
  // 旧直河露出的岸带现在可走，而桥心仍能过溪。
  assert.equal(map.pass(-109, 7, 0), true);
  assert.equal(map.pass(-86, 4, 0), true);
  assert.equal(map.pass(-58, 4, 0), true);
  assert.ok(map.groundAt(-86, 4) > 0.3);
});
