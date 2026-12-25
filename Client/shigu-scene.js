// 石鼓镇的独立外景：沙丘环抱的旱盐盆地。
// 造型只画盐盆自己的东西：四围沙丘、红砖草棚、石头粒路、晒盐坡的白格子、
// 抬高的盐仓、层层草檐的石鼓楼、红漆大鼓与鼓钉盐霜、石鼓盐井、半盏茶摊和望沙亭。
// 所有位置在 x（东正）/ z（南正）里；供 town-page / createShiguRoam 共用。
import * as T from "three";
import { box, cone, rock, flush, roofAt } from "./models.js";
import { boat } from "./land.js";
import { pine } from "./scenery.js";
import {
  townRoad,
  townWater,
  townGround,
  paintTownSurfaces,
} from "./town-surfaces.js";

// 草棚顶：晒干稻草的黄褐色，不用青岚 / 临江的灰瓦。preserve 让 ink 色直接留在草顶上
// （石鼓镇不调用 applyRoofTiles，没有瓦面贴图罩色）。
const ROOF = { ink: "#b78f51", edge: "#d9bc78", drip: "#7b5e35", preserve: true, straw: true };
const THATCH = { ink: "#a98048", edge: "#ceaa66", drip: "#73542e", preserve: true, straw: true };
const THATCH_LIGHT = { ink: "#c19d60", edge: "#e0c98a", drip: "#876a3f", preserve: true, straw: true };
const THATCH_DARK = { ink: "#9c7844", edge: "#c3a05f", drip: "#6a4d2c", preserve: true, straw: true };
const THATCH_SET = [ROOF, THATCH, THATCH_LIGHT, THATCH_DARK];
const STRAW = ["#d9bc7a", "#c4a262", "#aa864b", "#9a7844", "#e1c88a"];
const WOOD = "#705038";
const WOOD_DARK = "#4b3325";
const WOOD_LIGHT = "#9c7650";
const WOOD_PALE = "#c59c6b";
const STONE = "#aa9b84";
const STONE_DARK = "#81755f";
const STONE_LIGHT = "#c9baa0";
const PLASTER = "#d9bc8d";
const PLASTER_LIGHT = "#ead2a6";
const PLASTER_DARK = "#bd9f74";
const GOLD = "#d8a653";
const RED = "#903e2f";
const CREAM = "#f1e6cd";

function thatchFringe(cx, cz, rw, rd, y, seed, o = {}) {
  // 顺着草棚四边垂下一圈长短不齐的稻草束；跟着 roofAt 的翘角略微抬起两端。
  const h = o.h ?? 0.2;
  const step = o.step ?? 0.31;
  const hash01 = (v) => Math.abs(Math.sin(v * 12.9898) * 43758.5453) % 1;
  for (const sz of [-1, 1]) {
    const n = Math.max(3, Math.round(rw / step));
    for (let i = 0; i < n; i++) {
      const fx = ((i + 0.5) / n) * 2 - 1;
      const lift = 0.36 * Math.pow(Math.abs(fx), 5);
      const len = h * (0.68 + 0.58 * hash01(seed + i * 1.7 + sz * 0.31));
      const tone = STRAW[Math.floor(hash01(seed * 1.37 + i * 2.71) * STRAW.length)];
      box(tone, cx + fx * rw * 0.5, y + lift - len * 0.5 + 0.012, cz + sz * (rd * 0.5 + 0.022), (rw / n) * 0.96, len, 0.065);
      if (i % 3 === (sz + 1) % 3)
        box(STRAW[(Math.floor(hash01(seed + i) * 5) + 2) % STRAW.length], cx + fx * rw * 0.5 + 0.04, y + lift - len * 0.72, cz + sz * (rd * 0.5 + 0.06), (rw / n) * 0.54, len * 0.72, 0.05);
    }
  }
  for (const sx of [-1, 1]) {
    const n = Math.max(3, Math.round(rd / step));
    for (let i = 0; i < n; i++) {
      const fz = ((i + 0.5) / n) * 2 - 1;
      const lift = 0.36 * Math.pow(Math.abs(fz), 5);
      const len = h * (0.68 + 0.58 * hash01(seed + i * 2.1 + sx * 0.43));
      const tone = STRAW[Math.floor(hash01(seed * 1.61 + i * 2.37) * STRAW.length)];
      box(tone, cx + sx * (rw * 0.5 + 0.022), y + lift - len * 0.5 + 0.012, cz + fz * rd * 0.5, 0.065, len, (rd / n) * 0.96);
    }
  }
}

// 沙丘围起的盐盆地；南面不再有河，步行边界收在沙丘内沿。
export const SHIGU_BOUNDS = { x0: -56.5, x1: 49, z0: -35.5, z1: 31.2 };

export const SHIGU_TREE_SITES = [
  // 盆地内与沙丘脚：干盐地的金褐树色。
  [-29, 22.4, 3.5, 0], [-34, 21.6, 4.0, 2], [-40.5, 21.9, 3.3, 0],
  [-46.5, 21.5, 3.8, 1], [-52.5, 20.2, 3.2, 0], [-58, 18.4, 3.0, 0],
  [-58.3, -4.2, 3.3, 1], [-58.7, -17.5, 3.9, 0], [-53.5, -18.0, 3.4, 2],
  [-46.2, -21.4, 4.0, 0], [-35.5, -21.2, 3.2, 1], [-27, -21.9, 3.8, 0],
  [-15, -21.3, 3.1, 1], [-4.2, -21.7, 3.8, 0], [7.4, -21.4, 3.4, 2],
  [16.1, -21.5, 4.0, 0], [26.0, -20.0, 3.3, 1], [28.9, -29.7, 3.5, 0],
  [45.6, -31.7, 3.8, 0], [46.2, -18.5, 3.4, 1], [47.6, -11.8, 4.0, 0],
  [46.8, -2.2, 3.5, 2], [47.5, 7.2, 4.1, 0], [45.3, 12.2, 3.3, 1],
  [46.7, 22.6, 3.2, 0], [-53.5, 5.1, 3.1, 1], [-46.6, 4.8, 3.4, 0],
  [-38.6, 4.7, 3.0, 2], [-29.3, 4.9, 3.3, 0], [-19.8, 12.6, 3.6, 0],
  [-12.6, 12.7, 4.0, 1], [-3.1, 13.4, 3.2, 0], [12.1, 12.2, 3.7, 2],
  [20.7, 11.3, 3.3, 0], [27.6, 11.3, 3.7, 1], [37.8, 13.8, 3.2, 0],
  [44.9, 14.4, 3.1, 1], [46.0, 20.8, 3.4, 0], [9.6, 11.2, 2.9, 2],
  [-40.0, -16.5, 2.7, 1], [-2.9, -16.1, 2.7, 0], [10.7, -17.3, 2.8, 2],
  [30.4, -16.2, 3.0, 1], [38.3, -28.4, 2.6, 0], [43.0, -24.0, 3.1, 1],
  // 月牙泉边的沙柳、沙枣与矮松
  [-37.6, 24.0, 4.2, 0], [-38.8, 28.8, 3.5, 2], [-20.0, 24.2, 3.9, 1],
  [-18.8, 28.1, 3.6, 0], [-30.4, 31.0, 3.0, 2],
];

// 四围的沙丘：暖赭、沙金到浅奶黄，低面数、带波状脊线。
const DUNE_TONES = [
  { low: "#8f6c4a", mid: "#bd9862", high: "#ecd29b" },
  { low: "#987350", mid: "#c8a068", high: "#f1d8a1" },
  { low: "#896747", mid: "#b08c5a", high: "#e2c48b" },
  { low: "#967651", mid: "#c19d66", high: "#edd09a" },
];

// ── 小型几何工具：街道陈设、鼓与盐井 ─────────────────────────────────────────────
const UNIT_BOX = new T.BoxGeometry(1, 1, 1);
const materialCache = new Map();
function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materialCache.has(key))
    materialCache.set(
      key,
      new T.MeshStandardMaterial({ color, roughness: 0.88, ...extra }),
    );
  return materialCache.get(key);
}
function attachBox(parent, x, y, z, w, h, d, color, o = {}) {
  const mesh = new T.Mesh(UNIT_BOX, mat(color, o.material));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function attachCyl(parent, x, y, z, rTop, rBot, h, color, o = {}) {
  const geo = new T.CylinderGeometry(rTop, rBot, h, o.radial || 12, 1, !!o.open);
  const mesh = new T.Mesh(geo, mat(color, o.material));
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function attachSphere(parent, x, y, z, sx, sy, sz, color, o = {}) {
  const geo = new T.SphereGeometry(1, o.ws || 12, o.hs || 8);
  const mesh = new T.Mesh(geo, mat(color, o.material));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function attachCone(parent, x, y, z, r, h, color, o = {}) {
  const geo = new T.ConeGeometry(r, h, o.radial || 8, 1, !!o.open);
  const mesh = new T.Mesh(geo, mat(color, o.material));
  mesh.position.set(x, y, z);
  if (o.ry) mesh.rotation.y = o.ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 两点之间的斜杆：骆驼的脖子、腿、尾巴与仙人掌的枝都靠它。
function limb(parent, ax, ay, az, bx, by, bz, rTop, rBot, color, o = {}) {
  const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), dir = b.clone().sub(a);
  const mesh = new T.Mesh(new T.CylinderGeometry(rTop, rBot, dir.length(), o.radial || 7), mat(color, o.material));
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 灯火：灯体是暖色自发光的小圆柱，光晕由 shiguScenery 统一在夜里点亮。
const glowGeometry = new T.CylinderGeometry(0.115, 0.09, 0.26, 8);
const flameMaterial = new T.MeshStandardMaterial({
  color: "#e9a04c",
  emissive: "#ffb050",
  emissiveIntensity: 0.75,
  roughness: 0.6,
});
function addLantern(scene, x, y, z, scale = 1) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const body = new T.Mesh(glowGeometry, flameMaterial);
  body.castShadow = false;
  g.add(body);
  attachCyl(g, 0, 0.16, 0, 0.075, 0.075, 0.045, GOLD);
  attachCyl(g, 0, -0.16, 0, 0.075, 0.075, 0.045, GOLD);
  attachCyl(g, 0, -0.21, 0, 0.014, 0.014, 0.08, "#a46c34");
  scene.add(g);
  (scene.userData.shiguGlows ||= []).push({ x, y, z, s: scale });
  return g;
}
function lampPost(scene, x, z, h = 2.9) {
  attachBox(scene, x, 0.17, z, 0.56, 0.34, 0.56, STONE_DARK);
  attachBox(scene, x, h / 2, z, 0.13, h, 0.13, WOOD_DARK);
  attachBox(scene, x, h - 0.16, z + 0.22, 0.1, 0.1, 0.62, WOOD_DARK);
  attachBox(scene, x, h - 0.42, z + 0.5, 0.065, 0.46, 0.065, WOOD_DARK);
  addLantern(scene, x, h - 0.8, z + 0.5, 0.95);
}

// 金字木匾：browser 里画成 Canvas 纹理，Node 测试只保留木框与底板。
function textTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 208;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#5c3c2b");
  grad.addColorStop(1, "#3e281d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#c79a58";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.strokeStyle = "#8d673f";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  let size = 126;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  do {
    ctx.font = `700 ${size}px KaiTi, STKaiti, "Noto Serif SC", "Microsoft YaHei", serif`;
    size -= 4;
  } while (ctx.measureText(text).width > canvas.width - 90 && size > 40);
  ctx.fillStyle = "#f4d99a";
  ctx.shadowColor = "#1f140f";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function nameBoard(scene, text, x, y, z, w = 2.4, h = 0.66, ry = 0) {
  const g = new T.Group();
  g.name = `石鼓名匾 · ${text}`;
  g.userData.nameBoard = text;
  g.userData.boardWidth = w;
  g.userData.boardHeight = h;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  scene.add(g);
  attachBox(g, 0, 0, 0, w + 0.14, h + 0.14, 0.11, "#4a3020");
  attachBox(g, 0, h / 2 + 0.11, 0, w + 0.3, 0.07, 0.19, "#a97b48");
  attachBox(g, 0, -h / 2 - 0.11, 0, w + 0.3, 0.07, 0.19, "#a97b48");
  if (typeof document !== "undefined") {
    const face = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: textTexture(text) }),
    );
    face.position.z = 0.061;
    g.add(face);
  } else {
    attachBox(g, 0, 0, 0.06, w, h, 0.02, "#5a3b29");
    attachBox(g, 0, 0.02, 0.075, w * 0.5, h * 0.22, 0.015, GOLD, { castShadow: false });
  }
  return g;
}
function banner(scene, x, y, z, w, h, color, ry = 0) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.85 }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  scene.add(mesh);
  (scene.userData.shiguFlags ||= []).push({
    mesh,
    base: ry,
    phase: (scene.userData.shiguFlags?.length || 0) * 1.37,
    amp: 0.11,
  });
  return mesh;
}

