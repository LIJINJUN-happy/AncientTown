import test from "node:test";
import assert from "node:assert/strict";
import { Box3 } from "three";
import { pose, resident, traveller } from "./villagers.js";
import {
  animateLivestock,
  createCowModel,
  createDonkeyModel,
  createHorseModel,
  createSheepModel,
} from "./livestock-models.js";

function gap(a, b) {
  const dx = Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x);
  const dy = Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y);
  const dz = Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z);
  return Math.hypot(dx, dy, dz);
}

test("六个通用乡民与主角站定时，头、躯干和四肢仍相连且手臂、腿都有呼吸摆动", () => {
  for (let kind = 0; kind < 7; kind++) {
    const model = kind < 6 ? resident(kind) : traveller();
    const ranges = Array.from({ length: 6 }, () => [Infinity, -Infinity]);
    for (let f = 0; f < 180; f++) {
      const t = f / 24;
      for (const [moving, stride] of [
        [0, 0],
        [0.45, 2.1],
        [1, -1.3],
      ]) {
        pose(model, kind, t, stride, moving);
        model.updateMatrixWorld(true);
        const parts = model.children.slice(0, 6);
        const boxes = parts.map((part) => new Box3().setFromObject(part));
        for (let i = 0; i < 6; i++) {
          if (i === 1) continue;
          assert.ok(
            gap(boxes[i], boxes[1]) < 0.004,
            `${model.name} 的 ${parts[i].name} 在第 ${f} 帧离开躯干`,
          );
        }
        for (let i = 0; i < 6; i++) {
          ranges[i][0] = Math.min(ranges[i][0], parts[i].rotation.x);
          ranges[i][1] = Math.max(ranges[i][1], parts[i].rotation.x);
        }
      }
    }
    // 站定时四肢不再是一组恒定角度：腿也随重心轻摆，手臂随呼吸起落。
    for (const i of [2, 3, 4, 5]) {
      assert.ok(ranges[i][1] - ranges[i][0] > 0.04, model.name + " 的四肢仍僵硬");
    }
    for (let f = 0; f < 60; f++) {
      pose(model, kind, f / 24, 0, 0);
      for (const i of [2, 3, 4, 5]) {
        assert.ok(
          Math.abs(model.children[i].rotation.x) < 0.26,
          `${model.name} 站定摆幅过大`,
        );
      }
    }
  }
});

test("牛、羊、驴、马的四条腿都有交替步态，头与尾跟着动", () => {
  for (const make of [createCowModel, createSheepModel, createDonkeyModel, createHorseModel]) {
    const model = make();
    const parts = model.userData.parts;
    assert.equal(parts.legs.length, 4);
    for (const leg of parts.legs) assert.equal(leg.parent, parts.body);
    animateLivestock(model, 1.2, 1, 2, 0.4);
    const first = parts.legs.map((leg) => leg.rotation.x);
    assert.ok(Math.abs(first[0] - first[1]) > 0.01);
    assert.ok(Math.abs(first[2] - first[3]) > 0.01);
    for (const leg of parts.legs) assert.ok(Math.abs(leg.rotation.x) > 0.01);
    const head = parts.head.rotation.x;
    const tail = parts.tail.rotation.z;
    animateLivestock(model, 2.4, 1, 3.7, 0.4);
    assert.notEqual(parts.head.rotation.x, head);
    assert.notEqual(parts.tail.rotation.z, tail);
    for (const leg of parts.legs) assert.ok(Number.isFinite(leg.rotation.x));
  }
});
