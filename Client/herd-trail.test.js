import { test } from "node:test";
import assert from "node:assert/strict";
import { recordTrail, sampleTrailBehind, trailDistance } from "./herd-trail.js";

test("足迹采样沿领路人走过的折线向后量距离，不会用当前位置的直线偏移冒充跟随", () => {
  const trail = [];
  recordTrail(trail, 0, 0, 0.07);
  recordTrail(trail, 0.03, 0, 0.07);
  assert.equal(trail.length, 1, "too-close points are not recorded");
  for (const p of [
    [0.1, 0],
    [0.7, 0],
    [0.75, 0.25],
    [0.75, 1],
  ])
    recordTrail(trail, ...p, 0.07);
  assert.ok(trail.length > 3);
  const behind = sampleTrailBehind(trail, 0.75, 1, 0.5);
  assert.equal(behind.enough, true);
  assert.ok(Math.abs(behind.x - 0.75) < 1e-6);
  assert.ok(Math.abs(behind.z - 0.5) < 1e-6);
  const short = sampleTrailBehind(trail, 0.75, 1, 10);
  assert.equal(short.enough, false);
  assert.ok(Math.abs(short.x) < 1e-6 && Math.abs(short.z) < 1e-6);
  assert.ok(trailDistance(trail, 0.75, 1) > 1.7);
});
