import test from "node:test";
import assert from "node:assert/strict";
import { CatmullRomCurve3, Scene, Vector3 } from "three";
import { linjiangLandscape, linjiangPaddies } from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import {
  LINJIANG_MUD_PATHS,
  LINJIANG_VEGETABLE_PLOTS,
} from "./linjiang-farmland.js";

function features(scene) {
  const counts = {};
  scene.traverse((obj) => {
    const feature = obj.userData.feature;
    if (feature) counts[feature] = (counts[feature] || 0) + 1;
  });
  return counts;
}

function surfaceKindMaker(scene) {
  scene.updateMatrixWorld(true);
  const surfaces = scene.children.filter(
    (obj) => obj.userData.surface && obj.userData.surface !== "grass",
  );
  for (const obj of surfaces) obj.geometry.computeBoundingBox();
  const point = new Vector3();
  return (x, z) => {
    for (const obj of surfaces) {
      point.set(x, 0, z);
      obj.worldToLocal(point);
      const box = obj.geometry.boundingBox;
      if (
        point.x > box.min.x &&
        point.x < box.max.x &&
        point.y > box.min.y &&
        point.y < box.max.y
      )
        return obj.userData.surface;
    }
    return "grass";
  };
}

test("临江扩成七片湖田、两片菜畦与三条田埂泥路", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  assert.equal(linjiangPaddies.length, 7);
  assert.equal(LINJIANG_VEGETABLE_PLOTS.length, 2);
  assert.equal(LINJIANG_MUD_PATHS.length, 3);
  const counts = features(scene);
  assert.equal(counts["linjiang-paddy"], 7);
  assert.equal(counts["linjiang-vegetable-plot"], 2);
  assert.equal(counts["linjiang-mud-path"], 3);
  assert.equal(counts["linjiang-mud-puddle"], 17);
  assert.equal(counts["linjiang-mud-footprints"], 3);
  assert.equal(counts["linjiang-cabbage"], 2);
  assert.equal(counts["linjiang-scallion"], 2);
});

test("新田和菜畦拦住脚步，泥路仍可走且不压到水面或石路", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  const map = createTownRoam("linjiang", scene);
  const ground = surfaceKindMaker(scene);
  for (const field of linjiangPaddies.slice(2))
    assert.equal(
      map.pass(field.x, field.z, 0),
      false,
      `新湖田应挡住田心 ${field.x},${field.z}`,
    );
  for (const plot of LINJIANG_VEGETABLE_PLOTS)
    assert.equal(
      map.pass(plot.x, plot.z, 0),
      false,
      `菜畦应挡住田心 ${plot.x},${plot.z}`,
    );
  for (const path of LINJIANG_MUD_PATHS) {
    const curve = new CatmullRomCurve3(
      path.points.map(([x, z]) => new Vector3(x, 0, z)),
      false,
      "centripetal",
    );
    for (let i = 0; i <= 100; i++) {
      const point = curve.getPointAt(i / 100);
      assert.equal(
        map.pass(point.x, point.z, 0.01),
        true,
        `${path.id} 泥路被挡住`,
      );
      assert.equal(
        ground(point.x, point.z),
        "grass",
        `${path.id} 泥路压到铺砖或水面`,
      );
    }
  }
  // 从桥头仍能走到南岸田边和新增菜畦外侧。
  assert.ok(map.route(86, 23.25, 49.1, 45));
  assert.ok(map.route(86, 23.25, 106, 50.5));
});
