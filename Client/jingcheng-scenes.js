// 卷五《金殿灯书》的京城章图：十处可入旧景的深度造景，与一张城墙合围的京城总图。
// 每景是一组独立的低多边形盒体布景；建筑用 models.box / roofAt 合批（带瓦面、飞檐、金脊），
// 细部（灯笼、水、匾额、帘幕、木纹）用带粗糙度的标准材质单独绘制。
// 场景里的坐标：x 向东，z 向南；镜头从东南上空看，所以正门、台基都朝 +z。
import * as T from "three";
import { capitalStreets } from "./capital-streets.js";
import {
  box as mbox,
  cone as mcone,
  rock as mrock,
  roofAt as mroofAt,
  flush as mflush,
  lantern as mlantern,
} from "./models.js";
import { resident, pose } from "./villagers.js";

const FY = 0.03;
const P = {
  stone: "#b7aa93",
  stoneLight: "#d8cbb0",
  stoneDark: "#8a7b68",
  marble: "#e3d9c2",
  marbleShade: "#c6b99f",
  marbleLight: "#f0e7d2",
  stoneBlue: "#a4aaa1",
  red: "#9a4633",
  redDark: "#6e3024",
  redBright: "#b7583d",
  lacquer: "#a84c35",
  wood: "#725038",
  woodDark: "#463024",
  woodLight: "#a3774f",
  woodPale: "#cfa87a",
  roof: "#40594f",
  roofDark: "#2e433b",
  gold: "#d5a653",
  goldLight: "#f0cd7e",
  goldDark: "#a97b3b",
  paper: "#f0dfb5",
  paperLight: "#f8eccd",
  warm: "#f6b85f",
  glow: "#f8c576",
  ink: "#2f3734",
  green: "#547264",
  greenLight: "#7d9480",
  greenDark: "#334c43",
  water: "#4f7e7a",
  waterDeep: "#37686e",
  white: "#f2ecd9",
  pink: "#d68c80",
  blue: "#44697a",
  ceramic: "#9bb9b2",
  celadon: "#8eb5ae",
};

const ROOF_GREEN = { ink: "#405f55", edge: "#b6b090", drip: "#2a4038" };
const ROOF_BLUE = { ink: "#3e5969", edge: "#b8b398", drip: "#283c47" };
const ROOF_GOLD = { ink: "#b7873f", edge: "#f0d38c", drip: "#805c2c" };
const ROOF_DARK = { ink: "#4f4b45", edge: "#a99c86", drip: "#30312e" };
const ROOF_WARM = { ink: "#6d5140", edge: "#bea885", drip: "#49362c" };

// ── 可复用的标准材质小件 ───────────────────────────────────────────────────────
const cache = new Map();
function smat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!cache.has(key))
    cache.set(
      key,
      new T.MeshStandardMaterial({ color, roughness: 0.87, ...extra }),
    );
  return cache.get(key);
}
const UNIT = new T.BoxGeometry(1, 1, 1);
function sbox(parent, x, y, z, w, h, d, color, o = {}) {
  const m = new T.Mesh(UNIT, smat(color, o.mat));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  if (o.ry) m.rotation.y = o.ry;
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.shadow !== false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function scyl(parent, x, y, z, rTop, rBot, h, color, o = {}) {
  const m = new T.Mesh(
    new T.CylinderGeometry(rTop, rBot, h, o.radial || 12, 1, !!o.open),
    smat(color, o.mat),
  );
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.shadow !== false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function ssphere(parent, x, y, z, sx, sy, sz, color, o = {}) {
  const m = new T.Mesh(
    new T.SphereGeometry(1, o.ws || 12, o.hs || 8),
    smat(color, o.mat),
  );
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = o.shadow !== false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function storus(parent, x, y, z, r, tube, color, o = {}) {
  const m = new T.Mesh(
    new T.TorusGeometry(r, tube, 6, o.seg || 24, o.arc || Math.PI * 2),
    smat(color, o.mat),
  );
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.shadow !== false;
  parent.add(m);
  return m;
}
function mroof(x, z, y, w, d, h, pal = ROOF_GREEN) {
  // 章图没有铺瓦面贴图：保留 palette.ink 的真正瓦色（金瓦、青瓦、墨瓦都能分开）。
  mroofAt(x, z, y, w, d, h, { ...pal, preserve: true });
}
function bx(color, x, y, z, w, h, d, ry = 0) {
  mbox(color, x, y, z, w, h, d, ry);
}

// 文字纹理（只在浏览器里创建；Node 构建测试只检查几何）。
function labelTexture(
  text,
  {
    bg = "#472c20",
    fg = "#f3d794",
    border = "#c39b5c",
    w = 768,
    h = 224,
    vertical = false,
  } = {},
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, "#2b1b14");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = border;
  g.lineWidth = 8;
  g.strokeRect(12, 12, w - 24, h - 24);
  g.strokeStyle = "#ad8350";
  g.lineWidth = 2;
  g.strokeRect(24, 24, w - 48, h - 48);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (vertical) {
    const step = (h - 66) / text.length;
    const size = Math.min(110, step * 0.88);
    g.font = `700 ${size}px KaiTi, STKaiti, "Noto Serif SC", "Microsoft YaHei", serif`;
    for (let i = 0; i < text.length; i++)
      g.fillText(text[i], w / 2, 38 + step * (i + 0.5));
  } else {
    let size = Math.min(h * 0.62, 140);
    do {
      g.font = `700 ${size}px KaiTi, STKaiti, "Noto Serif SC", "Microsoft YaHei", serif`;
      size -= 4;
    } while (g.measureText(text).width > w - 80 && size > 32);
    g.fillText(text, w / 2, h / 2 + 4);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function plaque(ctx, text, x, y, z, w, h, o = {}) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = o.ry || 0;
  g.userData.plaque = text;
  g.userData.boardWidth = w;
  g.userData.boardHeight = h;
  ctx.stage.add(g);
  // Project the sign beyond the fascia. Both timber brackets reach back
  // to its mounting plane and rotate with the face.
  const depth = o.bracket ?? 0;
  if (depth) {
    g.translateZ(depth);
    for (const side of [-1, 1])
      sbox(
        g,
        side * w * 0.32,
        0,
        -depth / 2 - 0.06,
        0.08,
        0.09,
        depth + 0.12,
        P.woodDark,
      );
  }
  sbox(g, 0, 0, 0, w + 0.16, h + 0.16, 0.1, o.frame || "#4a2d1e");
  sbox(g, 0, h / 2 + 0.12, 0, w + 0.32, 0.075, 0.18, o.rim || P.goldDark);
  sbox(g, 0, -h / 2 - 0.12, 0, w + 0.32, 0.075, 0.18, o.rim || P.goldDark);
  if (typeof document !== "undefined") {
    const face = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: labelTexture(text, o) }),
    );
    face.position.z = 0.058;
    g.add(face);
  } else sbox(g, 0, 0, 0.055, w, h, 0.02, o.bg || "#4a2d1e", { shadow: false });
  return g;
}

// 灯：记录位置，buildCapitalScene 结束时统一加 sprite 光晕。
function glow(ctx, x, y, z, size = 1.25, color = 0xffb45a, alpha = 0.5) {
  ctx.glows.push({ x, y, z, size, color, alpha });
}
function lamp(ctx, x, y, z, o = {}) {
  const s = o.scale || 1;
  mlantern(x, y, z);
  glow(ctx, x, y, z, 1.25 * s, 0xffb45a, o.alpha ?? 0.5);
}
function bigLantern(ctx, x, y, z, r = 0.3, h = 0.52) {
  const m = new T.Mesh(
    new T.SphereGeometry(1, 14, 9),
    new T.MeshStandardMaterial({
      color: 0xd75735,
      emissive: 0xff9c42,
      emissiveIntensity: 0.9,
      roughness: 0.6,
    }),
  );
  m.position.set(x, y, z);
  m.scale.set(r, h, r);
  ctx.stage.add(m);
  scyl(ctx.stage, x, y + h + 0.04, z, r * 0.45, r * 0.6, 0.08, P.goldDark, {
    radial: 10,
  });
  scyl(ctx.stage, x, y - h - 0.05, z, r * 0.48, r * 0.38, 0.09, P.goldDark, {
    radial: 10,
  });
  scyl(ctx.stage, x, y - h - 0.28, z, 0.022, 0.022, 0.4, P.redDark, {
    radial: 5,
  });
  glow(ctx, x, y, z, r * 5.2, 0xffb45a, 0.62);
  return m;
}

// 水：带流动亮纹的水面
function waterSurface(ctx, x, z, w, d, y = FY, color = P.water) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshStandardMaterial({
      color,
      roughness: 0.24,
      metalness: 0.08,
      transparent: true,
      opacity: 0.93,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  ctx.stage.add(m);
  const glints = new T.Group();
  const gm = new T.MeshBasicMaterial({
    color: 0xf4edd1,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const seg = new T.PlaneGeometry(1, 1);
  for (let i = 0; i < Math.round((w * d) / 14); i++) {
    const g = new T.Mesh(seg, gm);
    g.rotation.x = -Math.PI / 2;
    const px = x - w / 2 + ((i * 47.3) % w);
    const pz = z - d / 2 + ((i * 29.7) % d);
    g.position.set(px, y + 0.012, pz);
    g.scale.set(0.5 + ((i * 7) % 11) * 0.09, 0.045 + (i % 3) * 0.02, 1);
    glints.add(g);
  }
  ctx.stage.add(glints);
  ctx.updaters.push((t) => {
    glints.position.x = Math.sin(t * 0.23) * 0.45;
    glints.position.z = Math.cos(t * 0.17) * 0.18;
    gm.opacity = 0.2 + 0.08 * Math.sin(t * 1.25);
  });
  return m;
}
function tileFloor(
  x0,
  x1,
  z0,
  z1,
  a = P.stone,
  b = P.stoneLight,
  tile = 2,
  y = 0.008,
  t = 0.04,
) {
  for (let ix = 0, x = x0; x < x1; ix++) {
    const w = Math.min(tile, x1 - x);
    for (let iz = 0, z = z0; z < z1; iz++) {
      const d = Math.min(tile, z1 - z);
      bx((ix + iz) % 2 ? a : b, x + w / 2, y, z + d / 2, w - 0.04, t, d - 0.04);
      z += tile;
    }
    x += tile;
  }
}
function stairs(
  ctx,
  x,
  zBottom,
  width,
  n,
  rise = 0.15,
  depth = 0.34,
  colorA = P.stoneLight,
  colorB = P.stone,
  y0 = FY,
) {
  for (let i = 0; i < n; i++)
    bx(
      i % 2 ? colorA : colorB,
      x,
      y0 + (rise * (i + 1)) / 2,
      zBottom - i * depth,
      width,
      rise * (i + 1),
      depth + 0.02,
    );
}
function railX(ctx, x0, x1, z, y, h = 0.65, color = P.marble, gap = 0) {
  if (gap) {
    railX(ctx, x0, -gap, z, y, h, color);
    railX(ctx, gap, x1, z, y, h, color);
    return;
  }
  bx(color, (x0 + x1) / 2, y + h, z, x1 - x0, 0.085, 0.14);
  bx(color, (x0 + x1) / 2, y + h * 0.48, z, x1 - x0, 0.055, 0.09);
  const n = Math.max(2, Math.round((x1 - x0) / 0.8));
  for (let i = 0; i <= n; i++) {
    const xx = x0 + ((x1 - x0) * i) / n;
    bx(color, xx, y + h / 2, z, 0.16, h, 0.18);
    bx(P.gold, xx, y + h + 0.09, z, 0.2, 0.055, 0.22);
  }
}
function railZ(ctx, z0, z1, x, y, h = 0.65, color = P.marble, gap = 0) {
  if (gap) {
    railZ(ctx, z0, gap, x, y, h, color);
    railZ(ctx, gap, z1, x, y, h, color);
    return;
  }
  bx(color, x, y + h, (z0 + z1) / 2, 0.14, 0.085, z1 - z0);
  bx(color, x, y + h * 0.48, (z0 + z1) / 2, 0.09, 0.055, z1 - z0);
  const n = Math.max(2, Math.round((z1 - z0) / 0.8));
  for (let i = 0; i <= n; i++) {
    const zz = z0 + ((z1 - z0) * i) / n;
    bx(color, x, y + h / 2, zz, 0.18, h, 0.16);
    bx(P.gold, x, y + h + 0.09, zz, 0.22, 0.055, 0.2);
  }
}
function column(ctx, x, z, y0, h, r = 0.22, color = P.red, o = {}) {
  const g = ctx.stage;
  scyl(g, x, y0 + h / 2, z, r, r * 1.06, h, color, { radial: 12 });
  scyl(g, x, y0 + 0.05, z, r * 1.55, r * 1.75, 0.1, o.base || P.marbleShade, {
    radial: 12,
  });
  scyl(g, x, y0 + h - 0.08, z, r * 1.3, r * 1.34, 0.14, o.cap || P.gold, {
    radial: 12,
  });
  if (o.band) {
    scyl(g, x, y0 + h * 0.56, z, r * 1.07, r * 1.07, 0.09, P.gold, {
      radial: 12,
    });
  }
  if (o.bands)
    for (const f of [0.28, 0.53, 0.78])
      scyl(g, x, y0 + h * f, z, r * 1.07, r * 1.07, 0.065, P.gold, {
        radial: 12,
      });
  return g;
}
function latticeWindow(ctx, x, y, z, w, h, o = {}) {
  const frame = o.frame || P.woodDark;
  const glowC = o.glow || "#f6ba65";
  const depth = o.depth || 0.06;
  bx(frame, x, y, z, w + 0.18, h + 0.18, depth);
  bx(glowC, x, y, z + 0.02, w, h, depth * 0.45);
  for (let i = 1; i < (o.cols || 4); i++)
    bx(
      frame,
      x - w / 2 + (i * w) / (o.cols || 4),
      y,
      z + 0.045,
      0.045,
      h,
      depth * 0.7,
    );
  for (let i = 1; i < (o.rows || 3); i++)
    bx(
      frame,
      x,
      y - h / 2 + (i * h) / (o.rows || 3),
      z + 0.045,
      w,
      0.045,
      depth * 0.7,
    );
  bx(frame, x, y - h / 2 - 0.08, z + 0.035, w + 0.26, 0.075, depth + 0.08);
}
function interiorWall(ctx, x0, x1, zBack, yTop, o = {}) {
  const wall = o.wall || P.paper;
  const w = x1 - x0,
    cx = (x0 + x1) / 2;
  bx(wall, cx, (FY + yTop) / 2, zBack - 0.12, w, yTop - FY, 0.24);
  // 木墙裙、横梁、立柱
  bx(o.skirt || P.woodDark, cx, FY + 0.38, zBack + 0.02, w, 0.72, 0.09);
  bx(o.wood || P.wood, cx, FY + 0.77, zBack + 0.055, w + 0.06, 0.09, 0.1);
  bx(
    o.beam || P.woodDark,
    cx,
    yTop - 0.12,
    zBack + 0.015,
    w + 0.15,
    0.25,
    0.19,
  );
  bx(P.woodDark, cx, yTop + 0.07, zBack + 0.02, w + 0.24, 0.16, 0.3);
  const bays = o.bays || 6;
  for (let i = 0; i <= bays; i++)
    bx(
      o.wood || P.wood,
      x0 + (w * i) / bays,
      (FY + yTop) / 2,
      zBack + 0.04,
      0.14,
      yTop - FY,
      0.14,
    );
  // 侧墙（西侧，朝东的面朝镜头）
  if (o.left !== false) {
    bx(
      wall,
      x0 - 0.1,
      (FY + yTop) / 2,
      zBack,
      0.22,
      yTop - FY,
      0.22 + (o.leftDepth || 0),
    );
    bx(o.skirt || P.woodDark, x0 + 0.02, FY + 0.38, zBack, 0.09, 0.72, 0.1);
    bx(o.wood || P.wood, x0 + 0.045, yTop - 0.12, zBack, 0.12, 0.26, 0.22);
  }
}
function roundTable(ctx, x, z, r = 0.66, y = FY) {
  const g = ctx.stage;
  scyl(g, x, y + r * 1.02, z, r, r, 0.1, P.woodLight, { radial: 18 });
  scyl(g, x, y + r * 0.99, z, r * 0.86, r * 0.86, 0.025, P.woodPale, {
    radial: 18,
  });
  scyl(g, x, y + r * 0.5, z, 0.12, 0.2, r, P.woodDark, { radial: 10 });
  scyl(g, x, y + 0.04, z, r * 0.5, r * 0.56, 0.08, P.woodDark, { radial: 12 });
  return g;
}
function stool(ctx, x, z, s = 0.3, y = FY) {
  const g = ctx.stage;
  scyl(g, x, y + 0.22, z, s, s * 0.88, 0.1, P.woodLight, { radial: 12 });
  scyl(g, x, y + 0.11, z, s * 0.35, s * 0.45, 0.22, P.woodDark, { radial: 8 });
}
function teaSet(ctx, x, y, z, s = 1) {
  const g = ctx.stage;
  scyl(g, x, y + 0.1 * s, z, 0.065 * s, 0.085 * s, 0.14 * s, P.woodDark, {
    radial: 10,
  });
  scyl(g, x, y + 0.19 * s, z, 0.035 * s, 0.06 * s, 0.05 * s, P.goldDark, {
    radial: 8,
  });
}
function tree(ctx, x, z, h = 3.5, o = {}) {
  const g = ctx.stage;
  const kind = o.kind || "green";
  const leaf =
    kind === "gold"
      ? ["#b18d4d", "#c5a05a", "#977543"]
      : kind === "pine"
        ? ["#446357", "#557363", "#65816a"]
        : ["#5b7753", "#6d895c", "#7f9665"];
  scyl(g, x, 0.03 + h * 0.3, z, h * 0.028, h * 0.048, h * 0.6, "#5e4937", {
    radial: 8,
  });
  if (kind === "pine")
    for (let j = 0; j < 4; j++)
      scyl(
        g,
        x,
        0.03 + h * 0.45 + j * h * 0.13,
        z,
        h * (0.17 - j * 0.033),
        h * 0.2,
        h * 0.24,
        leaf[j % 3],
        { radial: 7, mat: { flatShading: true } },
      );
  else if (kind === "willow") {
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2;
      sbox(
        g,
        x + Math.cos(a) * h * 0.24,
        0.03 + h * 0.42,
        z + Math.sin(a) * h * 0.22,
        0.17,
        h * 0.5,
        0.17,
        leaf[j % 3],
        {
          rz: Math.cos(a) * 0.26,
          rx: Math.sin(a) * 0.2,
          mat: { flatShading: true },
        },
      );
      ssphere(
        g,
        x + Math.cos(a) * h * 0.3,
        0.03 + h * 0.63,
        z + Math.sin(a) * h * 0.27,
        h * 0.15,
        h * 0.1,
        h * 0.14,
        leaf[(j + 1) % 3],
        { mat: { flatShading: true } },
      );
    }
  } else {
    ssphere(g, x, 0.03 + h * 0.68, z, h * 0.29, h * 0.25, h * 0.28, leaf[0], {
      ws: 8,
      hs: 6,
      mat: { flatShading: true },
    });
    ssphere(
      g,
      x + h * 0.18,
      0.03 + h * 0.78,
      z - h * 0.07,
      h * 0.21,
      h * 0.18,
      h * 0.2,
      leaf[1],
      { ws: 8, hs: 6, mat: { flatShading: true } },
    );
    ssphere(
      g,
      x - h * 0.17,
      0.03 + h * 0.83,
      z + h * 0.1,
      h * 0.17,
      h * 0.16,
      h * 0.16,
      leaf[2],
      { ws: 8, hs: 6, mat: { flatShading: true } },
    );
  }
  return g;
}
function smallCrate(ctx, x, y, z, s = 0.62, color = P.woodLight) {
  const g = ctx.stage;
  sbox(g, x, y + s / 2, z, s, s, s, color);
  sbox(g, x, y + s / 2, z, s + 0.035, 0.07, s + 0.035, P.woodDark);
  sbox(g, x, y + s / 2, z, 0.07, s + 0.035, s + 0.035, P.woodDark);
  sbox(g, x, y + s / 2, z, s + 0.035, s + 0.035, 0.07, P.woodDark);
}
function stoneLion(ctx, x, z, facing = 1, y = FY) {
  const g = ctx.stage;
  sbox(g, x, y + 0.14, z, 0.95, 0.28, 0.8, P.marbleShade);
  sbox(g, x, y + 0.55, z, 0.66, 0.56, 0.56, P.marble);
  ssphere(g, x, y + 1.01, z + 0.13 * facing, 0.37, 0.33, 0.35, P.marble);
  ssphere(g, x, y + 1.23, z + 0.22 * facing, 0.27, 0.25, 0.24, P.marble);
  ssphere(g, x, y + 1.07, z + 0.42 * facing, 0.15, 0.12, 0.15, P.marbleShade);
  for (const dx of [-0.22, 0.22])
    ssphere(
      g,
      x + dx,
      y + 1.38,
      z + 0.25 * facing,
      0.09,
      0.09,
      0.08,
      P.marbleShade,
    );
  ssphere(
    g,
    x + 0.2,
    y + 0.83,
    z - 0.18 * facing,
    0.13,
    0.24,
    0.13,
    P.marbleShade,
  );
  sbox(g, x - 0.36, y + 0.34, z + 0.2 * facing, 0.15, 0.42, 0.22, P.marble);
  sbox(g, x + 0.36, y + 0.34, z + 0.2 * facing, 0.15, 0.42, 0.22, P.marble);
}
function stepsBlock(
  ctx,
  x,
  zBottom,
  width,
  n,
  rise,
  depth,
  topColor = P.marble,
  y0 = FY,
) {
  for (let i = 0; i < n; i++)
    bx(
      i % 2 ? P.marbleShade : topColor,
      x,
      y0 + (rise * (i + 1)) / 2,
      zBottom - i * depth,
      width,
      rise * (i + 1),
      depth + 0.035,
    );
}
function bannerStrip(ctx, x, y, z, w, h, color = P.redBright, o = {}) {
  const m = new T.Group();
  m.position.set(x, y, z);
  ctx.stage.add(m);
  sbox(m, 0, 0, 0, w, h, 0.035, color, { shadow: false });
  sbox(m, 0, -h / 2 + 0.1, 0, w + 0.03, 0.06, 0.05, P.gold);
  if (o.motif)
    ssphere(m, 0, 0, 0.03, w * 0.24, w * 0.24, 0.03, P.goldLight, {
      shadow: false,
    });
  ctx.flags.push({
    mesh: m,
    base: 0,
    phase: ctx.flags.length * 1.31,
    amp: 0.05,
  });
  return m;
}
function cloudStripe(ctx, x, y, z, w, d = 0.02, color = P.gold, ry = 0) {
  const m = sbox(ctx.stage, x, y, z, w, 0.035, d, color, { ry, shadow: false });
  return m;
}

// ── 场景元数据 ───────────────────────────────────────────────────────────────
const SITE_INFO = {
  city: {
    name: "京城",
    note: "京城再次外拓：外坊添一百零九户街景房舍、十六种样式，又有寺庙、祠堂、高楼与竹林；点街匾可入十处旧景。",
    look: {
      bg: 0xead7b3,
      sunColor: 0xffe3b2,
      sunIntensity: 2.42,
      sky: 0xfff2d8,
      ground: 0x9b8a70,
      hemi: 2.02,
    },
    zoom: 0.155,
    target: [0, 10, 12],
    hero: [0, 0.035, 21.4],
    landmarks: [
      [
        "城垣宫阙",
        "青砖脚、垛口、四角楼与东西城楼合抱再次外拓的京城。宫城金瓦、靖王府、都水监与北河仍留在原来的中轴上。",
      ],
      [
        "朱雀长街",
        "南北御道一条金线，两侧是十二家题名老铺；东西两坊、南门内街又添一百零九户新屋——青瓦民宅、二层木楼、绸庄、客栈、钱庄、书楼与高阁错落，十六种样式各不相同。",
      ],
      [
        "外坊风物",
        "大相国寺的香火与千佛塔、忠孝祠的敬祖堂、东西外坊的望京楼、钟鼓楼、文昌阁三座高楼，还有青竹苑的满苑修竹与竹亭，皆只作京城景物。",
      ],
    ],
  },
  street: {
    name: "京城南门",
    note: "点地面或用方向键沿长街行走，按 E 打开卷册。",
    look: {
      bg: 0xefe0c1,
      sunColor: 0xffe4b3,
      sunIntensity: 2.5,
      sky: 0xfff3dd,
      ground: 0x9c8b72,
      hemi: 2.0,
    },
    zoom: 0.95,
    hero: [0, 0.035, 9.8],
    landmarks: [
      [
        "南门城楼",
        "重檐金脊压在青砖城台上，城门上悬着「京城南门」匾。长街由此向北铺进京城。",
      ],
      [
        "御街石灯",
        "八根石灯柱夹着青石御道。灯纸一亮，整条街都像被金线穿起来。",
      ],
      [
        "长街铺面",
        "粉墙木柱、两层小楼，茶字招旗与药铺布幌在风里轻轻摆。南门客馆与长街茶楼都在这条街上。",
      ],
    ],
  },
  dock: {
    name: "北河官舫",
    note: "官船在河岸交接诏书和四镇账箱。",
    look: {
      bg: 0xe1e1cf,
      sunColor: 0xffe4bc,
      sunIntensity: 2.32,
      sky: 0xf6f3e3,
      ground: 0x8e9b8c,
      hemi: 1.95,
    },
    hero: [0, 0.1, 9.6],
    landmarks: [
      ["北河官舫", "朱栏金脊的两层官舫泊在河心，桅上不挂盐帆，只悬两盏官灯。"],
      ["石阶码头", "九级青石阶下到水边，挑夫把四镇的账箱一担担挑上来。"],
      [
        "垂柳与渡旗",
        "岸柳垂到水面上。旗在风里指向石鼓方向：这船从上游来，载着四镇的凭据。",
      ],
    ],
  },
  inn: {
    name: "南门客馆",
    note: "两卷文书摊在长案上，等候入宫。",
    look: {
      bg: 0xefe0c4,
      sunColor: 0xffe6c0,
      sunIntensity: 2.42,
      sky: 0xfff4e0,
      ground: 0x9a8870,
      hemi: 2.02,
    },
    hero: [0, 0.035, 4.9],
    landmarks: [
      ["客馆长案", "两卷文书摊在案心，旁边压着砚台与笔架。临窗的灯还没剪芯。"],
      ["青梧的账桌", "靠右的木案上码着账簿、算盘与银钱匣，墨迹未干。"],
      ["两张客床", "蓝帐木床，床头各放一只行囊。窗纸是暖黄的，像夜里留的灯。"],
    ],
  },
  tea: {
    name: "长街茶楼",
    note: "醒木、茶座与听书的木台。",
    look: {
      bg: 0xf0e0c2,
      sunColor: 0xffe0ae,
      sunIntensity: 2.38,
      sky: 0xfff1d9,
      ground: 0x998367,
      hemi: 1.98,
    },
    hero: [0, 0.035, 5.5],
    landmarks: [
      [
        "说书木台",
        "半人高的台子，一方醒木、一张讲桌。闻声先生一拍醒木，满堂便都静了。",
      ],
      [
        "楼上茶座",
        "二层围着墨绿栏杆，靠栏的位置能听见楼下说书，也能望见南门城楼。",
      ],
      ["茶博士柜台", "青花茶罐排了两层，铜壶坐在小炉上。桌上茶碗仍冒着白汽。"],
    ],
  },
  mansion: {
    name: "靖王府听雁堂",
    note: "旧河图前留着一盏灯。",
    look: {
      bg: 0xeeddbe,
      sunColor: 0xffe2b5,
      sunIntensity: 2.38,
      sky: 0xfff1d7,
      ground: 0x948067,
      hemi: 1.95,
    },
    hero: [0, 0.035, 5.3],
    landmarks: [
      ["旧河图", "整面墙的北河水图：三道水线、七处闸口，都用墨线与朱印标着。"],
      ["长案与铜炉", "案上放着残卷、香炉和那只留给后来人的旧灯。"],
      [
        "听雁堂匾",
        "金漆匾额悬在梁上。父王说，雁过留声，做过事的人得留下名字。",
      ],
    ],
  },
  archive: {
    name: "都水监旧档房",
    note: "河图沿墙装匣，案上留着待查的残卷。",
    look: {
      bg: 0xe8dec7,
      sunColor: 0xfce3bc,
      sunIntensity: 2.25,
      sky: 0xf3eee0,
      ground: 0x8c806d,
      hemi: 2.0,
    },
    hero: [0, 0.035, 5.1],
    landmarks: [
      [
        "五列档架",
        "河图、闸簿、值簿分匣收在架上。有的格子空着，纸标签还挂在原处。",
      ],
      [
        "阅档长案",
        "油灯压着摊开的旧档，纸角微微卷起；旁边摆着拓印用的纸与墨。",
      ],
      ["水位尺", "墙角立着一根水则木尺，上头刻着小字：某年某月，水过线三寸。"],
    ],
  },
  sluice: {
    name: "北河旧闸",
    note: "闸房的水位石与值簿可以互证。",
    look: {
      bg: 0xdfe2cf,
      sunColor: 0xffe5ba,
      sunIntensity: 2.28,
      sky: 0xf2f2e1,
      ground: 0x8c917f,
      hemi: 2.0,
    },
    hero: [0, 0.035, 8.4],
    landmarks: [
      [
        "三孔闸门",
        "石闸分成三孔，闸板一槽一槽叠在墩间。铁环、转轮与木绞盘还都能转。",
      ],
      [
        "水位石柱",
        "右岸石柱刻着水位，朱砂线比旧印高出一指。闸夫丁顺的值簿上也记了一笔。",
      ],
      [
        "闸上木桥",
        "窄木桥搭在闸墩上，栏杆被水电年年磨得发亮。站得近，能听见水从板缝里漏下去。",
      ],
    ],
  },
  gate: {
    name: "宫门",
    note: "宫门前验印，通政司在阶下收折。",
    look: {
      bg: 0xf0ddb6,
      sunColor: 0xffdfae,
      sunIntensity: 2.48,
      sky: 0xfff0d1,
      ground: 0x9d8668,
      hemi: 2.0,
    },
    zoom: 0.84,
    hero: [0, 0.035, 8.3],
    landmarks: [
      [
        "三间宫门",
        "朱墙金瓦，正门与左右便门一列排开。门钉是一颗一颗的铜，殿前砖缝里没有一根草。",
      ],
      ["汉白玉阶", "九级石阶与望柱栏板都从宫里运来，阶心一条龙尾道只供御驾。"],
      [
        "华表与石狮",
        "两根华表分列阶前，云板向东。石狮蹲在须弥座上，比人还高。",
      ],
    ],
  },
  hall: {
    name: "金殿",
    note: "四镇凭据由此递到御阶前。",
    look: {
      bg: 0xf3dfb0,
      sunColor: 0xffe0a2,
      sunIntensity: 2.5,
      sky: 0xfff0cc,
      ground: 0xa68b61,
      hemi: 2.05,
    },
    hero: [0, 0.035, 6.2],
    landmarks: [
      [
        "三层丹陛",
        "汉白玉台基分三层，正中是云龙石阶。四镇凭据要从此处递到御前。",
      ],
      [
        "御案与金屏",
        "髹金御案后立着九扇金屏，屏心刻着云龙捧日。案头两盏长灯从不熄。",
      ],
      ["金殿梁柱", "朱漆大柱十二根，柱础是整石。仰头只剩一片金瓦青天的回响。"],
    ],
  },
  bridge: {
    name: "云溪归雁桥",
    note: "隔年正月十五，归雁桥头的灯亮了。",
    look: {
      bg: 0x1a2638,
      sunColor: 0xb9c8e8,
      sunIntensity: 0.95,
      sky: 0x7f92ad,
      ground: 0x263242,
      hemi: 1.25,
      fog: 0x1b293c,
      fogNear: 28,
      fogFar: 82,
    },
    hero: [0, 0.035, 8.1],
    landmarks: [
      [
        "归雁桥",
        "木拱桥从这岸跨到那岸，红栏金顶。桥板的弧度，正是云溪人走了百年的那道弧。",
      ],
      [
        "千盏河灯",
        "正月十五，四镇的人各放一盏灯在水上；灯顺水而去，像一条不夜的路。",
      ],
      ["隔年的灯火", "桥头云溪人家的窗也亮了。有人喊了一声：咱们郡主。"],
    ],
  },
};

// ── 1. 京城南门 · 长街 ───────────────────────────────────────────────────────
function cityRowHouse(ctx, x, z, w, d, floors, o = {}) {
  const g = ctx.stage;
  const wall = o.wall || "#e5d5b6";
  bx(P.stoneDark, x, FY + 0.15, z, w + 0.35, 0.3, d + 0.35);
  bx(P.stoneLight, x, FY + 0.29, z, w + 0.12, 0.1, d + 0.12);
  let y = FY + 0.34;
  const fh = 1.48;
  for (let f = 0; f < floors; f++) {
    bx(wall, x, y + fh / 2, z, w, fh, d);
    bx(o.timber || P.woodDark, x, y + fh - 0.06, z, w + 0.04, 0.14, d + 0.04);
    bx(o.timber || P.woodDark, x, y + 0.36, z, w * 0.93, 0.075, d * 0.93);
    for (const side of [-1, 1]) {
      bx(
        P.woodDark,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z + d / 2,
        0.15,
        fh,
        0.085,
      );
      bx(
        P.woodDark,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z - d / 2,
        0.15,
        fh,
        0.085,
      );
    }
    if (f === 0) {
      bx(P.woodDark, x, y + 0.7, z + d / 2 + 0.02, w * 0.3, 1.08, 0.075);
      bx(P.woodLight, x, y + 0.68, z + d / 2 + 0.065, w * 0.24, 0.96, 0.04);
      bx("#4e3022", x, y + 0.68, z + d / 2 + 0.09, 0.035, 0.95, 0.025);
      for (const dx of [-0.18, 0.18])
        for (const dy of [-0.16, 0.16])
          bx(
            P.gold,
            x + dx * w,
            y + 0.68 + dy,
            z + d / 2 + 0.095,
            0.055,
            0.055,
            0.02,
          );
      bx(P.stoneLight, x, FY + 0.09, z + d / 2 + 0.36, w * 0.38, 0.18, 0.56);
      for (const side of [-1, 1])
        latticeWindow(
          ctx,
          x + side * w * 0.31,
          y + 0.88,
          z + d / 2 + 0.03,
          w * 0.21,
          0.64,
          { cols: 3, rows: 2 },
        );
    } else {
      for (const sx of [-1, 1])
        bx(
          P.woodDark,
          x + sx * (w / 2 - 0.07),
          y + fh / 2,
          z + d / 2 + 0.02,
          0.16,
          fh,
          0.1,
        );
      bx(P.woodLight, x, y + 0.07, z + d / 2 + 0.28, w * 0.9, 0.09, 0.5);
      for (let i = 0; i <= 9; i++)
        bx(
          P.woodDark,
          x - w * 0.42 + (i * w * 0.84) / 9,
          y + 0.29,
          z + d / 2 + 0.5,
          0.06,
          0.46,
          0.06,
        );
      bx(P.woodDark, x, y + 0.52, z + d / 2 + 0.5, w * 0.9, 0.065, 0.075);
      for (const sx of [-1, 1])
        latticeWindow(
          ctx,
          x + sx * w * 0.25,
          y + 0.76,
          z + d / 2 + 0.03,
          w * 0.25,
          0.68,
          { cols: 3, rows: 2 },
        );
    }
    y += fh;
    if (f < floors - 1)
      mroof(x, z, y - 0.05, w + 1.0, d + 0.85, 0.33, o.roof || ROOF_BLUE);
  }
  mroof(
    x,
    z,
    y - 0.06,
    w + 1.25,
    d + 1.18,
    o.rise || 0.98,
    o.roof || ROOF_BLUE,
  );
  bx(P.goldDark, x, y + (o.rise || 0.98) + 0.1, z, 0.16, 0.17, 0.55);
  // 门灯以短横木挑出墙面。
  for (const side of [-1, 1]) {
    const lx = x + side * w * 0.36;
    bx(P.woodDark, lx, y - 0.84, z + d / 2 + 0.31, 0.07, 0.08, 0.69);
    lamp(ctx, lx, y - 1.02, z + d / 2 + 0.62, { scale: 0.9 });
  }
  if (o.sign)
    plaque(
      ctx,
      o.sign,
      x,
      y - 0.48,
      z + d / 2 + 0.16,
      Math.min(w * 0.6, 2.35),
      0.52,
      { bracket: o.sign === "书画斋" ? 0.78 : 0.32, ...o.signOpts },
    );
}

function buildStreet(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.17, 0, 33.4, 0.34, 29);
  tileFloor(-16.3, 16.3, -13.5, 14, "#c2b59e", "#b3a690", 1.9, 0.005, 0.05);
  // 御道中央：一列宽石板与两侧深色石牙子
  for (let i = 0; i < 12; i++)
    bx(
      i % 2 ? "#e6d8b8" : "#d9cbac",
      0,
      FY + 0.004,
      -6 + i * 1.62,
      4.3,
      0.035,
      1.5,
    );
  for (const sx of [-1, 1]) {
    bx("#978773", sx * 2.22, FY + 0.008, 3.4, 0.16, 0.045, 19.2);
    bx("#b5a58d", sx * 4.45, FY + 0.004, 3.6, 0.2, 0.045, 19.0);
  }
  // 南门城台与城楼
  const wallZ = -10.7;
  for (const sx of [-1, 1]) {
    bx("#9e927e", sx * 9.65, 1.92, wallZ, 13.0, 3.84, 1.55);
    bx("#7f7361", sx * 9.65, 0.36, wallZ, 13.2, 0.36, 1.75);
    bx("#c1b195", sx * 9.65, 3.86, wallZ, 13.0, 0.1, 1.65);
    for (let i = 0; i < 10; i++) {
      bx(
        "#ad9e82",
        sx * (3.9 + i * 1.28),
        4.14,
        wallZ + 0.52,
        0.58,
        0.48,
        0.44,
      );
      bx("#8f836f", sx * (3.9 + i * 1.28), 0.95, wallZ + 0.8, 0.42, 0.4, 0.06);
    }
    bx("#b8a78a", sx * 9.65, 1.7, wallZ + 0.8, 13.1, 2.0, 0.06);
    bx("#aa9b80", sx * 9.65, 2.8, wallZ + 0.82, 13.1, 0.08, 0.055);
  }
  // 城门楼：厚墩、朱柱、两重金瓦顶
  bx("#7e7464", 0, 2.15, -10.35, 6.8, 4.25, 2.0);
  bx("#a6967b", 0, 4.3, -10.3, 7.3, 0.18, 2.25);
  // 拱形门洞：暗洞里看得到红漆大门与铜钉
  bx("#1f1a17", 0, 1.72, -9.34, 4.2, 3.42, 0.1);
  for (const sx of [-1, 1]) {
    bx(P.redDark, sx * 1.62, 1.72, -9.26, 1.83, 3.2, 0.08);
    bx(P.red, sx * 1.62, 1.72, -9.215, 1.64, 3.04, 0.04);
    bx(P.gold, sx * 1.62, 1.72, -9.19, 0.07, 3.0, 0.025);
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++)
        ssphere(
          g,
          sx * 1.62 + sx * 0.15 + sx * c * 0.45,
          0.55 + r * 0.56,
          -9.17,
          0.05,
          0.05,
          0.035,
          P.gold,
          { shadow: false, ws: 8, hs: 5 },
        );
  }
  // 拱券石
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      a = Math.PI * (0.08 + 0.84 * t);
    bx(
      "#b9aa8d",
      Math.cos(a) * 2.4,
      3.4 + Math.sin(a) * 1.0,
      -9.28,
      0.54,
      0.42,
      0.19,
      -Math.cos(a) * 0.7,
    );
    bx(
      "#9c8e75",
      Math.cos(a) * 2.45,
      3.42 + Math.sin(a) * 1.03,
      -9.26,
      0.34,
      0.28,
      0.07,
      -Math.cos(a) * 0.7,
    );
  }
  for (const sx of [-1, 1]) {
    bx("#aa9a80", sx * 2.55, 1.8, -9.3, 0.55, 3.55, 0.25);
    bx(P.gold, sx * 2.55, 3.5, -9.15, 0.62, 0.08, 0.4);
  }
  // 城楼二层：朱柱、门窗、栏杆
  const gy = 4.42;
  bx("#8b3d2d", 0, gy + 0.65, -10.3, 6.25, 1.3, 2.15);
  for (const sx of [-3.05, -1.05, 1.05, 3.05]) {
    column(ctx, sx, -9.27, gy, 1.52, 0.16, P.red, { base: P.marbleShade });
    column(ctx, sx, -11.3, gy, 1.52, 0.16, P.red, { base: P.marbleShade });
  }
  for (const sx of [-2.05, 0, 2.05])
    latticeWindow(ctx, sx, gy + 0.77, -9.2, 1.35, 0.72, { cols: 4, rows: 2 });
  bx(P.woodDark, 0, gy + 1.46, -9.25, 6.6, 0.25, 0.26);
  bx(P.goldDark, 0, gy + 1.63, -9.24, 6.8, 0.08, 0.34);
  mroof(0, -10.3, gy + 1.63, 8.35, 4.65, 1.08, ROOF_GOLD);
  bx(P.redDark, 0, gy + 2.78, -10.4, 4.5, 0.35, 2.0);
  mroof(0, -10.4, gy + 2.95, 5.7, 3.5, 0.96, ROOF_GOLD);
  scyl(g, 0, gy + 4.12, -10.4, 0.16, 0.22, 0.26, P.gold, { radial: 8 });
  ssphere(g, 0, gy + 4.33, -10.4, 0.17, 0.2, 0.17, P.gold, { ws: 8, hs: 6 });
  for (const sx of [-4.15, 4.15]) {
    bigLantern(ctx, sx, gy + 1.46, -8.18, 0.22, 0.38);
    bigLantern(ctx, sx, gy + 1.46, -9.4, 0.18, 0.32);
  }
  for (let i = -2; i <= 2; i++)
    if (i !== 0) bigLantern(ctx, i * 1.32, gy + 1.36, -9.08, 0.16, 0.28);
  plaque(ctx, "京城南门", 0, gy + 2.0, -8.91, 2.9, 0.62, { bracket: 0.28 });
  // 城楼下御道上的石灯
  const lampX = [-3.7, 3.7];
  for (const lx of lampX)
    for (const lz of [-7.9, -3.1, 2.8, 8.8]) {
      sbox(g, lx, FY + 0.18, lz, 0.58, 0.3, 0.58, P.stoneDark);
      sbox(g, lx, FY + 1.25, lz, 0.16, 1.9, 0.16, P.stone);
      sbox(g, lx, FY + 2.24, lz, 0.42, 0.08, 0.42, P.goldDark);
      sbox(g, lx, FY + 2.44, lz, 0.3, 0.34, 0.3, "#f6ba65", { shadow: false });
      sbox(g, lx, FY + 2.67, lz, 0.44, 0.1, 0.44, P.woodDark);
      glow(ctx, lx, FY + 2.45, lz, 1.15, 0xffb45a, 0.48);
    }
  // 长街两侧的铺面
  cityRowHouse(ctx, -11.8, -6.5, 6.6, 3.5, 2, {
    wall: "#e2d2b1",
    sign: "长街茶楼",
    signOpts: { bg: "#4b3427" },
    roof: ROOF_GREEN,
  });
  cityRowHouse(ctx, 11.8, -6.5, 6.6, 3.5, 2, {
    wall: "#e5d5b4",
    sign: "南门客馆",
    roof: ROOF_BLUE,
  });
  cityRowHouse(ctx, -12.0, 2.4, 6.5, 3.5, 1, {
    wall: "#dccaaa",
    sign: "药铺",
    roof: ROOF_GREEN,
  });
  cityRowHouse(ctx, 12.0, 2.4, 6.5, 3.5, 2, {
    wall: "#e5d4b3",
    sign: "锦绣坊",
    roof: ROOF_BLUE,
  });
  cityRowHouse(ctx, -11.7, 9.0, 6.2, 3.4, 1, {
    wall: "#dccdaf",
    sign: "米行",
    roof: ROOF_GREEN,
  });
  cityRowHouse(ctx, 11.7, 9.0, 6.2, 3.4, 1, {
    wall: "#e2d1b2",
    sign: "书画斋",
    roof: ROOF_BLUE,
  });
  // 城门前石狮一对
  stoneLion(ctx, -4.9, -8.6, 1, FY + 0.02);
  stoneLion(ctx, 4.9, -8.6, 1, FY + 0.02);
  // 摊棚、货箱与招旗：长街的烟火气
  for (const [tx, tz, c] of [
    [-7.3, 0.5, "#8b5139"],
    [7.2, -1.0, "#486761"],
    [7.5, 5.9, "#9a6d3a"],
  ]) {
    sbox(g, tx, 1.3, tz, 2.0, 0.08, 1.4, P.woodLight);
    for (const dx of [-0.85, 0.85]) {
      sbox(g, tx + dx, 0.66, tz, 0.08, 1.28, 0.08, P.woodDark);
      sbox(g, tx + dx, 0.66, tz, 0.08, 1.28, 0.08, P.woodDark);
    }
    sbox(g, tx, 1.59, tz - 0.2, 2.4, 0.07, 1.7, c, { rx: 0.18 });
    for (let k = 0; k < 4; k++)
      sbox(
        g,
        tx - 0.7 + k * 0.45,
        1.39,
        tz,
        0.3,
        0.17,
        0.3,
        k % 2 ? "#d9c19a" : "#a85f43",
      );
    sbox(g, tx + 1.25, 1.52, tz - 0.2, 0.08, 1.88, 0.08, P.woodDark);
    sbox(g, tx + 1.25, 2.09, tz + 0.05, 0.36, 0.55, 0.025, c);
  }
  for (const [tx, tz] of [
    [-6.5, 6.6],
    [6.1, 11.8],
    [-7.0, 12.3],
  ]) {
    smallCrate(ctx, tx, FY, tz, 0.64, P.woodLight);
    smallCrate(ctx, tx + 0.66, FY, tz + 0.08, 0.5, P.woodPale);
  }
  tree(ctx, -14.5, -0.7, 4.3, { kind: "gold" });
  tree(ctx, 14.4, -1.0, 4.0, { kind: "green" });
  tree(ctx, -14.2, 12.3, 3.4, { kind: "pine" });
  tree(ctx, 14.2, 12.4, 3.6, { kind: "gold" });
  // 远处宫城的金瓦若隐若现
  mroof(-5.4, -14.4, 6.6, 4.3, 3.0, 0.8, ROOF_GOLD);
  mroof(0.2, -14.5, 7.3, 5.2, 3.3, 0.9, ROOF_GOLD);
  mroof(6.0, -14.4, 6.5, 4.0, 2.9, 0.8, ROOF_GOLD);
  mroof(0.2, -15.2, 8.4, 2.9, 2.2, 0.7, ROOF_GOLD);
}

