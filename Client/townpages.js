import * as T from "three";
import { box, cone, rock, flush, lantern } from "./models.js";
import { road, pine, peak } from "./scenery.js";
import {
  mountainHouse,
  waterHouse,
  waterTower,
  waterPavilion,
  styledArch,
} from "./architecture.js";

// 邻镇是独立页面：这里只搭各自的场景，不再与云溪共用一张可走地图。
// 两页的坐标各自在自己的世界里（青岚以西、临江以东），只被 town-page.js 的镜头使用。

export const linjiangLake = { x: 98, z: 36, rx: 20, rz: 12.2 };

function waterWheel(scene, x, y, z, r = 1.35) {
  const wood = new T.MeshStandardMaterial({ color: 0x724c34, roughness: 0.9 });
  const dark = new T.MeshStandardMaterial({ color: 0x543824, roughness: 0.92 });
  const wheel = new T.Group();
  wheel.position.set(x, y, z);
  const rim = new T.Mesh(new T.TorusGeometry(r, 0.1, 8, 30), wood);
  wheel.add(rim);
  const rimInner = new T.Mesh(new T.TorusGeometry(r * 0.5, 0.055, 7, 24), dark);
  wheel.add(rimInner);
  const hub = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.42, 12), dark);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const spoke = new T.Mesh(new T.BoxGeometry(r * 1.95, 0.075, 0.085), wood);
    spoke.rotation.z = a;
    wheel.add(spoke);
    const paddle = new T.Mesh(new T.BoxGeometry(0.33, 0.16, 0.34), dark);
    paddle.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    paddle.rotation.z = a + Math.PI / 2;
    wheel.add(paddle);
  }
  wheel.traverse((m) => {
    m.castShadow = m.receiveShadow = true;
  });
  scene.add(wheel);
  return wheel;
}

function waterBand(scene, xMin, xMax, color = 0x5c9986) {
  box("#bcb19b", (xMin + xMax) / 2, 0.035, 0.46, xMax - xMin, 0.075, 0.56);
  box("#bcb19b", (xMin + xMax) / 2, 0.035, 7.54, xMax - xMin, 0.075, 0.56);
  const water = new T.Mesh(
    new T.PlaneGeometry(xMax - xMin, 6.46),
    new T.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.06,
      transparent: true,
      opacity: 0.94,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set((xMin + xMax) / 2, -0.016, 4);
  water.receiveShadow = true;
  scene.add(water);
}

function willow(scene, x, z, h = 3.2) {
  box("#705a47", x, h * 0.25, z, h * 0.06, h * 0.5, h * 0.06);
  rock("#7e9a6b", x, h * 0.59, z, h * 0.29, h * 0.18, h * 0.25);
  rock(
    "#96ad7c",
    x - h * 0.12,
    h * 0.55,
    z + h * 0.05,
    h * 0.19,
    h * 0.15,
    h * 0.2,
  );
  rock(
    "#6f8f67",
    x + h * 0.13,
    h * 0.62,
    z - h * 0.04,
    h * 0.17,
    h * 0.15,
    h * 0.17,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2,
      r = h * (0.27 + (i % 3) * 0.025),
      dx = Math.cos(a) * r,
      dz = Math.sin(a) * r;
    box(
      i % 2 ? "#89a677" : "#799967",
      x + dx,
      h * 0.43,
      z + dz,
      0.09,
      h * 0.34,
      0.09,
    );
    box(
      i % 2 ? "#9ab682" : "#86a575",
      x + dx * 1.05,
      h * 0.29,
      z + dz * 1.05,
      0.065,
      h * 0.2,
      0.065,
    );
    box(
      "#a7c18d",
      x + dx * 0.82,
      h * 0.68,
      z + dz * 0.82,
      0.15,
      0.04,
      0.14,
      i * 0.4,
    );
  }
}

function stoneCurb(scene, ax, az, bx, bz, width = 0.25, height = 0.25) {
  const dx = bx - ax,
    dz = bz - az,
    len = Math.hypot(dx, dz),
    a = Math.atan2(dx, dz),
    n = Math.max(1, Math.round(len / 1.2));
  for (let i = 0; i < n; i++)
    box(
      i % 2 ? "#c5bca8" : "#b4aa95",
      ax + (dx * (i + 0.5)) / n,
      height / 2 + 0.01,
      az + (dz * (i + 0.5)) / n,
      width,
      height,
      len / n + 0.02,
      a,
    );
}

// 五块微微起拱的桥板、石栏柱与桥栏。不旋转时桥跨沿 z 方向；rotate 时转 90° 跨过南北向水巷。
// 调用前请确保 models.js 的待合并队列为空。
function stoneBridge(scene, x, z, o = {}) {
  const {
    span = 2.45,
    width = 1.9,
    rise = 0.3,
    rotate = false,
    lanterns = false,
  } = o;
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      u = -span / 2 + span * t,
      y = 0.07 + rise * Math.sin(Math.PI * t);
    box(i % 2 ? "#c9bfa9" : "#b8ae98", 0, y, u, width, 0.11, span / n + 0.035);
    box("#a89e89", 0, y + 0.13, u, width + 0.07, 0.045, 0.12);
    for (const s of [-1, 1])
      box(
        "#978e7b",
        s * (width / 2 - 0.055),
        y + 0.17,
        u,
        0.09,
        0.24,
        span / n + 0.02,
      );
  }
  for (const s of [-1, 1])
    for (const u of [-span / 2, 0, span / 2]) {
      const t = (u + span / 2) / span,
        y = 0.07 + rise * Math.sin(Math.PI * t);
      box("#958c7a", s * (width / 2 - 0.055), y + 0.34, u, 0.15, 0.72, 0.15);
      box("#c9bfaa", s * (width / 2 - 0.055), y + 0.73, u, 0.22, 0.07, 0.22);
      cone("#958c7b", s * (width / 2 - 0.055), y + 0.8, u, 0.1, 0.13, 0.02);
      if (lanterns) {
        box("#614633", s * (width / 2 - 0.055), y + 0.86, u, 0.038, 0.07, 0.26);
        lantern(s * (width / 2 - 0.055), y + 0.87, u + 0.12);
      }
    }
  const m = flush(scene, x, 0, z);
  if (rotate) m.rotation.y = Math.PI / 2;
  return m;
}

function waterLilies(scene, x, z, w, d, n = 7) {
  for (let i = 0; i < n; i++) {
    const px = x + Math.cos(i * 2.39) * w * 0.5,
      pz = z + Math.sin(i * 1.87) * d * 0.5;
    box(
      i % 2 ? "#5d8d6d" : "#76a379",
      px,
      0.044,
      pz,
      0.33,
      0.022,
      0.23,
      i * 0.56,
    );
    if (i % 3 === 0)
      cone(
        i % 2 ? "#f2a7b1" : "#f7d2d2",
        px + 0.06,
        0.17,
        pz - 0.03,
        0.085,
        0.25,
        0.012,
      );
  }
}

function smallBoat(scene, x, z, ang = 0, s = 0.7) {
  box("#6c4229", 0, 0.12, 0, 2.35, 0.19, 0.64);
  box("#996238", 0, 0.25, 0, 2.5, 0.09, 0.72);
  box("#996238", 0.78, 0.42, 0, 0.75, 0.05, 0.8, 0.08);
  cone("#4e5351", -0.15, 0.46, 0, 0.54, 0.32, 0.46);
  box("#5c3d2b", 1.22, 0.65, 0.06, 0.05, 1.12, 0.05, -0.18);
  const m = flush(scene, x, 0.015, z);
  m.rotation.y = ang;
  m.scale.setScalar(s);
  return m;
}

function clothRack(scene, x, z) {
  for (const s of [-1, 1])
    box("#6e4e37", x + s * 0.82, 1.0, z, 0.07, 2.0, 0.07);
  box("#6e4e37", x, 1.96, z, 1.82, 0.07, 0.07);
  for (let i = 0; i < 5; i++) {
    box(
      i % 2 ? "#3e7798" : "#e9eee5",
      x - 0.61 + i * 0.305,
      1.42,
      z,
      0.26,
      0.93,
      0.026,
    );
    for (let j = 0; j < 3; j++)
      box(
        i % 2 ? "#d8e3dd" : "#3e7798",
        x - 0.61 + i * 0.305,
        1.16 + j * 0.24,
        z + 0.016,
        0.17,
        0.055,
        0.012,
      );
  }
}

