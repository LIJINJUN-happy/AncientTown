import { resident, walk, detailLevel } from "./villagers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape, boat } from "./land.js";
test("建筑、船只的顶点及贴图坐标有效", () => {
  const scene = new Scene();
  landscape(scene);
  boat(scene);

  for (const { geometry } of scene.children) {
    if (!geometry?.attributes?.position) continue; // 招牌与拴在棚里的静态牲畜是小组
    const { position, uv } = geometry.attributes;
    assert.equal(uv.count, position.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(uv.array.every(Number.isFinite));
  }
});

test("六位角色的网格、步态与位置有效", () => {
  for (let i = 0; i < 6; i++) {
    const m = resident(i);
    const detailed = m.children[0].geometry;
    detailLevel(m, i, true);
    assert.ok(
      m.children[0].geometry.attributes.position.count <
        detailed.attributes.position.count,
    );
    detailLevel(m, i, false);
    assert.equal(m.children[0].geometry, detailed);
    for (const part of m.children) {
      for (const attr of Object.values(part.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite));
    }
    for (let t = 0; t < 70; t += 0.5) {
      walk(m, i, t);
      m.updateMatrixWorld();
      for (const part of m.children)
        assert.ok(part.matrixWorld.elements.every(Number.isFinite));
    }
  }
});