// ── 红砖民居：错缝红砖墙、石窗楣、木腰檐、草棚顶 ─────────────────────────────
// 石鼓镇的屋子用红砖砌成：浅泥灰缝外墙贴一层大小不一的红砖，四向错缝。
const BRICK_TONES = ["#b65f45", "#c47558", "#a3533b", "#cb8363", "#aa553d", "#bd674b"];
const MORTAR = "#d4bfa0";
function brickCourses(w, d, y0, h, seed, o = {}) {
  const rowH = o.rowH || 0.3;
  const rows = Math.max(1, Math.round(h / rowH));
  const rh = h / rows;
  const minW = o.minW || 0.36,
    extraW = o.extraW || 0.38;
  const faces = o.faces || ["front", "back", "left", "right"];
  for (const face of faces) {
    const width = face === "front" || face === "back" ? w : d;
    for (let r = 0; r < rows; r++) {
      let u =
        -width / 2 -
        ((Math.round(seed * 10) + r) % 2 ? minW * 0.45 : minW * 0.95);
      let i = 0;
      while (u < width / 2 - 0.04) {
        const frac =
          Math.abs(Math.sin(seed * 12.9898 + r * 78.233 + i * 37.719) * 43758.5453) % 1;
        const bw = minW + frac * extraW;
        const a = Math.max(u, -width / 2),
          b = Math.min(u + bw, width / 2);
        if (b - a > 0.13) {
          const tone =
            BRICK_TONES[
              Math.abs(Math.floor(Math.sin(seed * 3.3 + r * 5.7 + i * 2.9) * 1000)) %
                BRICK_TONES.length
            ];
          const yy = y0 + r * rh + rh / 2;
          const gap = 0.045;
          if (face === "front")
            box(tone, (a + b) / 2, yy, d / 2 + 0.019, b - a - gap, rh - gap, 0.038);
          else if (face === "back")
            box(tone, (a + b) / 2, yy, -d / 2 - 0.019, b - a - gap, rh - gap, 0.038);
          else if (face === "right")
            box(tone, w / 2 + 0.019, yy, (a + b) / 2, 0.038, rh - gap, b - a - gap);
          else
            box(tone, -w / 2 - 0.019, yy, (a + b) / 2, 0.038, rh - gap, b - a - gap);
        }
        u += bw;
        i++;
      }
    }
  }
}
function saltHouse(
  scene,
  x,
  z,
  w = 4.4,
  d = 3.1,
  floors = 1,
  angle = 0,
  opts = {},
) {
  const seed = Math.abs(x * 0.731 + z * 0.337 + 1.7);
  const thatchPalette =
    opts.roof || THATCH_SET[Math.abs(Math.floor(seed * 37.1)) % THATCH_SET.length];
  const rise = opts.rise ?? 0.8;
  const eaveW = opts.eaveW ?? opts.eave ?? 1.28;
  const eaveD = opts.eaveD ?? opts.eave ?? 1.38;
  box(STONE_DARK, 0, 0.11, 0, w + 0.46, 0.24, d + 0.46);
  box(STONE_LIGHT, 0, 0.3, 0, w + 0.18, 0.14, d + 0.18);
  box(WOOD_DARK, 0, 0.405, 0, w + 0.06, 0.05, d + 0.06);
  let y = 0.44;
  for (let f = 0; f < floors; f++) {
    const fh = f === 0 ? 1.42 : 1.26;
    box(MORTAR, 0, y + fh / 2, 0, w, fh, d);
    brickCourses(w, d, y, fh, seed + f * 1.37);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(WOOD_DARK, sx * (w / 2 - 0.02), y + fh / 2, sz * (d / 2 - 0.02), 0.2, fh, 0.2);
      }
      box(WOOD_DARK, sx * (w / 2 + 0.005), y + fh / 2, 0, 0.09, fh, 0.12);
    }
    box(WOOD_DARK, 0, y + fh - 0.07, d / 2 + 0.035, w + 0.05, 0.14, 0.075);
    box(WOOD, 0, y + 0.08, d / 2 + 0.028, w + 0.03, 0.1, 0.06);
    box(WOOD, 0, y + 0.76, d / 2 + 0.032, w - 0.06, 0.06, 0.055);
    if (f === 0) {
      const dx = opts.doorX ?? -w * 0.08;
      box(WOOD_DARK, dx, y + 0.55, d / 2 + 0.04, w * 0.22, 0.98, 0.07);
      box(WOOD_LIGHT, dx, y + 0.53, d / 2 + 0.08, w * 0.17, 0.87, 0.03);
      box("#412b1d", dx, y + 0.53, d / 2 + 0.097, 0.035, 0.87, 0.02);
      box(GOLD, dx + w * 0.045, y + 0.56, d / 2 + 0.102, 0.045, 0.055, 0.018);
      // 石门楣与石门枕
      box(STONE, dx, y + 1.075, d / 2 + 0.045, w * 0.31, 0.105, 0.105);
      box(STONE_LIGHT, dx - w * 0.135, y + 0.55, d / 2 + 0.045, 0.115, 0.99, 0.105);
      box(STONE_LIGHT, dx + w * 0.135, y + 0.55, d / 2 + 0.045, 0.115, 0.99, 0.105);
      box(STONE_LIGHT, dx, 0.15, d / 2 + 0.38, w * 0.32, 0.2, 0.6);
      box(STONE, dx, 0.26, d / 2 + 0.28, w * 0.3, 0.1, 0.38);
      // 门旁的窗：亮着灯纸，夜里是暖黄。
      if (w > 3.8) addWindow(-w * 0.31, y + 0.83, d / 2, w * 0.21, 0.58);
      addWindow(w * 0.31, y + 0.83, d / 2, w * 0.21, 0.58);
    } else {
      addWindow(-w * 0.25, y + 0.72, d / 2, w * 0.22, 0.54);
      addWindow(w * 0.25, y + 0.72, d / 2, w * 0.22, 0.54);
      // 木阳台与栏杆
      box(WOOD_LIGHT, 0, y + 0.03, d / 2 + 0.24, w * 0.9, 0.085, 0.48);
      for (let i = 0; i < 9; i++)
        box(WOOD_DARK, -w * 0.42 + (i * w * 0.84) / 8, y + 0.29, d / 2 + 0.455, 0.06, 0.51, 0.06);
      box(WOOD_DARK, 0, y + 0.54, d / 2 + 0.455, w * 0.88, 0.075, 0.075);
      box(WOOD, 0, y + 0.2, d / 2 + 0.455, w * 0.88, 0.045, 0.05);
    }
    if (f < floors - 1) {
      roofAt(0, 0, y + fh - 0.02, w + 1.0, d + 1.04, 0.3, thatchPalette);
      thatchFringe(0, 0, w + 1.0, d + 1.04, y + fh - 0.02, seed * 17 + f * 0.9, { h: 0.14, step: 0.36 });
    }
    y += fh;
  }
  const roofBase = y - rise * 0.08;
  const rw = w + eaveW,
    rd = d + eaveD;
  roofAt(0, 0, roofBase, rw, rd, rise, thatchPalette);
  thatchFringe(0, 0, rw, rd, roofBase, Math.round(seed * 89 + 11), { h: 0.22, step: 0.31 });
  // 草棚顶上压脊的草绳结
  box("#85673e", 0, roofBase + rise + 0.13, 0, 0.34, 0.085, 0.15);
  box("#9f7d4b", 0, roofBase + rise + 0.19, 0, 0.21, 0.055, 0.24);
  const mesh = flush(scene, x, 0, z);
  mesh.rotation.y = angle;
  mesh.userData.house = { x, z, w, d, angle, floors };
  mesh.userData.style = "shigu-salt-house";
  mesh.userData.masonry = "red-brick";
  mesh.userData.roofStyle = "thatch";
  const front = d / 2 + 0.56;
  const [lightL, lightR] = [
    rot(x, z, -w * 0.36, front, angle),
    rot(x, z, w * 0.36, front, angle),
  ];
  addLantern(scene, lightL[0], 1.28, lightL[1], 0.74);
  addLantern(scene, lightR[0], 1.28, lightR[1], 0.74);
  return mesh;
}
function addWindow(x, y, z, w, h) {
  box(WOOD_DARK, x, y, z + 0.032, w + 0.13, h + 0.13, 0.06);
  box("#edc178", x, y, z + 0.07, w, h, 0.025);
  box(WOOD_DARK, x, y, z + 0.088, 0.04, h, 0.03);
  box(WOOD_DARK, x, y, z + 0.088, w, 0.035, 0.03);
  box(WOOD_LIGHT, x, y - h / 2 - 0.07, z + 0.07, w + 0.2, 0.06, 0.12);
  // 石窗楣、石窗台：比木窗框更凸出一线，和红砖墙咬在一起
  box(STONE, x, y + h / 2 + 0.09, z + 0.04, w + 0.24, 0.085, 0.095);
  box(STONE_LIGHT, x, y - h / 2 - 0.105, z + 0.04, w + 0.26, 0.075, 0.125);
}
function rot(cx, cz, dx, dz, angle) {
  return [cx + dx * Math.cos(angle) + dz * Math.sin(angle), cz - dx * Math.sin(angle) + dz * Math.cos(angle)];
}

// ── 盐仓：抬高的木仓、开敞门厅、前廊与盐袋 ───────────────────────────────────
function saltWarehouse(scene, x, z, roam) {
  const w = 12.0,
    d = 5.2;
  box(STONE_DARK, 0, 0.18, 0, w + 0.6, 0.36, d + 0.6);
  box(STONE_LIGHT, 0, 0.44, 0, w + 0.26, 0.16, d + 0.26);
  const y0 = 0.52;
  // 仓身：错缝红砖砌墙 + 深木柱梁
  box(MORTAR, 0, y0 + 1.25, 0, w, 2.5, d);
  brickCourses(w, d, y0, 2.5, 8.25, { rowH: 0.42, minW: 0.62, extraW: 0.55 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(WOOD_DARK, sx * (w / 2 - 0.02), y0 + 1.25, sz * (d / 2 - 0.02), 0.26, 2.5, 0.26);
      box(WOOD_LIGHT, sx * (w / 2 - 0.02), y0 + 2.5, sz * (d / 2 - 0.02), 0.37, 0.13, 0.37);
    }
    for (let i = 1; i < 6; i++)
      box(WOOD, sx * (w / 2 - 0.01), y0 + 1.25, -d / 2 + (i * d) / 6, 0.13, 2.5, 0.12);
  }
  for (const y of [y0 + 0.92, y0 + 1.96, y0 + 2.5])
    box(WOOD_DARK, 0, y, d / 2 + 0.015, w + 0.05, 0.13, 0.075);
  // 大门与两侧敞开的门扇
  box(WOOD_DARK, 0, y0 + 1.06, d / 2 + 0.04, 4.3, 2.02, 0.1);
  box("#32241b", 0, y0 + 1.05, d / 2 + 0.094, 3.85, 1.86, 0.04);
  for (const sx of [-1, 1]) {
    box(WOOD_LIGHT, sx * 2.0, y0 + 1.05, d / 2 + 0.17, 0.78, 1.88, 0.085);
    for (let j = 0; j < 4; j++)
      box(GOLD, sx * (1.78 + (j % 2) * 0.42), y0 + 0.37 + j * 0.44, d / 2 + 0.225, 0.07, 0.07, 0.025);
  }
  addWindow(-4.6, y0 + 1.55, d / 2, 1.25, 0.62);
  addWindow(4.6, y0 + 1.55, d / 2, 1.25, 0.62);
  // Deck height is shared by residents and the walking map.
  const deckZ = z + d / 2 + 0.95;
  roam.raised.push({ x0: x - w / 2 - 0.25, x1: x + w / 2 + 0.25,
    z0: deckZ - 1.025, z1: deckZ + 1.025, y: 0.425 + 0.025 / 2 });
  // 前廊：木铺板、四柱、廊檐与台阶
  box("#9e7b55", 0, 0.34, d / 2 + 0.95, w + 0.5, 0.16, 2.05);
  for (let i = 0; i < 18; i++)
    box(i % 2 ? "#aa855d" : "#98744f", -w / 2 - 0.15 + i * 0.73, 0.425, d / 2 + 0.95, 0.71, 0.025, 2.0);
  for (const sx of [-5.25, -1.8, 1.8, 5.25]) {
    box(WOOD_DARK, sx, 1.55, d / 2 + 1.83, 0.17, 2.24, 0.17);
    box(GOLD, sx, 2.69, d / 2 + 1.83, 0.26, 0.08, 0.26);
    addLantern(scene, x + sx, 2.38, z + d / 2 + 1.83, 0.92);
  }
  box(WOOD_DARK, 0, 2.68, d / 2 + 1.83, w + 0.25, 0.16, 0.17);
  box(WOOD_DARK, 0, 2.36, d / 2 + 1.83, w + 0.25, 0.09, 0.12);
  for (const sx of [-1, 1]) box(WOOD_DARK, sx * 5.65, 1.55, d / 2 + 0.95, 0.12, 2.1, 0.12);
  box(THATCH.ink, 0, 2.85, d / 2 + 0.95, w + 0.85, 0.1, 2.05);
  for (let i = 0; i < 45; i++)
    box(i % 2 ? "#8b754f" : "#a18b64", -w / 2 - 0.3 + i * 0.29, 2.94, d / 2 + 0.95, 0.06, 0.07, 2.02);
  box(WOOD_LIGHT, 0, 0.13, d / 2 + 2.23, 3.7, 0.2, 0.62);
  box(STONE_LIGHT, 0, 0.09, d / 2 + 2.75, 4.6, 0.18, 0.46);
  roofAt(0, 0, 3.06, w + 1.7, d + 1.95, 1.4, ROOF);
  thatchFringe(0, 0, w + 1.7, d + 1.95, 3.06, 82, { h: 0.26, step: 0.33 });
  box("#85673e", 0, 4.55, 0, 1.05, 0.09, 0.2);
  const mesh = flush(scene, x, 0, z);
  mesh.userData.house = { x, z, w: w + 0.4, d: d + 0.4, angle: 0, floors: 1 };
  mesh.userData.style = "shigu-salt-warehouse";
  mesh.userData.roofStyle = "thatch";
  nameBoard(scene, "石鼓盐仓", x, 3.48, z + d / 2 + 2.16, 3.05, 0.74);
  // 廊下靠着的盐包、竹筐、斗笠
  scatterSaltSacks(scene, x - 4.2, 0.58, z + d / 2 + 0.9, 5);
  scatterSaltSacks(scene, x + 4.25, 0.58, z + d / 2 + 1.03, 3);
  return mesh;
}

// 白盐包（小规模用独立网格，为了鼓起的软包形状）
const sackGeo = new T.SphereGeometry(1, 10, 7);
const sackMat = new T.MeshStandardMaterial({ color: "#f1ead7", roughness: 0.95 });
function saltSack(parent, x, y, z, sx = 0.36, sy = 0.25, sz = 0.27, ry = 0) {
  const m = new T.Mesh(sackGeo, sackMat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  m.rotation.z = 0.07;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  attachSphere(parent, x + sx * 0.28, y + sy * 0.72, z, sx * 0.3, sy * 0.28, sz * 0.32, "#e7dfc8");
  attachBox(parent, x, y - sy * 0.92, z, sx * 1.25, 0.028, sz * 1.15, "#b99e74", { castShadow: false });
  return m;
}
function scatterSaltSacks(scene, x, y, z, n = 3) {
  const rows = [
    [-0.72, 0, 0], [0, 0, 0], [0.72, 0, 0.03],
    [-0.36, 0.48, 0.02], [0.36, 0.48, -0.02], [0, 0.96, 0],
  ];
  for (let i = 0; i < Math.min(n, rows.length); i++) {
    const [dx, dy, dz] = rows[i];
    saltSack(scene, x + dx, y + dy + 0.19, z + dz, 0.36, 0.23, 0.27, (i % 2 ? -1 : 1) * 0.12);
  }
}

// 大秤：一根立柱、一根秤杆、两只秤盘；盐仓门口的公道都在这杆秤上。
function saltScale(scene, x, z, angle = 0) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = angle;
  scene.add(g);
  attachBox(g, 0, 0.14, 0, 1.8, 0.28, 1.15, STONE_DARK);
  attachBox(g, 0, 0.32, 0, 1.55, 0.12, 0.92, STONE_LIGHT);
  attachBox(g, 0, 1.68, 0, 0.18, 2.7, 0.18, WOOD_DARK);
  attachBox(g, 0, 2.96, 0, 0.46, 0.16, 0.46, WOOD);
  attachCyl(g, 0, 3.13, 0, 0.15, 0.15, 0.18, GOLD, { radial: 12 });
  // 秤杆（略微倾斜）
  const beam = attachBox(g, 0, 3.25, 0, 4.45, 0.1, 0.11, WOOD_LIGHT);
  beam.rotation.z = 0.055;
  attachSphere(g, 0, 3.25, 0, 0.11, 0.11, 0.11, GOLD);
  for (const [sx, panY] of [[-2.05, 1.72], [2.05, 1.6]]) {
    for (const dz of [-0.17, 0.17])
      attachCyl(g, sx + (sx < 0 ? 0.06 : -0.03), (3.25 + panY) / 2 + 0.08, dz, 0.012, 0.012, 3.25 - panY + 0.15, "#6d5c48", { radial: 5, castShadow: false });
    attachCyl(g, sx, panY - 0.09, 0, 0.48, 0.38, 0.1, "#b8925b", { radial: 18 });
    attachCyl(g, sx, panY - 0.045, 0, 0.43, 0.43, 0.018, "#d3b47d", { radial: 18 });
  }
  // 左盘：一斤标准盐；右盘：石子；秤砣挂在秤杆中段
  attachSphere(g, -2.05, 1.8, 0, 0.3, 0.15, 0.27, "#f4eedf");
  attachBox(g, 1.82, 1.82, 0.02, 0.35, 0.18, 0.28, "#817c73");
  attachCyl(g, 0.9, 2.75, 0.05, 0.1, 0.14, 0.32, "#4a443c", { radial: 10 });
  attachCyl(g, 0.9, 3.08, 0.05, 0.016, 0.016, 0.34, "#6d5c48", { radial: 5, castShadow: false });
  return g;
}

