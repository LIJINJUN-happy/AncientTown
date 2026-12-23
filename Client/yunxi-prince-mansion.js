import { box, cone, flush, lantern, rock, roofAt } from "./models.js";
import { addPlaque } from "./exterior-kit.js";

// 北衙街西端、县衙西侧的空地，四面都不挨普通民房。原先这里是大片空场，
// 足够放下郡主的府邸，也能和南市百业坊隔着县衙与北衙街相望。
export const PRINCE_MANSION = Object.freeze({
  id: "yunxiWangfu",
  name: "靖王府",
  x: -47.2,
  z: -45.6,
  w: 28,
  d: 20,
  area: "北衙西巷",
});

const RED = "#913d2e";
const RED_DARK = "#6b2c24";
const TIMBER = "#442820";
const GOLD = "#d8ad56";
const STONE = "#b3a88f";
const STONE_LIGHT = "#d2c5a9";
const WINDOW = "#f2c77d";
const GREEN = "#31554d";
const ROYAL_ROOF = {
  ink: "#2f514a",
  edge: "#d2ab57",
  drip: "#213934",
};

function finial(x, y, z) {
  cone(GOLD, x, y, z, 0.11, 0.3, 0.035);
  cone("#f0cc74", x, y + 0.22, z, 0.055, 0.15, 0.02);
}

function windowPanel(x, y, z, w, h, facingX = 0) {
  if (facingX) {
    box(TIMBER, x, y, z, 0.1, h + 0.2, w + 0.2);
    box(WINDOW, x + facingX * 0.065, y, z, 0.035, h, w);
    for (const dz of [-w * 0.28, 0, w * 0.28])
      box(TIMBER, x + facingX * 0.09, y, z + dz, 0.03, h, 0.045);
    box(TIMBER, x + facingX * 0.09, y, z, 0.03, 0.045, w);
  } else {
    box(TIMBER, x, y, z, w + 0.2, h + 0.2, 0.1);
    box(WINDOW, x, y, z + 0.065, w, h, 0.035);
    for (const dx of [-w * 0.28, 0, w * 0.28])
      box(TIMBER, x + dx, y, z + 0.09, 0.045, h, 0.03);
    box(TIMBER, x, y, z + 0.09, w, 0.045, 0.03);
  }
}

function compoundWall(x, z, w, d) {
  box(STONE, x, 0.17, z, w + 0.06, 0.34, d + 0.06);
  box(RED, x, 1.52, z, w, 2.24, d);
  box("#b28e50", x, 2.54, z, w + 0.015, 0.055, d + 0.015);
  box("#40564f", x, 2.71, z, w + 0.25, 0.14, d + 0.25);
  box("#5f482f", x, 2.8, z, w + 0.18, 0.06, d + 0.18);
}

function stoneLion(x, z) {
  box("#8d8777", x, 0.1, z, 0.86, 0.2, 0.9);
  box("#aaa18c", x, 0.23, z, 0.64, 0.32, 0.7);
  box("#bdb39c", x, 0.41, z, 0.82, 0.07, 0.84);
  rock("#c9bfaa", x, 0.69, z, 0.25, 0.4, 0.34);
  rock("#d7ccb4", x, 0.99, z + 0.07, 0.18, 0.24, 0.2);
  rock("#b9ae98", x - 0.24, 0.8, z, 0.11, 0.29, 0.13);
  box("#3c2921", x - 0.07, 1.015, z + 0.23, 0.042, 0.042, 0.02);
  box("#3c2921", x + 0.07, 1.015, z + 0.23, 0.042, 0.042, 0.02);
  box("#9d8f77", x, 0.12, z, 0.64, 0.24, 0.74);
  box(GOLD, x, 1.27, z + 0.06, 0.22, 0.06, 0.18);
}

function lanternPost(x, z, h = 1.8) {
  box(STONE, x, 0.12, z, 0.38, 0.24, 0.38);
  box("#5b4e3e", x, h * 0.54 + 0.2, z, 0.085, h, 0.085);
  box(TIMBER, x, h + 0.18, z, 0.38, 0.055, 0.075);
  box(TIMBER, x, h + 0.1, z, 0.075, 0.18, 0.075);
  lantern(x, h + 0.2, z + 0.04);
}

