import test from "node:test";
import assert from "node:assert/strict";
import { Box3 } from "three";
import { layouts } from "./interior-layout.js";
import { INTERIOR_BUILDERS } from "./interior.js";
import { TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";

test("三镇每间内景都有对应布局，侧厢有完整边界且重复构件已合批", () => {
  const builders = { ...INTERIOR_BUILDERS, ...TOWN_INTERIOR_BUILDERS };
  assert.deepEqual(Object.keys(layouts).sort(), Object.keys(builders).sort());
  for (const [id, build] of Object.entries(builders)) {
    const { scene } = build();
    const plan = layouts[id];
    const group = scene.getObjectByName(plan.name);
    assert.ok(group, id);
    assert.ok(
      group.children.some((m) => m.isInstancedMesh),
      id,
    );
    const bounds = new Box3().setFromObject(group);
    assert.ok(bounds.max.z > 6 && bounds.max.y >= 4.4, id);
    if (plan.name !== "铺面") assert.ok(bounds.min.x < -9.5, id);
  }
});