// ── 石鼓台：重檐下的红漆大鼓 ─────────────────────────────────────────────────
function buildDrumTerrace(scene, roam) {
  const cx = 21,
    cz = -6.3;
  // 两层青石台基 + 南面五级台阶
  box(STONE_DARK, cx, 0.25, cz, 10.0, 0.5, 8.4);
  box(STONE, cx, 0.73, cz, 8.4, 0.46, 6.8);
  box(STONE_LIGHT, cx, 1.02, cz, 7.8, 0.12, 6.2);
  // 台基石缝
  for (let i = 0; i < 13; i++) {
    box(i % 2 ? "#b9a98e" : "#a9997f", cx - 4.7 + i * 0.79, 0.3, cz + 4.205, 0.72, 0.3, 0.025);
    box(i % 2 ? "#ad9d83" : "#9f9078", cx - 4.0 + i * 0.62, 0.77, cz + 3.405, 0.55, 0.27, 0.025);
  }
  for (let i = 0; i < 5; i++) {
    const top = ((i + 1) / 5) * 1.08;
    box("#c8b799", cx, top / 2, cz + 4.65 - i * 0.31, 3.25, top, 0.32);
    box("#d6c6a8", cx, top + 0.004, cz + 4.65 - i * 0.31, 3.25, 0.018, 0.32);
  }
  // 台沿栏板
  for (const sx of [-1, 1]) {
    box(STONE_LIGHT, cx + sx * 3.82, 1.22, cz, 0.15, 0.42, 5.6);
    box(STONE_LIGHT, cx, 1.22, cz + 3.02 * sx, 7.7, 0.42, 0.15);
  }
  // 四根朱漆大柱
  for (const sx of [-2.78, 2.78])
    for (const sz of [-1.95, 1.95]) {
      box(STONE_LIGHT, cx + sx, 1.25, cz + sz, 0.67, 0.33, 0.67);
      box(RED, cx + sx, 4.12, cz + sz, 0.34, 5.76, 0.34);
      box(GOLD, cx + sx, 1.54, cz + sz, 0.42, 0.11, 0.42);
      box(GOLD, cx + sx, 6.8, cz + sz, 0.42, 0.11, 0.42);
      box(WOOD_DARK, cx + sx, 4.82, cz + sz, 0.48, 0.14, 0.48);
    }
  for (const sz of [-1.95, 1.95]) {
    box(WOOD_DARK, cx, 6.86, cz + sz, 6.42, 0.3, 0.26);
    box(GREEN_LIKE(), cx, 6.55, cz + sz, 6.0, 0.11, 0.14);
    box(WOOD, cx, 6.28, cz + sz, 5.7, 0.085, 0.1);
  }
  for (const sx of [-2.78, 2.78]) box(WOOD_DARK, cx + sx, 6.86, cz, 0.26, 0.3, 4.2);
  // 两重草檐：屋盖抬高、进深收窄，让整面红漆大鼓从檐下完整露出来。
  roofAt(cx, cz, 7.08, 9.7, 6.8, 1.02, THATCH);
  thatchFringe(cx, cz, 9.7, 6.8, 7.08, 603, { h: 0.25, step: 0.33 });
  roofAt(cx, cz, 8.12, 6.55, 5.0, 0.96, ROOF);
  thatchFringe(cx, cz, 6.55, 5.0, 8.12, 625, { h: 0.22, step: 0.33 });
  box(GOLD, cx, 9.32, cz, 0.24, 0.62, 0.24);
  cone(GOLD, cx, 9.7, cz, 0.18, 0.34, 0.03);
  for (const sx of [-0.56, 0.56])
    cone("#c69255", cx + sx, 9.17, cz, 0.1, 0.33, 0.025);
  // 檐角悬灯
  for (const [sx, sz] of [[-3.05, -2.25], [3.05, -2.25], [-3.05, 2.25], [3.05, 2.25]]) {
    addLantern(scene, cx + sx, 6.62, cz + sz, 1.02);
  }
  const terrace = flush(scene, 0, 0, 0);
  terrace.userData.style = "shigu-drum-terrace";
  // 鼓身的支架：木雕托座与石墩
  attachBox(scene, cx, 1.42, cz - 0.2, 3.6, 0.28, 1.75, "#7c5b41");
  for (const dx of [-1.18, 1.18]) {
    attachBox(scene, cx + dx, 1.48, cz - 0.22, 0.62, 0.74, 1.48, WOOD_DARK);
    attachBox(scene, cx + dx, 1.84, cz - 0.22, 0.8, 0.16, 1.65, "#a17b50");
    attachCyl(scene, cx + dx, 2.05, cz - 0.22, 0.18, 0.26, 0.32, "#c49a5a", { radial: 10 });
  }
  // 红漆大鼓：轴沿 z，鼓面朝南（+z）
  const drumZ = cz + 0.03;
  const drumMat = new T.MeshStandardMaterial({ color: "#9d3b2c", roughness: 0.72 });
  const drum = new T.Mesh(new T.CylinderGeometry(1.58, 1.58, 1.42, 36), drumMat);
  drum.rotation.x = Math.PI / 2;
  drum.position.set(cx, 3.28, drumZ);
  drum.castShadow = true;
  drum.receiveShadow = true;
  scene.add(drum);
  for (const zz of [drumZ - 0.71, drumZ + 0.71]) {
    const hoop = new T.Mesh(new T.TorusGeometry(1.63, 0.09, 7, 40), mat(GOLD, { metalness: 0.24, roughness: 0.5 }));
    hoop.position.set(cx, 3.28, zz);
    hoop.castShadow = true;
    scene.add(hoop);
  }
  const faceMat = new T.MeshStandardMaterial({ color: "#eddcb9", roughness: 0.88 });
  const face = new T.Mesh(new T.CircleGeometry(1.53, 48), faceMat);
  face.position.set(cx, 3.28, drumZ + 0.717);
  scene.add(face);
  const backFace = new T.Mesh(new T.CircleGeometry(1.53, 48), faceMat);
  backFace.position.set(cx, 3.28, drumZ - 0.717);
  backFace.rotation.y = Math.PI;
  scene.add(backFace);
  // 鼓面上的盐霜旧痕（三圈不闭合的细环）与裂纹
  const saltLine = mat("#afc0b8", { roughness: 0.65 });
  for (const [radius, arc, turn, az] of [[1.12, 3.9, 0.4, 0.02], [0.78, 3.3, 2.4, -0.03], [0.42, 2.6, 4.8, 0.02]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, 0.026, 4, 30, arc), saltLine);
    ring.position.set(cx, 3.28, drumZ + 0.742 + az);
    ring.rotation.z = turn;
    scene.add(ring);
  }
  for (const [dx, dy, len, rz] of [[0.28, 0.42, 0.52, 0.27], [0.51, 0.08, 0.48, -0.22], [0.68, -0.2, 0.38, 0.34], [-0.3, -0.5, 0.35, -0.3]]) {
    const crack = new T.Mesh(new T.BoxGeometry(0.035, len, 0.018), mat("#5d4938"));
    crack.position.set(cx + dx, 3.28 + dy, drumZ + 0.758);
    crack.rotation.z = rz;
    scene.add(crack);
  }
  // 十八枚铜钉
  const studGeo = new T.SphereGeometry(0.082, 8, 6);
  const studMat = mat("#d6a657", { metalness: 0.28, roughness: 0.42 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const stud = new T.Mesh(studGeo, studMat);
    stud.position.set(cx + Math.cos(a) * 1.36, 3.28 + Math.sin(a) * 1.36, drumZ + 0.748);
    stud.castShadow = true;
    scene.add(stud);
  }
  // 鼓槌挂在柱旁
  for (const [dx, dz, lean] of [[-2.5, 1.7, 0.2], [2.48, 1.67, -0.15]]) {
    attachBox(scene, cx + dx, 2.1, cz + dz, 0.075, 1.45, 0.075, WOOD_LIGHT, { rz: lean });
    attachSphere(scene, cx + dx + lean * 0.6, 2.78, cz + dz, 0.17, 0.2, 0.17, "#bb4b32");
  }
  banner(scene, cx - 2.79, 4.25, cz + 2.0, 0.55, 2.25, "#a54132");
  banner(scene, cx + 2.79, 4.25, cz + 2.0, 0.55, 2.25, "#a54132");
  // 匾额挂到檐口前沿之外，镜头从东南上空看时不会被檐角遮住上半行字。
  nameBoard(scene, "石鼓台", cx, 5.63, cz + 2.6, 2.45, 0.64);
  roam.rects.push({ x: cx, z: cz, hw: 5.08, hd: 4.26, angle: 0 });
  // 铜钉 / 盐霜旧痕在缓存里用名字留作验收
  face.name = "石鼓面";
  drum.name = "石鼓";
  scene.userData.shiguDrum = drum;
  return terrace;
}
function GREEN_LIKE() {
  return "#6c5a3d";
}

