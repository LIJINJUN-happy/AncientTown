import * as T from "three";
import {
  addBox,
  addCandleStand,
  addCurio,
  addExtraFixed,
  addExtraKeeper,
  addExtraWalker,
  addHangingLamp,
  addPlane,
  addPottedPlant,
  addRoundTeaTable,
  addRoundView,
  addShopCounter,
  addSign,
  addSphere,
  addSquareTable,
  addStools,
  addTeaPot,
  addTextileRoll,
  addViewWindow,
  buildExtraRoom,
  canvasTexture,
  linjiangPalette,
  makeExtraActors,
  mat,
  qinglanPalette,
  signTexture,
  viewTexture,
} from "./extra-room-kit.js";
import { addFish } from "./town-interior-rooms.js";
import {
  LINJIANG_EXTRA_INTERIORS,
  QINGLAN_EXTRA_INTERIORS,
} from "./town-extra-interiors.js";

const Q = QINGLAN_EXTRA_INTERIORS;
const L = LINJIANG_EXTRA_INTERIORS;

function bookcase(room, p, x, rows = 3, seed = 1, width = 2.3) {
  addBox(room, p.woodDark, width, 0.13, 0.4, x, 1.4, -5.0);
  for (let r = 1; r < rows; r++) {
    addBox(room, p.woodDark, width, 0.09, 0.4, x, 1.4 + r * 0.63, -5.0);
  }
  addBox(room, p.wood, 0.12, 1.9, 0.42, x - width / 2 - 0.04, 2.06, -4.96);
  addBox(room, p.wood, 0.12, 1.9, 0.42, x + width / 2 + 0.04, 2.06, -4.96);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 3; i++) {
      addCurio(
        room,
        p,
        x - width * 0.3 + i * width * 0.3,
        1.46 + r * 0.63,
        -4.85,
        (i + r + seed) % 2 ? "book" : "jar",
        1,
        [p.ceramic, p.jarBlue, p.paperLight, p.jarBrown][(seed + i + r) % 4],
      );
    }
  }
}

function addLoom(room, p, x, z, scale = 1) {
  for (const dx of [-0.74, 0.74]) {
    for (const dz of [-0.52, 0.52]) {
      addBox(
        room,
        p.woodDark,
        0.11 * scale,
        1.56 * scale,
        0.11 * scale,
        x + dx * scale,
        0.8 * scale,
        z + dz * scale,
      );
    }
  }
  addBox(
    room,
    p.wood,
    1.62 * scale,
    0.12 * scale,
    0.1 * scale,
    x,
    1.56 * scale,
    z - 0.51 * scale,
  );
  addBox(
    room,
    p.wood,
    1.62 * scale,
    0.1 * scale,
    0.1 * scale,
    x,
    1.48 * scale,
    z + 0.48 * scale,
  );
  addBox(
    room,
    p.paperLight,
    1.2 * scale,
    0.76 * scale,
    0.035 * scale,
    x,
    1.08 * scale,
    z + 0.45 * scale,
  );
  addBox(
    room,
    p.greenLight,
    1.18 * scale,
    0.34 * scale,
    0.028 * scale,
    x,
    0.78 * scale,
    z + 0.47 * scale,
  );
  for (let i = 0; i < 10; i++) {
    addBox(
      room,
      p.paper,
      0.016 * scale,
      0.72 * scale,
      0.016 * scale,
      x - 0.53 * scale + i * 0.118 * scale,
      1.16 * scale,
      z + 0.48 * scale,
      {
        shadow: false,
      },
    );
  }
  addBox(
    room,
    p.woodLight,
    1.2 * scale,
    0.065 * scale,
    0.11 * scale,
    x,
    1.05 * scale,
    z + 0.4 * scale,
  );
}

