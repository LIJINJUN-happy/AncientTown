// 石鼓镇三间可入屋内景的造景：盐仓、半盏茶摊、石鼓楼。
import * as T from "three";
import {
  addBox,
  addCandleStand,
  addCurio,
  addExtraKeeper,
  addExtraWalker,
  addHangingLamp,
  addPottedPlant,
  addShopCounter,
  addSphere,
  addSquareTable,
  addStools,
  addTeaPot,
  addViewWindow,
  buildExtraRoom,
  makeExtraActors,
  mat,
  qinglanPalette,
} from "./extra-room-kit.js";
import { SHIGU_INTERIORS } from "./shigu-interiors.js";

function saltPalette(overrides = {}) {
  return qinglanPalette({
    plaster: 0xe7d3ad,
    plasterShade: 0xd5bd92,
    wood: 0x765136,
    woodDark: 0x3e2c20,
    woodLight: 0xa77b51,
    woodPale: 0xc49e72,
    floor: 0x87755e,
    floorAlt: 0x917d65,
    floorDark: 0x544435,
    green: 0x5a5f42,
    greenLight: 0x7c8358,
    greenDark: 0x3d432f,
    red: 0xa64b31,
    redDark: 0x6e2f22,
    gold: 0xd4aa60,
    brass: 0xb9934f,
    ...overrides,
  });
}

function signColors() {
  return {
    sealText: "石鼓",
    background: "#543529",
    foreground: "#f3d694",
    border: "#c49a58",
  };
}

/* ───────────────────────────── 石鼓盐仓 ───────────────────────────── */
export function buildShiguSaltStoreInterior() {
  const room = SHIGU_INTERIORS.shiguSaltStore;
  const p = saltPalette();
  const { scene, camera, room: shell } = buildExtraRoom(room, p, {
    background: 0xf0deb9,
    rugColor: 0xb6a181,
    signColors: signColors(),
  });
  addViewWindow(shell, p, "lake", { x: -4.5, y: 2.76, z: -5.02, w: 3.65, h: 1.47, cols: 3, rows: 1 });
  // 后墙货架与一包包雪白的盐
  addBox(shell, p.woodDark, 2.8, 0.12, 0.5, 4.3, 1.35, -4.88);
  addBox(shell, p.woodDark, 2.8, 0.12, 0.5, 4.3, 2.02, -4.88);
  addBox(shell, p.woodDark, 2.8, 0.12, 0.5, 4.3, 2.72, -4.88);
  for (const y of [1.48, 2.15, 2.85]) {
    for (let i = 0; i < 4; i++) {
      addSphere(shell, p.paperLight, 3.1 + i * 0.66, y + 0.24, -4.78, 0.25, 0.21, 0.21, false);
      addSphere(shell, p.paper, 3.1 + i * 0.66, y + 0.43, -4.72, 0.16, 0.09, 0.15, false);
    }
  }
  // 仓里敞开堆着的大盐包：一层层码在右后方
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 3 - r; i++) {
      const sx = 4.75 + i * 0.66 + r * 0.3;
      const sy = 0.36 + r * 0.43;
      addSphere(shell, r % 2 ? p.paperLight : p.paper, sx, sy, -3.86, 0.38, 0.27, 0.3);
      addSphere(shell, p.paperLight, sx, sy + 0.23, -3.86, 0.15, 0.09, 0.14, false);
    }
  // 大秤：立柱、秤杆、两只秤盘与三只秤砣
  addBox(shell, p.woodDark, 0.2, 2.7, 0.2, -4.1, 1.42, 0.72);
  addBox(shell, p.woodDark, 0.7, 0.18, 0.7, -4.1, 0.13, 0.72);
  addBox(shell, p.woodLight, 2.9, 0.09, 0.1, -4.1, 2.63, 0.72);
  addSphere(shell, p.brass, -4.1, 2.62, 0.72, 0.14, 0.14, 0.14, false);
  for (const sx of [-5.28, -2.92]) {
    addBox(shell, p.woodDark, 0.025, 0.82, 0.025, sx, 2.2, 0.72, { shadow: false });
    addSphere(shell, p.brass, sx, 1.76, 0.72, 0.36, 0.09, 0.36, false);
    addBox(shell, p.brass, 0.62, 0.07, 0.62, sx, 1.73, 0.72);
  }
  for (let i = 0; i < 3; i++)
    addSphere(shell, mat(0x4c463d, { metalness: 0.15 }), -4.6 + i * 0.46, 1.02, 1.86, 0.15, 0.15, 0.15);
  // 柜台上：盐样碗、账册、算盘
  const counter = addShopCounter(shell, p, {
    x: 1.85,
    z: 1.86,
    w: 4.3,
    d: 1.02,
    plaque: "秤平名实",
    plaqueColors: { background: "#543529", foreground: "#efd48e" },
  });
  for (let i = 0; i < 4; i++) {
    addCurio(counter, p, 0.16 + i * 0.58, 1.1, 1.82, "bowl", 0.86, i % 3 === 0 ? p.ceramic : p.paperLight);
    addSphere(counter, p.paperLight, 0.16 + i * 0.58, 1.18, 1.82, 0.15, 0.06, 0.15, false);
  }
  addBox(counter, p.redDark, 0.82, 0.035, 0.42, 3.1, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.39, 0.024, 0.36, 2.95, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.39, 0.024, 0.36, 3.25, 1.11, 1.81);
  for (let i = 0; i < 5; i++) addSphere(counter, p.woodDark, 2.72 + i * 0.11, 1.115, 2.11, 0.035, 0.025, 0.035, false);
  addBox(shell, p.woodDark, 1.7, 1.9, 0.26, -1.0, 1.65, -5.02);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      addCurio(shell, p, -1.58 + i * 0.38, 0.86 + j * 0.54, -4.84, i === 3 && j === 1 ? "jar" : "book", 0.83, p.paperLight);
  addHangingLamp(shell, p, -3.8, 3.48, -1.25, 0.84);
  addHangingLamp(shell, p, 4.15, 3.47, -1.05, 0.86);
  addPottedPlant(shell, p, -6.2, 3.7, 0.85, p.gold);

  const owner = addExtraKeeper(scene, room, { kind: 5, scale: 0.92, x: 1.85, z: 0.55, work: "weigh", seed: 1201 });
  const helper = addExtraWalker(scene, room, { kind: 2, seed: 1202, firstDelay: 1.5, works: ["arrange", "sort", "arrange", "sort", "weigh", "sort", "arrange", "polish"] });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ───────────────────────────── 半盏茶摊 ───────────────────────────── */