// ── 石鼓楼：三层木楼，可登楼听风 ────────────────────────────────────────────────
function buildDrumTower(scene, x, z) {
  box(STONE_DARK, 0, 0.36, 0, 5.0, 0.72, 4.65);
  box(STONE_LIGHT, 0, 0.68, 0, 4.7, 0.1, 4.35);
  box(STONE_LIGHT, 0, 0.18, 2.72, 1.9, 0.36, 0.55);
  box(STONE, 0, 0.1, 3.02, 2.3, 0.22, 0.42);
  // 第一层
  let y = 0.72;
  box(MORTAR, 0, y + 1.08, 0, 3.7, 2.16, 3.45);
  brickCourses(3.7, 3.45, y, 2.16, 4.2, { rowH: 0.36, minW: 0.38, extraW: 0.3 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(WOOD_DARK, sx * 1.78, y + 1.08, sz * 1.65, 0.18, 2.16, 0.18);
  box(WOOD_DARK, 0, y + 0.1, 1.735, 3.76, 0.12, 0.08);
  box(WOOD_DARK, 0, y + 2.04, 1.735, 3.76, 0.14, 0.08);
  box(WOOD_DARK, 0, y + 0.58, 1.75, 1.25, 1.06, 0.07);
  box(WOOD_LIGHT, 0, y + 0.56, 1.79, 0.95, 0.95, 0.035);
  addWindow(-1.15, y + 1.2, 1.735, 0.62, 0.62);
  addWindow(1.15, y + 1.2, 1.735, 0.62, 0.62);
  roofAt(0, 0, y + 2.16, 4.95, 4.7, 0.57, ROOF);
  thatchFringe(0, 0, 4.95, 4.7, y + 2.16, 421, { h: 0.16, step: 0.29 });
  // 第二层与回廊
  y = 3.5;
  box(MORTAR, 0, y + 0.86, 0, 3.05, 1.72, 2.85);
  brickCourses(3.05, 2.85, y, 1.72, 7.9, { rowH: 0.34, minW: 0.34, extraW: 0.28 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(WOOD_DARK, sx * 1.47, y + 0.86, sz * 1.36, 0.16, 1.72, 0.16);
  box(WOOD_DARK, 0, y + 0.08, 1.45, 3.2, 0.11, 0.085);
  box(WOOD_DARK, 0, y + 1.65, 1.45, 3.2, 0.12, 0.085);
  // 木廊栏板
  box(WOOD_LIGHT, 0, y - 0.02, 2.1, 3.75, 0.11, 0.72);
  for (let i = 0; i < 9; i++)
    box(WOOD_DARK, -1.72 + i * 0.43, y + 0.28, 2.43, 0.065, 0.64, 0.065);
  box(WOOD_DARK, 0, y + 0.58, 2.43, 3.66, 0.09, 0.09);
  for (const sx of [-1, 1]) box(WOOD_LIGHT, sx * 1.82, y - 0.02, 0.1, 0.58, 0.1, 3.0);
  addWindow(-0.85, y + 0.84, 1.445, 0.6, 0.6);
  addWindow(0.85, y + 0.84, 1.445, 0.6, 0.6);
  roofAt(0, 0, y + 1.73, 4.2, 4.05, 0.56, ROOF);
  thatchFringe(0, 0, 4.2, 4.05, y + 1.73, 437, { h: 0.16, step: 0.29 });
  // 第三层：四面开敞的听风楼，挂一面小铜锣
  y = 5.78;
  box(WOOD_LIGHT, 0, y + 0.02, 0, 2.7, 0.12, 2.5);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(RED, sx * 1.05, y + 0.95, sz * 0.96, 0.19, 1.86, 0.19);
  for (const sz of [-1, 1]) {
    box(WOOD_DARK, 0, y + 1.81, sz * 0.96, 2.35, 0.13, 0.16);
    box(WOOD_DARK, 0, y + 0.94, sz * 0.96, 2.15, 0.08, 0.09);
    for (let i = -3; i <= 3; i++) box(WOOD_DARK, i * 0.31, y + 0.58, sz * 0.96, 0.055, 0.77, 0.055);
  }
  for (const sx of [-1, 1]) {
    box(WOOD_DARK, sx * 1.05, y + 1.81, 0, 0.16, 0.13, 2.05);
    box(WOOD_DARK, sx * 1.05, y + 0.94, 0, 0.09, 0.08, 1.95);
  }
  attachCyl(scene, x, y + 1.05, z, 0.26, 0.26, 0.09, mat("#b38a54", { metalness: 0.2 }), { rx: Math.PI / 2 });
  attachCyl(scene, x, y + 0.6, z + 0.35, 0.025, 0.025, 0.72, WOOD_DARK, { radial: 5, castShadow: false });
  attachCyl(scene, x, y + 0.24, z + 0.35, 0.075, 0.06, 0.18, "#a38255", { radial: 8 });
  roofAt(0, 0, y + 1.92, 3.7, 3.48, 1.25, ROOF);
  thatchFringe(0, 0, 3.7, 3.48, y + 1.92, 453, { h: 0.18, step: 0.29 });
  box(GOLD, 0, y + 3.4, 0, 0.17, 0.46, 0.17);
  cone(GOLD, 0, y + 3.75, 0, 0.14, 0.32, 0.025);
  // 楼外风灯与旗
  addLantern(scene, x - 1.86, 2.98, z + 1.95, 0.91);
  addLantern(scene, x + 1.86, 2.98, z + 1.95, 0.91);
  addLantern(scene, x, 5.65, z + 1.67, 0.95);
  const m = flush(scene, x, 0, z);
  m.userData.style = "shigu-drum-tower";
  m.userData.house = { x, z, w: 5.1, d: 4.75, angle: 0, floors: 3 };
  banner(scene, x - 1.15, 4.55, z + 1.46, 0.5, 1.45, "#a64032");
  banner(scene, x + 1.15, 4.55, z + 1.46, 0.5, 1.45, "#a64032");
  // 楼檐层层挑出，名牌向前挪到檐口之外，不躲在瓦檐后面。
  nameBoard(scene, "石鼓楼", x, 4.72, z + 2.16, 2.15, 0.56);
  return m;
}

// ── 半盏茶摊：半披雨棚、铜壶白汽、方桌条凳 ─────────────────────────────────────
function buildTeaStall(scene, x, z, roam) {
  // 用 models.box 的局部坐标搭棚，最后一次 flush。
  const wood = "#6b4a35";
  box(STONE_DARK, 0, 0.06, 0, 5.35, 0.12, 4.75);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) box(wood, sx * 2.42, 1.4, sz * 2.05, 0.16, 2.65, 0.16);
  for (const sx of [-2.42, 2.42]) box(wood, sx, 2.66, 0, 0.15, 0.15, 4.24);
  for (const sz of [-2.05, 2.05]) box(wood, 0, 2.66, sz, 5.0, 0.15, 0.15);
  // 草棚顶：两级，稻草是晒干的芦苇黄
  roofAt(0, 0, 2.72, 5.9, 5.15, 0.72, THATCH);
  thatchFringe(0, 0, 5.9, 5.15, 2.72, 731, { h: 0.21, step: 0.31 });
  roofAt(0, 0, 3.22, 3.6, 3.1, 0.36, THATCH);
  thatchFringe(0, 0, 3.6, 3.1, 3.22, 733, { h: 0.15, step: 0.31 });
  // 柜台与后灶
  box(WOOD_DARK, 0.42, 0.46, 1.58, 3.9, 0.9, 0.68);
  box(WOOD_PALE, 0.42, 0.94, 1.58, 4.08, 0.09, 0.86);
  for (let i = -2; i <= 2; i++) box(WOOD, i * 0.72, 0.45, 1.22, 0.07, 0.86, 0.05);
  box(STONE_DARK, -1.92, 0.42, 1.36, 0.9, 0.84, 0.74);
  box("#b0a18a", -1.92, 0.88, 1.36, 0.99, 0.13, 0.83);
  box("#3d2a20", -1.92, 0.43, 1.75, 0.46, 0.28, 0.06);
  // 方桌条凳：靠左一张，右一张
  for (const [tx, tz] of [[-1.28, -0.66], [1.25, -0.55]]) {
    box(WOOD_DARK, tx, 0.7, tz, 1.38, 0.09, 0.87);
    box(WOOD_LIGHT, tx, 0.76, tz, 1.38, 0.022, 0.87);
    for (const dx of [-0.55, 0.55])
      for (const dz of [-0.31, 0.31]) box(WOOD_DARK, tx + dx, 0.35, tz + dz, 0.095, 0.65, 0.095);
    for (const dz of [-0.62, 0.62]) {
      box(WOOD_LIGHT, tx, 0.43, tz + dz, 1.18, 0.08, 0.25);
      for (const dx of [-0.44, 0.44]) box(WOOD_DARK, tx + dx, 0.21, tz + dz, 0.08, 0.4, 0.2);
    }
  }
  const m = flush(scene, x, 0, z);
  m.userData.style = "shigu-tea-stall";
  // 茶壶、茶碗、蒸笼（独立网格）
  const group = new T.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  for (const [tx, tz] of [[-1.28, -0.66], [1.25, -0.55]]) {
    attachCyl(group, tx - 0.2, 0.9, tz, 0.14, 0.19, 0.18, "#7e5b41", { radial: 12 });
    attachCyl(group, tx - 0.2, 1.0, tz, 0.09, 0.14, 0.06, "#503929", { radial: 12 });
    attachBox(group, tx - 0.38, 0.94, tz, 0.2, 0.035, 0.05, "#503929");
    for (const [dx, dz] of [[0.22, 0.14], [0.16, -0.2], [-0.02, 0.05]])
      attachCyl(group, tx + dx, 0.81, tz + dz, 0.07, 0.05, 0.055, "#e9dcc1", { radial: 10 });
  }
  attachSphere(group, 0.35, 1.12, 1.6, 0.25, 0.19, 0.25, "#b98753", { material: { metalness: 0.25, roughness: 0.45 } });
  attachCyl(group, 0.35, 1.25, 1.6, 0.09, 0.16, 0.12, "#b98753", { radial: 10 });
  attachCyl(group, 0.58, 1.16, 1.6, 0.04, 0.05, 0.36, "#b98753", { rz: Math.PI / 2.6, radial: 8 });
  for (let i = 0; i < 4; i++)
    attachSphere(group, 0.35 + (i % 2 ? 0.07 : -0.04), 1.42 + i * 0.14, 1.6 + (i % 2 ? 0.04 : 0), 0.12 + i * 0.04, 0.09 + i * 0.03, 0.12 + i * 0.04, "#f6eddc", { material: { transparent: true, opacity: 0.25, depthWrite: false, roughness: 1 } });
  // 案上茶罐、茶则
  for (let i = 0; i < 4; i++) {
    attachCyl(group, -0.7 + i * 0.55, 1.11, 1.57, 0.085, 0.1, 0.19, i % 2 ? "#7f5e45" : "#a68056", { radial: 10 });
    attachCyl(group, -0.7 + i * 0.55, 1.215, 1.57, 0.06, 0.085, 0.035, "#5e4432", { radial: 10 });
  }
  addLantern(scene, x - 2.3, 2.25, z + 2.22, 0.85);
  addLantern(scene, x + 2.3, 2.25, z + 2.22, 0.85);
  // 从另一侧环视时茶棚的一根前柱会切到末字，名牌向外挪出半个柱宽。
  nameBoard(scene, "半盏茶", x, 2.22, z + 2.6, 1.75, 0.52);
  // 路牌、柱脚与桌凳的碰撞
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      roam.rects.push({ x: x + sx * 2.42, z: z + sz * 2.05, hw: 0.13, hd: 0.13, angle: 0 });
  roam.rects.push({ x: x + 0.42, z: z + 1.58, hw: 1.96, hd: 0.36, angle: 0 });
  roam.rects.push({ x: x - 1.28, z: z - 0.66, hw: 0.68, hd: 0.47, angle: 0 });
  roam.rects.push({ x: x + 1.25, z: z - 0.55, hw: 0.68, hd: 0.47, angle: 0 });
  return m;
}

// ── 盐仓议事棚：棚下长案，四面来风 ─────────────────────────────────────────────
function buildCouncilShed(scene, x, z, roam) {
  const wood = "#6b4b35";
  for (const sx of [-3.6, -1.2, 1.2, 3.6]) {
    for (const sz of [-2.1, 2.1]) box(wood, sx, 1.3, sz, 0.16, 2.6, 0.16);
    box(wood, sx, 2.58, 0, 0.13, 0.14, 4.4);
    roam.rects.push({ x: x + sx, z: z - 2.1, hw: 0.12, hd: 0.12, angle: 0 });
    roam.rects.push({ x: x + sx, z: z + 2.1, hw: 0.12, hd: 0.12, angle: 0 });
  }
  for (const sz of [-2.1, 2.1]) box(wood, 0, 2.58, sz, 7.4, 0.14, 0.14);
  roofAt(0, 0, 2.68, 8.5, 5.2, 0.8, THATCH);
  thatchFringe(0, 0, 8.5, 5.2, 2.68, 811, { h: 0.21, step: 0.33 });
  // 四面的半截竹帘 / 挡风草帘
  for (const [sx, w] of [[-0.6, 2.6], [0.7, 2.2]])
    box("#b9a176", sx, 1.95, -2.11, w, 1.15, 0.04);
  // 拼接长案（两张拼在一起）与长凳
  box(WOOD_DARK, 0, 0.72, 0.1, 5.8, 0.1, 1.12);
  box(WOOD_LIGHT, 0, 0.79, 0.1, 5.8, 0.035, 1.12);
  for (const sx of [-2.5, 0, 2.5])
    for (const sz of [-0.4, 0.4]) box(WOOD_DARK, sx, 0.38, 0.1 + sz, 0.13, 0.72, 0.13);
  for (const sz of [-1.05, 1.28]) {
    box(WOOD_LIGHT, 0, 0.44, 0.1 + sz, 5.1, 0.08, 0.27);
    for (const sx of [-2.2, 0, 2.2]) box(WOOD_DARK, sx, 0.22, 0.1 + sz, 0.1, 0.43, 0.23);
  }
  // 案上的盐册与秤砣
  for (let i = 0; i < 4; i++) {
    box("#7a5a3d", -1.9 + i * 1.15, 0.812, 0.02 + (i % 2) * 0.25, 0.62, 0.025, 0.42);
    box("#e8d8b4", -1.9 + i * 1.15, 0.83, 0.02 + (i % 2) * 0.25, 0.53, 0.02, 0.35);
  }
  box("#4d463e", 1.65, 0.87, 0.42, 0.2, 0.16, 0.18);
  box("#4d463e", -0.65, 0.87, -0.2, 0.17, 0.14, 0.16);
  const m = flush(scene, x, 0, z);
  m.userData.style = "shigu-council-shed";
  roam.rects.push({ x, z: z + 0.1, hw: 2.95, hd: 0.82, angle: 0 });
  roam.rects.push({ x, z: z - 0.95, hw: 2.6, hd: 0.17, angle: 0 });
  roam.rects.push({ x, z: z + 1.38, hw: 2.6, hd: 0.17, angle: 0 });
  // 草檐和垂穗会盖住上半行字，名牌移到棚口最前沿。
  nameBoard(scene, "盐仓议事棚", x, 2.74, z + 2.72, 2.25, 0.52);
  addLantern(scene, x - 3.1, 1.9, z + 2.18, 0.76);
  addLantern(scene, x + 3.1, 1.9, z + 2.18, 0.76);
  return m;
}

// ── 晒盐坡：三行三列的白格子盐池 ──────────────────────────────────────────────
function buildSaltPans(scene, roam) {
  const cx = -52.05,
    top = -14.2,
    cw = 4.5,
    cd = 3.16,
    gx = 4.88,
    gz = 3.58;
  const brine = new T.MeshStandardMaterial({ color: "#bdcfc2", roughness: 0.34, metalness: 0.04 });
  const brinePale = new T.MeshStandardMaterial({ color: "#d5dfd0", roughness: 0.42 });
  const saltCrust = mat("#efe8d4", { roughness: 0.95 });
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const x = cx + (c - 1) * gx;
      const z = top + cd / 2 + r * gz;
      const lift = (2 - r) * 0.035;
      // 池埂与木框
      box(r % 2 ? "#b8a68a" : "#a9977c", x, 0.085 + lift, z, cw + 0.3, 0.17, cd + 0.3);
      box("#cab89b", x, 0.177 + lift, z, cw + 0.05, 0.035, cd + 0.05);
      for (const sz of [-1, 1])
        for (let i = 0; i < 4; i++)
          box("#897457", x - cw / 2 + 0.32 + i * (cw / 4), 0.19 + lift, z + sz * (cd / 2 + 0.01), 0.055, 0.05, 0.04);
      // 盐池：卤水 + 白霜结晶
      const y = 0.239 + lift;
      box(c % 2 ? "#c9d8cc" : "#b7cabd", x, y, z, cw - 0.38, 0.016, cd - 0.38);
      // 池角拢起的盐堆
      cone("#f6f0e0", x - cw * 0.28, y + 0.18, z - cd * 0.18, 0.42, 0.36, 0.02);
      cone("#efe7d5", x - cw * 0.1, y + 0.11, z - cd * 0.23, 0.27, 0.23, 0.015);
      // 白花花的盐霜格子
      for (let i = 0; i < 5; i++) {
        const px = x - cw * 0.27 + ((i + r + c) % 4) * cw * 0.17;
        const pz = z + ((i * 3 + r) % 5 - 2) * cd * 0.115;
        box(i % 2 ? "#f3ecda" : "#ece3cd", px, y + 0.015, pz, 0.44 + (i % 2) * 0.24, 0.012, 0.19 + ((i + c) % 3) * 0.1);
      }
      // 木耙斜倚在池埂
      if ((r + c) % 2 === 0) {
        attachBox(scene, x + cw * 0.2, 0.55 + lift, z + cd * 0.1, 0.055, 0.91, 0.055, WOOD, { rz: 0.28 });
        box(WOOD_DARK, x + cw * 0.33, 0.11 + lift, z + cd * 0.1, 0.6, 0.065, 0.11);
      }
      // 木桶
      cone("#8d6846", x + cw * 0.28, 0.37 + lift, z + cd * 0.17, 0.25, 0.38, 0.295);
      cone("#6e4e34", x + cw * 0.28, 0.55 + lift, z + cd * 0.17, 0.255, 0.035, 0.255);
    }
  // 坡沿挡墙与木担、扁担
  box("#9c8a72", cx - 7.12, 0.33, -9.1, 0.32, 0.66, 10.8);
  box(STONE_DARK, cx, 0.16, -14.65, 14.1, 0.36, 0.34);
  for (const [bx, bz, a] of [[-48.0, -2.5, 0.4], [-55.6, -2.3, -0.2], [-44.9, -2.3, -0.12]]) {
    attachBox(scene, bx, 0.51, bz, 0.075, 0.91, 0.075, WOOD, { rx: 0.22 });
    attachBox(scene, bx + 0.27, 0.51, bz + 0.08, 0.075, 0.91, 0.075, WOOD, { rx: 0.22 });
    box(WOOD_DARK, bx + 0.13, 0.91, bz + 0.12, 0.93, 0.07, 0.075, a);
  }
  const m = flush(scene, 0, 0, 0);
  m.userData.style = "shigu-salt-pans";
  roam.rects.push({ x: cx, z: -9.1, hw: 7.05, hd: 5.4, angle: 0 });
  nameBoard(scene, "晒盐坡", -45.95, 1.32, -2.52, 1.5, 0.52);
  attachBox(scene, -45.95, 0.54, -2.55, 0.11, 1.05, 0.11, WOOD_DARK);
  roam.circles.push({ x: -45.95, z: -2.55, r: 0.13 });
  return m;
}

// ── 旧盐仓：塌了一角屋檐的老仓，梁上挂着三枚旧鼓钉 ─────────────────────────────
function buildOldStore(scene, x, z, roam) {
  const w = 6.8,
    d = 4.2;
  box(STONE_DARK, 0, 0.12, 0, w + 0.4, 0.24, d + 0.4);
  box(STONE, 0, 0.3, 0, w + 0.15, 0.14, d + 0.15);
  box(MORTAR, 0, 1.43, 0, w, 2.26, d);
  brickCourses(w, d, 0.3, 2.26, 16.4, { rowH: 0.38, minW: 0.48, extraW: 0.42 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(WOOD_DARK, sx * (w / 2 - 0.04), 1.43, sz * (d / 2 - 0.04), 0.2, 2.26, 0.2);
  for (let i = 0; i < 5; i++)
    box(i % 2 ? WOOD : WOOD_LIGHT, -w / 2 + 0.35 + i * 1.5, 1.43, d / 2 + 0.02, 0.14, 2.26, 0.075);
  box(WOOD_DARK, 0, 2.54, d / 2 + 0.02, w + 0.08, 0.15, 0.085);
  box("#3a2920", 0, 1.25, d / 2 + 0.07, 1.6, 2.1, 0.08);
  box(WOOD_LIGHT, -0.85, 1.22, d / 2 + 0.19, 0.62, 1.99, 0.075, 0.5);
  // 塌了一角的草棚：右侧只余半截稻草，露出断梁
  roofAt(-0.9, 0, 2.62, w * 0.78, d + 1.0, 0.9, THATCH_DARK);
  thatchFringe(-0.9, 0, w * 0.78, d + 1.0, 2.62, 164, { h: 0.18, step: 0.32 });
  roofAt(1.6, 0, 3.26, w * 0.38, d * 0.52, 0.33, THATCH);
  thatchFringe(1.6, 0, w * 0.38, d * 0.52, 3.26, 168, { h: 0.14, step: 0.32 });
  attachBox(scene, x + 1.75, 2.78, z + 0.3, 1.3, 0.12, 0.12, WOOD_DARK, { rz: -0.33 });
  attachBox(scene, x + 2.55, 2.75, z + 0.95, 0.14, 0.52, 0.14, WOOD_DARK, { rz: 0.19 });
  for (let i = 0; i < 3; i++) {
    box("#b28a4a", 1.85 + i * 0.5, 2.62 - i * 0.12, d / 2 + 0.09, 0.075, 0.22, 0.075);
  }
  // 梁上三枚旧铜钉（挂在临街的明梁）
  for (let i = 0; i < 3; i++) {
    box("#b28a4a", -1.1 + i * 0.72, 2.29, d / 2 + 0.14, 0.07, 0.17, 0.07);
  }
  const m = flush(scene, x, 0, z);
  m.userData.style = "shigu-old-store";
  m.userData.masonry = "red-brick";
  m.userData.roofStyle = "thatch";
  m.userData.house = { x, z, w: w + 0.15, d: d + 0.15, angle: 0, floors: 1 };
  // 草檐会擦掉末尾和两侧笔画，抬高少许让整块匾露出。
  nameBoard(scene, "旧盐仓", x, 2.96, z + d / 2 + 0.16, 1.75, 0.5);
  addLantern(scene, x - 2.6, 2.2, z + d / 2 + 0.5, 0.78);
  // 散落的旧盐包与木棋盘筐
  scatterSaltSacks(scene, x + 2.25, 0.38, z + d / 2 + 0.7, 2);
  return m;
}

// ── 石鼓盐井：小草棚、木辘轳与白盐堆，代替了旧渡口 ────────────────────────────
function buildSaltWell(scene, roam) {
  const wx = 1.2, wz = 25.0;
  attachCyl(scene, wx, 0.065, wz, 2.38, 2.62, 0.13, STONE_DARK, { radial: 20 });
  attachCyl(scene, wx, 0.18, wz, 2.17, 2.32, 0.1, STONE_LIGHT, { radial: 20 });
  attachCyl(scene, wx, 0.5, wz, 0.9, 0.98, 0.56, STONE, { radial: 18 });
  attachCyl(scene, wx, 0.795, wz, 0.94, 0.94, 0.06, "#c7b89d", { radial: 18 });
  attachCyl(scene, wx, 0.83, wz, 0.69, 0.69, 0.028, "#69675d", { radial: 18 });
  attachCyl(scene, wx, 0.845, wz, 0.55, 0.55, 0.014, "#8b8d82", { radial: 18 });
  // 井台边的白盐堆
  for (const [dx, dz, r, h, c] of [[2.1, 1.1, 0.74, 0.45, "#efe6d1"], [2.85, 0.35, 0.6, 0.36, "#e8ddc2"], [-2.25, 1.25, 0.6, 0.36, "#eee5cf"]])
    attachCyl(scene, wx + dx, 0.18 + h / 2, wz + dz, 0.05, r, h, c, { radial: 12 });
  // 四根木柱的草棚
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      attachBox(scene, wx + sx * 1.46, 1.45, wz + sz * 1.06, 0.15, 2.6, 0.15, WOOD_DARK);
      attachBox(scene, wx + sx * 1.46, 0.25, wz + sz * 1.06, 0.27, 0.24, 0.27, STONE_DARK);
    }
  for (const sz of [-1, 1]) attachBox(scene, wx, 2.7, wz + sz * 1.06, 3.2, 0.14, 0.14, WOOD_DARK);
  for (const sx of [-1, 1]) attachBox(scene, wx + sx * 1.46, 2.7, wz, 0.14, 0.14, 2.12, WOOD_DARK);
  // 辘轳、井绳与吊桶
  attachCyl(scene, wx, 2.05, wz, 0.14, 0.14, 2.95, WOOD_LIGHT, { rz: Math.PI / 2, radial: 10 });
  attachCyl(scene, wx - 0.75, 2.05, wz, 0.22, 0.22, 0.08, WOOD_DARK, { rz: Math.PI / 2, radial: 10 });
  attachCyl(scene, wx + 0.78, 2.05, wz, 0.22, 0.22, 0.08, WOOD_DARK, { rz: Math.PI / 2, radial: 10 });
  attachBox(scene, wx + 1.55, 1.93, wz, 0.07, 0.6, 0.07, WOOD_DARK, { rz: 0.08 });
  attachBox(scene, wx + 1.78, 2.18, wz + 0.2, 0.3, 0.07, 0.07, WOOD_DARK);
  attachCyl(scene, wx, 1.54, wz, 0.028, 0.028, 0.95, "#c8b28d", { radial: 5, castShadow: false });
  attachCyl(scene, wx, 0.9, wz, 0.2, 0.16, 0.32, WOOD, { radial: 10 });
  attachCyl(scene, wx, 1.08, wz, 0.03, 0.03, 0.2, WOOD_DARK, { radial: 4 });
  // 挂在棚柱上的风灯
  addLantern(scene, wx + 1.46, 2.32, wz + 1.06, 0.85);
  // 草棚顶
  roofAt(0, 0, 2.82, 4.25, 3.9, 0.75, THATCH);
  thatchFringe(0, 0, 4.25, 3.9, 2.82, 1711, { h: 0.22, step: 0.31 });
  flush(scene, wx, 0, wz).userData.style = "shigu-salt-well";
  // 井边的木牌
  nameBoard(scene, "石鼓盐井", wx - 5.4, 1.78, wz - 2.5, 2.2, 0.6);
  for (const dx of [-1.05, 1.05]) attachBox(scene, wx - 5.4 + dx, 1.0, wz - 2.5, 0.12, 1.95, 0.12, WOOD_DARK);
  roam.circles.push({ x: wx, z: wz, r: 2.62 });
  roam.rects.push({ x: wx - 5.4, z: wz - 2.5, hw: 1.2, hd: 0.1, angle: 0 });
  // 扁担、木桶与倚在墙角的盐袋
  saltSack(scene, wx - 2.85, 0.42, wz + 1.9, 0.36, 0.23, 0.27, -0.15);
  saltSack(scene, wx + 3.2, 0.42, wz + 1.7, 0.36, 0.23, 0.27, 0.1);
  attachCyl(scene, wx + 3.65, 0.28, wz - 0.3, 0.25, 0.21, 0.36, "#8d6744", { radial: 10 });
  return null;
}

// ── 月牙泉：盆地西南的一弯碧水、沙舌草亭、芦苇与月泉灯 ───────────────────────────
function buildCrescentSpring(scene, roam) {
  const sx = -29.0, sz = 27.2, rx = 8.8, rz = 3.6;
  const rnd = (i) => {
    const v = Math.sin(i * 12.9898 + 4.17) * 43758.5453;
    return v - Math.floor(v);
  };
  // 湖面：仍是镇上统一的动态 lake 水面材质，但只此一汪月牙，不再有河道。
  townWater(scene, sx, sz, rx * 2, rz * 2, 0.012, true);
  const springWater = scene.children[scene.children.length - 1];
  springWater.name = "月牙泉水面";
  springWater.userData.style = "shigu-crescent-spring";
  // 把中间偏北的沙舌盖在湖面上：外椭圆减去沙舌，只留下南侧一弯水。
  const ix = sx + 0.8, iz = sz - 1.1, irx = 7.0, irz = 2.75;
  const ig = new T.CircleGeometry(1, 64);
  ig.scale(irx, irz, 1);
  const ip = ig.attributes.position, iuv = ig.attributes.uv;
  for (let i = 0; i < ip.count; i++) iuv.setXY(i, (ix + ip.getX(i)) / 15, (iz - ip.getY(i)) / 15);
  const isle = new T.Mesh(ig, new T.MeshStandardMaterial());
  isle.rotation.x = -Math.PI / 2;
  isle.position.set(ix, 0.032, iz);
  isle.receiveShadow = true;
  isle.userData.surface = "grass";
  isle.name = "月牙泉沙舌";
  scene.add(isle);
  // 外沿的石子岸线
  for (let i = 0; i < 76; i++) {
    const a = (i / 76) * Math.PI * 2 + (rnd(i) - 0.5) * 0.045;
    const rr = 1 + (rnd(i + 20) - 0.5) * 0.035;
    const px = sx + Math.cos(a) * rx * rr, pz = sz + Math.sin(a) * rz * rr;
    const s = 0.14 + rnd(i + 30) * 0.25;
    attachSphere(scene, px, 0.04 + s * 0.22, pz, s, s * 0.55, s * (0.75 + rnd(i + 40) * 0.3), ["#c7b79d", "#ac9c83", "#998a75", "#b8a78c"][i % 4]);
    if (i % 3 === 0) {
      const s2 = 0.08 + rnd(i + 50) * 0.12;
      attachSphere(scene, sx + Math.cos(a + 0.055) * rx * (rr + 0.035), 0.03 + s2 * 0.3, sz + Math.sin(a + 0.055) * rz * (rr + 0.035), s2, s2 * 0.6, s2, "#d1c2aa");
    }
  }
  // 沙舌边的小石子
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    attachSphere(scene, ix + Math.cos(a) * irx * 0.985, 0.04, iz + Math.sin(a) * irz * 0.97, 0.12 + rnd(i) * 0.15, 0.055, 0.1 + rnd(i + 2) * 0.08, i % 2 ? "#b7a78c" : "#9d8e76");
  }
  // 月泉亭：沙舌上的六柱草亭与亭中石桌
  const px = sx + 1.55, pz = sz - 0.7;
  attachCyl(scene, px, 0.06, pz, 2.05, 2.3, 0.13, STONE_DARK, { radial: 16 });
  attachCyl(scene, px, 0.14, pz, 1.95, 2.04, 0.06, STONE_LIGHT, { radial: 16 });
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    const qx = px + Math.cos(a) * 1.5, qz = pz + Math.sin(a) * 1.5;
    attachCyl(scene, qx, 0.29, qz, 0.21, 0.23, 0.14, STONE_DARK, { radial: 8 });
    attachCyl(scene, qx, 1.26, qz, 0.08, 0.105, 1.85, RED, { radial: 8 });
    attachCyl(scene, qx, 0.37, qz, 0.16, 0.16, 0.05, GOLD, { radial: 10 });
    attachBox(scene, qx, 2.18, qz, 0.22, 0.11, 0.22, WOOD_DARK);
    if (i === 0 || i === 2) addLantern(scene, qx, 1.86, qz, 0.55);
  }
  attachCyl(scene, px, 2.18, pz, 1.68, 1.68, 0.12, WOOD_DARK, { radial: 12 });
  attachCone(scene, px, 2.98, pz, 2.03, 1.3, "#b9945b", { radial: 12 });
  attachCyl(scene, px, 2.4, pz, 1.94, 2.18, 0.22, "#c8a567", { radial: 12, open: true });
  attachCyl(scene, px, 2.34, pz, 1.97, 1.97, 0.08, "#8c6c40", { radial: 12 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    attachBox(scene, px + Math.cos(a) * 1.95, 2.27 - (i % 3) * 0.025, pz + Math.sin(a) * 1.95, 0.27, 0.2 + (i % 2) * 0.06, 0.065, STRAW[i % STRAW.length], { ry: Math.PI / 2 - a });
  }
  attachSphere(scene, px, 3.65, pz, 0.15, 0.2, 0.15, GOLD);
  attachCone(scene, px, 3.86, pz, 0.09, 0.32, GOLD, { radial: 8 });
  attachCyl(scene, px, 0.56, pz, 0.48, 0.42, 0.48, STONE, { radial: 12 });
  attachCyl(scene, px, 0.83, pz, 0.55, 0.55, 0.06, STONE_LIGHT, { radial: 12 });
  attachBox(scene, px, 0.87, pz, 0.34, 0.035, 0.24, "#d8c192");
  for (const [dx, dz] of [[-1.02, 0.06], [1.02, 0.06], [0.04, -0.82]])
    attachCyl(scene, px + dx, 0.48, pz + dz, 0.215, 0.25, 0.34, STONE_DARK, { radial: 10 });
  // 旧名牌整个缩在攒尖亭顶里；降到檐下前柱间，露出一整行“月泉亭”。
  nameBoard(scene, "月泉亭", px, 1.5, pz + 1.7, 1.22, 0.36);
  // 月牙泉木牌
  const bx = sx + 4.6, bz = sz - rz - 0.45;
  nameBoard(scene, "月牙泉", bx, 1.62, bz, 2.25, 0.6);
  for (const dx of [-1.05, 1.05]) attachBox(scene, bx + dx, 0.92, bz, 0.12, 1.8, 0.12, WOOD_DARK);
  attachBox(scene, bx, 0.22, bz, 2.7, 0.14, 0.34, STONE_DARK);
  // 水面上的睡莲与两朵粉莲
  for (const [dx, dz, r, c] of [[-3.1, 2.4, 0.38, "#708a55"], [-1.4, 2.85, 0.3, "#7c9560"], [0.7, 2.5, 0.36, "#6b8452"], [2.5, 2.55, 0.28, "#819864"], [4.5, 2.05, 0.4, "#738c58"], [-5.0, 1.7, 0.3, "#7a9160"], [5.9, 1.15, 0.24, "#6c8552"]]) {
    attachCyl(scene, sx + dx, 0.037, sz + dz, r, r, 0.022, c, { radial: 11 });
    if (r > 0.33) {
      attachCyl(scene, sx + dx + 0.08, 0.042, sz + dz - 0.04, r * 0.62, r * 0.62, 0.024, c, { radial: 11 });
      attachSphere(scene, sx + dx - 0.05, 0.07, sz + dz + 0.04, 0.065, 0.055, 0.065, "#e2a1a1");
    }
  }
  // 泉边芦苇丛
  const reeds = [[-35.4, 29.3, 5], [-33.5, 30.4, 4], [-22.2, 29.9, 5], [-20.7, 27.2, 4], [-37.1, 26.0, 3], [-25.4, 24.9, 3], [-31.5, 30.5, 4]];
  for (const [cx, cz, n] of reeds)
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * 0.14 + (rnd(i + cx) - 0.5) * 0.07;
      const dz = (rnd(i + cz) - 0.5) * 0.28;
      const h = 0.62 + rnd(i + cx + cz) * 0.72;
      attachCyl(scene, cx + dx, 0.035 + h / 2, cz + dz, 0.018, 0.03, h, i % 2 ? "#6f8150" : "#89935b", { radial: 4 });
      attachCyl(scene, cx + dx, 0.04 + h + 0.1, cz + dz, 0.045, 0.035, 0.24, "#795937", { radial: 5 });
    }
  // 整湾泉水面与沙舌一起作为不可踩的景观；留出北岸与木牌前的看台。
  for (let k = 0; k < 9; k++) {
    const dx = -7.2 + k * 1.8;
    const hh = rz * Math.sqrt(Math.max(0.08, 1 - (dx / rx) ** 2));
    roam.circles.push({ x: sx + dx, z: sz, r: hh + 0.22 });
  }
  roam.rects.push({ x: bx, z: bz, hw: 1.16, hd: 0.1, angle: 0 });
  scene.userData.shiguSpring = { x: sx, z: sz, rx, rz, island: { x: ix, z: iz, rx: irx, rz: irz } };
  return null;
}

// ── 望沙亭：六角亭、亭柱上的名字、空着的一列 ──────────────────────────────────
function buildPavilion(scene, x, z, roam) {
  const wood = mat("#73432f");
  const stone = mat("#b4a487");
  const stoneDark = mat("#8a7c66");
  const brass = mat("#d2a252", { metalness: 0.25, roughness: 0.5 });
  // 六角台基（稍矮，可拾级而上）
  const baseGeo = new T.CylinderGeometry(3.03, 3.15, 0.22, 6);
  const base = new T.Mesh(baseGeo, stoneDark);
  base.position.set(x, 0.1, z);
  base.rotation.y = Math.PI / 6;
  base.castShadow = true;
  base.receiveShadow = true;
  scene.add(base);
  const base2 = new T.Mesh(new T.CylinderGeometry(2.78, 2.78, 0.08, 6), stone);
  base2.position.set(x, 0.25, z);
  base2.rotation.y = Math.PI / 6;
  base2.receiveShadow = true;
  scene.add(base2);
  // 南面台阶
  attachBox(scene, x, 0.11, z + 3.0, 1.75, 0.22, 0.55, STONE_LIGHT);
  attachBox(scene, x, 0.05, z + 3.35, 2.0, 0.14, 0.5, STONE);
  // 六根朱柱
  const posts = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    const px = x + Math.cos(a) * 2.18,
      pz = z + Math.sin(a) * 2.18;
    posts.push([px, pz]);
    attachCyl(scene, px, 0.31, pz, 0.16, 0.17, 0.13, STONE_DARK, { radial: 8 });
    attachCyl(scene, px, 1.51, pz, 0.095, 0.105, 2.27, RED, { radial: 10 });
    attachBox(scene, px, 2.59, pz, 0.25, 0.11, 0.25, WOOD_DARK);
    attachBox(scene, px, 0.52, pz, 0.27, 0.14, 0.27, GOLD);
    addLantern(scene, px, 2.16, pz, 0.7);
    roam.circles.push({ x: px, z: pz, r: 0.18 });
  }
  // 柱顶横枋
  const radius = 2.16;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    const b = a + Math.PI / 3;
    const mx = x + (Math.cos(a) + Math.cos(b)) * radius * 0.5;
    const mz = z + (Math.sin(a) + Math.sin(b)) * radius * 0.5;
    const len = radius; // regular hexagon side = radius
    attachBox(scene, mx, 2.63, mz, len + 0.08, 0.12, 0.13, WOOD_DARK, { ry: -(a + b) / 2 + Math.PI / 2 });
    attachBox(scene, mx, 2.3, mz, len - 0.14, 0.075, 0.09, WOOD, { ry: -(a + b) / 2 + Math.PI / 2 });
  }
  // 六角攒尖顶：下檐、上檐、金顶与六只翘角
  const lower = new T.Mesh(new T.ConeGeometry(3.55, 1.05, 6), mat("#c1a366", { flatShading: true }));
  lower.position.set(x, 3.23, z);
  lower.rotation.y = Math.PI / 6;
  lower.castShadow = true;
  scene.add(lower);
  const upper = new T.Mesh(new T.ConeGeometry(2.25, 1.05, 6), mat("#ad8e57", { flatShading: true }));
  upper.position.set(x, 3.88, z);
  upper.rotation.y = Math.PI / 6;
  upper.castShadow = true;
  scene.add(upper);
  attachCyl(scene, x, 4.55, z, 0.16, 0.22, 0.18, GOLD, { radial: 10 });
  attachSphere(scene, x, 4.77, z, 0.16, 0.2, 0.16, GOLD);
  attachCone(scene, x, 5.02, z, 0.1, 0.34, GOLD, { radial: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ex = x + Math.cos(a) * 3.2,
      ez = z + Math.sin(a) * 3.2;
    attachCone(scene, ex, 3.1, ez, 0.09, 0.42, "#947648", { radial: 6 });
  }
  // 亭中石桌、石鼓凳与悬挂的铜钟
  attachCyl(scene, x, 0.58, z - 0.25, 0.62, 0.5, 0.58, STONE, { radial: 14 });
  attachCyl(scene, x, 0.9, z - 0.25, 0.72, 0.72, 0.08, STONE_LIGHT, { radial: 14 });
  for (const [dx, dz] of [[0.95, 0.1], [-0.95, 0.1]]) {
    attachCyl(scene, x + dx, 0.55, z - 0.25 + dz, 0.24, 0.3, 0.38, STONE_DARK, { radial: 10 });
  }
  attachCyl(scene, x, 2.18, z - 0.25, 0.045, 0.045, 0.75, WOOD_DARK, { radial: 5, castShadow: false });
  attachCyl(scene, x, 1.74, z - 0.25, 0.2, 0.16, 0.34, "#b9914f", { radial: 12, material: { metalness: 0.2 } });
  attachCyl(scene, x, 1.64, z - 0.25, 0.03, 0.03, 0.24, WOOD, { radial: 5 });
  roam.rects.push({ x, z: z - 0.25, hw: 0.72, hd: 0.72, angle: 0 });
  roam.raised.push({ x0: x - 3.04, x1: x + 3.04, z0: z - 3.04, z1: z + 3.04, y: 0.3 });
  // 亭角的望沙灯
  addLantern(scene, x + 0.22, 2.96, z + 2.9, 1.0);
  attachBox(scene, x + 0.22, 3.1, z + 2.68, 0.055, 0.05, 0.5, WOOD_DARK);
  // 柱上的名字板：一侧刻满，另一列空着
  attachBox(scene, x - 0.75, 1.48, z + 2.12, 0.18, 1.45, 0.035, "#b28d5b");
  attachBox(scene, x - 0.75, 1.48, z + 2.14, 0.12, 1.35, 0.015, "#d8ba86");
  for (let i = 0; i < 8; i++)
    attachBox(scene, x - 0.75, 2.03 - i * 0.145, z + 2.153, 0.055, 0.055, 0.012, "#6e4f37", { castShadow: false });
  attachBox(scene, x - 0.35, 1.48, z + 2.12, 0.14, 1.45, 0.035, "#b28d5b");
  attachBox(scene, x - 0.35, 1.48, z + 2.14, 0.09, 1.35, 0.015, "#d8ba86");
  // 亭顶的攒尖大檐会挡住旧位置，名牌降到亭檐下、柱枋之前。
  nameBoard(scene, "望沙亭", x, 2.02, z + 2.77, 1.8, 0.5);
  bannersFor(scene, x, z);
  return { posts };
}
function bannersFor(scene, x, z) {
  banner(scene, x - 2.16, 1.82, z + 2.1, 0.4, 1.3, "#a43e30", 0.4);
  banner(scene, x + 2.16, 1.82, z + 2.1, 0.4, 1.3, "#a43e30", -0.4);
}