function wingAt(x, z) {
  const inward = -Math.sign(x);
  box(STONE, x, 0.17, z, 4.05, 0.34, 6.35);
  box("#c7bca5", x, 0.32, z, 3.6, 0.1, 5.95);
  box(RED, x, 1.64, z, 3.35, 2.55, 5.65);
  for (const sx of [-1.57, 1.57])
    for (const sz of [-2.72, 2.72])
      box(TIMBER, x + sx, 1.66, z + sz, 0.16, 2.56, 0.16);
  // 靠近正院的一面开窗；两间厢房都面朝院心。
  for (const dz of [-1.35, 1.35])
    windowPanel(x + inward * 1.69, 1.77, z + dz, 1.18, 1.1, inward);
  // 南侧一间小门，正院两侧各有门户。
  box(TIMBER, x, 1.41, z + 2.84, 1.18, 2.08, 0.09);
  box("#2c1a15", x, 1.4, z + 2.9, 0.92, 1.91, 0.045);
  box(GOLD, x, 1.48, z + 2.94, 0.07, 0.07, 0.025);
  box(GREEN, x, 2.86, z + 2.84, 3.45, 0.19, 0.13);
  box(GOLD, x, 2.955, z + 2.85, 3.35, 0.055, 0.16);
  roofAt(x, z, 2.94, 4.5, 6.8, 0.78, ROYAL_ROOF);
  finial(x, 3.86, z - 1.15);
  finial(x, 3.86, z + 1.15);
}

function mainHall() {
  const hx = -1.65;
  box(STONE, 0, 0.18, hx, 16.3, 0.36, 7.3);
  box("#c2b69d", 0, 0.36, hx, 15.2, 0.09, 6.35);
  box(RED, 0, 1.79, hx, 13.1, 2.8, 4.5);
  // 台基前三级台阶。
  box("#b7ab92", 0, 0.15, 2.17, 5.8, 0.3, 0.62);
  box("#c6b99e", 0, 0.29, 2.02, 5.2, 0.28, 0.52);
  box("#d3c7ac", 0, 0.43, 1.9, 4.5, 0.25, 0.44);

  const front = hx + 2.25;
  // 朱漆门、铜钉与浅金纸窗。
  box(TIMBER, 0, 1.52, front + 0.035, 3.35, 2.4, 0.1);
  box("#271815", 0, 1.47, front + 0.09, 2.85, 2.22, 0.06);
  box(RED_DARK, 0, 1.5, front + 0.13, 0.055, 2.22, 0.035);
  for (const dx of [-0.96, -0.5, 0.5, 0.96])
    for (const yy of [0.85, 1.25, 1.65, 2.05])
      box(GOLD, dx, yy, front + 0.14, 0.075, 0.075, 0.025);
  box(GOLD, 0.27, 1.48, front + 0.15, 0.12, 0.16, 0.035);
  for (const x of [-3.15, 3.15])
    windowPanel(x, 1.83, front + 0.035, 1.55, 1.18);
  for (const x of [-5.38, 5.38]) windowPanel(x, 1.83, front + 0.035, 1.3, 1.18);

  // 前檐四柱与金线彩枋。
  for (const x of [-6.1, -2.18, 2.18, 6.1])
    cone(RED_DARK, x, 1.82, front + 0.22, 0.14, 2.66, 0.14);
  box(GREEN, 0, 3.06, front + 0.16, 12.9, 0.23, 0.13);
  box(GOLD, 0, 3.2, front + 0.19, 12.9, 0.06, 0.16);

  // 重檐：下檐、抬高的明间楼身，再压一座更高的歇山顶。
  roofAt(0, hx, 3.24, 15.4, 6.55, 0.57, ROYAL_ROOF);
  box(RED, 0, 3.97, hx, 10.5, 0.66, 2.75);
  box(GREEN, 0, 3.92, hx + 1.39, 10.65, 0.12, 0.1);
  for (const x of [-3.9, -2.35, -0.8, 0.8, 2.35, 3.9])
    box(WINDOW, x, 3.98, hx + 1.42, 0.92, 0.36, 0.04);
  roofAt(0, hx, 4.34, 13.9, 4.95, 0.98, ROYAL_ROOF);
  finial(-4.4, 5.47, hx);
  finial(4.4, 5.47, hx);
  finial(-2.8, 5.42, hx);
  finial(2.8, 5.42, hx);
}

