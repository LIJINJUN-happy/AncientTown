import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { traveller, resident, pose } from "./villagers.js";

test("林川拥有独立细化的女子形象，通用 NPC 模型保持原样", () => {
  const hero = traveller();
  assert.equal(hero.name, "林川");
  assert.equal(hero.children.length, 6);

  const woman = resident(1);
  const head = hero.children[0],
    womanHead = woman.children[0];
  // 专属脸模（柳叶眉、杏眼、花钿、耳坠）与归雁簪等比通用女角色更细。
  assert.ok(head.geometry.attributes.position.count > womanHead.geometry.attributes.position.count);
  assert.ok(head.children[0].geometry.attributes.position.count > womanHead.children[0].geometry.attributes.position.count);

  hero.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(hero);
  assert.ok(box.max.y > 1.1 && box.min.y < 0.02);
  assert.ok(box.max.y < 1.25);

  pose(hero, 6, 0.8, 4, 1);
  for (const part of hero.children) {
    assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(Number.isFinite(part.rotation.x));
  }
});
