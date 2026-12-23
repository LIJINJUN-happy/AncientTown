import { test } from "node:test";
import assert from "node:assert/strict";
import { BOAT_LANES, boatPose } from "./river-boats.js";
import { crossings, WOOD_BRIDGE_ARCH, woodBridgeDeckY } from "./worldmap.js";

// 船模型最高处在局部 y≈1.02（船篷/小亭顶）；boatPose.y 已经包含在水面的起伏。
const BOAT_TOP_LOCAL = 1.02;

test("五条游船在半个河道长距离往返，依次穿过保留的木拱桥桥洞", () => {
  assert.equal(BOAT_LANES.length, 5);
  for (let i = 0; i < BOAT_LANES.length; i++) {
    const lane = BOAT_LANES[i];
    assert.ok(lane.to - lane.from > 40, "should travel a long half-river lane");
    const crossed = crossings.filter(
      (c) => c > lane.from + 0.1 && c < lane.to - 0.1,
    );
    assert.deepEqual(
      crossed,
      lane.from < 0 ? [-26] : [13, 26],
      `lane ${i} should cross only the remaining bridges on its side`,
    );
    const seen = new Set();
    let last = null;
    for (let frame = 0; frame <= 12000; frame++) {
      const t = frame / 20,
        pose = boatPose(t, i);
      assert.ok(
        pose.x >= lane.from - 1e-6 && pose.x <= lane.to + 1e-6,
        "stay on lane",
      );
      assert.ok(
        Number.isFinite(pose.x) &&
          Number.isFinite(pose.y) &&
          Number.isFinite(pose.z) &&
          Number.isFinite(pose.yaw),
      );
      assert.ok(pose.z > 0.77 && pose.z < 7.23, "boat stays on water");
      for (const c of crossed) {
        if (Math.abs(Math.abs(pose.x) - Math.abs(c)) < 0.07) {
          const deckUnder =
            woodBridgeDeckY(pose.z) - WOOD_BRIDGE_ARCH.deckThickness;
          assert.ok(
            pose.y + BOAT_TOP_LOCAL < deckUnder - 0.08,
            `boat ${i} clears bridge ${c} by ${
              deckUnder - (pose.y + BOAT_TOP_LOCAL)
            }`,
          );
          seen.add(c);
        }
      }
      if (last) {
        assert.ok(Math.abs(pose.x - last.x) < 0.08, "continuous x");
        assert.ok(Math.abs(pose.yaw - last.yaw) < 0.2, "smooth turn");
      }
      last = pose;
    }
    assert.deepEqual(
      [...seen].sort((a, b) => a - b),
      crossed.sort((a, b) => a - b),
    );
  }
});
