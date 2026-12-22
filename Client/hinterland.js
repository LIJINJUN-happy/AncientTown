import * as T from "three";
import { box, cone, rock, house, flush, lantern } from "./models.js";
import { arches, lake } from "./worldmap.js";

const STONE = "#cfc5aa",
  STONE_ALT = "#bfb498",
  STONE_DARK = "#8c8372",
  WALL = "#e8dfcd",
  WALL_CAP = "#566a68",
  CEDAR = "#7a4c31";

// 石铺路/广场。只是地表贴片，不参与道路碰撞；走过的仍是可通行的平地。
function road(scene, x1, z1, x2, z2, w = 2.2) {
  const dx = x2 - x1,
    dz = z2 - z1,
    len = Math.hypot(dx, dz),
    a = Math.atan2(dx, dz),
    n = Math.max(1, Math.ceil(len / 1.15));
  for (let i = 0; i < n; i++) {
    box(
      i % 2 ? STONE_ALT : STONE,
      x1 + (dx * (i + 0.5)) / n,
      -0.004,
      z1 + (dz * (i + 0.5)) / n,
      w,
      0.024,
      len / n + 0.025,
      a,
    );
  }
}
function plaza(scene, x, z, w, d) {
  const cols = Math.max(1, Math.round(w / 1.15)),
    rows = Math.max(1, Math.round(d / 1.05));
  box(STONE_DARK, x, -0.017, z, w + 0.22, 0.022, d + 0.22);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      box(
        (i + j) % 2 ? STONE_ALT : STONE,
        x - w / 2 + (i + 0.5) * (w / cols),
        0.002,
        z - d / 2 + (j + 0.5) * (d / rows),
        w / cols - 0.045,
        0.02,
        d / rows - 0.045,
      );
}
function wall(scene, x, z, w, d, h = 1.55) {
  box(WALL, x, h / 2 + 0.22, z, w, h, d);
  box(STONE_DARK, x, 0.21, z, w + 0.08, 0.42, d + 0.08);
  box(WALL_CAP, x, h + 0.3, z, w + 0.18, 0.16, d + 0.18);
  box(WALL_CAP, x, h + 0.41, z, w + 0.1, 0.07, d + 0.1);
}
function pine(scene, x, z, h = 5) {
  box("#63462f", x, h * 0.27, z, h * 0.05, h * 0.54, h * 0.05);
  for (let j = 0; j < 4; j++)
    cone(
      j % 2 ? "#456c5e" : "#527a66",
      x,
      h * 0.55 + j * h * 0.105,
      z,
      h * (0.215 - j * 0.045),
      h * 0.22,
      0.012,
    );
}
function peak(scene, x, z, r, h) {
  rock("#526f62", x, h * 0.24, z, r, h * 0.52, r * 0.88);
  rock(
    "#688575",
    x + r * 0.26,
    h * 0.46,
    z - r * 0.16,
    r * 0.63,
    h * 0.42,
    r * 0.58,
  );
  rock(
    "#7d9888",
    x + r * 0.08,
    h * 0.64,
    z - r * 0.24,
    r * 0.37,
    h * 0.34,
    r * 0.34,
  );
  rock(
    "#d4ded3",
    x + r * 0.11,
    h * 0.79,
    z - r * 0.2,
    r * 0.21,
    h * 0.21,
    r * 0.21,
  );
}
function houseRow(scene, list) {
  for (const [x, z, w, d, floors, angle, tower] of list)
    house(scene, x, z, w, d, floors, angle || 0, !!tower);
}

function buildArches(scene) {
  for (const a of arches) {
    for (const s of [-1, 1]) {
      const x = a.x + (s * a.span) / 2;
      box("#958b77", x, 0.08, a.z, 0.58, 0.3, 0.62);
      box("#9e432c", x, 1.34, a.z, 0.19, 2.5, 0.19);
      box("#6f3326", x, 2.58, a.z, 0.46, 0.12, 0.46);
    }
    box("#713727", a.x, 2.42, a.z, a.span + 0.6, 0.17, 0.25);
    box("#9d422b", a.x, 2.85, a.z, a.span + 0.35, 0.2, 0.32);
    box("#5b6c69", a.x, 3.08, a.z, a.span + 1.08, 0.13, 0.65);
    for (const s of [-1, 1])
      box("#7c8d87", a.x + s * (a.span / 2 + 0.5), 3.17, a.z, 0.34, 0.12, 0.78);
    lantern(a.x, 2.35, a.z + 0.04);
  }
  flush(scene);
}