export function buildShiguTeaInterior() {
  const room = SHIGU_INTERIORS.shiguTea;
  const p = saltPalette({
    plaster: 0xe9d4ac,
    plasterShade: 0xd7be93,
    floor: 0x8d765c,
    floorAlt: 0x998268,
    green: 0x6c6443,
    red: 0xaa5135,
    gold: 0xd8ac5d,
  });
  const { scene, camera, room: shell } = buildExtraRoom(room, p, {
    background: 0xf3e2be,
    rugColor: 0xb9a284,
    signColors: signColors(),
  });
  addViewWindow(shell, p, "lake", { x: -4.45, y: 2.76, z: -5.02, w: 3.7, h: 1.5, cols: 3, rows: 1 });
  // 后墙一排茶罐与茶篓
  addBox(shell, p.woodDark, 4.15, 0.11, 0.42, 3.75, 1.35, -4.9);
  addBox(shell, p.woodDark, 4.15, 0.11, 0.42, 3.75, 2.07, -4.9);
  addBox(shell, p.woodDark, 4.15, 0.11, 0.42, 3.75, 2.78, -4.9);
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 5; i++)
      addCurio(shell, p, 2.15 + i * 0.79, [1.43, 2.15, 2.86][r], -4.78, i % 3 === 1 ? "jar" : "bottle", 0.82 + (i % 2) * 0.1, [p.jarBrown, p.jarBlue, p.ceramic, p.green][(i + r) % 4]);
  // 后灶与铜壶
  addBox(shell, p.stoneDark, 1.8, 0.9, 1.0, -5.15, 0.5, -3.95);
  addBox(shell, p.stone, 1.9, 0.12, 1.08, -5.15, 0.99, -3.95);
  addSphere(shell, mat(0xb88a55, { metalness: 0.25, roughness: 0.42 }), -5.15, 1.3, -3.95, 0.32, 0.25, 0.32);
  addBox(shell, p.brass, 0.1, 0.42, 0.1, -4.72, 1.3, -3.95);
  const ember = mat(0xe67a2f, { emissive: 0xff5a1a, emissiveIntensity: 0.9 });
  addBox(shell, mat(0x221b17), 0.7, 0.32, 0.06, -5.15, 0.36, -3.43);
  addBox(shell, ember, 0.52, 0.18, 0.05, -5.15, 0.34, -3.4);
  for (let i = 0; i < 3; i++)
    addSphere(shell, mat(0xf4ecdf, { transparent: true, opacity: 0.2, depthWrite: false }), -5.15 + i * 0.25 - 0.25, 1.7 + i * 0.16, -3.95, 0.15 + i * 0.04, 0.11, 0.13, false);
  // 柜台：茶单、茶则、四只大海碗
  const counter = addShopCounter(shell, p, {
    x: 1.85,
    z: 1.88,
    w: 4.3,
    d: 1.02,
    plaque: "半盏听话",
    plaqueColors: { background: "#543529", foreground: "#efd48e" },
  });
  addCurio(counter, p, 0.05, 1.09, 1.84, "bowl", 1.0, p.ceramic);
  addCurio(counter, p, 0.62, 1.09, 1.82, "bowl", 0.92, p.paperLight);
  addCurio(counter, p, 1.12, 1.09, 1.83, "bottle", 0.9, p.jarBrown);
  addTeaPot(counter, p, 2.25, 1.1, 1.82, 0.7);
  addBox(counter, p.paperLight, 0.42, 0.03, 0.36, 3.35, 1.12, 1.84);
  addBox(counter, p.redDark, 0.5, 0.032, 0.4, 3.35, 1.09, 1.84);
  // 两张方桌，长凳，碗与茶壶
  for (const [tx, tz] of [[-3.35, 1.0], [-2.85, -1.65]]) {
    addSquareTable(shell, p, tx, tz, { w: 1.55, d: 0.8, h: 0.8 });
    addCurio(shell, p, tx - 0.32, 0.86, tz, "bowl", 0.78, p.ceramic);
    addCurio(shell, p, tx + 0.05, 0.86, tz + 0.08, "bottle", 0.82, p.jarBrown);
    addCurio(shell, p, tx + 0.38, 0.86, tz - 0.05, "bowl", 0.76, p.paperLight);
    addStools(shell, p, tx, tz, [[-0.25, 0.68], [0.45, 0.68], [0.18, -0.63]]);
  }
  addHangingLamp(shell, p, -2.0, 3.46, -1.1, 0.9);
  addHangingLamp(shell, p, 4.2, 3.46, -1.05, 0.86);
  addHangingLamp(shell, p, 1.3, 3.46, 2.35, 0.8);
  addPottedPlant(shell, p, 6.2, 3.75, 0.8, p.red);

  const owner = addExtraKeeper(scene, room, { kind: 5, scale: 0.92, x: 1.85, z: 0.55, work: "pour", seed: 1211 });
  const helper = addExtraWalker(scene, room, { kind: 1, seed: 1212, firstDelay: 1.5, works: ["arrange", "pour", "sort", "arrange", "serve", "sort", "sweep", "polish"] });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ───────────────────────────── 石鼓楼 ───────────────────────────── */