function backHall() {
  const bz = -7.85;
  box(STONE, 0, 0.18, bz, 18.5, 0.36, 3.65);
  box("#c5b79e", 0, 0.34, bz, 18.0, 0.09, 3.3);
  box(RED, 0, 1.78, bz, 17.35, 2.85, 2.95);
  box(TIMBER, 0, 1.56, bz + 1.5, 1.55, 2.42, 0.1);
  box("#281815", 0, 1.5, bz + 1.56, 1.18, 2.24, 0.05);
  box(GOLD, 0.35, 1.5, bz + 1.6, 0.1, 0.1, 0.025);
  for (const x of [-7.3, -5.45, -3.6, 3.6, 5.45, 7.3])
    windowPanel(x, 1.76, bz + 1.5, 1.15, 1.16);
  for (const x of [-8.1, -4.7, -2.25, 2.25, 4.7, 8.1])
    cone(RED_DARK, x, 1.76, bz + 1.7, 0.105, 2.69, 0.105);
  box(GREEN, 0, 3.05, bz + 1.57, 17.35, 0.19, 0.13);
  box(GOLD, 0, 3.17, bz + 1.6, 17.35, 0.06, 0.15);
  roofAt(0, bz, 3.21, 18.9, 4.45, 0.8, ROYAL_ROOF);
  finial(-6.4, 4.17, bz);
  finial(6.4, 4.17, bz);
}