function buildYamen(scene) {
  // 北衙街与县衙广场。
  road(scene, 0, -28.8, 0, -33.0, 2.4);
  plaza(scene, 0, -34.25, 9.4, 2.85);
  flush(scene);
  // 院墙、仪门、旗杆、石狮与鸣冤鼓。
  for (const [x, z, w, d] of [
    [-9.3, -42.65, 0.36, 11.5],
    [9.3, -42.65, 0.36, 11.5],
    [0, -48.35, 18.97, 0.36],
    [-6.5, -37.0, 5.65, 0.36],
    [6.5, -37.0, 5.65, 0.36],
  ])
    wall(scene, x, z, w, d, 1.62);
  for (const s of [-1, 1]) {
    box("#5e3d2b", s * 5.25, 2.1, -34.8, 0.07, 3.9, 0.07);
    box(
      s < 0 ? "#2f6370" : "#9d3c2b",
      s * 5.25 + 0.28,
      3.25,
      -34.8,
      0.52,
      1.2,
      0.03,
    );
    // 石狮一对。
    box("#9e9989", s * 2.75, 0.16, -34.8, 0.48, 0.3, 0.6);
    rock("#c0bbaa", s * 2.75, 0.49, -34.8, 0.21, 0.35, 0.28);
    rock("#c0bbaa", s * 2.75, 0.71, -34.88, 0.13, 0.18, 0.17);
  }
  // 衙前鸣冤鼓。
  box("#65402b", -4.5, 0.32, -34.55, 0.72, 0.56, 0.5);
  cone("#b33f2c", -4.5, 0.82, -34.55, 0.34, 0.52, 0.34);
  cone("#d2a15a", -4.5, 1.09, -34.55, 0.35, 0.04, 0.35);
  flush(scene);
  // 正门、正堂、两侧厢房与衙前两宅。
  house(scene, 0, -37.15, 6.4, 1.9, 1);
  house(scene, 0, -44.7, 8.6, 2.9, 2);
  house(scene, -6.35, -42.1, 2.0, 2.35, 1);
  house(scene, 6.35, -42.1, 2.0, 2.35, 1);
  house(scene, -15.2, -31.6, 3.6, 2.1, 1, 0.04);
  house(scene, 15.2, -31.6, 3.6, 2.1, 1, -0.04);
  // 大门两侧各挂一盏县衙官灯。
  lantern(-3.9, 2.2, -36.14);
  lantern(3.9, 2.2, -36.14);
  flush(scene);
}

function buildSouthTown(scene) {
  road(scene, -49, 34.6, 48, 34.6, 2.4);
  for (const x of [-26, 0, 26]) road(scene, x, 31.7, x, 34.6, 1.6);
  flush(scene);
  houseRow(scene, [
    [-42.5, 37.9, 4.2, 2.1, 1, 0.03],
    [-31.5, 37.7, 4.4, 2.0, 2, -0.02],
    [-20.5, 37.9, 4.0, 2.1, 1, 0.04],
    [-9.7, 37.7, 4.3, 2.0, 1, -0.03],
    [1.2, 37.9, 4.4, 2.1, 2, 0.02],
    [12.0, 37.7, 3.9, 2.0, 1, -0.04],
    [22.8, 37.9, 4.5, 2.1, 1, 0.03],
    [33.6, 37.8, 4.0, 2.0, 2, -0.03],
    [43.8, 37.9, 4.0, 2.1, 1, 0.04],
    [-36.5, 45.6, 4.1, 2.1, 1, -0.03],
    [-20.2, 45.8, 4.4, 2.0, 2, 0.02],
    [-2.6, 45.7, 4.2, 2.1, 1, 0.04],
    [15.0, 45.8, 4.2, 2.0, 1, -0.02],
    [32.0, 45.6, 4.4, 2.1, 2, 0.03],
    [43.0, 45.8, 3.6, 2.0, 1, -0.04],
  ]);
  for (const x of [-37, -14, 10, 34, 45])
    for (const z of [35.35, 39.65]) {
      box("#5d422f", x, 1.4, z, 0.07, 2.7, 0.07);
      lantern(x + 0.26, 2.56, z);
    }
  flush(scene);
}