// ── 2. 北河官舫 ──────────────────────────────────────────────────────────────
function smallSkiff(ctx, x, z, s = 1, ry = 0) {
  const g = ctx.stage;
  const c = new T.Group();
  c.position.set(x, FY + 0.02, z);
  c.rotation.y = ry;
  c.scale.setScalar(s);
  g.add(c);
  sbox(c, 0, 0.11, 0, 2.4, 0.24, 0.7, P.woodDark, { ry: 0 });
  sbox(c, 0, 0.26, 0, 2.0, 0.14, 0.56, P.woodLight);
  scyl(c, 0, 0.34, 0, 0.14, 0.18, 0.5, P.woodLight, { radial: 8 });
  sbox(c, 0, 0.56, 0, 1.4, 0.07, 0.52, P.paper, { ry: 0 });
  sbox(c, 0.15, 0.68, 0, 0.04, 1.4, 0.04, P.woodDark);
  sbox(c, 0.15, 1.06, 0.28, 0.78, 0.65, 0.025, P.paperLight, { ry: 0.1 });
  sbox(c, 1.24, 0.35, 0, 0.36, 0.4, 0.045, P.woodDark, { rz: 0.55 });
  glow(ctx, x, FY + 0.75, z, 0.85, 0xffb45a, 0.3);
  return c;
}
function buildDock(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.23, 0, 34, 0.28, 28);
  // 河水与南岸码头
  waterSurface(ctx, 0, -3.5, 33.0, 19.5, 0.02, P.water);
  bx("#bcb096", 0, FY - 0.02, 10.0, 33.0, 0.24, 7.6);
  tileFloor(-16.2, 16.2, 6.3, 13.8, "#c7baa1", "#bdae96", 1.85, 0.01, 0.055);
  for (const sx of [-1, 1]) {
    bx("#a79c86", sx * 16.05, 0.18, 10.1, 0.26, 0.55, 7.5);
    railX(ctx, sx * 16.05 - 0.0, sx * 16.05, 7.5, 0.09, 0.5, P.marbleShade);
  }
  // 岸边石阶下去水面
  for (let i = 0; i < 5; i++)
    bx(
      i % 2 ? "#cfc2a8" : "#bdb096",
      0,
      0.03 - i * 0.005 + 0.045 * (4 - i),
      5.75 + i * 0.3,
      5.2,
      0.09 * (5 - i),
      0.32,
    );
  railX(ctx, -14.5, -3.4, 6.32, 0.09, 0.46, P.marbleShade);
  railX(ctx, 3.4, 14.5, 6.32, 0.09, 0.46, P.marbleShade);
  // 码头石灯与旗
  for (const lx of [-11.4, -5.8, 5.8, 11.4]) {
    sbox(g, lx, 0.35, 12.7, 0.62, 0.36, 0.62, P.stoneDark);
    sbox(g, lx, 1.45, 12.7, 0.16, 2.1, 0.16, P.stone);
    sbox(g, lx, 2.54, 12.7, 0.42, 0.08, 0.42, P.goldDark);
    sbox(g, lx, 2.78, 12.7, 0.32, 0.36, 0.32, "#f6ba65", { shadow: false });
    sbox(g, lx, 3.01, 12.7, 0.46, 0.09, 0.46, P.woodDark);
    glow(ctx, lx, 2.79, 12.7, 1.25, 0xffb45a, 0.5);
  }
  for (const [fx, fz, c] of [
    [-8.0, 8.1, P.red],
    [8.2, 8.1, P.redBright],
    [-13.4, 9.0, P.gold],
  ]) {
    sbox(g, fx, 1.72, fz, 0.09, 3.3, 0.09, P.woodDark);
    const flag = sbox(g, fx + 0.28, 3.05, fz, 0.58, 0.85, 0.035, c, {
      shadow: false,
    });
    ctx.flags.push({ mesh: flag, base: 0, phase: fx, amp: 0.12 });
  }
  // 石灯牌坊式的渡口牌
  sbox(g, 0.3, 1.5, 12.2, 0.16, 2.9, 0.16, P.woodDark);
  sbox(g, 3.45, 1.5, 12.2, 0.16, 2.9, 0.16, P.woodDark);
  sbox(g, 1.88, 2.95, 12.2, 3.6, 0.19, 0.22, P.woodDark);
  plaque(ctx, "北河官舫", 1.88, 2.61, 12.07, 2.2, 0.55, { bracket: 0.27 });

  // ── 官舫：朱栏、金脊、两层楼船 ──
  const CX = -0.2,
    CZ = -0.8;
  bx("#6d3928", CX, 0.26, CZ, 13.6, 0.64, 3.85);
  bx("#5a2d20", CX, 0.14, CZ, 14.8, 0.21, 3.25);
  for (const sx of [-1, 1]) {
    bx(P.redDark, CX + sx * 7.05, 0.52, CZ, 0.52, 0.62, 2.6);
    bx(P.red, CX + sx * 7.14, 0.71, CZ, 0.38, 0.38, 2.05);
    bx(P.gold, CX + sx * 7.36, 0.75, CZ, 0.16, 0.48, 0.38);
    // 船舷朱栏
    for (const sz of [-1, 1]) {
      bx(P.redDark, CX + sx * 5.9, 0.83, CZ + sz * 1.73, 1.45, 0.48, 0.16);
      for (let i = -5; i <= 5; i++)
        bx(
          P.redBright,
          CX + i * 1.14,
          0.95,
          CZ + sz * 1.72,
          0.085,
          0.72,
          0.085,
        );
      bx(P.gold, CX, 1.32, CZ + sz * 1.72, 11.9, 0.075, 0.1);
      bx(P.woodLight, CX, 1.02, CZ + sz * 1.72, 11.8, 0.055, 0.075);
    }
  }
  bx(P.woodPale, CX, 0.58, CZ, 13.2, 0.085, 3.5);
  for (let i = 0; i < 12; i++)
    bx(
      i % 2 ? "#b68d61" : "#a17b52",
      CX - 6.0 + i * 1.09,
      0.629,
      CZ,
      1.04,
      0.03,
      3.45,
    );
  // 主舱两层
  bx("#e4d2ac", CX, 1.48, CZ, 6.9, 1.72, 2.7);
  bx(P.woodDark, CX, 0.72, CZ, 7.1, 0.15, 2.9);
  bx(P.redDark, CX, 2.27, CZ, 7.05, 0.15, 2.86);
  for (const sx of [-3.4, -1.25, 1.25, 3.4]) {
    column(ctx, CX + sx, CZ + 1.32, 0.68, 1.66, 0.115, P.red, {
      base: P.goldDark,
    });
    latticeWindow(ctx, CX + sx * 0.69, 1.55, CZ + 1.38, 0.95, 0.8, {
      cols: 3,
      rows: 2,
    });
  }
  // 舱门与匾
  bx(P.woodDark, CX + 0.3, 1.37, CZ + 1.37, 1.18, 1.62, 0.08);
  bx(P.paper, CX + 0.3, 1.38, CZ + 1.42, 0.93, 1.42, 0.035);
  bx(P.woodDark, CX + 0.3, 1.38, CZ + 1.45, 0.035, 1.4, 0.025);
  plaque(ctx, "北河官舫", CX + 0.2, 2.54, CZ + 1.47, 2.35, 0.5, {
    bracket: 0.48,
  });
  for (const sx of [-3.15, 3.15])
    bigLantern(ctx, CX + sx, 1.95, CZ + 1.65, 0.17, 0.3);
  // 下层屋顶
  mroof(CX, CZ, 2.33, 8.35, 3.75, 0.82, ROOF_GOLD);
  // 上层
  bx("#e5d4ae", CX, 3.47, CZ, 4.45, 1.0, 1.95);
  bx(P.redDark, CX, 3.0, CZ, 4.6, 0.15, 2.07);
  for (const sx of [-2.2, -0.75, 0.75, 2.2])
    column(ctx, CX + sx, CZ + 0.94, 3.06, 1.08, 0.09, P.red, {
      base: P.goldDark,
    });
  for (const sx of [-1.25, 0, 1.25])
    latticeWindow(ctx, CX + sx, 3.53, CZ + 1.0, 0.93, 0.6, {
      cols: 3,
      rows: 2,
    });
  bigLantern(ctx, CX - 2.25, 3.62, CZ + 1.23, 0.15, 0.26);
  bigLantern(ctx, CX + 2.25, 3.62, CZ + 1.23, 0.15, 0.26);
  mroof(CX, CZ, 4.02, 5.65, 2.85, 0.86, ROOF_GOLD);
  scyl(g, CX, 5.06, CZ, 0.15, 0.2, 0.3, P.gold, { radial: 8 });
  ssphere(g, CX, 5.28, CZ, 0.16, 0.19, 0.16, P.gold, { ws: 8, hs: 6 });
  // 桅杆与官帆（三角帆，金边红印）
  for (const [mx, mh] of [
    [CX - 4.95, 7.35],
    [CX + 4.95, 6.3],
  ]) {
    scyl(g, mx, 0.4 + mh / 2, CZ - 0.15, 0.05, 0.085, mh, P.woodDark, {
      radial: 8,
    });
    sbox(g, mx, 0.77, CZ - 0.15, 0.55, 0.11, 0.11, P.goldDark);
    const sail = new T.Mesh(
      new T.PlaneGeometry(2.1, mh * 0.62),
      new T.MeshStandardMaterial({
        color: "#eadab7",
        roughness: 0.97,
        side: T.DoubleSide,
      }),
    );
    sail.position.set(mx + 1.06, 0.6 + mh * 0.69, CZ - 0.15);
    sail.castShadow = true;
    g.add(sail);
    sbox(
      g,
      mx + 1.06,
      0.6 + mh * 0.69,
      CZ - 0.135,
      0.085,
      mh * 0.62,
      0.025,
      P.goldDark,
    );
    sbox(
      g,
      mx + 1.06,
      0.6 + mh * 0.69 + mh * 0.29,
      CZ - 0.135,
      2.12,
      0.065,
      0.03,
      P.goldDark,
    );
    sbox(
      g,
      mx + 1.06,
      0.6 + mh * 0.69 - mh * 0.29,
      CZ - 0.135,
      2.12,
      0.065,
      0.03,
      P.goldDark,
    );
    sbox(
      g,
      mx + 1.06,
      0.6 + mh * 0.69 + mh * 0.08,
      CZ - 0.13,
      0.38,
      0.38,
      0.025,
      P.red,
      { shadow: false },
    );
    sbox(g, mx, mh + 0.47, CZ - 0.15, 0.09, 0.5, 0.09, P.woodDark);
    const pen = sbox(
      g,
      mx + 0.2,
      mh + 0.54,
      CZ - 0.15,
      0.42,
      0.34,
      0.03,
      P.redBright,
      { shadow: false },
    );
    ctx.flags.push({ mesh: pen, base: 0, phase: mx, amp: 0.18 });
  }
  // 甲板上的官箱与文卷箱
  for (const [cx, cz, c] of [
    [CX - 3.0, CZ + 0.7, "#8a4c30"],
    [CX - 2.15, CZ + 0.85, "#6e4a36"],
    [CX + 3.15, CZ + 0.76, "#7e4b2e"],
    [CX + 4.0, CZ + 0.68, "#8a4c30"],
  ]) {
    sbox(g, cx, 0.86, cz, 0.68, 0.48, 0.54, c);
    sbox(g, cx, 1.11, cz, 0.72, 0.075, 0.58, P.goldDark);
    sbox(g, cx, 0.88, cz + 0.28, 0.1, 0.14, 0.035, P.gold);
    sbox(g, cx, 0.89, cz + 0.295, 0.2, 0.18, 0.025, P.paperLight, {
      shadow: false,
    });
  }
  // 船边两叶小舟
  smallSkiff(ctx, -8.9, 1.2, 0.72, 0.08);
  smallSkiff(ctx, 8.3, 0.55, 0.62, -0.25);
  // 岸上：垂柳、堆箱、酒坛
  tree(ctx, -12.5, 8.6, 4.6, { kind: "willow" });
  tree(ctx, 12.8, 8.2, 4.2, { kind: "willow" });
  tree(ctx, -14.7, 11.3, 3.7, { kind: "green" });
  for (const [tx, tz, s] of [
    [-7.3, 10.2, 0.7],
    [-6.6, 10.45, 0.52],
    [-8.0, 10.35, 0.56],
    [6.8, 10.5, 0.64],
    [7.45, 10.25, 0.55],
  ])
    smallCrate(ctx, tx, FY, tz, s, P.woodLight);
  for (const [jx, jz] of [
    [9.5, 11.3],
    [10.05, 11.42],
    [-4.2, 11.2],
  ]) {
    scyl(g, jx, FY + 0.34, jz, 0.24, 0.3, 0.64, P.woodLight, { radial: 10 });
    scyl(g, jx, FY + 0.68, jz, 0.16, 0.22, 0.08, P.paper, { radial: 10 });
  }
  // 远处芦苇
  for (let i = 0; i < 18; i++) {
    const rx = -16 + i * 1.85,
      rz = 3.2 + (i % 3) * 0.45;
    scyl(
      g,
      rx,
      FY + 0.52,
      rz,
      0.018,
      0.03,
      0.95 + (i % 4) * 0.18,
      i % 2 ? "#96824f" : "#b19b60",
      { radial: 5 },
    );
  }
}

