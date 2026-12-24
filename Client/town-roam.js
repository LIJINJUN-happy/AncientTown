import { otherTownById } from "./othertowns.js";
import * as T from "three";
import {
  islandWalk,
  linjiangLake,
  islandPines,
  ljPeaks,
  ljPines,
  ljWillows,
  linjiangPaddies,
  qlAutumnTrees,
  qinglanQuarry,
  qlPeaks,
  qlPines,
} from "./townpages.js";
import {
  boundaryGates,
  inLinjiangMoat,
  linjiangBoundaryBridges,
  qinglanBoundaryPeaks,
} from "./town-boundary.js";
import { QINGLAN_SOUTH_BRIDGES } from "./qinglan-expansion.js";
import { QINGLAN_DEADWOOD } from "./qinglan-greenery.js";
import { LINJIANG_VEGETABLE_PLOTS } from "./linjiang-farmland.js";
import { createShiguRoam } from "./shigu-roam.js";
import { qinglanCreekInWater } from "./qinglan-creek.js";

// 青岚、临江两页的「入镇漫步」路网。
// 镇页的静态景物是多块合并网格，不能像云溪一样从场景几何自动取碰撞；
// 这里用镇页同一套坐标列出屋基、水面、桥、树干和主要陈设，再在可通行区域做格点寻路。
// pass(x,z,pad) 是连续碰撞（WASD 逐小步滑行）；route(sx,sz,tx,tz) 给点击地面/点导览自动走路的折线。
// 这里的坐标只属于各自独立镇页，不进入云溪地图或服务端碰撞。

const QINGLAN_BRIDGES = [
  { x: -46.2, z: -7.3, span: 2.75, width: 1.48, rotate: true, rise: 0.28 },
  ...QINGLAN_SOUTH_BRIDGES,
];

// 与 buildLinjiangWaterTown 的十二座石桥同一组参数。
const LINJIANG_BRIDGES = [
  { x: 48.9, z: 16, span: 2.45, width: 2.3, rotate: true, rise: 0.3 },
  { x: 129.0, z: 16, span: 2.45, width: 2.3, rotate: true, rise: 0.3 },
  { x: 82.1, z: 10.05, span: 2.45, width: 1.9, rise: 0.3 },
  { x: 86, z: 10.05, span: 2.55, width: 2.25, rise: 0.3 },
  { x: 101, z: 10.05, span: 2.45, width: 1.9, rise: 0.3 },
  { x: 70, z: 10.05, span: 2.4, width: 1.2, rise: 0.3 },
  { x: 109.4, z: 10.05, span: 2.4, width: 1.2, rise: 0.3 },
  { x: 59, z: 23.25, span: 2.55, width: 2.25, rise: 0.3 },
  { x: 69, z: 23.25, span: 2.45, width: 1.25, rise: 0.3 },
  { x: 86, z: 23.25, span: 2.55, width: 2.3, rise: 0.3 },
  { x: 112, z: 23.25, span: 2.45, width: 1.25, rise: 0.3 },
  { x: 121, z: 23.25, span: 2.55, width: 2.25, rise: 0.3 },
];

const BOARDWALK_SAMPLES = Array.from({ length: 25 }, (_, i) => {
  const { x, z } = islandWalk(i / 24);
  return [x, z];
});

function addRect(rects, x, z, w, d, angle = 0) {
  rects.push({
    x,
    z,
    hw: w / 2,
    hd: d / 2,
    c: Math.cos(angle),
    s: Math.sin(angle),
  });
}

function hitsRect(o, x, z, pad = 0) {
  const dx = x - o.x,
    dz = z - o.z;
  return (
    Math.abs(dx * o.c - dz * o.s) < o.hw + pad &&
    Math.abs(dx * o.s + dz * o.c) < o.hd + pad
  );
}

function hitsCircle(o, x, z, pad = 0) {
  return Math.hypot(x - o.x, z - o.z) < o.r + pad;
}