function buildQinglan(scene) {
  road(scene, -107, -16, -64.5, -16, 2.2);
  road(scene, -86, -34.6, -86, -4.6, 2.2);
  road(scene, -86, -34.8, -86, -37.2, 1.8);
  road(scene, -86, -37.2, -99.4, -37.2, 1.6);
  road(scene, -86, -8.2, -82.1, -8.2, 1.2);
  road(scene, -82.1, -8.2, -82.1, -0.15, 1.3);
  road(scene, -86, -4.6, -86, -0.15, 1.2);
  flush(scene);
  houseRow(scene, [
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
  ]);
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
}

function buildLinjiang(scene) {
  road(scene, 68.4, 16, 113, 16, 2.2);
  road(scene, 86, 8.6, 86, 24.8, 2.0);
  road(scene, 82.1, 8.35, 82.1, 16, 1.7);
  road(scene, 101, 8.35, 101, 16, 1.7);
  road(scene, 86, 24.8, 84.4, 26.1, 1.4);
  flush(scene);
  houseRow(scene, [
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
  ]);
  // 水乡码头：木栈与灯笼。
  for (let i = 0; i < 6; i++)
    box("#9b6a3d", 86 - 1.6, 0.05 + i * 0.02, 20.2 + i * 1.25, 0.18, 0.1, 1.22);
  for (const x of [84.3, 87.7]) lantern(x, 1.38, 25.4);
  flush(scene);
  // 临江渡口与听潮楼前挂起酒旗。
  for (const [x, z, color] of [
    [72.5, 15.0, "#a2412d"],
    [99.5, 16.9, "#2f6b6e"],
  ]) {
    box("#563b2b", x, 1.4, z, 0.07, 2.7, 0.07);
    box(color, x + 0.42, 2.26, z, 0.74, 0.88, 0.04);
  }
  flush(scene);
}

function buildLake(scene) {
  // 椭圆湖面与浅滩。几何使用标准 uv，land.test 会一并检查。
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
  // 浅水色带与涟漪，贴着水面，不影响行走。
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
  // 荷群。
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
  // 西岸芦苇、湖石与听湖小亭（在可行走范围外沿，不设碰撞）。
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
  for (const [x, z] of [[82.2, 28.0]]) {
    box("#7c3c2b", x - 0.8, 1.02, z, 0.12, 2.05, 0.12);
    box("#7c3c2b", x + 0.8, 1.02, z, 0.12, 2.05, 0.12);
    box("#7c3c2b", x, 1.02, z - 0.68, 0.12, 2.05, 0.12);
    box("#7c3c2b", x, 1.02, z + 0.68, 0.12, 2.05, 0.12);
    box("#5c6d69", x, 2.25, z, 2.32, 0.15, 2.08);
    cone("#536560", x, 2.55, z, 0.22, 0.64, 0.05);
  }
  flush(scene);
  // 舟子撑篙：湖心偏南一叶乌篷船。
  box("#6f4329", 0, 0.16, 0, 2.6, 0.22, 0.72);
  box("#8e5832", 0, 0.29, 0, 2.85, 0.1, 0.8);
  cone("#4d5553", -0.22, 0.48, 0, 0.72, 0.36, 0.56);
  box("#5e3d2a", 1.45, 0.62, 0.1, 0.05, 1.45, 0.05, -0.25);
  flush(scene, lake.x - 2.4, 0.01, lake.z + 1.2).rotation.y = -0.35;
}