// ── 3. 南门客馆 ──────────────────────────────────────────────────────────────
function innBed(ctx, x, z, o = {}) {
  const g = ctx.stage;
  const w = o.w || 2.5,
    d = o.d || 1.45;
  sbox(g, x, FY + 0.16, z, w, 0.26, d, P.woodDark);
  sbox(g, x, FY + 0.36, z, w - 0.14, 0.2, d - 0.12, P.paperLight);
  sbox(g, x, FY + 0.47, z + 0.1, w - 0.2, 0.1, d * 0.58, o.cover || "#5f7e82");
  sbox(g, x, FY + 0.47, z + 0.1 + d * 0.29, w - 0.18, 0.11, 0.12, P.goldDark);
  for (const sx of [-0.62, 0.62]) {
    sbox(g, x + sx, FY + 0.55, z - 0.37, 0.58, 0.14, 0.32, P.paper);
    sbox(g, x + sx, FY + 0.62, z - 0.37, 0.6, 0.025, 0.34, "#9c5c46");
  }
  sbox(g, x, FY + 0.61, z - d / 2 + 0.04, w + 0.07, 1.05, 0.09, P.woodDark);
  for (const sx of [-w / 2, w / 2]) {
    sbox(g, x + sx, FY + 1.06, z - d / 2, 0.1, 2.05, 0.1, P.wood);
    sbox(g, x + sx, FY + 1.06, z + d / 2 - 0.05, 0.1, 2.05, 0.1, P.wood);
    sbox(g, x + sx, FY + 2.08, z, 0.1, 0.1, d, P.woodDark);
  }
  sbox(g, x, FY + 2.15, z - d / 2, w + 0.12, 0.11, 0.13, P.woodDark);
  sbox(g, x, FY + 2.15, z + d / 2 - 0.05, w + 0.12, 0.11, 0.13, P.woodDark);
  // 垂下的青布帐
  for (const sx of [-w / 2 + 0.16, w / 2 - 0.16])
    sbox(
      g,
      x + sx,
      FY + 1.45,
      z + d / 2 + 0.02,
      0.29,
      1.45,
      0.045,
      o.curtain || "#63837e",
      { shadow: false },
    );
  sbox(g, x, FY + 2.17, z + d / 2, w * 0.72, 0.12, 0.05, P.gold);
}
function buildInn(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.15, 0, 20.2, 0.3, 14);
  interiorWall(ctx, -9.2, 9.2, -6.25, 4.75, {
    wall: "#e1cba1",
    skirt: P.woodDark,
    wood: P.wood,
    bays: 6,
  });
  bx("#d8c29a", -9.22, 2.38, 0.0, 0.24, 4.68, 12.5);
  bx(P.woodDark, -9.05, FY + 0.38, 0, 0.1, 0.72, 12.4);
  bx(P.woodDark, -9.03, 4.5, 0, 0.14, 0.25, 12.5);
  tileFloor(-9.0, 9.0, -6.1, 6.3, "#8e7c61", "#827158", 1.8, 0.004, 0.045);
  // 门前暖光的格窗
  for (const wx of [-6.1, 6.1]) {
    latticeWindow(ctx, wx, 2.74, -6.08, 1.75, 1.16, {
      cols: 4,
      rows: 3,
      glow: "#f4bc6e",
    });
    bx(P.woodDark, wx, 2.0, -6.01, 2.2, 0.11, 0.17);
  }
  plaque(ctx, "南门客馆", 0, 3.82, -6.02, 3.2, 0.78);
  // 后墙挂的山水中堂与对联
  bx("#ead9b2", 0, 2.1, -6.02, 2.2, 1.35, 0.05);
  for (let i = 0; i < 4; i++)
    sbox(
      g,
      -0.6 + i * 0.38,
      1.92 + (i % 2) * 0.25,
      -5.985,
      0.23,
      0.45 + (i % 2) * 0.22,
      0.02,
      i % 2 ? "#7c8a7d" : "#9ba795",
      { shadow: false, rz: i % 2 ? 0.22 : -0.1 },
    );
  for (const sx of [-1.7, 1.7]) {
    bx(P.paper, sx, 2.2, -6.02, 0.34, 1.45, 0.03);
    for (let i = 0; i < 6; i++)
      bx("#4d3a2e", sx, 2.74 - i * 0.21, -5.985, 0.14, 0.09, 0.02);
  }
  // 迎门的大红毯与暖灯
  bx("#7a3e30", 0, FY + 0.03, 1.1, 3.1, 0.035, 7.4);
  bx(P.goldDark, 0, FY + 0.035, 1.1, 1.38, 0.03, 7.15, 0);
  bx("#8f4937", 0, FY + 0.04, 1.1, 1.22, 0.03, 7.0);
  for (const sx of [-1.43, 1.43])
    bx(P.gold, sx, FY + 0.055, 1.1, 0.055, 0.035, 7.1);
  bigLantern(ctx, -4.7, 3.45, -1.0, 0.29, 0.47);
  bigLantern(ctx, 4.75, 3.45, -1.0, 0.29, 0.47);
  bigLantern(ctx, 0.5, 3.35, 3.95, 0.23, 0.4);
  // 右侧账台
  sbox(g, 4.75, FY + 0.49, -2.6, 4.45, 0.98, 1.25, P.wood);
  sbox(g, 4.75, FY + 1.0, -2.6, 4.62, 0.07, 1.4, P.woodLight);
  sbox(g, 4.75, FY + 0.92, -1.94, 4.32, 0.13, 0.075, P.goldDark);
  for (const sx of [-2.12, 2.12])
    for (const sz of [-0.53, 0.53])
      sbox(g, 4.75 + sx, FY + 0.3, -2.6 + sz, 0.12, 0.6, 0.12, P.woodDark);
  for (const [lx, lc] of [
    [3.0, "#ddc7a3"],
    [4.18, "#c5b08c"],
    [5.45, "#d6c098"],
  ])
    sbox(g, lx, FY + 1.055, -2.62, 0.92, 0.035, 0.62, lc);
  sbox(g, 5.2, FY + 1.08, -2.7, 1.15, 0.045, 0.58, P.woodDark);
  scyl(g, 6.25, FY + 1.08, -2.48, 0.13, 0.17, 0.16, P.goldDark, { radial: 10 });
  glow(ctx, 6.25, FY + 1.16, -2.48, 1.05, 0xffb45a, 0.45);
  plaque(ctx, "客馆账台", 4.75, FY + 0.64, -1.95, 1.6, 0.44);
  // 墙上钥匙与客牌
  bx(P.woodDark, 4.75, 2.35, -6.05, 3.1, 1.55, 0.11);
  bx(P.woodLight, 4.75, 2.35, -5.985, 2.86, 1.34, 0.035);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      sbox(
        g,
        3.49 + c * 0.5,
        2.81 - r * 0.29,
        -5.96,
        0.21,
        0.16,
        0.03,
        (r + c) % 3 === 0 ? "#d6b16b" : P.paper,
        { shadow: false },
      );
      sbox(
        g,
        3.49 + c * 0.5,
        2.81 - r * 0.29,
        -5.94,
        0.055,
        0.09,
        0.025,
        P.gold,
        { shadow: false },
      );
    }
  // 两张客床
  innBed(ctx, -5.95, 2.15, { curtain: "#5f8280", cover: "#5d7b80" });
  innBed(ctx, -2.7, 3.35, {
    curtain: "#7d6a55",
    cover: "#8c775d",
    w: 2.25,
    d: 1.38,
  });
  // 中央长案：两卷摊开的文书
  sbox(g, 0.2, FY + 0.41, 0.55, 3.05, 0.76, 1.25, P.wood);
  sbox(g, 0.2, FY + 0.82, 0.55, 3.25, 0.085, 1.45, P.woodLight);
  sbox(g, 0.2, FY + 0.61, 1.19, 2.75, 0.11, 0.065, P.woodDark);
  for (const sx of [-1.25, 1.25])
    for (const sz of [-0.45, 0.45])
      sbox(g, 0.2 + sx, FY + 0.19, 0.55 + sz, 0.12, 0.38, 0.12, P.woodDark);
  bx(P.paperLight, -0.53, FY + 0.876, 0.5, 1.12, 0.035, 0.76, 0.05);
  bx(P.paper, 0.64, FY + 0.88, 0.52, 1.02, 0.037, 0.78, -0.03);
  for (const [px, pz, pw, ry] of [
    [-0.6, 0.45, 0.84, 0.04],
    [0.63, 0.52, 0.7, -0.12],
  ]) {
    for (let i = 0; i < 4; i++)
      bx(
        "#544235",
        px,
        FY + 0.9,
        pz - 0.25 + i * 0.15,
        pw - i * 0.08,
        0.013,
        0.022,
        ry,
      );
  }
  sbox(g, 1.25, FY + 0.9, 0.23, 0.34, 0.09, 0.26, P.ink);
  sbox(g, 1.2, FY + 0.97, 0.13, 0.05, 0.36, 0.05, P.woodDark, { rz: 0.22 });
  scyl(g, 1.42, FY + 0.92, 0.09, 0.085, 0.11, 0.1, P.woodDark, { radial: 10 });
  for (const [sx, sz] of [
    [-0.75, 1.42],
    [0.85, 1.46],
    [1.45, 1.05],
  ])
    stool(ctx, sx, sz, 0.28);
  // 门边的行囊、伞桶与座屏
  sbox(g, 7.4, FY + 0.3, 3.8, 1.0, 0.56, 0.7, P.woodDark);
  sbox(g, 7.4, FY + 0.62, 3.8, 0.94, 0.15, 0.64, P.woodLight);
  sbox(g, 7.4, FY + 0.74, 3.8, 0.42, 0.065, 0.07, P.gold);
  for (const [px, pz] of [
    [8.35, 2.0],
    [-8.3, 5.0],
  ]) {
    scyl(g, px, FY + 0.27, pz, 0.25, 0.31, 0.55, "#8a6a4b", { radial: 10 });
    for (let k = 0; k < 3; k++)
      scyl(
        g,
        px + (k - 1) * 0.13,
        FY + 0.81,
        pz + (k % 2) * 0.1,
        0.028,
        0.035,
        0.88,
        P.woodLight,
        { radial: 6 },
      );
  }
  for (const [sx, sz] of [[-7.9, -3.7]]) {
    sbox(g, sx, FY + 1.0, sz, 1.25, 2.05, 0.1, P.woodDark);
    for (let i = 0; i < 3; i++) {
      sbox(
        g,
        sx,
        FY + 0.45 + i * 0.56,
        sz + 0.06,
        1.1,
        0.46,
        0.03,
        i % 2 ? "#c9b28c" : "#7f927f",
      );
      sbox(g, sx, FY + 0.45 + i * 0.56, sz + 0.08, 0.66, 0.24, 0.02, P.paper, {
        shadow: false,
      });
    }
  }
  tree(ctx, -8.3, 4.8, 2.6, { kind: "gold" });
}

// 画布山水：挂在茶楼 / 听雁堂
function landscapeTexture() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 300;
  const x = c.getContext("2d");
  const bg = x.createLinearGradient(0, 0, 0, 300);
  bg.addColorStop(0, "#e8d7b3");
  bg.addColorStop(1, "#d1bb92");
  x.fillStyle = bg;
  x.fillRect(0, 0, 640, 300);
  x.fillStyle = "#667b73";
  for (let i = 0; i < 7; i++) {
    const px = 30 + i * 95,
      h = 70 + ((i * 31) % 80);
    x.beginPath();
    x.moveTo(px - 80, 260);
    x.quadraticCurveTo(px - 25, 250 - h * 0.6, px, 245 - h);
    x.quadraticCurveTo(px + 30, 230 - h * 0.45, px + 90, 260);
    x.closePath();
    x.globalAlpha = 0.28 + (i % 3) * 0.13;
    x.fill();
  }
  x.globalAlpha = 1;
  x.fillStyle = "#f3dfb5";
  x.beginPath();
  x.arc(490, 76, 25, 0, 7);
  x.fill();
  x.strokeStyle = "#4d5f5c";
  x.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    x.beginPath();
    x.moveTo(60 + i * 45, 210 + i * 4);
    x.bezierCurveTo(
      140 + i * 46,
      190 + i * 6,
      170 + i * 43,
      230 - i * 2,
      250 + i * 46,
      220,
    );
    x.stroke();
  }
  x.fillStyle = "#3a342c";
  x.font = "20px KaiTi, serif";
  x.fillText("山 水 清 音", 42, 42);
  x.fillStyle = "#a74532";
  x.fillRect(564, 230, 36, 36);
  x.fillStyle = "#f4d798";
  x.font = "20px KaiTi, serif";
  x.fillText("京", 572, 256);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// ── 4. 长街茶楼 ──────────────────────────────────────────────────────────────
function teaTable(ctx, x, z, s = 0.7) {
  roundTable(ctx, x, z, s);
  const y = FY + s * 1.03;
  teaSet(ctx, x - 0.16 * s, y, z + 0.05, 0.9);
  for (const [dx, dz] of [
    [0.2, 0.1],
    [0.02, -0.22],
  ]) {
    scyl(
      ctx.stage,
      x + dx * s,
      y + 0.045,
      z + dz * s,
      0.085 * s,
      0.055 * s,
      0.09 * s,
      "#e8d9bb",
      { radial: 10 },
    );
  }
  const seats = [
    [-0.33, 0.82],
    [0.9, 0.1],
    [0.12, 0.54],
    [-0.65, -0.32],
    [0.36, -0.76],
    [-0.86, 0.22],
  ];
  for (let i = 0; i < 4; i++)
    stool(ctx, x + seats[i][0] * s, z + seats[i][1] * s, 0.28 * s);
  return y;
}
function buildTea(ctx) {
  const g = ctx.stage;
  bx(P.woodDark, 0, -0.19, 0, 20.4, 0.32, 14.7);
  interiorWall(ctx, -9.3, 9.3, -6.55, 5.0, {
    wall: "#d8bd94",
    skirt: P.woodDark,
    wood: P.woodDark,
    bays: 7,
    beam: P.woodDark,
  });
  bx("#cdb28c", -9.26, 2.5, 0, 0.25, 4.85, 13.0);
  bx(P.woodDark, -9.04, FY + 0.42, 0, 0.1, 0.82, 12.9);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 7; j++)
      bx(
        (i + j) % 2 ? "#806747" : "#8c7250",
        -8.85 + i * 1.15,
        0.002,
        -6.2 + j * 1.78,
        1.09,
        0.04,
        1.71,
      );
  // 顶部匾额与梁枋彩画
  plaque(ctx, "长街茶楼", 0, 4.48, -6.35, 3.35, 0.82);
  for (const sx of [-7.0, 7.0])
    bx(P.greenDark, sx, 4.42, -6.38, 1.45, 0.42, 0.1);
  bx(P.green, 0, 4.02, -6.39, 15.0, 0.085, 0.07);
  bx(P.goldDark, 0, 3.96, -6.385, 15.0, 0.035, 0.07);
  // 说书台
  bx("#8d3c2d", -3.4, FY + 0.21, -4.55, 5.5, 0.42, 2.55);
  bx(P.woodDark, -3.4, FY + 0.44, -4.55, 5.65, 0.07, 2.7);
  bx("#9d4a35", -3.4, FY + 0.48, -4.55, 5.2, 0.035, 2.3);
  bx(P.gold, -3.4, FY + 0.5, -3.29, 5.1, 0.045, 0.055);
  stairs(ctx, -3.4, -3.05, 1.55, 3, 0.135, 0.3, P.woodLight, P.woodPale);
  // 说书桌与折屏
  sbox(g, -3.4, FY + 1.04, -4.55, 1.65, 0.1, 0.78, P.wood);
  sbox(g, -3.4, FY + 0.67, -4.55, 1.45, 0.65, 0.58, P.woodDark);
  sbox(g, -3.4, FY + 1.115, -4.5, 0.22, 0.09, 0.16, P.woodDark);
  sbox(g, -3.0, FY + 1.12, -4.42, 0.42, 0.035, 0.29, P.paperLight);
  for (let i = 0; i < 5; i++) {
    const px = -5.6 + i * 1.08;
    sbox(
      g,
      px,
      FY + 1.97,
      -5.98,
      0.98,
      2.42,
      0.085,
      i % 2 ? P.woodDark : "#5d3f2e",
    );
    sbox(
      g,
      px,
      FY + 2.1,
      -5.92,
      0.72,
      1.75,
      0.035,
      i % 2 ? "#907552" : "#a98b62",
    );
    sbox(g, px, FY + 2.35, -5.9, 0.42, 0.62, 0.025, P.goldDark, {
      shadow: false,
    });
    sbox(g, px, FY + 2.35, -5.88, 0.19, 0.29, 0.025, P.gold, { shadow: false });
  }
  // 红色幕布
  for (const sx of [-6.3, -0.5]) {
    sbox(g, sx, FY + 2.0, -5.9, 0.55, 2.7, 0.075, P.redDark, { shadow: false });
    sbox(g, sx, FY + 2.0, -5.85, 0.3, 2.72, 0.05, P.redBright, {
      shadow: false,
    });
    sbox(g, sx, FY + 0.7, -5.82, 0.65, 0.22, 0.08, P.goldDark);
  }
  bigLantern(ctx, -6.15, FY + 2.55, -5.4, 0.21, 0.35);
  bigLantern(ctx, -0.62, FY + 2.55, -5.4, 0.21, 0.35);
  // 二层回廊
  bx(P.woodDark, 5.38, FY + 2.62, -4.6, 8.0, 0.16, 3.2);
  bx(P.woodLight, 5.38, FY + 2.71, -4.6, 7.8, 0.055, 3.05);
  for (let i = 0; i <= 14; i++)
    bx(P.woodDark, 1.38 + i * 0.57, FY + 3.04, -3.05, 0.075, 0.6, 0.075);
  bx(P.woodDark, 5.38, FY + 3.35, -3.05, 8.0, 0.1, 0.13);
  for (let i = 0; i < 12; i++)
    bx(P.woodDark, 1.37 + i * 0.68, FY + 3.02, -3.07, 0.06, 0.52, 0.035);
  for (const sx of [1.3, 5.37, 9.37]) {
    column(ctx, sx, -3.08, FY, 2.64, 0.14, P.redDark, { base: P.woodDark });
    column(ctx, sx, -6.14, FY, 2.64, 0.14, P.redDark, { base: P.woodDark });
  }
  for (const [tx, tz] of [
    [3.4, -4.5],
    [6.8, -4.6],
  ]) {
    roundTable(ctx, tx, tz, 0.55, FY + 2.74);
    teaSet(ctx, tx - 0.12, FY + 3.3, tz, 0.8);
    stool(ctx, tx - 0.75, tz, 0.23, FY + 2.74);
    stool(ctx, tx + 0.7, tz + 0.15, 0.23, FY + 2.74);
  }
  // 楼梯（右下角，斜上二层）
  for (let i = 0; i < 12; i++) {
    sbox(
      g,
      8.55,
      FY + 0.1 + i * 0.217,
      3.5 - i * 0.33,
      1.4,
      0.18,
      0.34,
      i % 2 ? P.woodLight : P.wood,
    );
  }
  sbox(g, 7.98, FY + 1.7, 1.7, 0.1, 1, 3.6, P.woodDark, { rx: 0.55 });
  for (let i = 0; i < 7; i++)
    sbox(
      g,
      7.98,
      FY + 0.5 + i * 0.31,
      3.25 - i * 0.29,
      0.08,
      0.45,
      0.08,
      P.woodDark,
    );
  // 柜台（右前）：茶罐、铜壶、茶碗
  sbox(g, 6.5, FY + 0.48, 5.05, 4.2, 0.96, 1.18, P.wood);
  sbox(g, 6.5, FY + 0.97, 5.05, 4.38, 0.075, 1.32, P.woodLight);
  sbox(g, 6.5, FY + 0.87, 5.7, 4.1, 0.125, 0.075, P.goldDark);
  for (const sx of [-2.05, 2.05])
    sbox(g, 6.5 + sx, FY + 0.28, 5.05, 0.12, 0.58, 1.1, P.woodDark);
  plaque(ctx, "茶", 6.5, FY + 0.49, 5.665, 0.58, 0.55, {
    bg: "#532e20",
    w: 224,
    h: 224,
  });
  for (let i = 0; i < 5; i++) {
    scyl(
      g,
      5.2 + i * 0.55,
      FY + 1.075,
      4.97,
      0.115,
      0.14,
      0.22,
      i % 2 ? P.blue : P.ceramic,
      { radial: 10 },
    );
    scyl(
      g,
      5.2 + i * 0.55,
      FY + 1.19,
      4.97,
      0.085,
      0.11,
      0.045,
      i % 2 ? P.goldDark : P.woodDark,
      { radial: 10 },
    );
  }
  scyl(g, 6.7, FY + 1.1, 4.92, 0.17, 0.23, 0.22, P.goldDark, { radial: 14 });
  scyl(g, 6.7, FY + 1.25, 4.92, 0.085, 0.14, 0.09, P.gold, { radial: 12 });
  sbox(g, 6.86, FY + 1.15, 4.97, 0.36, 0.05, 0.07, P.woodDark, { rz: 0.28 });
  for (let i = 0; i < 3; i++)
    scyl(g, 7.75 + i * 0.21, FY + 1.045, 5.0, 0.07, 0.05, 0.055, P.paperLight, {
      radial: 8,
    });
  glow(ctx, 6.7, FY + 1.3, 4.9, 0.75, 0xffb45a, 0.3);
  // 散座
  for (const [tx, tz, ts] of [
    [-5.7, -0.65, 0.72],
    [-1.2, 0.25, 0.72],
    [2.9, -1.15, 0.65],
    [1.5, 2.9, 0.78],
    [-3.9, 3.6, 0.7],
    [4.9, 2.0, 0.68],
    [-6.4, 4.3, 0.68],
  ])
    teaTable(ctx, tx, tz, ts);
  // 墙上的山水画与楹联
  if (typeof document !== "undefined") {
    const lp = new T.Mesh(
      new T.PlaneGeometry(3.1, 1.45),
      new T.MeshBasicMaterial({ map: landscapeTexture() }),
    );
    lp.position.set(4.35, 3.25, -6.25);
    g.add(lp);
  } else bx("#c9b58e", 4.35, 3.25, -6.25, 3.1, 1.45, 0.04);
  bx(P.woodDark, 4.35, 3.25, -6.29, 3.24, 1.6, 0.055);
  for (const [sx, txt] of [
    [-8.4, 0],
    [8.4, 0],
  ]) {
    bx(P.paper, sx, 2.3, -6.33, 0.4, 2.2, 0.035);
    for (let i = 0; i < 8; i++)
      bx("#5b4030", sx, 3.14 - i * 0.23, -6.3, 0.17, 0.09, 0.015);
  }
  // 吊灯与桌边的小题
  for (const lx of [-4.6, -0.8, 3.0, 6.0])
    bigLantern(ctx, lx, 3.78, -1.8 + (lx > 2 ? -0.4 : 0.3), 0.19, 0.34);
}

