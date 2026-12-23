import { test } from "node:test";
import assert from "node:assert/strict";
import { crossings, WOOD_BRIDGE_ARCH, woodBridgeDeckY } from "./worldmap.js";
import { ground } from "./roads.js";

test("云溪保留的三座木桥与拱形桥面相合，拆除的桥位不再抬高地面", () => {
  assert.deepEqual(crossings, [-26, 13, 26]);
  const expected = (z) =>
    WOOD_BRIDGE_ARCH.endY +
    WOOD_BRIDGE_ARCH.rise *
      (1 - ((z - WOOD_BRIDGE_ARCH.centerZ) / WOOD_BRIDGE_ARCH.halfSpan) ** 2);
  for (const x of crossings) {
    for (const z of [1.2, 2.4, 3.2, 4, 4.8, 5.6, 6.6])
      assert.ok(Math.abs(ground(x, z) - expected(z)) < 1e-9, `${x},${z}`);
    assert.ok(
      Math.abs(ground(x, 4) - (WOOD_BRIDGE_ARCH.endY + WOOD_BRIDGE_ARCH.rise)) <
        1e-9,
    );
    assert.ok(ground(x, 4) > 1.3, "拱桥中心高于旧桥的一步踏步");
    assert.ok(ground(x, 2.4) > ground(x, 1.2), "桥面从桥头向中心抬升");
    assert.ok(ground(x, 5.6) > ground(x, 6.6), "另一侧桥面向桥头落回路面");
    assert.equal(ground(x, 8), 0.022);
    assert.equal(ground(x + 1.05, 4), 0.022, "拱桥以外仍是岸地");
  }
  // 稻田水闸正对的 x=-13 桥已拆掉：桥位回到岸地高度，不再有桥面起伏。
  for (const z of [0.5, 1.2, 4, 6.6, 7.5]) assert.equal(ground(-13, z), 0.022);
  // 中央归雁桥是另一条既有弧线，不受木拱桥改造影响。
  assert.equal(ground(0, 4), 1.08);
  assert.ok(woodBridgeDeckY(0.5) === WOOD_BRIDGE_ARCH.endY);
  assert.equal(woodBridgeDeckY(7.5), WOOD_BRIDGE_ARCH.endY);
});