export function buildPrinceMansion(scene, s = PRINCE_MANSION) {
  const { x, z, w, d, id, name } = s;
  const hw = w / 2;
  const hd = d / 2;

  // 一进院的铺地、后罩楼前的小院与三面高墙。
  box("#afa28a", 0, 0.035, 0, w - 0.8, 0.07, d - 0.8);
  box("#c5b69b", 0, 0.075, 4.45, 12.8, 0.06, 8.0);
  box("#d8ccb2", 0, 0.115, 4.55, 2.55, 0.035, 7.7);
  box("#bfb193", 0, 0.075, -6.2, 12.0, 0.055, 5.7);
  box("#d1c4a8", 0, 0.11, -6.2, 2.2, 0.03, 5.5);

  compoundWall(-((hw - 0.35 + 2.7) / 2), hd - 0.3, hw - 0.35 - 2.7, 0.38);
  compoundWall((hw - 0.35 + 2.7) / 2, hd - 0.3, hw - 0.35 - 2.7, 0.38);
  compoundWall(0, -hd + 0.3, w - 0.7, 0.38);
  compoundWall(-hw + 0.3, 0, 0.38, d - 0.98);
  compoundWall(hw - 0.3, 0, 0.38, d - 0.98);

  // 朱漆大门与石狮、门钉、金线彩枋。大门正面朝南。
  const gateZ = 9.44;
  box("#a79c87", 0, 0.17, gateZ, 6.8, 0.34, 2.68);
  box("#c8b99e", 0, 0.25, gateZ + 0.11, 5.6, 0.16, 2.1);
  box("#d3c5a9", 0, 0.085, gateZ + 1.34, 5.35, 0.17, 0.67);
  box(RED, 0, 1.66, gateZ, 5.5, 2.64, 1.95);
  for (const sx of [-2.6, 2.6])
    for (const sz of [-0.84, 0.84])
      box(TIMBER, sx, 1.66, gateZ + sz, 0.16, 2.62, 0.16);
  const gateFront = gateZ + 1.0;
  box(TIMBER, 0, 1.56, gateFront, 2.82, 2.48, 0.11);
  box("#231714", 0, 1.5, gateFront + 0.07, 2.15, 2.27, 0.06);
  box(RED_DARK, 0, 1.52, gateFront + 0.11, 0.055, 2.27, 0.035);
  for (const dx of [-0.8, -0.38, 0.38, 0.8])
    for (const yy of [0.87, 1.29, 1.71, 2.13])
      box(GOLD, dx, yy, gateFront + 0.12, 0.075, 0.075, 0.025);
  box(GOLD, 0.24, 1.48, gateFront + 0.13, 0.12, 0.17, 0.035);
  for (const x of [-2.08, 2.08]) {
    box(TIMBER, x, 1.63, gateFront + 0.03, 0.82, 1.32, 0.1);
    box(WINDOW, x, 1.63, gateFront + 0.09, 0.57, 1.05, 0.035);
  }
  box(GREEN, 0, 2.99, gateFront - 0.03, 5.72, 0.24, 0.13);
  box(GOLD, 0, 3.13, gateFront, 5.72, 0.06, 0.15);
  roofAt(0, gateZ, 3.18, 7.45, 3.25, 0.8, ROYAL_ROOF);
  finial(-2.15, 4.12, gateZ);
  finial(2.15, 4.12, gateZ);
  for (const sx of [-1, 1]) {
    stoneLion(sx * 3.46, gateZ + 1.45);
    cone("#b6ac94", sx * 2.61, 0.46, gateZ + 1.2, 0.23, 0.26, 0.23);
    box(TIMBER, sx * 2.61, 0.67, gateZ + 1.2, 0.47, 0.08, 0.24);
  }
  for (const lx of [-10.5, -6.4, 6.4, 10.5]) lantern(lx, 2.48, hd - 0.32);
  lantern(-3.68, 2.55, gateZ + 1.05);
  lantern(3.68, 2.55, gateZ + 1.05);

  // 影壁、四柱宫灯与正院。
  const screenZ = 7.52;
  box("#b7aa91", 0, 1.25, screenZ, 4.55, 1.98, 0.32);
  box("#8d7e63", 0, 0.21, screenZ, 5.15, 0.42, 0.55);
  box("#5f3a2c", 0, 2.28, screenZ, 4.82, 0.12, 0.46);
  roofAt(0, screenZ, 2.34, 5.15, 0.98, 0.25, ROYAL_ROOF);
  box("#37251d", 0, 1.27, screenZ + 0.19, 1.46, 1.3, 0.06);
  box("#c69d4c", 0, 1.43, screenZ + 0.23, 0.9, 0.9, 0.035);
  lanternPost(-4.25, 3.1);
  lanternPost(4.25, 3.1);
  for (const sx of [-1, 1]) {
    box("#776a55", sx * 3.95, 0.38, 6.25, 0.7, 0.76, 0.7);
    box("#4a3e2c", sx * 3.95, 0.78, 6.25, 0.52, 0.08, 0.52);
    rock("#7e9a70", sx * 3.95, 0.95, 6.25, 0.31, 0.25, 0.29);
    box("#5c422f", sx * 3.95, 1.07, 6.25, 0.08, 0.52, 0.08);
    cone("#4f8063", sx * 3.95, 1.3, 6.25, 0.27, 0.25, 0.08);
  }

  wingAt(-10.25, 4.28);
  wingAt(10.25, 4.28);
  mainHall();
  backHall();

  // 正殿前的铜炉与后罩楼的两株青松，补全大宅的纵深。
  for (const sx of [-1, 1]) {
    box("#7e6e53", sx * 3.05, 0.32, 1.52, 0.68, 0.24, 0.68);
    cone("#6e5a3e", sx * 3.05, 0.61, 1.52, 0.28, 0.4, 0.22);
    cone("#9a8456", sx * 3.05, 0.84, 1.52, 0.36, 0.08, 0.3);
  }
  for (const sx of [-1, 1]) {
    box("#6e4b31", sx * 6.2, 0.43, -5.95, 0.32, 0.45, 0.32);
    box("#68452d", sx * 6.2, 0.87, -5.95, 0.11, 0.6, 0.11);
    cone("#3f6b55", sx * 6.2, 1.23, -5.95, 0.38, 0.58, 0.08);
    cone("#4d7a61", sx * 6.2, 1.48, -5.95, 0.29, 0.43, 0.05);
  }

  const mesh = flush(scene, x, 0, z);
  mesh.name = `${name} · 正门`;
  mesh.userData.noAutoSign = true;
  mesh.userData.place = id;
  mesh.userData.house = { x, z, w, d, angle: 0, floors: 2 };
  mesh.userData.houseHull = true;
  mesh.userData.mansion = {
    width: w,
    depth: d,
    gate: [0, hd - 0.3],
    courtyard: true,
  };

  // 牌匾在 flush 之后挂，避免被合并进宅体；正反面都有字。
  addPlaque(scene, name, x, 2.71, z + gateFront + 0.22, 0, 4.0);
  addPlaque(scene, "银安殿", x, 2.67, z + 0.88, 0, 2.85);
  addPlaque(scene, "福", x, 1.43, z + screenZ + 0.28, 0, 0.86);

  return mesh;
}