// 听雁堂的旧河图：墨线河湾、朱砂三线、七处闸与一方红印。
function riverMapTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d");
  const bg = x.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, "#e8d4a6");
  bg.addColorStop(1, "#d3b98a");
  x.fillStyle = bg;
  x.fillRect(0, 0, 1024, 512);
  x.strokeStyle = "#6c5138";
  x.lineWidth = 6;
  x.strokeRect(14, 14, 996, 484);
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = "rgba(110,82,52,.16)";
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(40 + i * 24, 30 + (i % 3) * 6);
    x.lineTo(40 + i * 24 + 20, 30 + (i % 3) * 6);
    x.stroke();
  }
  // 主河道
  x.strokeStyle = "#30545b";
  x.lineWidth = 25;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(70, 390);
  x.bezierCurveTo(190, 400, 250, 300, 290, 292);
  x.bezierCurveTo(410, 270, 390, 150, 510, 130);
  x.bezierCurveTo(610, 110, 640, 215, 715, 214);
  x.bezierCurveTo(810, 215, 840, 120, 930, 100);
  x.stroke();
  x.strokeStyle = "#8cb5ad";
  x.lineWidth = 8;
  x.stroke();
  x.strokeStyle = "#e5d1a4";
  x.lineWidth = 2;
  x.stroke();
  // 支流
  for (const pts of [
    [300, 290, 260, 390, 180, 445],
    [520, 135, 470, 80, 380, 80],
    [710, 214, 760, 300, 850, 355],
    [820, 160, 870, 230, 890, 300],
  ]) {
    x.strokeStyle = "#668f88";
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    x.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    x.stroke();
  }
  // 三道水线
  for (let i = 0; i < 3; i++) {
    x.strokeStyle = ["#ba5b41", "#c28d4c", "#957551"][i];
    x.lineWidth = 2.5;
    x.setLineDash([20, 13]);
    x.beginPath();
    x.moveTo(110, 392 - i * 15);
    x.bezierCurveTo(260, 386 - i * 15, 380, 250 - i * 15, 512, 142 - i * 12);
    x.bezierCurveTo(630, 130 - i * 12, 750, 230 - i * 15, 900, 112 - i * 10);
    x.stroke();
  }
  x.setLineDash([]);
  // 七处闸口（朱砂小框）
  const gates = [
    [290, 292],
    [390, 243],
    [510, 130],
    [620, 171],
    [715, 214],
    [795, 175],
    [900, 116],
  ];
  for (let i = 0; i < gates.length; i++) {
    const [gx, gy] = gates[i];
    x.fillStyle = "#a54732";
    x.fillRect(gx - 11, gy - 11, 22, 22);
    x.fillStyle = "#f1d99f";
    x.font = "15px KaiTi, serif";
    x.fillText(String(i + 1), gx - 5, gy + 5);
  }
  // 水纹细笔与地名小样
  x.strokeStyle = "rgba(48,84,91,.5)";
  x.lineWidth = 1.5;
  for (let i = 0; i < 28; i++) {
    const px = 80 + ((i * 137) % 820),
      py = 360 + ((i * 53) % 110);
    x.beginPath();
    x.arc(px, py, 16 + (i % 4) * 3, 0.2, 1.55);
    x.stroke();
  }
  x.fillStyle = "#3e3327";
  x.font = "bold 34px KaiTi, STKaiti, serif";
  x.fillText("北河旧图", 52, 66);
  x.font = "19px KaiTi, serif";
  x.fillText("水过线三寸　先撤七户　再开闸", 54, 468);
  x.fillStyle = "#a33e2e";
  x.fillRect(902, 396, 78, 78);
  x.strokeStyle = "#f1d38a";
  x.lineWidth = 2;
  x.strokeRect(910, 404, 62, 62);
  x.fillStyle = "#f3d28b";
  x.font = "bold 28px KaiTi, serif";
  x.fillText("河", 923, 436);
  x.fillText("印", 922, 462);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ── 5. 靖王府听雁堂 ──────────────────────────────────────────────────────────
function buildMansion(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.16, 0, 21.2, 0.32, 14.6);
  interiorWall(ctx, -10.0, 10.0, -6.7, 5.25, {
    wall: "#d9c29a",
    skirt: P.woodDark,
    wood: P.wood,
    bays: 7,
    beam: P.woodDark,
  });
  bx("#d0b78d", -10.02, 2.6, 0, 0.26, 5.15, 13.2);
  bx(P.woodDark, -9.8, FY + 0.42, 0, 0.11, 0.82, 13.1);
  bx(P.woodDark, -9.8, 4.95, 0, 0.15, 0.28, 13.3);
  tileFloor(-9.75, 9.75, -6.5, 6.6, "#95836b", "#89765d", 1.95, 0.006, 0.05);
  // 红毯与金线
  bx("#7f3a2e", 0, FY + 0.028, 0.55, 3.3, 0.036, 11.3);
  for (const sx of [-1.58, 1.58])
    bx(P.gold, sx, FY + 0.045, 0.55, 0.07, 0.03, 11.0);
  bx("#964734", 0, FY + 0.046, 0.55, 2.95, 0.03, 10.9);
  // 四根朱漆大柱
  for (const [x, z, h] of [
    [-6.7, 0.3, 4.5],
    [6.7, 0.3, 4.5],
    [-4.7, -3.2, 4.5],
    [4.7, -3.2, 4.5],
  ])
    column(ctx, x, z, FY, h, 0.26, P.red, { base: P.marbleShade, bands: true });
  // 旧河图
  if (typeof document !== "undefined") {
    const map = new T.Mesh(
      new T.PlaneGeometry(8.7, 4.05),
      new T.MeshBasicMaterial({ map: riverMapTexture() }),
    );
    map.position.set(0, 2.65, -6.53);
    g.add(map);
  } else bx("#dcc397", 0, 2.65, -6.53, 8.7, 4.05, 0.05);
  bx(P.woodDark, 0, 2.65, -6.58, 9.0, 4.35, 0.08);
  for (const sx of [-4.53, 4.53]) bx(P.gold, sx, 2.65, -6.5, 0.11, 4.35, 0.09);
  for (const sy of [4.86, 0.44]) bx(P.gold, 0, sy, -6.5, 9.0, 0.11, 0.09);
  plaque(ctx, "听雁堂", 0, 4.44, -6.22, 2.9, 0.78);
  // 长案与案上残卷、旧灯
  sbox(g, 0, FY + 0.55, -5.52, 5.4, 0.98, 1.42, P.woodDark);
  sbox(g, 0, FY + 1.07, -5.52, 5.66, 0.085, 1.62, P.wood);
  sbox(g, 0, FY + 0.92, -4.84, 5.24, 0.14, 0.055, P.goldDark);
  for (const sx of [-2.5, 2.5])
    for (const sz of [-0.55, 0.5])
      sbox(g, sx, FY + 0.3, -5.52 + sz, 0.16, 0.6, 0.16, P.woodDark);
  sbox(g, -1.3, FY + 1.125, -5.5, 1.62, 0.035, 0.5, P.paperLight);
  for (let i = 0; i < 3; i++)
    sbox(g, -1.8 + i * 0.47, FY + 1.15, -5.5, 0.077, 0.01, 0.36, P.woodDark, {
      shadow: false,
    });
  scyl(g, 1.05, FY + 1.16, -5.48, 0.25, 0.19, 0.24, "#8d7046", { radial: 12 });
  scyl(g, 1.05, FY + 1.21, -5.48, 0.34, 0.25, 0.08, P.goldDark, { radial: 12 });
  for (let i = 0; i < 3; i++) {
    scyl(g, 0.98 + i * 0.07, FY + 1.48, -5.48, 0.008, 0.008, 0.31, "#775a41", {
      radial: 4,
    });
    glow(ctx, 0.98 + i * 0.07, FY + 1.65, -5.48, 0.42, 0xff8b48, 0.65);
  }
  // 留给后来人的那盏旧灯
  scyl(g, -2.08, FY + 1.22, -5.37, 0.17, 0.22, 0.16, P.woodDark, {
    radial: 10,
  });
  sbox(g, -2.08, FY + 1.43, -5.37, 0.22, 0.3, 0.22, "#f6ba65", {
    shadow: false,
  });
  sbox(g, -2.08, FY + 1.6, -5.37, 0.34, 0.055, 0.34, P.woodDark);
  glow(ctx, -2.08, FY + 1.45, -5.37, 1.6, 0xffb45a, 0.65);
  // 两侧宫灯与铜鹤炉
  for (const sx of [-4.1, 4.1]) {
    scyl(g, sx, FY + 1.25, -4.9, 0.045, 0.045, 2.45, P.goldDark, { radial: 8 });
    scyl(g, sx, FY + 0.08, -4.9, 0.3, 0.36, 0.16, P.stoneDark, { radial: 10 });
    bigLantern(ctx, sx, FY + 2.7, -4.9, 0.26, 0.46);
    scyl(g, sx, FY + 3.2, -4.9, 0.32, 0.45, 0.11, P.woodDark, { radial: 10 });
  }
  for (const sx of [-3.45, 3.45]) {
    scyl(g, sx, FY + 0.22, 0.35, 0.33, 0.4, 0.32, "#7d6a54", { radial: 10 });
    scyl(g, sx, FY + 0.67, 0.35, 0.52, 0.37, 0.57, P.goldDark, { radial: 14 });
    scyl(g, sx, FY + 0.98, 0.35, 0.42, 0.52, 0.1, P.gold, { radial: 14 });
    for (const dx of [-0.34, 0.34])
      scyl(g, sx + dx, FY + 0.03, 0.35, 0.045, 0.035, 0.42, P.goldDark, {
        radial: 6,
      });
    glow(ctx, sx, FY + 1.01, 0.35, 0.7, 0xff983d, 0.35);
  }
  // 听雁的座屏、矮几与蒲团
  for (const sx of [-6.0, 6.0]) {
    sbox(g, sx, FY + 0.08, 3.3, 0.34, 0.07, 0.28, P.gold);
    sbox(g, sx, FY + 0.28, 3.3, 0.78, 0.33, 0.66, "#a85d41", {
      ry: 0.15 * Math.sign(sx),
    });
    sbox(g, sx, FY + 1.0, 3.66, 1.35, 1.7, 0.07, P.woodDark, {
      ry: -0.5 * Math.sign(sx),
    });
    sbox(g, sx, FY + 1.15, 3.62, 1.02, 1.27, 0.035, "#cbb488", {
      ry: -0.5 * Math.sign(sx),
    });
    sbox(g, sx, FY + 1.26, 3.57, 0.58, 0.58, 0.03, P.goldDark, {
      ry: -0.5 * Math.sign(sx),
      shadow: false,
    });
  }
  for (const [px, pz] of [
    [-0.85, 1.1],
    [0.0, 1.25],
    [0.85, 1.1],
  ]) {
    scyl(g, px, FY + 0.09, pz, 0.36, 0.4, 0.14, "#8b4d3e", { radial: 12 });
    scyl(g, px, FY + 0.17, pz, 0.3, 0.3, 0.045, P.goldDark, { radial: 12 });
  }
  sbox(g, 0, FY + 0.32, 1.1, 1.5, 0.06, 0.8, P.woodDark);
  scyl(g, 0.2, FY + 0.45, 1.1, 0.15, 0.2, 0.2, P.goldDark, { radial: 10 });
  // 后墙两侧字画与柜
  for (const sx of [-7.7, 7.7]) {
    sbox(g, sx, 2.8, -6.6, 0.55, 1.65, 0.035, P.paper);
    for (let i = 0; i < 5; i++)
      sbox(g, sx, 3.32 - i * 0.26, -6.57, 0.26, 0.1, 0.02, "#664832", {
        shadow: false,
      });
  }
  tree(ctx, -8.9, 4.7, 2.8, { kind: "pine" });
  tree(ctx, 8.9, 4.6, 2.8, { kind: "pine" });
}

// ── 6. 都水监旧档房 ──────────────────────────────────────────────────────────
function buildArchive(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.16, 0, 20.8, 0.32, 14.6);
  interiorWall(ctx, -9.6, 9.6, -6.6, 5.2, {
    wall: "#c2b89e",
    skirt: P.woodDark,
    wood: P.woodDark,
    bays: 6,
  });
  bx("#b6ad95", -9.63, 2.6, 0, 0.25, 5.1, 13.2);
  bx(P.woodDark, -9.42, FY + 0.4, 0, 0.1, 0.78, 13.1);
  tileFloor(-9.35, 9.35, -6.4, 6.6, "#898778", "#817f70", 1.8, 0.006, 0.05);
  // 五列档架
  const bayW = 2.65,
    shelfY = [1.07, 1.85, 2.63, 3.41, 4.19];
  const paperTones = [
    "#e6d4ad",
    "#d6bf94",
    "#c4aa7c",
    "#9c513b",
    "#486360",
    "#c9b798",
  ];
  bx(P.woodDark, 0, 4.83, -6.05, 17.9, 0.28, 0.62);
  for (let bay = 0; bay < 7; bay++) {
    const bx0 = -9.1 + bay * 2.59 + 1.25;
    bx(P.woodDark, bx0 - 1.25, 2.6, -6.4, 0.16, 4.45, 0.58);
    for (let sh = 0; sh < 5; sh++) {
      const y = shelfY[sh];
      bx(P.woodDark, bx0, y - 0.05, -6.08, 2.5, 0.08, 0.68);
      bx(P.wood, bx0, y - 0.09, -5.765, 2.48, 0.035, 0.035);
      for (let i = 0; i < 6; i++) {
        const c = paperTones[(bay * 3 + sh * 2 + i) % paperTones.length];
        const hh = 0.38 + ((bay + i) % 3) * 0.055;
        if ((bay + sh + i) % 4 === 0) {
          // 横放的卷轴
          scyl(
            g,
            bx0 - 0.98 + i * 0.38,
            y + 0.116,
            -5.77,
            0.09,
            0.09,
            0.52,
            c,
            { rz: Math.PI / 2, radial: 8 },
          );
          scyl(
            g,
            bx0 - 0.98 + i * 0.38 + 0.28,
            y + 0.116,
            -5.77,
            0.04,
            0.04,
            0.045,
            P.goldDark,
            { rz: Math.PI / 2, radial: 6 },
          );
        } else {
          bx(c, bx0 - 0.9 + i * 0.36, y + hh / 2, -5.82, 0.29, hh, 0.37);
          bx(
            P.paperLight,
            bx0 - 0.9 + i * 0.36,
            y + hh - 0.07,
            -5.625,
            0.17,
            0.085,
            0.02,
          );
          if ((i + bay) % 2 === 0)
            bx(
              P.goldDark,
              bx0 - 0.9 + i * 0.36,
              y + hh / 2,
              -5.625,
              0.035,
              hh * 0.66,
              0.015,
            );
        }
      }
    }
  }
  for (let i = 0; i < 5; i++)
    plaque(
      ctx,
      ["河图", "闸簿", "值簿", "水则", "名册"][i],
      -7.78 + i * 3.88,
      4.5,
      -5.69,
      1.2,
      0.34,
      { w: 360, h: 104, bg: "#4a3526", bracket: 0.2 },
    );
  plaque(ctx, "都水监旧档房", 0, 4.86, -5.64, 3.9, 0.76);
  // 木梯倚着档架
  for (const [lx, lr] of [
    [-5.5, 0.17],
    [6.6, -0.16],
  ]) {
    for (const dx of [-0.35, 0.35])
      sbox(g, lx + dx, 1.55, -5.35, 0.085, 3.05, 0.09, P.woodLight, { rx: lr });
    for (let i = 0; i < 8; i++)
      sbox(
        g,
        lx,
        0.45 + i * 0.34,
        -5.03 - i * 0.11,
        0.78,
        0.065,
        0.085,
        P.woodLight,
        { rx: lr },
      );
  }
  // 中央阅档案
  sbox(g, 0, FY + 0.42, 0.15, 5.25, 0.82, 1.8, P.wood);
  sbox(g, 0, FY + 0.86, 0.15, 5.5, 0.09, 2.02, P.woodLight);
  sbox(g, 0, FY + 0.66, 1.0, 4.95, 0.12, 0.06, P.woodDark);
  for (const sx of [-2.25, 2.25])
    for (const sz of [-0.65, 0.6])
      sbox(g, sx, FY + 0.28, 0.15 + sz, 0.16, 0.56, 0.16, P.woodDark);
  // 摊开的河图册与残卷
  bx(P.woodDark, -0.42, FY + 0.915, 0.12, 2.25, 0.028, 1.25);
  bx(P.paperLight, -1.25, FY + 0.936, 0.1, 1.12, 0.035, 1.05, 0.02);
  bx(P.paper, 0.32, FY + 0.936, 0.13, 1.12, 0.035, 1.08, -0.018);
  for (let i = 0; i < 4; i++) {
    bx(
      "#58706a",
      -1.25,
      FY + 0.96,
      -0.25 + i * 0.19,
      0.78 - (i % 2) * 0.22,
      0.012,
      0.035,
      0.04,
    );
    bx(
      "#7b5a41",
      0.37,
      FY + 0.96,
      -0.25 + i * 0.2,
      0.68 - (i % 2) * 0.2,
      0.012,
      0.028,
      -0.02,
    );
  }
  bx("#a54936", -0.46, FY + 0.965, 0.42, 0.26, 0.015, 0.2, 0.08);
  sbox(g, 1.36, FY + 0.99, -0.32, 0.35, 0.11, 0.27, P.ink);
  sbox(g, 1.31, FY + 1.08, -0.39, 0.05, 0.42, 0.05, P.woodDark, { rz: 0.18 });
  // 油灯
  scyl(g, 1.55, FY + 1.06, 0.52, 0.19, 0.24, 0.12, "#806240", { radial: 12 });
  scyl(g, 1.55, FY + 1.15, 0.52, 0.08, 0.16, 0.12, P.goldDark, { radial: 10 });
  sbox(g, 1.55, FY + 1.36, 0.52, 0.1, 0.36, 0.1, "#f6ba65", { shadow: false });
  sbox(g, 1.55, FY + 1.58, 0.52, 0.23, 0.05, 0.23, P.woodDark);
  glow(ctx, 1.55, FY + 1.42, 0.52, 2.05, 0xffb45a, 0.66);
  // 左墙水则木尺与两只水桶
  sbox(g, -9.42, 2.06, -2.1, 0.12, 3.3, 0.72, "#a58c65");
  for (let i = 0; i < 14; i++) {
    sbox(
      g,
      -9.34,
      0.6 + i * 0.22,
      -2.1,
      0.03,
      0.035,
      i % 4 === 0 ? 0.56 : 0.36,
      i % 4 === 0 ? P.red : P.woodDark,
      { shadow: false },
    );
  }
  for (const [bx0, bz0] of [
    [-8.0, 1.5],
    [-7.3, 2.15],
  ]) {
    scyl(g, bx0, FY + 0.32, bz0, 0.34, 0.28, 0.58, P.woodLight, { radial: 12 });
    scyl(g, bx0, FY + 0.61, bz0, 0.27, 0.3, 0.05, P.water, { radial: 12 });
    scyl(g, bx0, FY + 0.36, bz0, 0.345, 0.345, 0.04, P.woodDark, {
      radial: 12,
    });
  }
  // 书案边的凳子与成摞的档匣
  stool(ctx, -2.0, 1.7, 0.3);
  stool(ctx, 2.2, 1.72, 0.3);
  for (const [px, pz] of [
    [6.9, 3.9],
    [7.45, 4.2],
    [7.0, 4.25],
  ]) {
    sbox(g, px, FY + 0.28, pz, 0.95, 0.54, 0.7, P.woodDark);
    sbox(g, px, FY + 0.575, pz, 1.0, 0.06, 0.76, P.woodLight);
    sbox(g, px, FY + 0.4, pz + 0.355, 0.25, 0.15, 0.02, P.paperLight);
  }
  bigLantern(ctx, -4.0, 3.7, -1.0, 0.22, 0.39);
  bigLantern(ctx, 4.05, 3.7, -1.0, 0.22, 0.39);
  bigLantern(ctx, 0.0, 3.68, 3.5, 0.22, 0.39);
  tree(ctx, 8.75, 2.4, 2.9, { kind: "pine" });
}

