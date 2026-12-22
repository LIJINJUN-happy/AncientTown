import * as T from "three";
import { indoorActor } from "./interior-actors.js";
import {
  addBox,
  addHangingLamp,
  addPlane,
  addResident,
  addShopCounter,
  addSign,
  addSphere,
  canvasTexture,
  makeActorsUpdate,
  mat,
  rugTexture,
  signTexture,
  themePalette,
} from "./interior-shops.js";

// 青岚镇（石木山居）与临江镇（水乡商埠）的可进入内景。
// 六间屋子都沿用 15×10 的敞开式内堂，但用石墙/白墙、木地板/石板、
// 不同的窗景与陈设区分两镇的气质；人物仍由 indoorActor 驱动。

const FONT = 'KaiTi, STKaiti, "Noto Serif SC", "Microsoft YaHei", serif';

/* ------------------------------------------------------------------ 共用造景 */

function qinglanPalette(overrides = {}) {
  const p = themePalette({
    plaster: 0xe7d9bf,
    plasterShade: 0xd5c4a8,
    wood: 0x745440,
    woodDark: 0x3d2d25,
    woodLight: 0xa17a54,
    woodPale: 0xc09a6e,
    floor: 0x7a7468,
    floorAlt: 0x867e70,
    floorDark: 0x514b43,
    green: 0x466351,
    greenLight: 0x728b70,
    greenDark: 0x304b40,
    red: 0xa74a33,
    redDark: 0x6e3024,
    gold: 0xd3ae63,
    brass: 0xbf984e,
    ...overrides,
  });
  p.stone = mat(0x9e9587, { roughness: 0.96 });
  p.stoneLight = mat(0xb7ad9a, { roughness: 0.96 });
  p.stoneDark = mat(0x726d63, { roughness: 0.96 });
  p.moss = mat(0x66745b, { roughness: 0.98 });
  p.water = mat(0x4c7b83, { roughness: 0.46, metalness: 0.06 });
  return p;
}

function linjiangPalette(overrides = {}) {
  const p = themePalette({
    plaster: 0xede5d3,
    plasterShade: 0xddd2bb,
    wood: 0x604435,
    woodDark: 0x30251f,
    woodLight: 0x9b7856,
    woodPale: 0xc3a27b,
    floor: 0x8a6e53,
    floorAlt: 0x96785a,
    floorDark: 0x5f4937,
    green: 0x37655f,
    greenLight: 0x70908a,
    greenDark: 0x274c4b,
    red: 0xa74c32,
    redDark: 0x713126,
    gold: 0xd2ad64,
    brass: 0xc29b54,
    jarBlue: 0x477a84,
    celadon: 0x8eb5ae,
    ...overrides,
  });
  p.stone = mat(0xa2ada6, { roughness: 0.93 });
  p.stoneLight = mat(0xbac1b6, { roughness: 0.93 });
  p.stoneDark = mat(0x74837d, { roughness: 0.93 });
  p.water = mat(0x4c7b83, { roughness: 0.46, metalness: 0.06 });
  p.fishSilver = mat(0x9fb6b9, { metalness: 0.2, roughness: 0.45 });
  p.fishBlue = mat(0x577987, { metalness: 0.16, roughness: 0.5 });
  p.fishGold = mat(0xc7a15a, { metalness: 0.12, roughness: 0.5 });
  return p;
}

const floorMaps = new Map();
function floorMap(planks) {
  if (floorMaps.has(planks)) return floorMaps.get(planks);
  // 所有内景共享纹理，不消耗外景的随机序列。
  const map = canvasTexture(1024, 256, (c) => {
    let seed = 237;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 2300; i++) {
      c.fillStyle = i % 2 ? "#81644421" : "#46362f1f";
      c.fillRect(
        next() * 1024,
        next() * 256,
        next() * (planks ? 37 : 6),
        1 + next() * 2,
      );
    }
    if (planks) {
      c.strokeStyle = "#67392042";
      c.lineWidth = 1.1;
      for (let i = 0; i < 54; i++) {
        const y = next() * 256;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(237, y + 12, 683, y - 14, 1024, y + 3);
        c.stroke();
      }
    } else {
      c.strokeStyle = "#857a6780";
      c.lineWidth = 4;
      c.strokeRect(2, 2, 1020, 252);
    }
  });
  if (map) {
    map.anisotropy = 4;
    floorMaps.set(planks, map);
  }
  return map;
}

function floorAndTrim(room, p, planks) {
  const map = floorMap(planks);
  const colors = [p.floor, p.floorAlt, p.floorShade ?? p.floor, p.floorAlt];
  for (const material of colors) material.map = map;
  // 从相邻行错开半块，贴边的板材就地截断，不能伸出墙脚。
  const rows = planks ? 16 : 10,
    pitch = planks ? 5 : 3,
    rowDepth = 10.16 / rows;
  for (let row = 0; row < rows; row++) {
    const z = -5.18 + (row + 0.5) * rowDepth;
    const offset = row % 2 ? pitch * 0.5 : 0;
    for (
      let start = -7.45 - offset, col = 0;
      start < 7.45;
      start += pitch, col++
    ) {
      const left = Math.max(-7.45, start),
        right = Math.min(start + pitch, 7.45);
      const gap = planks ? 0.016 : 0.038;
      if (right - left <= gap) continue;
      addBox(
        room,
        colors[(row + col) % 4],
        right - left - gap,
        0.045,
        rowDepth - gap,
        (left + right) / 2,
        0.017,
        z,
        { shadow: false, name: "内堂地面" },
      );
    }
  }
  // 剖面收边、黄铜压条和两侧柱脚。
  for (const [y, h, material] of [
    [-0.13, 0.13, p.woodDark],
    [-0.043, 0.034, p.woodLight],
    [0.008, 0.061, p.wood],
  ]) {
    addBox(room, material, 15.54, h, 0.16, 0, y, 5.26);
  }
  for (const x of [-7.46, -5, -2.5, 0, 2.5, 5, 7.46]) {
    addBox(room, p.brass, 0.077, 0.191, 0.018, x, -0.065, 5.35);
  }
}

function gallery(room, p, theme) {
  // 侧墙加通长的格栅和分段挑梁，保留陈设、窗景与人物行走的空间。
  addBox(room, p.woodDark, 0.34, 0.2, 10.65, -7.58, 4.45, -0.15);
  addBox(room, p.wood, 0.14, 0.09, 10.28, -7.39, 3.36, -0.12);
  for (let j = 0; j < 5; j++) {
    const z = -4.04 + j * 2;
    addBox(room, p.woodDark, 0.12, 3.17, 0.105, -7.39, 2.79, z - 0.94);
    addBox(room, p.woodLight, 0.16, 0.09, 1.97, -7.38, 4.13, z);
    addBox(room, p.wood, 0.08, 0.05, 1.94, -7.37, 3.61, z);
    for (let i = -3; i <= 3; i++)
      addBox(room, p.wood, 0.07, 0.76, 0.037, -7.37, 3.77, z + i * 0.234);
    addBox(room, p.woodDark, 0.29, 0.18, 0.29, -7.32, 4.24, z - 0.94);
    addBox(room, p.woodLight, 0.4, 0.12, 0.39, -7.25, 4.35, z - 0.94);
  }
  const art = viewTexture(theme === "mountain" ? "mountain" : "lake");
  if (art) {
    const mat = new T.MeshStandardMaterial({ map: art, color: 0xffedcd });
    addBox(room, p.woodDark, 0.086, 1.69, 3.16, -7.35, 2.29, 1.91);
    const window = addPlane(room, mat, 2.99, 1.54, -7.3, 2.29, 1.91);
    window.rotation.y = Math.PI / 2;
    for (const z of [0.96, 2.86])
      addBox(room, p.wood, 0.08, 1.57, 0.046, -7.27, 2.29, z);
    addBox(room, p.woodLight, 0.19, 0.082, 3.26, -7.3, 1.43, 1.91);
  }
}

function buildTownRoom(id, name, p, theme, options = {}) {
  const scene = new T.Scene();
  scene.background = new T.Color(options.background ?? 0xf0e3c8);
  scene.name = `${name} · 内堂`;
  const camera = new T.OrthographicCamera(-8.8, 8.8, 5.8, -5.8, 0.1, 100);
  camera.position.set(8.2, 9.2, 13.4);
  camera.lookAt(0, 1.75, -0.4);
  camera.updateMatrixWorld();

  scene.add(new T.HemisphereLight(0xfff4df, 0x584335, 1.55));
  const sun = new T.DirectionalLight(0xffe7c2, 2.15);
  sun.position.set(-6.5, 11, 9.5);
  sun.target.position.set(0, 1.2, -0.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 0.5,
    far: 35,
  });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  const room = new T.Group();
  room.name = `${name} · 室内`;
  room.userData.interior = id;
  scene.add(room);

  addBox(room, p.floorDark, 15.5, 0.17, 10.8, 0, -0.085, -0.1, {
    shadow: false,
  });
  floorAndTrim(room, p, options.floor === "planks");
  if (id !== "hudongXiu" && id !== "yuhang") gallery(room, p, theme);
  addBox(room, p.woodDark, 15.3, 0.25, 0.26, 0, 0.12, -5.12);
  addBox(room, p.plaster, 15.5, 4.45, 0.3, 0, 2.225, -5.36);
  addBox(
    room,
    theme === "mountain" ? p.stoneDark : p.wood,
    15.3,
    1.08,
    0.12,
    0,
    0.62,
    -5.18,
  );
  addBox(room, p.woodLight, 15.3, 0.09, 0.16, 0, 1.19, -5.14);
  addBox(room, p.woodDark, 15.3, 0.1, 0.15, 0, 0.09, -5.14);
  for (const x of [-7.48, -1.3, 5.25, 7.48])
    addBox(room, p.woodDark, 0.17, 4.45, 0.16, x, 2.225, -5.19);
  addBox(room, p.woodDark, 15.5, 0.19, 0.3, 0, 4.45, -5.18);
  addBox(room, p.woodDark, 15.1, 0.12, 0.18, 0, 3.18, -5.12);
  addBox(room, p.plaster, 0.3, 4.45, 10.55, -7.6, 2.225, -0.15);
  addBox(
    room,
    theme === "mountain" ? p.stoneDark : p.wood,
    0.11,
    1.08,
    10.4,
    -7.42,
    0.62,
    -0.15,
  );
  addBox(room, p.woodLight, 0.1, 0.09, 10.4, -7.4, 1.19, -0.15);
  addBox(room, p.woodDark, 0.14, 0.12, 10.4, -7.38, 0.09, -0.15);
  addBox(room, p.woodDark, 0.16, 4.45, 0.16, -7.5, 2.225, 4.82);
  addBox(room, p.wood, 0.29, 0.42, 10.5, 7.62, 0.21, -0.1);
  addBox(room, p.woodLight, 0.33, 0.08, 10.5, 7.62, 0.46, -0.1);
  addBox(room, p.woodDark, 0.17, 4.45, 0.16, 7.48, 2.225, -5.2);
  addBox(room, p.woodDark, 15.1, 0.02, 0.055, 0, 0.052, 4.97, {
    shadow: false,
  }).name = "门槛压条";

  if (theme === "mountain") {
    addBox(room, p.stoneDark, 15.18, 0.64, 0.2, 0, 0.38, -5.13);
    for (let i = 0; i < 12; i++) {
      const x = -6.92 + i * 1.255;
      addBox(
        room,
        i % 2 ? p.stone : p.stoneLight,
        1.08,
        0.28,
        0.085,
        x,
        0.26,
        -5.025,
        { shadow: false },
      );
      addBox(
        room,
        i % 3 ? p.stoneLight : p.stone,
        0.88,
        0.25,
        0.085,
        x + 0.13,
        0.525,
        -5.025,
        { shadow: false },
      );
    }
  } else {
    // 白墙马头墙商埠：腰线与木枋。
    addBox(room, p.woodDark, 15.2, 0.085, 0.16, 0, 2.98, -5.13);
    addBox(room, p.woodLight, 15.2, 0.035, 0.16, 0, 2.92, -5.11);
  }

  if (options.rug !== false) {
    const map = rugTexture();
    const rugMaterial = new T.MeshStandardMaterial({
      map,
      color: map ? (options.rugColor ?? 0xffffff) : 0x754333,
      roughness: 0.96,
    });
    addBox(room, rugMaterial, 5.3, 0.022, 2.62, 0.95, 0.053, 3.12, {
      shadow: false,
    });
  }
  return { scene, camera, room };
}