// ── 镇口牌坊、北沙盐道 ───────────────────────────────────────────────────────
function buildTownGate(scene, roam) {
  const x = -48.9;
  box("#8b7c66", x, 0.2, 0, 2.0, 0.4, 5.4);
  for (const z of [-1.95, 1.95]) {
    box(WOOD_DARK, x, 2.05, z, 0.3, 3.8, 0.3);
    box(STONE_LIGHT, x, 0.5, z, 0.65, 0.46, 0.65);
    box(GOLD, x, 1.08, z, 0.4, 0.1, 0.4);
    box(GOLD, x, 3.75, z, 0.42, 0.12, 0.42);
    roam.circles.push({ x, z, r: 0.25 });
  }
  for (const y of [3.55, 3.06]) {
    box(WOOD_DARK, x, y, 0, 0.26, 0.24, 4.55);
    box("#986543", x, y + 0.01, 0, 0.31, 0.07, 4.4);
  }
  for (const z of [-2.1, 2.1]) {
    box(WOOD_DARK, x, 3.7, z, 0.17, 0.82, 0.17);
    cone(GOLD, x, 4.2, z, 0.14, 0.26, 0.02);
  }
  roofAt(x, 0, 3.82, 1.05, 5.15, 0.38, ROOF);
  thatchFringe(x, 0, 1.05, 5.15, 3.82, 1171, { h: 0.15, step: 0.33 });
  roofAt(x, 0, 4.08, 0.6, 5.0, 0.3, ROOF);
  thatchFringe(x, 0, 0.6, 5.0, 4.08, 1173, { h: 0.12, step: 0.33 });
  box(GOLD, x, 4.43, 0, 0.18, 0.16, 0.36);
  const m = flush(scene, 0, 0, 0);
  m.userData.style = "shigu-town-gate";
  addLantern(scene, x + 0.25, 3.05, -1.55, 0.9);
  addLantern(scene, x + 0.25, 3.05, 1.55, 0.9);
  // 双面名牌原先缩在窄窄的茅檐下面，两面都被檐角遮住。挪到檐外，
  // 再用两根短木托从檐内接住，转动镜头时两面“石鼓镇”都能读全。
  for (const side of [-1, 1]) {
    nameBoard(scene, "石鼓镇", x + side, 3.32, 0, 2.1, 0.58, side * Math.PI / 2);
    for (const sz of [-0.7, 0.7])
      attachBox(scene, x + side * 0.56, 3.69, sz, 1, 0.055, 0.07, WOOD_DARK);
  }
  return m;
}

