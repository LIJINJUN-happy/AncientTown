import { test } from "node:test";
import assert from "node:assert/strict";
import { crossings, WOOD_BRIDGE_ARCH, woodBridgeDeckY } from "./worldmap.js";
import { ground } from "./roads.js";

test("云溪四座木桥的步行地面与拱形桥面一致，比旧平板桥更高", () => {
  const bridges = crossings.flatMap((c) => [-c, c]);
  const expected = (z) =>
    WOOD_BRIDGE_ARCH.endY +
    WOOD_BRIDGE_ARCH.rise *
      (1 - ((z - WOOD_BRIDGE_ARCH.centerZ) / WOOD_BRIDGE_ARCH.halfSpan) ** 2);
  for (const x of bridges) {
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
  // 中央归雁桥是另一条既有弧线，不受木拱桥改造影响。
  assert.equal(ground(0, 4), 1.08);
  assert.ok(woodBridgeDeckY(0.5) === WOOD_BRIDGE_ARCH.endY);
  assert.equal(woodBridgeDeckY(7.5), WOOD_BRIDGE_ARCH.endY);
});