/** 山景 / 湖景 / 荷塘窗景。Node 环境无 canvas 时返回 null，材质用纯色兜底。 */
function viewTexture(kind) {
  return canvasTexture(640, 360, (ctx) => {
    const w = 640,
      h = 360;
    let sky;
    if (kind === "lake") {
      sky = ctx.createLinearGradient(0, 0, 0, h * 0.64);
      sky.addColorStop(0, "#f5e8d0");
      sky.addColorStop(0.58, "#cfddda");
      sky.addColorStop(1, "#a8c5c3");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.64);
      ctx.fillStyle = "#b6cfc7";
      ctx.beginPath();
      ctx.moveTo(0, 230);
      ctx.quadraticCurveTo(130, 148, 240, 214);
      ctx.quadraticCurveTo(360, 128, 470, 200);
      ctx.quadraticCurveTo(560, 150, 640, 210);
      ctx.lineTo(640, 248);
      ctx.lineTo(0, 248);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#7fa5a3";
      ctx.beginPath();
      ctx.moveTo(0, 246);
      ctx.quadraticCurveTo(180, 190, 330, 233);
      ctx.quadraticCurveTo(490, 180, 640, 226);
      ctx.lineTo(640, 255);
      ctx.lineTo(0, 255);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#9ec4c6";
      ctx.beginPath();
      ctx.arc(470, 86, 29, 0, Math.PI * 2);
      ctx.fill();
      const water = ctx.createLinearGradient(0, 235, 0, h);
      water.addColorStop(0, "#89b3b5");
      water.addColorStop(1, "#426f7e");
      ctx.fillStyle = water;
      ctx.fillRect(0, 235, w, h - 235);
      ctx.strokeStyle = "#e7e0becc";
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const y = 257 + i * 8;
        ctx.beginPath();
        ctx.moveTo(30 + (i % 4) * 70, y);
        ctx.lineTo(150 + (i % 3) * 85, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#344b4d";
      ctx.beginPath();
      ctx.moveTo(184, 306);
      ctx.quadraticCurveTo(266, 330, 356, 304);
      ctx.lineTo(338, 322);
      ctx.quadraticCurveTo(270, 345, 210, 323);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ddcfac";
      ctx.beginPath();
      ctx.moveTo(270, 284);
      ctx.lineTo(288, 314);
      ctx.lineTo(252, 314);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#556a54";
      ctx.lineWidth = 4;
      for (let i = 0; i < 7; i++) {
        const x = 32 + i * 9;
        ctx.beginPath();
        ctx.moveTo(x, 14);
        ctx.quadraticCurveTo(x - 12, 94 + i * 8, x + 30 + i * 5, 138 + i * 5);
        ctx.stroke();
        ctx.fillStyle = "#6d8e66";
        ctx.beginPath();
        ctx.ellipse(x + 20, 82 + i * 11, 4, 20, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "lotus") {
      const water = ctx.createLinearGradient(0, 0, 0, h);
      water.addColorStop(0, "#dfe7d7");
      water.addColorStop(0.45, "#a9c9c1");
      water.addColorStop(1, "#547f84");
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const x = (i * 73 + 31) % w;
        const y = 190 + ((i * 27) % 130);
        ctx.fillStyle = i % 2 ? "#517f67" : "#709877";
        ctx.beginPath();
        ctx.ellipse(
          x,
          y,
          68 + (i % 3) * 14,
          22 + (i % 2) * 8,
          -0.15 + i * 0.13,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.strokeStyle = "#d5dfc2aa";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 34, y);
        ctx.lineTo(x + 37, y - 3);
        ctx.stroke();
      }
      for (const [fx, fy, fs] of [
        [152, 138, 1],
        [405, 115, 0.8],
        [522, 202, 0.68],
      ]) {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(fs, fs);
        for (let p = 0; p < 9; p++) {
          const a = (p / 9) * Math.PI * 2 - Math.PI / 2;
          ctx.fillStyle = p % 2 ? "#f4d6c9" : "#e9aeb5";
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(a) * 26,
            Math.sin(a) * 18,
            13,
            25,
            a + Math.PI / 2,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.fillStyle = "#d7bd73";
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = "#64836b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fx, fy + 12);
        ctx.lineTo(fx + 2, fy + 92);
        ctx.stroke();
      }
      ctx.strokeStyle = "#68826f";
      ctx.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const x = 560 + i * 12;
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.quadraticCurveTo(x - 14, 248 - i * 18, x + 9, 157 - i * 17);
        ctx.stroke();
      }
    } else {
      sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#f1e7d1");
      sky.addColorStop(0.55, "#cad8ca");
      sky.addColorStop(1, "#9eb7a5");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e2b575";
      ctx.beginPath();
      ctx.arc(480, 86, 34, 0, Math.PI * 2);
      ctx.fill();
      const layers = [
        ["#91a698", 0.6, 0.14],
        ["#6d8a7b", 0.7, 0.22],
        ["#466b5c", 0.82, 0.27],
        ["#2f5045", 0.93, 0.16],
      ];
      for (const [color, base, amp] of layers) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * base);
        for (let i = 0; i <= 10; i++) {
          const x = (i / 10) * w;
          const y =
            h * base -
            Math.sin(i * 1.5 + base * 7) * h * amp -
            Math.cos(i * 0.71 + base * 5) * h * amp * 0.5;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#f5f0def0";
      for (const [x, y, rw, rh] of [
        [0, 228, 290, 29],
        [260, 270, 300, 25],
        [40, 305, 300, 20],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x + rw / 2, y, rw / 2, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 山脚松林。
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 38;
        const top = 270 - (i % 3) * 24;
        ctx.strokeStyle = "#3c4334";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, 350);
        ctx.lineTo(x + 2, top + 24);
        ctx.stroke();
        ctx.fillStyle = i % 2 ? "#3c5c4d" : "#506b57";
        for (let t = 0; t < 3; t++) {
          ctx.beginPath();
          ctx.moveTo(x + 2, top + t * 19);
          ctx.lineTo(x - 26 + t * 4, top + 40 + t * 19);
          ctx.lineTo(x + 30 - t * 4, top + 40 + t * 19);
          ctx.closePath();
          ctx.fill();
        }
      }
      // 山间驿亭。
      ctx.fillStyle = "#4c3e31";
      ctx.fillRect(500, 272, 5, 46);
      ctx.fillRect(556, 272, 5, 46);
      ctx.fillStyle = "#6a5140";
      ctx.beginPath();
      ctx.moveTo(485, 270);
      ctx.lineTo(530, 233);
      ctx.lineTo(578, 270);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bc8052";
      ctx.fillRect(510, 282, 38, 36);
    }
    ctx.strokeStyle = "#e8d6aa";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = "#80705a";
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, w - 32, h - 32);
  });
}

function addViewWindow(room, p, kind, options = {}) {
  const {
    x = 0,
    y = 2.7,
    z = -5.01,
    w = 4,
    h = 1.9,
    cols = 2,
    rows = 2,
    frame = p.woodDark,
  } = options;
  const map = viewTexture(kind);
  const pane = addPlane(
    room,
    new T.MeshBasicMaterial({
      map,
      color: map ? 0xffffff : kind === "mountain" ? 0x9aada1 : 0x8fb4b6,
    }),
    w,
    h,
    x,
    y,
    z,
  );
  pane.name =
    kind === "mountain" ? "山景窗" : kind === "lotus" ? "荷塘窗" : "湖景窗";
  addBox(room, frame, w + 0.24, 0.17, 0.18, x, y + h / 2 + 0.06, z + 0.04);
  addBox(room, frame, w + 0.24, 0.17, 0.2, x, y - h / 2 - 0.06, z + 0.04);
  for (const side of [-1, 1]) {
    addBox(
      room,
      frame,
      0.17,
      h + 0.28,
      0.19,
      x + side * (w / 2 + 0.045),
      y,
      z + 0.04,
    );
  }
  for (let i = 1; i < cols; i++) {
    addBox(
      room,
      frame,
      0.065,
      h,
      0.09,
      x - w / 2 + (i * w) / cols,
      y,
      z + 0.065,
      {
        shadow: false,
      },
    );
  }
  for (let i = 1; i < rows; i++) {
    addBox(
      room,
      frame,
      w,
      0.065,
      0.09,
      x,
      y - h / 2 + (i * h) / rows,
      z + 0.065,
      {
        shadow: false,
      },
    );
  }
  return pane;
}

function addRoundView(room, p, kind, options = {}) {
  const { x = 0, y = 2.6, z = -5.01, r = 1.06 } = options;
  const map = viewTexture(kind);
  const pane = new T.Mesh(
    new T.CircleGeometry(r, 36),
    new T.MeshBasicMaterial({
      map,
      color: map ? 0xffffff : 0x95b4b0,
    }),
  );
  pane.position.set(x, y, z);
  pane.name = "月洞荷塘窗";
  room.add(pane);
  const rim = new T.Mesh(
    new T.TorusGeometry(r + 0.035, 0.075, 6, 36),
    p.woodDark,
  );
  rim.position.set(x, y, z + 0.05);
  room.add(rim);
  addBox(room, p.woodDark, 2 * r + 0.24, 0.075, 0.11, x, y, z + 0.075, {
    shadow: false,
  });
  addBox(room, p.woodDark, 0.075, 2 * r, 0.11, x, y, z + 0.08, {
    shadow: false,
  });
  addBox(
    room,
    p.woodLight,
    2 * r + 0.36,
    0.09,
    0.24,
    x,
    y - r - 0.02,
    z + 0.09,
  );
  return pane;
}

function addTeaPot(parent, p, x, y, z, scale = 1) {
  const pot = new T.Group();
  pot.position.set(x, y, z);
  pot.scale.setScalar(scale);
  const material = p.jarBrown;
  const body = new T.Mesh(new T.SphereGeometry(1, 10, 7), material);
  body.scale.set(0.18, 0.135, 0.16);
  body.position.y = 0.14;
  body.castShadow = true;
  pot.add(body);
  addSphere(pot, material, 0, 0.265, 0, 0.075, 0.04, 0.075);
  addSphere(pot, p.brass, 0, 0.305, 0, 0.03, 0.03, 0.03, false);
  const spout = new T.Mesh(new T.ConeGeometry(0.05, 0.25, 6), material);
  spout.rotation.z = -Math.PI / 2;
  spout.position.set(0.23, 0.17, 0);
  pot.add(spout);
  const handle = new T.Mesh(new T.TorusGeometry(0.1, 0.022, 5, 12), material);
  handle.rotation.y = Math.PI / 2;
  handle.position.set(-0.17, 0.16, 0);
  pot.add(handle);
  parent.add(pot);
  return pot;
}

