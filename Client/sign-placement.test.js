import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape } from "./land.js";
import { surfaces } from "./surfaces.js";
import { revival } from "./revival.js";
import { createJourney } from "./journey.js";

// surfaces()/revival() 的店招会绘制 CanvasTexture；测试只检查几何位置，用最小的 2D 上下文即可。
function withCanvasStub(fn) {
  const gradient = { addColorStop() {} };
  const context = new Proxy(
    {
      createRadialGradient: () => gradient,
      createLinearGradient: () => gradient,
    },
    { get: (obj, key) => obj[key] ?? (() => {}) },
  );
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => ({ getContext: () => context, width: 0, height: 0 }),
  };
  try {
    return fn();
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function buildSigns() {
  const scene = new Scene();
  const land = landscape(scene);
  withCanvasStub(() => {
    surfaces(scene);
    revival(scene, land, createJourney());
  });
  return scene.children.filter((obj) => obj.userData.sign);
}

const byName = (signs, name) => signs.find((obj) => obj.name === name);

function top(sign) {
  return sign.position.y + sign.geometry.parameters.height / 2;
}

test("旧铺五块单字店招挂到檐口：招牌顶低于檐瓦，茶/药/铁/锦不再悬在街心", () => {
  const signs = buildSigns();
  const expected = {
    藥: { x: -23, z: -6.55, d: 2.6, floors: 2 },
    米: { x: -34, z: -6.55, d: 2.6, floors: 1 },
    鐵: { x: 21.6, z: -6.3, d: 2.2, floors: 1 },
    茶: { x: -11, z: 23, d: 3, floors: 2 },
    錦: { x: 16, z: 24, d: 2.6, floors: 2 },
  };
  for (const [word, h] of Object.entries(expected)) {
    const sign = byName(signs, `店招 · ${word}`);
    assert.ok(sign, word + " sign should exist");
    const eaveFloor = 0.24 + h.floors * 1.38;
    assert.ok(
      top(sign) <= eaveFloor - 0.14,
      word + " sign top should sit below the eave drip",
    );
    // 单字牌的长边与铺面正墙垂直关系：所有牌的背面都靠近檐口；
    // 米铺遮阳棚多伸出 0.45 米，牌面要先让开棚沿再露出。
    const gap = sign.position.z - (h.z + h.d / 2);
    assert.ok(gap >= 0.58 && gap <= 0.62 + (word === "米" ? 0.45 : 0));
    if (word !== "米")
      assert.ok(gap <= 0.63, word + " sign should hug the eave");
    if (word === "米")
      assert.ok(gap >= 1.03, "米 sign should clear the awning");
    assert.ok(
      sign.position.y - 0.635 > 0.15,
      word + " sign should stay above ground",
    );
  }
});

test("钱庄、杂货的旧大木牌收小并挂在单层铺面的檐口：不再被檐瓦切字、也不留悬空距离", () => {
  const signs = buildSigns();
  for (const [name, z, edge, topLimit] of [
    ["招牌 · 钱庄", -0.04, -1.48 + 1.7 / 2 + 0.5, 0.24 + 1.38 - 0.13],
    ["招牌 · 杂货", 8.41, 10 - 2 / 2 - 0.5, 0.24 + 1.38 - 0.13],
  ]) {
    const sign = byName(signs, name);
    assert.ok(sign, name + " should exist");
    assert.equal(sign.geometry.parameters.width, 0.46);
    assert.equal(sign.geometry.parameters.height, 1.0);
    assert.ok(top(sign) <= topLimit, name + " should no longer clip the eave");
    assert.ok(
      Math.abs(sign.position.z - edge) <= 0.12,
      name + " should hang right outside the eave, not in the street",
    );
    assert.ok(
      sign.position.y - 0.5 > 0.3,
      name + " should stay above its plinth",
    );
  }
});
