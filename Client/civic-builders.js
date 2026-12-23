import * as T from "three";
import {
  addBox,
  addCandleStand,
  addCurio,
  addExtraKeeper,
  addExtraWalker,
  addHangingLamp,
  addPottedPlant,
  addRoundView,
  addShopCounter,
  addSign,
  addSphere,
  addSquareTable,
  addStools,
  addViewWindow,
  buildExtraRoom,
  canvasTexture,
  linjiangPalette,
  makeExtraActors,
  mat,
  qinglanPalette,
} from "./extra-room-kit.js";
import {
  LINJIANG_CIVIC_INTERIORS,
  QINGLAN_CIVIC_INTERIORS,
  YUNXI_CIVIC_INTERIORS,
} from "./civic-interiors.js";

const R = {
  ...YUNXI_CIVIC_INTERIORS,
  ...QINGLAN_CIVIC_INTERIORS,
  ...LINJIANG_CIVIC_INTERIORS,
};

function airHaze(room, p, positions) {
  const haze = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fffaf0");
    g.addColorStop(0.55, "#fffaf06b");
    g.addColorStop(1, "#fffaf000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  for (const [x, y, z, size] of positions) {
    const puff = new T.Sprite(
      new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false }),
    );
    puff.position.set(x, y, z);
    puff.scale.setScalar(size);
    puff.renderOrder = 2;
    room.add(puff);
  }
}

function scrollCase(room, p, x, z) {
  const r = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.62, 10), p.paper);
  r.rotation.z = Math.PI / 2;
  r.position.set(x, 0.14, z);
  room.add(r);
}