function inEllipse(x, z, cx, cz, rx, rz, pad = 0) {
  const u = (x - cx) / (rx + pad),
    v = (z - cz) / (rz + pad);
  return u * u + v * v < 1;
}

function bridgeAt(b, x, z, pad = 0) {
  const along = b.rotate ? x - b.x : z - b.z;
  const across = b.rotate ? z - b.z : x - b.x;
  return (
    Math.abs(along) <= b.span / 2 - 0.04 - pad &&
    Math.abs(across) <= b.width / 2 - 0.13 - pad
  );
}

function bridgeHeightAt(b, x, z) {
  const along = b.rotate ? x - b.x : z - b.z;
  const t = Math.max(0, Math.min(1, along / b.span + 0.5));
  return 0.122 + b.rise * Math.sin(Math.PI * t);
}

function distanceToPolyline(points, x, z) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i],
      [bx, bz] = points[i + 1];
    const dx = bx - ax,
      dz = bz - az;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
    );
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

function boardwalkDistance(x, z) {
  let best = Infinity;
  for (const [ax, az] of BOARDWALK_SAMPLES)
    best = Math.min(best, Math.hypot(x - ax, z - az));
  return Math.min(best, distanceToPolyline(BOARDWALK_SAMPLES, x, z));
}

export function createTownRoam(townId, scene) {
  if (townId === "shigu") return createShiguRoam(scene);
  const qinglan = townId === "qinglan";
  const bounds = qinglan
    ? { x0: -109.4, x1: -38.0, z0: -39.8, z1: 36.0 }
    : { x0: -10.0, x1: 149.5, z0: 8.0, z1: 54.9 };
  const spacing = 0.34;
  const rects = [];
  const circles = [];

  // 屋基直接读各 house 自己记下的定位（与立面使用同一个角度和宽度）。
  for (const obj of scene.children) {
    const house = obj.userData?.house;
    if (house)
      addRect(
        rects,
        house.x,
        house.z,
        house.w + 0.2,
        house.d + 0.2,
        house.angle,
      );
  }
  // 石楼、水畔亭是合并网格，只对这几个地标取场景包围盒作近似屋基。
  for (const obj of scene.children) {
    const style = obj.userData?.style;
    if (style !== "qinglan-stone" && style !== "linjiang-pavilion") continue;
    const box = new T.Box3().setFromObject(obj);
    if (!Number.isFinite(box.min.x)) continue;
    addRect(
      rects,
      (box.min.x + box.max.x) / 2,
      (box.min.z + box.max.z) / 2,
      box.max.x - box.min.x + 0.1,
      box.max.z - box.min.z + 0.1,
    );
  }
  for (const [x, z, r] of qinglan ? qlPeaks : ljPeaks)
    circles.push({ x, z, r: r * 0.94 });
  for (const [x, z, h] of qinglan ? qlPines : ljPines)
    circles.push({ x, z, r: Math.max(0.24, h * 0.055) });
  if (qinglan)
    for (const [x, z, r] of qinglanBoundaryPeaks)
      circles.push({ x, z, r: r * 0.94 });
  for (const gate of boundaryGates[townId] || [])
    for (const [x, z] of gate.posts) circles.push({ x, z, r: 0.34 });

  if (qinglan) {
    for (const [x, z] of qlAutumnTrees) circles.push({ x, z, r: 0.34 });
    // 新添的枯木是实体：倒木按长度给一个旋转矩形，枯桩和枯立木按树干留圆。
    for (const d of QINGLAN_DEADWOOD) {
      if (d.kind === "fallen" || d.kind === "hollow")
        addRect(rects, d.x, d.z, 2.25 * d.scale, 0.62 * d.scale, d.yaw);
      else
        circles.push({
          x: d.x,
          z: d.z,
          r: (d.kind === "stump" ? 0.42 : 0.3) * d.scale,
        });
    }
    // 干砌石墙、石碑座、晒秋台、摊棚和梯田。
    addRect(rects, -61.15, -18.3, 7.05, 0.46);
    addRect(rects, -51.95, -18.3, 5.5, 0.46);
    addRect(rects, -64.9, -17.95, 0.84, 0.5);
    addRect(rects, -47.7, -17.95, 0.84, 0.5);
    addRect(rects, -73, -24.3, 3.6, 2.4);
    addRect(rects, -99.5, -14.75, 1.55, 0.65);
    addRect(rects, -74, -14.75, 1.55, 0.65);
    addRect(rects, -80, -30.3, 1.55, 0.65);
    addRect(rects, -40.65, -8.85, 5.7, 5.8);
    // 水磨东侧的溪流有石桥（桥本身另可通行，见 pass）；水轮是立起来的，不占桥面。
    // 三座石牌坊的立柱（中间留出可走的门洞）。
    for (const [x, z] of [
      [-69.5, -16],
      [-64.1, -16],
      [-51.3, -16],
      [-46.5, -16],
      [-88.1, -36.1],
      [-83.9, -36.1],
    ])
      circles.push({ x, z, r: 0.31 });
    // 采石场：切石台阶、荒料、方石垛、矿砂堆、碎石堆、洞口崖壁、木吊架和料箱。
    addRect(rects, -46.55, -26.1, 1.75, 5.0);
    addRect(rects, -44.35, -24.35, 1.45, 1.24);
    addRect(rects, -39.95, -26.4, 2.1, 1.9);
    addRect(rects, -40.55, -23.4, 2.0, 1.45);
    addRect(rects, -42.45, -32.25, 9.0, 4.25);
    addRect(rects, -44.0, -28.9, 0.86, 0.62);
    addRect(rects, -44.0, -27.9, 0.56, 0.46);
    circles.push({ x: -44.85, z: -28.5, r: 0.85 });
    circles.push({ x: -47.55, z: -25.4, r: 0.37 });
    circles.push({ x: -46.1, z: -29.25, r: 0.3 });
    for (const [x, z] of [
      [-48.2, -18.7],
      [-47.15, -21.35],
      [-40.15, -22.15],
    ])
      circles.push({ x, z, r: 0.22 });
  } else {
    // 沿街摊棚、晒鱼架、渔网架、晾布架、鱼篓、旗杆与码头桩。
    for (const x of [55.6, 63.4, 59.5, 117.2, 123.8, 120.5])
      addRect(rects, x, 18.15, 1.9, 0.88);
    addRect(rects, 56.1, 22.18, 2.0, 0.36);
    addRect(rects, 63.0, 22.18, 2.0, 0.36);
    addRect(rects, 111.5, 26.5, 2.0, 0.44, -0.06);
    addRect(rects, 59.55, 22.16, 2.0, 0.5);
    addRect(rects, 56.5, 24.72, 1.92, 0.3);
    addRect(rects, 78.6, 24.72, 1.92, 0.3);
    for (const [x, z] of [
      [54.3, 17.2],
      [56.8, 17.35],
      [62.0, 17.25],
      [64.4, 17.3],
      [58.0, 21.85],
      [65.25, 21.92],
      [117.7, 31.68],
      [116.8, 33.05],
    ])
      circles.push({ x, z, r: 0.27 });
    for (const [x, z, r] of [
      [67.1, 16, 0.3],
      [72.5, 16, 0.3],
      [125.6, 16, 0.3],
      [130.8, 16, 0.3],
      [72.5, 15.0, 0.22],
      [99.5, 16.9, 0.22],
      [84.3, 25.4, 0.16],
      [87.7, 25.4, 0.16],
    ])
      circles.push({ x, z, r });
    for (const [x, z] of ljWillows) circles.push({ x, z, r: 0.32 });
    for (const [x, z] of islandPines) circles.push({ x, z, r: 0.26 });
    // 旧的两片湖田与稻草人（田埂整体也不让角色踩进浅水畦里）。
    addRect(rects, 56.6, 37.45, 9.45, 12.1);
    // 新开的五片湖田：连田埂一起挡，边缘留 0.43 的土埂余量。
    for (const field of linjiangPaddies.slice(2))
      addRect(rects, field.x, field.z, field.w + 0.86, field.d + 0.86);
    // 两片新菜畦：含四周的土垄一起挡住。
    for (const plot of LINJIANG_VEGETABLE_PLOTS)
      addRect(rects, plot.x, plot.z, plot.w + 0.44, plot.d + 0.44);
    // 落星岛的岛亭，保留绕廊一圈和木栈落脚处。
    addRect(rects, 100, 35.8, 3.1, 2.8);
  }

  const lake = {
    x: linjiangLake.x,
    z: linjiangLake.z,
    rx: linjiangLake.rx,
    rz: linjiangLake.rz,
  };

  function inStream(x, z, pad) {
    return Math.abs(x + 46.2) < 0.68 + pad && Math.abs(z + 6.35) < 2.8 + pad;
  }
  function onQinglanBridge(x, z, pad) {
    return QINGLAN_BRIDGES.some((b) => bridgeAt(b, x, z, pad));
  }
  function onBridge(x, z, pad) {
    return LINJIANG_BRIDGES.some((b) => bridgeAt(b, x, z, pad));
  }
  function onBoundaryBridge(x, z, pad) {
    return linjiangBoundaryBridges.some((b) => bridgeAt(b, x, z, pad));
  }
  function onBoardwalk(x, z, pad) {
    return boardwalkDistance(x, z) <= 0.515 - pad * 0.75;
  }
  function onIsland(x, z, pad) {
    return inEllipse(x, z, 100, 35.8, 3.0, 2.3, -pad);
  }
  function onJetty(x, z, pad) {
    return (
      x > 116.25 + pad && x < 118.86 - pad && z > 31.82 + pad && z < 33.0 - pad
    );
  }
  function inQinglanWater(x, z, pad) {
    return (
      (inStream(x, z, pad) || qinglanCreekInWater(x, z, pad)) &&
      !onQinglanBridge(x, z, pad)
    );
  }
  function inLinjiangWater(x, z, pad) {
    // 先看外圈护城江；跨江石桥是江面上唯一的通行口。
    if (inLinjiangMoat(x, z, pad) && !onBoundaryBridge(x, z, pad)) return true;
    // 湖畔石岸（RingGeometry 的外缘 1.115 倍半轴）是可见的浅色岸带；它盖住了
    // 南水巷靠近湖口的一小段，走在岸带上不算踩水。这样从桥头也能绕到木栈入口。
    if (inEllipse(x, z, lake.x, lake.z, lake.rx, lake.rz, pad)) {
      if (onBoardwalk(x, z, pad) || onIsland(x, z, pad) || onJetty(x, z, pad))
        return false;
      return true;
    }
    if (inEllipse(x, z, lake.x, lake.z, lake.rx * 1.105, lake.rz * 1.105, pad))
      return false;
    // 北水巷、南水巷、东西引河。
    const canal =
      (x > 49.42 - pad &&
        x < 128.47 + pad &&
        ((z > 9.47 - pad && z < 10.63 + pad) ||
          (z > 22.625 - pad && z < 23.875 + pad))) ||
      (((x > 48.375 - pad && x < 49.425 + pad) ||
        (x > 128.475 - pad && x < 129.525 + pad)) &&
        z > 7.24 - pad &&
        z < 23.88 + pad);
    if (canal && !onBridge(x, z, pad)) return true;
    // 荷塘北岸只允许走到 69 号桥的登岸处（桥面本身由 onBridge 放行），
    // 不要把整片荷塘北沿都当作可行走的石岸。
    if (
      inEllipse(x, z, 70.2, 26.2, 3.7, 2.68, pad) &&
      !(x > 68.0 && x < 70.0 && z > 23.4 && z < 24.55)
    )
      return true;
    return false;
  }

  function hitObstacle(x, z, pad = 0) {
    for (const r of rects) if (hitsRect(r, x, z, pad)) return true;
    for (const c of circles) if (hitsCircle(c, x, z, pad)) return true;
    return false;
  }

  function pass(x, z, pad = 0) {
    if (
      x < bounds.x0 + pad ||
      x > bounds.x1 - pad ||
      z < bounds.z0 + pad ||
      z > bounds.z1 - pad
    )
      return false;
    if (hitObstacle(x, z, pad)) return false;
    return qinglan ? !inQinglanWater(x, z, pad) : !inLinjiangWater(x, z, pad);
  }

  function groundAt(x, z) {
    if (qinglan) {
      const bridge = QINGLAN_BRIDGES.find((b) => bridgeAt(b, x, z, -0.02));
      if (bridge) return bridgeHeightAt(bridge, x, z);
      if (
        x > qinglanQuarry.x - 4.3 &&
        x < qinglanQuarry.x + 4.3 &&
        z > qinglanQuarry.z - 4.1 &&
        z < qinglanQuarry.z + 4
      )
        return 0.11;
      return 0.024;
    }
    const bridge = LINJIANG_BRIDGES.find((b) => bridgeAt(b, x, z, -0.03));
    if (bridge) return bridgeHeightAt(bridge, x, z);
    const boundaryBridge = linjiangBoundaryBridges.find((b) =>
      bridgeAt(b, x, z, -0.03),
    );
    if (boundaryBridge) return bridgeHeightAt(boundaryBridge, x, z);
    if (onBoardwalk(x, z, 0)) {
      const t = Math.max(0, Math.min(1, (z - 24.07) / 9.43));
      return islandWalk(t).y + 0.006;
    }
    if (onIsland(x, z, -0.05)) return 0.04;
    if (onJetty(x, z, 0)) return 0.115;
    return 0.024;
  }

  // ── 格点寻路 ────────────────────────────────────────────────────────────────
  const cols = Math.ceil((bounds.x1 - bounds.x0) / spacing) + 1;
  const rows = Math.ceil((bounds.z1 - bounds.z0) / spacing) + 1;
  const total = cols * rows;
  const cellPass = new Uint8Array(total);
  const cellX = (i) => bounds.x0 + (i % cols) * spacing;
  const cellZ = (i) => bounds.z0 + Math.floor(i / cols) * spacing;
  for (let i = 0; i < total; i++)
    cellPass[i] = pass(cellX(i), cellZ(i), 0.15) ? 1 : 0;
  const prev = new Int32Array(total);
  const queue = new Int32Array(total);

  function indexOf(x, z) {
    return (
      Math.round((z - bounds.z0) / spacing) * cols +
      Math.round((x - bounds.x0) / spacing)
    );
  }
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
    ) {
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
    }
    return best >= 0 && bestD <= maxDist ? best : -1;
  }

  function clearLine(x, z, u, v, pad = 0.15) {
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.075));
    for (let k = 1; k <= n; k++)
      if (!pass(x + ((u - x) * k) / n, z + ((v - z) * k) / n, pad))
        return false;
    return true;
  }

  function route(sx, sz, tx, tz) {
    const start = nearestCell(sx, sz, 1.2);
    const goal = nearestCell(tx, tz, 4.6);
    if (start < 0 || goal < 0) return null;
    if (start === goal) {
      if (Math.hypot(tx - sx, tz - sz) < 0.5) return [];
      if (pass(tx, tz, 0.05) && clearLine(sx, sz, tx, tz, 0.1))
        return [[tx, tz]];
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
        // 禁止绕过行尾 / 行首。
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

    // 去掉能直线走到的中间格点，走起来是斜线、弧线而不是在格子上拐来拐去。
    const out = [];
    let u = sx,
      v = sz,
      a = 0;
    while (a < raw.length) {
      let b = a;
      while (
        b + 1 < raw.length &&
        clearLine(u, v, raw[b + 1][0], raw[b + 1][1])
      )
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

  // WASD 的连续移动：分轴滑动，贴着屋基/水边走，不会穿进去。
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
    townId,
    bounds,
    spacing,
    pass,
    groundAt,
    route,
    move,
    nearestCell,
    visitorStart: otherTownById[townId].visitor.slice(0, 2),
  };
}
