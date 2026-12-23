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

test("换装换衣色、头饰与礼服叠层，保留诗落凝的专属脸模与身体结构", () => {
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
  for (const [id, style] of [
    [60014, "apricot"],
    [60015, "bamboo"],
    [60016, "lotus"],
  ]) {
    const m = traveller({ robe: 60001, head: id, feet: 60021 });
    assert.equal(m.userData.headgear, style);
    assert.equal(m.children.length, 6);
    assert.ok(
      m.children[0].geometry.attributes.position.count >
        plain.children[0].geometry.attributes.position.count,
    );
  }
  // 衣橱清空衣袍时仍有里衣，不会出现没有身体的模型。
  const bare = traveller({ robe: 0, head: 0, feet: 0 });
  bare.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(bare);
  assert.ok(box.max.y > 1.1 && box.min.y < 0.02);
  for (const part of formal.children) {
    assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
  }
});

test("随身配件跟着衣袍走：木背架、行卷和长红带已移除，九件衣袍各有自己的点睛物", () => {
  const gear = {
    60001: ["pouch", "#b89a67"],
    60002: ["sachet", "#f2d7ad"],
    60003: ["tools", "#74452c"],
    60004: ["roll", "#3e5548"],
    60005: ["none", null],
    60006: ["none", null],
    60008: ["sachet", "#f2d7ad"],
    60009: ["none", null],
    60010: ["none", null],
  };
  const hasColor = (model, hex) => {
    const [r, g, b] = new T.Color(hex).toArray();
    const colors = model.children[1].geometry.attributes.color.array;
    for (let i = 0; i < colors.length; i += 3)
      if (
        Math.abs(colors[i] - r) < 1e-4 &&
        Math.abs(colors[i + 1] - g) < 1e-4 &&
        Math.abs(colors[i + 2] - b) < 1e-4
      )
        return true;
    return false;
  };
  const accents = {
    "#b89a67": "pouch",
    "#f2d7ad": "sachet",
    "#74452c": "tools",
    "#3e5548": "roll",
  };
  for (const [id, [style, accent]] of Object.entries(gear)) {
    const m = traveller({ robe: +id, head: 60011, feet: 60021 });
    assert.equal(m.userData.gear, style);
    // 旧造型的木箱、黄竹条、浅色行卷与长红带都不能再出现在任何衣袍上。
    for (const old of ["#875028", "#e8b559", "#f4cc85", "#436052", "#b22c1d"])
      assert.equal(hasColor(m, old), false, `${id} 还保留旧背架色 ${old}`);
    for (const [hex, owner] of Object.entries(accents))
      assert.equal(
        hasColor(m, hex),
        style === owner,
        `${id} 的 ${owner} 配件不符`,
      );
    if (accent) assert.ok(hasColor(m, accent), `${id} 缺少 ${style} 配件`);
  }
});