function buildDuneRoad(scene, roam) {
  // 沙脊脚的盐道尽头：石碑、风灯与一辆歪着的独轮盐车
  const x = 38.4,
    z = -30.6;
  attachBox(scene, x + 1.2, 0.45, z, 0.9, 0.9, 0.6, STONE_DARK);
  attachBox(scene, x + 1.2, 1.22, z, 0.88, 1.35, 0.24, STONE_LIGHT);
  attachBox(scene, x + 1.2, 1.86, z, 0.98, 0.18, 0.36, STONE);
  nameBoard(scene, "北沙盐道", x + 1.2, 1.31, z + 0.155, 1.1, 0.56);
  roam.circles.push({ x: x + 1.2, z, r: 0.5 });
  // 路口的木箭牌与风灯
  attachBox(scene, x - 2.2, 1.2, z + 2.3, 0.14, 2.4, 0.14, WOOD_DARK);
  attachBox(scene, x - 2.2, 2.16, z + 2.45, 0.08, 0.08, 0.8, WOOD_DARK);
  attachBox(scene, x - 2.2, 2.05, z + 2.8, 0.06, 0.52, 0.06, WOOD_DARK);
  addLantern(scene, x - 2.2, 1.67, z + 2.8, 0.86);
  roam.circles.push({ x: x - 2.2, z: z + 2.3, r: 0.16 });
  // 歪着的独轮盐车（木轮、车架、盐包、油布）
  const cx = x - 1.5,
    cz = z + 6.0;
  attachBox(scene, cx, 0.58, cz, 1.4, 0.1, 0.72, WOOD_DARK, { rz: 0.17 });
  attachCyl(scene, cx + 0.62, 0.38, cz + 0.39, 0.37, 0.37, 0.1, WOOD_LIGHT, { rz: Math.PI / 2, radial: 16 });
  attachCyl(scene, cx + 0.62, 0.38, cz - 0.39, 0.37, 0.37, 0.1, WOOD, { rz: Math.PI / 2, radial: 16 });
  attachBox(scene, cx - 0.55, 0.85, cz + 0.32, 0.09, 1.0, 0.09, WOOD_DARK, { rx: -0.2 });
  attachBox(scene, cx - 0.55, 0.85, cz - 0.32, 0.09, 1.0, 0.09, WOOD_DARK, { rx: 0.2 });
  for (let i = 0; i < 3; i++) {
    const s = new T.Mesh(sackGeo, sackMat);
    s.position.set(cx - 0.12 + i * 0.35, 0.83 + (i % 2 ? 0.13 : 0), cz - 0.14 + (i % 2) * 0.26);
    s.scale.set(0.33, 0.22, 0.26);
    s.castShadow = true;
    scene.add(s);
  }
  attachBox(scene, cx - 0.05, 1.02, cz, 1.35, 0.05, 0.96, "#7d7661", { rz: -0.07 });
  roam.circles.push({ x: cx, z: cz, r: 1.0 });
  // 道口三块风蚀界石，记着老盐道的三个风口
  for (let i = 0; i < 3; i++) attachBox(scene, x - 2.0 + i * 0.62, 0.3 + i * 0.04, z + 2.9 - i * 0.16, 0.36, 0.46 + i * 0.09, 0.25, i === 1 ? "#b09f82" : "#c4b497");
}

// ── 沙丘边的小活气：北面空地上的三峰双峰驼与仙人掌 ─────────────────────────────
function buildCamel(scene, x, z, ry, scale, palette) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  scene.add(g);
  const body = palette.body, light = palette.light, dark = palette.dark;
  const belly = attachSphere(g, 0.08, 1.15, 0, 0.9, 0.38, 0.5, light, { ws: 9, hs: 6 });
  attachSphere(g, 0, 1.48, 0, 1.15, 0.63, 0.59, body, { ws: 10, hs: 7 });
  // 双峰
  attachSphere(g, -0.55, 2.1, 0, 0.45, 0.57, 0.43, body, { ws: 9, hs: 6 });
  attachSphere(g, 0.48, 2.07, 0, 0.42, 0.54, 0.41, body, { ws: 9, hs: 6 });
  // 长颈、脑袋与耳朵
  limb(g, 0.96, 1.72, 0, 1.45, 2.27, 0, 0.24, 0.33, body, { radial: 8 });
  limb(g, 1.45, 2.27, 0, 1.82, 2.57, 0, 0.18, 0.23, body, { radial: 7 });
  attachSphere(g, 1.98, 2.6, 0, 0.4, 0.26, 0.24, body, { ws: 9, hs: 6 });
  attachSphere(g, 2.28, 2.52, 0, 0.26, 0.17, 0.2, light, { ws: 8, hs: 5 });
  attachSphere(g, 2.49, 2.52, 0, 0.09, 0.075, 0.095, "#70563e", { ws: 7, hs: 5 });
  for (const sz of [-1, 1]) {
    attachSphere(g, 2.0, 2.68, sz * 0.19, 0.035, 0.048, 0.025, "#2e2118", { ws: 6, hs: 4 });
    attachCone(g, 1.84, 2.85, sz * 0.16, 0.07, 0.17, body, { radial: 5 });
  }
  // 四条长腿、膝盖与蹄子
  for (const sx of [0.71, -0.68])
    for (const sz of [-1, 1]) {
      const botx = sx + (sx > 0 ? 0.03 : -0.12);
      limb(g, sx, 1.24, sz * 0.39, botx, 0.12, sz * 0.39, 0.115, 0.078, dark, { radial: 6 });
      attachSphere(g, sx - (sx > 0 ? 0.02 : 0.06), 0.74, sz * 0.39, 0.125, 0.14, 0.125, body, { ws: 7, hs: 5 });
      attachBox(g, botx, 0.055, sz * 0.39, 0.28, 0.11, 0.21, "#4e3a2c");
    }
  // 尾巴与尾穗
  limb(g, -1.12, 1.73, 0, -1.38, 1.05, 0, 0.045, 0.028, dark, { radial: 5 });
  attachSphere(g, -1.39, 0.97, 0, 0.09, 0.14, 0.085, dark, { ws: 6, hs: 5 });
  // 红褐鞍毯、金色毯边、两侧驮袋与穗子
  attachBox(g, 0.02, 1.95, 0, 1.02, 0.055, 0.94, "#994936");
  attachBox(g, 0.02, 2.015, 0, 1.04, 0.035, 0.44, "#d8b469");
  for (const sz of [-1, 1]) {
    attachBox(g, 0.03, 1.62, sz * 0.6, 0.9, 0.48, 0.055, "#8e3d31");
    attachBox(g, 0.03, 1.39, sz * 0.603, 0.9, 0.08, 0.06, "#dbb26b");
    attachSphere(g, -0.08, 1.58, sz * 0.72, 0.31, 0.35, 0.18, "#d2ad79", { ws: 7, hs: 6 });
    attachBox(g, -0.08, 1.87, sz * 0.67, 0.07, 0.29, 0.05, "#6f4a32");
    attachBox(g, -0.38, 1.3, sz * 0.62, 0.07, 0.22, 0.045, "#d7b05d");
  }
  attachSphere(g, 1.35, 1.95, 0, 0.075, 0.09, 0.075, GOLD, { ws: 8, hs: 6 });
  attachCyl(g, 1.35, 2.05, 0, 0.016, 0.016, 0.26, "#6f4a32", { radial: 4 });
  g.userData.style = "shigu-camel";
  return g;
}

function buildCactus(scene, x, z, s, seed) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = seed * 1.37 + 0.4;
  g.scale.setScalar(s);
  scene.add(g);
  const tones = ["#658156", "#738c5e", "#5e7a54", "#7c9062"];
  const tone = tones[seed % tones.length], light = "#93a674";
  const h = 2.25 + (seed % 3) * 0.22;
  limb(g, 0.02, 0, 0, 0.1, h - 0.08, 0, 0.27, 0.36, tone, { radial: 8 });
  attachSphere(g, 0.1, h - 0.08, 0, 0.28, 0.22, 0.28, tone, { ws: 8, hs: 6 });
  // 左右两臂：一臂往上长，一臂短些或省掉
  const reach = 0.52 + (seed % 2) * 0.13;
  const ay = h * 0.42;
  limb(g, 0.04, ay, 0, -reach, ay + 0.12, 0, 0.17, 0.19, tone, { radial: 7 });
  limb(g, -reach, ay + 0.12, 0, -reach - 0.03, ay + 0.75, 0, 0.145, 0.165, tone, { radial: 7 });
  attachSphere(g, -reach - 0.03, ay + 0.77, 0, 0.165, 0.14, 0.165, tone, { ws: 8, hs: 6 });
  if (seed % 3 !== 0) {
    const by = h * 0.59, rr = reach * 0.85;
    limb(g, 0.08, by, 0, rr + 0.04, by + 0.08, 0, 0.15, 0.17, tone, { radial: 7 });
    limb(g, rr + 0.04, by + 0.08, 0, rr + 0.02, by + 0.58, 0, 0.13, 0.15, tone, { radial: 7 });
    attachSphere(g, rr + 0.02, by + 0.6, 0, 0.15, 0.125, 0.15, tone, { ws: 8, hs: 6 });
  }
  // 刺与花
  for (let i = 0; i < 8; i++) {
    const a = i * 1.7;
    attachSphere(g, 0.08 + Math.cos(a) * (0.3 - i * 0.006), 0.38 + i * 0.23, Math.sin(a) * 0.29, 0.024, 0.04, 0.024, "#d9d0a8", { ws: 5, hs: 4 });
  }
  if (seed % 2 === 0) {
    attachSphere(g, 0.1, h + 0.11, 0, 0.12, 0.085, 0.12, "#d97963", { ws: 7, hs: 5 });
    for (let i = 0; i < 4; i++) attachSphere(g, 0.1 + Math.cos(i * 1.57) * 0.09, h + 0.12, Math.sin(i * 1.57) * 0.09, 0.08, 0.06, 0.08, i % 2 ? "#e6b963" : "#d97963", { ws: 6, hs: 4 });
  }
  // 脚下小石子
  attachSphere(g, 0.35, 0.05, 0.1, 0.16, 0.09, 0.12, "#a99a82", { ws: 6, hs: 4 });
  attachSphere(g, -0.28, 0.04, 0.22, 0.12, 0.07, 0.1, "#bfae93", { ws: 6, hs: 4 });
  g.userData.style = "shigu-cactus";
  return g;
}


