// 五条游船的连续航迹。四座侧桥改成拱桥并留出通船净空后，每条船都在半个河道里
// 长距离往返：会连续穿过两座木拱桥的桥洞，只在东西河段尽头掉头，不再困在相邻
// 两桥之间来回摆。x/y/rotation 仍是 t 的连续函数，用正弦让掉头处自然收慢。
export const BOAT_LANES = Object.freeze([
  { from: -57.8, to: -2.3, phase: 5.945, speed: 0.506, z: 3.2 },
  { from: 2.3, to: 57.8, phase: 1.543, speed: 0.575, z: 3.7 },
  { from: 2.3, to: 57.8, phase: 2.754, speed: 0.581, z: 5.6 },
  { from: -57.8, to: -2.3, phase: 3.376, speed: 0.516, z: 4.6 },
  { from: -57.8, to: -2.3, phase: 0.984, speed: 0.516, z: 5.8 },
]);

export function boatPose(t, i) {
  const lane = BOAT_LANES[i],
    middle = (lane.from + lane.to) / 2,
    amplitude = (lane.to - lane.from) / 2,
    phase = t * (lane.speed / amplitude) + lane.phase;
  return {
    x: middle + amplitude * Math.sin(phase),
    y: -0.22 + 0.03 * Math.sin(t * 3 + i),
    z: lane.z,
    yaw: Math.PI * (0.5 - 0.5 * Math.tanh(Math.cos(phase) * 4)),
  };
}
