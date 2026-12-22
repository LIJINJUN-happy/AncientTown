import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Scene, Vector3 } from "three";
import { resident } from "./villagers.js";
import {
  animateLivestock,
  createCowModel,
  createDonkeyModel,
  createHorseModel,
  createSheepModel,
} from "./livestock-models.js";

function height(model) {
  const scene = new Scene();
  scene.add(model);
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(model);
  return box.getSize(new Vector3()).y;
}

test("牛、马、驴修正后相对成人不再过大，体型大小关系合理", () => {
  const adult = height(resident(3));
  const cow = height(createCowModel());
  const horse = height(createHorseModel());
  const donkey = height(createDonkeyModel());
  const sheep = height(createSheepModel());
  assert.ok(adult > 0.95 && adult < 1.1);
  assert.ok(cow > adult * 0.95 && cow < adult * 1.25, `cow=${cow}`);
  assert.ok(horse > cow && horse < adult * 1.5, `horse=${horse}`);
  // 驴的竖耳让整体包围盒略高一点，肩背仍低于黄牛；给它 8% 的余量。
  assert.ok(donkey < cow * 1.08 && donkey > adult * 0.95, `donkey=${donkey}`);
  assert.ok(sheep < adult);
});

test("家畜步态有摆腿、点头和摆尾，休息时仍保持牛的低嗅变化", () => {
  for (const make of [createCowModel, createDonkeyModel, createHorseModel]) {
    const model = make();
    const parts = model.userData.parts;
    animateLivestock(model, 1.2, 1, 2, 0.4);
    assert.ok(Math.abs(parts.legs[0].rotation.x) > 0.01);
    assert.ok(
      Math.abs(parts.legs[1].rotation.x - parts.legs[0].rotation.x) > 0.01,
    );
    assert.ok(Math.abs(parts.tail.rotation.z) > 0.001);
    assert.ok(Number.isFinite(parts.head.rotation.x));
    for (const part of parts.legs)
      assert.ok(
        part.children.every((c) => c.geometry.attributes.position.count > 0),
      );
  }
});