function addRoundTeaTable(room, p, x, z, scale = 1) {
  const table = new T.Group();
  table.name = "茶桌";
  table.position.set(x, 0.04, z);
  const top = new T.Mesh(
    new T.CylinderGeometry(0.78 * scale, 0.78 * scale, 0.1, 18),
    p.wood,
  );
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);
  const pedestal = new T.Mesh(
    new T.CylinderGeometry(0.16 * scale, 0.25 * scale, 0.71, 10),
    p.woodDark,
  );
  pedestal.position.y = 0.375;
  pedestal.castShadow = true;
  table.add(pedestal);
  const foot = new T.Mesh(
    new T.CylinderGeometry(0.44 * scale, 0.5 * scale, 0.08, 12),
    p.woodDark,
  );
  foot.position.y = 0.06;
  table.add(foot);
  addTeaPot(table, p, 0.02, 0.82, -0.04, 0.96 * scale);
  for (const [cx, cz] of [
    [0.34 * scale, 0.16 * scale],
    [-0.25 * scale, 0.2 * scale],
    [0.36 * scale, -0.28 * scale],
  ]) {
    const cup = new T.Mesh(
      new T.CylinderGeometry(0.052, 0.043, 0.075, 9),
      p.ceramic,
    );
    cup.position.set(cx, 0.86, cz);
    cup.castShadow = true;
    table.add(cup);
  }
  room.add(table);
  for (const [sx, sz] of [
    [0.98 * scale, 0.12 * scale],
    [-0.12 * scale, 0.94 * scale],
  ]) {
    const stoolTop = new T.Mesh(
      new T.CylinderGeometry(0.23 * scale, 0.2 * scale, 0.13, 10),
      p.wood,
    );
    stoolTop.position.set(x + sx, 0.46, z + sz);
    stoolTop.castShadow = true;
    room.add(stoolTop);
    const stoolLeg = new T.Mesh(
      new T.CylinderGeometry(0.09 * scale, 0.13 * scale, 0.4, 8),
      p.woodDark,
    );
    stoolLeg.position.set(x + sx, 0.22, z + sz);
    room.add(stoolLeg);
  }
}