// ── 7. 北河旧闸 ──────────────────────────────────────────────────────────────
function buildSluice(ctx) {
  const g = ctx.stage;
  bx("#555a51", 0, -0.2, 0, 34, 0.32, 29);
  waterSurface(ctx, 0, -2.25, 21.6, 20.2, 0.02, "#2f5f66");
  // 两岸的石驳岸与野草
  for (const sx of [-1, 1]) {
    bx("#78745f", sx * 12.6, FY + 0.011, -2.4, 6.6, 0.2, 20.3);
    tileFloor(
      sx * 11.0 + (sx < 0 ? -0.2 : 0.2),
      sx * 16.0,
      -12.4,
      7.4,
      "#8d866d",
      "#817a62",
      2.0,
      0.018,
      0.045,
    );
    bx("#9b947e", sx * 9.57, 0.1, -2.4, 0.3, 0.46, 20.3);
    for (let i = 0; i < 14; i++)
      scyl(
        g,
        sx * (10.3 + (i % 4) * 0.45),
        0.35,
        -11.5 + i * 1.36,
        0.02,
        0.035,
        1.0 + (i % 3) * 0.25,
        i % 2 ? "#6f7e5b" : "#8a8858",
        { radial: 5 },
      );
  }
  // 前景石台（郡主站的地方）
  bx("#8b897a", 0, 0.005, 10.4, 33.4, 0.115, 7.0);
  tileFloor(-16.5, 16.5, 7.0, 13.85, "#b2aa92", "#a39b83", 2.2, 0.065, 0.055);
  for (let i = 0; i < 5; i++)
    bx(
      i % 2 ? "#a8a08a" : "#998f78",
      0,
      0.02,
      7.7 - i * 0.33,
      5.6,
      0.085 - i * 0.012,
      0.34,
    );
  railX(ctx, -15.8, -3.4, 7.32, 0.09, 0.52, P.stoneBlue);
  railX(ctx, 3.4, 15.8, 7.32, 0.09, 0.52, P.stoneBlue);
  for (const sx of [-12.1, 12.1]) {
    sbox(g, sx, 1.55, 12.2, 0.15, 3.02, 0.15, P.woodDark);
    sbox(g, sx, 3.0, 12.1, 1.45, 0.11, 0.11, P.woodDark);
    bigLantern(ctx, sx, 2.6, 12.1, 0.2, 0.36);
  }
  // ── 石闸：四墩三孔 ──
  const SZ = -2.7;
  for (const px of [-5.0, -1.75, 1.75, 5.0]) {
    bx("#918b77", px, 1.92, SZ, 1.42, 3.85, 5.6);
    bx("#b4ad95", px, 3.88, SZ, 1.72, 0.2, 5.9);
    bx("#7b7562", px, 0.24, SZ, 1.72, 0.48, 6.0);
    for (let i = 0; i < 4; i++)
      bx("#a59d86", px, 0.8 + i * 0.77, SZ + 2.84, 1.18, 0.1, 0.05);
    // 迎水面的分水尖
    sbox(g, px, 1.1, SZ + 3.23, 0.92, 2.18, 0.76, "#8a8370", {
      ry: Math.PI / 4,
    });
    sbox(g, px, 3.38, SZ + 3.23, 0.58, 0.62, 0.58, "#a8a18a", {
      ry: Math.PI / 4,
    });
    bx(P.stoneLight, px, 4.08, SZ + 0.1, 1.5, 0.08, 5.45);
    for (let i = 0; i < 4; i++)
      bx("#736e5f", px - 0.6 + i * 0.4, 4.2, SZ + 0.4, 0.25, 0.18, 0.25);
  }
  // 三孔闸板：竖木槽与叠板、铁箍
  const GATE_X = [-3.38, 0, 3.38];
  for (const gx of GATE_X) {
    for (let i = 0; i < 9; i++) {
      bx(
        i % 2 ? "#76583c" : "#6b4e35",
        gx,
        0.44 + i * 0.29,
        SZ + 0.15,
        1.76,
        0.275,
        0.42,
      );
      if (i % 3 === 0)
        bx("#4c4840", gx, 0.44 + i * 0.29, SZ + 0.375, 1.78, 0.075, 0.035);
    }
    for (const dx of [-0.72, 0.72])
      bx("#51463a", gx + dx, 1.58, SZ + 0.15, 0.11, 3.06, 0.5);
    // 水从上方的闸板缝里漏下，白绡一样
    const fall = new T.Mesh(
      new T.PlaneGeometry(1.48, 1.3),
      new T.MeshBasicMaterial({
        color: 0xe8eee4,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    fall.position.set(gx, 0.46, SZ + 0.17);
    g.add(fall);
    for (let k = 0; k < 4; k++)
      ssphere(
        g,
        gx - 0.52 + k * 0.34,
        0.14 + (k % 2) * 0.04,
        SZ + 0.56 + (k % 2) * 0.18,
        0.26,
        0.11,
        0.17,
        "#eef0e6",
        {
          mat: { transparent: true, opacity: 0.62, roughness: 1 },
          shadow: false,
        },
      );
    ctx.updaters.push((t) => {
      fall.material.opacity = 0.19 + 0.08 * Math.sin(t * 2.1 + gx);
    });
  }
  // 闸上横梁、转轮与木桥
  bx("#69503a", 0, 3.8, SZ, 12.15, 0.24, 1.07);
  bx(P.goldDark, 0, 3.63, SZ + 0.55, 12.0, 0.07, 0.09);
  for (const gx of GATE_X) {
    storus(g, gx, 4.58, SZ + 1.37, 0.49, 0.07, P.woodLight, { seg: 22 });
    for (let k = 0; k < 8; k++)
      sbox(
        g,
        gx,
        4.58,
        SZ + 1.37,
        0.07,
        0.96,
        0.07,
        k % 2 ? P.goldDark : P.woodLight,
        { rz: (k * Math.PI) / 8 },
      );
    scyl(g, gx, 4.58, SZ + 1.37, 0.15, 0.15, 0.2, P.goldDark, {
      rx: Math.PI / 2,
      radial: 10,
    });
    sbox(g, gx, 4.2, SZ + 1.37, 0.05, 0.56, 0.05, "#a0a094");
    sbox(g, gx - 0.89, 4.35, SZ + 1.37, 0.13, 1.45, 0.13, P.woodDark);
    sbox(g, gx + 0.89, 4.35, SZ + 1.37, 0.13, 1.45, 0.13, P.woodDark);
  }
  for (let i = 0; i < 16; i++)
    bx(
      i % 2 ? "#a0835e" : "#987a55",
      -6.24 + i * 0.82,
      4.0,
      SZ,
      0.79,
      0.1,
      1.18,
    );
  railX(ctx, -6.3, 6.3, SZ - 0.52, 4.05, 0.57, P.woodDark);
  railX(ctx, -6.3, 6.3, SZ + 0.52, 4.05, 0.57, P.gold);
  for (const lx of [-5.4, 5.4]) {
    sbox(g, lx, 4.78, SZ + 0.55, 0.11, 1.05, 0.11, P.woodDark);
    bigLantern(ctx, lx, 4.9, SZ + 0.55, 0.15, 0.27);
  }
  plaque(ctx, "北河旧闸", 0, 4.43, SZ + 0.61, 2.3, 0.54, { bracket: 0.94 });
  // 水位石柱
  sbox(g, 8.3, 1.62, 0.2, 0.52, 3.2, 0.52, P.stoneLight);
  sbox(g, 8.3, 0.15, 0.2, 0.85, 0.3, 0.85, P.stoneDark);
  for (let i = 0; i < 12; i++)
    sbox(
      g,
      8.58,
      0.5 + i * 0.22,
      0.2,
      0.025,
      0.025,
      i % 4 === 0 ? 0.37 : 0.23,
      i % 4 === 0 ? P.red : P.woodDark,
      { shadow: false },
    );
  sbox(g, 8.3, 2.1, 0.2, 0.56, 0.045, 0.56, P.red, { shadow: false });
  sbox(g, 8.3, 1.23, 0.46, 0.7, 0.055, 0.035, P.goldDark);
  // 左岸闸房
  bx("#b19b7b", -12.2, FY + 1.24, -2.8, 3.55, 2.45, 3.1);
  bx(P.woodDark, -12.2, FY + 2.62, -2.8, 3.9, 0.16, 3.45);
  bx("#4a3528", -12.2, FY + 0.9, -1.19, 1.0, 1.8, 0.085);
  latticeWindow(ctx, -13.0, FY + 1.55, -1.2, 0.78, 0.64, { cols: 2, rows: 2 });
  mroof(-12.2, -2.8, 2.68, 4.8, 4.4, 0.95, ROOF_WARM);
  plaque(ctx, "闸房", -12.2, 2.36, -1.05, 1.1, 0.46, { bracket: 0.48 });
  bigLantern(ctx, -10.15, 2.21, -1.2, 0.18, 0.31);
  // 岸亭与远树
  tree(ctx, -14.3, 4.3, 4.3, { kind: "willow" });
  tree(ctx, 14.0, 3.9, 4.1, { kind: "willow" });
  tree(ctx, 14.2, -6.8, 3.6, { kind: "pine" });
  tree(ctx, -14.4, -7.5, 3.9, { kind: "pine" });
  for (const [rx, rz, s] of [
    [-8.9, 1.6, 0.55],
    [-9.2, 2.3, 0.38],
    [9.15, 3.6, 0.52],
    [9.4, 4.3, 0.33],
    [-9.0, -8.6, 0.6],
    [9.05, -9.5, 0.56],
  ]) {
    ssphere(g, rx, 0.14, rz, s * 0.9, s * 0.55, s * 0.7, "#7e7b6d", {
      ws: 7,
      hs: 5,
      mat: { flatShading: true },
    });
    ssphere(
      g,
      rx + 0.26 * s,
      0.18,
      rz + 0.15 * s,
      s * 0.55,
      s * 0.42,
      s * 0.5,
      "#9a9584",
      { ws: 7, hs: 5, mat: { flatShading: true } },
    );
  }
}

// ── 8. 宫门 ──────────────────────────────────────────────────────────────────
function huabiao(ctx, x, z, y0 = FY) {
  const g = ctx.stage;
  sbox(g, x, y0 + 0.34, z, 1.15, 0.68, 1.15, P.marbleShade);
  sbox(g, x, y0 + 0.8, z, 0.78, 0.26, 0.78, P.marble);
  scyl(g, x, y0 + 2.05, z, 0.19, 0.24, 2.25, P.marble, { radial: 12 });
  scyl(g, x, y0 + 3.38, z, 0.48, 0.3, 0.17, P.marbleLight, { radial: 12 });
  sbox(g, x, y0 + 3.73, z, 1.75, 0.16, 0.24, P.marble); // 云板
  sbox(g, x, y0 + 3.65, z, 0.32, 0.42, 0.14, P.goldDark);
  for (const dx of [-0.58, 0.58])
    ssphere(g, x + dx, y0 + 3.82, z, 0.19, 0.13, 0.14, P.marbleShade, {
      ws: 8,
      hs: 5,
    });
  sbox(g, x, y0 + 4.26, z, 0.55, 0.1, 0.55, P.marbleLight);
  ssphere(g, x, y0 + 4.44, z, 0.22, 0.19, 0.22, P.marbleShade, {
    ws: 10,
    hs: 7,
  });
  ssphere(g, x, y0 + 4.62, z, 0.09, 0.12, 0.09, P.gold);
  return g;
}
function buildGate(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.18, 0, 33.4, 0.34, 29.2);
  tileFloor(-16.3, 16.3, -14.2, 14.1, "#c8baa0", "#b9ac92", 2.05, 0.008, 0.05);
  for (let i = 0; i < 12; i++)
    bx(
      i % 2 ? "#eadcbc" : "#dfd0b0",
      0,
      FY + 0.004,
      3.6 + i * 0.83,
      5.15,
      0.03,
      0.74,
    );
  for (const sx of [-1, 1]) {
    bx(P.marbleShade, sx * 2.72, FY + 0.006, 9.5, 0.19, 0.055, 10.4);
    bx(P.marbleShade, sx * 5.9, FY + 0.006, 9.5, 0.15, 0.055, 10.4);
  }
  // 须弥座台基
  bx("#cbbda2", 0, FY + 0.54, -5.15, 23.2, 1.08, 10.3);
  bx(P.marble, 0, FY + 1.1, -5.15, 23.45, 0.08, 10.55);
  bx("#a99b81", 0, FY + 0.13, -5.0, 23.5, 0.24, 10.6);
  for (let i = 0; i < 21; i++)
    bx("#bcae94", -11.0 + i * 1.1, FY + 0.57, 0.075, 1.03, 0.77, 0.075);
  // 正阶与三路石阶
  stepsBlock(ctx, 0, 1.52, 7.2, 9, 0.12, 0.33, P.marble, FY);
  for (const sx of [-1, 1]) {
    sbox(g, sx * 3.38, FY + 0.42, 0.68, 0.17, 0.84, 0.27, P.marbleShade, {
      rx: -0.32,
    });
    sbox(g, sx * 3.38, FY + 1.2, 0.5, 0.22, 0.48, 0.24, P.marble);
    railX(
      ctx,
      sx < 0 ? -11.55 : 3.72,
      sx < 0 ? -3.72 : 11.55,
      0.05,
      FY + 1.16,
      0.62,
      P.marble,
    );
  }
  for (const sx of [-1, 1]) {
    railZ(ctx, -10.2, 0.05, sx * 11.58, FY + 1.16, 0.62, P.marble);
    railZ(ctx, -10.2, 0.05, sx * 3.62, FY + 1.16, 0.62, P.marble);
  }
  for (let i = 0; i < 9; i++)
    bx(
      P.redDark,
      0,
      FY + 0.06 + (i + 0.5) * 0.12,
      1.52 - i * 0.33,
      1.7,
      0.04,
      0.315,
    );
  // 大红宫墙与三间门洞
  bx("#a14835", 0, FY + 1.1 + 2.18, -5.25, 19.9, 4.45, 3.3);
  bx("#6e3024", 0, FY + 1.1 + 4.39, -5.25, 20.15, 0.19, 3.5);
  bx(P.marbleShade, 0, FY + 1.37, -3.55, 20.02, 0.56, 0.13);
  bx(P.goldDark, 0, FY + 1.73, -3.54, 20.0, 0.08, 0.15);
  const doorY = FY + 1.1;
  bx("#171515", 0, doorY + 1.88, -3.57, 4.32, 3.78, 0.14);
  for (const sx of [-1, 1]) {
    bx("#171515", sx * 6.4, doorY + 1.6, -3.57, 1.9, 3.22, 0.14);
    bx(P.redDark, sx * 6.4, doorY + 1.52, -3.45, 1.74, 3.0, 0.055);
    bx(P.red, sx * 6.4, doorY + 1.52, -3.4, 1.62, 2.88, 0.035);
    bx(P.gold, sx * 6.4, doorY + 1.52, -3.375, 0.055, 2.84, 0.025);
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 2; c++)
        ssphere(
          g,
          sx * 6.4 + sx * (0.2 + c * 0.42),
          doorY + 0.34 + r * 0.53,
          -3.36,
          0.045,
          0.045,
          0.03,
          P.gold,
          { shadow: false, ws: 7, hs: 5 },
        );
  }
  // 正门半掩的两扇朱门
  for (const sx of [-1, 1]) {
    bx(P.redDark, sx * 1.72, doorY + 1.8, -3.47, 0.87, 3.56, 0.075, sx * 0.09);
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 2; c++)
        ssphere(
          g,
          sx * (1.86 + c * 0.22),
          doorY + 0.38 + r * 0.59,
          -3.39,
          0.055,
          0.055,
          0.035,
          P.gold,
          { shadow: false, ws: 8, hs: 5 },
        );
  }
  // 门前朱柱与金饰
  for (const cx of [-8.8, -7.45, -2.8, 2.8, 7.45, 8.8])
    column(ctx, cx, -3.46, doorY, 4.05, 0.22, P.red, {
      base: P.marbleLight,
      bands: true,
    });
  bx(P.woodDark, 0, doorY + 4.1, -3.45, 20.0, 0.22, 0.36);
  for (const bx0 of [-9.5, -4.9, 4.9, 9.5])
    bx(P.greenDark, bx0, doorY + 3.74, -3.39, 1.86, 0.33, 0.09);
  plaque(ctx, "宫门", 0, doorY + 3.8, -3.28, 2.85, 0.75);
  // 城台之上的楼身与重檐金瓦
  const ty = FY + 1.14 + 4.45;
  bx("#8e3d2e", 0, ty + 0.66, -5.3, 17.8, 1.32, 2.8);
  for (let i = 0; i < 7; i++) {
    const px = -7.65 + i * 2.55;
    column(ctx, px, -3.86, ty, 1.37, 0.16, P.red, { base: P.marbleShade });
    if (i % 2 === 0)
      latticeWindow(ctx, px + 1.27, ty + 0.72, -3.89, 1.36, 0.76, {
        cols: 4,
        rows: 2,
      });
  }
  bx(P.woodDark, 0, ty + 1.38, -3.86, 18.4, 0.22, 0.32);
  bx(P.goldDark, 0, ty + 1.52, -3.85, 18.7, 0.08, 0.38);
  mroof(0, -5.25, ty + 1.52, 22.1, 6.7, 1.35, ROOF_GOLD);
  bx("#873929", 0, ty + 2.83, -5.4, 11.4, 1.0, 3.0);
  bx(P.woodDark, 0, ty + 3.38, -3.86, 12.1, 0.17, 0.3);
  for (const cx of [-5.2, -2.6, 0, 2.6, 5.2])
    column(ctx, cx, -3.86, ty + 2.7, 0.84, 0.12, P.red, { base: P.goldDark });
  for (const cx of [-3.9, -1.3, 1.3, 3.9])
    latticeWindow(ctx, cx, ty + 2.87, -4.05, 1.15, 0.5, { cols: 4, rows: 2 });
  mroof(0, -5.45, ty + 3.54, 12.0, 4.7, 1.28, ROOF_GOLD);
  scyl(g, 0, ty + 5.06, -5.45, 0.19, 0.27, 0.32, P.gold, { radial: 8 });
  ssphere(g, 0, ty + 5.31, -5.45, 0.19, 0.24, 0.19, P.gold, { ws: 10, hs: 7 });
  scyl(g, 0, ty + 5.61, -5.45, 0.02, 0.15, 0.37, P.goldLight, { radial: 8 });
  for (const sx of [-7.3, 7.3]) {
    bigLantern(ctx, sx, ty + 1.31, -3.55, 0.22, 0.39);
    bigLantern(ctx, sx * 0.55, ty + 1.2, -3.57, 0.17, 0.31);
  }
  for (let i = 0; i < 7; i++)
    bigLantern(ctx, -5.7 + i * 1.9, ty + 2.82, -3.75, 0.16, 0.29);
  // 华表一对、石狮一对、铜鼎一对
  huabiao(ctx, -8.8, 3.53, FY);
  huabiao(ctx, 8.8, 3.53, FY);
  stoneLion(ctx, -4.25, 1.2, 1, FY + 1.16);
  stoneLion(ctx, 4.25, 1.2, 1, FY + 1.16);
  for (const sx of [-5.8, 5.8]) {
    scyl(g, sx, FY + 1.24, -0.72, 0.42, 0.48, 0.26, P.goldDark, { radial: 12 });
    scyl(g, sx, FY + 1.62, -0.72, 0.6, 0.4, 0.58, P.goldDark, { radial: 14 });
    scyl(g, sx, FY + 1.95, -0.72, 0.48, 0.6, 0.12, P.gold, { radial: 14 });
    for (const dx of [-0.4, 0.4])
      scyl(g, sx + dx, FY + 1.19, -0.72, 0.06, 0.045, 0.5, P.goldDark, {
        radial: 6,
      });
    for (let k = 0; k < 3; k++)
      glow(ctx, sx, FY + 1.98, -0.72 + (k - 1) * 0.08, 0.55, 0xff9d43, 0.4);
  }
  // 广场旗幡与松柏
  for (const sx of [-12.6, 12.6]) {
    scyl(g, sx, 2.6, 4.4, 0.07, 0.09, 5.2, P.woodDark, { radial: 8 });
    const fl = sbox(
      g,
      sx + 0.08,
      4.55,
      4.4,
      0.045,
      1.85,
      1.25,
      sx < 0 ? P.red : P.gold,
      { shadow: false },
    );
    ctx.flags.push({ mesh: fl, base: 0, phase: sx, amp: 0.14 });
    sbox(g, sx, 5.22, 4.4, 0.24, 0.17, 0.24, P.gold);
  }
  tree(ctx, -14.2, 9.8, 4.1, { kind: "pine" });
  tree(ctx, 14.2, 9.8, 4.1, { kind: "pine" });
  tree(ctx, -14.1, -4.0, 3.8, { kind: "pine" });
  tree(ctx, 14.1, -4.0, 3.8, { kind: "pine" });
}

// ── 9. 金殿 ──────────────────────────────────────────────────────────────────
function buildHall(ctx) {
  const g = ctx.stage;
  bx(P.stoneDark, 0, -0.17, 0, 21.3, 0.32, 15.3);
  interiorWall(ctx, -10.05, 10.05, -7.2, 5.7, {
    wall: "#8e4230",
    skirt: P.woodDark,
    wood: P.goldDark,
    bays: 8,
    beam: P.woodDark,
  });
  bx("#813b2d", -10.07, 2.8, 0, 0.26, 5.6, 14.1);
  bx(P.woodDark, -9.9, FY + 0.45, 0, 0.12, 0.86, 14.0);
  bx(P.goldDark, -9.89, 4.9, 0, 0.15, 0.2, 14.1);
  tileFloor(-9.8, 9.8, -7.0, 7.2, "#cab999", "#bcab8c", 2.0, 0.006, 0.05);
  // 殿前红毯（从门口一路铺上丹陛）
  sbox(g, 0, FY + 0.034, 4.55, 2.85, 0.05, 5.0, "#8f342b");
  for (const sx of [-1.37, 1.37])
    sbox(g, sx, FY + 0.062, 4.55, 0.075, 0.025, 4.8, P.gold);
  // 三层汉白玉台基
  const tiers = [
    [0, FY + 0.15, -2.25, 13.3, 0.3, 9.2],
    [0, FY + 0.5, -3.2, 10.8, 0.4, 7.2],
    [0, FY + 0.91, -4.02, 8.6, 0.42, 4.9],
  ];
  for (const [tx, ty, tz, tw, th, td] of tiers) {
    bx(P.marble, tx, ty, tz, tw, th, td);
    bx(
      P.marbleShade,
      tx,
      ty - th / 2 + 0.055,
      tz + td / 2 + 0.02,
      tw + 0.12,
      0.11,
      0.12,
    );
    bx(
      P.gold,
      tx,
      ty + th / 2 - 0.035,
      tz + td / 2 + 0.02,
      tw - 0.75,
      0.045,
      0.055,
    );
  }
  const topY = FY + 1.12;
  // 丹陛云龙石阶
  const nS = 8,
    rise = (topY - FY) / nS,
    depth = 0.32,
    zBottom = 0.78;
  stepsBlock(ctx, 0, zBottom, 3.72, nS, rise, depth, P.marble, FY);
  for (let i = 0; i < nS; i++) {
    sbox(
      g,
      0,
      FY + (i + 0.5) * rise + 0.006,
      zBottom - i * depth,
      1.95,
      0.03,
      depth - 0.035,
      "#8f332b",
    );
    for (const sx of [-0.62, 0.62])
      sbox(
        g,
        sx,
        FY + (i + 0.5) * rise + 0.024,
        zBottom - i * depth,
        0.06,
        0.014,
        depth - 0.09,
        P.gold,
        { shadow: false },
      );
    sbox(
      g,
      0,
      FY + (i + 0.5) * rise + 0.024,
      zBottom - i * depth,
      0.11,
      0.014,
      depth - 0.085,
      P.gold,
      { shadow: false },
    );
  }
  for (const sx of [-1.98, 1.98]) {
    sbox(g, sx, FY + 0.71, -0.43, 0.18, 1.35, 3.07, P.marble, { rx: -0.42 });
    sbox(g, sx, FY + 1.35, -1.72, 0.27, 0.54, 0.3, P.marble);
    ssphere(g, sx, FY + 1.71, -1.72, 0.16, 0.17, 0.16, P.gold, {
      ws: 8,
      hs: 6,
    });
  }
  // 后墙九扇金屏与云龙捧日
  bx(P.woodDark, 0, 3.07, -7.07, 9.65, 4.15, 0.12);
  bx(P.goldDark, 0, 3.07, -6.995, 9.35, 3.86, 0.045);
  for (let i = 0; i <= 8; i++)
    bx(P.woodDark, -4.68 + i * 1.17, 3.07, -6.96, 0.085, 3.87, 0.05);
  for (const sy of [1.16, 4.98]) bx(P.woodDark, 0, sy, -6.96, 9.4, 0.1, 0.05);
  scyl(g, 0, 4.05, -6.955, 1.3, 1.3, 0.045, P.goldLight, {
    rx: Math.PI / 2,
    radial: 40,
    mat: { metalness: 0.22, roughness: 0.48 },
  });
  storus(g, 0, 4.05, -6.91, 1.39, 0.075, P.gold, { seg: 36 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    sbox(
      g,
      Math.cos(a) * 1.75,
      4.05 + Math.sin(a) * 1.75,
      -6.915,
      0.48,
      0.09,
      0.04,
      i % 2 ? P.goldLight : P.goldDark,
      { rz: a, shadow: false },
    );
  }
  ssphere(g, 0, 4.05, -6.92, 0.48, 0.48, 0.06, P.redBright, {
    mat: { emissive: 0x6b2a16, emissiveIntensity: 0.25 },
  });
  for (const sx of [-3.3, 3.3])
    for (const sy of [2.22, 3.97]) {
      storus(g, sx, sy, -6.93, 0.53, 0.035, P.goldDark, { seg: 24 });
      sbox(g, sx, sy, -6.92, 0.96, 0.07, 0.03, P.goldDark, { shadow: false });
      sbox(g, sx, sy, -6.92, 0.07, 0.96, 0.03, P.goldDark, { shadow: false });
    }
  plaque(ctx, "金　殿", 0, 5.15, -6.88, 2.8, 0.78);
  // 御案与金漆龙椅
  sbox(g, 0, topY + 0.085, -4.98, 3.15, 0.17, 2.06, P.goldDark);
  sbox(g, 0, topY + 0.43, -4.92, 2.35, 0.53, 1.24, P.redDark);
  sbox(g, 0, topY + 0.7, -4.92, 2.1, 0.13, 1.17, "#a54d36");
  sbox(g, 0, topY + 1.58, -5.55, 2.62, 1.7, 0.17, P.goldDark);
  sbox(g, 0, topY + 1.56, -5.455, 2.26, 1.34, 0.075, P.redDark);
  scyl(g, 0, topY + 1.82, -5.41, 0.48, 0.48, 0.035, P.goldLight, {
    rx: Math.PI / 2,
    radial: 28,
  });
  sbox(g, 0, topY + 2.47, -5.52, 2.95, 0.17, 0.24, P.gold);
  for (const sx of [-1.12, 1.12]) {
    sbox(g, sx, topY + 1.14, -4.82, 0.16, 0.74, 1.24, P.goldDark);
    sbox(g, sx, topY + 1.54, -4.28, 0.26, 0.21, 0.26, P.gold);
    ssphere(g, sx, topY + 1.72, -4.28, 0.14, 0.14, 0.14, P.goldLight, {
      ws: 8,
      hs: 6,
    });
  }
  sbox(g, 0, topY + 0.76, -5.44, 2.18, 0.31, 0.06, P.goldLight);
  for (let i = 0; i < 5; i++)
    sbox(g, -0.82 + i * 0.41, topY + 0.76, -5.4, 0.16, 0.16, 0.025, P.redDark, {
      rz: Math.PI / 4,
      shadow: false,
    });
  sbox(g, -0.58, topY + 0.93, -4.3, 0.32, 0.05, 0.06, P.gold);
  sbox(g, 0.58, topY + 0.93, -4.3, 0.32, 0.05, 0.06, P.gold);
  // 御案
  sbox(g, 0, topY + 0.89, -3.2, 3.5, 0.11, 1.35, P.goldDark);
  sbox(g, 0, topY + 0.68, -3.2, 3.24, 0.35, 1.08, P.redDark);
  for (const sx of [-1.28, -0.55, 0.55, 1.28]) {
    sbox(g, sx, topY + 0.87, -2.52, 0.075, 0.24, 0.06, P.gold);
  }
  sbox(g, -0.95, topY + 0.97, -3.15, 0.9, 0.035, 0.55, P.paperLight, {
    ry: 0.02,
  });
  sbox(g, 0.65, topY + 0.97, -3.12, 0.82, 0.034, 0.5, P.paper, { ry: -0.04 });
  sbox(g, 0.02, topY + 0.97, -2.88, 0.42, 0.15, 0.25, P.goldLight);
  for (const sx of [-1.25, 1.25]) {
    sbox(g, sx, topY + 1.16, -3.02, 0.21, 0.37, 0.21, "#f6ba65", {
      shadow: false,
    });
    sbox(g, sx, topY + 1.37, -3.02, 0.32, 0.06, 0.32, P.woodDark);
    glow(ctx, sx, topY + 1.17, -3.02, 1.7, 0xffb45a, 0.58);
  }
  // 殿内六根朱漆大柱
  for (const [cx, cz, ch] of [
    [-7.1, 2.9, 4.7],
    [7.1, 2.9, 4.7],
    [-7.1, -0.9, 4.7],
    [7.1, -0.9, 4.7],
    [-8.75, -4.8, 4.7],
    [8.75, -4.8, 4.7],
  ])
    column(ctx, cx, cz, FY, ch, 0.27, P.red, {
      base: P.marbleLight,
      bands: true,
    });
  // 宫灯
  for (const [lx, lz] of [
    [-5.1, 0.3],
    [5.1, 0.3],
    [-3.9, 4.0],
    [3.9, 4.0],
    [0, 4.6],
  ]) {
    sbox(g, lx, 4.73, lz, 0.035, 0.34, 0.035, P.woodDark, { shadow: false });
    bigLantern(ctx, lx, 4.25, lz, 0.26, 0.45);
  }
  // 铜鹤炉一对与掌扇
  for (const sx of [-5.1, 5.1]) {
    scyl(g, sx, FY + 0.22, 1.75, 0.32, 0.4, 0.28, P.goldDark, { radial: 10 });
    scyl(g, sx, FY + 0.62, 1.75, 0.5, 0.36, 0.55, P.goldDark, { radial: 14 });
    scyl(g, sx, FY + 0.92, 1.75, 0.42, 0.5, 0.1, P.gold, { radial: 14 });
    for (const dx of [-0.32, 0.32])
      scyl(g, sx + dx, FY + 0.03, 1.75, 0.05, 0.035, 0.42, P.goldDark, {
        radial: 6,
      });
    glow(ctx, sx, FY + 0.96, 1.75, 0.65, 0xffa046, 0.38);
  }
  for (const sx of [-4.35, 4.35]) {
    scyl(g, sx, topY + 1.12, -2.6, 0.035, 0.05, 2.3, P.goldDark, { radial: 6 });
    scyl(g, sx, topY + 2.53, -2.6, 0.72, 0.72, 0.06, P.goldLight, {
      rx: Math.PI / 2,
      radial: 26,
    });
    storus(g, sx, topY + 2.53, -2.54, 0.73, 0.055, P.redDark, { seg: 30 });
  }
  tree(ctx, -8.95, 5.75, 2.9, { kind: "gold" });
  tree(ctx, 8.95, 5.75, 2.9, { kind: "gold" });
}

// ── 10. 云溪归雁桥（夜） ─────────────────────────────────────────────────────
function bridgeY(t) {
  return 0.19 + 1.56 * Math.sin(Math.PI * t);
}
function skyHouse(ctx, x, z, w, d, h, o = {}) {
  bx(o.wall || "#39444c", x, h / 2 + 0.02, z, w, h, d);
  mroof(x, z, h, w + 1.0, d + 1.0, 0.72, ROOF_DARK);
  bx("#2d353d", x, h + 0.12, z + d / 2 + 0.02, w * 0.82, 0.1, 0.06);
  for (let i = 0; i < Math.max(1, Math.round(w / 1.2)); i++) {
    const wx = x - w * 0.29 + i * w * 0.29;
    if (o.glow !== false) {
      bx("#f6ba65", wx, h * 0.6, z + d / 2 + 0.07, 0.37, 0.45, 0.05);
      glow(ctx, wx, h * 0.6, z + d / 2 + 0.11, 0.95, 0xffb45a, 0.48);
      bx("#564235", wx, h * 0.6, z + d / 2 + 0.1, 0.035, 0.45, 0.03);
    }
  }
}
function buildBridge(ctx) {
  const g = ctx.stage;
  bx("#1f2c37", 0, -0.25, 0, 35, 0.36, 31);
  // 河面
  waterSurface(ctx, 0, -1.5, 34, 24.0, 0.015, "#214a5e");
  // 近岸与远岸
  bx("#3c4946", 0, -0.01, 10.0, 34, 0.13, 7.0);
  tileFloor(-16.7, 16.7, 6.7, 13.8, "#6f746b", "#62685f", 2.0, 0.045, 0.05);
  for (const sx of [-15.1, 15.1]) {
    sbox(g, sx, 0.98, 11.4, 0.52, 1.74, 0.52, P.stoneDark);
    sbox(g, sx, 1.82, 11.4, 0.35, 0.36, 0.35, "#f6ba65", { shadow: false });
    sbox(g, sx, 2.04, 11.4, 0.52, 0.09, 0.52, "#3c342c");
    glow(ctx, sx, 1.84, 11.4, 1.35, 0xffb45a, 0.55);
  }
  bx("#39434b", 0, -0.02, -10.7, 34, 0.27, 4.7);
  // 远岸的云溪人家剪影
  skyHouse(ctx, -11.7, -10.7, 4.7, 3.2, 2.7, { wall: "#384349" });
  skyHouse(ctx, -6.3, -11.2, 4.2, 3.4, 3.9, { wall: "#3a414b" });
  skyHouse(ctx, -1.1, -11.7, 3.55, 3.2, 2.9, { wall: "#3b3f47", glow: false });
  skyHouse(ctx, 4.3, -11.1, 4.5, 3.2, 3.6, { wall: "#3c444c" });
  skyHouse(ctx, 10.3, -10.8, 4.4, 3.2, 2.9, { wall: "#384148" });
  skyHouse(ctx, 14.3, -8.0, 2.6, 2.6, 1.9, { wall: "#303b46", glow: false });
  mroof(-8.9, -12.2, 4.9, 3.1, 2.2, 1.0, ROOF_DARK);
  mroof(6.3, -12.3, 5.0, 3.4, 2.3, 1.05, ROOF_DARK);
  for (let i = 0; i < 8; i++) {
    const tx = -15.2 + i * 4.35 + (i % 2) * 0.6;
    scyl(g, tx, 1.3, -9.0 - (i % 3) * 0.33, 0.035, 0.06, 2.5, "#27343d", {
      radial: 6,
    });
    ssphere(g, tx, 2.68, -9.1 - (i % 3) * 0.33, 0.72, 0.55, 0.59, "#2c3f47", {
      ws: 7,
      hs: 5,
      mat: { flatShading: true },
    });
    ssphere(g, tx + 0.39, 2.91, -9.0, 0.45, 0.4, 0.4, "#354b53", {
      ws: 7,
      hs: 5,
      mat: { flatShading: true },
    });
  }
  // 明月、星子
  const moon = new T.Mesh(
    new T.CircleGeometry(1.25, 42),
    new T.MeshBasicMaterial({ color: 0xf8edc8, fog: false }),
  );
  moon.position.set(6.8, 7.9, -9.0);
  g.add(moon);
  glow(ctx, 6.8, 7.9, -8.95, 9.5, 0xffefc2, 0.5);
  const starGeo = new T.BufferGeometry();
  const stars = new Float32Array(190 * 3);
  for (let i = 0; i < 190; i++) {
    stars[i * 3] = -17 + ((i * 53.37) % 34);
    stars[i * 3 + 1] = 6.2 + ((i * 37.1) % 9.8);
    stars[i * 3 + 2] = -14 + ((i * 13.9) % 7);
  }
  starGeo.setAttribute("position", new T.BufferAttribute(stars, 3));
  const starPoints = new T.Points(
    starGeo,
    new T.PointsMaterial({
      color: 0xe9f0e1,
      size: 0.075,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      fog: false,
    }),
  );
  g.add(starPoints);
  ctx.updaters.push((t) => {
    starPoints.material.opacity = 0.68 + 0.12 * Math.sin(t * 0.6);
  });
  // 桥：木拱循抛物线铺板，红柱金栏
  const ZF = 5.0,
    ZB = -6.35,
    N = 28,
    segLen = (ZF - ZB) / N;
  for (let i = 0; i < N; i++) {
    const t1 = i / N,
      t2 = (i + 1) / N,
      tm = (i + 0.5) / N;
    const z = ZF + (ZB - ZF) * tm;
    const y = bridgeY(tm);
    const ang = Math.atan2(-(bridgeY(t2) - bridgeY(t1)), (ZB - ZF) / N);
    sbox(g, 0, y, z, 4.5, 0.12, segLen + 0.035, i % 3 ? "#8a6543" : "#7c5a3b", {
      rx: ang,
    });
    sbox(g, 0, y - 0.15, z, 4.65, 0.1, 0.3, "#5e4a37", { rx: ang });
    for (const sx of [-2.26, 2.26]) {
      sbox(g, sx, y + 0.7, z, 0.09, 0.09, segLen + 0.07, P.goldDark, {
        rx: ang,
      });
      sbox(g, sx, y + 0.24, z, 0.085, 0.08, segLen + 0.07, "#a35c3e", {
        rx: ang,
      });
      if (i % 2 === 0) {
        sbox(g, sx, y + 0.44, z, 0.13, 0.88, 0.13, "#a84632");
        sbox(g, sx, y + 0.91, z, 0.22, 0.11, 0.22, P.gold);
      }
      if (i % 4 === 2) {
        sbox(g, sx, y + 0.86, z, 0.055, 0.46, 0.055, P.woodDark, {
          shadow: false,
        });
        bigLantern(ctx, sx, y + 0.6, z, 0.15, 0.27);
      }
    }
  }
  // 桥下石墩与木支架
  for (const bz of [4.65, -6.0]) {
    bx("#5c665f", 0, 0.2, bz, 5.2, 0.36, 1.05);
    bx("#788178", 0, 0.39, bz, 4.9, 0.08, 0.86);
  }
  for (const bz of [2.7, 0.1, -2.7]) {
    const y = bridgeY((ZF - bz) / (ZF - ZB));
    for (const sx of [-1.7, 1.7])
      sbox(g, sx, y * 0.5, bz, 0.17, y, 0.17, "#584537");
    sbox(g, 0, y * 0.54, bz, 3.8, 0.11, 0.14, "#6d5139");
  }
  // 桥头小牌坊
  for (const sx of [-2.85, 2.85]) {
    sbox(g, sx, 1.5, 5.25, 0.19, 2.92, 0.19, P.woodDark);
    sbox(g, sx, 0.18, 5.25, 0.5, 0.32, 0.5, P.stoneDark);
    sbox(g, sx, 2.86, 5.25, 0.33, 0.1, 0.33, P.goldDark);
    bigLantern(ctx, sx, 2.35, 5.47, 0.17, 0.3);
  }
  sbox(g, 0, 2.77, 5.25, 6.1, 0.21, 0.24, P.woodDark);
  sbox(g, 0, 2.55, 5.25, 5.8, 0.075, 0.15, P.goldDark);
  mroof(0, 5.25, 2.88, 6.8, 1.15, 0.45, ROOF_DARK);
  plaque(ctx, "归雁桥", 0, 2.4, 5.39, 1.95, 0.52, { bracket: 0.18 });
  // 河灯（小红莲灯漂在水面两侧）
  const lanterns = new T.Group();
  const lotusPink = new T.MeshStandardMaterial({
    color: 0xc56d72,
    emissive: 0x7b2925,
    emissiveIntensity: 0.3,
    roughness: 0.68,
  });
  const lotusGlow = new T.MeshBasicMaterial({ color: 0xffda8a, fog: false });
  const lightPositions = [];
  for (let i = 0; i < 30; i++) {
    let x = -15.3 + ((i * 17.43) % 30.6);
    let z = -7.5 + ((i * 7.71) % 12.7);
    if (Math.abs(x) < 3.1) x += Math.sign(x || 1) * 4.1;
    const lg = new T.Group();
    lg.position.set(x, 0.055, z);
    for (let k = 0; k < 5; k++) {
      const p = new T.Mesh(new T.SphereGeometry(1, 8, 5), lotusPink);
      const a = (k / 5) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.15, 0.045, Math.sin(a) * 0.15);
      p.scale.set(0.14, 0.035, 0.08);
      p.rotation.y = -a;
      lg.add(p);
    }
    const core = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), lotusGlow);
    core.position.y = 0.09;
    lg.add(core);
    lanterns.add(lg);
    lightPositions.push([x, z, 0.03 + (i % 5) * 0.012]);
    glow(ctx, x, 0.32, z, 1.12, 0xffb45a, 0.5);
  }
  g.add(lanterns);
  // 天灯
  const skyLamps = [];
  for (let i = 0; i < 14; i++) {
    const mat = new T.MeshBasicMaterial({
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.85,
      fog: false,
    });
    const s = ssphere(
      g,
      -9 + ((i * 4.73) % 18),
      8.5,
      -6.5 + ((i * 2.31) % 5),
      0.13,
      0.17,
      0.13,
      "#ffcf7d",
      {
        shadow: false,
        mat: {
          color: 0xffc36e,
          emissive: 0xff9d3f,
          emissiveIntensity: 1.0,
          transparent: true,
          opacity: 0.9,
        },
      },
    );
    s.userData.baseX = s.position.x;
    s.userData.phase = i * 0.71;
    s.userData.baseY = 3.8 + (i % 5) * 0.9;
    s.userData.z = s.position.z;
    skyLamps.push(s);
  }
  ctx.updaters.push((t) => {
    lanterns.children.forEach((lg, i) => {
      const [x, z, ph] = lightPositions[i];
      lg.position.x =
        x + Math.sin(t * 0.23 + i) * 0.22 + ((t * 0.035 + i) % 0.5) * -1.2;
      lg.position.z = z + Math.cos(t * 0.19 + i * 1.7) * 0.15;
      lg.position.y = 0.055 + Math.sin(t * 1.3 + i) * 0.016;
      lg.rotation.y = t * 0.18 + i;
    });
    skyLamps.forEach((m, i) => {
      const drift = (t * 0.085 + i * 0.173) % 1;
      m.position.y = m.userData.baseY + drift * 4.8;
      m.position.x = m.userData.baseX + Math.sin(t * 0.35 + i) * 0.35;
      m.material.opacity = 0.25 + 0.65 * Math.sin(Math.PI * drift);
    });
  });
  // 近岸垂柳与石栏
  tree(ctx, -11.7, 8.6, 4.8, { kind: "willow" });
  tree(ctx, 11.4, 8.9, 4.5, { kind: "willow" });
  tree(ctx, 14.8, 7.7, 3.5, { kind: "pine" });
  tree(ctx, -14.8, 8.3, 3.4, { kind: "pine" });
  railX(ctx, -9.0, -2.7, 7.22, 0.08, 0.51, P.stoneBlue);
  railX(ctx, 2.7, 9.0, 7.22, 0.08, 0.51, P.stoneBlue);
  for (const [sx, sz] of [
    [-8.6, 10.6],
    [-7.9, 10.75],
    [8.4, 11.2],
    [9.05, 11.05],
  ])
    smallCrate(ctx, sx, FY, sz, 0.56, "#5f5c4e");
}

