import { test } from "node:test";
import assert from "node:assert/strict";
import { BOAT_LANES, boatPose } from "./river-boats.js";

test("游船在各自桥间河段连续往返，不穿过桥面也不瞬移", () => {
  assert.equal(BOAT_LANES.length, 5);
  for (let i = 0; i < BOAT_LANES.length; i++) {
    const lane = BOAT_LANES[i];
    let last = null;
    for (let frame = 0; frame <= 12000; frame++) {
      const t = frame / 20,
        pose = boatPose(t, i);
      assert.ok(pose.x >= lane.from - 1e-6 && pose.x <= lane.to + 1e-6);
      assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.yaw));
      assert.ok(
        Math.abs(pose.x) > 2 &&
          [13, 26].every((c) => Math.abs(Math.abs(pose.x) - c) > 2),
        "must stay in the gap between bridges",
      );
      if (last) {
        assert.ok(Math.abs(pose.x - last.x) < 0.08, "continuous x");
        assert.ok(Math.abs(pose.yaw - last.yaw) < 0.2, "smooth turn");
      }
      last = pose;
    }
  }
});
