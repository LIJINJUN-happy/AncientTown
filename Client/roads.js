import { limits } from "./districts.js";
import { finished, reach } from "./journey.js";

const { west, east, north, south } = limits;
const spacing = 0.28;
const width = Math.ceil((east - west) / spacing) + 1;
const height = Math.ceil((south - north) / spacing) + 1;

export function ground(x, z) {
  if (Math.abs(x) < 0.94 && z > 0.4 && z < 7.6)
    return 0.03 + 1.05 * (1 - ((z - 4) / 3.6) ** 2);
  if (
    z > 0.5 &&
    z < 7.5 &&
    [13, 26].some((u) => Math.abs(Math.abs(x) - u) < 0.85)
  )
    return 0.28;
  if (z >= 4.7 && z < 7.31 && x > 3.86 && x < 6.68) return 0.16;
  if (z >= 5.32 && z < 8.25 && x > -31.5 && x < -26.4) return 0.22;
  return 0.022;
}
function river(x, z, open, pad) {
  if (z <= 0.77 || z >= 7.23) return false;
  if (Math.abs(x) < 0.7) return !open && z > 2.18 && z < 5.82;
  if ([13, 26].some((u) => Math.abs(Math.abs(x) - u) < 0.52 - pad))
    return false;
  if (z > 4.97 && x > 4.12 && x < 6.36) return false;
  if (z > 5.61 && x > -31.24 && x < -26.68) return false;
  return true;
}

// Use the same oriented footprints as the rendered buildings. Narrow props use
// conservative boxes. Trees only occupy their trunks, not the entire canopy.
export function roads(scene, hero) {
  const blocks = new Map();
  function add(x, z, w, d, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const hw = w / 2 + 0.15,
      hd = d / 2 + 0.15,
      r = Math.hypot(hw, hd);
    const hits = (u, v, pad) =>
      Math.abs((u - x) * c - (v - z) * s) < hw + pad &&
      Math.abs((u - x) * s + (v - z) * c) < hd + pad;
    for (let a = Math.floor(x - r); a <= x + r; a++)
      for (let b = Math.floor(z - r); b <= z + r; b++) {
        const k = a * 128 + b;
        if (!blocks.has(k)) blocks.set(k, []);
        blocks.get(k).push(hits);
      }
  }
  for (const obj of scene.children) {
    if (obj.userData.house) {
      const { x, z, w, d, angle } = obj.userData.house;
      add(x, z, w + 0.13, d + 0.15, angle);
    } else if (obj.isSprite && obj.scale.y > 2)
      add(obj.position.x, obj.position.z, 0.22, 0.22);
  }
  for (const rect of [
    [-9.77, -1.85, 6.6, 3.94],
    [-16, -23, 7.9, 6.35],
    [0, -26, 7.9, 6.35],
    [18, -25, 10, 5.5],
    [18, -21.3, 1.4, 1],
    [35, -7, 3, 3],
    [25.24, -6.7, 2.55, 2.6],
    [31.24, 11.3, 2.55, 2.6],
    [16, 26.46, 5.6, 0.18],
    ...[-23, -34].map((x) => [x, -4.68, 4.8, 0.77]),
    [-30, 24.87, 4.8, 0.77],
    [2.45, 0.48, 1.37, 0.52],
  ])
    add(...rect);
  const stalls = [
    [5.7, 0.45],
    [10, 0.35],
    [-4.9, 0.32],
    [-10, 7.48],
    [7.3, 7.5],
  ];
  function pass(x, z, pad = 0) {
    if (
      x < west ||
      x > east ||
      z < north ||
      z > south ||
      river(x, z, finished(hero, "repair"), pad)
    )
      return false;
    if (
      finished(hero, "open") &&
      stalls.some(
        ([u, v]) =>
          Math.abs(x - u) < 0.82 + pad && Math.abs(z - v) < 0.43 + pad,
      )
    )
      return false;
    return !blocks
      .get(Math.floor(x) * 128 + Math.floor(z))
      ?.some((hits) => hits(x, z, pad));
  }
  // Resolve each axis in small steps so sprinting slides along walls.
  function move(dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.095);
    const x = hero.x,
      z = hero.z;
    for (let i = 0; i < n; i++) {
      if (pass(hero.x + dx / n, hero.z + dz / n)) {
        hero.x += dx / n;
        hero.z += dz / n;
        continue;
      }
      if (pass(hero.x + dx / n, hero.z)) hero.x += dx / n;
      if (pass(hero.x, hero.z + dz / n)) hero.z += dz / n;
    }
    const dist = Math.hypot(hero.x - x, hero.z - z);
    if (dist > 0.0001) hero.angle = Math.atan2(hero.x - x, hero.z - z);
    return dist;
  }
  const point = (i) => [
    west + (i % width) * spacing,
    north + Math.floor(i / width) * spacing,
  ];
  function segment(x, z, u, v) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.045);
    // Keep straightened paths clear of corners even when the animation frame
    // length differs from this search's sampling interval.
    for (let k = 1; k <= n; k++)
      if (
        !pass(x + ((u - x) * k) / n, z + ((v - z) * k) / n, k === 1 ? 0 : 0.026)
      )
        return false;
    return true;
  }
  // Search the walkable grid up to interaction range, then remove intermediate
  // corners only where the entire straight segment is safe to walk.
  function route(tx, tz, radius = reach - 0.2) {
    if (Math.hypot(tx - hero.x, tz - hero.z) <= radius) return [];
    const prev = new Int32Array(width * height).fill(-1),
      queue = [];
    const start =
      Math.round((hero.x - west) / spacing) +
      Math.round((hero.z - north) / spacing) * width;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const i = start + dx + dz * width;
        if (i >= 0 && i < prev.length && segment(hero.x, hero.z, ...point(i))) {
          prev[i] = i;
          queue.push(i);
        }
      }
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j],
        [x, z] = point(i);
      if (Math.hypot(x - tx, z - tz) <= radius) {
        let path = [],
          k = i;
        while (true) {
          path.push(point(k));
          if (prev[k] === k) break;
          k = prev[k];
        }
        path.reverse();
        let u = hero.x,
          v = hero.z;
        const out = [];
        for (let a = 0; a < path.length;) {
          let b = a;
          while (b + 1 < path.length && segment(u, v, ...path[b + 1])) b++;
          out.push(path[b]);
          [u, v] = path[b];
          a = b + 1;
        }
        return out;
      }
      for (const next of [i - 1, i + 1, i - width, i + width]) {
        if (prev[next] !== -1) continue;
        const [u, v] = point(next);
        if (!pass(u, v) || !segment(x, z, u, v)) continue;
        prev[next] = i;
        queue.push(next);
      }
    }
    return null;
  }
  return { move, pass, route };
}