// ── 11. 京城全图：城墙、御街与宫城 ─────────────────────────────────────────
// 十景仍在原来的入口里精描；这里是它们的“总图”：一圈可辨认的城垣，南门与
// 东西长街、成排不进入的铺面，和白虎街旁的靖王府、都水监与北河。

export const CAPITAL_CITY_PLACES = Object.freeze([
  { key: "street", name: "京城南门", x: 0, y: 7.3, z: 53.3 },
  { key: "inn", name: "南门客馆", x: 11.4, y: 4.9, z: 18.9 },
  { key: "tea", name: "长街茶楼", x: -11.4, y: 4.9, z: 11.5 },
  { key: "mansion", name: "听雁堂", x: -19.5, y: 5.3, z: -13.9 },
  { key: "archive", name: "都水监", x: 19.4, y: 4.6, z: -13.4 },
  { key: "gate", name: "宫门", x: 0, y: 6.5, z: -4.8 },
  { key: "hall", name: "金殿", x: 0, y: 7.8, z: -17.2 },
  { key: "dock", name: "北河官舫", x: -15.5, y: 3.2, z: -28.2 },
  { key: "sluice", name: "北河旧闸", x: 17.1, y: 1.0, z: -28.2 },
  { key: "bridge", name: "归雁桥", x: 7.2, y: 2.7, z: -28.3 },
]);

// 东西两坊与南门内街的烟火铺面：只做街景，不加入 CAPITAL_CITY_PLACES，
// 因而不会生成可点街匾、入口或任务按钮。坐标放在 EAST/WEST 的城墙内。
export const CAPITAL_CITY_HOUSES = Object.freeze([
  { x: -28.9, z: 19.0, floors: 3, sign: "悦来客栈" },
  { x: -28.9, z: 11.6, floors: 1, sign: "回春堂" },
  { x: -28.9, z: 4.2, floors: 2, sign: "德兴号" },
  { x: -28.9, z: -3.2, floors: 1, sign: "老周羊汤" },
  { x: -28.9, z: -10.6, floors: 1, sign: "顺发车行" },
  { x: -28.9, z: -18.0, floors: 2, sign: "宝华银楼" },
  { x: -36.3, z: 19.0, floors: 1, sign: "墨香阁" },
  { x: -36.3, z: 11.6, floors: 2, sign: "万盛米铺" },
  { x: -36.3, z: 4.2, floors: 2, sign: "聚丰茶庄" },
  { x: -36.3, z: -3.2, floors: 1, sign: "永和面馆" },
  { x: -36.3, z: -10.6, floors: 1, sign: "清心香铺" },
  { x: -36.3, z: -18.0, floors: 1, sign: "锦绣裁缝" },
  { x: 28.9, z: 19.0, floors: 3, sign: "松鹤楼" },
  { x: 28.9, z: 11.6, floors: 2, sign: "益寿堂" },
  { x: 28.9, z: 4.2, floors: 2, sign: "通宝钱号" },
  { x: 28.9, z: -3.2, floors: 1, sign: "墨缘斋" },
  { x: 28.9, z: -10.6, floors: 1, sign: "庆丰包子" },
  { x: 28.9, z: -18.0, floors: 2, sign: "金玉满堂" },
  { x: 36.3, z: 19.0, floors: 1, sign: "得月茶坊" },
  { x: 36.3, z: 11.6, floors: 2, sign: "宝盛银号" },
  { x: 36.3, z: 4.2, floors: 1, sign: "天成当铺" },
  { x: 36.3, z: -3.2, floors: 1, sign: "三味书屋" },
  { x: 36.3, z: -10.6, floors: 2, sign: "鸿运酒家" },
  { x: 36.3, z: -18.0, floors: 1, sign: "瑞福绸行" },
  { x: -36.3, z: 28.4, floors: 1, sign: "福源酱园" },
  { x: -28.9, z: 28.4, floors: 2, sign: "锦泰绸庄" },
  { x: -19.85, z: 28.4, floors: 2, sign: "长乐戏园" },
  { x: -11.4, z: 28.4, floors: 2, sign: "春风茶社" },
  { x: 11.4, z: 28.4, floors: 2, sign: "瑞和轩" },
  { x: 19.85, z: 28.4, floors: 2, sign: "大德通号" },
  { x: 28.9, z: 28.4, floors: 2, sign: "聚宝楼" },
  { x: 36.3, z: 28.4, floors: 1, sign: "东来顺号" },
]);

// 只供观看的街头行人：[横坐标 x, 一条纵向街巷的两端 z, 人物样式, 往返速度]。
// 他们各走一条错开的街线，按实际里程往返，不加入任何可点街匾或对话框。
export const CAPITAL_CITY_WALKERS = Object.freeze([
  [-2.25, 18.2, 3.6, 0, 0.095],
  [2.05, 14.8, -0.5, 1, 0.085],
  [-1.65, 8.6, 1.2, 2, 0.073],
  [2.65, 4.1, -1.9, 3, 0.09],
  [-2.4, 23.6, 31.1, 4, 0.084],
  [2.45, 24.6, 31.4, 5, 0.091],
  [0.45, 1.4, 20.4, 6, 0.074],
  [-3, 5.6, 19.5, 7, 0.081],
  [-24.8, -2.0, 19.8, 0, 0.1],
  [-23.6, 22.1, 31.2, 1, 0.088],
  [24.8, -1.0, 19.8, 2, 0.094],
  [23.6, 22.2, 31.2, 3, 0.085],
  [-24, -20.0, -7.8, 4, 0.07],
  [24.9, -20.0, -7.4, 5, 0.078],
  [-3.65, 0.2, 17.4, 6, 0.079],
  [1.4, 1.5, 21.0, 7, 0.087],
  [-24.2, -0.5, 18.9, 2, 0.073],
  [24.2, 0.1, 18.4, 0, 0.077],
  [-1.9, 33.0, 51.3, 4, 0.092],
  [2.6, 32.1, 52.2, 5, 0.085],
  [0.3, 36.0, 50.8, 6, 0.072],
  [-2.8, 35.4, 48.0, 7, 0.088],
  [1.4, 34.4, 49.0, 0, 0.078],
  [-0.8, 40.0, 52.0, 1, 0.095],
  [-40.4, -18.6, 47.0, 2, 0.1],
  [-41, -15.8, 45.2, 3, 0.083],
  [-47.9, 0.8, 30.6, 4, 0.092],
  [-33, 2.0, 42.2, 5, 0.078],
  [40.4, -18.0, 46.8, 6, 0.094],
  [41, -15.2, 44.8, 7, 0.081],
  [39.8, 0.4, 31.0, 0, 0.1],
  [47.4, 3.2, 43.2, 1, 0.076],
  [-48.55, -14.5, 27.0, 2, 0.08],
  [-61.85, 3.2, 44.0, 3, 0.088],
  [48.05, -14.0, 26.5, 4, 0.083],
  [54.65, 4.0, 44.5, 5, 0.077],
  [-1, 4.0, 20.8, 2, 0.071],
  [3.3, 1.8, 19.2, 3, 0.083],
  [-32.4, 15.0, 39.0, 6, 0.091],
  [32.9, 14.2, 40.2, 7, 0.079],
]);

// 再往城外铺开的东西外坊和南门内街：十六种不同的民居 / 铺面 / 楼阁。
// 每户只以样式编号存位置，由 cityOuterHouse 合批绘制，绝不进入 CAPITAL_CITY_PLACES。
export const CAPITAL_OUTER_HOUSE_STYLES = Object.freeze([
  {
    name: "青瓦小户",
    w: 4.7,
    d: 2.7,
    floors: 1,
    wall: "#e5d6b5",
    roof: ROOF_GREEN,
    rise: 0.72,
    ow: 1.0,
    od: 0.95,
  },
  {
    name: "青瓦二层楼",
    w: 5.0,
    d: 2.9,
    floors: 2,
    wall: "#dfcfac",
    roof: ROOF_GREEN,
    rise: 0.82,
    ow: 1.06,
    od: 0.96,
    balcony: true,
  },
  {
    name: "蓝瓦临街铺",
    w: 5.3,
    d: 3.0,
    floors: 1,
    wall: "#e5d4b0",
    roof: ROOF_BLUE,
    rise: 0.78,
    ow: 1.08,
    od: 1.0,
    awning: "#8b5139",
    banner: "#b7583d",
  },
  {
    name: "红柱双层酒楼",
    w: 5.1,
    d: 3.0,
    floors: 2,
    wall: "#d9c09c",
    roof: ROOF_WARM,
    rise: 0.92,
    ow: 1.12,
    od: 1.0,
    balcony: true,
    awning: "#9a6d3a",
  },
  {
    name: "三层绿瓦楼",
    w: 4.85,
    d: 2.9,
    floors: 3,
    wall: "#ddd0ad",
    roof: ROOF_GREEN,
    rise: 0.86,
    ow: 1.02,
    od: 0.95,
    balcony: true,
    banner: "#3f6576",
  },
  {
    name: "白墙黛瓦居",
    w: 4.65,
    d: 2.7,
    floors: 1,
    wall: "#eee4cc",
    roof: ROOF_DARK,
    rise: 0.68,
    ow: 0.98,
    od: 0.9,
  },
  {
    name: "绿瓦药铺",
    w: 5.15,
    d: 3.0,
    floors: 2,
    wall: "#dbceac",
    roof: ROOF_GREEN,
    rise: 0.82,
    ow: 1.04,
    od: 0.98,
    awning: "#486761",
    banner: "#d5a653",
  },
  {
    name: "蓝瓦书楼",
    w: 4.95,
    d: 3.0,
    floors: 3,
    wall: "#e9dec1",
    roof: ROOF_BLUE,
    rise: 0.88,
    ow: 1.1,
    od: 1.0,
    balcony: true,
    stone: true,
    tallWindows: true,
  },
  {
    name: "暖瓦客栈",
    w: 5.05,
    d: 3.1,
    floors: 3,
    wall: "#dcc7a3",
    roof: ROOF_WARM,
    rise: 0.9,
    ow: 1.0,
    od: 0.98,
    balcony: true,
    banner: "#b7583d",
  },
  {
    name: "蓝瓦绸缎庄",
    w: 5.25,
    d: 3.0,
    floors: 2,
    wall: "#e2d1ad",
    roof: ROOF_BLUE,
    rise: 0.86,
    ow: 1.1,
    od: 1.0,
    awning: "#6c4f52",
  },
  {
    name: "青瓦钱号",
    w: 5.0,
    d: 2.9,
    floors: 2,
    wall: "#d8c4a1",
    roof: ROOF_GREEN,
    rise: 0.82,
    ow: 1.04,
    od: 0.95,
    stone: true,
    awning: "#3f4e57",
  },
  {
    name: "灰瓦货栈",
    w: 5.5,
    d: 3.2,
    floors: 1,
    wall: "#cab798",
    roof: ROOF_DARK,
    rise: 0.6,
    ow: 1.04,
    od: 1.0,
  },
  {
    name: "青瓦小雅楼",
    w: 4.75,
    d: 2.75,
    floors: 2,
    wall: "#e5d7b8",
    roof: ROOF_GREEN,
    rise: 0.8,
    ow: 1.0,
    od: 0.92,
    balcony: true,
  },
  {
    name: "暖瓦重檐阁",
    w: 4.75,
    d: 2.85,
    floors: 3,
    wall: "#e1cda9",
    roof: ROOF_WARM,
    rise: 0.96,
    ow: 1.22,
    od: 1.12,
    balcony: true,
    stacked: true,
  },
  {
    name: "金脊红楼",
    w: 4.8,
    d: 2.85,
    floors: 2,
    wall: "#a54c37",
    roof: ROOF_GOLD,
    rise: 1.0,
    ow: 1.22,
    od: 1.08,
    balcony: true,
    timber: "#6e3024",
    tallWindows: true,
  },
  {
    name: "蓝瓦四层望楼",
    w: 4.45,
    d: 2.85,
    floors: 4,
    wall: "#d9c8a9",
    roof: ROOF_BLUE,
    rise: 0.76,
    ow: 1.0,
    od: 0.92,
    balcony: true,
    stacked: true,
    stone: true,
  },
]);

function makeOuterHouses() {
  const cols = [44.4, 51.5, 58.6, 65.7, 72.4];
  const rows = [-19.0, -11.6, -4.2, 3.2, 10.6, 18.0, 25.4, 33.0, 40.3, 47.6];
  const houses = [];
  for (const sx of [-1, 1])
    for (let ci = 0; ci < cols.length; ci++)
      for (let ri = 0; ri < rows.length; ri++) {
        if (sx < 0 && (ci === 1 || ci === 2) && ri >= 2 && ri <= 4) continue; // 大相国寺
        if (sx > 0 && (ci === 2 || ci === 3) && (ri === 4 || ri === 5))
          continue; // 青竹苑
        if (sx > 0 && ci === 4 && ri === 6) continue; // 望京楼
        if (sx < 0 && ci === 0 && ri === 5) continue; // 钟鼓楼
        if (sx > 0 && ci === 0 && ri === 1) continue; // 文昌阁
        houses.push({
          x: sx * cols[ci],
          z: rows[ri],
          style:
            (ci * 5 + ri * 3 + (sx > 0 ? 9 : 0)) %
            CAPITAL_OUTER_HOUSE_STYLES.length,
        });
      }
  for (const sx of [-1, 1])
    for (const x of [11.4, 19.85, 28.9, 36.3])
      for (const [ri, z] of [34.25, 40.9, 47.6].entries()) {
        if (sx < 0 && (x === 19.85 || x === 11.4) && ri === 1) continue; // 忠孝祠
        houses.push({
          x: sx * x,
          z,
          style:
            (ri * 5 + Math.round(x) + (sx > 0 ? 7 : 0)) %
            CAPITAL_OUTER_HOUSE_STYLES.length,
        });
      }
  return houses;
}
export const CAPITAL_OUTER_HOUSES = Object.freeze(makeOuterHouses());

export const CAPITAL_OUTER_TOWERS = Object.freeze([
  {
    name: "望京楼",
    x: 72.4,
    z: 25.4,
    w: 4.8,
    d: 4.0,
    levels: 5,
    roof: ROOF_BLUE,
    wall: "#d8c9aa",
  },
  {
    name: "钟鼓楼",
    x: -44.4,
    z: 18.0,
    w: 4.8,
    d: 4.0,
    levels: 5,
    roof: ROOF_GREEN,
    wall: "#b56147",
  },
  {
    name: "文昌阁",
    x: 44.4,
    z: -11.6,
    w: 4.2,
    d: 3.8,
    levels: 4,
    roof: ROOF_GOLD,
    wall: "#a14f3c",
  },
]);

export const CAPITAL_OUTER_LANDMARKS = Object.freeze([
  { kind: "temple", name: "大相国寺", x: -54.95, z: 2.6 },
  { kind: "garden", name: "青竹苑", x: 62.1, z: 14.3 },
  { kind: "ancestor", name: "忠孝祠", x: -15.6, z: 40.3 },
  ...CAPITAL_OUTER_TOWERS.map((tower) => ({
    kind: "tower",
    name: tower.name,
    x: tower.x,
    z: tower.z,
  })),
]);

function cityWallX(ctx, x0, x1, z) {
  const cx = (x0 + x1) / 2,
    len = x1 - x0;
  bx("#7e7463", cx, 0.27, z, len + 0.1, 0.54, 1.62);
  bx("#978c76", cx, 1.35, z, len, 2.16, 1.27);
  bx("#b6a98f", cx, 2.49, z, len + 0.08, 0.18, 1.47);
  for (let x = x0 + 0.55; x < x1 - 0.25; x += 1.28)
    bx("#a79b82", x, 2.76, z, 0.58, 0.36, 0.56);
  for (let x = x0 + 1.5; x < x1 - 1; x += 3.4)
    bx("#8d826d", x, 1.0, z + 0.66, 0.54, 0.62, 0.045);
}

function cityWallZ(ctx, z0, z1, x) {
  const cz = (z0 + z1) / 2,
    len = z1 - z0;
  bx("#7e7463", x, 0.27, cz, 1.62, 0.54, len + 0.1);
  bx("#978c76", x, 1.35, cz, 1.27, 2.16, len);
  bx("#b6a98f", x, 2.49, cz, 1.47, 0.18, len + 0.08);
  for (let z = z0 + 0.55; z < z1 - 0.25; z += 1.28)
    bx("#a79b82", x, 2.76, z, 0.56, 0.36, 0.58);
  for (let z = z0 + 1.7; z < z1 - 1; z += 3.4)
    bx("#8d826d", x + 0.66, 1.0, z, 0.045, 0.62, 0.54);
}

function cityLamp(ctx, x, z) {
  const g = ctx.stage;
  sbox(g, x, FY + 0.17, z, 0.52, 0.3, 0.52, P.stoneDark);
  sbox(g, x, FY + 1.17, z, 0.15, 1.7, 0.15, P.stone);
  sbox(g, x, FY + 2.02, z, 0.4, 0.08, 0.4, P.goldDark);
  sbox(g, x, FY + 2.22, z, 0.3, 0.32, 0.3, "#f6ba65", { shadow: false });
  sbox(g, x, FY + 2.45, z, 0.43, 0.1, 0.43, P.woodDark);
  glow(ctx, x, FY + 2.22, z, 1.1, 0xffb45a, 0.45);
}

function cityStall(ctx, x, z, color) {
  const g = ctx.stage;
  sbox(g, x, 1.28, z, 2.0, 0.08, 1.34, P.woodLight);
  for (const dx of [-0.85, 0.85]) {
    for (const dz of [-0.51, 0.51]) {
      const top = 2.15 - Math.tan(0.18) * (dz + 0.2);
      sbox(g, x + dx, top / 2, z + dz, 0.075, top, 0.075, P.woodDark);
    }
  }
  sbox(g, x, 2.15, z - 0.2, 2.38, 0.07, 1.65, color, { rx: 0.18 });
  for (let k = 0; k < 4; k++)
    sbox(
      g,
      x - 0.69 + k * 0.46,
      1.37,
      z + 0.05,
      0.3,
      0.16,
      0.28,
      k % 2 ? "#d9c19a" : "#a85f43",
    );
  sbox(g, x + 1.23, 1.2, z - 0.18, 0.075, 2.4, 0.075, P.woodDark);
  bx(P.woodDark, x + 1.23, 2.31, z - 0.07, 0.4, 0.07, 0.3);
  bannerStrip(ctx, x + 1.23, 2.04, z + 0.04, 0.34, 0.5, color);
}

function cityGateTower(ctx, x, z, width, name, roof = ROOF_GOLD) {
  const g = ctx.stage;
  const gy = 3.32;
  bx("#827765", x, 1.59, z, width, 3.18, 1.82);
  bx("#b4a68c", x, 3.25, z, width + 0.48, 0.18, 2.04);
  bx("#241d18", x, 1.35, z + 0.925, Math.min(3.2, width * 0.43), 2.55, 0.11);
  bx("#a6967d", x, 1.43, z + 0.96, 0.65, 2.76, 0.18);
  const leaf = Math.min(1.36, width * 0.175);
  for (const sx of [-1, 1]) {
    bx(
      P.redDark,
      x + sx * (leaf / 2 + 0.04),
      1.34,
      z + 1.005,
      leaf,
      2.35,
      0.07,
    );
    bx(
      P.red,
      x + sx * (leaf / 2 + 0.04),
      1.34,
      z + 1.055,
      leaf - 0.13,
      2.12,
      0.045,
    );
    bx(P.gold, x + sx * (leaf / 2 + 0.04), 1.34, z + 1.086, 0.06, 2.1, 0.03);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 2; c++)
        ssphere(
          g,
          x + sx * (leaf / 2 - 0.27 + c * 0.4 + 0.04),
          0.58 + r * 0.5,
          z + 1.115,
          0.048,
          0.048,
          0.032,
          P.gold,
          { shadow: false, ws: 8, hs: 5 },
        );
  }
  bx("#b09c7e", x, gy + 0.7, z, width * 0.77, 1.4, 1.46);
  for (const dx of [-0.34, -0.17, 0, 0.17, 0.34]) {
    scyl(g, x + width * dx, gy + 0.72, z + 0.75, 0.125, 0.15, 1.4, P.red, {
      radial: 8,
    });
  }
  for (const dx of [-0.28, -0.09, 0.09, 0.28])
    latticeWindow(ctx, x + width * dx, gy + 0.8, z + 0.73, width * 0.11, 0.56, {
      cols: 3,
      rows: 2,
    });
  mroof(x, z, gy + 1.45, width + 1.25, 3.25, 0.95, roof);
  bx(P.redDark, x, gy + 2.28, z - 0.12, width * 0.52, 0.55, 1.45);
  mroof(x, z - 0.12, gy + 2.52, width * 0.65, 2.35, 0.83, roof);
  ssphere(g, x, gy + 3.63, z - 0.12, 0.17, 0.19, 0.17, P.gold);
  plaque(
    ctx,
    name,
    x,
    gy + 0.79,
    z + 0.805,
    Math.min(3.3, width * 0.42),
    0.55,
    {
      bracket: 0.42,
      bg: "#482b1f",
    },
  );
  for (const sx of [-1, 1])
    bigLantern(ctx, x + sx * width * 0.34, gy + 0.5, z + 0.92, 0.17, 0.29);
  return gy;
}

