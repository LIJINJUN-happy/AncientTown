import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Vector3 } from "three";
import { qinglanLandscape, qlAutumnTrees, qlPines } from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import { townArt } from "./town-art.js";
import { QINGLAN_DEADWOOD } from "./qinglan-greenery.js";

function buildTown() {
  const context = new Proxy(
    { createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (obj, key) => obj[key] ?? (() => {}) },
  );
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  try {
    const scene = new Scene();
    qinglanLandscape(scene);
    const map = createTownRoam("qinglan", scene);
    const draw = townArt(scene, true, map);
    return { scene, map, draw };
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function surfaceBlocker(scene) {
  scene.updateMatrixWorld(true);
  const blockers = scene.children.filter(
    (obj) => obj.userData.surface && obj.userData.surface !== "grass",
  );
  for (const obj of blockers) obj.geometry.computeBoundingBox();
  const point = new Vector3();
  return (x, z, pad = 0) =>
    blockers.some((obj) => {
      point.set(x, 0, z);
      obj.worldToLocal(point);
      const box = obj.geometry.boundingBox;
      return (
        point.x > box.min.x - pad &&
        point.x < box.max.x + pad &&
        point.y > box.min.y - pad &&
        point.y < box.max.y + pad
      );
    });
}

test("青岚南岸补植：新增秋树、松树、灌木、草丛与实体枯木", () => {
  const { scene, map, draw } = buildTown();
  const greenery = scene.userData.qinglanGreenery;
  assert.equal(typeof draw, "function");
  assert.equal(greenery.counts.shrubs, 32);
  assert.equal(greenery.counts.grassTufts, 112);
  assert.equal(greenery.counts.blades, 732);
  assert.equal(greenery.counts.deadwood, 6);
  assert.equal(qlAutumnTrees.length, 37);
  assert.equal(qlPines.length, 39);
  assert.ok(qlAutumnTrees.some(([x, z]) => x === -88 && z === 17));
  assert.ok(qlPines.some(([x, z]) => x === -45.8 && z === 26));
  assert.equal(
    scene.children.filter((m) => m.userData.feature === "qinglan-shrubs")
      .length,
    1,
  );
  assert.equal(
    scene.children.filter((m) => m.userData.feature === "qinglan-grass").length,
    1,
  );
  assert.equal(
    scene.children.filter((m) => m.userData.feature === "qinglan-deadwood")
      .length,
    6,
  );
});

test("青岚补植不压铺砖与屋基，枯木有碰撞且不堵路", () => {
  const { scene, map } = buildTown();
  const greenery = scene.userData.qinglanGreenery;
  const blockedByPave = surfaceBlocker(scene);
  for (const s of greenery.shrubs) {
    assert.equal(
      map.pass(s.x, s.z, 0.1),
      true,
      `植被压在障碍物上 ${s.x},${s.z}`,
    );
    assert.equal(
      map.pass(s.x, s.z, s.r * 1.15 + 0.05),
      true,
      `灌木外沿顶着墙 ${s.x},${s.z}`,
    );
    assert.equal(
      blockedByPave(s.x, s.z, s.r * 1.15 + 0.05),
      false,
      `灌木外沿压到铺砖 ${s.x},${s.z}`,
    );
  }
  for (const s of greenery.grass) {
    assert.equal(
      map.pass(s.x, s.z, 0.4),
      true,
      `草丛压在障碍物上 ${s.x},${s.z}`,
    );
    assert.equal(
      blockedByPave(s.x, s.z, 0.4),
      false,
      `草丛压到铺砖 ${s.x},${s.z}`,
    );
  }
  for (const d of QINGLAN_DEADWOOD)
    assert.equal(map.pass(d.x, d.z, 0), false, `枯木应挡住人 ${d.x},${d.z}`);
  // 从南岸桥头到最南面的羊圈仍能走得通，没被倒木截断。
  assert.ok(map.route(-86, 8.4, -100, 35));
});
