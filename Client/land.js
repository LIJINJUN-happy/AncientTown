import { districts } from "./districts.js";
import { outskirts } from "./outskirts.js";
import { hinterland } from "./hinterland.js";
import { crossings, WOOD_BRIDGE_ARCH, woodBridgeDeckY } from "./worldmap.js";
import {
  box,
  cone,
  rock,
  house,
  rand,
  flush,
  lantern,
  withModelSeed,
} from "./models.js";
import { buildUpgrades } from "./upgrades.js";
export const spots = [
  [-10, 1, -2],
  [4, 4, -1],
  [10, 2, -6],
  [-4, 7.35, -5],
  [5, 1, 6],
  [-6, 2, 9],
  ...districts.map((d) => d.at),
];
export function landscape(scene, levels) {
  for (const s of [-1, 1]) {
    box("#a4b780", 0, -0.55, 4 + s * 80, 300, 1, 154);
    box("#928872", 0, -0.56, 4 + s * 3.1, 300, 1.05, 0.34);
    box("#dad0af", 0, -0.038, 4 + s * 3.92, 88, 0.045, 1.64);
    for (let i = -45; i <= 45; i++)
      box(
        i % 3 ? "#c7bd9c" : "#aca98b",
        i,
        0.012,
        4 + s * 3,
        0.976,
        0.16,
        0.35,
      );
    for (let j = 0; j < 170; j++) {
      const x = rand() * 62 - 31,
        z = 4 + s * (3.3 + rand() * 19);
      rock("#b8cf69", x, -0.045, z, 0.14, 0.1, 0.18);
    }
  }
  box("#dad0af", 0, -0.025, -11, 2, 0.04, 22);
  box("#dad0af", 0, -0.025, 14, 2, 0.04, 13);
  box("#dad0af", 0, -0.025, -4, 44, 0.04, 1.3);
  flush(scene);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      let x = -12 + i * 2.23,
        z = -2.85 + j * 2;
      box("#947039", x, 0.06, z, 2.19, 0.18, 1.94);
      for (let k = -4; k <= 4; k++) {
        box(j ? "#f6c04d" : "#e4d65b", x, 0.21, z + k * 0.2, 1.99, 0.23, 0.145);
        for (let u = -5; u <= 5; u++)
          cone(
            (u + k) % 3 ? "#cf9c34" : "#f6d467",
            x + u * 0.17,
            0.37,
            z + k * 0.2,
            0.067,
            0.12 + rand() * 0.17,
            0.034,
          );
      }
    }
  const crops = flush(scene);
  // The two abutments survive the flood. Only the middle span is rebuilt.
  const span = [];
  for (let i = -12; i <= 12; i++) {
    let z = 4 + i * 0.3,
      y = 1.05 * (1 - (i / 12) ** 2);
    box("#e2d6bb", 0, y - 0.135, z, 1.9, 0.3, 0.32);
    for (let s of [-1, 1]) {
      box("#a43e23", s * 0.88, y + 0.37, z, 0.1, 0.09, 0.35);
      box("#923c24", s * 0.91, y - 0.18, z, 0.18, 0.35, 0.34);
      if (i % 3 === 0) {
        box("#ae4325", s * 0.88, y + 0.16, z, 0.13, 0.65, 0.13);
        cone("#ffbb4d", s * 0.88, y + 0.53, z, 0.11, 0.13);
      }
    }
    if (i === -6 || i === 5 || i === 12) span.push(flush(scene));
  }
  // 四座跨河木桥从平板改成拱桥：桥板、桥帮与扶栏都沿 woodBridgeDeckY 起拱，
  // 中段不再向水里打桩，游船可从桥洞下穿过。步行的 ground(x,z) 也读同一条弧线。
  const bridgeSteps = 25;
  const bridgeDepth = 7 / bridgeSteps;
  for (const x of crossings.flatMap((c) => [-c, c])) {
    for (let i = 0; i < bridgeSteps; i++) {
      const z = 0.5 + (i + 0.5) * bridgeDepth;
      const top = woodBridgeDeckY(z);
      box(
        i % 2 ? "#9a6840" : "#8d5d38",
        x,
        top - WOOD_BRIDGE_ARCH.deckThickness / 2,
        z,
        1.72,
        WOOD_BRIDGE_ARCH.deckThickness,
        bridgeDepth + 0.012,
      );
      for (const s of [-1, 1]) {
        box(
          "#6a3d26",
          x + s * 0.78,
          top - 0.065,
          z,
          0.14,
          0.21,
          bridgeDepth + 0.012,
        );
        box(
          "#a86c42",
          x + s * 0.8,
          top + 0.59,
          z,
          0.075,
          0.075,
          bridgeDepth + 0.012,
        );
        box(
          "#7e4a2c",
          x + s * 0.8,
          top + 0.27,
          z,
          0.055,
          0.055,
          bridgeDepth + 0.012,
        );
      }
    }
    // 随桥面起伏的立柱和柱帽。
    for (let i = 0; i <= 8; i++) {
      const z = 0.85 + i * 0.7875;
      const top = woodBridgeDeckY(z);
      for (const s of [-1, 1]) {
        box("#643720", x + s * 0.8, top + 0.34, z, 0.1, 0.7, 0.1);
        box("#b98354", x + s * 0.8, top + 0.7, z, 0.14, 0.055, 0.14);
      }
    }
    // 桥头的石砌桥墩只落在两岸，不挡桥洞。
    for (const z of [0.5, 7.5]) {
      box("#807768", x, 0.13, z, 1.9, 0.3, 0.42);
      box("#a39782", x, 0.3, z, 1.98, 0.055, 0.48);
    }
  }
  for (let i = 0; i < 12; i++)
    box("#ab7244", 4 + i * 0.23, 0.07, 6, 0.215, 0.15, 2.6);
  for (let x of [4, 6.5]) {
    cone("#77432c", x, 0.14, 5, 0.095, 1.35, 0.095);
    lantern(x, 0.98, 5);
  }
  for (let x of [-6.32, -2, 2, 8, 11]) {
    box("#833b24", x, 0.85, 0.73, 0.07, 1.76, 0.07);
    box("#833b24", x, 1.72, 0.73, 0.72, 0.07, 0.07);
    lantern(x + 0.28, 1.51, 0.73);
  }
  // Riverside tea and fruit stalls
  flush(scene);
  for (const [x, z, color] of [
    [2.45, 0.43, "#ad4126"],
    [5.7, 0.45, "#327272"],
    [10, 0.35, "#b44a2f"],
    [-4.9, 0.32, "#d19b43"],
    [-10, 7.48, "#488078"],
    [7.3, 7.5, "#b6412b"],
  ]) {
    cone("#634628", x, 0.73, z, 0.035, 1.5, 0.035);
    cone(color, x, 1.48, z, 0.83, 0.37, 0.086);
    cone("#ffd076", x, 1.72, z, 0.06, 0.14, 0.04);
    for (let j = 0; j < 8; j++) {
      let a = (j * Math.PI) / 4;
      cone(
        "#f0da95",
        x + 0.815 * Math.sin(a),
        1.3,
        z + 0.815 * Math.cos(a),
        0.03,
        0.07,
        0.03,
      );
    }
    box("#824826", x, 0.26, z, 1.27, 0.44, 0.59);
    box("#c58b50", x, 0.51, z, 1.38, 0.085, 0.67);
    for (let k = -1; k <= 1; k++) {
      cone("#985b31", x + k * 0.41, 0.605, z, 0.15, 0.14, 0.205);
      for (let j = 0; j < 5; j++)
        rock(
          ["#de552f", "#ffb023", "#9aaf4a"][k + 1],
          x + k * 0.41 + Math.sin(j * 2) * 0.104,
          0.69 + j * 0.018,
          z + Math.cos(j * 2) * 0.1,
          0.09,
        );
    }
  }
  const stalls = flush(scene);
  for (const [x, z] of [
    [-7.4, 0.8],
    [-11, 0.85],
    [3.4, 7.15],
    [6.8, 7.18],
    [8, 1],
    [11.8, 1],
    [-5.6, 7.25],
  ])
    for (let i = 0; i < 5; i++) {
      let u = x + 0.35 * (i % 3),
        v = z + (i > 2 ? 0.29 : 0);
      cone("#845333", u, 0.23, v, 0.14, 0.45, 0.18);
      cone("#d5ad69", u, 0.39, v, 0.186, 0.05, 0.186);
      cone("#574127", u, 0.46, v, 0.12, 0.03, 0.12);
    }
  flush(scene);
  const buildings = [
    [-4, -5, 3, 3, 5, 0, true],
    [4, -1.65, 3.6, 2, 2],
    [10, -6],
    [-6, 10, 3.5, 2, 1, 3.14],
    [-4, -1.48, 2.6, 1.7],
    [4, -6.4, 3, 2, 1, 0.24],
    [9, -2, 2.6, 1.9, 1, -0.2],
    [-10, -6.4, 3.2, 2, 2],
    [4, 10, 3.1, 2, 1, 3.14],
  ];
  // 北街每户只隔 4.3，保留轻微错落，避免相邻翘角交叉。
  for (let i = -4; i <= 4; i++)
    buildings.push(
      [i * 4.3, -10 - rand(), 3, 2, i % 3 ? 1 : 2, rand() * 0.08 - 0.04],
      [i * 4.3, 14, 3, 2, 1, 3.1],
    );
  for (const args of buildings) house(scene, ...args);
  outskirts(scene);
  hinterland(scene);
  // 种树前先建齐各级屋檐，避免修缮时树木需要挪位。未解锁的层仍然隐藏。
  const upgrade = withModelSeed(193, () =>
    buildUpgrades(scene, {
      spotX: (i) => spots[i][0],
      spotZ: (i) => spots[i][2],
      levels,
    }),
  );
  return { crops, bridge: span[1], stalls, upgrade };
}
export function boat(scene) {
  box("#754123", 0, 0, 0, 2.6, 0.24, 0.86);
  for (let s of [-1, 1]) {
    box("#9c592e", 0, 0.16, s * 0.42, 2.83, 0.2, 0.08);
    box("#64331f", s * 1.33, 0.1, 0, 0.29, 0.31, 0.78);
    box("#d69042", s * 0.52, 0.44, 0, 0.07, 0.6, 0.8);
  }
  for (let k = 0; k <= 14; k++) {
    const a = (k * Math.PI) / 14;
    const z = 0.47 * Math.cos(a),
      y = 0.39 + 0.54 * Math.sin(a);
    box(k % 2 ? "#414749" : "#343a3b", 0, y, z, 1.51, 0.14, 0.145);
    for (const x of [-0.73, -0.34, 0.34, 0.73])
      box("#aa8654", x, y + 0.025, z * 1.055, 0.034, 0.147, 0.157);
  }
  cone("#295058", -1, 0.45, 0, 0.135, 0.51, 0.08);
  rock("#c89868", -1, 0.8, 0, 0.12);
  cone("#d6a73e", -1, 0.94, 0, 0.27, 0.16);
  box("#563520", -1, 0.55, 0.3, 1.68, 0.05, 0.05, -0.48);
  lantern(0.71, 0.52, 0.36);
  return flush(scene);
}
