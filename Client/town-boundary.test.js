import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTownById } from "./othertowns.js";
import { linjiangLandscape, qinglanLandscape } from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import {
  boundaryGates,
  inLinjiangMoat,
  linjiangBoundaryBridges,
  linjiangMoat,
  qinglanBoundaryPeaks,
} from "./town-boundary.js";

function gatesIn(scene) {
  const ids = [];
  scene.traverse((obj) => {
    if (obj.userData.boundaryGate) ids.push(obj.userData.boundaryGate);
  });
  return ids;
}

test("青岚石山环绕：北/西/南/东都有界峰，西关与北门是可通行的山口牌坊", () => {
  const scene = new Scene();
  qinglanLandscape(scene);
  assert.deepEqual(
    gatesIn(scene),
    boundaryGates.qinglan.map((gate) => gate.id),
  );
  assert.ok(qinglanBoundaryPeaks.length >= 30);
  const xs = qinglanBoundaryPeaks.map(([x]) => x);
  const zs = qinglanBoundaryPeaks.map(([, z]) => z);
  assert.ok(Math.min(...xs) < -110 && Math.max(...xs) > -35);
  assert.ok(Math.min(...zs) < -43 && Math.max(...zs) > 10);

  const map = createTownRoam("qinglan", scene);
  const [vx, vz] = otherTownById.qinglan.visitor;
  for (const gate of boundaryGates.qinglan) {
    assert.ok(map.pass(gate.x, gate.z, 0), gate.id + " gate center");
    assert.ok(map.route(vx, vz, gate.x, gate.z) !== null, gate.id + " route");
    for (const [x, z] of gate.posts)
      assert.equal(map.pass(x, z, 0), false, gate.id + " post");
    for (const [px, pz, pr] of qinglanBoundaryPeaks)
      assert.ok(
        Math.hypot(px - gate.x, pz - gate.z) > pr * 0.94,
        gate.id + " should remain open",
      );
  }
  assert.ok(map.route(vx, vz, -108.5, -16) !== null, "can pass west gate");
  assert.ok(map.route(vx, vz, -86, -39.2) !== null, "can pass north gate");
});

test("临江外江抱城：圆角江环四面围城，西门与东门的石桥可通到外岸", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  assert.deepEqual(
    gatesIn(scene),
    boundaryGates.linjiang.map((gate) => gate.id),
  );
  const tags = scene.children
    .map((obj) => obj.userData.boundary)
    .filter(Boolean);
  assert.equal(tags.includes("linjiang-moat"), true);
  assert.equal(tags.includes("linjiang-island"), true);

  // 外江四面都是水，但岛内仍是陆地。
  for (const [x, z] of [
    [89, 2],
    [89, 62],
    [30, 30],
    [147, 30],
  ])
    assert.equal(inLinjiangMoat(x, z, 0), true, `${x},${z} should be water`);
  assert.equal(inLinjiangMoat(89, 30, 0), false);
  assert.ok(linjiangMoat.inner.x0 > 30 && linjiangMoat.inner.x1 < 145);

  const map = createTownRoam("linjiang", scene);
  const [vx, vz] = otherTownById.linjiang.visitor;
  for (const bridge of linjiangBoundaryBridges) {
    assert.equal(map.pass(bridge.x, bridge.z, 0), true, bridge.id + " deck");
    assert.equal(
      map.pass(bridge.x, bridge.z - 1.8, 0),
      false,
      bridge.id + " water",
    );
    assert.ok(map.groundAt(bridge.x, bridge.z) > 0.4);
    assert.ok(
      map.route(vx, vz, bridge.x, bridge.z) !== null,
      bridge.id + " route",
    );
  }
  for (const gate of boundaryGates.linjiang) {
    assert.equal(map.pass(gate.x, gate.z, 0), true, gate.id);
    assert.ok(map.route(vx, vz, gate.x, gate.z) !== null, gate.id + " route");
    for (const [x, z] of gate.posts)
      assert.equal(map.pass(x, z, 0), false, gate.id + " post");
  }
  // 从镇口过西门桥一直到外岸；另一边过东门桥到外岸。
  assert.ok(map.route(vx, vz, 27.8, 16) !== null, "west outer bank");
  assert.ok(map.route(vx, vz, 149.2, 16) !== null, "east outer bank");
  assert.equal(map.pass(89, 53.8, 0), true, "south island bank");
  assert.ok(map.route(vx, vz, 89, 53.8) !== null, "can reach south riverbank");
  assert.equal(map.pass(89, 55.7, 0), false, "south bank ends at the moat");
  assert.equal(
    map.pass(33.5, 14.1, 0),
    false,
    "cannot walk beside west bridge",
  );
  assert.equal(
    map.pass(143.5, 17.9, 0),
    false,
    "cannot walk beside east bridge",
  );

  // 旧的风物与岸上镇民路线在扩大的临江地图里仍全部保留（由 town-roam.test.js 覆盖）。
});