/* ------------------------------------------------------------------ 青岚书院 */
export function buildQinglanAcademyInterior() {
  const room = Q.qinglanAcademy;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee6d3,
    rugColor: 0xb9c3ae,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.73,
    z: -5.02,
    w: 3.85,
    h: 1.56,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  addSign(shell, "格物致知", {
    x: -1.95,
    y: 3.07,
    w: 2.44,
    h: 0.5,
    fontSize: 92,
    background: "#3d4a40",
    foreground: "#f1d896",
    border: "#b89b65",
    seal: false,
  });
  bookcase(shell, p, 3.05, 3, 911, 2.25);
  bookcase(shell, p, 5.45, 3, 913, 1.5);
  // 讲席与学案。
  addBox(shell, p.woodDark, 2.18, 0.72, 0.82, -1.95, 0.4, -0.92);
  addBox(shell, p.wood, 2.35, 0.1, 0.95, -1.95, 0.82, -0.92);
  addBox(shell, p.woodLight, 2.42, 0.05, 1.01, -1.95, 0.9, -0.92);
  addBox(shell, p.paperLight, 0.42, 0.028, 0.65, -2.52, 0.95, -0.92);
  addBox(shell, p.paperLight, 0.39, 0.028, 0.62, -2.44, 0.98, -0.92);
  addCurio(shell, p, -1.45, 0.94, -0.94, "bottle", 0.88, p.jarBlue);
  addBox(shell, p.woodDark, 0.44, 0.045, 0.12, -1.0, 0.98, -0.9);

  // 两列课桌避开书童绕堂的走线，中央留出讲席通道。
  for (const x of [-2.05, 1.35, 3.72])
    for (const z of [0.12, 1.68]) {
      addSquareTable(shell, p, x, z, { w: 1.51, d: 0.72, h: 0.75 });
      addBox(
        shell,
        p.paperLight,
        0.56,
        0.025,
        0.43,
        x - 0.18,
        0.79,
        z,
      ).rotation.y = x * 0.05;
      addBox(shell, p.ink, 0.27, 0.055, 0.17, x + 0.47, 0.8, z - 0.08);
      addBox(
        shell,
        p.woodLight,
        0.034,
        0.035,
        0.37,
        x + 0.22,
        0.8,
        z,
      ).rotation.y = -0.18;
      addStools(shell, p, x, z, [[0, 0.63]]);
    }
  addPottedPlant(shell, p, -6.25, -1.1, 0.82, p.greenLight);
  addPottedPlant(shell, p, 5.73, 2.73, 0.78, p.red);
  addHangingLamp(shell, p, -1.6, 3.5, -1.25, 0.82);
  addHangingLamp(shell, p, 3.8, 3.48, -1.05, 0.82);

  const owner = addExtraKeeper(scene, room, {
    kind: 5,
    scale: 0.92,
    x: -1.95,
    z: -1.78,
    work: "write",
    seed: 901,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 902,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sort",
      "sweep",
      "arrange",
      "sort",
      "write",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 倚翠楼 · 一层听曲 */
export function buildQinglanQinglouInterior() {
  const room = Q.qinglanQinglou;
  const p = qinglanPalette({
    plaster: 0xead9c7,
    wood: 0x6c4437,
    woodDark: 0x39231f,
    woodLight: 0xa1715a,
    woodPale: 0xc19778,
    floor: 0x855c4c,
    floorAlt: 0x916757,
    floorDark: 0x5d3e33,
    red: 0xa44942,
    redDark: 0x6e2d33,
    gold: 0xd6b26d,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeedfd2,
    rugColor: 0xb47877,
  });
  // 背墙的大花窗与一层小戏台。
  addRoundView(shell, p, "lotus", { x: -4.55, y: 2.72, r: 1.04 });
  addBox(shell, p.wood, 4.5, 0.27, 1.52, -4.35, 0.17, -3.74);
  addBox(shell, p.woodLight, 4.58, 0.08, 0.18, -4.35, 0.32, -2.98);
  addBox(shell, p.woodDark, 4.58, 0.18, 0.18, -4.35, 0.13, -2.96);
  for (const x of [-5.45, -4.35, -3.25]) {
    addBox(shell, p.red, 0.06, 2.24, 0.06, x, 1.58, -4.92);
    const tassel = new T.Mesh(new T.ConeGeometry(0.12, 0.3, 7), p.gold);
    tassel.position.set(x, 0.3, -4.91);
    shell.add(tassel);
  }
  addBox(shell, p.red, 3.3, 0.26, 0.06, -4.35, 2.61, -4.91);
  addSign(shell, "清歌伴月", {
    x: -4.35,
    y: 2.25,
    w: 2.2,
    h: 0.5,
    fontSize: 88,
    background: "#5a2b2e",
    foreground: "#efd08b",
    border: "#bd965b",
    seal: false,
  });
  // 戏台后挂绛纱帷幔，避开台口和歌者。
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = -4.28 + side * (1.64 + i * 0.099);
      addBox(
        shell,
        i % 2 ? p.red : p.redDark,
        0.114,
        3.3,
        0.125,
        x,
        2.21,
        -4.66 + (i % 2) * 0.071,
      );
      addBox(
        shell,
        p.brass,
        0.116,
        0.045,
        0.13,
        x,
        0.68,
        -4.65 + (i % 2) * 0.071,
      );
    }
    for (let i = 0; i < 9; i++) {
      const x = -4.28 + side * (i + 0.5) * 0.19;
      const h = 0.31 + 0.4 * Math.sin(i * 0.352);
      addBox(
        shell,
        i % 2 ? p.redDark : p.red,
        0.196,
        h,
        0.185,
        x,
        3.91 - h * 0.5,
        -4.57,
      );
      addBox(shell, p.gold, 0.2, 0.036, 0.19, x, 3.91 - h, -4.57);
    }
  }
  // 靠墙陈设的三扇花鸟屏。
  for (let i = 0; i < 3; i++) {
    const x = 1.12 + i * 1.28;
    addBox(shell, p.woodDark, 1.26, 2.33, 0.13, x, 1.23, -4.65);
    addBox(shell, p.paper, 1.11, 1.99, 0.1, x, 1.29, -4.554);
    const art = viewTexture("lotus");
    if (art) {
      art.repeat.x = 1 / 3;
      art.offset.x = i / 3;
      addPlane(
        shell,
        new T.MeshStandardMaterial({ map: art }),
        1.04,
        1.89,
        x,
        1.29,
        -4.498,
      );
    }
    addBox(shell, p.brass, 1.25, 0.042, 0.15, x, 2.31, -4.64);
  }
  addPottedPlant(shell, p, 5.84, -4.11, 1.48, p.red);
  // 一层茶桌与花架。
  addRoundTeaTable(shell, p, -4.72, 0.44, 0.82);
  addRoundTeaTable(shell, p, -1.95, 0.62, 0.8);
  addPottedPlant(shell, p, -6.35, 2.38, 0.78, p.red);
  addPottedPlant(shell, p, -0.3, 3.95, 0.66, p.gold);
  addPottedPlant(shell, p, 5.7, 2.62, 0.78, p.red);
  // 茶点台与座屏。
  const counter = addShopCounter(shell, p, {
    x: 2.25,
    z: 1.86,
    w: 3.7,
    d: 1.02,
    plaque: "倚翠听曲",
    plaqueColors: { background: "#5a2b2e", foreground: "#efd08b" },
  });
  addTeaPot(counter, p, 1.2, 1.08, 1.77, 0.94);
  for (const [x, z, m] of [
    [1.72, 1.7, p.egg],
    [1.88, 1.9, p.red],
    [3.3, 1.75, p.gold],
  ]) {
    addCurio(counter, p, x, 1.08, z, "bowl", 0.85, m);
    addSphere(counter, m, x, 1.19, z, 0.13, 0.045, 0.13, false);
  }
  addBox(counter, p.redDark, 0.58, 0.035, 0.39, 2.74, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 2.63, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 2.87, 1.11, 1.82);
  addCurio(counter, p, 3.95, 1.08, 1.78, "jar", 1.05, p.jarBrown);
  addHangingLamp(shell, p, -1.0, 3.38, -1.2, 0.78, 0xffb46c);
  addHangingLamp(shell, p, 4.2, 3.45, -1.06, 0.8, 0xffb46c);
  addHangingLamp(shell, p, 2.4, 3.45, -0.85, 0.75, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 2.25,
    z: 0.55,
    work: "serve",
    seed: 921,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 922,
    firstDelay: 1.4,
    works: [
      "serve",
      "pour",
      "serve",
      "arrange",
      "serve",
      "sort",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  for (const [index, x, z, kind, work] of [
    [0, -5.5, -3.25, 1, "story"],
    [1, -3.15, -3.25, 1, "play"],
  ]) {
    const entry = room.women[index];
    actors.push(
      addExtraFixed(scene, entry, {
        kind,
        scale: 0.84,
        x,
        z,
        y: 0.33,
        work,
        seed: 923 + index,
      }),
    );
  }
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 倚翠楼 · 二层观舞 */
export function buildQinglanQinglouSecondInterior() {
  const room = Q.qinglanQinglou2;
  const p = qinglanPalette({
    plaster: 0xead9c7,
    wood: 0x6c4437,
    woodDark: 0x39231f,
    woodLight: 0xa1715a,
    woodPale: 0xc19778,
    floor: 0x855c4c,
    floorAlt: 0x916757,
    floorDark: 0x5d3e33,
    red: 0xa44942,
    redDark: 0x6e2d33,
    gold: 0xd6b26d,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeedfd2,
    rugColor: 0x9d838a,
  });
  addSign(shell, "倚翠楼", { fontSize: 158 });
  addRoundView(shell, p, "lotus", { x: -4.55, y: 2.74, r: 1.04 });
  // 二层舞池：圆毯、舞镜与纱帘。
  addBox(shell, p.wood, 4.35, 0.16, 2.36, -3.55, 0.13, -0.45);
  addBox(shell, p.floorAlt, 4.1, 0.05, 2.15, -3.55, 0.24, -0.45);
  const rug = new T.Mesh(
    new T.CylinderGeometry(1.15, 1.15, 0.035, 24),
    p.redDark,
  );
  rug.position.set(-3.55, 0.285, -0.45);
  shell.add(rug);
  const rugInner = new T.Mesh(
    new T.CylinderGeometry(0.72, 0.72, 0.035, 24),
    p.gold,
  );
  rugInner.position.set(-3.55, 0.3, -0.45);
  shell.add(rugInner);
  // 立式舞镜。
  addBox(shell, p.woodDark, 1.6, 0.15, 0.22, -3.55, 0.26, -3.25);
  addBox(shell, p.woodDark, 0.15, 2.4, 0.2, -4.32, 1.42, -3.25);
  addBox(shell, p.woodDark, 0.15, 2.4, 0.2, -2.78, 1.42, -3.25);
  addBox(shell, p.woodDark, 1.6, 0.15, 0.2, -3.55, 2.55, -3.25);
  const mirror = new T.Mesh(
    new T.PlaneGeometry(1.4, 2.12),
    new T.MeshStandardMaterial({
      map: viewTexture("lake"),
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.15,
    }),
  );
  mirror.position.set(-3.55, 1.52, -3.13);
  shell.add(mirror);
  // 二层茶座与琴案。
  addRoundTeaTable(shell, p, -4.9, 2.25, 0.8);
  addRoundTeaTable(shell, p, -1.8, 2.12, 0.8);
  addSquareTable(shell, p, 2.75, -3.15, { w: 1.85, d: 0.72, h: 0.8 });
  addBox(shell, p.woodDark, 1.62, 0.08, 0.35, 2.75, 0.83, -3.13);
  for (let i = 0; i < 6; i++)
    addBox(
      shell,
      p.paperLight,
      0.026,
      0.022,
      0.34,
      2.26 + i * 0.19,
      0.885,
      -3.1,
      { shadow: false },
    );
  addPottedPlant(shell, p, -6.2, 2.56, 0.72, p.red);
  addPottedPlant(shell, p, 0.78, 3.85, 0.6, p.gold);
  addHangingLamp(shell, p, -1.1, 3.36, -1.25, 0.8, 0xffb46c);
  addHangingLamp(shell, p, 4.25, 3.43, -1.15, 0.8, 0xffb46c);
  // 垂纱帘。
  for (const x of [-6.05, -2.0]) {
    addBox(shell, p.red, 0.04, 1.72, 0.04, x, 2.15, -1.66);
    addBox(shell, p.redDark, 0.5, 0.04, 0.05, x + 0.24, 2.99, -1.66);
    addBox(shell, p.red, 0.36, 1.44, 0.025, x + 0.24, 2.24, -1.66, {
      shadow: false,
    });
  }

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: -3.55,
    z: 0.28,
    y: 0.29,
    work: "story",
    seed: 931,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 1,
    scale: 0.82,
    seed: 932,
    firstDelay: 1.4,
    works: [
      "play",
      "sort",
      "play",
      "arrange",
      "play",
      "sort",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 倚翠楼 · 三层琴室 */
export function buildQinglanQinglouThirdInterior() {
  const room = Q.qinglanQinglou3;
  const p = qinglanPalette({
    plaster: 0xe8d4bd,
    wood: 0x684135,
    woodDark: 0x34201d,
    woodLight: 0xa16f57,
    woodPale: 0xc09475,
    floor: 0x825a4c,
    floorAlt: 0x8e6657,
    floorDark: 0x583a32,
    red: 0xa44942,
    redDark: 0x6e2d33,
    gold: 0xd7b372,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeedfd3,
    rugColor: 0x8f7c8e,
  });
  addRoundView(shell, p, "lotus", { x: -4.55, y: 2.74, r: 1.04 });
  // 珠帘琴室：垂帘、琴案、香炉与灯。
  addBox(shell, p.woodDark, 4.6, 0.2, 0.2, -4.35, 2.95, -4.68);
  for (let i = 0; i < 20; i++) {
    addSphere(
      shell,
      i % 3 === 0 ? p.gold : p.paperLight,
      -6.45 + i * 0.22,
      2.87 - (i % 2) * 0.12,
      -4.67,
      0.036,
      0.06,
      0.03,
      false,
    );
  }
  addBox(shell, p.wood, 3.42, 0.23, 1.48, -4.36, 0.16, -3.5);
  addBox(shell, p.woodLight, 3.54, 0.08, 0.18, -4.36, 0.31, -2.77);
  addBox(shell, p.woodDark, 2.4, 0.74, 0.62, -4.36, 0.74, -3.62);
  addBox(shell, p.wood, 2.56, 0.09, 0.76, -4.36, 1.15, -3.62);
  addBox(shell, p.woodDark, 1.92, 0.08, 0.31, -4.36, 1.22, -3.6);
  for (let i = 0; i < 6; i++)
    addBox(
      shell,
      p.paperLight,
      0.026,
      0.022,
      0.32,
      -5.07 + i * 0.28,
      1.272,
      -3.6,
      { shadow: false },
    );
  addCurio(shell, p, -5.28, 0.215, -2.84, "bottle", 0.8, p.jarBlue);
  addCandleStand(shell, p, -5.84, 1.6, 0.88);
  addCandleStand(shell, p, 0.14, 2.6, 0.95);
  addRoundTeaTable(shell, p, -1.35, 0.65, 0.8);
  addSquareTable(shell, p, 2.65, -3.1, { w: 1.65, d: 0.7, h: 0.78 });
  addBox(shell, p.paperLight, 0.34, 0.03, 0.52, 2.65, 0.81, -3.1);
  addBox(shell, p.ink, 0.3, 0.02, 0.02, 2.65, 0.82, -3.1);
  addPottedPlant(shell, p, -6.3, 2.65, 0.73, p.red);
  addPottedPlant(shell, p, 0.48, 3.8, 0.6, p.gold);
  addHangingLamp(shell, p, -1.25, 3.38, -1.3, 0.78, 0xffb46c);
  addHangingLamp(shell, p, 4.1, 3.42, -1.2, 0.78, 0xffb46c);
  // 月光般的纱帘与一炉细香。
  for (const x of [-1.85, -0.75]) {
    addBox(shell, p.red, 0.03, 1.65, 0.035, x, 2.25, -2.15);
    addBox(shell, p.red, 0.32, 1.32, 0.025, x + 0.15, 2.27, -2.13, {
      shadow: false,
    });
  }
  addBox(shell, p.brass, 0.42, 0.1, 0.34, 1.45, 0.08, 2.35);
  addSphere(shell, p.brass, 1.45, 0.25, 2.35, 0.15, 0.2, 0.14, false);
  for (const [x, y] of [
    [1.43, 0.52],
    [1.52, 0.71],
    [1.38, 0.82],
  ])
    addSphere(
      shell,
      new T.MeshBasicMaterial({
        color: 0xf3e9d5,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
      }),
      x,
      y,
      2.35,
      0.055,
      0.13,
      0.05,
      false,
    );

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: -4.36,
    z: -2.55,
    y: 0.3,
    work: "play",
    seed: 941,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 1,
    scale: 0.83,
    seed: 942,
    firstDelay: 1.5,
    works: [
      "pour",
      "arrange",
      "serve",
      "sort",
      "arrange",
      "write",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚戏院 */
export function buildQinglanOperaInterior() {
  const room = Q.qinglanOpera;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xece1cd,
    rugColor: 0xb0957c,
  });
  addBox(shell, p.woodDark, 4.6, 0.27, 1.72, -3.8, 0.17, -3.82);
  addBox(shell, p.wood, 4.75, 0.09, 1.8, -3.8, 0.34, -3.82);
  addBox(shell, p.wood, 1.22, 0.14, 0.38, -3.8, 0.1, -2.76);
  addSign(shell, "粉墨春秋", {
    x: -3.8,
    y: 2.94,
    w: 3.0,
    h: 0.56,
    fontSize: 100,
    background: "#522a2a",
    foreground: "#efd08b",
    border: "#b99055",
    seal: false,
  });
  // 戏台幕布与靠旗。
  for (const x of [-5.85, -5.35]) {
    addBox(shell, p.redDark, 0.46, 2.12, 0.08, x, 1.9, -4.84);
  }
  for (const x of [-1.75, -1.25]) {
    addBox(shell, p.redDark, 0.46, 2.12, 0.08, x, 1.9, -4.84);
  }
  addBox(shell, p.gold, 2.12, 0.16, 0.15, -3.62, 2.98, -4.8);
  addBox(shell, p.woodDark, 0.65, 0.62, 0.25, -2.25, 1.27, -4.4);
  addBox(shell, p.red, 0.42, 0.75, 0.028, -2.25, 1.75, -4.26);
  for (const [x, color] of [
    [-2.43, p.red],
    [-2.25, p.gold],
    [-2.07, p.green],
  ]) {
    addBox(shell, color, 0.1, 0.48, 0.03, x, 2.16, -4.24);
    addBox(shell, p.ink, 0.12, 0.11, 0.03, x, 2.43, -4.24);
  }
  // 脸谱墙与兵器把子。
  addBox(shell, p.woodDark, 2.36, 1.5, 0.12, 4.0, 2.06, -5.05);
  for (let i = 0; i < 3; i++) {
    const mask = new T.Mesh(
      new T.SphereGeometry(0.25, 10, 7),
      [p.red, p.egg, p.ink][i],
    );
    mask.scale.set(1, 1.25, 0.28);
    mask.position.set(3.3 + i * 0.64, 2.34, -4.92);
    shell.add(mask);
    addBox(shell, p.ink, 0.2, 0.035, 0.04, 3.3 + i * 0.64, 2.42, -4.72, {
      shadow: false,
    });
    addBox(shell, p.paperLight, 0.2, 0.03, 0.04, 3.3 + i * 0.64, 2.27, -4.72, {
      shadow: false,
    });
  }
  for (let i = 0; i < 3; i++) {
    addBox(shell, p.redDark, 0.31, 0.54, 0.06, 3.38 + i * 0.64, 1.72, -4.95);
  }
  // 看戏的条凳与小桌。
  addSquareTable(shell, p, -2.0, 1.15, { w: 1.72, d: 0.78, h: 0.76 });
  addTeaPot(shell, p, -1.14, 0.88, 1.15, 0.88);
  addStools(shell, p, -2.0, 1.15, [
    [-0.3, 0.76],
    [0.35, 0.74],
  ]);
  addSquareTable(shell, p, -4.2, 1.72, { w: 1.55, d: 0.7, h: 0.76 });
  addStools(shell, p, -4.2, 1.72, [
    [0.22, 0.7],
    [-0.36, 0.68],
  ]);
  addSquareTable(shell, p, 2.2, 1.68, { w: 1.6, d: 0.72, h: 0.76 });
  addStools(shell, p, 2.2, 1.68, [[0.2, 0.7]]);
  addRoundTeaTable(shell, p, -1.9, 2.35, 0.72);
  addHangingLamp(shell, p, 3.65, 3.46, -1.0, 0.8, 0xffb46c);
  addHangingLamp(shell, p, -0.9, 3.42, -1.15, 0.8, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.92,
    x: -3.55,
    z: -2.8,
    y: 0.39,
    work: "write",
    seed: 951,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 0,
    seed: 952,
    firstDelay: 1.4,
    works: [
      "polish",
      "arrange",
      "sweep",
      "arrange",
      "sort",
      "arrange",
      "polish",
      "sweep",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 聚福赌坊 */
export function buildQinglanCasinoInterior() {
  const room = Q.qinglanCasino;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xede2ce,
    rugColor: 0xb09b73,
  });
  // 大厅里的牌九桌与骰桌。
  addSquareTable(shell, p, -1.65, 0.5, { w: 2.35, d: 1.05, h: 0.82 });
  addBox(shell, p.green, 0.94, 0.025, 0.4, -1.65, 0.875, 0.5);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) {
      const tile = addBox(
        shell,
        (i + r) % 2 ? p.paperLight : p.ink,
        0.17,
        0.045,
        0.075,
        -2.18 + i * 0.37,
        0.92,
        -0.0 + r * 0.19,
      );
      tile.rotation.y = (i - 1.5) * 0.075;
    }
  }
  addBox(shell, p.woodDark, 0.34, 0.13, 0.34, -0.3, 0.94, 0.25);
  for (const [x, z] of [
    [-0.38, 0.18],
    [-0.22, 0.26],
  ]) {
    const dice = addBox(shell, p.paperLight, 0.12, 0.12, 0.12, x, 1.07, z);
    dice.rotation.set(0.2, x * 4, 0.1);
    addSphere(shell, p.red, x, 1.133, z + 0.02, 0.018, 0.018, 0.018, false);
  }
  for (let i = 0; i < 14; i++) {
    addSphere(
      shell,
      [p.red, p.gold, p.green, p.jarBlue][i % 4],
      -2.38 + (i % 5) * 0.3,
      0.89,
      0.96 + Math.floor(i / 5) * 0.17,
      0.075,
      0.027,
      0.075,
      false,
    );
  }
  addStools(shell, p, -1.65, 0.5, [
    [-0.68, 0.97],
    [0.82, 0.92],
    [0.15, 1.06],
  ]);
  addSquareTable(shell, p, -4.65, 1.72, { w: 1.5, d: 0.84, h: 0.82 });
  for (let i = 0; i < 5; i++)
    addBox(
      shell,
      p.paperLight,
      0.12,
      0.03,
      0.18,
      -5.1 + i * 0.22,
      0.88,
      1.75,
    ).rotation.y = i * 0.19;
  addStools(shell, p, -4.65, 1.72, [[0.2, 0.72]]);
  // 小赌怡情牌匾。
  addSign(shell, "小赌怡情", {
    x: -1.6,
    y: 3.1,
    w: 2.2,
    h: 0.48,
    fontSize: 88,
    background: "#4d3c28",
    foreground: "#edd18b",
    border: "#b99a5c",
    seal: false,
  });
  const counter = addShopCounter(shell, p, {
    x: 2.35,
    z: 1.86,
    w: 3.25,
    d: 1.02,
    plaque: "聚福茶柜台",
    plaqueColors: { background: "#4d3c28", foreground: "#edd18b" },
  });
  addCurio(counter, p, 1.25, 1.08, 1.78, "bottle", 1.12, p.jarBlue);
  addCurio(counter, p, 1.8, 1.08, 1.86, "bowl", 0.8, p.ceramic);
  addCurio(counter, p, 3.8, 1.08, 1.77, "jar", 1.0, p.gold);
  addBox(counter, p.woodDark, 0.73, 0.045, 0.32, 2.7, 1.105, 1.79);
  for (let i = 0; i < 5; i++) {
    const x = 2.44 + i * 0.13;
    addBox(counter, p.ink, 0.011, 0.016, 0.26, x, 1.17, 1.79, {
      shadow: false,
    });
    for (let j = 0; j < 2; j++)
      addSphere(
        counter,
        j ? p.gold : p.red,
        x,
        1.194,
        1.72 + j * 0.08,
        0.028,
        0.022,
        0.028,
        false,
      );
  }
  addHangingLamp(shell, p, -1.0, 3.37, -1.15, 0.8, 0xffb46c);
  addHangingLamp(shell, p, 4.1, 3.44, -1.01, 0.78, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.93,
    x: 2.35,
    z: 0.55,
    work: "write",
    seed: 961,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 962,
    firstDelay: 1.4,
    works: [
      "sort",
      "arrange",
      "sweep",
      "arrange",
      "serve",
      "write",
      "sort",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚花坊 */
export function buildQinglanFlowerShopInterior() {
  const room = Q.qinglanFlowerShop;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee7d6,
    rugColor: 0xbcc4a8,
  });
  addViewWindow(shell, p, "lotus", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.7,
    h: 1.52,
    cols: 2,
    rows: 1,
    frame: p.woodDark,
  });
  // 后墙花架：三层，每层一排颜色的花盆。
  addBox(shell, p.woodDark, 4.4, 1.84, 0.14, 2.86, 2.05, -5.04);
  for (const y of [1.42, 2.04, 2.66]) {
    addBox(shell, p.woodDark, 4.35, 0.085, 0.42, 2.86, y - 0.04, -4.93);
  }
  for (const x of [0.62, 2.86, 5.1]) {
    addBox(shell, p.wood, 0.12, 1.86, 0.41, x, 2.03, -4.93);
  }
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) {
      const x = 0.9 + i * 1.28 + (r % 2) * 0.08;
      addPottedPlant(
        shell,
        p,
        x,
        -4.76,
        0.38,
        [p.red, p.gold, p.egg, p.celadon, p.jarBlue][(i + r) % 5],
      );
    }
  }
  // 花台：木台面上摆着插好的瓶花与青花小碗。
  addSquareTable(shell, p, -1.95, 0.8, { w: 1.82, d: 0.83, h: 0.84 });
  for (const [x, z] of [
    [-2.45, 0.68],
    [-1.76, 0.98],
    [-1.18, 0.74],
  ]) {
    addCurio(
      shell,
      p,
      x,
      0.85,
      z - 0.04,
      "bottle",
      0.9,
      [p.jarBlue, p.celadon, p.ceramic][Math.round(Math.abs(x) * 10) % 3],
    );
    addPottedPlant(
      shell,
      p,
      x,
      z,
      0.38,
      [p.red, p.gold, p.celadon][Math.round(Math.abs(z) * 13) % 3],
    );
  }
  addStools(shell, p, -1.95, 0.8, [[0.3, 0.72]]);
  const counter = addShopCounter(shell, p, {
    x: 2.15,
    z: 1.86,
    w: 3.6,
    d: 1.02,
    plaque: "山花满架",
    plaqueColors: { background: "#475840", foreground: "#ecd494" },
  });
  for (const [x, m, sc] of [
    [1.05, p.red, 0.72],
    [1.52, p.gold, 0.6],
    [3.9, p.jarBlue, 0.74],
  ]) {
    addPottedPlant(counter, p, x, 1.8, sc, m);
  }
  addBox(counter, p.redDark, 0.57, 0.035, 0.39, 2.78, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.24, 0.022, 0.34, 2.66, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.24, 0.022, 0.34, 2.9, 1.11, 1.81);
  for (const [x, z, m] of [
    [-6.25, 2.65, p.red],
    [-6.3, 1.55, p.gold],
    [-0.28, 3.76, p.celadon],
    [5.72, 2.6, p.red],
    [4.93, 3.82, p.gold],
  ])
    addPottedPlant(shell, p, x, z, 0.78, m);
  addHangingLamp(shell, p, -1.2, 3.47, -1.18, 0.82);
  addHangingLamp(shell, p, 4.1, 3.45, -1.05, 0.82);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 2.15,
    z: 0.55,
    work: "arrange",
    seed: 971,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 972,
    firstDelay: 1.4,
    works: [
      "arrange",
      "pour",
      "sort",
      "arrange",
      "sort",
      "write",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚画坊 */
export function buildQinglanPaintingShopInterior() {
  const room = Q.qinglanPaintingShop;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xebe3d3,
    rugColor: 0xaeb8ae,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.7,
    h: 1.52,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  // 一幅一幅挂在壁上的旧作。
  for (const [x, y, kind, w, h] of [
    [-2.0, 2.55, "lake", 1.18, 0.96],
    [2.15, 2.6, "lotus", 1.02, 0.9],
    [4.25, 2.44, "mountain", 1.2, 0.98],
  ]) {
    addBox(shell, p.woodDark, w + 0.15, h + 0.17, 0.06, x, y, -5.1);
    addPlane(
      shell,
      new T.MeshStandardMaterial({
        map: viewTexture(kind),
        color: 0xffffff,
        roughness: 0.93,
      }),
      w,
      h,
      x,
      y,
      -5.06,
    );
    addBox(
      shell,
      p.woodLight,
      0.055,
      0.22,
      0.05,
      x - w / 2 - 0.11,
      y + h / 2 + 0.07,
      -5.04,
    );
    addBox(
      shell,
      p.woodLight,
      0.055,
      0.22,
      0.05,
      x + w / 2 + 0.11,
      y + h / 2 + 0.07,
      -5.04,
    );
  }
  // 大画案，主人站在案后。
  addBox(shell, p.woodDark, 3.1, 0.75, 1.02, -1.65, 0.42, -0.55);
  addBox(shell, p.wood, 3.27, 0.11, 1.13, -1.65, 0.85, -0.55);
  addBox(shell, p.paperLight, 1.85, 0.028, 0.67, -1.65, 0.925, -0.55);
  addBox(shell, p.ink, 0.71, 0.024, 0.035, -1.93, 0.945, -0.55).rotation.y =
    0.33;
  addBox(shell, p.ink, 0.52, 0.022, 0.03, -1.4, 0.945, -0.6).rotation.y = -0.23;
  for (const [x, y] of [
    [-2.85, 0.93],
    [-2.67, 0.93],
    [-2.48, 0.93],
  ]) {
    addBox(shell, p.ink, 0.026, 0.3, 0.026, x, y + 0.02, -0.6).rotation.z =
      (x + 2.7) * 1.7;
  }
  addCurio(shell, p, -2.67, 0.915, -0.57, "jar", 0.75, p.jarBlue);
  addBox(shell, p.paperLight, 0.55, 0.035, 0.36, -0.4, 0.93, -0.55).rotation.y =
    -0.1;
  addCurio(shell, p, 0.38, 0.88, -0.55, "bottle", 0.9, p.jarBrown);
  for (const [x, z] of [
    [-5.9, 2.8],
    [-0.25, 3.78],
    [5.68, 2.65],
  ])
    addPottedPlant(shell, p, x, z, 0.78, p.greenLight);
  addStools(shell, p, -1.65, -0.55, [[0.32, 0.94]]);
  addHangingLamp(shell, p, -1.3, 3.46, -1.18, 0.82);
  addHangingLamp(shell, p, 3.9, 3.45, -1.05, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: -1.65,
    z: -1.4,
    work: "write",
    seed: 981,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 982,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sort",
      "sweep",
      "arrange",
      "write",
      "sort",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚织坊 */
export function buildQinglanWeavingShopInterior() {
  const room = Q.qinglanWeavingShop;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xebe3d1,
    rugColor: 0xb5bca4,
  });
  addLoom(shell, p, -4.65, -3.72, 0.92);
  addLoom(shell, p, 4.84, -3.58, 0.84);
  // 两架织机之间挂着染好的山纹布。
  addBox(shell, p.woodDark, 3.25, 0.1, 0.16, 0.0, 2.98, -4.66);
  const cloths = [p.greenLight, p.jarBlue, p.red, p.gold, p.celadon, p.green];
  for (let i = 0; i < 5; i++) {
    addBox(
      shell,
      cloths[i],
      0.49,
      1.27 + (i % 2) * 0.16,
      0.028,
      -1.1 + i * 0.55,
      2.29 - (i % 2) * 0.08,
      -4.5,
    );
  }
  // 线架与布卷。
  addBox(shell, p.woodDark, 0.16, 1.7, 0.14, -6.35, 1.9, -1.34);
  for (const y of [1.34, 1.77, 2.2, 2.63]) {
    addBox(shell, p.woodLight, 1.0, 0.07, 0.07, -5.92, y, -1.34);
    for (let i = 0; i < 4; i++)
      addSphere(
        shell,
        cloths[i],
        -6.27 + i * 0.22,
        y + 0.09,
        -1.34,
        0.085,
        0.1,
        0.085,
        false,
      );
  }
  addSquareTable(shell, p, -1.95, 0.8, { w: 1.8, d: 0.82, h: 0.8 });
  for (const [x, m] of [
    [-2.48, cloths[0]],
    [-2.12, cloths[2]],
    [-1.74, cloths[1]],
    [-1.36, cloths[3]],
  ])
    addTextileRoll(shell, p, x, 0.94, 0.8, m, 0.72);
  addStools(shell, p, -1.95, 0.8, [[0.46, 0.74]]);
  const counter = addShopCounter(shell, p, {
    x: 1.75,
    z: 1.86,
    w: 4.25,
    d: 1.02,
    plaque: "青岚织坊",
    plaqueColors: { background: "#3d5345", foreground: "#ecd28e" },
  });
  for (const [x, m] of [
    [0.0, cloths[4]],
    [0.38, cloths[2]],
    [0.76, cloths[0]],
  ])
    addTextileRoll(counter, p, x, 1.17, 1.76, m, 0.68);
  addCurio(counter, p, 2.1, 1.08, 1.77, "box", 0.97, p.paper);
  addBox(counter, p.redDark, 0.65, 0.035, 0.4, 3.05, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 2.9, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.21, 1.11, 1.82);
  for (const [x, z, m] of [
    [-6.18, 2.75, p.jarBlue],
    [5.65, 2.55, p.red],
    [4.74, 3.82, p.green],
  ])
    addPottedPlant(shell, p, x, z, 0.7, m);
  addHangingLamp(shell, p, -1.2, 3.46, -1.18, 0.82);
  addHangingLamp(shell, p, 4.1, 3.45, -1.08, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 1.75,
    z: 0.55,
    work: "sew",
    seed: 991,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 992,
    firstDelay: 1.4,
    works: [
      "arrange",
      "weave",
      "sort",
      "arrange",
      "weave",
      "write",
      "sort",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚牢狱 */
export function buildQinglanPrisonInterior() {
  const room = Q.qinglanPrison;
  const p = qinglanPalette({
    plaster: 0xd7d2c4,
    wood: 0x594b41,
    woodDark: 0x2d2925,
    woodLight: 0x8a7a66,
    woodPale: 0xa79680,
    floor: 0x62645f,
    floorAlt: 0x6d6f69,
    floorDark: 0x42443f,
    green: 0x49574e,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe4dfd2,
    rug: false,
    floor: "stone",
  });
  // 左侧两间石牢，以铁栅隔开。
  addBox(shell, p.stoneDark, 3.55, 2.25, 0.15, -4.6, 1.14, -4.99);
  addBox(shell, p.stoneDark, 0.17, 2.35, 3.14, -6.45, 1.2, -3.46);
  addBox(shell, p.stoneDark, 0.14, 2.35, 3.14, -2.77, 1.2, -3.46);
  addBox(shell, p.stoneDark, 3.76, 0.18, 0.22, -4.6, 2.32, -2.15);
  addBox(shell, p.stoneDark, 3.76, 0.18, 0.22, -4.6, 0.12, -2.15);
  for (let i = 0; i < 13; i++) {
    addBox(shell, p.ink, 0.065, 2.08, 0.065, -6.3 + i * 0.285, 1.2, -2.15);
  }
  addBox(shell, p.ink, 0.07, 2.08, 0.07, -4.57, 1.2, -1.93);
  addBox(shell, p.ink, 0.085, 0.26, 0.11, -4.57, 1.36, -1.83);
  addSphere(shell, p.brass, -4.57, 1.31, -1.765, 0.09, 0.09, 0.035, false);
  addBox(shell, p.ink, 3.47, 0.07, 0.07, -4.6, 1.36, -2.13);
  // 石牢内的草席、陶碗与小窗。
  addBox(shell, p.woodPale, 1.26, 0.075, 0.72, -5.43, 0.1, -3.72);
  addBox(shell, p.woodPale, 1.22, 0.075, 0.69, -3.67, 0.1, -3.72);
  addCurio(shell, p, -6.05, 0.05, -3.12, "bowl", 0.8, p.ceramic);
  addCurio(shell, p, -3.58, 0.05, -3.12, "bowl", 0.8, p.ceramic);
  addViewWindow(shell, p, "mountain", {
    x: -4.6,
    y: 2.74,
    z: -5.02,
    w: 3.15,
    h: 0.74,
    cols: 2,
    rows: 1,
    frame: p.ink,
  });
  addSign(shell, "明刑弼教", {
    x: 2.75,
    y: 3.14,
    w: 2.6,
    h: 0.52,
    fontSize: 92,
    background: "#39403b",
    foreground: "#e5cd91",
    border: "#a58d61",
    seal: false,
  });
  // 牢头登记桌与钥匙板。
  addShopCounter(shell, p, {
    x: 2.55,
    z: 1.82,
    w: 3.4,
    d: 1.0,
    plaque: "青岚牢狱",
    plaqueColors: { background: "#39403b", foreground: "#e9cf8e" },
  });
  addBox(shell, p.woodDark, 0.14, 1.72, 0.12, 4.92, 1.94, -2.15);
  for (let i = 0; i < 5; i++) {
    addBox(
      shell,
      p.woodLight,
      0.42,
      0.065,
      0.055,
      4.74,
      2.58 - i * 0.28,
      -2.02,
    );
    addSphere(
      shell,
      p.brass,
      4.94,
      2.56 - i * 0.28,
      -1.97,
      0.055,
      0.08,
      0.03,
      false,
    );
  }
  addBox(shell, p.paperLight, 0.47, 0.58, 0.035, 4.92, 1.64, -2.04).rotation.z =
    0.04;
  addBox(shell, p.paperLight, 0.3, 0.4, 0.04, 2.0, 1.88, -4.97);
  addHangingLamp(shell, p, 2.5, 3.45, -1.12, 0.77, 0xffb46c);
  addHangingLamp(shell, p, -1.32, 3.47, -1.1, 0.74, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.93,
    x: 2.55,
    z: 0.55,
    work: "write",
    seed: 1001,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 0,
    seed: 1002,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sweep",
      "sort",
      "arrange",
      "write",
      "sort",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  actors.push(
    addExtraFixed(scene, room.guests[0], {
      kind: 4,
      scale: 0.84,
      x: -5.2,
      z: -3.45,
      face: 0.1,
      work: "write",
      seed: 1003,
    }),
  );
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚酒楼 */
export function buildQinglanRestaurantInterior() {
  const room = Q.qinglanRestaurant;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee3ce,
    rugColor: 0xb5a68a,
  });
  addRoundTeaTable(shell, p, -4.85, 1.42, 0.88);
  addRoundTeaTable(shell, p, -2.1, 1.0, 0.92);
  addSquareTable(shell, p, -4.4, 3.1, { w: 1.58, d: 0.72, h: 0.8 });
  addStools(shell, p, -4.4, 3.1, [[0.35, 0.62]]);
  // 柜台后的酒坛架。
  addBox(shell, p.woodDark, 4.35, 1.88, 0.13, 2.72, 2.04, -5.04);
  for (const y of [1.38, 2.02, 2.66]) {
    addBox(shell, p.woodDark, 4.28, 0.085, 0.42, 2.72, y - 0.04, -4.93);
  }
  for (const x of [0.57, 2.72, 4.87]) {
    addBox(shell, p.wood, 0.11, 1.9, 0.41, x, 2.04, -4.93);
  }
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) {
      addCurio(
        shell,
        p,
        0.93 + i * 1.18,
        [1.44, 2.08, 2.72][r],
        -4.8,
        r === 0 ? "jar" : i % 2 ? "bottle" : "jar",
        r === 0 ? 1.18 : 1.0,
        [p.jarBrown, p.jarBlue, p.ceramic, p.green][(i + r) % 4],
      );
    }
  }
  const counter = addShopCounter(shell, p, {
    x: 2.25,
    z: 1.86,
    w: 3.7,
    d: 1.02,
    plaque: "山城酒香",
    plaqueColors: { background: "#5e4128", foreground: "#efd38d" },
  });
  addCurio(counter, p, 0.88, 1.08, 1.79, "jar", 1.24, p.jarBrown);
  addCurio(counter, p, 1.38, 1.08, 1.72, "jar", 0.93, p.jarBlue);
  addBox(counter, p.woodDark, 0.73, 0.04, 0.42, 2.17, 1.085, 1.81);
  for (let i = 0; i < 3; i++) {
    addSphere(
      counter,
      [p.egg, p.red, p.gold][i],
      1.95 + i * 0.17,
      1.15,
      1.8,
      0.08,
      0.045,
      0.08,
      false,
    );
  }
  addBox(counter, p.redDark, 0.59, 0.035, 0.4, 3.55, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 3.43, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 3.67, 1.11, 1.82);
  addHangingLamp(shell, p, -1.15, 3.46, -1.16, 0.83);
  addHangingLamp(shell, p, 4.1, 3.44, -1.04, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 2.25,
    z: 0.55,
    work: "pour",
    seed: 1011,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1012,
    firstDelay: 1.35,
    start: 1,
    works: [
      "serve",
      "pour",
      "serve",
      "sweep",
      "sort",
      "arrange",
      "write",
      "serve",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚山神庙 */
export function buildQinglanMountainShrineInterior() {
  const room = Q.qinglanMountainShrine;
  const p = qinglanPalette({
    plaster: 0xe5dcc7,
    wood: 0x664635,
    woodDark: 0x34251f,
    woodLight: 0x997652,
    woodPale: 0xba9972,
    green: 0x426554,
    red: 0xa64933,
    gold: 0xd1aa5e,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xebe3d1,
    rugColor: 0xaeb09a,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.78,
    z: -5.02,
    w: 3.55,
    h: 1.5,
    cols: 2,
    rows: 1,
    frame: p.woodDark,
  });
  // 山神像：石座、袍身、金冠与长须。
  addBox(shell, p.stoneDark, 2.25, 0.5, 1.22, -1.67, 0.25, -3.55);
  addBox(shell, p.stone, 2.02, 0.22, 1.05, -1.67, 0.58, -3.55);
  const robe = new T.Mesh(
    new T.CylinderGeometry(0.48, 0.7, 1.55, 12),
    p.greenDark,
  );
  robe.position.set(-1.67, 1.43, -3.55);
  robe.castShadow = true;
  shell.add(robe);
  addSphere(shell, p.stoneLight, -1.67, 2.43, -3.55, 0.34, 0.39, 0.31);
  addSphere(shell, p.ink, -1.67, 2.16, -3.24, 0.25, 0.29, 0.17);
  addBox(shell, p.gold, 0.82, 0.14, 0.2, -1.67, 2.82, -3.47);
  for (const dx of [-0.29, 0, 0.29]) {
    addBox(shell, p.gold, 0.1, 0.35, 0.1, -1.67 + dx, 3.0, -3.47);
  }
  for (const dx of [-0.63, 0.63]) {
    addSphere(shell, p.stoneLight, -1.67 + dx, 1.79, -3.26, 0.2, 0.16, 0.22);
    addBox(shell, p.stoneLight, 0.17, 0.66, 0.18, -1.67 + dx, 1.3, -3.22);
  }
  addSphere(shell, p.ink, -1.8, 2.52, -3.28, 0.035, 0.03, 0.025, false);
  addSphere(shell, p.ink, -1.54, 2.52, -3.28, 0.035, 0.03, 0.025, false);
  // 供案与香炉。
  addBox(shell, p.woodDark, 2.26, 0.83, 0.65, -1.67, 0.42, -2.3);
  addBox(shell, p.wood, 2.43, 0.11, 0.8, -1.67, 0.87, -2.3);
  addBox(shell, p.gold, 0.48, 0.27, 0.28, -1.67, 1.04, -2.3);
  addSphere(shell, p.brass, -1.67, 1.25, -2.3, 0.26, 0.12, 0.22, false);
  for (const x of [-2.25, -1.09]) addCandleStand(shell, p, x, -2.32, 0.99);
  for (const x of [-2.66, -1.0])
    addBox(shell, p.red, 0.2, 0.29, 0.29, x, 1.03, -2.3);
  // 廊柱、红绳与纸灯。
  for (const x of [-5.35, 2.08]) {
    const col = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.19, 3.6, 12),
      p.redDark,
    );
    col.position.set(x, 1.83, -3.35);
    col.castShadow = true;
    shell.add(col);
  }
  for (const x of [-4.65, -2.8, -0.45]) {
    addBox(shell, p.red, 0.035, 0.88, 0.035, x, 2.89, -4.8);
    for (let i = 0; i < 3; i++)
      addSphere(
        shell,
        p.gold,
        x,
        2.46 - i * 0.14,
        -4.8,
        0.075,
        0.1,
        0.06,
        false,
      );
  }
  addBox(shell, p.woodDark, 1.86, 0.16, 0.3, 4.05, 0.84, -2.1);
  addBox(shell, p.wood, 2.03, 0.08, 0.39, 4.05, 0.95, -2.1);
  for (let i = 0; i < 3; i++)
    addCurio(
      shell,
      p,
      3.5 + i * 0.55,
      0.99,
      -2.12,
      "bowl",
      0.82,
      [p.ceramic, p.brass, p.red][i],
    );
  addHangingLamp(shell, p, -1.0, 3.42, -1.12, 0.82, 0xffb46c);
  addHangingLamp(shell, p, 4.45, 3.45, -1.05, 0.8, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.85,
    z: 0.55,
    work: "polish",
    seed: 1021,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1022,
    firstDelay: 1.5,
    works: [
      "sweep",
      "arrange",
      "sort",
      "arrange",
      "polish",
      "sort",
      "sweep",
      "write",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 松烟墨坊 */
export function buildQinglanInkWorkshopInterior() {
  const room = Q.qinglanInkWorkshop;
  const p = qinglanPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe6e0d1,
    rugColor: 0xa9b2a3,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.5,
    h: 1.45,
    cols: 2,
    rows: 1,
    frame: p.woodDark,
  });
  // 晾墨架：一层层乌亮的松烟墨锭。
  for (const x of [0.72, 2.74, 4.78])
    addBox(shell, p.woodDark, 0.12, 1.92, 0.12, x, 2.04, -4.65);
  for (const y of [1.22, 1.73, 2.24, 2.75]) {
    addBox(shell, p.woodDark, 4.3, 0.085, 0.48, 2.75, y, -4.68);
    for (let i = 0; i < 7; i++) {
      addBox(
        shell,
        i % 4 === 0 ? p.woodDark : p.ink,
        0.29,
        0.045,
        0.19,
        1.0 + i * 0.58,
        y + 0.075,
        -4.67 + (i % 2) * 0.035,
      );
      addBox(
        shell,
        p.gold,
        0.12,
        0.012,
        0.018,
        1.0 + i * 0.58,
        y + 0.1,
        -4.56,
        {
          shadow: false,
        },
      );
    }
  }
  // 墨案：墨模、杵臼与砚池。
  addBox(shell, p.woodDark, 2.75, 0.78, 0.98, -1.95, 0.43, -0.45);
  addBox(shell, p.wood, 2.93, 0.12, 1.11, -1.95, 0.86, -0.45);
  addBox(shell, p.woodDark, 0.89, 0.26, 0.38, -2.55, 1.02, -0.48);
  addBox(shell, p.ink, 0.72, 0.07, 0.28, -2.55, 1.17, -0.48);
  addBox(shell, p.gold, 0.25, 0.025, 0.035, -2.55, 1.21, -0.48);
  for (const [x, z] of [
    [-1.93, -0.36],
    [-1.52, -0.54],
  ]) {
    const mold = addBox(shell, p.woodDark, 0.28, 0.088, 0.42, x, 0.97, z);
    mold.rotation.y = x * 0.16;
  }
  addBox(shell, p.woodDark, 0.33, 0.23, 0.27, -0.98, 1.04, -0.45);
  addSphere(shell, p.ink, -0.98, 1.18, -0.45, 0.22, 0.085, 0.18, false);
  addBox(shell, p.woodLight, 0.57, 0.1, 0.1, -0.5, 0.96, -0.46).rotation.z =
    0.35;
  addCurio(shell, p, -1.47, 0.92, -0.76, "jar", 0.92, p.jarBrown);
  // 小窑与炭堆。
  addBox(shell, p.stoneDark, 1.75, 1.1, 1.0, 4.22, 0.6, -2.66);
  addBox(shell, p.stone, 1.86, 0.13, 1.1, 4.22, 1.2, -2.66);
  addBox(shell, mat(0x211d1a), 0.62, 0.48, 0.08, 4.22, 0.63, -2.11);
  const fire = new T.MeshStandardMaterial({
    color: 0xe8752e,
    emissive: 0xff5412,
    emissiveIntensity: 1.1,
    flatShading: true,
  });
  addBox(shell, fire, 0.45, 0.23, 0.06, 4.22, 0.52, -2.06);
  for (let i = 0; i < 7; i++)
    addSphere(
      shell,
      p.ink,
      4.93 + Math.sin(i * 2.4) * 0.2,
      0.09 + (i % 2) * 0.08,
      -1.45 + Math.cos(i * 1.8) * 0.2,
      0.14,
      0.1,
      0.14,
      false,
    );
  addBox(shell, p.woodDark, 0.9, 0.17, 0.65, 5.26, 0.08, -1.48);
  addHangingLamp(shell, p, -1.2, 3.45, -1.15, 0.82);
  addHangingLamp(shell, p, 2.9, 3.42, -1.15, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.93,
    x: -1.95,
    z: -1.3,
    work: "hammer",
    seed: 1031,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1032,
    firstDelay: 1.5,
    works: [
      "arrange",
      "polish",
      "sort",
      "write",
      "arrange",
      "sweep",
      "sort",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江城门 */
export function buildLinjiangGateInterior() {
  const room = L.linjiangGate;
  const p = linjiangPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeae3d3,
    rug: false,
    floor: "stone",
  });
  // 高大的临江门闩：两扇厚木门、铜钉与门环。
  for (const x of [-4.9, -2.55]) {
    addBox(shell, p.woodDark, 2.16, 2.54, 0.24, x, 1.4, -4.93);
    for (let i = 0; i < 3; i++) {
      addBox(shell, p.wood, 2.1, 0.07, 0.06, x, 0.45 + i * 0.84, -4.78, {
        shadow: false,
      });
    }
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        addSphere(
          shell,
          p.brass,
          x - 0.65 + c * 0.65,
          0.76 + r * 0.66,
          -4.79,
          0.055,
          0.055,
          0.04,
          false,
        );
      }
    }
    const ring = new T.Mesh(new T.TorusGeometry(0.18, 0.036, 5, 16), p.brass);
    ring.position.set(x, 1.37, -4.73);
    ring.rotation.y = Math.PI / 2;
    shell.add(ring);
  }
  addBox(shell, p.woodDark, 5.16, 0.27, 0.36, -3.73, 2.88, -4.9);
  addBox(shell, p.stoneDark, 5.45, 0.48, 0.62, -3.73, 0.21, -4.68);
  addBox(shell, p.stone, 5.25, 0.12, 0.72, -3.73, 0.48, -4.62);
  // 城楼绞盘与关防桌。
  addBox(shell, p.woodDark, 0.22, 1.65, 0.25, 3.15, 0.84, -3.9);
  addBox(shell, p.woodDark, 0.22, 1.65, 0.25, 4.83, 0.84, -3.9);
  const drum = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 1.32, 14), p.wood);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(3.99, 1.04, -3.9);
  drum.castShadow = true;
  shell.add(drum);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    addBox(
      shell,
      p.woodLight,
      0.085,
      0.85,
      0.085,
      3.99 + Math.cos(angle) * 0.78,
      1.04 + Math.sin(angle) * 0.78,
      -3.9,
    ).rotation.z = angle;
  }
  addBox(shell, p.woodDark, 0.1, 1.3, 0.1, 3.0, 1.11, -3.03).rotation.z = 0.94;
  addBox(shell, p.woodDark, 0.1, 1.3, 0.1, 4.97, 1.11, -3.03).rotation.z =
    -0.94;
  // 墙上弩机与箭囊。
  addBox(shell, p.woodDark, 2.1, 0.14, 0.22, 0.1, 2.47, -4.93);
  addBox(shell, p.wood, 0.81, 0.17, 0.25, 0.1, 2.23, -4.77);
  addBox(shell, p.brass, 0.065, 1.32, 0.06, 0.1, 2.16, -4.62);
  addBox(shell, p.ink, 0.75, 0.045, 0.045, 0.1, 2.5, -4.61);
  addBox(shell, p.redDark, 0.34, 1.1, 0.24, 1.44, 1.4, -4.87);
  for (let i = 0; i < 5; i++) {
    addBox(shell, p.woodLight, 0.03, 1.04, 0.03, 1.33 + i * 0.055, 1.92, -4.74);
    addBox(
      shell,
      p.stoneLight,
      0.08,
      0.18,
      0.035,
      1.33 + i * 0.055,
      2.49,
      -4.74,
    );
  }
  addSign(shell, "守土安民", {
    x: 2.5,
    y: 3.1,
    w: 2.44,
    h: 0.5,
    fontSize: 92,
    background: "#3c4f50",
    foreground: "#efd28f",
    border: "#b59a61",
    seal: false,
  });
  addShopCounter(shell, p, {
    x: 2.42,
    z: 1.82,
    w: 3.6,
    d: 1.0,
    plaque: "城楼关防",
    plaqueColors: { background: "#3c4f50", foreground: "#efd28f" },
  });
  addBox(shell, p.paper, 0.82, 0.026, 0.47, 1.28, 1.105, 1.81);
  addBox(shell, p.paperLight, 0.32, 0.026, 0.36, 1.15, 1.133, 1.82).rotation.y =
    0.15;
  addBox(shell, p.red, 0.17, 0.035, 0.07, 1.58, 1.12, 1.82);
  addCurio(shell, p, 2.45, 1.08, 1.77, "jar", 1.04, p.jarBlue);
  addBox(shell, p.ink, 0.34, 0.05, 0.13, 3.14, 1.1, 1.75);
  addBox(shell, p.woodLight, 0.45, 0.07, 0.16, 3.13, 1.15, 1.75);
  addBox(shell, p.redDark, 0.58, 0.035, 0.38, 3.86, 1.085, 1.82);
  addBox(shell, p.paperLight, 0.25, 0.022, 0.32, 3.75, 1.11, 1.82);
  addBox(shell, p.paperLight, 0.25, 0.022, 0.32, 3.98, 1.11, 1.82);
  addHangingLamp(shell, p, -1.0, 3.47, -1.1, 0.82, 0xffb46c);
  addHangingLamp(shell, p, 4.4, 3.48, -1.0, 0.82, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.94,
    x: 2.42,
    z: 0.55,
    work: "write",
    seed: 1101,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 0,
    seed: 1102,
    firstDelay: 1.5,
    works: [
      "polish",
      "sweep",
      "arrange",
      "sort",
      "arrange",
      "write",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江鱼集市 */
export function buildLinjiangFishMarketInterior() {
  const room = L.linjiangFishMarket;
  const p = linjiangPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe8e3d5,
    rug: false,
    floor: "stone",
  });
  // 三个一字排开的鱼摊，各有鱼筐、清晨水牌与秤。
  for (const [i, x, w, label, m] of [
    [0, -4.9, 2.25, "鲫鱼 鲜", p.fishSilver],
    [1, -2.05, 2.18, "湖虾 活", p.fishGold],
    [2, 3.95, 2.34, "白鱼 新", p.fishBlue],
  ]) {
    addBox(shell, p.woodDark, w, 0.81, 1.08, x, 0.44, -3.65);
    addBox(shell, p.wood, w + 0.16, 0.12, 1.19, x, 0.89, -3.65);
    addBox(shell, p.woodLight, w + 0.22, 0.055, 1.25, x, 0.975, -3.65);
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.39, 0.31, 0.24, 12, 1, true),
      p.woodPale,
    );
    basket.material = p.woodPale.clone();
    basket.material.side = T.DoubleSide;
    basket.position.set(x - 0.38, 1.12, -3.6);
    shell.add(basket);
    for (let j = 0; j < 2; j++) {
      addFish(
        shell,
        m,
        x - 0.45 + j * 0.23,
        1.15 + j * 0.047,
        -3.6 + (j % 2) * 0.12,
        0.58 - j * 0.07,
        0.22 + j * 0.6,
      );
    }
    if (i === 1) {
      for (let j = 0; j < 7; j++)
        addSphere(
          shell,
          p.fishGold,
          x + 0.34 + (j % 3) * 0.1,
          1.07 + (j % 2) * 0.035,
          -3.68 + (j % 2) * 0.11,
          0.09,
          0.055,
          0.11,
          false,
        );
    } else {
      addFish(shell, m, x + 0.42, 1.065, -3.65, 0.66, 2.2);
    }
    addBox(shell, p.wood, 0.065, 0.41, 0.065, x + 0.79, 1.11, -3.62);
    addBox(shell, p.paper, 0.41, 0.27, 0.035, x + 0.79, 1.38, -3.62);
    addSign(shell, label, {
      x,
      y: 2.46,
      w: 1.21,
      h: 0.35,
      fontSize: 68,
      background: "#315964",
      foreground: "#f1d894",
      border: "#ba9a60",
      seal: false,
    });
  }
  // 碎冰与木桶。
  for (const [x, z] of [
    [-5.82, -2.6],
    [5.8, -2.44],
  ]) {
    const bucket = new T.Mesh(
      new T.CylinderGeometry(0.28, 0.23, 0.37, 12),
      p.woodPale,
    );
    bucket.position.set(x, 0.23, z);
    bucket.castShadow = true;
    shell.add(bucket);
    addSphere(shell, p.fishSilver, x, 0.44, z, 0.22, 0.05, 0.22, false);
  }
  // 秤台与摊主。
  const counter = addShopCounter(shell, p, {
    x: 2.1,
    z: 1.82,
    w: 3.8,
    d: 1.0,
    plaque: "临江鱼集市",
    plaqueColors: { background: "#2d5360", foreground: "#efd38c" },
  });
  const scale = new T.Group();
  scale.position.set(0.92, 1.08, 1.76);
  addBox(scale, p.woodDark, 0.62, 0.075, 0.19, 0, 0.04, 0);
  addBox(scale, p.woodLight, 0.075, 0.67, 0.075, 0, 0.36, 0);
  addBox(scale, p.brass, 0.82, 0.042, 0.042, 0, 0.71, 0);
  for (const side of [-1, 1]) {
    addBox(scale, p.brass, 0.018, 0.32, 0.018, side * 0.34, 0.55, 0);
    addBox(scale, p.ink, 0.34, 0.034, 0.25, side * 0.34, 0.37, 0);
  }
  counter.add(scale);
  addFish(counter, p.fishSilver, 2.12, 1.14, 1.74, 0.78, 0.16);
  addBox(counter, p.woodDark, 0.72, 0.075, 0.52, 2.12, 1.09, 1.74);
  for (let i = 0; i < 3; i++)
    addTextileRoll(
      counter,
      p,
      2.94 + i * 0.19,
      1.19,
      1.78,
      [p.jarBlue, p.celadon, p.paper][i],
      0.71,
    );
  addCurio(counter, p, 3.58, 1.08, 1.8, "jar", 1.05, p.jarBrown);
  addBox(counter, p.redDark, 0.6, 0.035, 0.4, 4.02, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.27, 0.024, 0.34, 3.9, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.27, 0.024, 0.34, 4.14, 1.11, 1.82);
  addHangingLamp(shell, p, -1.1, 3.48, -1.14, 0.83);
  addHangingLamp(shell, p, 4.05, 3.45, -1.05, 0.8);
  addHangingLamp(shell, p, -4.3, 3.45, -1.14, 0.78);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 2.1,
    z: 0.55,
    work: "weigh",
    seed: 1111,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1112,
    firstDelay: 1.3,
    works: [
      "sort",
      "arrange",
      "pour",
      "arrange",
      "sort",
      "write",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 湖田售米处 */
export function buildLinjiangRiceSaleInterior() {
  const room = L.linjiangRiceSale;
  const p = linjiangPalette({ green: 0x4d6b55 });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee5ce,
    rugColor: 0xc5b58e,
  });
  addViewWindow(shell, p, "lake", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.8,
    h: 1.5,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 谷袋堆与一把大秤。
  const sackMat = mat(0xd0b986);
  const sackMat2 = mat(0xc2a976);
  for (const [x, z, rx, ry, rz, m] of [
    [-6.26, 2.55, 0.4, 0.27, 0.34, sackMat],
    [-5.65, 2.85, 0.38, 0.25, 0.3, sackMat2],
    [-6.34, 3.19, 0.34, 0.22, 0.3, sackMat],
    [-6.18, -2.72, 0.38, 0.26, 0.32, sackMat2],
    [-5.53, -2.99, 0.34, 0.23, 0.3, sackMat],
  ]) {
    const sack = addSphere(shell, m, x, 0.25, z, rx, ry, rz);
    addBox(shell, p.woodDark, 0.11, 0.05, 0.11, x, 0.5, z);
    addBox(shell, p.paperLight, 0.19, 0.1, 0.016, x, 0.24, z + rz + 0.005, {
      shadow: false,
    });
  }
  const counter = addShopCounter(shell, p, {
    x: 1.8,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "湖田新米",
    plaqueColors: { background: "#4b5736", foreground: "#efd38e" },
  });
  for (const [x, z, m] of [
    [0.1, 1.8, p.egg],
    [-0.42, 1.6, p.paperLight],
  ]) {
    const bowl = new T.Mesh(
      new T.CylinderGeometry(0.2, 0.13, 0.17, 12, 1, true),
      p.ceramic,
    );
    bowl.material = p.ceramic.clone();
    bowl.material.side = T.DoubleSide;
    bowl.position.set(x, 1.17, z);
    bowl.castShadow = true;
    counter.add(bowl);
    addSphere(counter, m, x, 1.27, z, 0.18, 0.055, 0.18, false);
  }
  addCurio(counter, p, 2.64, 1.08, 1.78, "jar", 1.15, p.jarBrown);
  addCurio(counter, p, 3.3, 1.08, 1.76, "bowl", 0.9, p.ceramic);
  addBox(counter, p.woodDark, 0.69, 0.035, 0.4, 3.82, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.35, 3.67, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.35, 3.98, 1.11, 1.82);
  // 田埂小桌与样米碟。
  addSquareTable(shell, p, -1.85, 1.05, { w: 1.75, d: 0.78, h: 0.78 });
  for (let i = 0; i < 3; i++) {
    addCurio(shell, p, -2.36 + i * 0.45, 0.78, 1.03, "bowl", 0.78, p.ceramic);
    addSphere(
      shell,
      [p.egg, p.gold, p.paperLight][i],
      -2.36 + i * 0.45,
      0.87,
      1.03,
      0.13,
      0.045,
      0.13,
      false,
    );
  }
  addStools(shell, p, -1.85, 1.05, [[0.35, 0.69]]);
  addPottedPlant(shell, p, 5.62, 2.7, 0.72, p.gold);
  addPottedPlant(shell, p, 0.45, 3.8, 0.63, p.greenLight);
  addHangingLamp(shell, p, -1.2, 3.46, -1.18, 0.82);
  addHangingLamp(shell, p, 4.1, 3.42, -1.06, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 1.8,
    z: 0.55,
    work: "weigh",
    seed: 1121,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 0,
    seed: 1122,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sort",
      "sweep",
      "arrange",
      "sort",
      "write",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江粮饷仓 */
export function buildLinjiangGranaryInterior() {
  const room = L.linjiangGranary;
  const p = linjiangPalette({ green: 0x485d4e });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe9e1d0,
    rug: false,
    floor: "stone",
  });
  addSign(shell, "临江粮饷仓", {
    x: 3.05,
    y: 3.62,
    w: 4.35,
    h: 1.04,
    fontSize: 144,
    background: "#4a4e38",
    foreground: "#f0d891",
    border: "#b99a60",
  });
  // 仓内粮袋一排排码到后墙，垫着木架。
  const sacks = [mat(0xcbb17d), mat(0xd6be8b), mat(0xbfa571)];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++) {
      const x = -5.92 + i * 1.1 + (row % 2) * 0.16;
      addSphere(
        shell,
        sacks[(i + row) % 3],
        x,
        0.32 + row * 0.37,
        -4.35,
        0.44,
        0.29,
        0.36,
      );
      addBox(shell, p.woodDark, 0.11, 0.06, 0.11, x, 0.61 + row * 0.37, -4.35);
    }
  }
  addBox(shell, p.woodDark, 6.2, 0.2, 1.04, -2.94, 0.1, -4.32);
  addBox(shell, p.wood, 6.25, 0.06, 1.08, -2.94, 0.22, -4.32);
  // 封条大木箱与两把库秤。
  addBox(shell, p.woodDark, 1.56, 0.75, 0.86, 4.35, 0.44, -3.66);
  addBox(shell, p.wood, 1.63, 0.1, 0.92, 4.35, 0.86, -3.66);
  addBox(shell, p.red, 0.24, 0.65, 0.03, 4.35, 0.47, -3.21);
  addBox(shell, p.brass, 0.2, 0.16, 0.07, 4.35, 0.55, -3.19);
  addBox(shell, p.paperLight, 0.2, 0.12, 0.02, 4.08, 0.58, -3.21);
  addBox(shell, p.brass, 0.58, 0.075, 0.38, 4.35, 0.44, -3.12);
  addBox(shell, p.woodDark, 1.24, 0.68, 0.68, 5.15, 0.36, -2.62);
  addBox(shell, p.wood, 1.29, 0.09, 0.72, 5.15, 0.75, -2.62);
  // 粮簿案与立牌。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "出入有据",
    plaqueColors: { background: "#4a4e38", foreground: "#efd490" },
  });
  addBox(counter, p.redDark, 0.77, 0.035, 0.43, 0.15, 1.085, 1.8);
  addBox(counter, p.paperLight, 0.34, 0.025, 0.37, 0.02, 1.11, 1.8);
  addBox(counter, p.paperLight, 0.34, 0.025, 0.37, 0.31, 1.11, 1.8);
  addBox(counter, p.ink, 0.45, 0.024, 0.48, 0.92, 1.1, 1.8);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.34, 0.87, 1.13, 1.8).rotation.y =
    -0.07;
  addCurio(counter, p, 1.4, 1.08, 1.78, "jar", 1.16, p.jarBrown);
  addCurio(counter, p, 2.0, 1.08, 1.82, "bowl", 0.9, p.ceramic);
  addSphere(counter, p.egg, 2.0, 1.18, 1.82, 0.16, 0.06, 0.16, false);
  addBox(counter, p.woodDark, 0.73, 0.045, 0.34, 3.08, 1.105, 1.79);
  for (let i = 0; i < 5; i++) {
    const x = 2.82 + i * 0.13;
    addBox(counter, p.ink, 0.011, 0.016, 0.27, x, 1.17, 1.79, {
      shadow: false,
    });
    for (let j = 0; j < 2; j++)
      addSphere(
        counter,
        j ? p.gold : p.red,
        x,
        1.194,
        1.72 + j * 0.08,
        0.028,
        0.022,
        0.028,
        false,
      );
  }
  // 军粮出库牌与长柄勺。
  addBox(shell, p.woodDark, 0.17, 1.82, 0.15, -6.15, 1.73, -2.4);
  const tally = signTexture("粮", {
    vertical: true,
    width: 160,
    height: 256,
    fontSize: 84,
    background: "#e8d8ad",
    foreground: "#4d432d",
    border: "#9f8657",
  });
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: tally,
      color: tally ? 0xffffff : 0xe8d8ad,
      roughness: 0.95,
      side: T.DoubleSide,
    }),
    0.55,
    0.86,
    -6.14,
    2.5,
    -2.31,
  );
  addHangingLamp(shell, p, -1.2, 3.45, -1.17, 0.82);
  addHangingLamp(shell, p, 4.1, 3.42, -1.06, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "write",
    seed: 1131,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1132,
    firstDelay: 1.5,
    works: [
      "sort",
      "arrange",
      "sweep",
      "arrange",
      "write",
      "sort",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 落星古庙 */
export function buildLinjiangRuinedTempleInterior() {
  const room = L.linjiangRuinedTemple;
  const p = linjiangPalette({
    plaster: 0xdad6c7,
    wood: 0x5b5245,
    woodDark: 0x34322d,
    woodLight: 0x887e6b,
    woodPale: 0xa69a84,
    floor: 0x717a73,
    floorAlt: 0x7d837a,
    floorDark: 0x4b544e,
    green: 0x5e6e58,
    greenLight: 0x8b9b7c,
    greenDark: 0x435445,
    red: 0x885347,
    redDark: 0x5f3b33,
    gold: 0xaa9760,
    celadon: 0x8ca49b,
    jarBlue: 0x647d83,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe7e2d5,
    rug: false,
    floor: "stone",
    signColors: {
      background: "#48564f",
      foreground: "#e2d4ac",
      border: "#958c67",
      fontSize: 148,
    },
  });
  addRoundView(shell, p, "lotus", {
    x: -4.63,
    y: 2.65,
    z: -5.02,
    r: 1.04,
  });
  // 裂纹：几条横在圆窗与梁柱上的旧痕。
  for (const [x, y, rz, len] of [
    [-5.32, 2.52, 0.63, 0.72],
    [-4.22, 2.86, -0.48, 0.56],
    [-4.15, 2.24, 0.72, 0.43],
  ]) {
    addBox(shell, p.ink, 0.025, len, 0.025, x, y, -4.94).rotation.z = rz;
  }
  // 落星娘娘像：旧了、缺了一臂，仍立在石座上。
  addBox(shell, p.stoneDark, 2.0, 0.46, 1.08, -1.68, 0.24, -3.68);
  addBox(shell, p.stone, 1.76, 0.18, 0.93, -1.68, 0.56, -3.68);
  const robe = new T.Mesh(
    new T.CylinderGeometry(0.43, 0.63, 1.43, 12),
    p.celadon,
  );
  robe.position.set(-1.68, 1.36, -3.68);
  robe.rotation.z = 0.035;
  robe.castShadow = true;
  shell.add(robe);
  addSphere(shell, p.stoneLight, -1.67, 2.25, -3.68, 0.31, 0.36, 0.29);
  addSphere(shell, p.ink, -1.67, 2.01, -3.4, 0.22, 0.24, 0.15);
  // 只有一侧手臂还完好。
  addSphere(shell, p.stoneLight, -2.14, 1.64, -3.4, 0.17, 0.15, 0.2);
  addBox(shell, p.stoneLight, 0.15, 0.62, 0.16, -2.14, 1.27, -3.35);
  addSphere(shell, p.stoneLight, -1.21, 1.62, -3.4, 0.12, 0.09, 0.14);
  // 缺了一角的圆光与歪斜的发冠。
  const halo = new T.Mesh(
    new T.TorusGeometry(0.55, 0.05, 5, 24, Math.PI * 1.57),
    p.gold,
  );
  halo.rotation.z = -0.75;
  halo.position.set(-1.68, 2.4, -4.03);
  shell.add(halo);
  addBox(shell, p.gold, 0.64, 0.12, 0.17, -1.75, 2.62, -3.57).rotation.z = 0.08;
  // 供案：香炉、冷灰与供果。
  addBox(shell, p.woodDark, 2.1, 0.76, 0.69, -1.68, 0.4, -2.36);
  addBox(shell, p.wood, 2.25, 0.1, 0.82, -1.68, 0.84, -2.36);
  addBox(shell, p.brass, 0.48, 0.26, 0.34, -1.68, 1.02, -2.34);
  addSphere(shell, p.stoneDark, -1.68, 1.13, -2.34, 0.25, 0.085, 0.23, false);
  addBox(shell, p.woodDark, 0.025, 0.46, 0.025, -1.82, 1.48, -2.34).rotation.z =
    0.17;
  addBox(shell, p.woodDark, 0.025, 0.43, 0.025, -1.74, 1.48, -2.34).rotation.z =
    -0.07;
  addBox(shell, p.woodDark, 0.025, 0.36, 0.025, -1.59, 1.44, -2.34).rotation.z =
    0.28;
  for (const [x, m] of [
    [-2.43, p.egg],
    [-1.13, p.red],
  ]) {
    addCurio(shell, p, x, 0.89, -2.35, "bowl", 0.85, p.ceramic);
    addSphere(shell, m, x, 0.98, -2.35, 0.12, 0.075, 0.12, false);
  }
  addCandleStand(shell, p, -2.58, -2.33, 0.96);
  addCandleStand(shell, p, -1.02, -2.33, 0.96);
  // 残缺的幡、梁木与落在地上的瓦片。
  addBox(shell, p.redDark, 0.22, 1.6, 0.025, -5.78, 2.1, -4.77).rotation.z =
    -0.13;
  addBox(shell, p.wood, 0.24, 1.3, 0.12, -6.05, 3.36, -3.2).rotation.z = -0.85;
  addBox(shell, p.woodDark, 4.9, 0.16, 0.17, -3.75, 3.23, -4.95).rotation.z =
    -0.08;
  for (const [x, z, m, ry] of [
    [-5.25, 1.95, p.stoneDark, 0.5],
    [-4.8, 2.3, p.stone, -0.4],
    [-3.95, 2.14, p.woodDark, 0.9],
    [-5.6, 2.5, p.celadon, 0.2],
  ]) {
    const tile = addBox(shell, m, 0.37, 0.07, 0.28, x, 0.07, z);
    tile.rotation.y = ry;
    tile.rotation.z = 0.05;
  }
  // 青苔、枯藤与水渍。
  for (let i = 0; i < 9; i++) {
    addSphere(
      shell,
      i % 2 ? p.green : p.greenLight,
      -6.28 + (i % 4) * 0.5,
      0.13 + (i % 3) * 0.09,
      -4.72 + Math.floor(i / 4) * 0.45,
      0.23,
      0.07,
      0.17,
      false,
    );
  }
  for (const [x, y, rz] of [
    [-6.35, 2.17, 0.06],
    [-6.25, 2.6, -0.2],
    [-6.38, 3.09, 0.1],
  ]) {
    addBox(shell, p.greenDark, 0.035, 0.65, 0.035, x, y, -4.88).rotation.z = rz;
  }
  addBox(shell, p.water, 0.66, 0.018, 0.42, 0.4, 0.06, 3.55, {
    shadow: false,
  });
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.2,
    d: 1.0,
    plaque: "落星古庙",
    plaqueColors: { background: "#48564f", foreground: "#e5d5a6" },
  });
  for (let i = 0; i < 3; i++)
    addCurio(counter, p, 0.25 + i * 0.42, 1.08, 1.8, "bowl", 0.78, p.ceramic);
  addBox(counter, p.redDark, 0.67, 0.035, 0.4, 2.15, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 2.02, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 2.3, 1.11, 1.81);
  addCurio(counter, p, 3.1, 1.08, 1.77, "jar", 1.07, p.jarBlue);
  addCandleStand(shell, p, 4.63, 2.87, 0.95);
  addHangingLamp(shell, p, 4.35, 3.43, -1.06, 0.74, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "sweep",
    seed: 1141,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1142,
    firstDelay: 1.5,
    works: [
      "sweep",
      "arrange",
      "sort",
      "arrange",
      "write",
      "sweep",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江酒坊 */
export function buildLinjiangWineryInterior() {
  const room = L.linjiangWinery;
  const p = linjiangPalette({ green: 0x4a5f4e });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xece2cf,
    rugColor: 0xb7a382,
  });
  addSign(shell, "临江酒坊", {
    x: 3.05,
    y: 3.62,
    w: 4.1,
    h: 1.04,
    fontSize: 148,
    background: "#5f452e",
    foreground: "#f0d58f",
    border: "#bd9d5e",
  });
  addViewWindow(shell, p, "lake", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.72,
    h: 1.48,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 大酒缸与木盖，缸口封着红布与酒曲绳。
  for (const [x, z, r, h, m] of [
    [-5.23, -3.1, 0.7, 1.24, p.jarBrown],
    [-3.72, -3.26, 0.64, 1.09, p.jarBlue],
    [4.88, -3.52, 0.68, 1.18, p.jarBrown],
  ]) {
    const vat = new T.Mesh(new T.CylinderGeometry(r, r * 0.82, h, 15), m);
    vat.position.set(x, 0.08 + h / 2, z);
    vat.castShadow = true;
    shell.add(vat);
    addBox(shell, p.woodDark, r * 1.9, 0.12, r * 1.55, x, 0.12, z);
    const rim = new T.Mesh(
      new T.TorusGeometry(r * 0.88, 0.055, 5, 18),
      p.woodLight,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, h + 0.08, z);
    shell.add(rim);
    const cloth = new T.Mesh(
      new T.CylinderGeometry(r * 0.73, r * 0.8, 0.2, 16),
      p.red,
    );
    cloth.position.set(x, h + 0.2, z);
    cloth.castShadow = true;
    shell.add(cloth);
    addBox(shell, p.woodDark, r * 1.14, 0.05, r * 0.8, x, h + 0.34, z);
  }
  // 蒸馏酒甑、灶口与白汽。
  addBox(shell, p.stoneDark, 1.76, 0.77, 1.03, 2.13, 0.4, -3.82);
  addBox(shell, p.stone, 1.89, 0.13, 1.16, 2.13, 0.86, -3.82);
  const stillPot = new T.Mesh(
    new T.CylinderGeometry(0.42, 0.34, 0.55, 16),
    mat(0x51483c, { metalness: 0.25, roughness: 0.5 }),
  );
  stillPot.position.set(1.66, 1.16, -3.8);
  stillPot.castShadow = true;
  shell.add(stillPot);
  addSphere(shell, p.brass, 1.66, 1.48, -3.8, 0.3, 0.12, 0.3, false);
  addBox(shell, p.brass, 1.0, 0.09, 0.09, 2.23, 1.47, -3.8);
  addBox(shell, p.brass, 0.09, 0.38, 0.09, 2.71, 1.29, -3.8);
  const ember = new T.MeshStandardMaterial({
    color: 0xe77b30,
    emissive: 0xff5515,
    emissiveIntensity: 1.15,
    flatShading: true,
  });
  addBox(shell, mat(0x221d19), 0.85, 0.37, 0.06, 2.55, 0.49, -2.105);
  addBox(shell, ember, 0.54, 0.22, 0.05, 2.55, 0.44, -2.07);
  const steamMat = new T.MeshBasicMaterial({
    color: 0xf5eee3,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  for (const [x, y, z, sx, sy, sz] of [
    [1.62, 1.85, -3.8, 0.2, 0.32, 0.18],
    [2.08, 1.99, -3.75, 0.24, 0.37, 0.18],
    [2.55, 1.8, -2.8, 0.18, 0.26, 0.15],
  ])
    addSphere(shell, steamMat, x, y, z, sx, sy, sz, false);
  // 后墙酒坛货架。
  addBox(shell, p.woodDark, 2.2, 1.78, 0.14, 4.02, 2.03, -5.04);
  for (const y of [1.42, 2.06, 2.7]) {
    addBox(shell, p.woodDark, 2.15, 0.085, 0.41, 4.02, y - 0.04, -4.93);
  }
  for (const x of [2.9, 4.02, 5.14]) {
    addBox(shell, p.wood, 0.11, 1.87, 0.4, x, 2.02, -4.93);
  }
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 2; i++) {
      addCurio(
        shell,
        p,
        3.46 + i * 1.1,
        [1.42, 2.06, 2.7][r],
        -4.8,
        r === 1 && i === 1 ? "jar" : "bottle",
        0.95 + (i % 2) * 0.12,
        [p.jarBrown, p.jarBlue, p.ceramic, p.green][(i + r) % 4],
      );
    }
  }
  const counter = addShopCounter(shell, p, {
    x: 1.75,
    z: 1.86,
    w: 4.35,
    d: 1.02,
    plaque: "水巷酒香",
    plaqueColors: { background: "#5f452e", foreground: "#efd38d" },
  });
  addCurio(counter, p, 0.15, 1.08, 1.78, "jar", 1.17, p.jarBrown);
  addCurio(counter, p, 0.74, 1.08, 1.8, "bottle", 1.07, p.jarBlue);
  addCurio(counter, p, 1.18, 1.08, 1.78, "bottle", 0.88, p.green);
  addBox(counter, p.woodDark, 0.73, 0.04, 0.43, 2.21, 1.085, 1.81);
  for (let i = 0; i < 3; i++)
    addSphere(
      counter,
      [p.egg, p.gold, p.red][i],
      1.99 + i * 0.21,
      1.15,
      1.8,
      0.075,
      0.045,
      0.075,
      false,
    );
  addBox(counter, p.redDark, 0.59, 0.035, 0.4, 3.66, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 3.54, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.34, 3.78, 1.11, 1.82);
  addSquareTable(shell, p, -1.92, 0.73, { w: 1.75, d: 0.78, h: 0.8 });
  addCurio(shell, p, -2.44, 0.845, 0.75, "bowl", 0.8, p.ceramic);
  addCurio(shell, p, -2.06, 0.845, 0.65, "bowl", 0.78, p.celadon);
  addCurio(shell, p, -1.65, 0.845, 0.74, "bottle", 0.82, p.jarBlue);
  addStools(shell, p, -1.92, 0.73, [[0.43, 0.7]]);
  addHangingLamp(shell, p, -1.15, 3.45, -1.15, 0.82);
  addHangingLamp(shell, p, 4.25, 3.44, -1.06, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.75,
    z: 0.55,
    work: "pour",
    seed: 1151,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1152,
    firstDelay: 1.5,
    works: [
      "arrange",
      "pour",
      "sort",
      "arrange",
      "sort",
      "write",
      "sweep",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江船灯坊 */
export function buildLinjiangLanternShopInterior() {
  const room = L.linjiangLanternShop;
  const p = linjiangPalette();
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee4d0,
    rugColor: 0xb9aa8a,
  });
  addViewWindow(shell, p, "lake", {
    x: -4.55,
    y: 2.74,
    z: -5.02,
    w: 3.65,
    h: 1.46,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 梁下悬着十来盏船灯、湖灯：大小错落、暖光一片。
  for (const [x, y, z, s, color] of [
    [-5.25, 3.56, -1.88, 0.72, 0xffb86d],
    [-3.18, 3.53, -1.64, 0.64, 0xffc98a],
    [-1.0, 3.51, -1.78, 0.67, 0xffb46c],
    [2.2, 3.52, -1.55, 0.61, 0xffcb8c],
    [4.4, 3.47, -1.22, 0.69, 0xffb571],
    [-4.65, 2.92, -3.45, 0.46, 0xffd090],
    [-3.45, 2.54, -3.8, 0.38, 0xffcf8d],
    [3.45, 2.8, -3.74, 0.44, 0xffcf8d],
  ])
    addHangingLamp(shell, p, x, y, z, s, color);
  // 成品船灯：两层木架、翘起的船头、纸舱与灯芯。
  for (const x of [1.05, 4.66]) {
    for (const z of [-1.47, -0.73])
      addBox(shell, p.woodDark, 0.09, 1.98, 0.09, x, 0.99, z);
  }
  const paperColors = [0xe67c45, 0xffcb70, 0xd85a3c].map((color) =>
    mat(color, { emissive: color, emissiveIntensity: 0.32 }),
  );
  for (let row = 0; row < 2; row++) {
    const y = 0.62 + row * 1.02;
    addBox(shell, p.wood, 3.84, 0.097, 0.96, 2.85, y, -1.1);
    addBox(shell, p.gold, 3.79, 0.033, 0.047, 2.85, y, -0.607);
    for (let col = 0; col < 3; col++) {
      const x = 1.63 + col * 1.21;
      const shade = paperColors[(row + col) % 3];
      addBox(shell, p.woodDark, 0.85, 0.12, 0.35, x, y + 0.115, -1.1);
      for (const side of [-1, 1])
        addBox(
          shell,
          p.wood,
          0.24,
          0.12,
          0.34,
          x + side * 0.436,
          y + 0.177,
          -1.1,
        ).rotation.z = side * 0.54;
      addBox(shell, shade, 0.43, 0.36, 0.29, x, y + 0.35, -1.1);
      addBox(shell, p.woodDark, 0.56, 0.043, 0.36, x, y + 0.55, -1.1);
      for (const u of [-0.19, 0, 0.19])
        addBox(shell, p.brass, 0.022, 0.36, 0.025, x + u, y + 0.35, -0.949);
      addSphere(shell, p.gold, x, y + 0.616, -1.1, 0.055, 0.065, 0.055, false);
    }
  }
  addPottedPlant(shell, p, 6.31, 3.92, 1.08, p.gold);
  // 船灯架与工作台。
  addBox(shell, p.woodDark, 3.0, 0.77, 1.0, -1.95, 0.42, -0.45);
  addBox(shell, p.wood, 3.16, 0.11, 1.1, -1.95, 0.85, -0.45);
  for (let i = 0; i < 3; i++) {
    const rim = new T.Mesh(
      new T.TorusGeometry(0.22, 0.025, 5, 16),
      p.woodLight,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-3.0 + i * 0.55, 0.93, -0.63);
    shell.add(rim);
    const shade = new T.Mesh(
      new T.CylinderGeometry(0.19, 0.22, 0.26, 12, 1, true),
      i % 2 ? p.paperLight : p.gold,
    );
    shade.material = shade.material.clone();
    shade.material.side = T.DoubleSide;
    shade.position.set(-3.0 + i * 0.55, 1.01, -0.63);
    shell.add(shade);
    addSphere(
      shell,
      i % 2 ? p.red : p.celadon,
      -3.0 + i * 0.55,
      1.04,
      -0.63,
      0.08,
      0.055,
      0.08,
      false,
    );
  }
  for (const [x, z, color] of [
    [-1.38, -0.28, p.red],
    [-1.04, -0.62, p.jarBlue],
    [-0.65, -0.4, p.greenLight],
  ]) {
    addCurio(shell, p, x, 0.92, z, "bottle", 0.9, p.jarBlue);
    addSphere(shell, color, x, 1.08, z, 0.07, 0.055, 0.07, false);
  }
  addBox(
    shell,
    p.paperLight,
    0.47,
    0.025,
    0.42,
    -1.96,
    0.93,
    -0.22,
  ).rotation.y = 0.1;
  addBox(shell, p.ink, 0.28, 0.022, 0.025, -1.96, 0.949, -0.25).rotation.y =
    0.15;
  addCurio(shell, p, -0.47, 0.92, -0.42, "jar", 0.76, p.jarBrown);
  addStools(shell, p, -1.95, -0.45, [[0.34, 0.92]]);
  // 后墙与右墙的灯骨、纸卷、竹篾。
  addBox(shell, p.woodDark, 2.0, 1.78, 0.13, 4.12, 2.02, -5.04);
  for (const y of [1.42, 2.06, 2.7]) {
    addBox(shell, p.woodDark, 1.94, 0.08, 0.4, 4.12, y - 0.04, -4.93);
  }
  for (const x of [3.11, 5.13])
    addBox(shell, p.wood, 0.1, 1.87, 0.39, x, 2.02, -4.93);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 2; i++) {
      const x = 3.64 + i * 0.96;
      if (r === 1) {
        addSphere(
          shell,
          [p.red, p.gold, p.egg][i],
          x,
          [1.42, 2.06, 2.7][r] + 0.17,
          -4.8,
          0.17,
          0.21,
          0.17,
        );
        addSphere(
          shell,
          p.brass,
          x,
          [1.42, 2.06, 2.7][r] + 0.35,
          -4.8,
          0.08,
          0.045,
          0.08,
          false,
        );
      } else {
        addCurio(
          shell,
          p,
          x,
          [1.42, 2.06, 2.7][r],
          -4.8,
          i % 2 ? "jar" : "box",
          0.95,
          [p.paper, p.paperLight, p.gold, p.celadon][r + i],
        );
      }
    }
  }
  for (const [x, z] of [
    [-4.9, -0.45],
    [-4.7, -0.51],
  ]) {
    addBox(shell, p.paper, 0.42, 1.07, 0.42, x, 0.57, z).rotation.y = 0.1;
    addSphere(shell, p.gold, x, 1.13, z, 0.1, 0.04, 0.1, false);
  }
  const bucket = new T.Mesh(
    new T.CylinderGeometry(0.26, 0.22, 0.39, 12),
    p.woodPale,
  );
  bucket.position.set(5.15, 0.24, 1.1);
  bucket.castShadow = true;
  shell.add(bucket);
  for (let i = 0; i < 5; i++) {
    addBox(
      shell,
      p.woodLight,
      0.025,
      0.6 + (i % 2) * 0.25,
      0.025,
      5.02 + i * 0.07,
      0.66,
      1.07,
    ).rotation.z = 0.16 + i * 0.09;
  }
  addHangingLamp(shell, p, 4.23, 3.42, -1.0, 0.68, 0xffb46c);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.93,
    x: -1.95,
    z: -1.26,
    work: "arrange",
    seed: 1161,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1162,
    firstDelay: 1.4,
    works: [
      "arrange",
      "polish",
      "sort",
      "arrange",
      "write",
      "sort",
      "sweep",
      "arrange",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

export const TOWN_EXTRA_BUILDERS = Object.freeze({
  qinglanAcademy: buildQinglanAcademyInterior,
  qinglanQinglou: buildQinglanQinglouInterior,
  qinglanQinglou2: buildQinglanQinglouSecondInterior,
  qinglanQinglou3: buildQinglanQinglouThirdInterior,
  qinglanOpera: buildQinglanOperaInterior,
  qinglanCasino: buildQinglanCasinoInterior,
  qinglanFlowerShop: buildQinglanFlowerShopInterior,
  qinglanPaintingShop: buildQinglanPaintingShopInterior,
  qinglanWeavingShop: buildQinglanWeavingShopInterior,
  qinglanPrison: buildQinglanPrisonInterior,
  qinglanRestaurant: buildQinglanRestaurantInterior,
  qinglanMountainShrine: buildQinglanMountainShrineInterior,
  qinglanInkWorkshop: buildQinglanInkWorkshopInterior,
  linjiangGate: buildLinjiangGateInterior,
  linjiangFishMarket: buildLinjiangFishMarketInterior,
  linjiangRiceSale: buildLinjiangRiceSaleInterior,
  linjiangGranary: buildLinjiangGranaryInterior,
  linjiangRuinedTemple: buildLinjiangRuinedTempleInterior,
  linjiangWinery: buildLinjiangWineryInterior,
  linjiangLanternShop: buildLinjiangLanternShopInterior,
});
