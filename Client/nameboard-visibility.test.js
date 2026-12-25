import test from "node:test";
import assert from "node:assert/strict";
import {
  OrthographicCamera,
  Raycaster,
  Scene,
  Vector3,
} from "three";
import { shiguLandscape } from "./shigu-scene.js";
import { shiguTown } from "./shigu-town.js";
import { qinglanLandscape, linjiangLandscape } from "./townpages.js";
import { otherTownById } from "./othertowns.js";

// 镇页把相机拉远到约 150 米宽、俯角约 42°。用同一条正交视线检查：
// 一块正对镜头的匾额，按 13×5 个点覆盖到字面四边，第一处命中的不能是别的东西。
// 采样必须覆盖边框：檐角常只擦掉边缘窄窄的笔画，中心采样会漏掉。
function viewOf(scene, spec, mirror = false) {
  scene.updateMatrixWorld(true);
  const width = 1416,
    height = 908,
    aspect = width / height,
    halfHeight = Math.max(11.45, 10 / Math.max(0.59, aspect));
  const camera = new OrthographicCamera(
    -halfHeight * aspect,
    halfHeight * aspect,
    halfHeight,
    -halfHeight,
    -240,
    4000,
  );
  const target = new Vector3(...spec.target);
  const offset = new Vector3(...spec.offset).setLength(47);
  if (mirror) offset.x *= -1;
  camera.position.copy(target).add(offset);
  camera.lookAt(target);
  camera.zoom = Math.max(0.29, Math.min(0.78, (2 * halfHeight * aspect) / spec.width));
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const direction = new Vector3();
  camera.getWorldDirection(direction);
  const toward = direction.clone().negate();
  const meshes = [];
  scene.traverse((object) => {
    if (object.isMesh && object.visible && !object.material?.transparent)
      meshes.push(object);
  });
  const ray = new Raycaster();
  function belongsTo(object, group) {
    while (object) {
      if (object === group) return true;
      object = object.parent;
    }
    return false;
  }
  function sample(group, center, w, h, excluded = group) {
    group.updateMatrixWorld(true);
    const origin = new Vector3(...center).applyMatrix4(group.matrixWorld);
    const right = new Vector3(1, 0, 0).transformDirection(group.matrixWorld);
    const up = new Vector3(0, 1, 0).transformDirection(group.matrixWorld);
    const normal = new Vector3(0, 0, 1)
      .transformDirection(group.matrixWorld)
      .normalize();
    const facing = normal.dot(toward);
    let visible = 0;
    let total = 0;
    const blockers = new Set();
    for (let ix = 0; ix <= 12; ix++)
      for (let iy = 0; iy <= 4; iy++) {
        const point = origin
          .clone()
          .addScaledVector(right, (-0.5 + ix / 12) * w)
          .addScaledVector(up, (-0.5 + iy / 4) * h);
        ray.set(point.clone().addScaledVector(direction, -100), direction);
        ray.far = 200;
        const first = ray
          .intersectObjects(meshes, false)
          .find(
            (hit) =>
              hit.distance < 99.985 &&
              (!excluded || !belongsTo(hit.object, excluded)),
          );
        total++;
        if (!first) visible++;
        else blockers.add(first.object.name || first.object.userData.style || first.object.type);
      }
    return { facing, visible, total, blockers: [...blockers] };
  }
  return {
    board(board) {
      return sample(
        board,
        [0, 0, 0.065],
        board.userData.boardWidth,
        board.userData.boardHeight,
      );
    },
    boundaryGate(gate) {
      const { y, z, width: w, height: h } = gate.userData.plaqueLocal;
      // 整座门楼的屋檐都算遮挡物，只有木匾后的底板比字面远，不会误挡。
      return sample(gate, [0, y, z + 0.002], w, h, null);
    },
  };
}

function assertFacingPlaquesClear(scene, spec) {
  const boards = scene.children.filter(
    (object) => object.userData.plaque && object.userData.boardWidth,
  );
  const gates = scene.children.filter((object) => object.userData.boundaryGate);
  let checked = 0;
  for (const mirror of [false, true]) {
    const view = viewOf(scene, spec, mirror);
    for (const board of boards) {
      const result = view.board(board);
      if (result.facing <= 0.1) continue;
      checked++;
      assert.equal(
        result.visible,
        result.total,
        `${board.userData.plaque} 的字被 ${result.blockers.join("、")} 遮住`,
      );
    }
    for (const gate of gates) {
      const result = view.boundaryGate(gate);
      if (result.facing <= 0.1) continue;
      assert.equal(
        result.visible,
        result.total,
        `${gate.name} 的门匾被 ${result.blockers.join("、")} 遮住`,
      );
    }
  }
  assert.ok(checked > 0);
}

test("青岚、临江的铺面、羊圈、梯田与城门正面名牌不再被檐口、雨棚或近景山石遮字", () => {
  const qinglan = new Scene();
  qinglanLandscape(qinglan);
  assertFacingPlaquesClear(qinglan, otherTownById.qinglan.camera);
  const linjiang = new Scene();
  linjiangLandscape(linjiang);
  assertFacingPlaquesClear(linjiang, otherTownById.linjiang.camera);
});

test("石鼓镇十五块金字名匾在东西两侧的默认俯视里都能读全，尤其是盐仓议事棚、牌坊、望沙亭和月泉亭", () => {
  const scene = new Scene();
  shiguLandscape(scene);
  const boards = scene.children.filter((object) => object.userData.nameBoard);
  assert.equal(boards.length, 15);
  for (const mirror of [false, true]) {
    const view = viewOf(scene, shiguTown.camera, mirror);
    for (const board of boards) {
      const result = view.board(board);
      if (result.facing <= 0.1) continue;
      assert.equal(
        result.visible,
        result.total,
        `石鼓镇「${board.userData.nameBoard}」被 ${result.blockers.join("、")} 遮字`,
      );
    }
  }
});