/* ------------------------------------------------------------------ 青岚驿 */
export function buildQinglanInnInterior() {
  const p = qinglanPalette();
  const { scene, camera, room } = buildTownRoom(
    "qinglanInn",
    "青岚驿",
    p,
    "mountain",
    { background: 0xeee4d0, rugColor: 0xcbb794 },
  );
  addSign(room, "青岚驿", {
    background: "#3a4a3a",
    foreground: "#f2d791",
    border: "#bd9658",
    fontSize: 158,
    seal: true,
    sealText: "青岚",
  });
  addViewWindow(room, p, "mountain", {
    x: -4.42,
    y: 2.64,
    z: -5.02,
    w: 4.15,
    h: 1.8,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });

  // 山货架：陶罐、松脂、纸包与晒干的菌子。
  const shelfZ = -5.03;
  addBox(room, p.woodDark, 4.78, 1.9, 0.14, 2.93, 2.07, shelfZ - 0.05);
  for (const y of [1.46, 2.13, 2.8]) {
    addBox(room, p.woodDark, 4.72, 0.085, 0.46, 2.93, y - 0.04, shelfZ + 0.12);
  }
  for (const x of [0.55, 2.93, 5.31]) {
    addBox(room, p.wood, 0.14, 1.95, 0.44, x, 2.05, shelfZ + 0.11);
  }
  const jarGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarMats = [p.ceramic, p.jarBlue, p.jarBrown, p.celadon, p.jarBrown];
  const packageMats = [p.paper, p.paperLight, p.egg, p.redDark];
  for (let row = 0; row < 3; row++) {
    const baseY = [1.46, 2.13, 2.8][row];
    for (let i = 0; i < 5; i++) {
      const x = 0.9 + i * 0.937;
      if (row === 1 && (i === 1 || i === 3)) {
        const boxW = 0.44;
        const boxH = 0.3 + (i % 2) * 0.05;
        addBox(
          room,
          packageMats[(i + row) % packageMats.length],
          boxW,
          boxH,
          0.3,
          x,
          baseY + boxH / 2,
          shelfZ + 0.2,
        );
        addBox(
          room,
          p.paperLight,
          0.2,
          0.1,
          0.02,
          x,
          baseY + boxH * 0.55,
          shelfZ + 0.36,
          {
            shadow: false,
          },
        );
        addBox(
          room,
          p.gold,
          0.42,
          0.025,
          0.025,
          x,
          baseY + boxH,
          shelfZ + 0.34,
          {
            shadow: false,
          },
        );
      } else if (row === 2 && i === 2) {
        // 成串挂下来的干菌。
        const bundle = new T.Mesh(
          new T.CylinderGeometry(0.12, 0.17, 0.38, 8),
          p.jarBrown,
        );
        bundle.position.set(x, baseY + 0.21, shelfZ + 0.21);
        bundle.castShadow = true;
        room.add(bundle);
        addSphere(
          room,
          p.paper,
          x,
          baseY + 0.42,
          shelfZ + 0.21,
          0.12,
          0.05,
          0.12,
          false,
        );
        addBox(room, p.ink, 0.035, 0.12, 0.035, x, baseY + 0.5, shelfZ + 0.21, {
          shadow: false,
        });
      } else {
        const h = 0.28 + ((i + row) % 3) * 0.075;
        const rad = 0.135 + ((i + row) % 2) * 0.025;
        const jar = new T.Mesh(
          jarGeo,
          row === 2 && i === 4
            ? p.jarBrown
            : jarMats[(i + row * 2) % jarMats.length],
        );
        jar.position.set(x, baseY + h / 2, shelfZ + 0.19);
        jar.scale.set(rad, h, rad);
        jar.castShadow = true;
        room.add(jar);
        const lid = new T.Mesh(lidGeo, p.brass);
        lid.position.set(x, baseY + h + 0.015, shelfZ + 0.19);
        lid.scale.set(rad, 0.15, rad);
        room.add(lid);
        addBox(
          room,
          p.paperLight,
          0.16,
          0.085,
          0.02,
          x,
          baseY + h * 0.5,
          shelfZ + 0.19 + rad + 0.006,
          {
            shadow: false,
          },
        );
      }
    }
  }
  // 檐下两串红椒，带一点山居烟火气。
  for (const [x, y0, count] of [
    [-2.05, 2.15, 7],
    [-6.45, 2.18, 8],
  ]) {
    addBox(room, p.woodDark, 0.035, 0.96, 0.035, x, y0 + 0.48, -4.65, {
      shadow: false,
    });
    for (let i = 0; i < count; i++) {
      addSphere(
        room,
        i % 3 === 0 ? p.redDark : p.red,
        x + (i % 2 ? 0.07 : -0.06),
        y0 - i * 0.115,
        -4.61,
        0.055,
        0.08,
        0.045,
        false,
      );
    }
  }

  // 山石壁炉、火塘与铁壶。
  addBox(room, p.stoneDark, 3.05, 0.86, 0.82, -4.25, 0.47, -4.55);
  addBox(room, p.stone, 3.24, 0.16, 0.94, -4.25, 0.94, -4.55);
  addBox(room, mat(0x231d19), 1.44, 0.58, 0.08, -4.25, 0.43, -4.1);
  const emberMat = new T.MeshStandardMaterial({
    color: 0xf17a2e,
    emissive: 0xff5615,
    emissiveIntensity: 1.15,
    roughness: 0.8,
    flatShading: true,
  });
  addBox(room, emberMat, 0.96, 0.31, 0.06, -4.25, 0.3, -4.055);
  for (const [dx, s] of [
    [-0.31, 0.09],
    [0.0, 0.11],
    [0.29, 0.085],
  ]) {
    addSphere(room, emberMat, -4.25 + dx, 0.27, -4.02, s, s * 0.8, s, false);
  }
  const fireLight = new T.PointLight(0xff8b45, 1.1, 5.5, 2);
  fireLight.position.set(-4.15, 0.98, -3.55);
  room.add(fireLight);
  const kettle = new T.Group();
  kettle.name = "铁壶";
  const potMat = mat(0x3f4645, { metalness: 0.25, roughness: 0.55 });
  const kettleBody = new T.Mesh(new T.SphereGeometry(1, 10, 7), potMat);
  kettleBody.scale.set(0.24, 0.19, 0.22);
  kettleBody.position.set(-4.25, 1.19, -4.12);
  kettleBody.castShadow = true;
  kettle.add(kettleBody);
  addSphere(kettle, potMat, -4.25, 1.37, -4.12, 0.15, 0.055, 0.15);
  addSphere(kettle, p.brass, -4.25, 1.43, -4.12, 0.05, 0.04, 0.05, false);
  const handle = new T.Mesh(
    new T.TorusGeometry(0.27, 0.025, 4, 12, Math.PI),
    potMat,
  );
  handle.position.set(-4.25, 1.32, -4.12);
  kettle.add(handle);
  room.add(kettle);
  const logMat = mat(0x6e4e35);
  for (let i = 0; i < 4; i++) {
    const log = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.8, 7), logMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(
      -6.68 + (i % 2) * 0.1,
      0.11 + i * 0.16,
      -4.25 + (i % 2) * 0.2,
    );
    log.castShadow = true;
    room.add(log);
  }

  const counter = addShopCounter(room, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "山货栈",
    plaqueColors: { background: "#3b4b3c", foreground: "#ecd18e" },
  });
  // 柜台上的账本、油灯、山货与猎叉油壶。
  addBox(counter, p.redDark, 0.68, 0.035, 0.4, 1.35, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.36, 1.2, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.36, 1.5, 1.11, 1.82);
  addBox(counter, p.red, 0.025, 0.01, 0.37, 1.35, 1.108, 1.82);
  addBox(counter, p.ink, 0.32, 0.03, 0.14, 0.46, 1.1, 1.8);
  addBox(counter, p.brass, 0.06, 0.28, 0.06, 0.28, 1.25, 1.77);
  addSphere(
    counter,
    new T.MeshStandardMaterial({
      color: 0xffd27c,
      emissive: 0xb76a2a,
      emissiveIntensity: 0.55,
    }),
    0.28,
    1.41,
    1.77,
    0.09,
    0.13,
    0.09,
    false,
  );
  const bowl = new T.Mesh(
    new T.CylinderGeometry(0.22, 0.16, 0.18, 12, 1, true),
    p.woodPale,
  );
  bowl.position.set(2.9, 1.18, 1.76);
  bowl.castShadow = true;
  counter.add(bowl);
  for (let i = 0; i < 8; i++) {
    addSphere(
      counter,
      i % 2 ? p.jarBrown : p.egg,
      2.8 + (i % 3) * 0.11,
      1.27 + (i % 2) * 0.035,
      1.75 + (i % 2) * 0.04,
      0.06,
      0.045,
      0.06,
      false,
    );
  }
  const oilPot = new T.Mesh(jarGeo, p.jarBrown);
  oilPot.position.set(4.0, 1.2, 1.78);
  oilPot.scale.set(0.15, 0.25, 0.14);
  oilPot.castShadow = true;
  counter.add(oilPot);
  addSphere(counter, p.brass, 4.0, 1.34, 1.78, 0.12, 0.04, 0.11, false);

  addHangingLamp(room, p, -1.7, 3.5, -1.36, 0.83);
  addHangingLamp(room, p, 4.55, 3.48, -1.2, 0.82);

  const ownerModel = addResident(scene, 3, {
    name: "柳伯",
    role: "驿掌柜",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "柳伯",
    role: "驿掌柜",
    primary: true,
    seed: 71,
    nodes: [{ x: 1.9, z: 0.55, face: 0.08, work: "polish" }],
  });
  const helperModel = addResident(scene, 4, {
    name: "阿竹",
    role: "山货伙计",
    scale: 0.82,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿竹",
    role: "山货伙计",
    seed: 72,
    start: 2,
    speed: 0.5,
    firstDelay: 1.5,
    nodes: [
      { x: -5.45, z: 0.45, face: 2.3, work: "arrange", dwell: 3.1 },
      { x: -3.75, z: 3.15, face: 0.7, work: "sweep", dwell: 3.4 },
      { x: -0.4, z: 3.18, face: Math.PI, work: "sort", dwell: 2.9 },
      { x: 4.5, z: 3.14, face: Math.PI, work: "arrange", dwell: 3.0 },
      { x: 5.8, z: 0.75, face: 2.6, work: "arrange", dwell: 2.8 },
      { x: 5.45, z: -2.55, face: Math.PI, work: "sort", dwell: 3.0 },
      { x: -3.95, z: -2.65, face: Math.PI, work: "stoke", dwell: 3.2 },
      { x: -1.2, z: -2.75, face: Math.PI, work: "write", dwell: 2.9 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 青岚水磨 */
export function buildQinglanMillInterior() {
  const p = qinglanPalette({
    plaster: 0xe4dbc6,
    wood: 0x654c39,
    woodDark: 0x382c23,
    woodLight: 0x997954,
    woodPale: 0xbc9e75,
  });
  const { scene, camera, room } = buildTownRoom(
    "qinglanMill",
    "青岚水磨",
    p,
    "mountain",
    { background: 0xebe4d2, rugColor: 0xc3c4ad },
  );
  addSign(room, "青岚水磨", {
    background: "#2f4b3e",
    foreground: "#f0d994",
    border: "#bd9658",
    fontSize: 150,
    seal: true,
    sealText: "青岚",
  });
  addViewWindow(room, p, "lake", {
    x: -4.55,
    y: 2.7,
    z: -5.02,
    w: 4.15,
    h: 1.9,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });

  // 水轮：在溪景窗前一格格转起来。
  const wheel = new T.Group();
  wheel.name = "水轮";
  wheel.position.set(-4.55, 2.03, -4.64);
  const rim = new T.Mesh(new T.TorusGeometry(1.08, 0.115, 6, 28), p.woodDark);
  wheel.add(rim);
  const innerRing = new T.Mesh(new T.TorusGeometry(0.58, 0.065, 5, 22), p.wood);
  wheel.add(innerRing);
  for (let i = 0; i < 8; i++) {
    const spoke = new T.Group();
    spoke.rotation.z = (i / 8) * Math.PI * 2;
    addBox(spoke, p.wood, 0.075, 1.12, 0.075, 0, 0.56, 0);
    wheel.add(spoke);
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const paddle = addBox(
      wheel,
      i % 2 ? p.woodLight : p.wood,
      0.36,
      0.2,
      0.13,
      Math.cos(angle) * 1.15,
      Math.sin(angle) * 1.15,
      0.02,
    );
    paddle.rotation.z = angle;
  }
  const axle = new T.Mesh(
    new T.CylinderGeometry(0.13, 0.13, 0.42, 10),
    p.woodDark,
  );
  axle.rotation.x = Math.PI / 2;
  axle.position.z = 0.1;
  wheel.add(axle);
  room.add(wheel);
  // 轮下的水槽与石基。
  addBox(room, p.stoneDark, 4.05, 0.36, 0.52, -4.55, 0.18, -4.55);
  addBox(room, p.water, 3.78, 0.09, 0.36, -4.55, 0.39, -4.55, {
    shadow: false,
  });
  for (let i = 0; i < 4; i++) {
    addSphere(
      room,
      p.water,
      -5.6 + i * 0.7,
      0.45,
      -4.54 + (i % 2) * 0.07,
      0.26,
      0.035,
      0.13,
      false,
    );
  }

  // 石磨：上下两扇石盘、木把与磨眼。
  const mill = new T.Group();
  mill.name = "石磨";
  mill.position.set(-1.7, 0.04, -0.9);
  const millBase = new T.Mesh(
    new T.CylinderGeometry(0.85, 0.9, 0.22, 18),
    p.stoneDark,
  );
  millBase.position.y = 0.11;
  millBase.castShadow = true;
  mill.add(millBase);
  const lower = new T.Mesh(
    new T.CylinderGeometry(0.76, 0.8, 0.23, 20),
    p.stone,
  );
  lower.position.y = 0.34;
  lower.castShadow = true;
  mill.add(lower);
  const upper = new T.Mesh(
    new T.CylinderGeometry(0.69, 0.71, 0.27, 20),
    p.stoneLight,
  );
  upper.position.y = 0.59;
  upper.castShadow = true;
  mill.add(upper);
  const hole = new T.Mesh(
    new T.CylinderGeometry(0.095, 0.095, 0.035, 12),
    p.stoneDark,
  );
  hole.position.set(-0.23, 0.738, 0.04);
  mill.add(hole);
  addBox(mill, p.wood, 0.88, 0.09, 0.12, 0.33, 0.78, 0.1);
  addBox(mill, p.woodDark, 0.14, 0.16, 0.14, 0.78, 0.8, 0.1);
  addSphere(mill, p.egg, -0.23, 0.79, 0.04, 0.16, 0.085, 0.16, false);
  // 磨上方的木斗与即将落下的谷粒。
  const hopper = new T.Mesh(
    new T.ConeGeometry(0.36, 0.37, 10, 1, true),
    p.wood,
  );
  hopper.material = p.wood.clone();
  hopper.material.side = T.DoubleSide;
  hopper.position.set(-0.23, 1.06, 0.04);
  hopper.castShadow = true;
  mill.add(hopper);
  for (const [dx, dy, dz] of [
    [-0.21, 0.89, 0.03],
    [-0.15, 0.84, 0.07],
    [-0.25, 0.81, 0.0],
    [-0.31, 0.76, 0.02],
  ]) {
    addSphere(mill, p.egg, dx, dy, dz, 0.036, 0.036, 0.036, false);
  }
  for (let i = 0; i < 4; i++) {
    addBox(
      mill,
      p.paper,
      0.11,
      0.035,
      0.38,
      0.73,
      0.08 + i * 0.05,
      0.55 + i * 0.06,
      {
        shadow: false,
      },
    );
  }
  room.add(mill);

  // 面粉袋与谷袋：左边扎口的布袋堆。
  const sackGeo = new T.SphereGeometry(1, 10, 7);
  const sackMat = mat(0xd4c29c);
  const sackMat2 = mat(0xc5b089);
  for (const [x, z, rx, ry, rz, m] of [
    [-6.45, 1.2, 0.4, 0.28, 0.35, sackMat],
    [-6.02, 1.75, 0.37, 0.25, 0.32, sackMat2],
    [-6.47, 2.12, 0.35, 0.24, 0.3, sackMat],
    [-5.92, -2.55, 0.38, 0.27, 0.32, sackMat2],
  ]) {
    const sack = new T.Mesh(sackGeo, m);
    sack.position.set(x, 0.25, z);
    sack.scale.set(rx, ry, rz);
    sack.castShadow = true;
    room.add(sack);
    addBox(room, p.woodDark, 0.11, 0.055, 0.11, x, 0.5, z);
    addBox(room, p.paperLight, 0.2, 0.115, 0.018, x, 0.24, z + rz + 0.005, {
      shadow: false,
    });
  }

  // 后墙左半的杂粮罐架、右半的挂面架。
  addBox(room, p.woodDark, 2.12, 1.9, 0.14, 1.32, 2.03, -5.08);
  for (const y of [1.44, 2.1, 2.76]) {
    addBox(room, p.woodDark, 2.07, 0.08, 0.42, 1.32, y - 0.04, -4.93);
  }
  for (const x of [0.3, 2.35]) {
    addBox(room, p.wood, 0.12, 1.94, 0.4, x, 2.02, -4.93);
  }
  const jarGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarMats = [p.ceramic, p.jarBlue, p.jarBrown, p.celadon, p.egg];
  for (let row = 0; row < 3; row++) {
    const baseY = [1.44, 2.1, 2.76][row];
    for (let i = 0; i < 3; i++) {
      const x = 0.72 + i * 0.62;
      if (row === 2 && i === 1) {
        addBox(room, p.paper, 0.36, 0.28, 0.26, x, baseY + 0.14, -4.78);
        addBox(room, p.red, 0.19, 0.08, 0.02, x, baseY + 0.15, -4.64, {
          shadow: false,
        });
      } else {
        const h = 0.28 + ((i + row) % 3) * 0.07;
        const rad = 0.135 + ((i + row) % 2) * 0.022;
        const jar = new T.Mesh(jarGeo, jarMats[(i + row * 2) % jarMats.length]);
        jar.position.set(x, baseY + h / 2, -4.8);
        jar.scale.set(rad, h, rad);
        jar.castShadow = true;
        room.add(jar);
        const lid = new T.Mesh(lidGeo, p.brass);
        lid.position.set(x, baseY + h + 0.015, -4.8);
        lid.scale.set(rad, 0.15, rad);
        room.add(lid);
      }
    }
  }
  // 挂面架。
  addBox(room, p.woodDark, 0.12, 1.9, 0.12, 3.58, 1.96, -4.82);
  addBox(room, p.woodDark, 0.12, 1.9, 0.12, 5.1, 1.96, -4.82);
  addBox(room, p.woodDark, 1.64, 0.11, 0.16, 4.34, 2.88, -4.82);
  addBox(room, p.woodDark, 1.64, 0.1, 0.16, 4.34, 2.28, -4.82);
  for (let i = 0; i < 13; i++) {
    addBox(
      room,
      i % 4 === 0 ? p.egg : p.paperLight,
      0.048,
      0.56 + (i % 3) * 0.07,
      0.035,
      3.68 + i * 0.11,
      2.56 - (i % 3) * 0.035,
      -4.78,
      { shadow: false },
    );
  }

  const counter = addShopCounter(room, p, {
    x: 1.75,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "现磨荞麦",
    plaqueColors: { background: "#2f4b3e", foreground: "#eed391" },
  });
  // 柜台上的面粉碗、斗升与账本。
  for (const [x, z, m] of [
    [0.1, 1.78, p.paperLight],
    [0.66, 1.59, p.egg],
  ]) {
    const bowl = new T.Mesh(
      new T.CylinderGeometry(0.22, 0.15, 0.17, 12, 1, true),
      p.ceramic,
    );
    bowl.material = p.ceramic.clone();
    bowl.material.side = T.DoubleSide;
    bowl.position.set(x, 1.17, z);
    bowl.castShadow = true;
    counter.add(bowl);
    addSphere(counter, m, x, 1.27, z, 0.19, 0.055, 0.19, false);
  }
  const bucket = new T.Mesh(
    new T.CylinderGeometry(0.26, 0.22, 0.29, 12),
    p.wood,
  );
  bucket.position.set(2.3, 1.23, 1.8);
  bucket.castShadow = true;
  counter.add(bucket);
  addSphere(counter, p.paperLight, 2.3, 1.39, 1.8, 0.22, 0.065, 0.22, false);
  addBox(counter, p.woodLight, 0.7, 0.07, 0.09, 2.76, 1.28, 1.8);
  addBox(counter, p.redDark, 0.66, 0.035, 0.4, 3.5, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.35, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.35, 3.66, 1.11, 1.81);
  addBox(counter, p.red, 0.024, 0.01, 0.36, 3.5, 1.108, 1.81);
  const abacus = new T.Group();
  abacus.name = "算盘";
  abacus.position.set(1.35, 1.08, 1.8);
  addBox(abacus, p.woodDark, 0.65, 0.04, 0.3, 0, 0.02, 0);
  for (const z of [-0.12, 0.12])
    addBox(abacus, p.woodLight, 0.65, 0.04, 0.035, 0, 0.045, z);
  for (let i = 0; i < 4; i++) {
    const x = -0.2 + i * 0.13;
    addBox(abacus, p.ink, 0.011, 0.016, 0.24, x, 0.066, 0, { shadow: false });
    for (let j = 0; j < 2; j++)
      addSphere(
        abacus,
        j === 0 ? p.red : p.brass,
        x,
        0.09,
        -0.06 + j * 0.085,
        0.027,
        0.021,
        0.027,
        false,
      );
  }
  counter.add(abacus);
  addHangingLamp(room, p, -1.75, 3.5, -1.4, 0.82);
  addHangingLamp(room, p, 4.55, 3.48, -1.2, 0.8);

  const ownerModel = addResident(scene, 4, {
    name: "甘泉",
    role: "磨坊主",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "甘泉",
    role: "磨坊主",
    primary: true,
    seed: 81,
    nodes: [{ x: 1.75, z: 0.55, face: 0.08, work: "weigh" }],
  });
  const helperModel = addResident(scene, 1, {
    name: "阿荞",
    role: "磨坊学徒",
    scale: 0.82,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿荞",
    role: "磨坊学徒",
    seed: 82,
    start: 0,
    speed: 0.51,
    firstDelay: 1.4,
    nodes: [
      { x: -5.7, z: 1.7, face: 2.2, work: "sort", dwell: 3.3 },
      { x: -4.9, z: -2.35, face: Math.PI, work: "arrange", dwell: 3.1 },
      { x: -2.9, z: -0.45, face: 1.8, work: "pour", dwell: 3.4 },
      { x: -0.9, z: 3.12, face: 0.7, work: "sweep", dwell: 3.2 },
      { x: 4.8, z: 3.15, face: Math.PI, work: "sort", dwell: 2.9 },
      { x: 5.75, z: 0.8, face: 2.6, work: "arrange", dwell: 2.8 },
      { x: -0.4, z: -2.8, face: Math.PI, work: "write", dwell: 2.8 },
      { x: 4.9, z: -2.9, face: Math.PI, work: "arrange", dwell: 3.0 },
    ],
  });
  const actors = [owner, helper];
  const updateActors = makeActorsUpdate(actors);
  return {
    scene,
    camera,
    actors,
    update(time, talking = false) {
      updateActors(time, talking);
      wheel.rotation.z = time * 0.34;
    },
  };
}

/* ------------------------------------------------------------------ 青岚石作 */
export function buildQinglanStoneShopInterior() {
  const p = qinglanPalette({
    plaster: 0xe3dccb,
    wood: 0x694c38,
    woodDark: 0x372a23,
    woodLight: 0x987650,
    woodPale: 0xb99a72,
    green: 0x4d6450,
  });
  const { scene, camera, room } = buildTownRoom(
    "qinglanStoneShop",
    "青岚石作",
    p,
    "mountain",
    { background: 0xebe4d4, rug: false },
  );
  addSign(room, "青岚石作", {
    background: "#474b44",
    foreground: "#f3df9d",
    border: "#b49d67",
    fontSize: 152,
    seal: true,
    sealText: "青岚",
  });
  addViewWindow(room, p, "mountain", {
    x: -4.65,
    y: 2.68,
    z: -5.02,
    w: 3.72,
    h: 1.76,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });

  // 木吊架：一根横梁把石料从采石场吊进工房。
  addBox(room, p.woodDark, 0.2, 3.14, 0.2, -6.0, 1.58, -3.66);
  addBox(room, p.wood, 2.62, 0.16, 0.17, -4.71, 3.12, -3.66);
  addBox(room, p.woodDark, 0.13, 0.13, 0.13, -6.0, 3.25, -3.66);
  const brace = addBox(room, p.wood, 0.12, 1.22, 0.13, -5.68, 2.56, -3.66);
  brace.rotation.z = -0.62;
  addBox(room, p.woodLight, 0.035, 1.48, 0.035, -3.62, 2.27, -3.65, {
    shadow: false,
  });
  const hook = new T.Mesh(new T.TorusGeometry(0.13, 0.035, 5, 12), p.brass);
  hook.position.set(-3.62, 1.52, -3.64);
  hook.rotation.y = Math.PI / 2;
  room.add(hook);
  addBox(room, p.stone, 1.08, 0.62, 0.86, -3.62, 1.06, -3.62, {
    name: "吊装石料",
  });
  addBox(room, p.stoneLight, 0.84, 0.08, 0.68, -3.62, 1.41, -3.62, {
    shadow: false,
  });

  // 右墙工具板：錾子、木槌与墨斗。
  addBox(room, p.woodDark, 4.06, 1.62, 0.12, 3.0, 2.05, -5.07);
  for (const x of [1.15, 2.65, 4.15, 4.8]) {
    addBox(room, p.woodLight, 0.035, 1.52, 0.045, x, 2.08, -4.98, {
      shadow: false,
    });
  }
  for (let i = 0; i < 5; i++) {
    const x = 1.5 + i * 0.44;
    addBox(room, p.wood, 0.045, 0.78 + (i % 2) * 0.12, 0.045, x, 2.0, -4.92);
    addBox(room, p.stoneLight, 0.12, 0.12, 0.06, x, 2.42 + (i % 2) * 0.1, -4.9);
  }
  for (const [x, y] of [
    [3.55, 2.35],
    [4.35, 1.86],
  ]) {
    addBox(room, p.woodLight, 0.075, 0.64, 0.075, x, y, -4.9);
    addBox(room, p.woodDark, 0.34, 0.19, 0.17, x, y + 0.38, -4.89);
  }
  addBox(room, p.woodDark, 0.45, 0.2, 0.17, 3.85, 1.66, -4.9);
  addSphere(room, p.red, 3.85, 1.69, -4.79, 0.055, 0.055, 0.04, false);

  // 石坯：铁山前面那块大青石与待刻的纹线。
  const block = new T.Group();
  block.name = "石坯";
  block.position.set(-1.35, 0.04, -0.62);
  addBox(block, p.stone, 1.72, 0.96, 1.16, 0, 0.5, 0);
  addBox(block, p.stoneLight, 1.5, 0.08, 0.96, 0, 1.0, 0);
  addBox(block, p.woodDark, 1.86, 0.14, 1.3, 0, 0.07, 0);
  for (let i = 0; i < 3; i++) {
    addBox(block, p.stoneDark, 0.035, 0.3, 0.33, -0.54 + i * 0.42, 0.63, 0.59, {
      shadow: false,
    });
  }
  addBox(block, p.stoneDark, 0.05, 0.44, 0.02, 0.33, 0.59, 0.59, {
    shadow: false,
  });
  room.add(block);

  // 左侧石料垛与靠墙的薄石板。
  for (const [x, z, w, h, d, m, ry] of [
    [-6.55, 1.02, 1.0, 0.48, 0.72, p.stone, 0.04],
    [-6.62, 1.17, 0.88, 0.42, 0.64, p.stoneLight, -0.04],
    [-6.1, 1.72, 0.7, 0.35, 0.52, p.stone, 0.12],
    [5.15, -3.95, 0.94, 0.5, 0.64, p.stoneLight, 0.02],
  ]) {
    const slab = addBox(room, m, w, h, d, x, 0.04 + h / 2, z);
    slab.rotation.y = ry;
  }
  for (const [x, z, ry] of [
    [-6.62, -2.7, 0.22],
    [-6.4, -2.88, 0.2],
  ]) {
    const leaning = addBox(room, p.stoneLight, 0.77, 1.34, 0.13, x, 0.62, z);
    leaning.rotation.x = -0.27;
    leaning.rotation.y = ry;
  }

  // 石器订做柜台。
  const counter = addShopCounter(room, p, {
    x: 2.3,
    z: 1.7,
    w: 4.2,
    d: 1.0,
    plaque: "石器订做",
    plaqueColors: { background: "#474b44", foreground: "#ecd592" },
  });
  const mortar = new T.Group();
  mortar.name = "石臼";
  mortar.position.set(0.55, 1.075, 1.68);
  const mortarBody = new T.Mesh(
    new T.CylinderGeometry(0.28, 0.22, 0.28, 14, 1, true),
    p.stone,
  );
  mortarBody.material = p.stone.clone();
  mortarBody.material.side = T.DoubleSide;
  mortarBody.position.y = 0.14;
  mortarBody.castShadow = true;
  mortar.add(mortarBody);
  addSphere(mortar, p.stoneDark, 0, 0.1, 0, 0.22, 0.05, 0.22, false);
  const pestle = addBox(mortar, p.woodDark, 0.11, 0.55, 0.11, 0.02, 0.43, 0.03);
  pestle.rotation.z = 0.22;
  counter.add(mortar);
  addBox(counter, p.stone, 0.64, 0.13, 0.46, 1.65, 1.1, 1.68);
  for (let i = 0; i < 5; i++)
    addBox(counter, p.ink, 0.43, 0.011, 0.014, 1.65, 1.172, 1.55 + i * 0.064, {
      shadow: false,
    });
  // 小石狮。
  const lion = new T.Group();
  lion.name = "小石狮";
  lion.position.set(3.78, 1.1, 1.68);
  addBox(lion, p.stoneDark, 0.46, 0.1, 0.34, 0, 0.05, 0);
  addSphere(lion, p.stoneLight, 0, 0.3, -0.02, 0.2, 0.2, 0.19);
  addSphere(lion, p.stoneLight, 0.02, 0.5, 0.05, 0.16, 0.15, 0.16);
  addBox(lion, p.stoneLight, 0.12, 0.18, 0.12, -0.17, 0.15, 0.16);
  addBox(lion, p.stoneLight, 0.12, 0.18, 0.12, 0.17, 0.15, 0.16);
  addSphere(lion, p.stoneDark, -0.06, 0.53, 0.18, 0.028, 0.022, 0.02, false);
  addSphere(lion, p.stoneDark, 0.08, 0.53, 0.18, 0.028, 0.022, 0.02, false);
  addBox(lion, p.stoneDark, 0.085, 0.025, 0.03, 0.02, 0.46, 0.2, {
    shadow: false,
  });
  counter.add(lion);
  addBox(counter, p.redDark, 0.63, 0.035, 0.38, 2.75, 1.085, 1.69);
  addBox(counter, p.paperLight, 0.28, 0.024, 0.34, 2.6, 1.11, 1.69);
  addBox(counter, p.paperLight, 0.28, 0.024, 0.34, 2.9, 1.11, 1.69);
  addBox(counter, p.red, 0.024, 0.01, 0.35, 2.75, 1.108, 1.69);
  addHangingLamp(room, p, -1.4, 3.5, -1.35, 0.82);
  addHangingLamp(room, p, 4.35, 3.48, -1.15, 0.8);

  // 采石师傅石凿在石坯后下錾，阿砾在工房里倒角清渣。
  const ownerModel = addResident(scene, 2, {
    name: "石凿",
    role: "石作匠师",
    scale: 0.95,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "石凿",
    role: "石作匠师",
    primary: true,
    seed: 91,
    nodes: [{ x: -1.35, z: -1.64, face: 0.1, work: "hammer" }],
  });
  const helperModel = addResident(scene, 1, {
    name: "阿砾",
    role: "石工",
    scale: 0.83,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿砾",
    role: "石工",
    seed: 92,
    start: 2,
    speed: 0.5,
    firstDelay: 1.7,
    nodes: [
      { x: -5.55, z: 0.55, face: 2.5, work: "sort", dwell: 3.1 },
      { x: -3.8, z: 3.15, face: 0.7, work: "sweep", dwell: 3.3 },
      { x: -0.3, z: 3.18, face: Math.PI, work: "arrange", dwell: 2.8 },
      { x: 4.55, z: 3.15, face: Math.PI, work: "polish", dwell: 3.0 },
      { x: 5.8, z: 0.8, face: 2.5, work: "sort", dwell: 2.9 },
      { x: 5.15, z: -2.65, face: Math.PI, work: "write", dwell: 2.7 },
      { x: -3.25, z: -2.55, face: 2.2, work: "arrange", dwell: 3.0 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 听潮楼 */
export function buildTingchaoInterior() {
  const p = linjiangPalette({
    plaster: 0xede5d5,
    wood: 0x5a4032,
    woodDark: 0x2c211c,
    woodLight: 0x9c7956,
    woodPale: 0xc3a47d,
    floor: 0x8b6949,
    floorAlt: 0x977555,
    floorDark: 0x5e4634,
    green: 0x2f625a,
  });
  const { scene, camera, room } = buildTownRoom(
    "tingchao",
    "听潮楼",
    p,
    "waterside",
    { floor: "planks", background: 0xeee6d5, rugColor: 0xadbca9 },
  );
  addSign(room, "听潮楼", {
    background: "#294b54",
    foreground: "#f2d994",
    border: "#c19c5f",
    fontSize: 158,
    seal: true,
    sealText: "临江",
  });
  addViewWindow(room, p, "lake", {
    x: -4.55,
    y: 2.95,
    z: -5.02,
    w: 4.15,
    h: 1.62,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });

  // 书场小台：木板台、台口小牌、讲桌与卷书。
  addBox(room, p.wood, 4.35, 0.26, 1.75, -4.55, 0.17, -3.42);
  addBox(room, p.woodLight, 4.43, 0.09, 0.2, -4.55, 0.32, -2.57);
  addBox(room, p.woodDark, 4.43, 0.19, 0.2, -4.55, 0.13, -2.55);
  addBox(room, p.wood, 1.2, 0.12, 0.35, -4.55, 0.1, -2.35);
  addBox(room, p.woodLight, 1.26, 0.04, 0.4, -4.55, 0.18, -2.35);
  const boardMap = signTexture("落星湖记", {
    width: 512,
    height: 160,
    fontSize: 86,
    background: "#294b54",
    foreground: "#f0d590",
    border: "#c19c5f",
  });
  addPlane(
    room,
    new T.MeshStandardMaterial({
      map: boardMap,
      color: boardMap ? 0xffffff : 0x294b54,
      roughness: 0.86,
    }),
    2.15,
    0.53,
    -4.55,
    0.156,
    -2.438,
  );
  // 讲桌与先生的书。
  addBox(room, p.woodDark, 0.74, 0.72, 0.42, -3.08, 0.68, -3.54);
  addBox(room, p.wood, 0.85, 0.075, 0.5, -3.08, 1.065, -3.54);
  addBox(room, p.paperLight, 0.43, 0.025, 0.3, -3.08, 1.115, -3.52);
  addBox(room, p.ink, 0.31, 0.013, 0.02, -3.08, 1.142, -3.52, {
    shadow: false,
  });
  addBox(room, p.ink, 0.31, 0.013, 0.02, -3.08, 1.142, -3.43, {
    shadow: false,
  });
  addBox(room, p.ink, 0.31, 0.013, 0.02, -3.08, 1.142, -3.61, {
    shadow: false,
  });
  addBox(room, p.woodLight, 0.17, 0.17, 0.17, -2.72, 1.14, -3.53);

  // 两张客桌、八张圆凳与茶壶茶盏。
  addRoundTeaTable(room, p, -4.88, 0.78, 1.02);
  addRoundTeaTable(room, p, -1.95, 1.22, 0.94);

  // 茶酒柜：前面卖茶酒，后墙是坛罐架。
  const counter = addShopCounter(room, p, {
    x: 2.45,
    z: 1.82,
    w: 4.0,
    d: 1.0,
    plaque: "茶酒待客",
    plaqueColors: { background: "#294b54", foreground: "#efd492" },
  });
  addBox(room, p.woodDark, 4.14, 1.87, 0.14, 2.74, 2.05, -5.04);
  for (const y of [1.44, 2.1, 2.76]) {
    addBox(room, p.woodDark, 4.08, 0.08, 0.42, 2.74, y - 0.04, -4.92);
  }
  for (const x of [0.68, 2.74, 4.8]) {
    addBox(room, p.wood, 0.11, 1.9, 0.4, x, 2.05, -4.92);
  }
  const jarGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarMats = [p.ceramic, p.celadon, p.jarBlue, p.jarBrown, p.redDark];
  for (let row = 0; row < 3; row++) {
    const baseY = [1.44, 2.1, 2.76][row];
    for (let i = 0; i < 4; i++) {
      const x = 1.02 + i * 0.83 + (row === 1 ? 0.08 : 0);
      const h = 0.28 + ((i + row) % 3) * 0.06;
      const rad = 0.15 + ((i + row) % 2) * 0.018;
      const jar = new T.Mesh(jarGeo, jarMats[(i + row * 2) % jarMats.length]);
      jar.position.set(x, baseY + h / 2, -4.78);
      jar.scale.set(rad, h, rad);
      jar.castShadow = true;
      room.add(jar);
      const lid = new T.Mesh(lidGeo, p.brass);
      lid.position.set(x, baseY + h + 0.015, -4.78);
      lid.scale.set(rad, 0.15, rad);
      room.add(lid);
      addBox(
        room,
        p.paperLight,
        0.16,
        0.075,
        0.018,
        x,
        baseY + h * 0.48,
        -4.78 + rad + 0.006,
        {
          shadow: false,
        },
      );
    }
  }
  addTeaPot(counter, p, 3.45, 1.08, 1.78, 1.06);
  addBox(counter, p.woodDark, 0.92, 0.06, 0.5, 3.45, 1.085, 1.78);
  for (const [x, z] of [
    [2.95, 1.76],
    [3.96, 1.63],
  ]) {
    const cup = new T.Mesh(
      new T.CylinderGeometry(0.054, 0.043, 0.075, 9),
      p.ceramic,
    );
    cup.position.set(x, 1.12, z);
    counter.add(cup);
  }
  const wineJar = new T.Mesh(jarGeo, p.jarBlue);
  wineJar.position.set(1.05, 1.25, 1.78);
  wineJar.scale.set(0.19, 0.38, 0.19);
  wineJar.castShadow = true;
  counter.add(wineJar);
  addSphere(counter, p.brass, 1.05, 1.45, 1.78, 0.16, 0.04, 0.16, false);
  const snack = new T.Mesh(
    new T.CylinderGeometry(0.2, 0.14, 0.1, 12, 1, true),
    p.ceramic,
  );
  snack.material = p.ceramic.clone();
  snack.material.side = T.DoubleSide;
  snack.position.set(1.75, 1.14, 1.73);
  counter.add(snack);
  for (let i = 0; i < 6; i++)
    addSphere(
      counter,
      i % 2 ? p.egg : p.jarBrown,
      1.68 + (i % 3) * 0.08,
      1.21 + (i % 2) * 0.025,
      1.7 + (i % 2) * 0.05,
      0.035,
      0.03,
      0.04,
      false,
    );
  addBox(counter, p.redDark, 0.66, 0.035, 0.4, 4.05, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.9, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 4.2, 1.11, 1.82);
  addBox(counter, p.red, 0.024, 0.01, 0.36, 4.05, 1.108, 1.82);

  addHangingLamp(room, p, -1.3, 3.5, -1.45, 0.86);
  addHangingLamp(room, p, 4.35, 3.48, -1.05, 0.83);
  addHangingLamp(room, p, -5.45, 3.36, -1.7, 0.74);

  const ownerModel = addResident(scene, 3, {
    name: "潮生",
    role: "掌柜",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "潮生",
    role: "掌柜",
    primary: true,
    seed: 101,
    nodes: [{ x: 2.45, z: 0.52, face: 0.08, work: "pour" }],
  });
  const serverModel = addResident(scene, 1, {
    name: "阿涟",
    role: "茶博士",
    scale: 0.83,
  });
  const server = indoorActor({
    model: serverModel,
    name: "阿涟",
    role: "茶博士",
    seed: 102,
    start: 0,
    speed: 0.55,
    firstDelay: 1.3,
    nodes: [
      { x: -2.0, z: 3.15, face: 2.8, work: "serve", dwell: 2.7 },
      { x: -6.2, z: 2.15, face: 2.2, work: "pour", dwell: 3.2 },
      { x: -6.3, z: -0.35, face: 1.1, work: "arrange", dwell: 2.9 },
      { x: -2.85, z: -1.78, face: 2.6, work: "serve", dwell: 2.9 },
      { x: -0.1, z: -2.35, face: Math.PI, work: "sort", dwell: 2.7 },
      { x: 5.45, z: -2.3, face: Math.PI, work: "arrange", dwell: 2.9 },
      { x: 5.7, z: 0.75, face: 2.5, work: "serve", dwell: 2.8 },
      { x: 4.85, z: 3.18, face: 2.2, work: "serve", dwell: 2.8 },
    ],
  });
  const storytellerModel = addResident(scene, 5, {
    name: "闻声",
    role: "说书先生",
    scale: 0.88,
  });
  const storyteller = indoorActor({
    model: storytellerModel,
    name: "闻声",
    role: "说书先生",
    fixed: true,
    seed: 103,
    y: 0.32,
    nodes: [{ x: -4.35, z: -3.18, face: 0.08, work: "story" }],
  });
  const actors = [owner, server, storyteller];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/** 蓝印花布的缠枝花纹。 */
function calicoTexture(
  background = "#31556d",
  foreground = "#f1e8d0",
  dense = 1,
) {
  return canvasTexture(256, 512, (ctx) => {
    const w = 256,
      h = 512;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = foreground;
    ctx.fillStyle = foreground;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 24, w - 40, h - 48);
    for (let row = 0; row < 5 * dense; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 58 + col * 70 + (row % 2 ? 18 : 0);
        const y = 78 + row * 88;
        ctx.save();
        ctx.translate(x, y);
        for (let p = 0; p < 6; p++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.ellipse(0, -20, 9, 21, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = background;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = foreground;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = foreground;
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(
        26 + (i % 5) * 51,
        32 + Math.floor(i / 5) * 110,
        3.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  });
}

/* ------------------------------------------------------------------ 湖东绣坊 */
export function buildHudongEmbroideryInterior() {
  const p = linjiangPalette({
    plaster: 0xf0e9dc,
    wood: 0x60483a,
    woodDark: 0x30251f,
    woodLight: 0x9d7c5c,
    woodPale: 0xc6a882,
    floor: 0x8d6e53,
    floorAlt: 0x98795c,
    floorDark: 0x604835,
    green: 0x3e6d65,
    red: 0xa35650,
    jarBlue: 0x3f7183,
    celadon: 0x9abbae,
  });
  const { scene, camera, room } = buildTownRoom(
    "hudongXiu",
    "湖东绣坊",
    p,
    "waterside",
    { floor: "planks", background: 0xeee7dc, rugColor: 0xbac7bc },
  );
  addSign(room, "湖东绣坊", {
    background: "#31566a",
    foreground: "#f3e0b3",
    border: "#bd9b62",
    fontSize: 152,
    seal: true,
    sealText: "临江",
  });
  addRoundView(room, p, "lotus", {
    x: -4.82,
    y: 2.55,
    z: -5.02,
    r: 1.18,
  });

  // 荷塘月洞窗前的绣架；绣样正是窗外的莲叶与荷花。
  addBox(room, p.woodDark, 1.78, 0.15, 0.42, -2.1, 0.12, -0.62);
  for (const x of [-2.89, -1.31]) {
    addBox(room, p.woodDark, 0.12, 1.43, 0.14, x, 0.78, -0.54);
  }
  for (const y of [1.46, 0.25]) {
    addBox(room, p.wood, 1.72, 0.13, 0.16, -2.1, y, -0.54);
  }
  const lotusMap = viewTexture("lotus");
  const hoopCloth = addPlane(
    room,
    new T.MeshStandardMaterial({
      map: lotusMap,
      color: lotusMap ? 0xffffff : 0xbfd1c4,
      roughness: 0.95,
      side: T.DoubleSide,
    }),
    1.48,
    0.96,
    -2.1,
    1.03,
    -0.4,
  );
  hoopCloth.name = "荷塘绣样";
  addBox(room, p.wood, 1.68, 0.085, 0.12, -2.1, 1.53, -0.38);
  addBox(room, p.wood, 1.68, 0.085, 0.12, -2.1, 0.54, -0.38);
  for (const x of [-2.93, -1.27]) {
    addBox(room, p.wood, 0.085, 1.05, 0.11, x, 1.035, -0.38);
  }
  addBox(room, p.woodLight, 1.22, 0.12, 0.27, -2.1, 0.66, -0.08);
  for (const [x, z, m] of [
    [-2.48, -0.02, p.red],
    [-2.18, 0.02, p.celadon],
    [-1.76, -0.04, p.greenLight],
  ]) {
    addSphere(room, m, x, 0.74, z, 0.11, 0.06, 0.09, false);
  }

  // 蓝印花布与彩绸挂架。
  addBox(room, p.woodDark, 7.28, 0.14, 0.19, 1.15, 3.02, -4.57);
  for (const x of [-2.45, 1.18, 4.78]) {
    addBox(room, p.woodDark, 0.13, 2.0, 0.18, x, 2.04, -4.59);
  }
  const calicoA = calicoTexture("#31556d", "#f2ead6");
  const calicoB = calicoTexture("#46798d", "#f4efdf", 0.8);
  const calicoC = calicoTexture("#286555", "#f2ead6", 0.9);
  const fabricMats = [
    new T.MeshStandardMaterial({
      map: calicoA,
      color: calicoA ? 0xffffff : 0x31556d,
      roughness: 0.96,
      side: T.DoubleSide,
    }),
    new T.MeshStandardMaterial({
      map: calicoB,
      color: calicoB ? 0xffffff : 0x46798d,
      roughness: 0.96,
      side: T.DoubleSide,
    }),
    mat(0xd5a4a4, { flatShading: false, roughness: 0.97, side: T.DoubleSide }),
    new T.MeshStandardMaterial({
      map: calicoC,
      color: calicoC ? 0xffffff : 0x286555,
      roughness: 0.96,
      side: T.DoubleSide,
    }),
    mat(0xd4c08d, { flatShading: false, roughness: 0.97, side: T.DoubleSide }),
    mat(0x8faab3, { flatShading: false, roughness: 0.97, side: T.DoubleSide }),
  ];
  for (let i = 0; i < 6; i++) {
    const x = -1.8 + i * 1.02;
    const height = 1.55 + (i % 3) * 0.1;
    const panel = new T.Mesh(new T.PlaneGeometry(0.9, height), fabricMats[i]);
    panel.position.set(x, 2.94 - height / 2, -4.43);
    panel.castShadow = true;
    room.add(panel);
    addBox(room, p.woodLight, 0.98, 0.045, 0.07, x, 2.98, -4.43, {
      shadow: false,
    });
    addBox(room, p.gold, 0.6, 0.04, 0.03, x, 2.78 - height * 0.09, -4.385, {
      shadow: false,
    });
  }
  // 左墙的线架与团扇。
  addBox(room, p.woodDark, 0.24, 1.46, 2.8, -7.22, 2.2, -1.4);
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 4; i++) {
      const m = [p.red, p.celadon, p.gold, p.jarBlue][(i + r) % 4];
      addSphere(
        room,
        m,
        -7.04,
        1.75 + r * 0.36,
        -2.5 + i * 0.43,
        0.13,
        0.12,
        0.13,
        false,
      );
    }
  }
  addBox(room, p.wood, 0.07, 2.68, 2.95, -7.36, 2.2, -1.4);
  for (let i = 0; i < 4; i++) {
    addBox(room, p.woodDark, 0.7, 0.06, 0.1, -7.0, 1.65 + i * 0.45, -2.62);
  }
  for (let i = 0; i < 2; i++) {
    const fan = new T.Mesh(
      new T.CircleGeometry(0.42, 20),
      mat(i ? 0xd6d9c0 : 0xd9b7b0, { flatShading: false, roughness: 0.95 }),
    );
    fan.rotation.y = Math.PI / 2;
    fan.position.set(-7.28, 2.57 - i * 0.85, 0.45 + i * 0.64);
    room.add(fan);
    addBox(
      room,
      p.woodDark,
      0.045,
      0.48,
      0.045,
      -7.25,
      2.14 - i * 0.85,
      0.56 + i * 0.64,
    );
  }

  const counter = addShopCounter(room, p, {
    x: 3.1,
    z: 1.76,
    w: 3.5,
    d: 1.0,
    plaque: "荷风绣样",
    plaqueColors: { background: "#31566a", foreground: "#efd69a" },
  });
  const boltGeo = new T.CylinderGeometry(0.095, 0.095, 0.76, 10);
  for (const [x, z, cm, ry] of [
    [2.05, 1.55, fabricMats[0], 0.08],
    [2.18, 1.85, fabricMats[2], -0.06],
    [2.3, 1.55, fabricMats[4], 0.03],
  ]) {
    const bolt = new T.Mesh(boltGeo, cm);
    bolt.rotation.z = Math.PI / 2;
    bolt.rotation.y = ry;
    bolt.position.set(x, 1.18, z);
    bolt.castShadow = true;
    counter.add(bolt);
    for (const off of [-0.29, 0.29]) {
      const end = new T.Mesh(
        new T.CylinderGeometry(0.1, 0.1, 0.028, 10),
        p.woodLight,
      );
      end.rotation.z = Math.PI / 2;
      end.position.set(x + off, 1.18, z);
      counter.add(end);
    }
  }
  const hoop = new T.Group();
  hoop.name = "绣绷";
  hoop.position.set(3.25, 1.1, 1.8);
  hoop.rotation.x = -Math.PI / 2 + 0.24;
  const hoopRim = new T.Mesh(
    new T.TorusGeometry(0.27, 0.024, 5, 20),
    p.woodLight,
  );
  hoop.add(hoopRim);
  const hoopCloth2 = new T.Mesh(
    new T.CylinderGeometry(0.255, 0.255, 0.012, 20),
    p.paperLight,
  );
  hoopCloth2.rotation.x = Math.PI / 2;
  hoop.add(hoopCloth2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addSphere(
      hoop,
      i % 2 ? p.red : p.celadon,
      Math.cos(a) * 0.11,
      0.023,
      Math.sin(a) * 0.11,
      0.055,
      0.013,
      0.038,
      false,
    );
  }
  counter.add(hoop);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addSphere(
      counter,
      [p.red, p.celadon, p.gold, p.greenLight, p.jarBlue][i],
      4.1 + Math.cos(a) * 0.11,
      1.15 + (i % 2) * 0.06,
      1.74 + Math.sin(a) * 0.11,
      0.085,
      0.075,
      0.08,
      false,
    );
  }
  addBox(counter, p.paperLight, 0.35, 0.03, 0.23, 4.25, 1.095, 1.86);
  addBox(counter, p.ink, 0.33, 0.012, 0.017, 4.25, 1.118, 1.81, {
    shadow: false,
  });
  addBox(counter, p.ink, 0.33, 0.012, 0.017, 4.25, 1.118, 1.9, {
    shadow: false,
  });

  addHangingLamp(room, p, -1.1, 3.5, -1.3, 0.83);
  addHangingLamp(room, p, 4.55, 3.48, -1.2, 0.8);
  addHangingLamp(room, p, -5.5, 3.37, -1.55, 0.72);

  const ownerModel = addResident(scene, 1, {
    name: "秀英",
    role: "绣娘",
    scale: 0.92,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "秀英",
    role: "绣娘",
    primary: true,
    seed: 111,
    nodes: [{ x: -2.1, z: -1.22, face: 0.08, work: "sew" }],
  });
  const helperModel = addResident(scene, 8, {
    name: "阿莲",
    role: "学徒",
    scale: 0.81,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿莲",
    role: "学徒",
    seed: 112,
    start: 2,
    speed: 0.5,
    firstDelay: 1.5,
    nodes: [
      { x: -5.55, z: -2.75, face: Math.PI, work: "arrange", dwell: 3.0 },
      { x: -6.15, z: 1.55, face: 2.2, work: "sort", dwell: 2.8 },
      { x: -3.85, z: 3.15, face: 0.7, work: "sweep", dwell: 3.2 },
      { x: -0.75, z: 3.18, face: Math.PI, work: "sort", dwell: 2.8 },
      { x: 4.7, z: 3.15, face: Math.PI, work: "arrange", dwell: 3.0 },
      { x: 5.85, z: 0.8, face: 2.5, work: "arrange", dwell: 2.8 },
      { x: 5.2, z: -2.65, face: Math.PI, work: "write", dwell: 2.7 },
      { x: 1.2, z: -2.85, face: Math.PI, work: "weave", dwell: 3.0 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

function addFish(parent, material, x, y, z, scale = 1, rotY = 0) {
  const fish = new T.Group();
  fish.position.set(x, y, z);
  fish.rotation.y = rotY;
  fish.scale.setScalar(scale);
  const body = new T.Mesh(new T.SphereGeometry(1, 9, 6), material);
  body.scale.set(0.3, 0.115, 0.15);
  body.castShadow = true;
  fish.add(body);
  const tail = new T.Mesh(new T.ConeGeometry(0.13, 0.23, 4), material);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.36;
  fish.add(tail);
  const fin = new T.Mesh(new T.ConeGeometry(0.075, 0.18, 4), material);
  fin.rotation.z = -0.25;
  fin.position.set(-0.03, 0.12, 0);
  fish.add(fin);
  addSphere(fish, mat(0x261e24), 0.2, 0.045, 0.108, 0.024, 0.024, 0.02, false);
  parent.add(fish);
  return fish;
}

function fishTub(room, p, x, z, radius, seed = 1) {
  const tub = new T.Group();
  tub.name = "鱼盆";
  tub.position.set(x, 0.04, z);
  const body = new T.Mesh(
    new T.CylinderGeometry(radius, radius * 0.82, 0.62, 14),
    p.woodPale,
  );
  body.position.y = 0.31;
  body.castShadow = true;
  body.receiveShadow = true;
  tub.add(body);
  const rim = new T.Mesh(new T.TorusGeometry(radius, 0.055, 5, 18), p.woodDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.63;
  tub.add(rim);
  const water = new T.Mesh(
    new T.CylinderGeometry(radius * 0.91, radius * 0.91, 0.035, 18),
    p.water,
  );
  water.position.y = 0.646;
  water.receiveShadow = true;
  tub.add(water);
  const fishMats = [p.fishSilver, p.fishBlue, p.fishGold];
  for (let i = 0; i < 3; i++) {
    const a = seed * 1.17 + i * 2.1;
    addFish(
      tub,
      fishMats[(i + seed) % 3],
      Math.cos(a) * radius * 0.44,
      0.675,
      Math.sin(a) * radius * 0.33,
      0.58 + (i % 2) * 0.14,
      a + 1.1,
    );
  }
  for (const [dx, dz, rr] of [
    [-0.28, 0.15, 0.2],
    [0.31, 0.32, 0.14],
  ]) {
    const ripple = new T.Mesh(
      new T.TorusGeometry(rr, 0.011, 4, 16),
      mat(0xdbe4d9, { transparent: true, opacity: 0.55 }),
    );
    ripple.rotation.x = Math.PI / 2;
    ripple.position.set(dx, 0.672, dz);
    tub.add(ripple);
  }
  // 盆边的木架与冰裂纹。
  addBox(tub, p.woodDark, radius * 1.55, 0.13, 0.34, 0, 0.065, radius * 0.63);
  addBox(tub, p.woodDark, radius * 1.4, 0.1, 0.27, 0, 0.055, -radius * 0.63);
  room.add(tub);
  return tub;
}

function netTexture() {
  return canvasTexture(320, 280, (ctx) => {
    const w = 320,
      h = 280;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#6f7b6e";
    ctx.lineWidth = 2;
    for (let i = -5; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 28, 0);
      ctx.lineTo(i * 28 + 200, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i * 28, h);
      ctx.lineTo(i * 28 + 200, 0);
      ctx.stroke();
    }
    ctx.fillStyle = "#b98a4d";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(20 + i * 34, 8 + Math.sin(i) * 5, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/* ------------------------------------------------------------------ 临江鱼行 */
export function buildLinjiangFishHouseInterior() {
  const p = linjiangPalette({
    plaster: 0xe8e1d2,
    wood: 0x60463a,
    woodDark: 0x2f2621,
    woodLight: 0x987759,
    woodPale: 0xb99d7c,
    floor: 0x7c827a,
    floorAlt: 0x8a8f84,
    floorDark: 0x4f5954,
    floorShade: 0x7c827a,
    green: 0x35635e,
    red: 0xa65334,
    jarBlue: 0x467586,
  });
  const { scene, camera, room } = buildTownRoom(
    "yuhang",
    "临江鱼行",
    p,
    "waterside",
    { background: 0xeae5d6, rug: false },
  );
  addSign(room, "临江鱼行", {
    background: "#244c58",
    foreground: "#f2d892",
    border: "#bf9a5d",
    fontSize: 152,
    seal: true,
    sealText: "临江",
  });
  addViewWindow(room, p, "lake", {
    x: -4.62,
    y: 2.9,
    z: -5.02,
    w: 3.95,
    h: 1.35,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });

  // 三只盛着清水的木鱼盆，今早刚到的银鳞鱼还透着亮。
  fishTub(room, p, -5.67, -3.18, 0.86, 1);
  fishTub(room, p, -3.72, -3.3, 0.83, 2);
  fishTub(room, p, -1.78, -3.08, 0.78, 3);
  // 左墙挂网与木浮子。
  const netMap = netTexture();
  const net = new T.Mesh(
    new T.PlaneGeometry(2.55, 1.95),
    new T.MeshBasicMaterial({
      map: netMap,
      color: netMap ? 0xffffff : 0x75847a,
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  net.name = "挂网";
  net.position.set(-7.38, 2.55, 0.7);
  net.rotation.y = Math.PI / 2;
  net.rotation.z = 0.09;
  room.add(net);
  for (let i = 0; i < 5; i++) {
    addSphere(
      room,
      p.red,
      -7.29,
      3.34 - i * 0.16,
      -0.46 + i * 0.47,
      0.08,
      0.13,
      0.08,
      false,
    );
  }

  // 后墙右半的干货架与一排鱼篓。
  addBox(room, p.woodDark, 4.05, 1.8, 0.14, 2.79, 1.99, -5.05);
  for (const y of [1.38, 2.01, 2.64]) {
    addBox(room, p.woodDark, 4.0, 0.085, 0.4, 2.79, y - 0.04, -4.93);
  }
  for (const x of [0.78, 2.79, 4.8]) {
    addBox(room, p.wood, 0.12, 1.8, 0.39, x, 1.98, -4.93);
  }
  const jarGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarMats = [p.ceramic, p.jarBlue, p.jarBrown, p.celadon, p.redDark];
  for (let row = 0; row < 3; row++) {
    const baseY = [1.38, 2.01, 2.64][row];
    for (let i = 0; i < 4; i++) {
      const x = 1.1 + i * 0.95;
      if (row === 1 && i === 2) {
        addBox(room, p.paper, 0.48, 0.3, 0.27, x, baseY + 0.15, -4.77);
        addBox(room, p.red, 0.22, 0.09, 0.02, x, baseY + 0.17, -4.63, {
          shadow: false,
        });
      } else {
        const h = 0.29 + ((i + row) % 3) * 0.065;
        const rad = 0.14 + ((i + row) % 2) * 0.025;
        const jar = new T.Mesh(jarGeo, jarMats[(i + row * 2) % jarMats.length]);
        jar.position.set(x, baseY + h / 2, -4.77);
        jar.scale.set(rad, h, rad);
        jar.castShadow = true;
        room.add(jar);
        const lid = new T.Mesh(lidGeo, p.brass);
        lid.position.set(x, baseY + h + 0.012, -4.77);
        lid.scale.set(rad, 0.15, rad);
        room.add(lid);
      }
    }
  }
  for (const [x, z, s] of [
    [5.95, 2.82, 0.9],
    [5.28, 3.28, 0.78],
  ]) {
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.28 * s, 0.22 * s, 0.35 * s, 12),
      p.woodPale,
    );
    basket.position.set(x, 0.23, z);
    basket.castShadow = true;
    room.add(basket);
    addSphere(room, p.paper, x, 0.44, z, 0.25 * s, 0.06, 0.25 * s, false);
    addFish(room, p.fishSilver, x - 0.03, 0.47, z, 0.52, 0.7);
  }

  const counter = addShopCounter(room, p, {
    x: 2.0,
    z: 1.9,
    w: 4.4,
    d: 1.02,
    plaque: "今日鲜货",
    plaqueColors: { background: "#244c58", foreground: "#efd693" },
  });
  // 案板上的银鳞鱼、桑刀、秤与荷藕。
  addBox(counter, p.woodDark, 1.05, 0.085, 0.58, 3.38, 1.115, 1.8);
  addFish(counter, p.fishSilver, 3.38, 1.275, 1.8, 1.12, -0.15);
  addBox(counter, p.stoneLight, 0.44, 0.025, 0.15, 2.88, 1.185, 1.99, {
    shadow: false,
  }).rotation.y = 0.13;
  addBox(counter, p.woodDark, 0.22, 0.04, 0.06, 2.65, 1.16, 1.99);
  // 木秤。
  const scale = new T.Group();
  scale.name = "鱼秤";
  scale.position.set(1.02, 1.08, 1.78);
  addBox(scale, p.woodDark, 0.58, 0.075, 0.16, 0, 0.04, 0);
  addBox(scale, p.woodLight, 0.07, 0.64, 0.07, 0, 0.34, 0);
  addBox(scale, p.brass, 0.86, 0.04, 0.04, 0, 0.67, 0);
  for (const side of [-1, 1]) {
    addBox(scale, p.brass, 0.017, 0.32, 0.017, side * 0.35, 0.51, 0);
    addBox(scale, p.ink, 0.35, 0.022, 0.26, side * 0.35, 0.345, 0);
  }
  counter.add(scale);
  // 荷藕与装鱼竹篓。
  for (let i = 0; i < 4; i++) {
    const lotus = new T.Mesh(
      new T.CylinderGeometry(0.085, 0.09, 0.53 + (i % 2) * 0.11, 10),
      p.egg,
    );
    lotus.rotation.z = Math.PI / 2;
    lotus.rotation.y = i % 2 ? 0.25 : -0.15;
    lotus.position.set(
      0.24 + i * 0.055,
      1.16 + i * 0.04,
      1.72 + (i % 2) * 0.14,
    );
    lotus.castShadow = true;
    counter.add(lotus);
  }
  const fishBasket = new T.Mesh(
    new T.CylinderGeometry(0.26, 0.2, 0.23, 12, 1, true),
    p.woodPale,
  );
  fishBasket.material = p.woodPale.clone();
  fishBasket.material.side = T.DoubleSide;
  fishBasket.position.set(2.05, 1.19, 1.77);
  counter.add(fishBasket);
  addFish(counter, p.fishBlue, 2.06, 1.32, 1.78, 0.56, 0.15);
  addBox(counter, p.redDark, 0.68, 0.035, 0.41, 4.07, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.36, 3.92, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.36, 4.23, 1.11, 1.82);
  addBox(counter, p.red, 0.024, 0.01, 0.37, 4.07, 1.108, 1.82);

  addHangingLamp(room, p, -1.4, 3.5, -1.3, 0.82);
  addHangingLamp(room, p, 4.4, 3.47, -1.0, 0.8);

  const ownerModel = addResident(scene, 0, {
    name: "老周",
    role: "鱼行掌柜",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "老周",
    role: "鱼行掌柜",
    primary: true,
    seed: 121,
    nodes: [{ x: 2.0, z: 0.55, face: 0.08, work: "weigh" }],
  });
  const helperModel = addResident(scene, 1, {
    name: "荷娘",
    role: "鱼行伙计",
    scale: 0.82,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "荷娘",
    role: "鱼行伙计",
    seed: 122,
    start: 0,
    speed: 0.51,
    firstDelay: 1.4,
    nodes: [
      { x: -5.7, z: -1.55, face: Math.PI, work: "pour", dwell: 3.1 },
      { x: -4.0, z: 3.15, face: 0.7, work: "sweep", dwell: 3.2 },
      { x: -0.5, z: 3.2, face: Math.PI, work: "sort", dwell: 2.9 },
      { x: 4.7, z: 3.15, face: Math.PI, work: "arrange", dwell: 2.9 },
      { x: 5.8, z: 0.8, face: 2.5, work: "sort", dwell: 2.8 },
      { x: 5.45, z: -2.2, face: Math.PI, work: "write", dwell: 2.7 },
      { x: -0.2, z: -1.55, face: Math.PI, work: "pour", dwell: 3.0 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

// 新增的云溪/青岚/临江特色内景共用这些室内造景与人物工厂。
export {
  addRoundTeaTable,
  addRoundView,
  addTeaPot,
  addViewWindow,
  buildTownRoom,
  linjiangPalette,
  qinglanPalette,
  viewTexture,
};

export { addFish, fishTub };