function cityWatchTower(ctx, x, z, roof = ROOF_BLUE) {
  const g = ctx.stage;
  bx("#857d6d", x, 0.58, z, 3.2, 1.16, 2.8);
  bx("#90856f", x, 3.35, z, 3.1, 4.4, 2.7);
  bx("#b3a58b", x, 5.6, z, 3.35, 0.18, 3.0);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      sbox(g, x + sx * 1.2, 6.02, z + sz * 0.92, 0.45, 0.5, 0.45, "#a69980");
  bx(P.redDark, x, 6.28, z, 2.12, 0.9, 1.65);
  for (const dx of [-0.78, -0.26, 0.26, 0.78])
    scyl(g, x + dx, 6.37, z + 0.75, 0.09, 0.11, 0.9, P.red, { radial: 7 });
  mroof(x, z, 6.88, 3.6, 2.8, 0.9, roof);
  bigLantern(ctx, x - 0.93, 6.25, z + 0.8, 0.11, 0.22);
  bigLantern(ctx, x + 0.93, 6.25, z + 0.8, 0.11, 0.22);
  glow(ctx, x, 7.2, z, 1.6, 0xffb45a, 0.3);
}

function cityHallBlock(
  ctx,
  x,
  z,
  w,
  d,
  roof = ROOF_GREEN,
  name = null,
  wall = P.redDark,
) {
  const g = ctx.stage;
  bx("#b7a78c", x, FY + 0.16, z, w + 0.75, 0.32, d + 0.75);
  bx(wall, x, FY + 0.34 + 0.8, z, w, 1.6, d);
  for (const sx of [-0.36, -0.18, 0, 0.18, 0.36])
    scyl(g, x + w * sx, FY + 1.12, z + d / 2 + 0.09, 0.125, 0.15, 1.75, P.red, {
      radial: 8,
    });
  for (const sx of [-0.27, -0.09, 0.09, 0.27])
    sbox(
      g,
      x + w * sx,
      FY + 1.05,
      z + d / 2 + 0.05,
      w * 0.115,
      0.72,
      0.05,
      "#efc978",
      {
        shadow: false,
      },
    );
  mroof(x, z, FY + 2.1, w + 1.08, d + 1.05, 0.95, roof);
  if (name)
    plaque(
      ctx,
      name,
      x,
      FY + 1.95,
      z + d / 2 + 0.12,
      Math.min(w * 0.55, 2.25),
      0.48,
      { bracket: 0.4 },
    );
  return g;
}

function cityTree(ctx, x, z, h, kind) {
  tree(ctx, x, z, h, { kind });
}

function cityMoonBridge(ctx, x) {
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const z = -31.0 + t * 5.5;
    const y = 0.18 + Math.sin(t * Math.PI) * 0.78;
    bx(P.marble, x, y, z, 1.55, 0.18, 0.92);
    bx(P.marbleShade, x, y - 0.12, z, 1.73, 0.14, 0.96);
    for (const sx of [-1, 1])
      sbox(
        ctx.stage,
        x + sx * 0.78,
        y + 0.26,
        z,
        0.075,
        0.42,
        0.075,
        P.marbleLight,
      );
  }
  for (const sx of [-1, 1]) {
    sbox(
      ctx.stage,
      x + sx * 0.85,
      0.66,
      -25.62,
      1.0,
      0.28,
      0.26,
      P.marbleShade,
    );
    sbox(
      ctx.stage,
      x + sx * 0.85,
      0.66,
      -30.96,
      1.0,
      0.28,
      0.26,
      P.marbleShade,
    );
    bigLantern(ctx, x + sx * 0.88, 1.16, -25.6, 0.12, 0.22);
    bigLantern(ctx, x + sx * 0.88, 1.16, -30.98, 0.12, 0.22);
  }
}

function cityWardWindow(x, y, z, w, h, lit = true) {
  bx(P.woodDark, x, y, z, w + 0.1, h + 0.1, 0.055);
  bx(lit ? "#f4ce7e" : "#66513d", x, y, z + 0.036, w, h, 0.036);
  for (const sx of [-1, 1])
    bx(P.woodDark, x + (sx * w) / 4, y, z + 0.07, 0.035, h, 0.024);
  for (const sy of [-1, 1])
    bx(P.woodDark, x, y + (sy * h) / 4, z + 0.07, w, 0.03, 0.024);
}

function cityWardHouse(ctx, x, z, o = {}) {
  const g = ctx.stage;
  const w = o.w ?? 5.8;
  const d = o.d ?? 3.1;
  const floors = o.floors ?? 1;
  const roof = o.roof ?? ROOF_GREEN;
  const wall = o.wall ?? "#e0d0ae";
  const timber = P.woodDark;
  bx(P.stoneDark, x, FY + 0.13, z, w + 0.28, 0.26, d + 0.28);
  bx(P.stoneLight, x, FY + 0.25, z, w + 0.1, 0.08, d + 0.1);
  let y = FY + 0.29;
  const fh = 1.43;
  for (let f = 0; f < floors; f++) {
    bx(wall, x, y + fh / 2, z, w, fh, d);
    bx(timber, x, y + 0.07, z, w + 0.03, 0.12, d + 0.03);
    bx(timber, x, y + fh - 0.06, z, w + 0.05, 0.12, d + 0.05);
    for (const side of [-1, 1]) {
      bx(
        timber,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z + d / 2 + 0.01,
        0.16,
        fh,
        0.09,
      );
      bx(
        timber,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z - d / 2 - 0.01,
        0.16,
        fh,
        0.09,
      );
    }
    if (f === 0) {
      bx(timber, x, y + 0.7, z + d / 2 + 0.045, w * 0.25, 1.1, 0.06);
      bx(P.woodLight, x, y + 0.69, z + d / 2 + 0.08, w * 0.19, 0.96, 0.035);
      bx("#4e3022", x, y + 0.69, z + d / 2 + 0.103, 0.035, 0.94, 0.022);
      for (const dx of [-0.15, 0.15])
        for (const dy of [-0.17, 0.17])
          bx(
            P.gold,
            x + dx * w,
            y + 0.69 + dy,
            z + d / 2 + 0.107,
            0.05,
            0.05,
            0.02,
          );
      for (const side of [-1, 1])
        cityWardWindow(
          x + side * w * 0.31,
          y + 0.91,
          z + d / 2 + 0.045,
          w * 0.2,
          0.66,
        );
      bx(P.stoneLight, x, FY + 0.085, z + d / 2 + 0.3, w * 0.33, 0.15, 0.4);
    } else {
      bx(timber, x, y + 0.17, z + d / 2 + 0.35, w * 0.9, 0.08, 0.48);
      for (let k = 0; k <= 8; k++)
        bx(
          timber,
          x - w * 0.42 + (k * w * 0.84) / 8,
          y + 0.38,
          z + d / 2 + 0.56,
          0.06,
          0.42,
          0.06,
        );
      bx(timber, x, y + 0.58, z + d / 2 + 0.57, w * 0.9, 0.055, 0.06);
      for (const side of [-1, 1])
        cityWardWindow(
          x + side * w * 0.26,
          y + 0.95,
          z + d / 2 + 0.045,
          w * 0.25,
          0.62,
        );
    }
    y += fh;
    if (f < floors - 1) mroof(x, z, y - 0.07, w + 0.76, d + 0.68, 0.26, roof);
  }
  if (o.awning) {
    const awningY = FY + 0.29 + 1.34;
    sbox(g, x, awningY, z + d / 2 + 0.42, w * 0.73, 0.075, 0.62, o.awning, {
      rx: 0.15,
    });
    sbox(
      g,
      x,
      awningY - 0.05,
      z + d / 2 + 0.715,
      w * 0.73,
      0.05,
      0.07,
      P.gold,
      {
        shadow: false,
      },
    );
  }
  const rise = o.rise ?? 0.84;
  mroof(x, z, y - 0.06, w + 1.03, d + 0.99, rise, roof);
  bx(P.goldDark, x, y + rise + 0.06, z, 0.14, 0.16, 0.48);
  if (o.sign)
    plaque(
      ctx,
      o.sign,
      x,
      y - 0.46,
      z + d / 2 + 0.17,
      Math.min(w * 0.6, 2.03),
      0.43,
      {
        bracket: 0.48,
        bg: o.signBg || "#4a3024",
        w: 512,
        h: 160,
      },
    );
  if (o.lampCount) {
    lamp(ctx, x - w * 0.32, y - 1.02, z + d / 2 + 0.44, { scale: 0.76 });
    if (o.lampCount > 1)
      lamp(ctx, x + w * 0.32, y - 1.02, z + d / 2 + 0.44, { scale: 0.76 });
  }
  if (o.banner) {
    bx(P.woodDark, x + w * 0.43, y - 0.14, z + d / 2 + 0.3, 0.06, 1.16, 0.06);
    bannerStrip(
      ctx,
      x + w * 0.43,
      y - 0.22,
      z + d / 2 + 0.32,
      0.27,
      0.57,
      o.banner,
      {
        motif: true,
      },
    );
  }
}

function cityOuterHouse(ctx, x, z, style) {
  const g = ctx.stage;
  const w = style.w,
    d = style.d,
    floors = style.floors;
  const wall = style.wall,
    roof = style.roof,
    timber = style.timber || P.woodDark;
  const fh = 1.36;
  bx("#948973", x, FY + 0.11, z, w + 0.24, 0.22, d + 0.24);
  bx(P.stoneLight, x, FY + 0.21, z, w + 0.08, 0.055, d + 0.08);
  let y = FY + 0.24;
  for (let f = 0; f < floors; f++) {
    bx(wall, x, y + fh / 2, z, w, fh, d);
    bx(timber, x, y + 0.06, z, w + 0.04, 0.11, d + 0.04);
    bx(timber, x, y + fh - 0.06, z, w + 0.05, 0.12, d + 0.05);
    for (const side of [-1, 1]) {
      bx(
        timber,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z + d / 2 + 0.01,
        0.15,
        fh,
        0.08,
      );
      bx(
        timber,
        x + side * (w / 2 - 0.06),
        y + fh / 2,
        z - d / 2 - 0.01,
        0.15,
        fh,
        0.08,
      );
    }
    if (style.stone && f === 0)
      bx(P.stoneLight, x, y + 0.3, z + d / 2 + 0.036, w * 0.96, 0.52, 0.046);
    if (f === 0) {
      bx(timber, x, y + 0.72, z + d / 2 + 0.045, w * 0.25, 1.08, 0.06);
      bx(P.woodLight, x, y + 0.7, z + d / 2 + 0.08, w * 0.19, 0.92, 0.035);
      bx("#4e3022", x, y + 0.7, z + d / 2 + 0.103, 0.035, 0.9, 0.022);
      for (const side of [-1, 1])
        cityWardWindow(
          x + side * w * 0.315,
          y + 0.9,
          z + d / 2 + 0.045,
          w * 0.19,
          style.tallWindows ? 0.74 : 0.64,
        );
      bx(P.stoneLight, x, FY + 0.08, z + d / 2 + 0.27, w * 0.32, 0.14, 0.38);
    } else {
      if (style.balcony) {
        bx(timber, x, y + 0.16, z + d / 2 + 0.32, w * 0.88, 0.075, 0.44);
        for (let k = 0; k <= 7; k++)
          bx(
            timber,
            x - w * 0.41 + (k * w * 0.82) / 7,
            y + 0.35,
            z + d / 2 + 0.52,
            0.055,
            0.4,
            0.055,
          );
        bx(timber, x, y + 0.54, z + d / 2 + 0.52, w * 0.88, 0.05, 0.055);
      }
      for (const side of [-1, 1])
        cityWardWindow(
          x + side * w * 0.27,
          y + 0.89,
          z + d / 2 + 0.045,
          w * 0.22,
          style.tallWindows ? 0.8 : 0.62,
        );
    }
    y += fh;
    if (style.stacked && f < floors - 1)
      mroof(
        x,
        z,
        y - 0.05,
        w + style.ow,
        d + style.od,
        style.rise * 0.36,
        roof,
      );
  }
  if (style.awning) {
    const awningY = FY + 0.24 + 1.27;
    sbox(g, x, awningY, z + d / 2 + 0.4, w * 0.69, 0.07, 0.59, style.awning, {
      rx: 0.14,
    });
    sbox(
      g,
      x,
      awningY - 0.045,
      z + d / 2 + 0.685,
      w * 0.69,
      0.045,
      0.065,
      P.gold,
      {
        shadow: false,
      },
    );
  }
  mroof(x, z, y - 0.06, w + style.ow, d + style.od, style.rise, roof);
  bx(P.goldDark, x, y + style.rise + 0.05, z, 0.12, 0.15, 0.38);
  lamp(ctx, x - w * 0.3, y - 1.0, z + d / 2 + 0.4, { scale: 0.7 });
  if (style.banner) {
    bx(timber, x + w * 0.42, y - 0.15, z + d / 2 + 0.27, 0.055, 1.15, 0.055);
    bannerStrip(
      ctx,
      x + w * 0.42,
      y - 0.23,
      z + d / 2 + 0.29,
      0.26,
      0.55,
      style.banner,
      {
        motif: true,
      },
    );
  }
}

function cityHighTower(ctx, tower) {
  const g = ctx.stage;
  const { x, z, w, d, levels, roof, wall, name } = tower;
  bx("#8b806c", x, FY + 0.16, z, w + 1.0, 0.32, d + 1.0);
  bx(P.marbleShade, x, FY + 0.4, z, w + 0.65, 0.16, d + 0.65);
  let y = FY + 0.49;
  let cw = w,
    cd = d;
  for (let i = 0; i < levels; i++) {
    const fh = 1.26;
    bx(wall, x, y + fh / 2, z, cw, fh, cd);
    bx(P.woodDark, x, y + 0.07, z, cw + 0.04, 0.11, cd + 0.04);
    bx(P.woodDark, x, y + fh - 0.06, z, cw + 0.05, 0.12, cd + 0.05);
    for (const sx of [-1, 1]) {
      scyl(
        g,
        x + sx * (cw / 2 - 0.08),
        y + fh / 2,
        z + cd / 2 + 0.04,
        0.1,
        0.14,
        fh,
        P.red,
        {
          radial: 8,
        },
      );
      scyl(
        g,
        x + sx * (cw / 2 - 0.08),
        y + fh / 2,
        z - cd / 2 - 0.04,
        0.1,
        0.14,
        fh,
        P.red,
        {
          radial: 8,
        },
      );
    }
    if (i === 0) {
      bx(P.woodDark, x, y + 0.63, z + cd / 2 + 0.045, cw * 0.23, 1.0, 0.06);
      bx(P.redDark, x, y + 0.61, z + cd / 2 + 0.08, cw * 0.17, 0.86, 0.035);
      bx(P.gold, x, y + 0.61, z + cd / 2 + 0.104, 0.04, 0.82, 0.022);
    }
    for (const sx of [-1, 1])
      cityWardWindow(
        x + sx * cw * 0.21,
        y + fh * 0.56,
        z + cd / 2 + 0.055,
        cw * 0.17,
        fh * 0.43,
      );
    if (i < levels - 1) {
      mroof(x, z, y + fh - 0.03, cw + 1.08, cd + 1.0, 0.5, roof);
      y += fh + 0.36;
      cw *= 0.86;
      cd *= 0.86;
    } else y += fh;
  }
  mroof(x, z, y - 0.05, cw + 1.25, cd + 1.15, 0.9, roof);
  scyl(g, x, y + 0.88, z, 0.1, 0.16, 0.3, P.gold, { radial: 8 });
  ssphere(g, x, y + 1.09, z, 0.18, 0.2, 0.18, P.gold);
  plaque(
    ctx,
    name,
    x,
    name === "千佛塔" || name === "望京楼" ? y - 0.65 : FY + 1.62,
    z + (name === "千佛塔" || name === "望京楼" ? cd : d) / 2 + 0.185,
    Math.min(w * 0.66, 2.45),
    0.43,
    { bracket: 0.36 },
  );
  for (const sx of [-1, 1])
    bigLantern(ctx, x + sx * w * 0.37, FY + 1.48, z + d / 2 + 0.2, 0.15, 0.26);
  glow(ctx, x, y + 0.95, z, 2.4, 0xffb45a, 0.3);
}

function cityShrineGate(ctx, x, z, width, name, roof) {
  const g = ctx.stage;
  bx(P.stoneDark, x, FY + 0.12, z, width + 0.5, 0.24, 1.15);
  bx(P.redDark, x, FY + 0.95, z, width, 1.62, 0.5);
  bx("#261d18", x, FY + 0.87, z + 0.265, width * 0.38, 1.5, 0.055);
  for (const sx of [-1, 1]) {
    bx(
      P.red,
      x + sx * width * 0.13,
      FY + 0.87,
      z + 0.3,
      width * 0.13,
      1.34,
      0.045,
    );
    bx(P.gold, x + sx * width * 0.13, FY + 0.87, z + 0.326, 0.045, 1.3, 0.022);
  }
  for (const sx of [-1, 1])
    scyl(
      g,
      x + sx * width * 0.39,
      FY + 1.03,
      z + 0.27,
      0.11,
      0.14,
      1.6,
      P.red,
      {
        radial: 8,
      },
    );
  bx(P.woodDark, x, FY + 1.76, z, width + 0.34, 0.13, 0.74);
  mroof(x, z, FY + 1.82, width + 1.25, 2.05, 0.76, roof);
  plaque(ctx, name, x, FY + 1.88, z + 0.39, Math.min(width * 0.62, 2.8), 0.47, {
    bracket: 0.68,
  });
  for (const sx of [-1, 1])
    bigLantern(ctx, x + sx * width * 0.4, FY + 1.52, z + 0.36, 0.13, 0.25);
  return g;
}

function cityShrineHall(ctx, x, z, w, d, roof, name, doubleRoof = true) {
  const g = ctx.stage;
  bx(P.marbleShade, x, FY + 0.19, z, w + 1.25, 0.38, d + 1.25);
  bx(P.marble, x, FY + 0.42, z, w + 0.95, 0.1, d + 0.95);
  stepsBlock(
    ctx,
    x,
    z + d / 2 + 0.6,
    Math.min(4.4, w * 0.43),
    4,
    0.13,
    0.27,
    P.marble,
    FY,
  );
  bx(P.redDark, x, FY + 1.5, z, w, 2.08, d);
  for (const fx of [-0.45, -0.3, -0.15, 0.15, 0.3, 0.45]) {
    scyl(g, x + w * fx, FY + 1.51, z + d / 2 + 0.07, 0.12, 0.16, 2.2, P.red, {
      radial: 8,
    });
    scyl(g, x + w * fx, FY + 2.55, z + d / 2 + 0.07, 0.2, 0.18, 0.1, P.gold, {
      radial: 8,
    });
  }
  for (const sx of [-1, 1])
    cityWardWindow(
      x + sx * w * 0.23,
      FY + 1.43,
      z + d / 2 + 0.045,
      w * 0.17,
      0.8,
    );
  bx(P.goldDark, x, FY + 2.66, z, w + 1.15, 0.16, d + 1.1);
  mroof(x, z, FY + 2.18, w + 1.7, d + 1.45, 1.0, roof);
  if (doubleRoof) {
    bx(P.redDark, x, FY + 3.07, z, w * 0.57, 0.61, d * 0.5);
    mroof(x, z, FY + 3.34, w * 0.84, d * 0.75, 0.82, roof);
    ssphere(g, x, FY + 4.18, z, 0.16, 0.2, 0.16, P.gold);
    scyl(g, x, FY + 4.04, z, 0.09, 0.14, 0.27, P.gold, { radial: 8 });
  } else {
    ssphere(g, x, FY + 3.15, z, 0.16, 0.2, 0.16, P.gold);
    scyl(g, x, FY + 3.02, z, 0.09, 0.14, 0.27, P.gold, { radial: 8 });
  }
  plaque(
    ctx,
    name,
    x,
    FY + (doubleRoof ? 2.86 : 2.48),
    z + d / 2 + 0.17,
    Math.min(w * 0.46, 2.8),
    0.5,
    { bracket: 0.5 },
  );
  for (const sx of [-1, 1])
    bigLantern(ctx, x + sx * w * 0.4, FY + 1.94, z + d / 2 + 0.17, 0.17, 0.3);
  return g;
}

