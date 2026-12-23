import { box, cone, rock, house, flush, lantern } from "./models.js";
import { arches } from "./worldmap.js";
import { styledArch } from "./architecture.js";
import { road, plaza, pine, peak } from "./scenery.js";
import { buildYunxiExpansion } from "./yunxi-expansion.js";

// 云溪镇扩容：北衙街 + 云溪县衙、南市新街与两排民居。
// 青岚镇、临江镇与苍梧山、落星湖已搬到各自的独立页面（townpages.js / qinglan.html / linjiang.html），
// 不再出现在云溪这张地图里。

const WALL = "#e8dfcd",
  WALL_CAP = "#566a68",
  STONE_DARK = "#8c8372";

function wall(scene, x, z, w, d, h = 1.55) {
  box(WALL, x, h / 2 + 0.22, z, w, h, d);
  box(STONE_DARK, x, 0.21, z, w + 0.08, 0.42, d + 0.08);
  box(WALL_CAP, x, h + 0.3, z, w + 0.18, 0.16, d + 0.18);
  box(WALL_CAP, x, h + 0.41, z, w + 0.1, 0.07, d + 0.1);
}
function houseRow(scene, list) {
  for (const [x, z, w, d, floors, angle, tower] of list)
    house(scene, x, z, w, d, floors, angle || 0, !!tower);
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
  house(scene, -6.6, -42.1, 2.0, 2.35, 1);
  house(scene, 6.6, -42.1, 2.0, 2.35, 1);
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

// 云溪自己的边界群山：把镜头圈在这张 124×110 的镇图上，不再包含邻镇。
const yunxiPeaks = [
  [-56, -70, 7, 17],
  [-42, -69, 8, 20],
  [-27, -70, 7, 18],
  [-12, -70, 6, 15],
  [4, -71, 8, 20],
  [20, -70, 6, 14],
  [35, -70, 8, 18],
  [50, -69, 7, 16],
  [58, -70, 5, 12],
  // 南市百业坊是朝南看的，南面不再竖一排挡镜头的近山；改成从西南、东南两翼收住地图。
  [-80, 55, 6, 16],
  [-82, 70, 7, 18],
  [-78, 85, 8, 19],
  [-72, 98, 6, 15],
  [80, 55, 6, 16],
  [82, 70, 7, 18],
  [78, 85, 8, 19],
  [72, 98, 6, 15],
  [-72, -48, 8, 20],
  [-72, -28, 7, 18],
  [-72, -8, 6, 15],
  [-72, 14, 8, 19],
  [-72, 35, 7, 17],
  [-72, 48, 5, 12],
  [72, -48, 8, 20],
  [72, -28, 7, 18],
  [72, -8, 6, 15],
  [72, 14, 8, 18],
  [72, 35, 7, 17],
  [72, 48, 5, 13],
];
const yunxiPines = [
  [-50, 39, 4.8],
  [50, 39, 4.9],
  [-49, 47, 4.8],
  [52, 47, 5],
  [-21, 68, 4.7],
  [2, 68.2, 4.6],
  [20, 69, 4.8],
  [-45, 69, 4.7],
  [-16, -41, 5.3],
  [-16, -47.5, 5],
  [16, -41, 5.3],
  [16, -47.5, 5],
  [-20, -35, 4.8],
  [20, -35, 4.8],
  [-55, -22, 5],
  [-56, -10, 4.8],
  [-55, 9, 5],
  [-56, 22, 5],
  [-54, 34, 4.8],
  [55, -22, 5],
  [56, -10, 4.8],
  [55, 9, 5],
  [56, 22, 5],
  [54, 34, 4.8],
  [-32, -41, 5.6],
  [32, -41, 5.6],
  [-47, 31, 5],
  [47, 31, 4.9],
];

function buildBackdrop(scene) {
  for (const [x, z, r, h] of yunxiPeaks) peak(scene, x, z, r, h);
  flush(scene);
  for (const [x, z, h] of yunxiPines) pine(scene, x, z, h);
  flush(scene);
}

// 云溪城郊两侧的野花、草丛。
function buildMeadow(scene) {
  for (let i = 0; i < 100; i++) {
    const west = i % 2 === 0,
      x = west ? -45 - ((i * 17) % 14) : 46 + ((i * 13) % 14),
      z = -32 + ((i * 53) % 76);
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
  buildYunxiExpansion(scene);
  buildBackdrop(scene);
  for (const arch of arches) styledArch(scene, arch);
  buildMeadow(scene);
}