function buildBarrelCactus(scene, x, z, s, seed) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = seed * 0.93 + 0.2;
  g.scale.setScalar(s);
  scene.add(g);
  const tones = ["#567b51", "#65865a", "#4d724c", "#728e5f"];
  const darks = ["#466a44", "#52754c", "#416340", "#5c7b50"];
  const tone = tones[seed % 4], dark = darks[seed % 4];
  // 一丛 1~3 颗，主球大、侧球小，像沙地里一窝圆滚滚的仙人掌。
  const n = 1 + (seed % 3);
  for (let k = 0; k < n; k++) {
    const a = seed * 1.3 + k * 2.2;
    const bx = k === 0 ? 0 : Math.cos(a) * (0.52 + (k % 2) * 0.12);
    const bz = k === 0 ? 0 : Math.sin(a) * (0.48 + (k % 2) * 0.1);
    const r = k === 0 ? 0.54 + (seed % 2) * 0.07 : 0.3 + (seed % 3) * 0.035;
    attachSphere(g, bx, r * 0.83, bz, r, r * 0.9, r, k === 0 ? tone : seed % 2 ? "#63845a" : tone, { ws: 10, hs: 7 });
    for (let j = 0; j < 8; j++) {
      const b = j * 0.785 + seed * 0.4;
      attachSphere(g, bx + Math.cos(b) * r * 0.64, r * 0.86, bz + Math.sin(b) * r * 0.64, r * 0.14, r * 0.68, r * 0.14, dark, { ws: 6, hs: 5 });
    }
    for (let j = 0; j < 10; j++) {
      const b = j * 1.256 + seed;
      attachSphere(g, bx + Math.cos(b) * r * 0.93, r * 0.93 + (j % 2) * r * 0.12, bz + Math.sin(b) * r * 0.93, 0.034, 0.05, 0.034, "#e7dbb2", { ws: 5, hs: 4 });
    }
    if ((seed + k) % 3 !== 0) {
      attachSphere(g, bx, r * 1.77, bz, r * 0.24, r * 0.16, r * 0.24, (seed + k) % 2 ? "#e0a061" : "#d88d86", { ws: 7, hs: 5 });
      for (let j = 0; j < 5; j++) {
        const b = j * 1.256 + seed * 0.5;
        attachSphere(g, bx + Math.cos(b) * r * 0.27, r * 1.78, bz + Math.sin(b) * r * 0.27, r * 0.15, r * 0.11, r * 0.15, j % 2 ? "#efd085" : "#e4a1a0", { ws: 6, hs: 4 });
      }
    }
  }
  attachSphere(g, 0.35, 0.04, 0.28, 0.14, 0.07, 0.1, "#b5a58a", { ws: 6, hs: 4 });
  g.userData.style = "shigu-cactus-ball";
  return g;
}

function buildDeadTree(scene, x, z, s, seed) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = seed * 1.17 + 0.3;
  g.scale.setScalar(s);
  scene.add(g);
  const wood = seed % 2 ? "#806c55" : "#8b775e", pale = "#a79378", dark = "#5e4f3d";
  const branches = seed % 2 === 0 ? [
    [0, 0, 0, 0.08, 1.45, 0.02, 0.27, 0.36, wood], [0.08, 1.45, 0.02, -0.16, 2.55, 0.08, 0.13, 0.25, wood],
    [-0.16, 2.55, 0.08, 0.18, 3.55, 0, 0.045, 0.13, pale], [0.05, 1.2, 0, -0.52, 2.02, 0.12, 0.1, 0.19, wood],
    [-0.52, 2.02, 0.12, -1.12, 2.65, 0.3, 0.035, 0.1, pale], [-0.52, 2.02, 0.12, -0.62, 2.63, -0.22, 0.04, 0.085, wood],
    [-0.62, 2.63, -0.22, -0.95, 3.05, -0.38, 0.012, 0.04, pale], [0.12, 1.65, 0, 0.67, 2.28, -0.12, 0.075, 0.15, wood],
    [0.67, 2.28, -0.12, 1.22, 2.55, 0.05, 0.035, 0.075, pale], [0.67, 2.28, -0.12, 0.72, 2.92, -0.25, 0.03, 0.065, wood],
    [0.72, 2.92, -0.25, 1.0, 3.25, -0.3, 0.012, 0.032, pale], [-0.07, 2.1, 0.05, 0.36, 2.78, -0.32, 0.06, 0.085, wood],
    [0.36, 2.78, -0.32, 0.55, 3.32, -0.45, 0.015, 0.05, pale], [0.12, 1.0, -0.03, 0.45, 1.52, 0.45, 0.055, 0.11, wood],
    [0.45, 1.52, 0.45, 0.82, 2.05, 0.72, 0.02, 0.05, pale],
  ] : [
    [0, 0, 0, 0.24, 1.35, -0.02, 0.32, 0.42, wood], [0.24, 1.35, -0.02, -0.02, 2.3, 0, 0.18, 0.25, wood],
    [-0.02, 2.3, 0, -0.32, 3.08, 0.06, 0.07, 0.16, wood], [-0.02, 2.3, 0, 0.35, 2.86, -0.07, 0.04, 0.12, pale],
    [0.22, 1.15, 0, 0.8, 1.7, 0.15, 0.1, 0.17, wood], [0.8, 1.7, 0.15, 1.35, 2.25, 0.05, 0.035, 0.09, pale],
    [0.8, 1.7, 0.15, 0.92, 2.4, 0.26, 0.035, 0.075, wood], [0.92, 2.4, 0.26, 1.27, 2.72, 0.33, 0.015, 0.04, pale],
    [0.15, 1.5, 0, -0.75, 2.05, -0.2, 0.08, 0.17, wood], [-0.75, 2.05, -0.2, -1.3, 2.42, -0.35, 0.025, 0.08, pale],
    [-0.75, 2.05, -0.2, -0.92, 2.65, 0.03, 0.035, 0.07, wood], [-0.92, 2.65, 0.03, -1.15, 3.0, 0.13, 0.012, 0.035, pale],
    [-0.02, 2.3, 0, -0.4, 2.92, 0.25, 0.035, 0.08, wood], [0.08, 0.9, 0.06, 0.25, 1.55, 0.42, 0.05, 0.12, wood],
    [0.25, 1.55, 0.42, 0.6, 2.1, 0.66, 0.018, 0.05, pale],
  ];
  for (const [ax, ay, az, bx, by, bz, rt, rb, c] of branches)
    limb(g, ax, ay, az, bx, by, bz, rt, rb, c, { radial: 6 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed;
    limb(g, 0, 0.18, 0, Math.cos(a) * 0.58, 0.02, Math.sin(a) * 0.5, 0.035, 0.13, dark, { radial: 5 });
  }
  attachSphere(g, 0.06, 0.47, 0.19, 0.1, 0.16, 0.07, dark, { ws: 6, hs: 5 });
  g.userData.style = "shigu-dead-tree";
  return g;
}

function buildLizard(scene, x, z, ry, s, p) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  g.scale.setScalar(s);
  scene.add(g);
  attachSphere(g, 0, 0.085, 0, 0.32, 0.075, 0.16, p.body, { ws: 8, hs: 5 });
  attachSphere(g, -0.05, 0.115, 0, 0.26, 0.055, 0.14, p.light, { ws: 8, hs: 5 });
  attachSphere(g, 0.25, 0.085, 0, 0.18, 0.065, 0.12, p.body, { ws: 7, hs: 5 });
  attachSphere(g, 0.39, 0.09, 0, 0.115, 0.058, 0.1, p.body, { ws: 7, hs: 5 });
  attachSphere(g, 0.49, 0.078, 0, 0.055, 0.04, 0.06, p.body, { ws: 6, hs: 4 });
  for (const sz of [-1, 1]) attachSphere(g, 0.395, 0.12, sz * 0.075, 0.022, 0.03, 0.014, "#2f2418", { ws: 6, hs: 4 });
  for (const dx of [-0.15, 0, 0.12]) attachSphere(g, dx, 0.158, 0, 0.055, 0.022, 0.1, p.stripe, { ws: 6, hs: 4 });
  limb(g, -0.27, 0.075, 0, -0.52, 0.065, 0.07, 0.055, 0.04, p.body, { radial: 5 });
  limb(g, -0.52, 0.065, 0.07, -0.72, 0.065, 0.15, 0.04, 0.025, p.body, { radial: 5 });
  limb(g, -0.72, 0.065, 0.15, -0.86, 0.06, 0.06, 0.025, 0.01, p.body, { radial: 5 });
  for (const lx of [0.13, -0.18])
    for (const sz of [-1, 1]) {
      limb(g, lx, 0.07, sz * 0.11, lx + 0.06, 0.035, sz * 0.29, 0.04, 0.02, p.body, { radial: 4 });
      attachSphere(g, lx + 0.07, 0.03, sz * 0.31, 0.07, 0.022, 0.045, p.body, { ws: 6, hs: 4 });
    }
  g.userData.style = "shigu-lizard";
  return g;
}

const SHIGU_DUNE_CACTUS_SITES = [
  [-49.4, -34.2, 1.08, 1], [-46.5, -36.3, 0.84, 2], [-43.2, -35.0, 1.15, 3], [-40.0, -36.8, 0.78, 0],
  [-36.8, -35.3, 1.02, 2], [-33.5, -36.7, 0.9, 1], [-30.3, -35.0, 1.18, 3], [-27.5, -36.6, 0.8, 0],
  [-24.5, -34.9, 1.0, 2], [-21.8, -36.8, 0.72, 1], [-18.8, -35.2, 1.05, 3], [-15.7, -36.6, 0.88, 0],
  [-12.6, -34.8, 1.1, 2], [-9.7, -36.8, 0.76, 1], [-6.5, -35.0, 0.96, 3], [-3.5, -36.6, 1.08, 0],
  [-0.2, -34.5, 0.83, 2], [2.8, -36.8, 0.92, 1], [6.0, -35.3, 1.12, 3], [9.4, -36.6, 0.8, 0],
  [12.8, -35.0, 0.95, 2], [16.0, -36.8, 1.05, 1], [19.4, -35.2, 0.82, 3], [22.6, -36.5, 0.9, 0],
  [25.7, -35.0, 1.08, 2], [28.4, -36.6, 0.74, 1], [-41.8, -29.4, 0.68, 2], [-19.0, -32.5, 0.78, 3],
  [-1.0, -32.4, 0.7, 0], [18.5, -31.0, 0.7, 2],
];
const SHIGU_BARREL_CACTUS_SITES = [
  [-51.3, -31.4, 1.1], [-45.6, -32.5, 0.85], [-41.7, -34.1, 0.95], [-38.0, -33.0, 1.15],
  [-34.2, -34.4, 0.8], [-29.0, -33.1, 1.05], [-25.6, -35.0, 0.9], [-22.6, -33.0, 1.15],
  [-19.0, -36.9, 0.95], [-15.0, -32.7, 0.85], [-11.7, -33.2, 1.1], [-7.6, -36.2, 0.95],
  [-4.7, -32.8, 0.8], [-1.0, -35.0, 0.9], [3.5, -34.4, 1.05], [7.2, -33.6, 0.9],
  [11.5, -35.8, 1.05], [15.0, -34.0, 0.8], [18.5, -36.5, 0.95], [22.0, -35.4, 0.85],
  [25.0, -36.7, 1.0], [28.0, -33.3, 0.8], [30.2, -35.6, 0.9], [-30.7, -37.4, 0.85],
  [-6.0, -37.3, 0.8], [14.0, -37.6, 0.9],
];
const SHIGU_DEAD_TREE_SITES = [[-44.6, -33.0, 1.0, 0], [24.0, -37.2, 1.08, 1]];
const SHIGU_LIZARD_SITES = [[-31.8, -33.8, 0.5, 1.1, 0], [10.2, -34.8, -0.4, 1.0, 1]];
const SHIGU_LIZARD_PALETTES = [
  { body: "#c6a173", light: "#e2c79a", stripe: "#8f6d49" },
  { body: "#b4805c", light: "#d6a880", stripe: "#7b5a3d" },
];

const SHIGU_CACTUS_SITES = [
  [-45, -30, 0.95, 1], [-39.4, -32.8, 1.12, 2], [-33.2, -30.4, 0.68, 3],
  [-12.2, -32.4, 1.0, 0], [-4.6, -31.2, 0.82, 1], [6.2, -32.3, 1.06, 2],
  [15.2, -31.0, 0.9, 0], [23.2, -32.0, 1.05, 3], [31.0, -32.0, 0.8, 1],
  [-52.0, -27.0, 1.05, 2], [46.0, -28.0, 0.92, 0],
];
const SHIGU_CAMEL_SITES = [
  [-25.8, -30.1, 0.16, 0.88, 0], [-21.8, -30.7, 0.18, 0.82, 1], [-17.8, -30.25, 0.21, 0.56, 2],
];
const SHIGU_CAMEL_PALETTES = [
  { body: "#c39b65", light: "#dab985", dark: "#8f6c47" },
  { body: "#b78d5c", light: "#d0ab7a", dark: "#805f3e" },
  { body: "#d0ad79", light: "#e4c794", dark: "#9a7750" },
];
function buildDesertLife(scene, roam) {
  for (const [x, z, s, seed] of [...SHIGU_CACTUS_SITES, ...SHIGU_DUNE_CACTUS_SITES]) {
    buildCactus(scene, x, z, s, seed);
    roam.circles.push({ x, z, r: 0.43 * s });
  }
  SHIGU_BARREL_CACTUS_SITES.forEach(([x, z, s], i) => {
    buildBarrelCactus(scene, x, z, s, i);
    roam.circles.push({ x, z, r: 0.5 * s });
  });
  for (const [x, z, s, seed] of SHIGU_DEAD_TREE_SITES) {
    buildDeadTree(scene, x, z, s, seed);
    roam.circles.push({ x, z, r: 0.55 * s });
  }
  for (const [x, z, ry, s, i] of SHIGU_LIZARD_SITES) {
    buildLizard(scene, x, z, ry, s, SHIGU_LIZARD_PALETTES[i]);
    roam.circles.push({ x, z, r: 0.3 * s });
  }
  for (const [x, z, ry, s, i] of SHIGU_CAMEL_SITES) {
    buildCamel(scene, x, z, ry, s, SHIGU_CAMEL_PALETTES[i]);
    roam.circles.push({ x, z, r: 1.2 * s });
  }
}