function cityCenser(ctx, x, z) {
  const g = ctx.stage;
  scyl(g, x, FY + 0.65, z, 0.38, 0.46, 0.32, "#726848", { radial: 12 });
  scyl(g, x, FY + 0.87, z, 0.46, 0.4, 0.18, "#95875c", { radial: 12 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      scyl(
        g,
        x + sx * 0.27,
        FY + 0.24,
        z + sz * 0.2,
        0.055,
        0.07,
        0.48,
        "#675c44",
        {
          radial: 6,
        },
      );
  for (const sx of [-1, 1])
    scyl(g, x + sx * 0.39, FY + 1.04, z, 0.07, 0.08, 0.22, "#95875c", {
      radial: 6,
    });
  glow(ctx, x, FY + 0.92, z, 1.3, 0xffb45a, 0.38);
}

function cityBamboo(ctx, x, z, h, tone = 0) {
  const g = ctx.stage;
  const stem = tone % 2 ? "#6d8c51" : "#7c9b5c";
  scyl(g, x, FY + h / 2, z, 0.04, 0.072, h, stem, { radial: 5 });
  for (let j = 0; j < 5; j++) {
    const a = tone * 1.37 + j * 1.1 + x * 0.7 + z * 0.4;
    const yy = FY + h * (0.46 + j * 0.11);
    for (let k = -1; k <= 1; k++) {
      const ang = a + k * 0.55;
      bx(
        tone % 3 === 0 ? "#94b36a" : "#7ea25d",
        x + Math.cos(ang) * 0.4,
        yy + 0.035 * k,
        z + Math.sin(ang) * 0.34,
        0.64,
        0.035,
        0.1,
        ang + Math.PI / 2,
      );
    }
  }
}

function cityBambooGrove(ctx, x, z) {
  const g = ctx.stage;
  bx("#89a16e", x, FY + 0.015, z, 11.0, 0.04, 12.7);
  bx("#a9a086", x, FY + 0.034, z, 11.2, 0.04, 0.16);
  for (const sx of [-1, 1])
    bx("#a9a086", x + sx * 5.5, FY + 0.034, z, 0.16, 0.04, 12.8);
  scyl(g, x - 1.8, FY + 0.035, z + 2.2, 2.0, 2.16, 0.035, "#507d78", {
    radial: 20,
  });
  for (const [dx, dz, ang] of [
    [-3.65, 2.2, 0.3],
    [-1.85, 4.25, 1.3],
    [0.32, 2.25, 0.2],
    [-1.8, 0.15, 2.1],
    [-2.8, 3.65, 0.9],
    [-0.55, 3.4, 1.9],
  ])
    sbox(
      g,
      x - 1.8 + dx,
      FY + 0.13,
      z + 2.2 + dz,
      0.46,
      0.15,
      0.34,
      "#b7aa91",
      {
        ry: ang,
      },
    );
  const px = x + 3.0,
    pz = z + 3.9;
  bx(P.stoneLight, px, FY + 0.12, pz, 2.45, 0.24, 2.45);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      scyl(
        g,
        px + sx * 0.92,
        FY + 1.27,
        pz + sz * 0.92,
        0.08,
        0.11,
        2.0,
        P.red,
        {
          radial: 7,
        },
      );
  bx(P.woodDark, px, FY + 2.23, pz, 2.15, 0.12, 2.15);
  mroof(px, pz, FY + 2.3, 3.22, 3.22, 0.74, ROOF_GREEN);
  plaque(ctx, "青竹苑", px, FY + 2.02, pz + 1.16, 1.65, 0.39, {
    bracket: 0.48,
  });
  for (let i = 0; i < 8; i++)
    bx(
      P.stoneLight,
      x - 3.65 + i * 0.72,
      FY + 0.05,
      z + 4.8 - i * 0.14,
      0.52,
      0.035,
      0.35,
      0.2,
    );
  let state = 1907;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  let planted = 0;
  for (let tries = 0; tries < 300 && planted < 68; tries++) {
    const bx0 = x + (random() * 2 - 1) * 4.9;
    const bz0 = z + (random() * 2 - 1) * 5.85;
    if (Math.hypot(bx0 - px, bz0 - pz) < 2.05) continue;
    if (Math.hypot(bx0 - (x - 1.8), bz0 - (z + 2.2)) < 2.55) continue;
    if (Math.abs(bx0 - (x - 3.65)) < 0.46 && bz0 > z + 2.8) continue;
    cityBamboo(ctx, bx0, bz0, 2.55 + random() * 2.45, tries);
    planted++;
  }
  for (const [tx, tz, th, kind] of [
    [x - 4.55, z - 4.45, 3.15, "pine"],
    [x + 4.5, z - 4.4, 3.4, "green"],
  ])
    cityTree(ctx, tx, tz, th, kind);
}

function cityTemple(ctx) {
  const cx = -54.95,
    cz = 2.25;
  const zBack = -4.65,
    zFront = 9.15;
  const xL = cx - 5.92,
    xR = cx + 5.92;
  bx(P.marbleShade, cx, FY + 0.012, cz, 11.2, 0.025, zFront - zBack - 0.2);
  for (const [x0, x1] of [
    [xL, cx - 2.55],
    [cx + 2.55, xR],
  ]) {
    bx(P.redDark, (x0 + x1) / 2, FY + 1.04, zFront, x1 - x0, 1.9, 0.5);
    bx(P.gold, (x0 + x1) / 2, FY + 2.01, zFront, x1 - x0 + 0.1, 0.16, 0.76);
  }
  for (const sx of [-1, 1]) {
    bx(P.redDark, cx + sx * 5.92, FY + 1.04, cz, 0.48, 1.9, zFront - zBack);
    bx(
      P.gold,
      cx + sx * 5.92,
      FY + 2.01,
      cz,
      0.72,
      0.16,
      zFront - zBack + 0.08,
    );
  }
  bx(P.redDark, cx, FY + 1.04, zBack, 11.84, 1.9, 0.48);
  bx(P.gold, cx, FY + 2.01, zFront, 11.8, 0.16, 0.74);
  bx(P.gold, cx, FY + 2.01, zBack, 11.92, 0.16, 0.72);
  cityShrineGate(ctx, cx, zFront - 0.02, 4.85, "大相国寺", ROOF_GREEN);
  cityShrineHall(ctx, cx, 1.7, 8.6, 3.65, ROOF_GOLD, "大雄宝殿");
  cityHighTower(ctx, {
    name: "千佛塔",
    x: cx,
    z: -2.55,
    w: 3.0,
    d: 3.0,
    levels: 5,
    roof: ROOF_GREEN,
    wall: "#d8c7a5",
  });
  cityCenser(ctx, cx, 5.7);
  cityTree(ctx, cx - 4.55, 5.5, 3.25, "gold");
  cityTree(ctx, cx + 4.55, 5.5, 3.1, "pine");
  for (const sx of [-1, 1])
    stoneLion(ctx, cx + sx * 3.2, zFront + 1.08, 1, FY + 0.01);
}

function cityAncestralHall(ctx) {
  const cx = -15.6,
    cz = 40.3;
  bx("#8f856f", cx, 0.8, 43.1, 12.6, 1.55, 0.42);
  bx("#8f856f", cx, 0.8, 37.35, 12.6, 1.55, 0.42);
  for (const sx of [-1, 1]) {
    bx("#8f856f", cx + sx * 6.08, 0.8, cz, 0.42, 1.55, 5.75);
    bx("#b4a78b", cx + sx * 6.08, 1.62, cz, 0.64, 0.11, 5.85);
  }
  bx("#b4a78b", cx, 1.62, 37.35, 12.7, 0.11, 0.64);
  cityShrineGate(ctx, cx, 43.08, 3.65, "忠孝祠", ROOF_BLUE);
  cityShrineHall(ctx, cx, 40.05, 8.2, 2.75, ROOF_BLUE, "敬祖堂", false);
  cityCenser(ctx, cx, 41.7);
  cityTree(ctx, cx - 4.9, 40.45, 2.75, "pine");
  cityTree(ctx, cx + 4.9, 40.45, 2.9, "pine");
}

function buildCity(ctx) {
  const g = ctx.stage;
  const SOUTH = 53.6,
    NORTH = -24.7,
    WEST = -77.4,
    EAST = 77.4;
  const PAL_X = 12.7,
    PAL_S = -4.85,
    PAL_N = -22.7;

  // 城外薄土与城内青石，整块地台稍微抬起，让城像一方摊开的京城总图。
  bx("#978f79", 0, -0.24, 12, 170, 0.4, 102);
  bx("#7d7766", 0, -0.035, 13, 158, 0.08, 93);
  tileFloor(-76.7, 76.7, -23.8, 52.8, "#b3a78f", "#a89c85", 2.2, 0.006, 0.04);
  tileFloor(
    -3.55,
    3.55,
    -3.1,
    SOUTH - 1.4,
    "#dfcfac",
    "#d4c3a0",
    1.42,
    0.012,
    0.04,
  );
  tileFloor(-25.5, 25.5, -3.15, 2.28, "#cabc9e", "#c0b192", 1.75, 0.018, 0.04);
  tileFloor(-10.4, 10.4, -21.7, -4.1, "#d2c2a1", "#c8b795", 1.8, 0.012, 0.04);

  // 四边城墙。南墙留正南门，北墙留北安门；东、西以角楼与水关式小楼收头。
  cityWallX(ctx, WEST, -3.7, SOUTH);
  cityWallX(ctx, 3.7, EAST, SOUTH);
  cityWallX(ctx, WEST, -2.1, NORTH);
  cityWallX(ctx, 2.1, EAST, NORTH);
  cityWallZ(ctx, NORTH + 0.1, SOUTH - 0.1, WEST);
  cityWallZ(ctx, NORTH + 0.1, SOUTH - 0.1, EAST);
  for (const sx of [-1, 1])
    for (const z of [NORTH + 1.4, SOUTH - 1.4])
      cityWatchTower(ctx, sx * (EAST - 1.3), z, ROOF_BLUE);
  for (const sx of [-1, 1])
    cityWatchTower(ctx, sx * (EAST - 1.3), (NORTH + SOUTH) / 2, ROOF_GREEN);
  cityGateTower(ctx, 0, SOUTH, 7.5, "京城南门", ROOF_GOLD);
  cityGateTower(ctx, 0, NORTH, 4.25, "北安门", ROOF_GREEN);

  // 城墙外围的绿坡与零星老树：让城垣在暖纸上有一条清楚的边界。
  bx("#8e997c", 0, -0.055, SOUTH + 3.1, 168, 0.09, 5.4);
  bx(
    "#8b967a",
    -81.4,
    -0.055,
    (NORTH + SOUTH) / 2,
    5.4,
    0.09,
    SOUTH - NORTH + 6.4,
  );
  bx(
    "#8b967a",
    81.4,
    -0.055,
    (NORTH + SOUTH) / 2,
    5.4,
    0.09,
    SOUTH - NORTH + 6.4,
  );
  for (const [tx, tz, th, kind] of [
    [-80.8, -21.0, 4.4, "green"],
    [-81.0, -8.0, 4.1, "gold"],
    [-80.7, 7.0, 4.6, "green"],
    [-81.1, 22.4, 4.3, "gold"],
    [-80.8, 39.0, 4.5, "green"],
    [-80.9, 51.3, 4.0, "gold"],
    [-64.2, 56.7, 4.2, "green"],
    [-48.0, 56.8, 3.9, "gold"],
    [-28.0, 56.7, 4.4, "green"],
    [-8.2, 56.6, 4.1, "gold"],
    [14.5, 56.8, 4.2, "green"],
    [34.2, 56.5, 4.0, "gold"],
    [54.6, 56.8, 4.4, "green"],
    [72.2, 56.4, 4.0, "gold"],
    [80.8, 42.0, 4.3, "green"],
    [81.1, 25.2, 4.5, "gold"],
    [80.7, 8.0, 4.0, "green"],
    [81.0, -10.0, 4.4, "green"],
    [80.9, -20.3, 4.2, "gold"],
  ])
    cityTree(ctx, tx, tz, th, kind);

  // ── 皇城与宫门 ──
  for (const sx of [-1, 1]) {
    bx(P.redDark, sx * 8.43, 1.05, PAL_S, 8.75, 2.0, 0.6);
    bx(P.gold, sx * 8.43, 2.15, PAL_S, 8.85, 0.18, 0.86);
    bx(
      P.redDark,
      sx * PAL_X,
      1.05,
      (PAL_S + PAL_N) / 2,
      0.6,
      2.0,
      PAL_S - PAL_N,
    );
    bx(
      P.gold,
      sx * PAL_X,
      2.15,
      (PAL_S + PAL_N) / 2,
      0.86,
      0.18,
      PAL_S - PAL_N + 0.1,
    );
  }
  bx(P.redDark, 0, 1.05, PAL_N, PAL_X * 2, 2.0, 0.6);
  bx(P.gold, 0, 2.15, PAL_N, PAL_X * 2 + 0.1, 0.18, 0.86);
  for (const sx of [-1, 1])
    for (const sz of [PAL_S, PAL_N]) {
      sbox(g, sx * PAL_X, 1.55, sz, 2.05, 3.05, 2.05, "#a3977f");
      mroof(
        sx * PAL_X,
        sz,
        3.08,
        2.85,
        2.75,
        0.68,
        sz === PAL_S ? ROOF_GOLD : ROOF_GREEN,
      );
    }
  cityGateTower(ctx, 0, PAL_S, 8.35, "宫门", ROOF_GOLD);
  for (const sx of [-1, 1]) {
    stoneLion(ctx, sx * 6.05, -2.7, 1, FY + 0.01);
    huabiao(ctx, sx * 4.65, 0.35, FY + 0.01);
  }

  // 御水河与三座白石小桥，桥下金水正好接住宫门石阶。
  waterSurface(ctx, 0, -8.08, 15.6, 1.06, FY + 0.022, P.water);
  for (const bx of [-5.1, 0, 5.1]) {
    sbox(g, bx, FY + 0.073, -8.08, 1.26, 0.085, 1.42, P.marble);
    sbox(g, bx, FY + 0.14, -8.08, 1.02, 0.058, 1.4, P.marbleLight);
    for (const sx of [-0.56, 0.56])
      sbox(g, bx + sx, FY + 0.25, -8.08, 0.065, 0.32, 1.4, P.marbleShade);
  }

  // ── 金殿：三层汉白玉台基、十二朱柱与重檐金瓦 ──
  const hallZ = -17.2;
  bx(P.marbleShade, 0, 0.19, hallZ, 15.8, 0.38, 8.6);
  bx(P.marble, 0, 0.46, hallZ, 14.4, 0.2, 7.6);
  bx("#d5c8aa", 0, 0.58, hallZ, 13.6, 0.06, 7.0);
  stepsBlock(ctx, 0, -11.2, 7.2, 6, 0.14, 0.3, P.marble, FY);
  bx(P.marbleLight, 0, 0.78, -12.6, 1.3, 0.06, 7.1);
  for (const sx of [-1, 1])
    for (let i = 0; i < 4; i++)
      sbox(
        g,
        sx * (3.95 + i * 0.85),
        1.02,
        -12.42 + i * 0.56,
        0.2,
        0.53,
        0.22,
        P.marble,
      );
  bx(P.redDark, 0, 1.71, hallZ, 10.7, 2.18, 6.0);
  for (const dx of [-4.7, -3.35, -2.0, -0.67, 0.67, 2.0, 3.35, 4.7]) {
    scyl(g, dx, 1.63, hallZ + 3.03, 0.15, 0.19, 2.28, P.red, { radial: 10 });
    scyl(g, dx, 2.82, hallZ + 3.03, 0.25, 0.22, 0.12, P.gold, { radial: 10 });
  }
  for (const dx of [-3.2, -1.1, 1.1, 3.2])
    latticeWindow(ctx, dx, 1.56, hallZ + 3.02, 1.25, 0.94, {
      cols: 4,
      rows: 2,
    });
  bx(P.goldDark, 0, 2.88, hallZ, 11.3, 0.16, 6.45);
  mroof(0, hallZ, 2.96, 14.3, 7.55, 1.53, ROOF_GOLD);
  bx(P.redDark, 0, 4.45, hallZ, 7.2, 0.72, 3.5);
  mroof(0, hallZ, 4.74, 9.45, 4.6, 1.05, ROOF_GOLD);
  ssphere(g, 0, 6.02, hallZ, 0.18, 0.21, 0.18, P.gold);
  scyl(g, 0, 5.86, hallZ, 0.1, 0.15, 0.25, P.gold, { radial: 8 });
  plaque(ctx, "金殿", 0, 3.62, hallZ + 3.12, 2.45, 0.55);
  for (const sx of [-1, 1]) {
    cityHallBlock(ctx, sx * 9.8, -16.8, 3.7, 4.5, ROOF_GOLD, null);
    bigLantern(ctx, sx * 4.9, 1.42, hallZ + 3.25, 0.17, 0.29);
  }

  // ── 靖王府听雁堂：西府红墙、青瓦厅堂与一棵老银杏 ──
  const MX = -19.5,
    MZ = -14.2;
  bx("#8b5a45", MX, 0.85, -6.6, 10.8, 1.6, 0.44);
  bx("#8b5a45", MX, 0.85, -22.6, 10.8, 1.6, 0.44);
  for (const sx of [-1, 1])
    bx("#8b5a45", MX + sx * 5.2, 0.85, MZ, 0.44, 1.6, 15.9);
  bx("#b0a180", MX, 1.68, -6.6, 10.9, 0.12, 0.6);
  bx("#b0a180", MX, 1.68, -22.6, 10.9, 0.12, 0.6);
  cityHallBlock(ctx, MX, -13.8, 7.1, 4.2, ROOF_GREEN, "听雁堂", "#984936");
  cityHallBlock(ctx, MX, -19.5, 5.5, 2.5, ROOF_BLUE, null, "#9d5541");
  scyl(g, MX, 0.96, -6.62, 0.64, 0.77, 1.92, P.redDark, { radial: 10 });
  mroof(MX, -6.62, 2.14, 2.55, 1.55, 0.63, ROOF_GREEN);
  plaque(ctx, "靖王府", MX, 1.65, -6.24, 2.05, 0.48, { bracket: 0.4 });
  cityTree(ctx, -16.2, -9.35, 3.4, "gold");
  cityTree(ctx, -22.7, -16.9, 3.2, "gold");
  for (const sx of [-1, 1]) stoneLion(ctx, MX + sx * 1.65, -5.3, 1, FY + 0.01);

  // ── 都水监旧档房：东府青瓦，门前石尺与两只水缸 ──
  const AX = 19.4,
    AZ = -14;
  cityHallBlock(ctx, AX, AZ, 7.4, 4.3, ROOF_BLUE, "都水监", "#c9bda5");
  cityHallBlock(ctx, AX - 0.3, -19.4, 5.2, 2.2, ROOF_GREEN, null, "#d0c4ac");
  sbox(g, AX - 3.6, 0.9, -8.0, 1.25, 1.66, 1.72, "#d0c2a7");
  sbox(g, AX - 3.6, 1.76, -8.0, 1.5, 0.13, 1.98, "#e2d4b6");
  mroof(AX - 3.6, -8.0, 1.82, 1.9, 2.25, 0.42, ROOF_BLUE);
  sbox(g, AX - 3.05, 0.64, -6.92, 0.62, 0.82, 0.045, "#e9dbbe");
  for (let i = 0; i < 4; i++)
    sbox(g, AX - 3.05, 0.38 + i * 0.14, -6.88, 0.45, 0.025, 0.015, P.woodDark);
  for (const sx of [-1, 1]) {
    scyl(g, AX + sx * 3.0, 0.28, -8.2, 0.2, 0.16, 0.5, "#6e7775", {
      radial: 10,
    });
    scyl(g, AX + sx * 3.0, 0.55, -8.2, 0.12, 0.16, 0.04, "#2e5661", {
      radial: 10,
    });
  }
  for (const [tx, tz] of [
    [AX - 3.0, -22.0],
    [AX + 2.8, -22.0],
  ])
    sbox(g, tx, 0.62, tz, 0.6, 1.05, 0.58, "#8c806c");

  // ── 北河：水门外的官舫与旧闸 ──
  waterSurface(ctx, 0, -28.4, 124, 5.4, FY + 0.018, P.water);
  for (const x of [-15.5, 17.1]) {
    sbox(g, x, 0.085, -25.0, 2.35, 0.11, 1.75, P.woodLight);
    for (const sx of [-0.93, 0.93])
      for (const sz of [-0.68, 0.68])
        scyl(g, x + sx, 0.2, -25.0 + sz, 0.065, 0.075, 0.38, P.woodDark, {
          radial: 6,
        });
  }
  // 官舫
  sbox(g, -15.5, 0.3, -28.7, 4.6, 0.42, 1.46, P.woodDark);
  sbox(g, -15.5, 0.42, -28.7, 3.75, 0.2, 1.12, P.woodLight);
  sbox(g, -17.45, 0.35, -28.7, 0.8, 0.32, 0.8, P.redDark, { rz: 0.22 });
  sbox(g, -13.55, 0.35, -28.7, 0.8, 0.32, 0.8, P.redDark, { rz: -0.22 });
  sbox(g, -15.56, 0.98, -28.68, 2.1, 0.88, 1.06, P.redDark);
  for (const dx of [-0.72, 0.72])
    sbox(g, -15.5 + dx, 1.02, -28.11, 0.46, 0.48, 0.035, "#f6c978", {
      shadow: false,
    });
  mroof(-15.5, -28.68, 1.46, 2.75, 1.65, 0.62, ROOF_GOLD);
  scyl(g, -15.5, 2.62, -28.72, 0.035, 0.05, 2.6, P.woodDark, { radial: 6 });
  bannerStrip(ctx, -15.5, 3.37, -28.72, 0.46, 0.74, P.gold, { motif: true });
  bigLantern(ctx, -16.25, 1.72, -28.04, 0.13, 0.24);
  bigLantern(ctx, -14.75, 1.72, -28.04, 0.13, 0.24);
  plaque(ctx, "北河官舫", -15.5, 2.35, -27.98, 1.9, 0.43);
  // 旧闸：三墩、闸板和木梁
  for (const dx of [-2.3, 0, 2.3]) {
    sbox(g, 17.1 + dx, 0.52, -28.3, 0.72, 1.22, 2.45, "#938b7b");
    sbox(g, 17.1 + dx, 1.15, -28.3, 0.92, 0.16, 2.62, "#aea389");
  }
  sbox(g, 17.1, 1.37, -28.3, 6.15, 0.18, 0.64, P.woodDark);
  for (const dx of [-1.16, 1.16]) {
    sbox(g, 17.1 + dx, 0.81, -28.4, 1.25, 0.62, 0.08, "#445e58");
    sbox(g, 17.1 + dx, 1.0, -28.45, 1.12, 0.06, 0.11, P.goldDark);
  }
  for (const dx of [-1.16, 1.16])
    scyl(g, 17.1 + dx, 1.76, -28.3, 0.1, 0.1, 0.67, P.woodLight, { radial: 8 });
  plaque(ctx, "北河旧闸", 17.1, 1.98, -28.02, 1.95, 0.44);
  cityMoonBridge(ctx, 7.2);

  // ── 长街铺面：十二座铺面围着朱雀御道。 ──
  const shopWaves = [
    [-11.4, 19.0, 6.35, 3.45, 2, "天香药局", ROOF_GREEN, "#e2d1ae"],
    [11.4, 19.0, 6.35, 3.45, 2, "南门客馆", ROOF_BLUE, "#e5d5b5"],
    [-19.85, 19.0, 6.35, 3.45, 1, "云锦绸庄", ROOF_WARM, "#ddcbaa"],
    [19.85, 19.0, 6.35, 3.45, 1, "丰泰粮行", ROOF_GREEN, "#dfcfaf"],
    [-11.4, 11.6, 6.35, 3.45, 2, "长街茶楼", ROOF_GREEN, "#e2d2b1"],
    [11.4, 11.6, 6.35, 3.45, 2, "醉月酒楼", ROOF_BLUE, "#e3d2b1"],
    [-19.85, 11.6, 6.35, 3.45, 1, "广源钱庄", ROOF_BLUE, "#dacbab"],
    [19.85, 11.6, 6.35, 3.45, 1, "百宝斋", ROOF_WARM, "#dfcfae"],
    [-11.4, 4.2, 6.35, 3.45, 1, "松烟书肆", ROOF_BLUE, "#decfb0"],
    [11.4, 4.2, 6.35, 3.45, 2, "宝源当铺", ROOF_GREEN, "#e1cfad"],
    [-19.85, 4.2, 6.35, 3.45, 1, "祥和布庄", ROOF_GREEN, "#dccba9"],
    [19.85, 4.2, 6.35, 3.45, 1, "聚珍古玩", ROOF_BLUE, "#dfceb0"],
  ];
  for (const [x, z, w, d, floors, sign, roof, wall] of shopWaves)
    cityRowHouse(ctx, x, z, w, d, floors, {
      wall,
      sign,
      signOpts: { bg: roof === ROOF_GREEN ? "#483329" : "#473025" },
      roof,
    });

  // 把京城从一条御街向东西两坊和南门内街铺开：三十二家只供观看的铺面，
  // 不写进 CAPITAL_CITY_PLACES，不生成街匾与入口，也不带任何任务交互。
  const wardRoofs = [
    ROOF_GREEN,
    ROOF_BLUE,
    ROOF_WARM,
    ROOF_GREEN,
    ROOF_BLUE,
    ROOF_DARK,
    ROOF_GREEN,
  ];
  const wardWalls = [
    "#e2d2b1",
    "#dccba9",
    "#e6d7b8",
    "#d9c6a5",
    "#e4d2ad",
    "#dccaa8",
  ];
  const wardAwnings = [
    "#8b5139",
    "#486761",
    "#9a6d3a",
    "#6c4f52",
    "#3f6874",
    "#8e7d3b",
    "#70433b",
  ];
  for (const [i, house] of CAPITAL_CITY_HOUSES.entries()) {
    const roof = wardRoofs[i % wardRoofs.length];
    cityWardHouse(ctx, house.x, house.z, {
      floors: house.floors,
      roof,
      wall: wardWalls[i % wardWalls.length],
      sign: house.sign,
      signBg:
        roof === ROOF_GREEN
          ? "#483329"
          : roof === ROOF_BLUE
            ? "#443125"
            : "#4c3328",
      awning: wardAwnings[i % wardAwnings.length],
      lampCount: i % 3 === 0 ? 2 : 1,
      banner: i % 7 === 1 ? P.redBright : i % 7 === 4 ? "#3f6576" : undefined,
    });
  }

  for (const house of CAPITAL_OUTER_HOUSES)
    cityOuterHouse(
      ctx,
      house.x,
      house.z,
      CAPITAL_OUTER_HOUSE_STYLES[house.style],
    );
  for (const tower of CAPITAL_OUTER_TOWERS) cityHighTower(ctx, tower);
  cityTemple(ctx);
  cityAncestralHall(ctx);
  cityBambooGrove(ctx, 62.1, 14.3);

  // 沿御街的招棚、货箱与石灯。
  for (const [x, z, color] of [
    [-5.25, 18.4, "#8b5139"],
    [5.2, 15.4, "#486761"],
    [-5.25, 12.5, "#9a6d3a"],
    [5.2, 9.5, "#8b5139"],
    [-5.3, 5.3, "#486761"],
    [5.25, 2.0, "#9a6d3a"],
    [-5.3, 25.3, "#8b5139"],
    [5.2, 26.6, "#486761"],
    [-5.25, 29.3, "#9a6d3a"],
    [5.2, 30.4, "#8b5139"],
    [-5.3, 34.0, "#8b5139"],
    [5.2, 37.2, "#486761"],
    [-5.25, 41.2, "#9a6d3a"],
    [5.2, 45.0, "#8b5139"],
    [-5.3, 49.1, "#486761"],
    [5.2, 50.7, "#9a6d3a"],
  ])
    cityStall(ctx, x, z, color);
  for (const [x, z] of [
    [-4.95, 21.8],
    [4.95, 21.8],
    [-4.95, 15.7],
    [4.95, 15.7],
    [-4.95, 9.4],
    [4.95, 9.4],
    [-4.95, 2.7],
    [4.95, 2.7],
    [-4.95, 25.5],
    [4.95, 25.5],
    [-4.95, 29.7],
    [4.95, 29.7],
    [-4.95, 34.0],
    [4.95, 34.0],
    [-4.95, 38.0],
    [4.95, 38.0],
    [-4.95, 42.0],
    [4.95, 42.0],
    [-4.95, 46.0],
    [4.95, 46.0],
    [-4.95, 50.0],
    [4.95, 50.0],
  ])
    cityLamp(ctx, x, z);
  for (const [tx, tz, kind, h] of [
    [-7.05, 21.4, "gold", 2.3],
    [7.0, 20.7, "green", 2.45],
    [-6.9, 7.4, "green", 2.15],
    [7.05, 6.6, "gold", 2.4],
    [-7.1, 24.7, "gold", 2.35],
    [7.05, 25.2, "green", 2.45],
    [-7.05, 30.1, "green", 2.15],
    [-24.8, 24.1, "gold", 2.3],
    [24.8, 24.2, "green", 2.35],
    [-32.6, 1.1, "green", 1.85],
    [32.6, 1.1, "green", 1.85],
    [-7.05, 35.5, "gold", 2.3],
    [7.05, 36.0, "green", 2.35],
    [-7.0, 42.9, "green", 2.2],
    [7.0, 43.1, "gold", 2.3],
    [-7.05, 50.2, "gold", 2.2],
    [7.05, 50.1, "green", 2.2],
    [-44.4, 6.9, "green", 2.2],
    [-44.4, 29.2, "gold", 2.3],
    [-44.4, 43.95, "green", 2.2],
    [-58.6, -15.3, "green", 2.3],
    [-58.6, 21.7, "gold", 2.2],
    [-58.6, 36.65, "green", 2.3],
    [-65.7, -7.9, "gold", 2.2],
    [-65.7, 14.3, "green", 2.3],
    [-65.7, 29.2, "green", 2.1],
    [44.4, 6.9, "gold", 2.2],
    [44.4, 21.7, "green", 2.3],
    [44.4, 36.65, "gold", 2.2],
    [51.5, -15.3, "green", 2.2],
    [51.5, 6.9, "green", 2.25],
    [51.5, 29.2, "gold", 2.2],
    [58.6, -15.3, "gold", 2.1],
    [58.6, -7.9, "green", 2.3],
    [58.6, 29.2, "green", 2.1],
    [65.7, -7.9, "gold", 2.2],
    [72.4, 14.3, "green", 2.2],
    [72.4, 29.2, "gold", 2.2],
    [72.4, 43.95, "green", 2.1],
  ])
    cityTree(ctx, tx, tz, h, kind);
  for (const [tx, tz, c] of [
    [-7.35, 16.8, P.woodLight],
    [7.4, 13.8, P.woodPale],
    [-7.3, 3.4, P.woodLight],
    [7.3, 0.62, P.woodPale],
    [-7.35, 26.3, P.woodLight],
    [7.4, 24.2, P.woodPale],
    [-7.3, 30.5, P.woodLight],
    [7.25, 30.6, P.woodPale],
    [-7.35, 35.1, P.woodLight],
    [7.4, 38.3, P.woodPale],
    [-7.3, 45.7, P.woodLight],
    [7.25, 49.2, P.woodPale],
  ]) {
    smallCrate(ctx, tx, FY, tz, 0.54, c);
    smallCrate(ctx, tx + 0.58, FY, tz + 0.07, 0.42, c);
  }

  // 旗与行人。行人会沿街往返，城才不是一座只有屋顶的沙盘。
  bx(P.woodDark, 4.47, 1.08, 22.5, 0.085, 2.16, 0.085);
  bx(P.woodDark, 4.71, 2.12, 22.5, 0.59, 0.07, 0.085);
  bannerStrip(ctx, 4.72, 1.7, 22.5, 0.38, 0.8, P.redBright, { motif: true });
  const walkers = [];
  for (const [i, [x, za, zb, kind, speed]] of CAPITAL_CITY_WALKERS.entries()) {
    const model = resident(kind);
    model.userData.cityWalker = true;
    model.scale.setScalar(0.78);
    g.add(model);
    walkers.push({ model, x, za, zb, kind, speed, phase: i * 0.73 + 0.2 });
  }
  ctx.updaters.push((t) => {
    for (const w of walkers) {
      const length = Math.abs(w.zb - w.za);
      const travel = t * (0.55 + w.speed * 2) + w.phase * length;
      const cycle = (travel / length) % 2;
      const u = cycle < 1 ? cycle : 2 - cycle;
      const z = w.za + (w.zb - w.za) * u;
      w.model.position.set(w.x, ctx.streets?.height(w.x, z) ?? FY, z);
      w.model.rotation.y =
        (w.zb - w.za) * (cycle < 1 ? 1 : -1) > 0 ? 0 : Math.PI;
      pose(w.model, w.kind, t, travel * 6.1, 1);
    }
  });
}

// ── 构建入口 ────────────────────────────────────────────────────────────────
const BUILDERS = {
  city: buildCity,
  street: buildStreet,
  dock: buildDock,
  inn: buildInn,
  tea: buildTea,
  mansion: buildMansion,
  archive: buildArchive,
  sluice: buildSluice,
  gate: buildGate,
  hall: buildHall,
  bridge: buildBridge,
};

export const CAPITAL_SCENE_KEYS = Object.keys(BUILDERS);
export const CAPITAL_SITES = Object.fromEntries(
  CAPITAL_SCENE_KEYS.map((key) => [key, { key, ...SITE_INFO[key] }]),
);

let haloTexture = null;
function getHaloTexture() {
  if (haloTexture) return haloTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const x = c.getContext("2d");
  const grad = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "rgba(255,244,208,1)");
  grad.addColorStop(0.28, "rgba(255,206,128,.68)");
  grad.addColorStop(0.65, "rgba(255,166,80,.19)");
  grad.addColorStop(1, "rgba(255,150,50,0)");
  x.fillStyle = grad;
  x.fillRect(0, 0, 96, 96);
  haloTexture = new T.CanvasTexture(c);
  return haloTexture;
}

export function buildCapitalScene(key) {
  const info = CAPITAL_SITES[key];
  if (!info) throw new Error("unknown capital scene: " + key);
  const stage = new T.Group();
  stage.name = `京城章图 · ${info.name}`;
  const ctx = { key, stage, glows: [], flags: [], updaters: [] };
  BUILDERS[key](ctx);
  mflush(stage);
  // 灯火光晕
  let glowMat = null;
  if (ctx.glows.length && typeof document !== "undefined") {
    glowMat = new T.SpriteMaterial({
      map: getHaloTexture(),
      color: 0xffc27c,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.52,
    });
    const byColor = new Map();
    for (const g0 of ctx.glows) {
      const color = g0.color || 0xffb45a;
      if (!byColor.has(color))
        byColor.set(
          color,
          new T.SpriteMaterial({
            map: getHaloTexture(),
            color,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
            opacity: 0.54,
          }),
        );
      const sp = new T.Sprite(byColor.get(color));
      sp.position.set(g0.x, g0.y, g0.z);
      sp.scale.setScalar(g0.size);
      stage.add(sp);
    }
  }
  if (key === "city") {
    ctx.streets = capitalStreets(stage);
    // Batch the fixed timberwork by district so the follow camera can cull
    // distant blocks. Animated people, cloth, water and text stay independent.
    const batches = new Map();
    for (const mesh of stage.children) {
      if (mesh.geometry !== UNIT || mesh.material.transparent) continue;
      const id = [
        mesh.material.id,
        mesh.castShadow,
        Math.floor(mesh.position.x / 16),
        Math.floor(mesh.position.z / 16),
      ].join("/");
      if (!batches.has(id)) batches.set(id, []);
      batches.get(id).push(mesh);
    }
    for (const meshes of batches.values()) {
      if (meshes.length < 3) continue;
      const first = meshes[0];
      const batch = new T.InstancedMesh(UNIT, first.material, meshes.length);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = true;
      meshes.forEach((mesh, i) => {
        batch.setMatrixAt(i, mesh.matrix);
        stage.remove(mesh);
      });
      stage.add(batch);
    }
  }
  const flags = ctx.flags;
  return {
    group: stage,
    streets: ctx.streets,
    look: info.look,
    update(time, dt) {
      for (const fn of ctx.updaters) fn(time, dt);
      for (const f of flags)
        f.mesh.rotation.y = f.base + Math.sin(time * 1.35 + f.phase) * f.amp;
    },
  };
}
