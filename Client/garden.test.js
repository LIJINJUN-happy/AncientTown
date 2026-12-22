import test from "node:test";
import assert from "node:assert/strict";
import { townGrove } from "./town-art.js";
import {
  Box2,
  Matrix4,
  OrthographicCamera,
  Scene,
  Vector2,
  Vector3,
} from "three";
import { landscape } from "./land.js";
import { grove } from "./garden.js";
import { seasonLook } from "./seasons.js";
import { roads } from "./roads.js";
import { createJourney } from "./journey.js";
import {
  islandPines,
  ljPines,
  ljWillows,
  qlAutumnTrees,
  qlPines,
  linjiangLandscape,
  qinglanLandscape,
} from "./townpages.js";

// 只测网格和通行，不需要浏览器把枝叶画到画布。
function plantTrees(scene, build = grove) {
  const context = new Proxy(
    { createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (obj, key) => obj[key] ?? (() => {}) },
  );
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  try {
    return build(scene);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

// 用网格的逆变换独立检查树冠，不复用种树时的距离算法。
function roofDistance(scene) {
  scene.updateMatrixWorld();
  const bounds = [];
  for (const mesh of scene.children) {
    if (mesh.userData.house || mesh.userData.style) {
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox;
      bounds.push([
        mesh,
        new Box2(new Vector2(min.x, min.z), new Vector2(max.x, max.z)),
      ]);
    } else {
      for (const { x, z, hw, hd } of mesh.userData.roofs || []) {
        bounds.push([
          mesh,
          new Box2(new Vector2(x - hw, z - hd), new Vector2(x + hw, z + hd)),
        ]);
      }
    }
  }
  assert.ok(bounds.length);
  const point = new Vector3(),
    local = new Vector2();
  return (x, z) => {
    let nearest = Infinity;
    for (const [mesh, box] of bounds) {
      mesh.worldToLocal(point.set(x, 0, z));
      nearest = Math.min(
        nearest,
        box.distanceToPoint(local.set(point.x, point.z)),
      );
    }
    return nearest;
  };
}

test("云溪四季环视时树根固定，整片树冠避开各级修缮屋檐", () => {
  const scene = new Scene();
  const town = landscape(scene);
  const garden = plantTrees(scene);
  const camera = new OrthographicCamera();
  const trees = scene.children.filter((m) => m.userData.tree);
  assert.ok(trees.filter((m) => m.userData.trunk).length > 200);
  const distance = roofDistance(scene);
  const gaps = trees.map((m) => distance(m.position.x, m.position.z));
  const vertices = trees[0].geometry.attributes.position;
  for (const [level, day] of [
    [1, 0],
    [2, 7],
    [3, 14],
    [4, 22],
  ]) {
    town.upgrade(Array(18).fill(level));
    for (const polar of [0.24, 0.89, 1.26, 1.61]) {
      for (let i = 0; i < 12; i++) {
        camera.position.setFromSphericalCoords(48, polar, (i * Math.PI) / 6);
        camera.lookAt(0, 0, 0);
        garden.update(1, seasonLook(day), camera);
        const radius = (j) => Math.hypot(vertices.getX(j), vertices.getZ(j));
        const reach = Math.max(
          ...Array.from({ length: vertices.count }, (_, j) => radius(j)),
        );
        assert.equal(vertices.getX(4) + vertices.getX(5), 0);
        assert.equal(vertices.getZ(4) + vertices.getZ(5), 0);
        for (const [j, m] of trees.entries()) {
          assert.equal(m.scale.x, m.scale.z);
          assert.ok(
            reach * m.scale.x + 0.08 < gaps[j],
            `树木穿檐 ${m.position.toArray()}`,
          );
        }
      }
    }
  }
  const map = roads(scene, createJourney());
  for (const tree of trees.filter((m) => m.userData.trunk)) {
    assert.equal(map.pass(tree.position.x, tree.position.z), false);
  }
  assert.ok(map.pass(-2, -1) && map.pass(1.7, -5), "移栽后原地应能通行");
});

test("青岚和临江的松树、秋树与岸柳避开屋顶、亭子和牌坊", () => {
  for (const [build, pines, others] of [
    [qinglanLandscape, qlPines, qlAutumnTrees],
    [linjiangLandscape, [...ljPines, ...islandPines], ljWillows],
  ]) {
    const scene = new Scene();
    build(scene);
    const distance = roofDistance(scene);
    for (const [group, ratio] of [
      [pines, 0.215],
      [others, 0.35],
    ]) {
      for (const [x, z, h] of group)
        assert.ok(distance(x, z) > h * ratio + 0.05, `树木穿檐 ${x}, ${z}`);
    }
  }
});

test("邻镇合批后的树冠绕根旋转，树位与漫步地图一致", () => {
  for (const mountain of [true, false]) {
    const scene = new Scene();
    (mountain ? qinglanLandscape : linjiangLandscape)(scene);
    const draw = plantTrees(scene, (s) => townGrove(s, mountain));
    const groups = scene.children.filter(
      (m) => m.userData.feature === "town-trees",
    );
    const anchors = mountain
      ? [...qlPines, ...qlAutumnTrees]
      : [...ljPines, ...ljWillows, ...islandPines];
    const camera = new OrthographicCamera();
    const mat = new Matrix4(),
      point = new Vector3();
    const distance = roofDistance(scene);
    const positions = [];
    for (const group of groups) {
      for (let i = 0; i < group.count; i++) {
        group.getMatrixAt(i, mat);
        point.setFromMatrixPosition(mat);
        if (mountain && point.z > -3 && point.z < 0) {
          for (const path of [-86, -82.1, -46.2])
            assert.ok(
              Math.abs(point.x - path) > 0.85,
              "溪岸树木挡住石路或水渠",
            );
          if (point.x > -53 && point.x < -43)
            assert.ok(mat.elements[5] < 1.3, "水磨前应保留低矮灌木");
        }
        positions.push({
          x: point.x,
          z: point.z,
          width: mat.elements[0],
          gap: distance(point.x, point.z),
        });
      }
    }
    for (const [x, z] of anchors)
      assert.ok(
        positions.some((p) => Math.hypot(p.x - x, p.z - z) < 0.001),
        `树位缺失 ${x},${z}`,
      );
    for (const angle of [0.37, 0.83, 1.19]) {
      camera.position.setFromSphericalCoords(47, angle, angle * 3);
      camera.lookAt(0, 0, 0);
      draw(camera, false);
      const vertices = groups[0].geometry.attributes.position;
      const radius = Math.max(
        ...Array.from({ length: vertices.count }, (_, i) =>
          Math.hypot(vertices.getX(i), vertices.getZ(i)),
        ),
      );
      assert.equal(vertices.getX(4) + vertices.getX(5), 0);
      assert.equal(vertices.getZ(4) + vertices.getZ(5), 0);
      for (const { x, z, width, gap } of positions)
        assert.ok(radius * width < gap, `树冠与房屋相交 ${x},${z}`);
    }
  }
});
