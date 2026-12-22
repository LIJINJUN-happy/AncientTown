// 牲畜不继承领路人的整体旋转，而是踩在领路人刚刚走过的轨迹上。
// trail 是 {x,z} 的数组，旧点在前、新点在后；这两个函数只做很轻的折线插值。
export function recordTrail(trail, x, z, spacing = 0.07) {
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(x - last.x, z - last.z) >= spacing) {
    trail.push({ x, z });
    if (trail.length > 260) trail.shift();
  }
  return trail;
}

/**
 * 从领路人当前点沿足迹向后倒着量 lag 的距离。足迹不够长时返回最旧点，
 * 并由 enough=false 告知调用者：牲畜还没跟出来/轨迹还没铺够。
 */
export function sampleTrailBehind(trail, leadX, leadZ, lag) {
  let px = leadX,
    pz = leadZ,
    remaining = lag;
  for (let i = trail.length - 1; i >= 0; i--) {
    const point = trail[i],
      dx = px - point.x,
      dz = pz - point.z,
      distance = Math.hypot(dx, dz);
    if (distance > 1e-6 && distance >= remaining) {
      const t = remaining / distance;
      return {
        x: px - dx * t,
        z: pz - dz * t,
        enough: true,
      };
    }
    remaining -= distance;
    px = point.x;
    pz = point.z;
  }
  return { x: px, z: pz, enough: false };
}

export function trailDistance(trail, leadX, leadZ) {
  let px = leadX,
    pz = leadZ,
    total = 0;
  for (let i = trail.length - 1; i >= 0; i--) {
    const point = trail[i];
    total += Math.hypot(px - point.x, pz - point.z);
    px = point.x;
    pz = point.z;
  }
  return total;
}
