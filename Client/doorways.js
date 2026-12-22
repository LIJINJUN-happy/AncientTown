// 从建筑 footprint 取“门前落脚点”：房体局部 +Z 是正门立面，门在偏左四分之一处，
// 再往前让开台阶。只收集实际可站的格子，交给 NPC 的离开/回家路线使用。
export function houseDoorways(scene, pass) {
  const doors = [];
  const seen = new Set();
  for (const object of scene.children) {
    const house = object.userData.house;
    if (!house || !Number.isFinite(house.w) || !Number.isFinite(house.d))
      continue;
    const { x, z, w, d, angle = 0 } = house;
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const candidates = [
      [-w * 0.24, d / 2 + 0.58],
      [-w * 0.24, d / 2 + 0.82],
      [0, d / 2 + 0.8],
    ];
    for (const [lx, lz] of candidates) {
      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;
      if (!pass(wx, wz, 0.14)) continue;
      const key = Math.round(wx * 1.4) + ":" + Math.round(wz * 1.4);
      if (!seen.has(key)) {
        seen.add(key);
        doors.push({ x: wx, z: wz, houseX: x, houseZ: z });
      }
      break;
    }
  }
  return doors;
}
