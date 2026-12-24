// 石鼓镇的入镇漫步：与 createTownRoam 返回同一个接口（pass / groundAt / route / move）。
// 碰撞数据由 shiguLandscape() 写在 scene.userData.shiguRoam 里：
// 屋基 / 陈设用旋转矩形与圆，河面按矩形扣除栈桥，归帆亭台基是抬高地面。
import { shiguTown } from "./shigu-town.js";

export function createShiguRoam(scene) {
  const data = scene.userData?.shiguRoam;
  if (!data) throw new Error("createShiguRoam: shiguLandscape(scene) 需要先运行");
  const { bounds, river, decks, raised } = data;
  const rects = data.rects.map((r) => ({
    x: r.x,
    z: r.z,
    hw: r.hw,
    hd: r.hd,
    c: Math.cos(r.angle || 0),
    s: Math.sin(r.angle || 0),
  }));
  // 每栋 saltHouse / 盐仓自己登记的屋基也参与碰撞（与 town-roam 读取 userData.house 一致）。
  for (const obj of scene.children) {
    const house = obj.userData?.house;
    if (!house) continue;
    rects.push({
      x: house.x,
      z: house.z,
      hw: house.w / 2 + 0.08,
      hd: house.d / 2 + 0.08,
      c: Math.cos(house.angle || 0),
      s: Math.sin(house.angle || 0),
    });
  }
  const circles = data.circles;
  const spacing = 0.36;

  function inDeck(x, z, pad = 0) {
    for (const d of decks) {
      if (
        x > d.x0 + pad &&
        x < d.x1 - pad &&
        z > d.z0 + pad &&
        z < d.z1 - pad
      )
        return d;
    }
    return null;
  }
  function inWater(x, z, pad = 0) {
    return (
      x > river.x0 + pad &&
      x < river.x1 - pad &&
      z > river.z0 + pad &&
      z < river.z1 - pad
    );
  }
  function hitsRect(o, x, z, pad = 0) {
    const dx = x - o.x,
      dz = z - o.z;
    return (
      Math.abs(dx * o.c - dz * o.s) < o.hw + pad &&
      Math.abs(dx * o.s + dz * o.c) < o.hd + pad
    );
  }
  function pass(x, z, pad = 0) {
    if (
      x < bounds.x0 + pad ||
      x > bounds.x1 - pad ||
      z < bounds.z0 + pad ||
      z > bounds.z1 - pad
    )
      return false;
    for (const r of rects) if (hitsRect(r, x, z, pad)) return false;
    for (const c of circles)
      if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
    if (inWater(x, z, pad) && !inDeck(x, z, pad + 0.02)) return false;
    return true;
  }
  function groundAt(x, z) {
    const deck = inDeck(x, z, 0);
    if (deck) return deck.y;
    for (const u of raised || [])
      if (x >= u.x0 && x <= u.x1 && z >= u.z0 && z <= u.z1) return u.y;
    return 0.024;
  }

  // ── 格点寻路（与 town-roam 同一套 4 邻格 BFS + 拉直） ─────────────────────────
  const cols = Math.ceil((bounds.x1 - bounds.x0) / spacing) + 1;
  const rows = Math.ceil((bounds.z1 - bounds.z0) / spacing) + 1;
  const total = cols * rows;
  const cellPass = new Uint8Array(total);
  const cellX = (i) => bounds.x0 + (i % cols) * spacing;
  const cellZ = (i) => bounds.z0 + Math.floor(i / cols) * spacing;
  for (let i = 0; i < total; i++)
    cellPass[i] = pass(cellX(i), cellZ(i), 0.14) ? 1 : 0;
  const prev = new Int32Array(total);
  const queue = new Int32Array(total);
  function nearestCell(x, z, maxDist = 4.2) {
    const cx = Math.round((x - bounds.x0) / spacing);
    const cz = Math.round((z - bounds.z0) / spacing);
    const reach = Math.ceil(maxDist / spacing);
    let best = -1,
      bestD = Infinity;
    for (
      let j = Math.max(0, cz - reach);
      j <= Math.min(rows - 1, cz + reach);
      j++
    )
      for (
        let i = Math.max(0, cx - reach);
        i <= Math.min(cols - 1, cx + reach);
        i++
      ) {
        const k = j * cols + i;
        if (!cellPass[k]) continue;
        const d = Math.hypot(cellX(k) - x, cellZ(k) - z);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
    return best >= 0 && bestD <= maxDist ? best : -1;
  }
  function clearLine(x, z, u, v, pad = 0.14) {
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.075));
    for (let k = 1; k <= n; k++)
      if (!pass(x + ((u - x) * k) / n, z + ((v - z) * k) / n, pad))
        return false;
    return true;
  }
  function route(sx, sz, tx, tz) {
    const start = nearestCell(sx, sz, 1.4);
    const goal = nearestCell(tx, tz, 4.6);
    if (start < 0 || goal < 0) return null;
    if (start === goal) {
      if (Math.hypot(tx - sx, tz - sz) < 0.5) return [];
      if (pass(tx, tz, 0.05) && clearLine(sx, sz, tx, tz, 0.1)) return [[tx, tz]];
      return [];
    }
    prev.fill(-1);
    let head = 0,
      tail = 0;
    prev[start] = start;
    queue[tail++] = start;
    while (head < tail) {
      const i = queue[head++];
      if (i === goal) break;
      for (const next of [i - 1, i + 1, i - cols, i + cols]) {
        if (next < 0 || next >= total || prev[next] !== -1 || !cellPass[next])
          continue;
        if (
          (next === i - 1 || next === i + 1) &&
          Math.floor(next / cols) !== Math.floor(i / cols)
        )
          continue;
        prev[next] = i;
        queue[tail++] = next;
      }
    }
    if (prev[goal] === -1) return null;
    const raw = [];
    let k = goal;
    while (prev[k] !== k) {
      raw.push([cellX(k), cellZ(k)]);
      k = prev[k];
    }
    raw.reverse();
    const out = [];
    let u = sx,
      v = sz,
      a = 0;
    while (a < raw.length) {
      let b = a;
      while (b + 1 < raw.length && clearLine(u, v, raw[b + 1][0], raw[b + 1][1]))
        b++;
      out.push(raw[b]);
      [u, v] = raw[b];
      a = b + 1;
    }
    if (
      pass(tx, tz, 0.04) &&
      clearLine(u, v, tx, tz, 0.08) &&
      Math.hypot(tx - u, tz - v) > 0.04
    )
      out.push([tx, tz]);
    return out;
  }
  function move(pos, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.085));
    const x0 = pos.x,
      z0 = pos.z;
    for (let i = 0; i < n; i++) {
      if (pass(pos.x + dx / n, pos.z + dz / n)) {
        pos.x += dx / n;
        pos.z += dz / n;
      } else if (pass(pos.x + dx / n, pos.z)) pos.x += dx / n;
      else if (pass(pos.x, pos.z + dz / n)) pos.z += dz / n;
    }
    return Math.hypot(pos.x - x0, pos.z - z0);
  }
  return {
    townId: "shigu",
    bounds,
    spacing,
    pass,
    groundAt,
    route,
    move,
    nearestCell,
    visitorStart: shiguTown.visitor.slice(0, 2),
  };
}
