import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { traveller, resident, pose } from "./villagers.js";

test("诗落凝拥有独立细化的女子形象，通用 NPC 模型保持原样", () => {
  const hero = traveller();
  assert.equal(hero.name, "诗落凝");
  assert.equal(hero.children.length, 6);

  const woman = resident(1);
  const head = hero.children[0],
    womanHead = woman.children[0];
  // 专属脸模（柳叶眉、杏眼、花钿、耳坠）与归雁簪等比通用女角色更细。
  assert.ok(
    head.geometry.attributes.position.count >
      womanHead.geometry.attributes.position.count,
  );
  assert.ok(
    head.children[0].geometry.attributes.position.count >
      womanHead.children[0].geometry.attributes.position.count,
  );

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

test("换装只换衣色、头饰与礼服叠层，保留诗落凝的专属脸模与身体结构", () => {
  const plain = traveller({ robe: 60001, head: 60011, feet: 60021 });
  const spring = traveller({ robe: 60002, head: 60012, feet: 60021 });
  const formal = traveller({ robe: 60005, head: 60013, feet: 60023 });
  for (const m of [plain, spring, formal]) assert.equal(m.children.length, 6);

  // 衣袍配色变化，礼服叠层让躯干网格更密。
  const coatColor = (m) =>
    Array.from(m.children[1].geometry.attributes.color.array);
  assert.notDeepEqual(coatColor(plain), coatColor(spring));
  assert.ok(
    formal.children[1].geometry.attributes.position.count >
      plain.children[1].geometry.attributes.position.count,
  );
  // 同头饰时头部顶点结构不变（脸模没有被换装替换）；金冠比素布头巾多出冠饰。
  assert.equal(
    plain.children[0].geometry.attributes.position.count,
    traveller({ robe: 60002, head: 60011, feet: 60021 }).children[0].geometry
      .attributes.position.count,
  );
  assert.ok(
    formal.children[0].geometry.attributes.position.count >
      plain.children[0].geometry.attributes.position.count,
  );
  // 衣橱清空衣袍时仍有里衣，不会出现没有身体的模型。
  const bare = traveller({ robe: 0, head: 0, feet: 0 });
  bare.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(bare);
  assert.ok(box.max.y > 1.1 && box.min.y < 0.02);
  for (const part of formal.children) {
    assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
  }
});
