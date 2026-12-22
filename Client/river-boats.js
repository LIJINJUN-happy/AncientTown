// 五条游船的连续航迹。每条只在一个桥间河段里往返，不走桥面也不隐藏：
// 用正弦让两端自然收慢，再在转点附近平滑调头。x/y/rotation 全部是 t 的连续函数。
export const BOAT_LANES = Object.freeze([
  { from: -10.8, to: -2.3, phase: 0.7, speed: 0.52 },
  { from: 2.3, to: 10.8, phase: 2.1, speed: 0.58 },
  { from: 15.2, to: 23.8, phase: 3.4, speed: 0.55 },
  { from: 28.2, to: 57.8, phase: 5.2, speed: 0.62 },
  { from: -57.8, to: -28.2, phase: 1.5, speed: 0.56 },
]);

export function boatPose(t, i) {
  const lane = BOAT_LANES[i],
    middle = (lane.from + lane.to) / 2,
    amplitude = (lane.to - lane.from) / 2,
    phase = t * (lane.speed / amplitude) + lane.phase;
  return {
    x: middle + amplitude * Math.sin(phase),
    y: -0.22 + 0.03 * Math.sin(t * 3 + i),
    z: 3.5 + i * 0.58,
    yaw: Math.PI * (0.5 - 0.5 * Math.tanh(Math.cos(phase) * 4)),
  };
}