function buildLinjiangLake(scene) {
  const lake = linjiangLake;
  const shore = new T.Mesh(
    new T.RingGeometry(0.975, 1.115, 72),
    new T.MeshStandardMaterial({ color: 0xd2c39f, roughness: 1 }),
  );
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(lake.x, 0.012, lake.z);
  shore.scale.set(lake.rx, lake.rz, 1);
  shore.receiveShadow = true;
  scene.add(shore);
  const water = new T.Mesh(
    new T.CircleGeometry(1, 72),
    new T.MeshStandardMaterial({
      color: 0x3f8796,
      roughness: 0.26,
      metalness: 0.08,
      transparent: true,
      opacity: 0.94,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(lake.x, 0.026, lake.z);
  water.scale.set(lake.rx, lake.rz, 1);
  scene.add(water);
  for (const [u, v, sx, sz, rot] of [
    [-0.1, -0.04, 0.58, 0.46, 0.2],
    [0.2, 0.24, 0.52, 0.28, 1.2],
    [-0.34, 0.28, 0.4, 0.22, -0.5],
  ]) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.88, 0.9, 44),
      new T.MeshBasicMaterial({
        color: 0xc7e5d5,
        transparent: true,
        opacity: 0.28,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = rot;
    ring.position.set(lake.x + u * lake.rx, 0.032, lake.z + v * lake.rz);
    ring.scale.set(sx * lake.rx, sz * lake.rz, 1);
    scene.add(ring);
  }
  for (const [u, v, s] of [
    [-0.46, 0.18, 0.48],
    [-0.3, 0.33, 0.38],
    [0.16, -0.48, 0.44],
    [0.28, -0.34, 0.32],
    [0.52, 0.34, 0.4],
    [-0.58, -0.08, 0.3],
    [-0.08, 0.16, 0.5],
    [0.04, 0.29, 0.34],
    [-0.47, -0.14, 0.34],
    [0.5, -0.05, 0.38],
    [0.44, 0.12, 0.28],
    [-0.2, -0.38, 0.34],
  ]) {
    const pad = new T.Mesh(
      new T.CircleGeometry(1, 11),
      new T.MeshStandardMaterial({ color: 0x5c8c68, roughness: 0.8 }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(lake.x + u * lake.rx, 0.036, lake.z + v * lake.rz);
    pad.scale.set(s, s * 0.72, 1);
    scene.add(pad);
    cone(
      "#f1a4af",
      lake.x + u * lake.rx + 0.1,
      0.14,
      lake.z + v * lake.rz - 0.08,
      0.07,
      0.22,
      0.018,
    );
  }
  for (const [x, z, h] of [
    [76.6, 27.4, 1.2],
    [77.4, 29.8, 1.05],
    [76.8, 33.4, 1.3],
    [78.2, 42, 1.1],
    [82, 48.2, 1.05],
    [97.2, 23.1, 1.15],
    [115.3, 33.2, 1.15],
    [112.4, 45, 1.25],
  ]) {
    cone("#799b5b", x, h / 2, z, 0.13, h, 0.03);
    cone("#a5b26a", x + 0.15, h * 0.38, z + 0.1, 0.08, h * 0.76, 0.02);
    rock("#8f9684", x - 0.25, 0.1, z - 0.2, 0.28, 0.22, 0.3);
  }
  flush(scene);
  waterPavilion(scene, 82.2, 28.0);
  // 乌篷船。
  box("#6f4329", 0, 0.16, 0, 2.6, 0.22, 0.72);
  box("#8e5832", 0, 0.29, 0, 2.85, 0.1, 0.8);
  cone("#4d5553", -0.22, 0.48, 0, 0.72, 0.36, 0.56);
  box("#5e3d2a", 1.45, 0.62, 0.1, 0.05, 1.45, 0.05, -0.25);
  flush(scene, lake.x - 2.4, 0.01, lake.z + 1.2).rotation.y = -0.35;

  // 落星岛的树、亭、石灯与通往岛上的木栈，让湖面不再只是一块空水。
  const isle = { x: 100, z: 35.8, rx: 3.05, rz: 2.35 };
  const islandShore = new T.Mesh(
    new T.RingGeometry(0.92, 1.1, 48),
    new T.MeshStandardMaterial({ color: 0xd6c59d, roughness: 1 }),
  );
  islandShore.rotation.x = -Math.PI / 2;
  islandShore.position.set(isle.x, 0.034, isle.z);
  islandShore.scale.set(isle.rx * 1.06, isle.rz * 1.06, 1);
  scene.add(islandShore);
  const islandLand = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshStandardMaterial({ color: 0x89a374, roughness: 0.9 }),
  );
  islandLand.rotation.x = -Math.PI / 2;
  islandLand.position.set(isle.x, 0.041, isle.z);
  islandLand.scale.set(isle.rx, isle.rz, 1);
  islandLand.receiveShadow = true;
  scene.add(islandLand);
  waterPavilion(scene, isle.x, isle.z);
  pine(scene, 97.85, 35.95, 2.1);
  pine(scene, 102.25, 35.75, 1.8);
  box("#9b9583", 100.0, 0.32, 33.78, 0.42, 0.5, 0.42);
  box("#b7ac93", 100.0, 0.68, 33.78, 0.25, 0.3, 0.25);
  lantern(100.0, 0.98, 33.78);
  box("#d8c397", 101.9, 0.42, 37.3, 0.85, 0.18, 0.48);
  box("#618a74", 101.9, 0.54, 37.3, 0.66, 0.1, 0.34);
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8,
      x = 94.6 + (100.25 - 94.6) * t + Math.sin(t * Math.PI) * 0.85,
      z = 24.07 + (33.5 - 24.07) * t;
    box(
      i % 2 ? "#9b6c43" : "#8a603b",
      x,
      0.072 + Math.sin(t * Math.PI) * 0.07,
      z,
      1.05,
      0.1,
      1.28,
      -0.24 * Math.cos(t * Math.PI),
    );
    if (i % 2 === 0) {
      for (const s of [-1, 1])
        box("#593b29", x + s * 0.52, 0.37, z, 0.055, 0.68, 0.055);
      if (i % 4 === 0) {
        lantern(x - 0.55, 0.79, z);
        lantern(x + 0.55, 0.79, z);
      }
    }
  }
  flush(scene);
}

function buildLinjiangWaterTown(scene) {
  const x0 = 49.42,
    x1 = 128.47,
    xW = 48.9,
    xE = 129.0,
    zN = 10.05,
    zS = 23.25,
    WATER = "#4c98a8";
  // 北南两条水巷 + 东西两条引河水湾，把整个市镇轻轻环住。
  box(WATER, (x0 + x1) / 2, 0.009, zN, x1 - x0, 0.04, 1.16);
  box(WATER, (x0 + 95.6) / 2, 0.009, zS, 95.6 - x0, 0.04, 1.25);
  box(WATER, (100.6 + x1) / 2, 0.009, zS, x1 - 100.6, 0.04, 1.25);
  box(WATER, 98.1, 0.009, zS, 5.1, 0.038, 1.2);
  box(WATER, xW, 0.009, (7.24 + 23.88) / 2, 1.05, 0.04, 16.64);
  box(WATER, xE, 0.009, (7.24 + 23.88) / 2, 1.05, 0.04, 16.64);
  for (let i = 0; i < 18; i++) {
    const along = Math.sin(i * 4.3) * 1.6;
    box(
      "#83bcc0",
      i % 2 ? x0 + 6 + i * 4.1 : xW + 7 + i * 3.9,
      0.034,
      i % 2 ? zN + along * 0.16 : zS + along * 0.17,
      0.34 + (i % 3) * 0.16,
      0.012,
      0.055,
    );
  }
  // 水岸石驳坎。
  for (const dz of [-0.67, 0.67]) {
    stoneCurb(scene, x0, zN + dz, x1, zN + dz);
    stoneCurb(scene, x0, zS + dz, x1, zS + dz);
  }
  for (const dx of [xW - 0.64, xW + 0.64, xE - 0.64, xE + 0.64])
    stoneCurb(scene, dx, 7.2, dx, 23.98);
  flush(scene);

  for (const b of [
    { x: xW, z: 16, span: 2.45, width: 2.3, rotate: true, lanterns: true },
    { x: xE, z: 16, span: 2.45, width: 2.3, rotate: true, lanterns: true },
    { x: 82.1, z: zN, span: 2.45, width: 1.9 },
    { x: 86, z: zN, span: 2.55, width: 2.25, lanterns: true },
    { x: 101, z: zN, span: 2.45, width: 1.9 },
    { x: 70, z: zN, span: 2.4, width: 1.2 },
    { x: 109.4, z: zN, span: 2.4, width: 1.2 },
    { x: 59, z: zS, span: 2.55, width: 2.25, lanterns: true },
    { x: 69, z: zS, span: 2.45, width: 1.25 },
    { x: 86, z: zS, span: 2.55, width: 2.3, lanterns: true },
    { x: 112, z: zS, span: 2.45, width: 1.25 },
    { x: 121, z: zS, span: 2.55, width: 2.25, lanterns: true },
  ])
    stoneBridge(scene, b.x, b.z, b);

  // 水关：南水巷汇入落星湖前的一道闸，石墩木栅，挂两盏风灯。
  for (const s of [-1, 1]) {
    box("#898577", 98.1 + s * 2.34, 0.76, zS, 0.46, 1.52, 0.6);
    box("#b1a995", 98.1 + s * 2.34, 1.56, zS, 0.62, 0.13, 0.75);
    cone("#888171", 98.1 + s * 2.34, 1.72, zS, 0.22, 0.22, 0.05);
    lantern(98.1 + s * 2.34, 1.86, zS + 0.36);
  }
  box("#73553a", 98.1, 1.46, zS, 5.25, 0.21, 0.34);
  box("#5b4230", 98.1, 1.67, zS, 4.75, 0.12, 0.25);
  for (let i = 0; i < 9; i++)
    box("#664b35", 96.0 + i * 0.525, 0.76, zS + 0.05, 0.13, 0.95, 0.08);
  box("#73553a", 98.1, 1.14, zS + 0.07, 4.3, 0.09, 0.09);
  box("#73553a", 98.1, 0.46, zS + 0.07, 4.3, 0.09, 0.09);
  flush(scene);

  // 荷风水榭：一座真正立在水上的小榭，四面荷风。
  const pond = new T.Mesh(
    new T.CircleGeometry(1, 44),
    new T.MeshStandardMaterial({
      color: 0x4c98a8,
      roughness: 0.28,
      metalness: 0.05,
    }),
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(70.2, 0.02, 26.2);
  pond.scale.set(3.55, 2.5, 1);
  scene.add(pond);
  const pondShore = new T.Mesh(
    new T.RingGeometry(0.965, 1.1, 48),
    new T.MeshStandardMaterial({ color: 0xddd1b7, roughness: 1 }),
  );
  pondShore.rotation.x = -Math.PI / 2;
  pondShore.position.set(70.2, 0.015, 26.2);
  pondShore.scale.set(3.55, 2.5, 1);
  scene.add(pondShore);
  waterLilies(scene, 70.2, 26.2, 6.4, 4.2, 16);
  flush(scene);
  waterPavilion(scene, 70.2, 26.0);

  for (const [x, z, h] of [
    [54.2, 8.55, 3.0],
    [68.0, 8.6, 3.0],
    [94.8, 8.55, 3.1],
    [109.5, 8.55, 2.9],
    [122.0, 8.55, 3.0],
    [55.8, 11.55, 3.0],
    [67.8, 11.5, 3.0],
    [96.0, 11.5, 3.1],
    [115.3, 11.5, 3.0],
    [122.0, 11.5, 2.9],
    [63.8, 24.65, 3.0],
    [76.2, 24.8, 3.0],
    [88.4, 24.65, 3.0],
    [106.8, 24.65, 3.0],
  ])
    willow(scene, x, z, h);
  flush(scene);

  for (const [x, z, w, d, n] of [
    [64.5, zS, 3.0, 0.63, 6],
    [80.5, zS, 3.4, 0.63, 8],
    [91.2, zS, 4.0, 0.63, 7],
    [106.2, zS, 3.0, 0.63, 7],
    [117.8, zS, 4.0, 0.63, 7],
    [62.5, zN, 3.0, 0.58, 6],
    [92.5, zN, 3.6, 0.58, 7],
    [118.0, zN, 3.0, 0.58, 6],
  ])
    waterLilies(scene, x, z, w, d, n);
  for (const [x, z] of [
    [56.5, 24.72],
    [78.6, 24.72],
  ])
    clothRack(scene, x, z);
  flush(scene);

  for (const [x, z, a, s] of [
    [74.0, zS, 0.03, 0.7],
    [104.0, zS, -0.04, 0.72],
    [79.0, zN, 0.02, 0.63],
    [116.2, zN, -0.03, 0.64],
    [90.5, 31.7, 0.7, 0.86],
    [110.5, 37.7, -0.4, 0.82],
  ])
    smallBoat(scene, x, z, a, s);
}

// ── 青岚镇：石木山居、望楼、晒秋与苍梧山 ─────────────────────────────────────
export const qlPeaks = [
  [-111, -68, 9, 23],
  [-95, -68, 8, 26],
  [-79, -67, 9, 21],
  [-64, -67, 7, 17],
  [-49, -68, 6, 14],
  [-121, -46, 7, 18],
  [-121, -24, 8, 21],
  [-120, -2, 6, 15],
  [-120, 22, 8, 18],
  [-38, -53, 7, 18],
  [-28, -29, 6, 14],
  [-29, -4, 5, 11],
  [-105, -54, 7, 18],
  [-89, -56, 7, 20],
  [-72, -55, 6, 16],
];
export const qlPines = [
  [-103, -39, 5.8],
  [-92, -41, 5.2],
  [-107, -33, 5.6],
  [-108, -27, 5.8],
  [-110, -19, 5.2],
  [-107, -9, 5.4],
  [-72, -36, 5.5],
  [-67, -32, 5],
  [-69, -24, 5.2],
  [-64, -12, 5],
  [-72, -5.5, 4.8],
  [-57, 12, 4.8],
  [-55, 24, 5],
  [-50, -27, 4.8],
  [-63, 18, 5],
  [-60, 31, 5.2],
  [-110, 31, 5.4],
  [-109, 43, 5],
  [-59, -36, 5.4],
  [-61, 1.2, 4.7],
  [-78, -43, 5.4],
  [-104, -44, 5.6],
  [-113, -8, 4.9],
  [-115, 14, 5.1],
  [-84, -44, 5.1],
  [-66, -42, 4.9],
  [-48.9, -29.4, 5.2],
  [-48.4, -31.0, 4.9],
  [-38.0, -18.3, 4.8],
  [-36.5, -11.0, 4.7],
  [-43.8, -2.6, 4.8],
  [-53.6, -4.6, 4.9],
  [-64.5, -4.9, 5.0],
  [-66.4, -27.4, 5.1],
  [-65.6, -11.2, 4.7],
];

const QL_STONE_PEAK = {
  base: "#69655d",
  mid: "#817c72",
  high: "#a69d8e",
  cap: "#dfd7c9",
};
const QL_PINE = { trunk: "#5c4c3d", dark: "#485a55", light: "#576b64" };

function autumnTree(scene, x, z, h = 2.8, color = "#b96c43") {
  box("#6b5140", x, h * 0.26, z, h * 0.055, h * 0.52, h * 0.055);
  rock(color, x, h * 0.63, z, h * 0.27, h * 0.22, h * 0.25);
  rock(
    "#d09a4c",
    x - h * 0.13,
    h * 0.69,
    z + h * 0.06,
    h * 0.17,
    h * 0.16,
    h * 0.18,
  );
  rock(
    "#925139",
    x + h * 0.15,
    h * 0.57,
    z - h * 0.05,
    h * 0.17,
    h * 0.15,
    h * 0.15,
  );
}

function dryStoneWall(scene, x1, z, x2, height = 0.5) {
  const n = Math.max(1, Math.round((x2 - x1) / 0.62));
  for (let i = 0; i < n; i++)
    box(
      i % 2 ? "#948e80" : "#a39c8c",
      x1 + ((i + 0.5) * (x2 - x1)) / n,
      height / 2 + 0.02,
      z,
      0.59,
      height * (0.82 + (i % 3) * 0.08),
      0.38,
      (i % 2 ? 1 : -1) * 0.035,
    );
  for (let i = 0; i < n; i++)
    box(
      i % 2 ? "#b7af9e" : "#aaa291",
      x1 + ((i + 0.5) * (x2 - x1)) / n,
      height + 0.055,
      z,
      0.52,
      0.075,
      0.45,
    );
}

// 青岚石楼：石砌方塔、箭窗、垛口与一杆赭红旗，是青岚区别于水乡的重要石构。
function stoneTower(scene, x, z, size = 2.2, height = 4.7, rot = 0) {
  const w = size,
    d = size * 0.88,
    bodyH = height - 1.0,
    y0 = 0.58;
  box("#6d685e", 0, 0.29, 0, w + 0.5, 0.58, d + 0.5);
  box("#b0a998", 0, 0.61, 0, w + 0.32, 0.1, d + 0.32);
  box("#918b7f", 0, y0 + bodyH / 2, 0, w, bodyH, d);
  for (const s of [-1, 1])
    for (let k = 1; k <= 3; k++) {
      box(
        "#69645a",
        0,
        y0 + (bodyH * k) / 4,
        s * (d / 2 + 0.012),
        w + 0.012,
        0.06,
        0.034,
      );
    }
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let k = 0; k < 3; k++)
        box(
          k % 2 ? "#a8a191" : "#999386",
          sx * (w / 2 - 0.07),
          y0 + 0.28 + k * (bodyH * 0.3),
          sz * (d / 2 - 0.025),
          0.23,
          0.3,
          0.24,
        );
  for (const [wx, wy] of [
    [-w * 0.22, y0 + bodyH * 0.25],
    [w * 0.22, y0 + bodyH * 0.25],
    [0, y0 + bodyH * 0.66],
  ]) {
    box("#393129", wx, wy, d / 2 + 0.035, 0.13, 0.46, 0.055);
    box("#766e60", wx, wy + 0.29, d / 2 + 0.05, 0.24, 0.085, 0.06);
    box("#766e60", wx, wy - 0.29, d / 2 + 0.05, 0.24, 0.085, 0.06);
  }
  for (const s of [-1, 1])
    for (const y of [y0 + bodyH * 0.34, y0 + bodyH * 0.68])
      box("#393129", s * (w / 2 + 0.026), y, 0, 0.05, 0.43, 0.13);
  box("#3e2d24", 0, y0 + 0.63, d / 2 + 0.035, w * 0.3, 1.26, 0.1);
  for (const s of [-1, 1])
    box("#6d4c36", s * 0.15, y0 + 0.63, d / 2 + 0.09, 0.16, 1.22, 0.045);
  box("#9d8c70", 0, y0 + 1.3, d / 2 + 0.06, w * 0.41, 0.16, 0.16);
  box("#9f998b", 0, y0 + bodyH, 0, w + 0.3, 0.18, d + 0.3);
  box("#767166", 0, y0 + bodyH + 0.24, 0, w + 0.08, 0.18, d + 0.08);
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      box(
        "#989282",
        i * (w / 3.15),
        y0 + bodyH + 0.49,
        s * (d / 2 - 0.08),
        0.4,
        0.4,
        0.24,
      );
      box(
        "#989282",
        s * (w / 2 - 0.08),
        y0 + bodyH + 0.49,
        i * (d / 3.15),
        0.24,
        0.4,
        0.4,
      );
    }
  box("#5d4634", 0.3, y0 + bodyH + 0.93, 0, 0.06, 1.36, 0.06);
  box("#ad5736", 0.63, y0 + bodyH + 1.28, 0, 0.66, 0.44, 0.04);
  cone("#d09a4c", 0, y0 + bodyH + 0.68, 0, 0.19, 0.35, 0.03);
  const m = flush(scene, x, 0, z);
  m.rotation.y = rot;
  m.userData.style = "qinglan-stone";
  return m;
}

// 青岚镇东门外：白石采石场与苍梧矿洞。都在镇页独立场景里，给凿石、背矿的镇民一处落脚地。
export const qinglanQuarry = {
  x: -43.25,
  z: -26.5,
  floorY: 0.11,
  block: { x: -44.35, z: -24.35, w: 1.3, h: 0.78, d: 1.0 },
  mineX: -42.0,
  mineZ: -30.42,
  railN: -22.55,
  railS: -30.25,
  cart: { zMin: -28.6, zMax: -23.5 },
  haul: { ax: -47.8, az: -18.2, bx: -45.3, bz: -21.8 },
  rubble: { x: -44.85, z: -28.5 },
};

function quarryLantern(scene, x, z, base = 0.02) {
  box("#614531", x, base + 1.07, z, 0.075, 2.1, 0.075);
  box("#6e4d35", x, base + 2.09, z + 0.15, 0.12, 0.065, 0.36);
  box("#5d4230", x + 0.035, base + 1.97, z + 0.15, 0.04, 0.17, 0.04);
  lantern(x, base + 1.82, z + 0.28);
}

function buildQinglanQuarry(scene) {
  const q = qinglanQuarry;
  const bx = q.block.x,
    bz = q.block.z,
    mx = q.mineX;

  // 东门牌坊外新踩出的碎石坡道，一直通向采石场。
  road(scene, -48.65, -17.65, -46.2, -20.6, 1.3);
  road(scene, -46.2, -20.6, -44.0, -21.5, 1.24);
  road(scene, -44.0, -21.5, -42.4, -22.15, 1.1);
  flush(scene);

  // 石场院地：灰白石粉地、三级切石台阶、半凿开的荒料、码好的墙石与碎料堆。
  box("#a29c8f", -43.05, 0.03, -26.6, 8.3, 0.14, 7.9);
  box("#b4ad9e", -42.75, 0.09, -26.3, 7.0, 0.04, 5.4);
  box("#8a857a", -46.48, 0.36, -26.1, 1.65, 0.52, 4.8);
  box("#a39d8f", -46.6, 0.72, -26.45, 1.12, 0.4, 3.6);
  box("#817c71", -46.76, 1.03, -26.55, 0.72, 0.3, 2.45);
  for (const y of [0.22, 0.39, 0.53]) {
    box("#736e64", -45.645, y, -26.1, 0.03, 0.045, 4.5);
    box("#6f6a61", -46.03, y + 0.2, -26.45, 0.028, 0.04, 3.35);
  }
  for (const z of [-27.4, -26.6, -25.7, -24.8, -24.0]) {
    box("#6c675e", -45.63, 0.39, z, 0.028, 0.33, 0.05);
    box("#777268", -46.02, 0.74, z - 0.15, 0.025, 0.27, 0.055);
  }
  for (const z of [-27.0, -26.1, -25.2]) {
    box("#69645c", -46.385, 1.04, z, 0.025, 0.26, 0.06);
  }

  // 正在开凿的荒料：底下垫着滚木，石面上留着一排錾槽和楔子。
  box("#8d8678", bx, 0.135, bz, 1.55, 0.06, 1.22);
  for (const z of [-0.42, 0.42])
    box("#674b36", bx, 0.19, bz + z, 1.42, 0.075, 0.11);
  box("#b9b09d", bx, 0.56, bz, 1.3, 0.78, 1.0);
  box("#cdc4b0", bx, 0.955, bz, 1.26, 0.055, 0.96);
  for (const [ox, oy, len] of [
    [-0.31, 0.48, 0.36],
    [0.2, 0.58, 0.44],
    [-0.14, 0.76, 0.5],
    [0.33, 0.82, 0.28],
  ]) {
    box("#8c867b", bx + ox, oy, bz + 0.508, len, 0.045, 0.024);
    box("#8c867b", bx + 0.659, oy, bz - ox, 0.024, 0.045, len);
  }
  for (const [ox, oz] of [
    [-0.4, 0.18],
    [-0.12, 0.25],
    [0.18, 0.18],
    [0.42, 0.24],
  ]) {
    cone("#b18c5b", bx + ox, 1.015, bz + oz, 0.055, 0.15, 0.022);
  }
  for (const [ox, oz, s] of [
    [0.84, 0.62, 0.16],
    [0.98, 0.75, 0.1],
    [-0.72, 0.72, 0.12],
    [-0.58, 0.87, 0.075],
    [0.69, -0.62, 0.105],
  ])
    box(
      "#b7ae9b",
      bx + ox,
      0.14 + s * 0.25,
      bz + oz,
      s * 1.55,
      s * 0.52,
      s * 1.2,
      (ox + oz) * 1.7,
    );

  // 东侧码好的方石垛，三上三下，边角留着凿线。
  for (let layer = 0; layer < 3; layer++) {
    const cols = layer === 2 ? [-39.66] : [-40.42, -39.39];
    const rows = layer === 2 ? [-26.35] : [-26.85, -25.85];
    for (let ci = 0; ci < cols.length; ci++) {
      for (let ri = 0; ri < rows.length; ri++) {
        const px = cols[ci],
          pz = rows[ri],
          y = 0.11 + 0.25 + layer * 0.5;
        box(
          (layer + ci + ri) % 2 ? "#c0b7a2" : "#ada491",
          px,
          y,
          pz,
          0.86,
          0.5,
          0.76,
          (ci - ri) * 0.035,
        );
        box("#7f796d", px, y - 0.12, pz + 0.386, 0.39, 0.035, 0.026);
        box("#7f796d", px + 0.438, y - 0.11, pz, 0.02, 0.04, 0.25);
      }
    }
  }

  // 矿砂堆与碎石堆。
  for (const [px, py, pz, sx, sy, sz, color] of [
    [-40.65, 0.25, -23.5, 0.72, 0.36, 0.5, "#5d6768"],
    [-40.02, 0.2, -23.7, 0.5, 0.3, 0.4, "#536166"],
    [-41.12, 0.2, -23.12, 0.44, 0.26, 0.38, "#6d7673"],
    [-40.44, 0.46, -23.46, 0.34, 0.26, 0.3, "#677479"],
  ])
    rock(color, px, py, pz, sx, sy, sz);
  for (let i = 0; i < 10; i++)
    box(
      i % 2 ? "#c9a15b" : "#7f8d8d",
      -41.0 + ((i * 0.27) % 0.95),
      0.36 + (i % 3) * 0.08,
      -23.56 + (i % 2) * 0.21,
      0.065,
      0.045,
      0.05,
      i * 0.4,
    );
  for (const [px, py, pz, sx, sy, sz, color] of [
    [-44.8, 0.22, -28.5, 0.45, 0.24, 0.38, "#a39c8c"],
    [-45.2, 0.19, -28.75, 0.3, 0.2, 0.32, "#8f897b"],
    [-44.3, 0.19, -28.8, 0.36, 0.16, 0.3, "#b2a996"],
    [-44.65, 0.15, -28.12, 0.25, 0.12, 0.24, "#817b70"],
  ])
    rock(color, px, py, pz, sx, sy, sz);
  for (const [px, pz, s] of [
    [-44.45, -28.95, 0.11],
    [-45.0, -28.2, 0.08],
    [-44.05, -28.55, 0.075],
  ])
    box("#c0b7a5", px, 0.15 + s, pz, s * 2.1, s, s * 1.3, px * 1.7);

  // 石场边的工具、料箱与灯杆。
  box("#725139", -44.0, 0.29, -28.9, 0.78, 0.36, 0.54, 0.08);
  box("#58402f", -44.0, 0.475, -28.9, 0.82, 0.055, 0.58, 0.08);
  box("#8d6b47", -44.0, 0.29, -27.9, 0.48, 0.27, 0.4, -0.08);
  box("#bd8a53", -44.02, 0.47, -27.9, 0.022, 0.24, 0.022, 0.28);
  cone("#b6915c", -46.1, 0.35, -29.25, 0.22, 0.28, 0.26);
  for (const [px, pz] of [
    [-48.2, -18.7],
    [-47.15, -21.35],
    [-40.15, -22.15],
  ])
    quarryLantern(scene, px, pz, 0.02);
  autumnTree(scene, -48.15, -22.25, 2.7, "#b97245");
  const yard = flush(scene);
  yard.userData.feature = "qinglan-quarry-yard";

  // 石场木吊架：柱、吊臂、绳索与悬着的方石。
  box("#735038", -47.55, 0.13, -25.4, 0.5, 0.26, 0.52);
  box("#654833", -47.55, 1.45, -25.4, 0.16, 2.8, 0.16);
  box("#654833", -46.56, 2.74, -25.4, 2.05, 0.14, 0.15);
  box("#6e4e36", -47.15, 2.35, -25.4, 0.74, 0.075, 0.07);
  box("#b7a378", -45.92, 2.38, -25.4, 0.035, 1.05, 0.035);
  box("#55534e", -45.92, 1.83, -25.4, 0.26, 0.09, 0.08);
  box("#b8af9b", -45.92, 1.46, -25.4, 0.66, 0.7, 0.58, 0.13);
  box("#cfc5af", -45.92, 1.84, -25.4, 0.61, 0.055, 0.53, 0.13);
  box("#898275", -45.6, 1.55, -25.11, 0.02, 0.27, 0.035);
  box("#7d7569", -46.0, 1.34, -25.12, 0.23, 0.035, 0.025);
  const hoist = flush(scene);
  hoist.userData.feature = "qinglan-quarry-hoist";

  // 苍梧矿洞：崖壁、支木洞口、矿脉、匾牌与挂在洞口的矿灯。
  box("#797469", -42.4, 2.05, -32.0, 8.4, 4.1, 3.0);
  for (const [y, h, color] of [
    [0.32, 0.2, "#898276"],
    [1.4, 0.11, "#686358"],
    [2.32, 0.13, "#8d8679"],
    [3.28, 0.1, "#6d685d"],
  ])
    box(color, -42.4, y, -30.485, 8.4, h, 0.045);
  for (const [x, y, h, w] of [
    [-45.7, 1.25, 0.67, 0.055],
    [-44.7, 2.0, 0.95, 0.045],
    [-45.0, 3.0, 0.66, 0.04],
    [-40.8, 2.6, 0.72, 0.06],
    [-43.45, 3.45, 0.55, 0.04],
    [-39.05, 1.9, 0.86, 0.05],
  ]) {
    box("#625e55", x, y, -30.46, w, h, 0.03, x * 0.3);
  }
  box("#7f796d", -42.0, 1.05, -30.43, 1.95, 2.08, 0.065);
  box("#171817", mx, 1.04, -30.39, 1.82, 2.05, 0.08);
  box("#171817", mx, 2.17, -30.39, 1.4, 0.25, 0.08);
  box("#171817", mx, 2.37, -30.39, 0.94, 0.2, 0.08);
  for (const s of [-1, 1]) {
    box("#624630", mx + s * 1.04, 1.28, -30.2, 0.19, 2.62, 0.23);
    box("#745238", mx + s * 1.04, 0.3, -30.19, 0.32, 0.4, 0.31);
    box("#4f3626", mx + s * 0.86, 2.36, -30.12, 0.1, 0.42, 0.07, s * 0.35);
  }
  box("#624630", mx, 2.68, -30.2, 2.66, 0.19, 0.25);
  box("#735038", mx, 2.91, -30.05, 2.86, 0.1, 0.8);
  box("#5e432f", mx - 1.17, 1.92, -29.76, 0.11, 2.06, 0.11);
  box("#5e432f", mx + 1.17, 1.92, -29.76, 0.11, 2.06, 0.11);
  lantern(mx - 1.22, 2.44, -30.02);
  lantern(mx + 1.22, 2.44, -30.02);

  // 梁上木匾与矿脉。
  box("#51392a", mx, 3.45, -30.44, 2.06, 0.6, 0.12);
  box("#b48e50", mx, 3.45, -30.375, 1.8, 0.055, 0.028);
  for (const ox of [-0.63, -0.21, 0.21, 0.63])
    box("#d2ae69", mx + ox, 3.45, -30.365, 0.19, 0.31, 0.036, 0.03);
  for (const [px, py, pz, sx, sy, sz, color] of [
    [-39.55, 1.38, -30.31, 0.55, 0.43, 0.3, "#626d73"],
    [-39.05, 1.12, -30.3, 0.38, 0.32, 0.26, "#4f5b62"],
    [-39.78, 1.66, -30.33, 0.36, 0.35, 0.25, "#738086"],
    [-39.16, 1.73, -30.32, 0.43, 0.36, 0.25, "#56636a"],
  ])
    rock(color, px, py, pz, sx, sy, sz);
  for (let i = 0; i < 7; i++)
    box(
      i % 3 === 0 ? "#d0a554" : "#889a9a",
      -40.0 + i * 0.18,
      1.25 + (i % 3) * 0.17,
      -30.115,
      0.095,
      0.07,
      0.035,
      i * 0.7,
    );
  for (const [px, py, pz, sx, sy, sz, color] of [
    [-46.0, 4.45, -31.7, 1.3, 0.9, 1.2, "#7b766b"],
    [-44.45, 4.5, -32.2, 1.15, 0.85, 1.25, "#6f6a60"],
    [-42.3, 4.95, -32.12, 1.5, 0.88, 1.3, "#8b8476"],
    [-40.15, 4.6, -31.8, 1.36, 0.96, 1.2, "#777267"],
    [-38.65, 4.3, -31.55, 0.86, 0.62, 0.92, "#807a6f"],
    [-44.95, 3.95, -30.95, 0.62, 0.43, 0.47, "#918a7c"],
  ])
    rock(color, px, py, pz, sx, sy, sz);
  box("#5f4633", -39.05, 5.52, -31.1, 0.065, 2.55, 0.065);
  box("#ad5736", -39.43, 6.35, -31.1, 0.72, 0.43, 0.045, 0.1);
  const wall = flush(scene);
  wall.userData.feature = "qinglan-mine-wall";

  // 双轨矿车线：从洞口一路铺到石场南沿，再以挡木收住。
  const railLen = q.railN - q.railS;
  const railMid = (q.railN + q.railS) / 2;
  for (let i = 0; i < 15; i++) {
    const z = q.railS + 0.22 + i * 0.535;
    box(
      i % 2 ? "#624b38" : "#574230",
      mx,
      0.085,
      z,
      0.95,
      0.055,
      0.16,
      (i % 3) * 0.025,
    );
  }
  for (const s of [-1, 1]) {
    box("#5f5d58", mx + s * 0.27, 0.13, railMid, 0.065, 0.075, railLen);
    for (let i = 0; i < 15; i++) {
      box(
        "#77736b",
        mx + s * 0.27,
        0.173,
        q.railS + 0.22 + i * 0.535,
        0.12,
        0.025,
        0.08,
      );
    }
  }
  box("#674936", mx - 0.38, 0.27, q.railN + 0.06, 0.09, 0.45, 0.09);
  box("#674936", mx + 0.38, 0.27, q.railN + 0.06, 0.09, 0.45, 0.09);
  box("#674936", mx, 0.35, q.railN + 0.06, 0.96, 0.16, 0.14);
  box("#8a653e", mx, 0.415, q.railN + 0.06, 0.82, 0.05, 0.24);
  const track = flush(scene);
  track.userData.feature = "qinglan-mine-track";
}

export function qinglanLandscape(scene) {
  box("#b5a68b", -86, -0.55, -22, 150, 1, 150);
  waterBand(scene, -161, -11, 0x789b9e);
  flush(scene);

  road(scene, -107, -16, -48.0, -16, 2.2);
  road(scene, -86, -34.6, -86, -4.6, 2.2);
  road(scene, -86, -34.8, -86, -37.2, 1.8);
  road(scene, -86, -37.2, -99.4, -37.2, 1.6);
  road(scene, -86, -8.2, -82.1, -8.2, 1.2);
  road(scene, -82.1, -8.2, -82.1, -0.15, 1.3);
  road(scene, -86, -4.6, -86, -0.15, 1.2);
  road(scene, -56, -16, -56, -7.3, 1.7);
  road(scene, -56, -7.3, -49.4, -7.3, 1.5);
  road(scene, -49.4, -7.3, -43.5, -7.3, 1.25);
  flush(scene);

  const houses = [
    [-104, -20.2, 3.2, 2.0, 1, 0.04],
    [-96, -20.4, 4.2, 2.2, 2, -0.02, true], // 青岚驿：带望楼的风灯客栈
    [-78.6, -20.2, 3.4, 2.0, 1, 0.03],
    [-70.8, -20.0, 3.4, 2.0, 1, -0.04],
    [-101.8, -11.8, 3.4, 2.0, 1, 0.03],
    [-94, -11.9, 3.6, 2.0, 1, -0.03],
    [-77.5, -12.0, 3.4, 2.0, 2, 0.04],
    [-70.6, -11.7, 3.4, 2.0, 1, -0.03],
    [-93.3, -27.4, 3.4, 2.0, 1, 0.03],
    [-78.6, -27.4, 3.4, 2.0, 1, -0.03],
    [-93.3, -34.3, 3.2, 2.0, 1, 0],
    [-78.8, -34.3, 3.2, 2.0, 2, 0],
    [-59.4, -20.2, 3.4, 2.0, 1, 0.03],
    [-52.0, -20.0, 3.4, 2.0, 2, -0.02],
    [-59.2, -11.9, 3.2, 2.0, 1, -0.03],
    [-52.3, -12.0, 3.2, 2.0, 1, 0.04],
    [-59.4, -8.0, 2.8, 1.8, 1, 0.02],
    [-49.4, -9.2, 3.6, 2.1, 1, 0.03], // 青岚水磨
  ];
  for (const [x, z, w, d, floors, angle, watch] of houses)
    mountainHouse(scene, x, z, w, d, floors, angle || 0, {
      watch: !!watch,
      balcony: floors > 1 || (Math.abs(x) > 70 && Math.abs(x) < 91),
    });

  // 晒秋台：竹筛铺红椒、玉米与山薯片，木架挂辣椒串。
  box("#a09480", -73, 0.1, -24.3, 3.55, 0.18, 2.35);
  box("#c1b59d", -73, 0.22, -24.3, 3.25, 0.06, 2.08);
  for (const x of [-74.25, -72.35]) {
    for (const z of [-25.2, -23.5])
      box("#5f402e", x, 1.02, z, 0.085, 1.62, 0.085);
    box("#5f402e", x, 1.83, -24.35, 0.075, 0.07, 1.78);
    box("#5f402e", x, 1.46, -24.35, 0.06, 0.06, 1.72);
  }
  for (let i = 0; i < 6; i++) {
    box(
      "#b9472f",
      -73.0 - 0.6 + i * 0.21,
      1.48 - (i % 2) * 0.1,
      -24.95 + (i % 3) * 0.22,
      0.085,
      0.16,
      0.07,
    );
    box(
      "#d8a544",
      -73.1 + i * 0.22,
      1.62,
      -24.5 + (i % 2) * 0.16,
      0.07,
      0.15,
      0.07,
    );
  }
  for (const [x, z, c] of [
    [-73.72, -24.35, "#b94b31"],
    [-73.05, -24.1, "#d9a84a"],
    [-72.38, -24.42, "#b86b3d"],
  ]) {
    cone("#b09f73", x, 0.285, z, 0.42, 0.075, 0.42);
    cone(c, x, 0.345, z, 0.33, 0.07, 0.33);
  }
  // 山货摊与晒场。
  for (const [x, z, color] of [
    [-99.5, -14.75, "#a24d31"],
    [-74, -14.75, "#366b63"],
    [-80, -30.3, "#b7863f"],
  ]) {
    box("#755038", x, 0.47, z, 1.4, 0.13, 0.55);
    box("#5d3d2a", x - 0.56, 0.25, z, 0.08, 0.5, 0.08);
    box("#5d3d2a", x + 0.56, 0.25, z, 0.08, 0.5, 0.08);
    box(color, x, 0.95, z, 1.8, 0.11, 0.86);
    box("#f1d79d", x + 0.3, 0.57, z, 0.28, 0.24, 0.3);
    box("#c2663c", x - 0.28, 0.59, z, 0.24, 0.26, 0.26);
  }
  flush(scene);
  // 青岚水磨：从溪边引一脉细水，推动磨坊外的大木轮。
  box("#6f5642", -46.2, 0.018, -3.9, 0.78, 0.055, 9.0);
  for (let i = 0; i < 8; i++) {
    const z = -7.8 + i * 1.05;
    box("#6b9d8e", -46.2, 0.048, z, 0.56, 0.024, 0.95);
    box("#dcd3b8", -46.62, 0.075, z, 0.09, 0.075, 0.95);
    box("#dcd3b8", -45.78, 0.075, z, 0.09, 0.075, 0.95);
  }
  box("#918b7c", -46.2, 0.055, -8.55, 1.28, 0.1, 0.82);
  box("#9c7650", -50.4, 0.78, -4.8, 0.08, 1.5, 0.08);
  box("#d6c091", -49.95, 1.38, -4.8, 0.8, 0.28, 0.055);
  box("#9f4930", -49.95, 1.38, -4.83, 0.58, 0.055, 0.022);
  flush(scene);
  const qlWheel = waterWheel(scene, -46.2, 1.54, -8.55, 1.35);
  scene.userData.qlWheel = qlWheel;

  // 水磨东侧的一小片坡地梯田，扩大镇外可看的田园范围。
  for (let k = 0; k < 3; k++) {
    const z = -10.9 + k * 1.58,
      y = 0.015 + k * 0.16;
    box("#a5947c", -39.4, y, z, 6.5, 0.16, 1.64);
    box("#858074", -39.4, y + 0.06, z + 0.78, 6.55, 0.3, 0.16);
    box("#b6ad9a", -39.4, y + 0.17, z + 0.8, 6.6, 0.055, 0.24);
    box("#8c826b", -39.4, y + 0.1, z - 0.56, 6.25, 0.05, 0.5);
    for (let i = 0; i < 7; i++)
      cone(
        k % 2 ? "#c9a34d" : "#938c5b",
        -42.38 + i * 0.95,
        y + 0.29,
        z + 0.38,
        0.16,
        0.46,
        0.035,
      );
  }
  flush(scene);
  stoneBridge(scene, -46.2, -7.3, {
    span: 2.75,
    width: 1.48,
    rotate: true,
    rise: 0.28,
  });
  for (const [x, z, r, h] of qlPeaks) peak(scene, x, z, r, h, QL_STONE_PEAK);
  flush(scene);
  for (const [x, z, h] of qlPines) pine(scene, x, z, h, QL_PINE);
  flush(scene);

  // 山石为主角的青岚：三座石楼、干砌石墙、石碑与赭红秋林，把青绿从画面里压下去。
  stoneTower(scene, -56.3, -24.1, 2.2, 4.75, 0.04);
  stoneTower(scene, -98.4, -40.2, 2.0, 4.35, -0.04);
  stoneTower(scene, -109.0, -13.4, 1.85, 4.1, 0.06);
  for (const [x, z, h, color] of [
    [-68.2, -27.1, 2.8, "#b96c43"],
    [-55.6, -20.4, 2.7, "#ca8b4e"],
    [-45.7, -11.8, 2.8, "#bf7044"],
    [-38.8, -13.2, 2.8, "#d09a4d"],
    [-76.2, -24.8, 2.8, "#bc6d43"],
    [-89.7, -31.0, 2.7, "#cc9148"],
    [-34.9, -3.8, 2.8, "#c88d47"],
    [-91.6, -41.8, 2.7, "#b76c43"],
  ])
    autumnTree(scene, x, z, h, color);
  dryStoneWall(scene, -64.7, -18.3, -57.6, 0.48);
  dryStoneWall(scene, -54.7, -18.3, -49.2, 0.48);
  for (const [x, z] of [
    [-64.9, -17.95],
    [-47.7, -17.95],
  ]) {
    box("#8d877a", x, 0.66, z, 0.62, 1.32, 0.26);
    box("#b2aa95", x, 1.36, z, 0.78, 0.12, 0.4);
    box("#9e9786", x, 0.14, z, 0.86, 0.28, 0.52);
    for (let k = 0; k < 3; k++)
      box(
        "#5e5a51",
        x - 0.12 + (k % 2) * 0.2,
        1.03 - k * 0.2,
        z + 0.14,
        0.23,
        0.045,
        0.02,
      );
  }
  for (const [x, z, s] of [
    [-43.4, -4.8, 0.95],
    [-40.9, -3.6, 0.6],
    [-62.9, -4.1, 0.8],
    [-87.6, -38.4, 0.52],
    [-93.5, -43.4, 0.78],
    [-36.5, -14.2, 0.68],
    [-108.5, -24.5, 0.72],
    [-75.2, -29.0, 0.58],
  ]) {
    rock("#8e897a", x, 0.3 * s, z, 0.66 * s, 0.6 * s, 0.56 * s);
    rock(
      "#a9a291",
      x + 0.26 * s,
      0.25 * s,
      z - 0.14 * s,
      0.38 * s,
      0.48 * s,
      0.4 * s,
    );
    rock(
      "#79756b",
      x - 0.25 * s,
      0.19 * s,
      z + 0.16 * s,
      0.38 * s,
      0.36 * s,
      0.36 * s,
    );
  }
  flush(scene);
  styledArch(scene, { x: -66.8, z: -16, span: 5.4, style: "mountain" });
  styledArch(scene, { x: -48.9, z: -16, span: 4.8, style: "mountain" });
  styledArch(scene, { x: -86, z: -36.1, span: 4.2, style: "mountain" });
  buildQinglanQuarry(scene);
}

// ── 临江镇：马头墙商埠、听潮楼、码头与落星湖 ──────────────────────────────────
export const ljPeaks = [
  [44, -68, 8, 18],
  [59, -68, 9, 22],
  [75, -68, 7, 16],
  [91, -67, 9, 20],
  [107, -68, 7, 17],
  [122, -68, 6, 14],
  [134, -45, 8, 19],
  [134, -21, 8, 20],
  [134, 2, 6, 14],
  [135, 24, 8, 18],
  [132, 48, 8, 17],
  [56, -48, 6, 14],
  [49, -28, 5, 12],
  [123, 61, 8, 16],
  [102, 62, 7, 14],
  [81, 62, 7, 15],
  [60, 60, 6, 12],
  [125, 33, 6, 15],
];
export const ljPines = [
  [53, 25, 5],
  [65, 25.5, 5],
  [64.2, 31.6, 5.2],
  [68, 29, 4.8],
  [68, 5, 4.7],
  [71, 24, 5],
  [73, 32, 5.2],
  [76, 38, 5.4],
  [77, 44, 5],
  [88, 50.5, 5.2],
  [102, 51, 5],
  [112, 50.5, 5.1],
  [116, 45, 5],
  [115, 26, 5],
  [75, 22, 4.6],
  [71, 36, 5],
  [73, 43, 5],
  [121, 22, 5],
  [120, 41, 5.2],
  [118, 54, 5],
  [70, 52, 5],
  [62, 44, 5.3],
  [84, 57, 4.8],
  [115, -3, 5.1],
  [61, -9, 5],
  [120, -9, 4.8],
  [117.1, 24.4, 5.0],
  [130.2, 12.5, 5.0],
  [130.0, 22.5, 5.0],
];

// 临江南郊的湖田：两片浅水稻畦，农人就在田里插秧、分秧。
export const linjiangPaddies = [
  { x: 56.6, z: 34.3, w: 8.6, d: 5.1, seed: 11 },
  { x: 56.6, z: 40.65, w: 8.6, d: 4.85, seed: 23 },
];

function addScarecrow(scene, x, z, angle = 0) {
  box("#70533b", 0, 1.0, 0, 0.08, 1.95, 0.08);
  box("#70533b", 0, 1.33, 0, 1.38, 0.075, 0.075);
  box("#8f4a39", 0, 1.13, 0, 0.64, 0.62, 0.27);
  box("#344f49", 0, 1.24, 0, 0.69, 0.065, 0.3);
  box("#c4a05e", -0.62, 1.34, 0, 0.28, 0.12, 0.1);
  box("#c4a05e", 0.62, 1.34, 0, 0.28, 0.12, 0.1);
  box("#d2ba8e", 0, 1.58, 0, 0.25, 0.3, 0.23);
  box("#4a5149", -0.06, 1.61, 0.12, 0.045, 0.038, 0.03);
  box("#4a5149", 0.06, 1.61, 0.12, 0.045, 0.038, 0.03);
  box("#cb8b48", 0, 1.56, 0.16, 0.045, 0.085, 0.12);
  cone("#d6b367", 0, 1.82, 0, 0.36, 0.24, 0.035);
  box("#e5d498", 0, 1.66, 0, 0.58, 0.035, 0.38);
  const m = flush(scene, x, 0.02, z);
  m.rotation.y = angle;
  m.userData.feature = "scarecrow";
  return m;
}

function buildLinjiangPaddies(scene) {
  for (const field of linjiangPaddies) {
    const { x, z, w, d, seed } = field;
    const waterTop = 0.091;
    box("#7c7254", x, 0.018, z, w + 0.7, 0.13, d + 0.7);
    // 田埂：四周一圈草顶土埂。
    for (const [dx, dz, ww, dd] of [
      [0, d / 2 + 0.18, w + 0.66, 0.3],
      [0, -d / 2 - 0.18, w + 0.66, 0.3],
      [w / 2 + 0.18, 0, 0.3, d + 0.36],
      [-w / 2 - 0.18, 0, 0.3, d + 0.36],
    ]) {
      box("#a3966d", x + dx, 0.09, z + dz, ww, 0.18, dd);
      box("#879666", x + dx, 0.184, z + dz, ww * 0.9, 0.022, dd * 0.62);
    }
    // 水田浅浅一层活水，水光条纹随畦向铺开。
    box("#5d958d", x, 0.064, z, w, 0.055, d);
    for (let i = 0; i < 7; i++) {
      const u = ((i * 0.412 + seed * 0.071) % 0.84) - 0.42;
      const v = ((i * 0.283 + seed * 0.139) % 0.76) - 0.38;
      box(
        i % 2 ? "#b5d5c6" : "#9dc6b6",
        x + u * w,
        waterTop + 0.002,
        z + v * d,
        0.45 + (i % 3) * 0.24,
        0.008,
        0.035,
        i * 0.19,
      );
    }
    // 一撮撮秧苗：行列间距略有错落，叶色有深浅。
    let row = 0;
    for (let pz = z - d / 2 + 0.34; pz <= z + d / 2 - 0.28; pz += 0.56, row++) {
      let col = 0;
      for (
        let px = x - w / 2 + 0.32;
        px <= x + w / 2 - 0.27;
        px += 0.58, col++
      ) {
        const n = row * 17 + col * 11 + seed;
        const tx = px + Math.sin(n * 1.31) * 0.065;
        const tz = pz + Math.sin(n * 1.93) * 0.052;
        const h = 0.13 + Math.sin(n * 2.11) * 0.035 + 0.035;
        cone(
          n % 3 === 0 ? "#8bae63" : n % 3 === 1 ? "#6d9c54" : "#79a85a",
          tx,
          waterTop + h / 2,
          tz,
          0.083,
          h,
          0.012,
        );
        if ((row + col + seed) % 3 === 0) {
          cone(
            "#99b96e",
            tx + 0.065,
            waterTop + h * 0.3,
            tz + 0.035,
            0.055,
            h * 0.62,
            0.01,
          );
        }
      }
    }
    const paddy = flush(scene);
    paddy.userData.feature = "linjiang-paddy";
  }
  addScarecrow(scene, 59.2, 37.5, 0.16);
}

function addFishDryingRack(scene, x, z, angle = 0) {
  for (const s of [-1, 1]) {
    box("#6e4d35", s * 0.96, 1.25, 0, 0.075, 2.5, 0.075);
    box("#6e4d35", s * 0.96, 0.1, 0.24, 0.1, 0.2, 0.22);
  }
  box("#7d593d", 0, 2.47, 0, 2.1, 0.075, 0.075);
  box("#7d593d", 0, 1.84, 0, 2.08, 0.055, 0.055);
  for (let i = 0; i < 7; i++) {
    const px = -0.84 + i * 0.28;
    box("#d5c79b", px, 2.31, 0.035, 0.014, 0.26, 0.014);
    box(
      i % 3 === 0 ? "#c7d4cc" : i % 3 === 1 ? "#aab9ad" : "#dfc99f",
      px,
      2.0,
      0.045,
      0.13,
      0.37 + (i % 2) * 0.06,
      0.042,
    );
    box("#c99a62", px, 1.76, 0.045, 0.075, 0.1, 0.038);
    box("#e2d1a7", px - 0.04, 2.2, 0.045, 0.03, 0.035, 0.015);
  }
  const m = flush(scene, x, 0.02, z);
  m.rotation.y = angle;
  m.userData.feature = "fish-drying-rack";
  return m;
}

function addFishingNetRack(scene, x, z, angle = 0) {
  const g = new T.Group();
  g.position.set(x, 0.02, z);
  g.rotation.y = angle;
  scene.add(g);
  for (const s of [-1, 1]) box("#705037", s * 0.92, 0.84, 0, 0.07, 1.68, 0.07);
  box("#7e593c", 0, 1.67, 0, 1.98, 0.055, 0.055);
  box("#7e593c", 0, 0.1, 0, 1.98, 0.055, 0.055);
  for (const s of [-1, 1])
    box("#715038", s * 0.92, 0.08, 0.35, 0.09, 0.16, 0.45);
  const back = flush(g);
  back.userData.feature = "fishing-net";
  const net = new T.Mesh(
    new T.PlaneGeometry(1.75, 1.38, 8, 5),
    new T.MeshBasicMaterial({
      color: 0x39554e,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  net.position.set(0, 0.86, 0.035);
  net.rotation.x = -0.1;
  g.add(net);
  for (const [cy, color] of [
    [0.23, "#bd8c52"],
    [1.48, "#d7c28d"],
  ]) {
    for (const cx of [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78]) {
      const float = new T.Mesh(
        new T.SphereGeometry(1, 6, 4),
        new T.MeshStandardMaterial({ color, roughness: 0.8 }),
      );
      float.scale.set(0.055, 0.04, 0.05);
      float.position.set(cx, cy, 0.045);
      float.castShadow = true;
      g.add(float);
    }
  }
  return g;
}

function addFishBasket(scene, x, z, size = 1, fish = true) {
  const g = new T.Group();
  g.position.set(x, 0.02, z);
  scene.add(g);
  const r = 0.25 * size;
  cone("#bc955b", 0, 0.15 * size, 0, r, 0.28 * size, r * 1.1);
  cone("#d1ad73", 0, 0.3 * size, 0, r * 1.1, 0.045 * size, r * 1.1);
  box("#6a4933", 0, 0.17 * size, r * 0.8, r * 1.2, 0.02, 0.025);
  box("#6a4933", 0, 0.17 * size, -r * 0.8, r * 1.2, 0.02, 0.025);
  if (fish) {
    box(
      "#a9c1be",
      0.03,
      0.35 * size,
      0,
      0.15 * size,
      0.12 * size,
      0.08 * size,
      0.4,
    );
    box(
      "#c3d5cb",
      -0.08 * size,
      0.36 * size,
      0.05 * size,
      0.11 * size,
      0.08 * size,
      0.06 * size,
      -0.35,
    );
  }
  const m = flush(g);
  m.userData.feature = "fish-basket";
  return g;
}

function addFishingJetty(scene, x, z) {
  for (let i = 0; i < 8; i++)
    box(
      i % 2 ? "#9f6e45" : "#8c603c",
      -1.26 + i * 0.36,
      0.095,
      0,
      0.32,
      0.085,
      1.2,
    );
  for (const px of [-1.72, -0.5, 0.84])
    for (const pz of [-0.46, 0.46])
      box("#5b3d2a", px, 0.13, pz, 0.09, 0.64, 0.09);
  for (const pz of [-0.53, 0.53])
    box("#725038", 0.12, 0.42, pz, 2.65, 0.055, 0.055);
  const g = flush(scene, x, 0.02, z);
  g.userData.feature = "fishing-jetty";
  return g;
}

function buildLinjiangFisheryProps(scene) {
  addFishDryingRack(scene, 56.1, 22.18);
  addFishDryingRack(scene, 63.0, 22.18);
  addFishDryingRack(scene, 111.5, 26.5, -0.06);
  addFishingNetRack(scene, 59.55, 22.16, 0);
  addFishingJetty(scene, 117.55, 32.4);
  for (const [x, z, size, fish] of [
    [54.3, 17.2, 0.95, true],
    [56.8, 17.35, 0.8, true],
    [62.0, 17.25, 0.88, true],
    [64.4, 17.3, 0.78, false],
    [58.0, 21.85, 0.72, false],
    [65.25, 21.92, 0.9, true],
    [117.7, 31.68, 0.9, true],
    [116.8, 33.05, 0.72, false],
  ])
    addFishBasket(scene, x, z, size, fish);
}

export function linjiangLandscape(scene) {
  box("#a4b780", 92, -0.55, -2, 150, 1, 150);
  waterBand(scene, 17, 167, 0x4f95a4);
  flush(scene);

  road(scene, 45, 16, 132, 16, 2.2);
  road(scene, 86, 8.6, 86, 24.8, 2.0);
  road(scene, 82.1, 8.35, 82.1, 16, 1.7);
  road(scene, 101, 8.35, 101, 16, 1.7);
  road(scene, 86, 24.8, 84.4, 26.1, 1.4);
  road(scene, 59, 16, 59, 25.2, 1.6);
  road(scene, 121, 16, 121, 25, 1.6);
  flush(scene);

  const houses = [
    [73.6, 13.2, 3.4, 2.0, 1, 0.03],
    [93.0, 13.2, 3.4, 2.0, 1, -0.02],
    [106.2, 13.2, 3.4, 2.0, 2, 0.03],
    [112.0, 13.2, 2.4, 2.0, 1, 0],
    [73.8, 20.0, 3.4, 2.0, 1, 0.03],
    [79.9, 20.1, 3.0, 2.0, 1, -0.03],
    [89.8, 22.2, 3.2, 2.0, 1, -0.02],
    [95.8, 21.0, 4.0, 2.6, 2, 0, true], // 听潮楼
    [102.4, 22.0, 3.1, 2.0, 1, 0.03],
    [105.9, 19.9, 3.4, 2.0, 1, 0.02],
    // 西边的临江渔市与东边的湖东里：把街市向外再拉长两段。
    [53.8, 13.1, 3.4, 2.0, 1, 0.02],
    [60.8, 13.2, 3.6, 2.0, 2, -0.02],
    [54.8, 20.1, 3.2, 2.0, 1, 0.03],
    [61.5, 20.1, 3.1, 2.0, 1, -0.03],
    [118.6, 13.1, 3.6, 2.0, 2, -0.02],
    [125.3, 13.2, 3.4, 2.0, 1, 0.03],
    [118.9, 20.1, 3.2, 2.0, 1, 0.03],
    [125.5, 20.0, 3.4, 2.0, 1, -0.03],
  ];
  const accents = ["#2e6a70", "#b44732", "#3c5878", "#ae7e3d"];
  houses.forEach(([x, z, w, d, floors, angle, tower], i) => {
    if (tower) return waterTower(scene, x, z, w, d, angle || 0);
    waterHouse(scene, x, z, w, d, floors, angle || 0, {
      accent: accents[i % accents.length],
      balcony: floors > 1,
      awning: i !== 2 && i !== 6,
    });
  });
  // 水乡码头：木栈与灯笼。
  for (let i = 0; i < 6; i++)
    box("#9b6a3d", 86 - 1.6, 0.05 + i * 0.02, 20.2 + i * 1.25, 0.18, 0.1, 1.22);
  for (const x of [84.3, 87.7]) {
    box("#5c3c2a", x, 0.9, 25.4, 0.08, 1.8, 0.08);
    lantern(x, 1.82, 25.4);
  }
  flush(scene);
  // 临江渔市、湖东里的沿街摊棚与晒鱼架。
  for (const [x, z, color] of [
    [55.6, 18.15, "#2e6a70"],
    [63.4, 18.15, "#b44732"],
    [59.5, 18.15, "#b66a3f"],
    [117.2, 18.15, "#ae7e3d"],
    [123.8, 18.15, "#2e6a70"],
    [120.5, 18.15, "#3d6b86"],
  ]) {
    for (const s of [-1, 1])
      box("#5d3d2a", x + s * 0.78, 0.85, z, 0.065, 1.7, 0.065);
    box(color, x, 1.68, z, 1.9, 0.08, 0.86);
    box("#f1d79d", x, 1.73, z, 1.5, 0.025, 0.16);
    box("#755038", x, 0.53, z, 1.45, 0.11, 0.5);
    box("#5d3d2a", x - 0.55, 0.28, z, 0.07, 0.5, 0.07);
    box("#5d3d2a", x + 0.55, 0.28, z, 0.07, 0.5, 0.07);
    for (let i = 0; i < 3; i++)
      box(
        i % 2 ? "#c9d6cf" : "#dfd3ac",
        x - 0.4 + i * 0.36,
        0.63,
        z,
        0.23,
        0.14,
        0.3,
      );
    lantern(x + 0.78, 1.58, z);
  }
  flush(scene);
  for (const [x, z, color] of [
    [72.5, 15.0, "#a2412d"],
    [99.5, 16.9, "#2f6b6e"],
  ]) {
    box("#563b2b", x, 1.4, z, 0.07, 2.7, 0.07);
    box(color, x + 0.42, 2.26, z, 0.74, 0.88, 0.04);
  }
  flush(scene);
  buildLinjiangWaterTown(scene);
  buildLinjiangLake(scene);
  for (const [x, z, r, h] of ljPeaks) peak(scene, x, z, r, h);
  flush(scene);
  for (const [x, z, h] of ljPines) pine(scene, x, z, h);
  flush(scene);
  styledArch(scene, { x: 69.8, z: 16, span: 5.4, style: "water" });
  styledArch(scene, { x: 128.2, z: 16, span: 5.2, style: "water" });
  buildLinjiangPaddies(scene);
  buildLinjiangFisheryProps(scene);
}
