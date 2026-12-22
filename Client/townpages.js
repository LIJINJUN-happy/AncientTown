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

function waterBand(scene, xMin, xMax) {
  box("#bcb19b", (xMin + xMax) / 2, 0.035, 0.46, xMax - xMin, 0.075, 0.56);
  box("#bcb19b", (xMin + xMax) / 2, 0.035, 7.54, xMax - xMin, 0.075, 0.56);
  const water = new T.Mesh(
    new T.PlaneGeometry(xMax - xMin, 6.46),
    new T.MeshStandardMaterial({
      color: 0x5c9986,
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
      color: 0x437f84,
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

// ── 青岚镇：石木山居、望楼、晒秋与苍梧山 ─────────────────────────────────────
const qlPeaks = [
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
const qlPines = [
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
  [-55, -24, 5.2],
  [-58, -12, 5.4],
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
  [-46.6, -27.4, 5.2],
  [-41.0, -23.8, 4.9],
  [-38.0, -18.3, 4.8],
  [-36.5, -11.0, 4.7],
  [-43.8, -2.6, 4.8],
  [-53.6, -4.6, 4.9],
  [-64.5, -4.9, 5.0],
  [-66.4, -27.4, 5.1],
  [-65.6, -11.2, 4.7],
];

export function qinglanLandscape(scene) {
  box("#a4b780", -86, -0.55, -22, 150, 1, 150);
  waterBand(scene, -161, -11);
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
    box("#8d7e62", -39.4, y, z, 6.5, 0.16, 1.64);
    box("#7f8f67", -39.4, y + 0.1, z - 0.56, 6.25, 0.05, 0.5);
    for (let i = 0; i < 7; i++)
      cone(
        k % 2 ? "#d4b55f" : "#87aa6a",
        -42.38 + i * 0.95,
        y + 0.29,
        z + 0.38,
        0.16,
        0.46,
        0.035,
      );
  }
  flush(scene);
  for (const [x, z, r, h] of qlPeaks) peak(scene, x, z, r, h);
  flush(scene);
  for (const [x, z, h] of qlPines) pine(scene, x, z, h);
  flush(scene);
  styledArch(scene, { x: -66.8, z: -16, span: 5.4, style: "mountain" });
  styledArch(scene, { x: -48.9, z: -16, span: 4.8, style: "mountain" });
  styledArch(scene, { x: -86, z: -36.1, span: 4.2, style: "mountain" });
}

// ── 临江镇：马头墙商埠、听潮楼、码头与落星湖 ──────────────────────────────────
const ljPeaks = [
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
const ljPines = [
  [53, 25, 5],
  [60, 23.5, 5.4],
  [62, 9.5, 4.8],
  [65, 25.5, 5],
  [61, 31, 5.2],
  [68, 29, 4.8],
  [53, 10, 4.8],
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
  [49.4, 13.2, 4.8],
  [49.4, 20.5, 4.9],
  [66.7, 10.2, 4.8],
  [66.9, 22.2, 4.8],
  [117.1, 24.4, 5.0],
  [130.2, 12.5, 5.0],
  [130.0, 22.5, 5.0],
  [121.1, 24.2, 4.8],
];

export function linjiangLandscape(scene) {
  box("#a4b780", 92, -0.55, -2, 150, 1, 150);
  waterBand(scene, 17, 167);
  flush(scene);

  road(scene, 48, 16, 128, 16, 2.2);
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
    [117.2, 18.15, "#ae7e3d"],
    [123.8, 18.15, "#2e6a70"],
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
  buildLinjiangLake(scene);
  for (const [x, z, r, h] of ljPeaks) peak(scene, x, z, r, h);
  flush(scene);
  for (const [x, z, h] of ljPines) pine(scene, x, z, h);
  flush(scene);
  styledArch(scene, { x: 69.8, z: 16, span: 5.4, style: "water" });
  styledArch(scene, { x: 128.2, z: 16, span: 5.2, style: "water" });
}