const northPeaks = [
  [-109, -72, 10, 22, 0],
  [-94, -71, 8, 25, 0],
  [-80, -71, 9, 19, 0],
  [-65, -70, 7, 16, 0],
  [-52, -69, 6, 14, 0],
  [-38, -72, 8, 18, 0],
  [-22, -71, 7, 20, 0],
  [-6, -71, 6, 14, 0],
  [10, -72, 7, 17, 0],
  [26, -70, 6, 12, 0],
  [43, -71, 8, 18, 0],
  [58, -71, 10, 23, 0],
  [73, -71, 7, 16, 0],
  [88, -70, 9, 20, 0],
  [103, -71, 7, 17, 0],
  [114, -70, 6, 14, 0],
  [-96, 66, 8, 16, 1],
  [-77, 66, 9, 19, 1],
  [-54, 67, 6, 13, 1],
  [-29, 66, 8, 16, 1],
  [-4, 67, 6, 12, 1],
  [21, 66, 7, 15, 1],
  [46, 66, 6, 13, 1],
  [69, 65, 8, 16, 1],
  [91, 65, 6, 13, 1],
  [110, 64, 8, 16, 1],
  [-128, -42, 7, 18, 0],
  [-128, -20, 8, 20, 0],
  [-128, 2, 6, 15, 0],
  [-128, 22, 9, 20, 0],
  [-127, 42, 7, 16, 0],
  [-126, -60, 8, 18, 0],
  [129, -42, 7, 16, 0],
  [129, -20, 8, 19, 0],
  [130, 0, 6, 14, 0],
  [130, 22, 8, 18, 0],
  [129, 45, 8, 17, 0],
  [128, -60, 8, 18, 0],
];

const westPines = [
  [-103, -39, 5.8],
  [-92, -40, 5.2],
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
  [-16, -41, 5.3],
  [-16, -47.5, 5],
  [16, -41, 5.3],
  [16, -47.5, 5],
  [-20, -35, 4.8],
  [20, -35, 4.8],
  [-50, 39, 4.8],
  [50, 39, 4.9],
  [-49, 47, 4.8],
  [52, 47, 5],
  [-38, 50.5, 4.7],
  [10, 50.5, 4.6],
  [39, 50.4, 4.8],
  [-14, 50.3, 4.7],
  [53, 25, 5.0],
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
  [115, 26, 5.0],
  [75, 22, 4.6],
  [-59, -36, 5.4],
  [-61, 1.2, 4.7],
  [49, -30, 5.2],
  [48, -13, 5.1],
  [49, 33, 4.8],
  [-32, -41, 5.6],
  [32, -41, 5.6],
];

function buildBackdrop(scene) {
  for (const [x, z, r, h] of northPeaks) peak(scene, x, z, r, h);
  flush(scene);
  for (const [x, z, h] of westPines) pine(scene, x, z, h);
  flush(scene);
}

// 树木之外的小片野花与草丛，让三镇之间的旷野不至于空荡。
function buildMeadow(scene) {
  for (let i = 0; i < 170; i++) {
    const west = i % 2 === 0,
      x = west ? -48 - ((i * 37) % 62) : 47 + ((i * 41) % 65),
      z = -34 + ((i * 53) % 78);
    if (z > -46 && z < 12 && Math.abs(x) < 53) continue;
    rock(
      i % 4 ? "#759a62" : "#a8ad60",
      x,
      0.03,
      z,
      0.12 + (i % 3) * 0.04,
      0.11,
      0.16,
    );
    if (i % 7 === 0)
      rock("#e8ccd1", x + 0.14, 0.12, z + 0.05, 0.075, 0.08, 0.08);
  }
  flush(scene);
}

export function hinterland(scene) {
  buildYamen(scene);
  buildSouthTown(scene);
  buildQinglan(scene);
  buildLinjiang(scene);
  buildLake(scene);
  buildBackdrop(scene);
  buildArches(scene);
  buildMeadow(scene);
}