/* ------------------------------------------------------------------ 云溪县衙 */
export function buildYunxiYamenInterior() {
  const room = R.yamen;
  const p = linjiangPalette({
    plaster: 0xe8dbc1,
    wood: 0x704732,
    woodDark: 0x3d241c,
    woodLight: 0xa4754c,
    floor: 0x7f6a52,
    floorAlt: 0x8a7359,
    green: 0x31544b,
    gold: 0xd6ad5b,
    red: 0x9d3d2d,
    redDark: 0x68281e,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xece1ca,
    rugColor: 0x804234,
    floor: "stone",
    signColors: {
      background: "#402c24",
      foreground: "#f1d492",
      border: "#bd975a",
    },
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.8,
    z: -5.03,
    w: 3.45,
    h: 1.43,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 正堂的屏门与“明镜高悬”匾。
  addBox(shell, p.woodDark, 5.2, 2.34, 0.16, 0.9, 2.05, -4.92);
  addBox(shell, p.paper, 4.6, 1.74, 0.07, 0.9, 2.02, -4.82);
  addBox(shell, p.redDark, 4.9, 0.1, 0.12, 0.9, 3.16, -4.83);
  addBox(shell, p.redDark, 0.1, 1.9, 0.12, -1.55, 2.06, -4.83);
  addBox(shell, p.redDark, 0.1, 1.9, 0.12, 3.35, 2.06, -4.83);
  addSign(shell, "明镜高悬", {
    x: 0.9,
    y: 3.38,
    z: -4.7,
    w: 3.25,
    h: 0.78,
    fontSize: 132,
    background: "#3a221b",
    foreground: "#f0ce7d",
    border: "#b68c51",
  });
  // 两侧卷宗架。
  for (const side of [-1, 1]) {
    const sx = side * 4.3;
    addBox(shell, p.woodDark, 1.8, 2.28, 0.34, sx, 1.92, -4.92);
    for (const y of [1.08, 1.72, 2.36, 2.96])
      addBox(shell, p.wood, 1.7, 0.07, 0.42, sx, y, -4.72);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 2; i++)
        addCurio(
          shell,
          p,
          sx - 0.44 + i * 0.86,
          [1.08, 1.72, 2.36][j],
          -4.6,
          (i + j) % 2 ? "book" : "box",
          0.86,
          [p.paper, p.woodLight, p.jarBlue, p.redDark][
            (i + j + (side > 0 ? 1 : 0)) % 4
          ],
        );
  }
  // 公案：案面、案腿与前挡板。
  addBox(shell, p.woodDark, 4.85, 0.17, 1.08, 0.85, 0.84, 1.55);
  addBox(shell, p.wood, 5.05, 0.085, 1.22, 0.85, 0.965, 1.55);
  addBox(shell, p.redDark, 4.45, 0.6, 0.09, 0.85, 0.5, 2.055);
  addBox(shell, p.gold, 2.7, 0.045, 0.06, 0.85, 0.66, 2.11);
  for (const dx of [-2.05, 2.05])
    addBox(shell, p.woodDark, 0.21, 0.77, 0.95, 0.85 + dx, 0.42, 1.55);
  // 案上文书、朱笔、印匣与惊堂木。
  addBox(shell, p.paperLight, 0.68, 0.025, 0.5, 0.3, 1.022, 1.47);
  addBox(shell, p.paperLight, 0.6, 0.022, 0.45, -0.5, 1.042, 1.52).rotation.y =
    0.07;
  addCurio(shell, p, 1.38, 1.01, 1.43, "box", 1.02, p.redDark);
  addSphere(shell, p.gold, 1.38, 1.18, 1.43, 0.085, 0.06, 0.085, false);
  addBox(shell, p.woodDark, 0.54, 0.09, 0.16, 0.72, 1.06, 1.62).rotation.y =
    -0.12;
  addBox(shell, p.woodLight, 0.035, 0.03, 0.39, -0.02, 1.06, 1.36).rotation.y =
    0.25;
  addBox(shell, p.paper, 0.13, 0.11, 0.25, -0.2, 1.03, 1.69);
  addCurio(shell, p, 2.38, 1.01, 1.46, "bottle", 1.02, p.celadon);
  // 案前座椅。
  addBox(shell, p.woodDark, 1.2, 0.13, 0.85, 0.85, 0.51, 0.07);
  addBox(shell, p.wood, 1.08, 0.09, 0.76, 0.85, 0.58, 0.07);
  addBox(shell, p.woodDark, 1.15, 1.0, 0.1, 0.85, 0.9, -0.32);
  // 鸣冤鼓、鼓架与值房灯。
  const drum = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.46, 20), p.red);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(-4.25, 1.38, -1.2);
  drum.castShadow = true;
  shell.add(drum);
  for (const dx of [-0.36, 0.36]) {
    const head = new T.Mesh(
      new T.CylinderGeometry(0.49, 0.49, 0.035, 20),
      p.egg,
    );
    head.rotation.z = Math.PI / 2;
    head.position.set(-4.25 + dx, 1.38, -1.2);
    shell.add(head);
  }
  addBox(shell, p.woodDark, 1.58, 0.15, 0.22, -4.25, 0.68, -1.2);
  for (const dx of [-0.62, 0.62])
    addBox(shell, p.woodDark, 0.13, 1.31, 0.16, -4.25 + dx, 0.67, -1.2);
  addHangingLamp(shell, p, -2.25, 3.41, -0.95, 0.8);
  addHangingLamp(shell, p, 4.45, 3.43, -1.1, 0.78);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.94,
    x: 0.85,
    z: 0.07,
    face: 0.02,
    work: "write",
    seed: 1311,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1312,
    firstDelay: 1.4,
    works: [
      "sort",
      "write",
      "sort",
      "arrange",
      "write",
      "polish",
      "sort",
      "sweep",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 馒头铺 */
export function buildYunxiBunShopInterior() {
  const room = R.yunxiBunShop;
  const p = linjiangPalette({
    plaster: 0xeadcc0,
    wood: 0x805838,
    woodDark: 0x462a1d,
    woodLight: 0xb18352,
    floor: 0x9a7955,
    floorAlt: 0xa68662,
    green: 0x49634a,
    red: 0xab4e2f,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xf0e3c8,
    rugColor: 0xb58b5f,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.55,
    y: 2.77,
    z: -5.03,
    w: 3.6,
    h: 1.46,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 后厨的砖灶、蒸锅与竹蒸笼。
  addBox(shell, p.stoneDark, 2.55, 0.94, 1.5, -4.25, 0.52, -3.73);
  addBox(shell, p.stone, 2.66, 0.18, 1.63, -4.25, 1.02, -3.73);
  addBox(shell, p.stoneDark, 0.65, 0.42, 0.07, -4.55, 0.39, -2.96);
  addBox(shell, mat(0xe98236), 0.47, 0.2, 0.06, -4.55, 0.36, -2.91);
  const pot = new T.Mesh(
    new T.CylinderGeometry(0.54, 0.48, 0.38, 18),
    mat(0x494541, { metalness: 0.3, roughness: 0.54 }),
  );
  pot.position.set(-4.35, 1.32, -3.75);
  pot.castShadow = true;
  shell.add(pot);
  for (let i = 0; i < 3; i++) {
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.48, 0.45, 0.22, 16),
      p.woodLight,
    );
    basket.position.set(-4.35, 1.54 + i * 0.2, -3.75);
    basket.castShadow = true;
    shell.add(basket);
    const rim = new T.Mesh(new T.TorusGeometry(0.44, 0.027, 5, 16), p.wood);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-4.35, 1.63 + i * 0.2, -3.75);
    shell.add(rim);
  }
  airHaze(shell, p, [
    [-4.55, 2.17, -3.75, 0.62],
    [-4.6, 2.43, -3.65, 0.75],
    [-4.85, 2.68, -3.78, 0.9],
    [1.15, 1.64, 1.73, 0.5],
    [1.52, 1.93, 1.76, 0.65],
  ]);
  // 面粉袋、案板与擀面杖。
  for (const [x, z, s] of [
    [-5.22, -1.45, 0.62],
    [-4.55, -1.34, 0.55],
    [5.15, -3.72, 0.58],
  ]) {
    addSphere(shell, p.paperLight, x, s + 0.02, z, s, s * 0.72, s * 0.52);
    addBox(shell, p.egg, s * 1.3, 0.07, s * 0.57, x, s * 1.29, z);
  }
  addBox(shell, p.woodDark, 1.68, 0.76, 1.02, -4.4, 0.42, 1.64);
  addBox(shell, p.woodLight, 1.86, 0.11, 1.16, -4.4, 0.84, 1.64);
  addBox(shell, p.woodPale, 1.54, 0.035, 0.84, -4.4, 0.91, 1.64);
  const pin = new T.Mesh(
    new T.CylinderGeometry(0.055, 0.055, 0.76, 9),
    p.woodDark,
  );
  pin.rotation.z = Math.PI / 2;
  pin.position.set(-4.45, 0.95, 1.42);
  shell.add(pin);
  for (const [dx, dz] of [
    [-0.38, 0.2],
    [-0.1, -0.12],
    [0.26, 0.1],
  ])
    addSphere(
      shell,
      p.paperLight,
      -4.4 + dx,
      0.955,
      1.64 + dz,
      0.16,
      0.08,
      0.16,
    );
  // 前柜台与叠得高高的蒸笼。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.35,
    d: 1.02,
    plaque: "新街馒头",
    plaqueColors: { background: "#5a3824", foreground: "#f2d18c" },
  });
  for (let i = 0; i < 4; i++) {
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.39, 0.18, 14),
      p.woodLight,
    );
    basket.position.set(0.63, 1.17 + i * 0.165, 1.83);
    basket.castShadow = true;
    counter.add(basket);
    const rim = new T.Mesh(new T.TorusGeometry(0.385, 0.025, 5, 16), p.wood);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0.63, 1.25 + i * 0.165, 1.83);
    counter.add(rim);
  }
  addCurio(counter, p, 1.55, 1.1, 1.79, "bowl", 1.02, p.ceramic);
  for (let i = 0; i < 4; i++)
    addSphere(
      counter,
      p.paperLight,
      1.42 + i * 0.09,
      1.16 + (i % 2) * 0.035,
      1.77 + (i % 3) * 0.05,
      0.11,
      0.075,
      0.11,
    );
  addCurio(counter, p, 2.58, 1.1, 1.77, "jar", 1.1, p.jarBlue);
  addCurio(counter, p, 3.1, 1.1, 1.74, "bottle", 0.94, p.celadon);
  addBox(counter, p.paperLight, 0.56, 0.02, 0.4, 2.4, 1.11, 1.73).rotation.y =
    -0.12;
  addSquareTable(shell, p, -1.65, 0.68, { w: 1.5, d: 0.8, h: 0.8 });
  addStools(shell, p, -1.65, 0.68, [[0.35, 0.82]]);
  addCurio(shell, p, -1.88, 0.855, 0.68, "bowl", 0.88, p.ceramic);
  addSphere(shell, p.paperLight, -1.88, 0.925, 0.68, 0.15, 0.09, 0.15);
  addSphere(shell, p.paperLight, -1.62, 0.925, 0.68, 0.14, 0.085, 0.14);
  addPottedPlant(shell, p, 5.18, -1.84, 0.82, p.red);
  addHangingLamp(shell, p, 1.1, 3.42, -1.12, 0.82);
  addHangingLamp(shell, p, -1.2, 3.43, -1.28, 0.75);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "arrange",
    seed: 1321,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1322,
    firstDelay: 1.3,
    works: [
      "arrange",
      "sort",
      "sweep",
      "arrange",
      "polish",
      "write",
      "arrange",
      "sort",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 云溪兵器库 */
export function buildYunxiArmoryInterior() {
  const room = R.yunxiArmory;
  const p = linjiangPalette({
    plaster: 0xd8d7cb,
    plasterShade: 0xc7c6b9,
    wood: 0x5a4636,
    woodDark: 0x2e2824,
    woodLight: 0x8b7153,
    floor: 0x69675f,
    floorAlt: 0x737169,
    green: 0x3e5a58,
    gold: 0xc5a258,
    red: 0x984631,
  });
  const steel = mat(0x9ca9a9, { metalness: 0.58, roughness: 0.36 });
  const darkSteel = mat(0x4e5c61, { metalness: 0.45, roughness: 0.48 });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xdee0d5,
    floor: "stone",
    rug: false,
    signColors: {
      background: "#313b3f",
      foreground: "#e7d7a0",
      border: "#a68e57",
    },
  });
  // 后墙兵器架：长枪、朴刀与藤牌分层摆放。
  addBox(shell, p.woodDark, 4.5, 0.17, 0.48, -3.2, 2.15, -4.78);
  for (const y of [1.0, 1.76, 2.58])
    addBox(shell, p.wood, 4.38, 0.11, 0.58, -3.2, y, -4.75);
  for (const x of [-5.34, -3.2, -1.06])
    addBox(shell, p.woodDark, 0.17, 2.62, 0.34, x, 1.36, -4.75);
  for (let i = 0; i < 6; i++) {
    const x = -5.02 + i * 0.72;
    if (i % 2 === 0) {
      addBox(shell, p.woodLight, 0.055, 2.46, 0.055, x, 1.42, -4.48);
      addBox(shell, darkSteel, 0.13, 0.43, 0.06, x, 2.77, -4.48);
      addBox(shell, steel, 0.045, 0.62, 0.045, x, 2.68, -4.48);
      addSphere(shell, p.red, x, 2.35, -4.45, 0.095, 0.14, 0.07);
    } else {
      addBox(shell, p.woodLight, 0.055, 0.95, 0.055, x, 1.45, -4.48);
      addBox(shell, steel, 0.16, 0.72, 0.065, x, 2.18, -4.47);
      addBox(shell, darkSteel, 0.22, 0.09, 0.1, x, 1.92, -4.47);
    }
  }
  // 右墙盾牌与藤牌。
  for (const [x, y, color] of [
    [4.72, 2.15, p.woodLight],
    [3.52, 2.14, p.redDark],
    [4.14, 1.82, p.wood],
  ]) {
    const shield = new T.Mesh(
      new T.CylinderGeometry(0.51, 0.51, 0.15, 16),
      color,
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(x, y, -4.59);
    shield.castShadow = true;
    shell.add(shield);
    addSphere(shell, p.brass, x, y, -4.43, 0.095, 0.065, 0.035, false);
  }
  // 验台、入库簿、油壶与待磨的刀刃。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.35,
    d: 1.02,
    plaque: "按号点检",
    plaqueColors: { background: "#313b3f", foreground: "#e7d7a0" },
  });
  addCurio(counter, p, 0.1, 1.09, 1.78, "book", 0.98, p.paper);
  addBox(counter, p.ink, 0.045, 0.03, 0.32, 0.06, 1.16, 1.76).rotation.y = 0.2;
  addCurio(counter, p, 0.9, 1.09, 1.78, "bottle", 1.04, p.jarBrown);
  addBox(counter, steel, 0.07, 0.025, 0.66, 1.65, 1.12, 1.77).rotation.y =
    -0.12;
  addBox(counter, p.woodDark, 0.42, 0.08, 0.18, 1.65, 1.08, 1.82);
  addCurio(counter, p, 2.45, 1.09, 1.79, "jar", 0.9, p.celadon);
  addBox(
    counter,
    p.paperLight,
    0.64,
    0.022,
    0.42,
    3.04,
    1.12,
    1.78,
  ).rotation.y = 0.06;
  // 长箱、箭囊、磨石与地灯。
  for (const [x, z, w, d, h] of [
    [-4.95, 0.12, 1.65, 0.94, 0.62],
    [-4.68, -1.07, 1.34, 0.82, 0.52],
    [4.84, -1.3, 1.38, 0.83, 0.58],
  ]) {
    addBox(shell, p.wood, w, h, d, x, h / 2, z);
    addBox(shell, p.woodDark, w + 0.08, 0.09, d + 0.08, x, h + 0.02, z);
    addBox(shell, p.brass, 0.16, 0.13, 0.035, x, h * 0.72, z + d / 2 + 0.03);
  }
  for (let i = 0; i < 5; i++) {
    addBox(shell, p.woodLight, 0.04, 0.76, 0.04, -5.39 + i * 0.13, 0.85, 0.14);
    addBox(shell, p.red, 0.08, 0.15, 0.08, -5.39 + i * 0.13, 1.31, 0.14);
  }
  const stone = new T.Mesh(
    new T.CylinderGeometry(0.37, 0.37, 0.17, 16),
    p.stoneDark,
  );
  stone.position.set(4.94, 0.16, 1.02);
  shell.add(stone);
  addHangingLamp(shell, p, 4.63, 3.42, -1.07, 0.78, 0xffbd75);
  addHangingLamp(shell, p, -1.75, 3.41, -1.16, 0.75, 0xffbd75);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.94,
    x: 1.9,
    z: 0.55,
    work: "polish",
    seed: 1331,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1332,
    firstDelay: 1.4,
    works: [
      "polish",
      "arrange",
      "sort",
      "polish",
      "write",
      "sweep",
      "arrange",
      "sort",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 青岚道教堂 */
export function buildQinglanDaoistInterior() {
  const room = R.qinglanDaoist;
  const p = qinglanPalette({
    plaster: 0xe6dbc2,
    wood: 0x66503e,
    woodDark: 0x342b24,
    woodLight: 0x977855,
    floor: 0x79776b,
    floorAlt: 0x878477,
    green: 0x3a5950,
    gold: 0xcda95e,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe7e2d3,
    floor: "stone",
    rug: false,
    signColors: {
      background: "#30453a",
      foreground: "#e4d59c",
      border: "#a6976b",
    },
  });
  addRoundView(shell, p, "mountain", {
    x: -4.65,
    y: 2.72,
    z: -5.03,
    r: 0.96,
  });
  addSign(shell, "道法自然", {
    x: -1.74,
    y: 3.0,
    z: -4.97,
    w: 2.05,
    h: 0.63,
    fontSize: 126,
    background: "#314438",
    foreground: "#dec889",
    border: "#a08f60",
  });
  // 香案与香炉、灯烛、供果。
  addBox(shell, p.woodDark, 3.5, 0.2, 1.1, 1.85, 0.86, -3.26);
  addBox(shell, p.wood, 3.68, 0.1, 1.24, 1.85, 1.0, -3.26);
  for (const dx of [-1.35, 1.35])
    addBox(shell, p.woodDark, 0.2, 0.84, 0.94, 1.85 + dx, 0.43, -3.26);
  addBox(shell, p.redDark, 3.06, 0.57, 0.08, 1.85, 0.49, -2.68);
  addCurio(shell, p, 1.85, 1.05, -3.22, "jar", 1.36, p.brass);
  addSphere(shell, p.ink, 1.85, 1.53, -3.22, 0.3, 0.09, 0.3, false);
  for (const dx of [-0.52, 0.13, 0.44]) {
    addBox(shell, p.woodDark, 0.03, 0.35, 0.03, 1.85 + dx, 1.67, -3.22);
    addSphere(shell, p.egg, 1.85 + dx, 1.88, -3.22, 0.038, 0.04, 0.038, false);
  }
  addCandleStand(shell, p, 0.3, -3.22, 1.0);
  addCandleStand(shell, p, 3.38, -3.22, 1.0);
  addCurio(shell, p, 2.73, 1.05, -3.2, "bowl", 0.95, p.celadon);
  addSphere(shell, p.egg, 2.73, 1.16, -3.2, 0.14, 0.09, 0.14, false);
  // 蒲团、青石地灯与竹帘。
  for (const [x, z] of [
    [0.9, -1.84],
    [2.8, -1.84],
    [-2.45, 1.25],
  ]) {
    const matMesh = new T.Mesh(
      new T.CylinderGeometry(0.47, 0.44, 0.08, 16),
      p.woodPale,
    );
    matMesh.position.set(x, 0.12, z);
    matMesh.castShadow = true;
    shell.add(matMesh);
    addBox(shell, p.redDark, 0.38, 0.035, 0.15, x, 0.17, z);
  }
  for (const [x, z] of [
    [-4.12, 2.5],
    [4.65, 2.15],
    [-2.8, -2.2],
  ]) {
    addBox(shell, p.stoneDark, 0.34, 0.41, 0.34, x, 0.25, z);
    addBox(shell, p.wood, 0.49, 0.06, 0.49, x, 0.48, z);
    addBox(shell, p.stoneDark, 0.22, 0.66, 0.22, x, 0.84, z);
    addSphere(shell, p.greenLight, x, 1.24, z, 0.29, 0.12, 0.29);
  }
  for (let i = 0; i < 8; i++)
    addBox(shell, p.woodLight, 0.075, 2.15, 0.055, 4.05 + i * 0.17, 2.5, -4.86);
  addPottedPlant(shell, p, -5.08, -1.25, 0.94, p.gold);
  addPottedPlant(shell, p, 5.15, -1.18, 0.76, p.red);
  addHangingLamp(shell, p, -2.25, 3.42, -1.27, 0.82, 0xffce88);
  addHangingLamp(shell, p, 4.35, 3.42, -1.1, 0.76, 0xffce88);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.85,
    z: -4.1,
    face: 0.03,
    work: "story",
    seed: 1341,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1342,
    firstDelay: 1.5,
    works: [
      "sweep",
      "arrange",
      "sort",
      "polish",
      "sweep",
      "write",
      "arrange",
      "sweep",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江米酒铺 */
export function buildLinjiangRiceWineShopInterior() {
  const room = R.linjiangRiceWineShop;
  const p = linjiangPalette({ green: 0x466454 });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xf0e3cd,
    rugColor: 0xa6825c,
  });
  addViewWindow(shell, p, "lake", {
    x: -4.55,
    y: 2.75,
    z: -5.03,
    w: 3.58,
    h: 1.44,
    cols: 3,
    rows: 1,
    frame: p.woodDark,
  });
  // 后墙酒架：新酿陶坛、封布与酒签。
  addBox(shell, p.woodDark, 3.3, 2.18, 0.18, 4.15, 2.0, -4.96);
  for (const y of [0.94, 1.64, 2.34, 3.0])
    addBox(shell, p.wood, 3.22, 0.085, 0.48, 4.15, y, -4.75);
  for (const x of [2.55, 4.15, 5.74])
    addBox(shell, p.woodDark, 0.12, 2.2, 0.44, x, 1.89, -4.74);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 2; i++) {
      addCurio(
        shell,
        p,
        3.34 + i * 1.58,
        [0.94, 1.64, 2.34][row],
        -4.61,
        row === 1 && i ? "bottle" : "jar",
        row === 1 && i ? 1.2 : 1.05 + (row % 2) * 0.12,
        [p.jarBrown, p.jarBlue, p.ceramic, p.red][(row + i) % 4],
      );
      if (row !== 1 || !i)
        addBox(
          shell,
          p.red,
          0.33,
          0.05,
          0.22,
          3.34 + i * 1.58,
          [1.27, 1.98, 2.7][row],
          -4.61,
        );
    }
  // 大酒缸三只，坛口红布扎绳。
  for (const [x, z, r] of [
    [-5.0, -3.78, 0.66],
    [-3.56, -3.92, 0.55],
    [-5.28, -2.16, 0.5],
  ]) {
    const vat = new T.Mesh(
      new T.CylinderGeometry(r, r * 0.8, r * 1.8, 16),
      p.jarBrown,
    );
    vat.position.set(x, r * 0.9 + 0.04, z);
    vat.castShadow = true;
    shell.add(vat);
    addBox(shell, p.red, r * 1.38, 0.16, r * 1.38, x, r * 1.8 + 0.1, z);
    addSphere(shell, p.gold, x, r * 1.8 + 0.23, z, 0.11, 0.055, 0.11, false);
  }
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.35,
    d: 1.02,
    plaque: "湖田新酿",
    plaqueColors: { background: "#4e3829", foreground: "#f0d18d" },
  });
  addCurio(counter, p, 0.1, 1.09, 1.79, "jar", 1.24, p.jarBrown);
  addBox(counter, p.red, 0.55, 0.055, 0.5, 0.1, 1.37, 1.79);
  addCurio(counter, p, 1.0, 1.09, 1.78, "bottle", 1.12, p.jarBlue);
  for (const [x, z] of [
    [1.55, 1.74],
    [2.04, 1.8],
    [2.52, 1.72],
  ]) {
    addCurio(counter, p, x, 1.09, z, "bowl", 0.92, p.ceramic);
    addSphere(counter, p.egg, x, 1.18, z, 0.125, 0.035, 0.125, false);
  }
  addBox(counter, p.paperLight, 0.5, 0.022, 0.34, 3.43, 1.12, 1.78).rotation.y =
    0.09;
  addSquareTable(shell, p, -1.65, 0.55, { w: 1.5, d: 0.8, h: 0.8 });
  addStools(shell, p, -1.65, 0.55, [[0.2, 0.82]]);
  addCurio(shell, p, -1.84, 0.855, 0.56, "bowl", 0.9, p.celadon);
  addSphere(shell, p.egg, -1.84, 0.93, 0.56, 0.125, 0.035, 0.125, false);
  addPottedPlant(shell, p, 4.21, -1.4, 0.84, p.red);
  addHangingLamp(shell, p, -1.15, 3.42, -1.22, 0.82);
  addHangingLamp(shell, p, 4.35, 3.43, -1.04, 0.78);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "pour",
    seed: 1351,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1352,
    firstDelay: 1.4,
    works: [
      "arrange",
      "polish",
      "sort",
      "pour",
      "arrange",
      "sweep",
      "sort",
      "write",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 临江佛寺 */
export function buildLinjiangBuddhistTempleInterior() {
  const room = R.linjiangBuddhistTemple;
  const p = linjiangPalette({
    plaster: 0xe8ddc4,
    wood: 0x6c4733,
    woodDark: 0x39271e,
    woodLight: 0x9f744b,
    floor: 0x837867,
    floorAlt: 0x908673,
    red: 0xa04531,
    redDark: 0x6b2b21,
    green: 0x3c5b55,
    gold: 0xd6ad5a,
    brass: 0xc7a055,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe9deca,
    floor: "stone",
    rugColor: 0x8a4a3b,
    signColors: {
      background: "#4a3025",
      foreground: "#f2d28d",
      border: "#b99258",
    },
  });
  addRoundView(shell, p, "lotus", {
    x: -4.65,
    y: 2.7,
    z: -5.03,
    r: 0.94,
  });
  // 佛台的莲座与佛像。
  addBox(shell, p.woodDark, 3.25, 0.24, 2.15, -1.85, 0.16, -3.77);
  addBox(shell, p.wood, 3.05, 0.08, 2.0, -1.85, 0.3, -3.77);
  const lotus = new T.Mesh(
    new T.CylinderGeometry(0.96, 0.78, 0.34, 16),
    p.gold,
  );
  lotus.position.set(-1.85, 0.51, -3.77);
  lotus.castShadow = true;
  shell.add(lotus);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    addSphere(
      shell,
      i % 2 ? p.gold : p.egg,
      -1.85 + Math.cos(a) * 0.82,
      0.51,
      -3.77 + Math.sin(a) * 0.55,
      0.34,
      0.2,
      0.22,
    );
  }
  const body = new T.Mesh(new T.CylinderGeometry(0.38, 0.64, 0.93, 14), p.gold);
  body.position.set(-1.85, 1.14, -3.77);
  body.castShadow = true;
  shell.add(body);
  addSphere(shell, p.gold, -1.85, 1.82, -3.77, 0.35, 0.4, 0.32);
  addSphere(shell, p.gold, -1.85, 2.29, -3.77, 0.14, 0.16, 0.14);
  addSphere(shell, p.ink, -1.72, 1.85, -3.5, 0.036, 0.025, 0.025, false);
  addSphere(shell, p.ink, -1.98, 1.85, -3.5, 0.036, 0.025, 0.025, false);
  const halo = new T.Mesh(new T.TorusGeometry(0.55, 0.045, 6, 28), p.gold);
  halo.position.set(-1.85, 2.06, -4.12);
  shell.add(halo);
  // 供案、香炉、供果与长明灯。
  addBox(shell, p.woodDark, 3.25, 0.82, 0.86, -1.85, 0.44, -2.5);
  addBox(shell, p.wood, 3.4, 0.095, 0.98, -1.85, 0.865, -2.5);
  addCurio(shell, p, -1.85, 0.92, -2.52, "jar", 1.34, p.brass);
  addSphere(shell, p.stoneDark, -1.85, 1.37, -2.52, 0.28, 0.075, 0.24, false);
  for (const x of [-2.92, -0.78]) {
    addCurio(shell, p, x, 0.92, -2.5, "bowl", 0.94, p.celadon);
    addSphere(shell, p.red, x - 0.1, 1.04, -2.5, 0.13, 0.09, 0.13, false);
    addSphere(shell, p.egg, x + 0.14, 1.04, -2.5, 0.13, 0.09, 0.13, false);
  }
  for (const x of [-3.25, -0.45]) {
    addCandleStand(shell, p, x, -2.5, 1.12);
  }
  // 蒲团、长明灯案与经卷架。
  for (const [x, z] of [
    [-2.45, -1.24],
    [-1.24, -1.24],
    [-1.85, -0.34],
  ]) {
    const cushion = new T.Mesh(
      new T.CylinderGeometry(0.43, 0.4, 0.09, 16),
      p.red,
    );
    cushion.position.set(x, 0.125, z);
    cushion.castShadow = true;
    shell.add(cushion);
    addSphere(shell, p.gold, x, 0.173, z, 0.22, 0.016, 0.22, false);
  }
  addBox(shell, p.woodDark, 1.82, 1.5, 0.19, 4.45, 1.72, -4.96);
  for (const y of [1.1, 1.72, 2.34, 2.94])
    addBox(shell, p.wood, 1.74, 0.075, 0.42, 4.45, y, -4.77);
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 2; i++)
      addCurio(
        shell,
        p,
        4.23 + i * 0.46,
        [1.1, 1.72, 2.34][r],
        -4.64,
        "book",
        0.83,
        [p.paper, p.paperLight, p.redDark][(i + r) % 3],
      );
  for (let i = 0; i < 6; i++) scrollCase(shell, p, 3.22 + i * 0.15, -4.88);
  // 知客案：添灯、问讯与香簿。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.2,
    d: 0.98,
    plaque: "添灯问讯",
    plaqueColors: { background: "#4a3025", foreground: "#f2d28d" },
  });
  addCurio(counter, p, 0.1, 1.09, 1.79, "jar", 1.0, p.ceramic);
  addCurio(counter, p, 0.76, 1.09, 1.78, "bottle", 1.02, p.gold);
  addCurio(counter, p, 1.3, 1.09, 1.78, "bowl", 0.93, p.celadon);
  addBox(
    counter,
    p.paperLight,
    0.66,
    0.024,
    0.42,
    2.25,
    1.12,
    1.78,
  ).rotation.y = -0.06;
  addCurio(counter, p, 3.0, 1.09, 1.78, "jar", 1.1, p.jarBrown);
  addCurio(counter, p, 3.56, 1.09, 1.8, "book", 0.95, p.paper);
  addPottedPlant(shell, p, 5.17, -1.08, 0.95, p.gold);
  addHangingLamp(shell, p, -3.78, 3.43, -1.08, 0.84, 0xffcc83);
  addHangingLamp(shell, p, 4.48, 3.43, -1.14, 0.8, 0xffcc83);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: 1.9,
    z: 0.55,
    work: "story",
    seed: 1361,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 1362,
    firstDelay: 1.4,
    works: [
      "sweep",
      "arrange",
      "polish",
      "sort",
      "sweep",
      "write",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

export const CIVIC_INTERIOR_BUILDERS = Object.freeze({
  yamen: buildYunxiYamenInterior,
  yunxiBunShop: buildYunxiBunShopInterior,
  yunxiArmory: buildYunxiArmoryInterior,
  qinglanDaoist: buildQinglanDaoistInterior,
  linjiangRiceWineShop: buildLinjiangRiceWineShopInterior,
  linjiangBuddhistTemple: buildLinjiangBuddhistTempleInterior,
});