// ── 组合外景 ─────────────────────────────────────────────────────────────────
export function shiguLandscape(scene) {
  const roam = {
    bounds: SHIGU_BOUNDS,
    rects: [],
    circles: [],
    raised: [],
  };
  scene.userData.shiguRoam = roam;
  scene.userData.shiguGlows = [];
  scene.userData.shiguFlags = [];
  townGround(scene, -4, -2);
  // 沙地裙边：拉到最远看盆地时，田字地面的外边仍然接得上沙色。
  const sandSkirt = new T.Mesh(
    new T.PlaneGeometry(4000, 4000),
    new T.MeshStandardMaterial({ color: "#a38c6b", roughness: 1 }),
  );
  sandSkirt.rotation.x = -Math.PI / 2;
  sandSkirt.position.set(-4, -0.08, -2);
  sandSkirt.receiveShadow = true;
  scene.add(sandSkirt);

  // 街道与广场（surface 在 shiguScenery 里统一上纹理）
  for (const [x1, z1, x2, z2, w] of [
    [-49, 0, 48, 0, 3.2],
    [2, -25.6, 2, 18.0, 3.0],
    [-42.9, 0.3, -42.9, -19.0, 1.9],
    [-43.4, -18.4, 26.2, -18.4, 2.0],
    [-27.5, 20.35, 35.5, 20.35, 5.5],
    [33.0, 20.0, 42.5, 18.0, 2.5],
    [31.0, -11.8, 33.0, -20.2, 1.75],
    [33.0, -20.2, 36.2, -25.6, 1.75],
    [36.2, -25.6, 40.2, -31.2, 1.75],
    [40.2, -31.2, 44.8, -36.0, 1.6],
    [40.9, 17.2, 41.2, 16.3, 6.0],
  ])
    townRoad(scene, x1, z1, x2, z2, w);
  // 相交道路逐层留出深度，避免盐盆内长条路面争用同一平面。
  scene.children.filter(m=>m.userData.surface==="pave").forEach((m,i)=>{m.position.y=.012+i*.0015;});
  // 民居：先排屋，同一套错缝红砖墙 / 木腰檐 / 草棚顶
  const houses = [
    // 主街北侧
    // 主街起首两屋留足檐距，草棚两重檐不再互相切入。
    [6.0, -7.3, 4.6, 3.2, 1, 0.01], [12.2, -7.5, 4.8, 3.3, 1, -0.01],
    [40.5, -7.4, 4.4, 3.2, 1, 0.02], [41.3, -14.6, 4.6, 3.4, 1, -0.02],
    [42.2, -21.8, 4.2, 3.2, 1, 0.03],
    // 后排
    [-38.0, -13.4, 4.2, 3.0, 1, 0.02], [-26.5, -13.8, 4.4, 3.1, 1, -0.02],
    [-17.0, -13.9, 4.4, 3.0, 1, 0.03], [-5.6, -14.6, 4.2, 3.1, 1, 0.0],
    [8.8, -14.0, 4.4, 3.1, 2, -0.02], [16.4, -14.2, 4.2, 3.1, 1, 0.01],
    [23.5, -14.6, 4.2, 3.0, 1, -0.02],
    // 北街以外
    [-39.0, -24.4, 4.6, 3.3, 1, 0.02], [-29.6, -25.0, 4.4, 3.2, 2, -0.02],
    [-20.0, -24.9, 4.4, 3.2, 1, 0.01], [-11.4, -24.8, 4.0, 3.0, 1, 0.0],
    [10.2, -24.8, 4.4, 3.2, 1, -0.02], [20.2, -24.7, 4.4, 3.1, 2, 0.02],
    [27.0, -24.9, 4.0, 3.0, 1, 0.0],
    // 主街南侧
    [-50.4, 7.4, 4.2, 3.2, 1, 0.01], [-42.8, 8.0, 4.6, 3.2, 1, -0.02],
    [-34.2, 8.2, 4.6, 3.2, 1, 0.02], [-25.5, 8.0, 4.6, 3.2, 1, 0.0],
    [-17.0, 8.4, 4.4, 3.2, 1, -0.02],
    [17.2, 7.6, 4.4, 3.2, 1, 0.02], [24.0, 7.9, 4.4, 3.2, 2, -0.02],
    [31.0, 8.1, 4.4, 3.2, 1, 0.01], [37.0, 10.3, 4.0, 3.0, 1, -0.05],
    // 南排：草棚前是晒盐的旱地
    [-37.0, 16.2, 4.6, 3.0, 1, 0.02], [-27.0, 15.5, 4.2, 3.0, 1, -0.01],
    [17.0, 15.4, 4.2, 3.0, 1, 0.0], [24.0, 15.6, 4.2, 3.0, 1, 0.0],
    [31.0, 14.9, 4.0, 2.8, 1, 0.02],
  ];
  for (const [x, z, w, d, f, a] of houses) saltHouse(scene, x, z, w, d, f, a, {});

  // 标志建筑
  saltWarehouse(scene, -20, -7.15, roam);
  buildOldStore(scene, -34, -7.0, roam);
  saltHouse(scene, -8.8, -9.0, 4.4, 3.4, 1, 0, { rise: 0.82 });
  nameBoard(scene, "盐仓账房", -8.8, 2.43, -7.19, 1.65, 0.48);
  saltScale(scene, -23.35, -2.65);
  roam.rects.push({ x: -23.35, z: -2.65, hw: 1.02, hd: 0.4, angle: 0 });

  buildDrumTerrace(scene, roam);
  buildDrumTower(scene, 30, -9.1);
  buildTeaStall(scene, 9.0, 5.9, roam);
  buildCouncilShed(scene, -9.0, 5.8, roam);
  buildSaltPans(scene, roam);
  buildTownGate(scene, roam);
  buildDuneRoad(scene, roam);
  buildPavilion(scene, 41, 16.0, roam);
  buildSaltWell(scene, roam);
  buildCrescentSpring(scene, roam);
  buildDesertLife(scene, roam);

  // 风灯街的灯杆：盐井北面的碎石宽街两边
  for (const [x, z, h] of [
    [-23.0, 22.05, 2.85], [-19.0, 22.05, 2.65], [-15.0, 22.05, 2.85], [-7.8, 22.05, 2.65],
    [-1.0, 22.05, 2.7], [6.0, 22.05, 2.85], [12.0, 22.05, 2.65], [18.0, 22.05, 2.8],
    [24.0, 22.05, 2.65], [30.0, 22.05, 2.8], [35.0, 21.9, 2.6],
    [-25.8, 19.1, 2.6], [34.9, 18.4, 2.45],
  ]) {
    lampPost(scene, x, z, h);
    roam.circles.push({ x, z, r: 0.2 });
  }
  // 盐井前的货场：盐袋、装盐木桶、告示牌
  for (const [x, z, n] of [[-5.6, 20.9, 5], [7.2, 20.9, 3], [25.6, 20.9, 4], [30.6, 18.9, 3]]) {
    scatterSaltSacks(scene, x, 0.13, z, n);
  }
  for (const [x, z] of [[-9.2, 20.2], [10.4, 21.0], [27.8, 21.1]]) {
    attachCyl(scene, x, 0.35, z, 0.33, 0.28, 0.52, "#8b6543", { radial: 12 });
    attachCyl(scene, x, 0.6, z, 0.345, 0.345, 0.035, "#5f432b", { radial: 12 });
  }
  // 茶摊 / 账房 / 风灯街 / 晒盐坡附近的指路灯与货箱
  for (const [x, z] of [[-13.6, 17.9], [13.8, 17.9]]) {
    lampPost(scene, x, z, 2.35);
    roam.circles.push({ x, z, r: 0.17 });
  }

  // 树：金褐阔叶、沙荆与耐旱老松混合
  for (const [x, z, h, kind] of SHIGU_TREE_SITES) {
    if (kind === 1) pine(scene, x, z, h, { trunk: "#675039", dark: "#676747", light: "#897f53" });
    else if (kind === 2) {
      box("#6b5138", x, h * 0.24, z, 0.14, h * 0.48, 0.14);
      for (let j = 0; j < 4; j++)
        cone(j % 2 ? "#8b8d59" : "#a09b64", x, h * 0.45 + j * h * 0.136, z, h * (0.21 - j * 0.038), h * 0.23, 0.015);
    } else {
      box("#6b5138", x, h * 0.28, z, h * 0.052, h * 0.56, h * 0.052);
      attachBox(scene, x + h * 0.1, h * 0.47, z + 0.1, 0.06, h * 0.27, 0.06, "#5d452f", { rz: -0.5 });
      rock("#9d8c4d", x, h * 0.68, z, h * 0.29, h * 0.23, h * 0.27);
      rock("#b09a58", x + h * 0.2, h * 0.74, z - h * 0.08, h * 0.21, h * 0.19, h * 0.2);
      rock("#c2a964", x - h * 0.17, h * 0.85, z + h * 0.1, h * 0.16, h * 0.15, h * 0.16);
      rock("#b57645", x + h * 0.07, h * 0.94, z + 0.12, h * 0.1, h * 0.14, h * 0.12);
    }
    roam.circles.push({ x, z, r: 0.27 + (kind === 1 ? 0.03 : 0) });
  }
  flush(scene);

  // 沙丘脚的散石与小盐丘
  for (const [x, z, s] of [[-57.2, 3.4, 0.9], [-59.5, -13.5, 1.2], [-46.9, 14.0, 0.75], [44.6, -34.0, 0.9], [33.6, -31.6, 0.6], [46.2, 3.5, 0.85]]) {
    rock("#94826c", x, 0.28 * s, z, 0.62 * s, 0.55 * s, 0.55 * s);
    rock("#b09a7e", x + 0.3 * s, 0.24 * s, z - 0.15 * s, 0.4 * s, 0.42 * s, 0.36 * s);
  }
  // 一小片白色的盐碱霜 + 盐堆装饰
  const crustMat = new T.MeshStandardMaterial({ color: "#eee6d4", roughness: 0.95, transparent: true, opacity: 0.7 });
  for (const [x, z, sx, sz] of [[-44.7, -1.3, 1.3, .55], [-30.2, 2.8, 1.6, .4], [25.5, -1.0, 1.1, .5], [13.5, 16.5, 1.0, .4], [-13.3, 21.5, 1.0, .4], [18.5, 28.8, 3.2, .85], [33, 26.5, 2.0, .58]]) {
    const patch = new T.Mesh(new T.CircleGeometry(1, 14), crustMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.027, z);
    patch.material=crustMat.clone();patch.material.depthWrite=false;patch.material.polygonOffset=true;patch.material.polygonOffsetFactor=-1;patch.material.polygonOffsetUnits=-1;
    patch.scale.set(sx, sz, 1);
    patch.receiveShadow = true;
    scene.add(patch);
  }
  flush(scene);

  // 四围的沙丘：把镇子合在盆底。
  buildDuneRing(scene);
  return scene;
}

// ── 盆地边界：一圈环镇的沙丘 ─────────────────────────────────────────────────
function addDune(scene, x, z, w, d, h, rot, tone, seed) {
  const nx = 20,
    nz = 8;
  const pos = [],
    col = [],
    idx = [];
  const low = new T.Color(tone.low),
    mid = new T.Color(tone.mid),
    high = new T.Color(tone.high);
  for (let j = 0; j <= nz; j++) {
    const v = (j / nz) * 2 - 1;
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1;
      // 月牙形沙丘：脊线中段往盆外鼓，内坡缓、外坡陡，两翼收成丘角。
      const env = Math.pow(Math.max(0, 1 - u * u), 0.58);
      const crest = 0.34 * (1 - u * u);
      let prof;
      if (v <= crest) prof = Math.pow(Math.max(0, (v + 1) / (crest + 1)), 1.55);
      else prof = Math.pow(Math.max(0, (1 - v) / (1 - crest)), 0.82);
      const ripple = 1 + 0.028 * Math.sin(u * 15 + seed * 0.67) * Math.sin(v * 4.8 + seed * 0.31);
      const y = Math.max(0, h * env * prof * ripple);
      pos.push((u * w) / 2, y, (v * d) / 2);
      const t = Math.min(1, env * prof * 1.04);
      const c = new T.Color();
      if (t < 0.55) c.copy(low).lerp(mid, t / 0.55);
      else c.copy(mid).lerp(high, (t - 0.55) / 0.45);
      const fleck = 0.93 + 0.07 * Math.sin(u * 37 + v * 17 + seed);
      col.push(c.r * fleck, c.g * fleck, c.b * fleck);
    }
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + nx + 1,
        c = a + 1,
        d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true }),
  );
  mesh.position.set(x, 0.004, z);
  mesh.rotation.y = rot;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.style = "shigu-dune";
  scene.add(mesh);
  return mesh;
}

function buildDuneRing(scene) {
  const cx = -4,
    cz = -2;
  const rings = [
    { rx: 72, rz: 46, n: 28, p: 0.56, w: [18, 27], d: [11, 15], h: [5.2, 9.6], seed: 2.7, tone: 0 },
    { rx: 92, rz: 62, n: 32, p: 0.58, w: [24, 36], d: [17, 25], h: [10, 19], seed: 41.3, tone: 2 },
    { rx: 110, rz: 76, n: 26, p: 0.6, w: [30, 42], d: [22, 30], h: [15, 24], seed: 83.7, tone: 1 },
  ];
  for (let ri = 0; ri < rings.length; ri++) {
    const R = rings[ri];
    for (let k = 0; k < R.n; k++) {
      const seed = R.seed + k * 17.319;
      const rnd = (j) => {
        const t = Math.sin(seed * 1.37 + k * 12.9898 + j * 78.233) * 43758.5453;
        return t - Math.floor(t);
      };
      const theta = ((k + (ri === 0 ? 0.5 : 0.38)) / R.n) * Math.PI * 2 + (rnd(1) - 0.5) * 0.085;
      const cs = Math.cos(theta),
        sn = Math.sin(theta);
      const px = Math.sign(cs) * Math.pow(Math.abs(cs), R.p),
        pz = Math.sign(sn) * Math.pow(Math.abs(sn), R.p);
      const dx = px * R.rx,
        dz = pz * R.rz;
      const x = cx + dx * (1 + (rnd(2) - 0.5) * 0.035),
        z = cz + dz * (1 + (rnd(3) - 0.5) * 0.035);
      const rot = Math.atan2(dx, dz);
      const w = R.w[0] + (R.w[1] - R.w[0]) * rnd(4),
        d = R.d[0] + (R.d[1] - R.d[0]) * rnd(5),
        h = R.h[0] + (R.h[1] - R.h[0]) * rnd(6);
      const tone = DUNE_TONES[(R.tone + k + (rnd(7) > 0.6 ? 1 : 0)) % DUNE_TONES.length];
      addDune(scene, x, z, w, d, h, rot, tone, seed);
    }
  }
}

// ── 动态层：风灯、盐尘、旗幡 ─────────────────────────────────────────────────
function haloMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,226,158,1)");
  grad.addColorStop(0.32, "rgba(255,172,76,.65)");
  grad.addColorStop(1, "rgba(255,150,50,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
export function shiguScenery(scene, map) {
  const surfaces = paintTownSurfaces(scene, true, true);
  // 灯晕：与云溪、青岚、临江同一套做法，入夜才显出来；白天只留暖色灯体。
  const glows = scene.userData.shiguGlows || [];
  let lights = null,
    glowMat = null,
    poolMat = null;
  if (glows.length && typeof document !== "undefined") {
    lights = new T.Group();
    lights.name = "石鼓灯火";
    const mapTex = haloMap();
    glowMat = new T.SpriteMaterial({
      map: mapTex,
      color: 0xffa347,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    poolMat = new T.MeshBasicMaterial({
      map: mapTex,
      color: 0xff9a39,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const poolGeo = new T.PlaneGeometry(2.3, 2.0);
    for (const g of glows) {
      const glow = new T.Sprite(glowMat);
      glow.position.set(g.x, g.y + 0.02, g.z);
      glow.scale.setScalar(1.35 * (g.s || 1));
      lights.add(glow);
      if (g.y < 2.6) {
        const spot = new T.Mesh(poolGeo, poolMat);
        spot.rotation.x = -Math.PI / 2;
        spot.position.set(g.x, 0.07, g.z);
        lights.add(spot);
      }
    }
    lights.visible = false;
    scene.add(lights);
  }
  // 昼间的盐尘光点：轻轻悬浮，给空镜头一点 breathing room。
  let motes = null;
  if (typeof document !== "undefined") {
    const n = 160;
    const positions = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = -55 + ((i * 73.17) % 108);
      positions[i * 3 + 1] = 0.35 + ((i * 37.31) % 47) / 8;
      positions[i * 3 + 2] = -33 + ((i * 59.63) % 55);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(positions, 3));
    motes = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xfff2d4,
        size: 0.095,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    );
    scene.add(motes);
  }
  const flags = scene.userData.shiguFlags || [];
  return (sec, camera, night) => {
    surfaces(sec, night);
    if (lights) {
      lights.visible = night;
      glowMat.opacity = 0.42 + 0.045 * Math.sin(sec * 3.1);
      poolMat.opacity = 0.25 + 0.025 * Math.sin(sec * 2.7 + 0.8);
    }
    if (motes) {
      motes.rotation.y = sec * 0.013;
      motes.material.opacity = 0.45 + 0.1 * Math.sin(sec * 0.8);
    }
    for (const f of flags) f.mesh.rotation.y = f.base + Math.sin(sec * 1.35 + f.phase) * f.amp;
  };
}