export function buildShiguDrumTowerInterior() {
  const room = SHIGU_INTERIORS.shiguDrumTower;
  const p = saltPalette({
    plaster: 0xdcc198,
    plasterShade: 0xc7a77b,
    floor: 0x77624d,
    floorAlt: 0x856e57,
    floorDark: 0x49392d,
    green: 0x544a3a,
    wood: 0x6e4831,
    woodDark: 0x3c281d,
    woodLight: 0xa3794f,
    red: 0x9d4631,
    redDark: 0x672f22,
  });
  const { scene, camera, room: shell } = buildExtraRoom(room, p, {
    background: 0xeedbb7,
    rugColor: 0x9d7e60,
    signColors: signColors(),
  });
  addViewWindow(shell, p, "mountain", { x: 4.0, y: 2.76, z: -5.02, w: 3.5, h: 1.5, cols: 3, rows: 1 });
  addViewWindow(shell, p, "lake", { x: -4.4, y: 2.76, z: -5.02, w: 3.5, h: 1.5, cols: 3, rows: 1 });
  // 楼里陈列的大鼓：红漆鼓身、盐霜鼓面、铜钉
  addBox(shell, p.stoneDark, 2.15, 0.28, 1.3, -2.55, 0.15, -4.06);
  addBox(shell, p.stone, 1.75, 0.16, 1.0, -2.55, 0.37, -4.06);
  const drumMat = mat(0x9b3d2d, { roughness: 0.68 });
  const drum = new T.Mesh(new T.CylinderGeometry(0.63, 0.63, 0.6, 26), drumMat);
  drum.rotation.x = Math.PI / 2;
  drum.position.set(-2.55, 1.04, -4.06);
  drum.castShadow = true;
  drum.name = "石鼓楼 · 大鼓";
  shell.add(drum);
  for (const z of [-4.37, -3.75]) {
    const hoop = new T.Mesh(new T.TorusGeometry(0.655, 0.035, 6, 28), p.brass);
    hoop.position.set(-2.55, 1.04, z);
    shell.add(hoop);
  }
  const face = new T.Mesh(new T.CircleGeometry(0.61, 32), mat(0xecd9b2, { roughness: 0.9 }));
  face.position.set(-2.55, 1.04, -3.742);
  shell.add(face);
  for (const r of [0.46, 0.31, 0.18]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.012, 4, 24, Math.PI * 1.35), mat(0xaab9ad, { roughness: 0.65 }));
    ring.position.set(-2.55, 1.04, -3.723);
    ring.rotation.z = r * 3;
    shell.add(ring);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    addSphere(shell, p.brass, -2.55 + Math.cos(a) * 0.535, 1.04 + Math.sin(a) * 0.535, -3.71, 0.035, 0.035, 0.02, false);
  }
  addBox(shell, p.woodDark, 0.3, 0.16, 0.8, -3.0, 0.58, -4.06);
  addBox(shell, p.woodDark, 0.3, 0.16, 0.8, -2.1, 0.58, -4.06);
  // 梁上悬着的小铜钟与鼓槌
  addBox(shell, p.woodDark, 0.05, 0.62, 0.05, 1.4, 3.3, -1.9, { shadow: false });
  addSphere(shell, p.brass, 1.4, 2.97, -1.9, 0.24, 0.27, 0.24);
  addBox(shell, p.woodLight, 0.07, 1.4, 0.07, -0.4, 1.8, -2.1);
  addSphere(shell, mat(0xa94b35), -0.4, 2.55, -2.1, 0.14, 0.16, 0.14);
  // 鼓钉木匣：三枚旧铜钉供在小案上
  addBox(shell, p.woodDark, 2.05, 0.86, 0.92, 2.55, 0.44, -3.74);
  addBox(shell, p.woodPale, 2.16, 0.085, 1.02, 2.55, 0.9, -3.74);
  for (let i = 0; i < 3; i++) {
    addBox(shell, p.woodDark, 0.38, 0.08, 0.28, 1.97 + i * 0.55, 0.99, -3.74);
    addSphere(shell, p.brass, 1.97 + i * 0.55, 1.09, -3.74, 0.1, 0.12, 0.1);
  }
  addCurio(shell, p, 3.43, 0.95, -3.75, "book", 0.85, p.paperLight);
  // 旧木梯与墙上的水路图
  for (const y of [0.6, 1.2, 1.8, 2.4]) addBox(shell, p.woodLight, 1.45, 0.09, 0.14, 5.25, y, -4.74, { shadow: false });
  for (const x of [4.55, 5.95]) addBox(shell, p.woodDark, 0.13, 2.8, 0.15, x, 1.48, -4.74);
  addBox(shell, p.paper, 1.85, 0.95, 0.045, 0, 2.3, -5.0);
  for (let i = 0; i < 4; i++)
    addBox(shell, p.greenDark, 0.085, 0.49 + (i % 2) * 0.15, 0.02, -0.65 + i * 0.36, 2.36 - (i % 2) * 0.13, -4.96, { shadow: false });
  addBox(shell, p.redDark, 0.42, 0.32, 0.04, 0.72, 2.34, -4.97);
  // 柜台 / 接待案
  const counter = addShopCounter(shell, p, {
    x: 1.85,
    z: 1.88,
    w: 4.1,
    d: 1.0,
    plaque: "听水守鼓",
    plaqueColors: { background: "#543529", foreground: "#efd48e" },
  });
  addCurio(counter, p, 0.1, 1.09, 1.84, "book", 0.92, p.paperLight);
  addCurio(counter, p, 0.62, 1.09, 1.82, "bowl", 0.8, p.paperLight);
  addCurio(counter, p, 1.05, 1.09, 1.83, "jar", 0.84, p.jarBrown);
  addCurio(counter, p, 2.45, 1.09, 1.82, "book", 0.85, p.paper);
  addBox(counter, p.redDark, 0.55, 0.04, 0.4, 3.28, 1.09, 1.82);
  addCandleStand(shell, p, -1.25, 2.7, 0.95);
  addHangingLamp(shell, p, -4.25, 3.48, -1.15, 0.85);
  addHangingLamp(shell, p, 4.2, 3.48, -1.0, 0.86);
  addPottedPlant(shell, p, -6.15, 3.8, 0.75, p.gold);

  const owner = addExtraKeeper(scene, room, { kind: 4, scale: 0.92, x: 1.85, z: 0.55, work: "polish", seed: 1221 });
  const helper = addExtraWalker(scene, room, { kind: 1, seed: 1222, firstDelay: 1.5, works: ["sweep", "polish", "arrange", "sweep", "sort", "polish", "arrange", "sort"] });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

export const SHIGU_INTERIOR_BUILDERS = Object.freeze({
  shiguSaltStore: buildShiguSaltStoreInterior,
  shiguTea: buildShiguTeaInterior,
  shiguDrumTower: buildShiguDrumTowerInterior,
});
