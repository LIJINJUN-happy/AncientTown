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
  addRoundView,
  addRoundTeaTable,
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
  signTexture,
  viewTexture,
} from "./extra-room-kit.js";
import { YUNXI_EXTRA_INTERIORS } from "./yunxi-extra-interiors.js";
import { buildYunxiWangfuInterior } from "./yunxi-wangfu-interior.js";

const R = YUNXI_EXTRA_INTERIORS;

function shelfWithBooks(room, p, x, rows = 3, seed = 1) {
  addBox(room, p.woodDark, 2.3, 0.12, 0.4, x, 1.4, -5.0);
  addBox(room, p.woodDark, 2.3, 0.09, 0.4, x, 2.04, -5.0);
  addBox(room, p.woodDark, 2.3, 0.09, 0.4, x, 2.67, -5.0);
  addBox(room, p.wood, 0.12, 1.9, 0.42, x - 1.12, 2.06, -4.96);
  addBox(room, p.wood, 0.12, 1.9, 0.42, x + 1.12, 2.06, -4.96);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 3; i++) {
      addCurio(
        room,
        p,
        x - 0.72 + i * 0.72,
        [1.46, 2.09, 2.72][r],
        -4.85,
        (i + r) % 2 ? "book" : "jar",
        1,
        [p.ceramic, p.jarBlue, p.paperLight, p.jarBrown][(seed + i + r) % 4],
      );
    }
  }
}

function addTableBowls(room, p, x, z) {
  for (const [dx, dz, matColor] of [
    [-0.28, 0.12, p.ceramic],
    [0.17, -0.05, p.celadon],
    [0.25, 0.19, p.ceramic],
  ]) {
    const bowl = new T.Mesh(
      new T.CylinderGeometry(0.18, 0.12, 0.1, 12, 1, true),
      matColor,
    );
    bowl.material = matColor.clone();
    bowl.material.side = T.DoubleSide;
    bowl.position.set(x + dx, 0.89, z + dz);
    bowl.castShadow = true;
    room.add(bowl);
    addSphere(
      room,
      p.paperLight,
      x + dx,
      0.92,
      z + dz,
      0.145,
      0.035,
      0.145,
      false,
    );
    addSphere(
      room,
      p.green,
      x + dx + 0.02,
      0.96,
      z + dz + 0.02,
      0.04,
      0.025,
      0.035,
      false,
    );
  }
  addBox(
    room,
    p.woodDark,
    0.36,
    0.026,
    0.04,
    x + 0.12,
    0.915,
    z + 0.31,
  ).rotation.y = 0.24;
  addBox(
    room,
    p.woodDark,
    0.36,
    0.026,
    0.04,
    x - 0.22,
    0.915,
    z + 0.29,
  ).rotation.y = -0.1;
}

/* ------------------------------------------------------------------ 云溪汤泉 */
export function buildYunxiHotSpringInterior() {
  const room = R.yunxiHotSpring;
  const p = linjiangPalette({
    plaster: 0xebe0ca,
    wood: 0x735443,
    woodDark: 0x3d2c24,
    woodLight: 0xa07c58,
    woodPale: 0xc09c73,
    floor: 0x8d775c,
    floorAlt: 0x998267,
    floorDark: 0x604d3c,
    green: 0x3e665d,
    red: 0xa54a33,
    jarBlue: 0x437582,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee5d0,
    rugColor: 0xc2b49a,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.45,
    y: 2.78,
    z: -5.02,
    w: 4.15,
    h: 1.62,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  // 后厅的温泉汤池，离巡逻线留出半尺池沿。
  addBox(shell, p.stoneDark, 4.42, 0.21, 1.3, -4.45, 0.145, -3.7);
  addBox(shell, p.stone, 4.12, 0.16, 1.06, -4.45, 0.29, -3.7);
  addBox(shell, p.water, 3.78, 0.075, 0.78, -4.45, 0.38, -3.7, {
    shadow: false,
  });
  for (const [x, z, color] of [
    [-5.0, -3.72, p.stoneLight],
    [-4.45, -3.2, p.stone],
    [-3.9, -3.72, p.stoneLight],
  ]) {
    addBox(shell, color, 0.18, 0.17, 0.23, x, 0.35, z);
  }
  addBox(shell, p.wood, 1.14, 0.13, 0.4, -3.1, 0.12, -2.92);
  addBox(shell, p.woodLight, 1.2, 0.045, 0.44, -3.1, 0.2, -2.92);
  // 池面上方的水汽随热气上浮、散开，不在汤池里摆固定的白球。
  const haze = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fffdf0");
    g.addColorStop(0.55, "#fffdf067");
    g.addColorStop(1, "#fffdf000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const steam = Array.from({ length: 14 }, (_, i) => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false }),
    );
    puff.position.set(-5.91 + (i % 7) * 0.46, 0.46, -3.76 + (i % 2) * 0.28);
    shell.add(puff);
    return puff;
  });
  // 右侧是备汤的药柜，伙计绕着中厅巡看。
  addBox(shell, p.woodDark, 3.8, 1.14, 0.66, 2.75, 0.62, -4.68);
  addBox(shell, p.woodLight, 3.98, 0.092, 0.75, 2.75, 1.21, -4.68);
  for (let i = 0; i < 6; i++) {
    const x = 1.235 + i * 0.605;
    for (let j = 0; j < 3; j++) {
      const y = 0.276 + j * 0.332;
      addBox(shell, p.wood, 0.568, 0.302, 0.049, x, y, -4.323);
      addSphere(shell, p.brass, x, y, -4.27, 0.051, 0.04, 0.04, false);
    }
    addCurio(
      shell,
      p,
      x,
      1.27,
      -4.61,
      "jar",
      0.96 + (i % 3) * 0.22,
      [p.jarBlue, p.jarBrown, p.celadon][i % 3],
    );
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.94 + i * 0.43;
    addBox(shell, p.woodDark, 0.43, 2.22, 0.08, x, 1.16, -3.97);
    addBox(
      shell,
      i % 2 ? p.green : p.greenLight,
      0.385,
      1.97,
      0.095,
      x,
      1.2,
      -3.97,
    );
    addBox(shell, p.gold, 0.36, 0.027, 0.108, x, 2.06, -3.97);
  }
  addPottedPlant(shell, p, 5.65, -4, 1.44, p.paper);
  addPottedPlant(shell, p, -6.84, 3.8, 1.25, p.gold);
  addRoundTeaTable(shell, p, -3.35, 0.51, 1.04);
  // 池边木牌、木桶与搭在架上的麻布巾。
  addBox(shell, p.woodDark, 0.07, 1.05, 0.07, -6.3, 0.6, -3.1);
  addBox(shell, p.paperLight, 0.34, 0.46, 0.06, -6.3, 0.95, -3.04);
  addTextileLabel(shell, "汤", -6.3, 0.95, -2.995);
  const bucket = new T.Mesh(
    new T.CylinderGeometry(0.26, 0.22, 0.37, 12),
    p.wood,
  );
  bucket.position.set(-2.2, 0.22, -3.2);
  bucket.castShadow = true;
  shell.add(bucket);
  addBox(shell, p.paperLight, 0.44, 0.13, 0.3, -1.45, 0.36, -3.22);
  addBox(shell, p.paperLight, 0.4, 0.12, 0.28, -1.42, 0.475, -3.2);
  addBox(shell, p.woodDark, 0.06, 1.3, 0.06, -1.3, 0.65, -3.23);
  addBox(shell, p.woodLight, 0.68, 0.06, 0.07, -1.3, 1.26, -3.22);
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "药汤沐浴",
    plaqueColors: { background: "#2f514f", foreground: "#eed393" },
  });
  for (const [x, y, z, type, size, color] of [
    [0.18, 1.08, 1.8, "jar", 1.16, p.jarBrown],
    [0.65, 1.08, 1.7, "jar", 0.86, p.jarBlue],
    [3.36, 1.08, 1.72, "box", 1, p.paper],
    [3.86, 1.08, 1.82, "bowl", 1, p.ceramic],
  ]) {
    addCurio(counter, p, x, y, z, type, size, color);
  }
  addBox(counter, p.paperLight, 0.48, 0.15, 0.36, 3.36, 1.24, 1.72);
  addBox(counter, p.redDark, 0.55, 0.035, 0.35, 1.45, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.25, 0.02, 0.32, 1.33, 1.11, 1.82);
  addTeaPot(counter, p, 4.0, 1.08, 1.78, 0.9);
  addHangingLamp(shell, p, -1.25, 3.5, -1.45, 0.84);
  addHangingLamp(shell, p, 4.5, 3.48, -1.1, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "pour",
    seed: 301,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 302,
    firstDelay: 1.6,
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
  const animateActors = makeExtraActors(actors);
  return {
    scene,
    camera,
    actors,
    update(time, talking) {
      animateActors(time, talking);
      steam.forEach((puff, i) => {
        const t = (time * 0.4 + i * 0.383) % 1;
        puff.position.y = 0.43 + t * 1.46;
        puff.position.x =
          -5.91 + (i % 7) * 0.46 + t * 0.16 * Math.sin(time + i);
        puff.material.opacity = 0.37 * Math.sin(Math.PI * t);
        puff.scale.set(0.47 + 0.55 * t, 0.52 + 1.06 * t, 1);
      });
    },
  };
}

function addTextileLabel(parent, text, x, y, z) {
  const map = signTexture(text, {
    width: 128,
    height: 128,
    fontSize: 74,
    background: "#f3e8cc",
    foreground: "#414134",
    border: "#b79c6e",
  });
  addPlane(
    parent,
    new T.MeshStandardMaterial({
      map,
      color: map ? 0xffffff : 0xf3e8cc,
      roughness: 0.9,
    }),
    0.31,
    0.31,
    x,
    y,
    z,
  );
}

/* ------------------------------------------------------------------ 瀑布观景台 */
export function buildYunxiWaterfallInterior() {
  const room = R.yunxiWaterfall;
  const p = linjiangPalette({
    plaster: 0xe7e1d0,
    wood: 0x674c3c,
    woodDark: 0x342922,
    woodLight: 0x987a58,
    woodPale: 0xba9e78,
    floor: 0x866c52,
    floorAlt: 0x92775b,
    floorDark: 0x5b4938,
    green: 0x3a6660,
    stone: mat(0x81908a, { roughness: 0.95 }),
    stoneLight: mat(0x9caaa0, { roughness: 0.95 }),
    stoneDark: mat(0x576963, { roughness: 0.95 }),
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xebe5d6,
    rugColor: 0xb7c2ae,
  });
  addViewWindow(shell, p, "mountain", {
    x: -4.35,
    y: 2.72,
    z: -5.02,
    w: 4.15,
    h: 2.0,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  // 窗前山崖与飞瀑：几层水帘、一潭清水、蒸腾的水雾。
  addBox(shell, p.stoneDark, 0.95, 2.65, 0.5, -5.72, 1.55, -4.62);
  addBox(shell, p.stoneDark, 0.9, 2.5, 0.5, -3.04, 1.47, -4.62);
  addBox(shell, p.stone, 1.06, 0.38, 0.55, -5.72, 2.85, -4.55);
  addBox(shell, p.stone, 1.0, 0.38, 0.55, -3.04, 2.72, -4.55);
  addBox(shell, p.stoneDark, 2.1, 0.45, 0.48, -4.36, 2.95, -4.65);
  addBox(
    shell,
    mat(0xcfe5e6, { emissive: 0x536b70, emissiveIntensity: 0.12 }),
    1.35,
    2.52,
    0.05,
    -4.36,
    1.64,
    -4.45,
    { shadow: false },
  );
  for (let i = 0; i < 6; i++) {
    addBox(
      shell,
      p.paperLight,
      0.055,
      2.35 - (i % 2) * 0.28,
      0.045,
      -4.92 + i * 0.22,
      1.67,
      -4.39,
      {
        shadow: false,
      },
    );
  }
  addBox(shell, p.stoneDark, 3.0, 0.15, 1.0, -4.36, 0.31, -4.06);
  addBox(shell, p.water, 2.65, 0.06, 0.73, -4.36, 0.41, -4.06, {
    shadow: false,
  });
  for (const [x, z, m] of [
    [-5.15, -4.05, p.stoneLight],
    [-3.78, -4.24, p.stone],
    [-4.6, -3.8, p.stoneLight],
  ]) {
    addBox(shell, m, 0.34, 0.2, 0.27, x, 0.35, z);
  }
  const mist = new T.MeshBasicMaterial({
    color: 0xeaf1eb,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  for (const [x, y, z, sx, sy, sz] of [
    [-4.82, 0.72, -3.76, 0.33, 0.2, 0.24],
    [-4.8, 1.06, -3.85, 0.24, 0.3, 0.2],
    [-4.12, 1.38, -3.95, 0.28, 0.37, 0.2],
  ])
    addSphere(shell, mist, x, y, z, sx, sy, sz, false);
  // 观瀑栏杆（在池前，留出伙计巡走的后廊）。
  for (const x of [-5.75, -4.8, -3.9, -2.95]) {
    addBox(shell, p.woodDark, 0.075, 0.82, 0.075, x, 0.45, -2.82);
  }
  addBox(shell, p.wood, 2.9, 0.08, 0.1, -4.35, 0.86, -2.82);
  addBox(shell, p.woodLight, 2.9, 0.06, 0.08, -4.35, 0.55, -2.82);
  addRoundTeaTable(shell, p, -1.85, 0.6, 0.86);
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "烹泉待客",
    plaqueColors: { background: "#31565c", foreground: "#efd594" },
  });
  addTeaPot(counter, p, 1.22, 1.08, 1.76, 1.05);
  for (const [x, z] of [
    [1.75, 1.76],
    [1.52, 1.61],
  ]) {
    const cup = new T.Mesh(
      new T.CylinderGeometry(0.054, 0.043, 0.075, 9),
      p.ceramic,
    );
    cup.position.set(x, 1.12, z);
    counter.add(cup);
  }
  addBox(counter, p.woodDark, 0.7, 0.05, 0.46, 2.25, 1.065, 1.77);
  addCurio(counter, p, 3.0, 1.08, 1.77, "jar", 1.05, p.jarBrown);
  addCurio(counter, p, 3.55, 1.08, 1.77, "box", 0.95, p.paper);
  addBox(counter, p.redDark, 0.66, 0.035, 0.4, 4.02, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.87, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 4.17, 1.11, 1.82);
  addHangingLamp(shell, p, -1.25, 3.5, -1.2, 0.82);
  addHangingLamp(shell, p, 4.5, 3.48, -1.2, 0.8);
  addPottedPlant(shell, p, 5.68, -3.45, 0.9, p.greenLight);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: 1.9,
    z: 0.55,
    work: "pour",
    seed: 311,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 312,
    firstDelay: 1.4,
    works: [
      "arrange",
      "pour",
      "sort",
      "serve",
      "sort",
      "write",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 云溪府衙 · 知府处 */
export function buildYunxiPrefectInterior() {
  const room = R.yunxiPrefect;
  const p = linjiangPalette({
    plaster: 0xe7dac0,
    wood: 0x613a2e,
    woodDark: 0x2d1f1c,
    woodLight: 0x9c6d4e,
    woodPale: 0xc09268,
    floor: 0x765746,
    floorAlt: 0x82614e,
    floorDark: 0x4f3a2e,
    red: 0xa4402e,
    redDark: 0x6a271e,
    green: 0x365f51,
    gold: 0xd4ab57,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xede3d2,
    rug: false,
  });
  addSign(shell, "明镜高悬", {
    x: -2.2,
    y: 3.23,
    w: 3.1,
    h: 0.62,
    fontSize: 102,
    background: "#3f2721",
    foreground: "#f3d28a",
    border: "#b78f4e",
    seal: false,
  });
  addViewWindow(shell, p, "mountain", {
    x: -2.15,
    y: 2.03,
    z: -5.02,
    w: 3.65,
    h: 1.42,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  // 公案与太师椅。
  addBox(shell, p.woodDark, 3.15, 0.84, 1.02, -0.2, 0.46, -0.62);
  addBox(shell, p.wood, 3.4, 0.13, 1.2, -0.2, 0.93, -0.62);
  addBox(shell, p.woodLight, 3.5, 0.055, 1.26, -0.2, 1.025, -0.62);
  addBox(shell, p.redDark, 2.7, 0.54, 0.07, -0.2, 0.52, -0.075);
  addBox(shell, p.gold, 2.85, 0.04, 0.075, -0.2, 0.8, -0.065);
  addBox(shell, p.woodDark, 0.98, 1.25, 0.16, -0.2, 0.76, -1.72);
  addBox(shell, p.wood, 0.86, 0.16, 0.7, -0.2, 0.2, -1.35);
  // 案上：惊堂木、印匣、笔架、卷宗与朱砂。
  addBox(shell, p.redDark, 0.27, 0.12, 0.15, -1.25, 1.13, -0.66);
  addBox(shell, p.gold, 0.3, 0.045, 0.18, -1.25, 1.2, -0.66);
  addBox(shell, p.woodDark, 0.47, 0.29, 0.31, 0.35, 1.18, -0.62);
  addBox(shell, p.red, 0.28, 0.13, 0.05, 0.35, 1.22, -0.44);
  addBox(shell, p.ceramic, 0.38, 0.17, 0.25, 0.99, 1.12, -0.72);
  for (const [dx, color] of [
    [-0.1, p.ink],
    [0.0, p.green],
    [0.1, p.red],
  ]) {
    addBox(
      shell,
      color,
      0.028,
      0.28,
      0.028,
      0.99 + dx,
      1.32,
      -0.72,
    ).rotation.z = dx * 1.8;
  }
  addBox(shell, p.paperLight, 0.72, 0.03, 0.48, -0.52, 1.08, -0.57);
  addBox(shell, p.paperLight, 0.68, 0.03, 0.44, -0.46, 1.11, -0.54);
  for (let i = 0; i < 4; i++)
    addBox(shell, p.ink, 0.44, 0.012, 0.016, -0.48, 1.134, -0.7 + i * 0.07, {
      shadow: false,
    });
  addBox(shell, p.red, 0.11, 0.035, 0.11, 1.5, 1.08, -0.64);
  // 两侧卷宗书架与朱漆柱。
  shelfWithBooks(shell, p, -4.45, 3, 5);
  shelfWithBooks(shell, p, 5.17, 3, 7);
  for (const x of [-5.75, 3.28]) {
    const pillar = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.19, 3.6, 12),
      p.redDark,
    );
    pillar.position.set(x, 1.82, -3.68);
    pillar.castShadow = true;
    shell.add(pillar);
  }
  addHangingLamp(shell, p, -1.1, 3.48, -1.35, 0.86);
  addHangingLamp(shell, p, 4.25, 3.45, -1.15, 0.82);
  addCandleStand(shell, p, -3.35, -1.3, 1.1);
  addCandleStand(shell, p, 2.9, -1.3, 1.1);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: -0.2,
    z: -1.47,
    work: "write",
    seed: 321,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 5,
    scale: 0.82,
    seed: 322,
    firstDelay: 1.5,
    works: [
      "sort",
      "sweep",
      "arrange",
      "sort",
      "write",
      "arrange",
      "write",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 云溪边哨 */
export function buildYunxiOutpostInterior() {
  const room = R.yunxiOutpost;
  const p = linjiangPalette({
    plaster: 0xded6c3,
    wood: 0x654c3b,
    woodDark: 0x342a24,
    woodLight: 0x927454,
    woodPale: 0xb59a75,
    floor: 0x706b61,
    floorAlt: 0x7b7469,
    floorDark: 0x48443d,
    green: 0x4a6153,
    red: 0xa34b33,
    stone: mat(0x8f948c),
    stoneLight: mat(0xa8aba0),
    stoneDark: mat(0x686e67),
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe9e2d4,
    rug: false,
  });
  addSign(shell, "云溪边哨", {
    x: 3.05,
    y: 3.62,
    w: 4.0,
    h: 0.98,
    fontSize: 148,
    background: "#35443f",
    foreground: "#f0d58e",
    border: "#b6965a",
  });
  // 山道小窗与巡边地图。
  addViewWindow(shell, p, "mountain", {
    x: -4.65,
    y: 2.68,
    z: -5.02,
    w: 3.35,
    h: 1.55,
    cols: 2,
    rows: 1,
    frame: p.woodDark,
  });
  addBox(shell, p.woodDark, 4.0, 1.23, 0.09, 3.2, 1.86, -5.07);
  const mapTex = canvasTexture(512, 300, (ctx) => {
    const w = 512,
      h = 300;
    ctx.fillStyle = "#e4d4ad";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8c7a55";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = "#63765d";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(40, 210);
    ctx.quadraticCurveTo(150, 160, 240, 160);
    ctx.quadraticCurveTo(340, 150, 478, 60);
    ctx.stroke();
    ctx.strokeStyle = "#9c6e49";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 160);
    ctx.lineTo(305, 250);
    ctx.moveTo(240, 160);
    ctx.lineTo(130, 68);
    ctx.stroke();
    ctx.fillStyle = "#a34b33";
    for (const [x, y] of [
      [240, 160],
      [305, 250],
      [130, 68],
      [430, 92],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#3d4a3c";
    ctx.font = 'bold 28px "KaiTi", serif';
    ctx.fillText("云溪镇界巡防图", 40, 44);
  });
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: mapTex,
      color: mapTex ? 0xffffff : 0xdccfa9,
      roughness: 0.92,
    }),
    3.66,
    1.04,
    3.2,
    1.86,
    -4.99,
  );
  // 兵器架：枪、刀与盾。
  addBox(shell, p.woodDark, 0.16, 1.84, 0.16, 1.08, 1.06, -4.76);
  addBox(shell, p.woodDark, 0.16, 1.84, 0.16, 2.64, 1.06, -4.76);
  addBox(shell, p.woodDark, 1.75, 0.12, 0.16, 1.86, 1.9, -4.76);
  addBox(shell, p.woodDark, 1.75, 0.12, 0.16, 1.86, 0.86, -4.76);
  for (let i = 0; i < 4; i++) {
    const x = 1.3 + i * 0.37;
    addBox(shell, p.woodLight, 0.045, 1.55, 0.045, x, 1.05, -4.66);
    const blade = new T.Mesh(new T.ConeGeometry(0.07, 0.31, 4), p.stoneLight);
    blade.position.set(x, 1.98, -4.66);
    blade.castShadow = true;
    shell.add(blade);
  }
  const shield = new T.Mesh(
    new T.CylinderGeometry(0.38, 0.38, 0.085, 14),
    p.redDark,
  );
  shield.rotation.x = Math.PI / 2;
  shield.position.set(2.95, 1.36, -4.66);
  shield.castShadow = true;
  shell.add(shield);
  addSphere(shell, p.brass, 2.95, 1.36, -4.59, 0.12, 0.12, 0.045, false);
  // 火盆与门边界旗。
  addBox(shell, p.stoneDark, 0.82, 0.22, 0.82, -3.0, 0.17, 1.1);
  addBox(shell, p.ink, 0.59, 0.17, 0.59, -3.0, 0.35, 1.1);
  const emberMat = new T.MeshStandardMaterial({
    color: 0xe5752d,
    emissive: 0xff5515,
    emissiveIntensity: 1.2,
    flatShading: true,
  });
  addSphere(shell, emberMat, -3.0, 0.49, 1.1, 0.2, 0.12, 0.2, false);
  const fireLight = new T.PointLight(0xff8841, 0.9, 5, 2);
  fireLight.position.set(-3.0, 0.85, 1.1);
  shell.add(fireLight);
  addBox(shell, p.woodDark, 0.07, 2.25, 0.07, 5.62, 1.14, -2.12);
  const flagMap = signTexture("云溪", {
    width: 192,
    height: 512,
    fontSize: 96,
    vertical: true,
    background: "#34504c",
    foreground: "#f0d693",
    border: "#b8995c",
  });
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: flagMap,
      color: flagMap ? 0xffffff : 0x34504c,
      roughness: 0.92,
      side: T.DoubleSide,
    }),
    0.62,
    1.3,
    5.55,
    1.7,
    -2.05,
  );
  addSquareTable(shell, p, -1.92, -0.5, { w: 2.2, d: 0.85, h: 0.86 });
  addBox(shell, p.paper, 0.9, 0.026, 0.52, -1.92, 0.925, -0.5);
  addBox(
    shell,
    p.paperLight,
    0.42,
    0.026,
    0.42,
    -2.2,
    0.952,
    -0.55,
  ).rotation.y = 0.18;
  addBox(
    shell,
    p.paperLight,
    0.38,
    0.026,
    0.38,
    -2.03,
    0.952,
    -0.44,
  ).rotation.y = -0.12;
  addBox(shell, p.red, 0.15, 0.035, 0.08, -1.63, 0.943, -0.66).rotation.y = 0.2;
  addSphere(shell, p.ink, -1.42, 0.945, -0.64, 0.09, 0.035, 0.11, false);
  addStools(shell, p, -1.92, -0.5, [
    [0, 0.86],
    [0.65, 0.3],
  ]);
  const counter = addShopCounter(shell, p, {
    x: 2.05,
    z: 1.85,
    w: 3.6,
    d: 1.0,
    plaque: "守界巡签",
    plaqueColors: { background: "#35443f", foreground: "#eed38e" },
  });
  addBox(counter, p.redDark, 0.67, 0.035, 0.4, 1.15, 1.085, 1.8);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 1.0, 1.11, 1.8);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 1.3, 1.11, 1.8);
  addCurio(counter, p, 1.98, 1.08, 1.77, "bottle", 1.1, p.jarBlue);
  addCurio(counter, p, 2.46, 1.08, 1.77, "box", 0.9, p.paper);
  addBox(counter, p.paperLight, 0.32, 0.035, 0.05, 2.7, 1.13, 1.77);
  addCurio(counter, p, 3.39, 1.08, 1.77, "bottle", 1.0, p.jarBrown);
  addHangingLamp(shell, p, -1.4, 3.45, -1.25, 0.82);
  addHangingLamp(shell, p, 4.3, 3.45, -1.1, 0.82);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.94,
    x: 2.05,
    z: 0.55,
    work: "write",
    seed: 331,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 332,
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

/* ------------------------------------------------------------------ 柳溪面馆 */
export function buildYunxiNoodleInterior() {
  const room = R.yunxiNoodle;
  const p = linjiangPalette({
    plaster: 0xe9dcc2,
    wood: 0x78543a,
    woodDark: 0x3e2b21,
    woodLight: 0xa67f53,
    woodPale: 0xc5a172,
    floor: 0x8f6b49,
    floorAlt: 0x9b7551,
    floorDark: 0x624631,
    green: 0x45634e,
    red: 0xa44730,
    gold: 0xd2aa60,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xeee3cc,
    rugColor: 0xcab693,
  });
  addSign(shell, "雪菜笋片面", {
    x: -3.15,
    y: 3.22,
    w: 2.7,
    h: 0.52,
    fontSize: 94,
    background: "#543b29",
    foreground: "#f1d690",
    border: "#b89256",
    seal: false,
  });
  // 灶台：大汤锅、蒸笼与面碗。
  addBox(shell, p.stoneDark, 2.0, 0.86, 1.0, 4.43, 0.47, -3.82);
  addBox(shell, p.stone, 2.1, 0.13, 1.1, 4.43, 0.94, -3.82);
  const potMat = mat(0x3f4544, { metalness: 0.22, roughness: 0.56 });
  const soupPot = new T.Mesh(
    new T.CylinderGeometry(0.42, 0.36, 0.35, 16),
    potMat,
  );
  soupPot.position.set(3.95, 1.15, -3.76);
  soupPot.castShadow = true;
  shell.add(soupPot);
  const soup = new T.Mesh(
    new T.CylinderGeometry(0.35, 0.35, 0.025, 16),
    mat(0xc4a56d),
  );
  soup.position.set(3.95, 1.34, -3.76);
  shell.add(soup);
  for (let i = 0; i < 4; i++) {
    const lid = new T.Mesh(
      new T.CylinderGeometry(0.27, 0.27, 0.055, 14),
      p.woodPale,
    );
    lid.position.set(4.95, 1.09 + i * 0.08, -3.8);
    lid.castShadow = true;
    shell.add(lid);
  }
  const steamMat = new T.MeshBasicMaterial({
    color: 0xf5eee4,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  for (const [x, y, z, sx, sy, sz] of [
    [3.95, 1.6, -3.76, 0.25, 0.36, 0.22],
    [4.85, 1.54, -3.8, 0.2, 0.3, 0.2],
    [4.03, 1.95, -3.74, 0.17, 0.26, 0.16],
  ])
    addSphere(shell, steamMat, x, y, z, sx, sy, sz, false);
  addHangingLamp(shell, p, -1.2, 3.45, -1.3, 0.82);
  addHangingLamp(shell, p, 4.4, 3.42, -1.15, 0.8);
  // 两张面桌，桌面是热汤面、小菜与竹筷。
  addSquareTable(shell, p, -2.0, 0.85, { w: 1.78, d: 0.82, h: 0.82 });
  addTableBowls(shell, p, -2.0, 0.85);
  addStools(shell, p, -2.0, 0.85, [
    [-0.58, 0.72],
    [0.62, 0.62],
    [0.02, 0.85],
  ]);
  addSquareTable(shell, p, -1.45, -1.55, { w: 1.62, d: 0.8, h: 0.82 });
  addTableBowls(shell, p, -1.45, -1.55);
  addStools(shell, p, -1.45, -1.55, [
    [-0.56, -0.67],
    [0.55, -0.62],
  ]);
  const counter = addShopCounter(shell, p, {
    x: 2.9,
    z: 1.86,
    w: 3.3,
    d: 1.02,
    plaque: "柳溪好面",
    plaqueColors: { background: "#543b29", foreground: "#f0d38c" },
  });
  for (const [x, z, m, size] of [
    [1.54, 1.78, p.ceramic, 1.05],
    [1.95, 1.62, p.celadon, 0.85],
    [3.55, 1.76, p.paper, 0.78],
  ]) {
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.25 * size, 0.2 * size, 0.19 * size, 12, 1, true),
      m,
    );
    basket.material = m.clone();
    basket.material.side = T.DoubleSide;
    basket.position.set(x, 1.2, z);
    basket.castShadow = true;
    counter.add(basket);
    addSphere(
      counter,
      p.egg,
      x,
      1.31,
      z,
      0.21 * size,
      0.06,
      0.21 * size,
      false,
    );
  }
  addCurio(counter, p, 4.05, 1.08, 1.71, "jar", 0.9, p.jarBrown);
  addBox(counter, p.redDark, 0.57, 0.035, 0.37, 2.75, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.32, 2.64, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.25, 0.022, 0.32, 2.88, 1.11, 1.81);
  addBox(counter, p.woodDark, 0.62, 0.055, 0.1, 3.1, 1.09, 1.64);

  const owner = addExtraKeeper(scene, room, {
    kind: 1,
    scale: 0.92,
    x: 2.9,
    z: 0.55,
    work: "pour",
    seed: 341,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 342,
    firstDelay: 1.3,
    start: 1,
    works: [
      "serve",
      "arrange",
      "serve",
      "sweep",
      "sort",
      "arrange",
      "write",
      "polish",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 花满楼 */
export function buildYunxiHuamanInterior() {
  const room = R.yunxiHuaman;
  const p = linjiangPalette({
    plaster: 0xe8e2d0,
    wood: 0x6c5a43,
    woodDark: 0x372d25,
    woodLight: 0x9e8460,
    woodPale: 0xc1a77f,
    floor: 0x8a775b,
    floorAlt: 0x958166,
    floorDark: 0x5e503e,
    green: 0x4b6d57,
    greenLight: 0x7d9974,
    greenDark: 0x344f40,
    red: 0xa3574d,
    gold: 0xd0ae65,
    jarBlue: 0x507c87,
    celadon: 0x94b4a8,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xede7d7,
    rugColor: 0xb8c2a9,
  });
  addRoundView(shell, p, "lotus", {
    x: -4.55,
    y: 2.75,
    z: -5.02,
    r: 1.0,
  });
  addSign(shell, "清音雅集", {
    x: 2.8,
    y: 3.19,
    w: 2.7,
    h: 0.52,
    fontSize: 96,
    background: "#445448",
    foreground: "#ecd59b",
    border: "#b69d69",
    seal: false,
  });
  // 琴案与琴叟。
  addBox(shell, p.woodDark, 2.4, 0.72, 0.58, -4.55, 0.41, -3.59);
  addBox(shell, p.wood, 2.6, 0.085, 0.74, -4.55, 0.8, -3.59);
  addBox(shell, p.woodDark, 1.9, 0.08, 0.34, -4.55, 0.88, -3.56);
  for (let i = 0; i < 6; i++)
    addBox(
      shell,
      p.paperLight,
      0.028,
      0.022,
      0.36,
      -5.27 + i * 0.28,
      0.927,
      -3.56,
      {
        shadow: false,
      },
    );
  for (const x of [-5.42, -3.66])
    addBox(shell, p.redDark, 0.08, 0.24, 0.08, x, 0.83, -3.52);
  addCandleStand(shell, p, -5.95, -3.45, 0.8);
  // 棋案与棋叟。
  addSquareTable(shell, p, -1.2, -3.62, { w: 1.38, d: 0.82, h: 0.8 });
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      addSphere(
        shell,
        (i + j) % 2 ? p.ink : p.paperLight,
        -1.65 + i * 0.3,
        0.85,
        -3.83 + j * 0.14,
        0.052,
        0.024,
        0.052,
        false,
      );
    }
  }
  addCurio(shell, p, -0.65, 0.805, -3.58, "jar", 0.75, p.ceramic);
  // 画案与画翁。
  addSquareTable(shell, p, 3.55, -3.55, { w: 2.2, d: 0.9, h: 0.84 });
  addBox(shell, p.paperLight, 1.4, 0.02, 0.56, 3.55, 0.925, -3.53);
  addBox(shell, p.ink, 0.62, 0.02, 0.035, 3.35, 0.945, -3.53).rotation.y = 0.4;
  addBox(shell, p.ink, 0.38, 0.02, 0.03, 3.8, 0.945, -3.6).rotation.y = -0.3;
  addCurio(shell, p, 4.38, 0.84, -3.5, "bottle", 0.88, p.jarBlue);
  addBox(shell, p.paper, 0.6, 0.035, 0.42, 4.83, 0.9, -3.5).rotation.y = -0.15;
  // 茶柜、花架与盆栽。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "以茶会友",
    plaqueColors: { background: "#445448", foreground: "#ecd59b" },
  });
  addTeaPot(counter, p, 1.25, 1.08, 1.75, 1.02);
  addBox(counter, p.ceramic, 0.27, 0.12, 0.25, 1.76, 1.16, 1.76);
  for (let i = 0; i < 6; i++)
    addSphere(
      counter,
      [p.red, p.egg, p.gold][i % 3],
      1.68 + (i % 3) * 0.075,
      1.23 + (i % 2) * 0.04,
      1.74 + (i % 2) * 0.04,
      0.045,
      0.036,
      0.045,
      false,
    );
  addBox(counter, p.woodDark, 0.63, 0.035, 0.4, 2.6, 1.085, 1.8);
  addBox(counter, p.paperLight, 0.27, 0.024, 0.35, 2.48, 1.11, 1.8);
  addBox(counter, p.paperLight, 0.27, 0.024, 0.35, 2.76, 1.11, 1.8);
  addCurio(counter, p, 3.25, 1.08, 1.78, "bottle", 1.1, p.greenDark);
  addCurio(counter, p, 3.77, 1.08, 1.78, "jar", 0.85, p.celadon);
  for (const [x, z, scale, bloom] of [
    [-6.3, -3.55, 0.95, p.red],
    [-2.7, -4.1, 0.8, p.gold],
    [-0.3, 3.9, 0.74, p.red],
    [5.75, 2.65, 0.9, p.red],
    [4.4, 3.85, 0.76, p.gold],
    [-6.35, 2.7, 0.86, p.celadon],
  ]) {
    addPottedPlant(shell, p, x, z, scale, bloom);
  }
  addHangingLamp(shell, p, -1.15, 3.5, -1.3, 0.84);
  addHangingLamp(shell, p, 4.45, 3.48, -1.05, 0.82);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: 1.9,
    z: 0.55,
    work: "pour",
    seed: 351,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 352,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sweep",
      "pour",
      "arrange",
      "sort",
      "write",
      "arrange",
      "polish",
    ],
  });
  const actors = [owner, helper];
  const qin = addExtraFixed(scene, room.guests[0], {
    kind: 4,
    scale: 0.87,
    x: -4.55,
    z: -3.05,
    face: 0,
    work: "play",
    seed: 353,
  });
  const qi = addExtraFixed(scene, room.guests[1], {
    kind: 5,
    scale: 0.84,
    x: -1.2,
    z: -2.98,
    face: Math.PI,
    work: "play",
    seed: 354,
  });
  const hua = addExtraFixed(scene, room.guests[2], {
    kind: 2,
    scale: 0.85,
    x: 3.55,
    z: -2.97,
    face: 0,
    work: "write",
    seed: 355,
  });
  actors.push(qin, qi, hua);
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 云溪刑场 */
export function buildYunxiExecutionInterior() {
  const room = R.yunxiExecutionGround;
  const p = linjiangPalette({
    plaster: 0xd9d1c0,
    wood: 0x665140,
    woodDark: 0x342b24,
    woodLight: 0x92785b,
    woodPale: 0xb39b7d,
    floor: 0x837c6c,
    floorAlt: 0x8d8574,
    floorDark: 0x575248,
    green: 0x4b5b4f,
    red: 0x9f4430,
    redDark: 0x672b21,
    stone: mat(0x8c8c80),
    stoneLight: mat(0xa6a696),
    stoneDark: mat(0x66685f),
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe5ded0,
    rug: false,
    floor: "stone",
  });
  addSign(shell, "云溪刑场", {
    x: 3.05,
    y: 3.62,
    w: 4.1,
    h: 1.0,
    fontSize: 148,
    background: "#453b34",
    foreground: "#efd18c",
    border: "#b89a62",
  });
  // 监刑台与桌案。
  addBox(shell, p.stoneDark, 4.75, 0.37, 1.58, -4.5, 0.2, -3.87);
  addBox(shell, p.stone, 4.6, 0.085, 1.48, -4.5, 0.42, -3.87);
  addBox(shell, p.wood, 1.3, 0.14, 0.48, -3.35, 0.16, -2.96);
  addBox(shell, p.woodLight, 1.36, 0.045, 0.52, -3.35, 0.25, -2.96);
  addBox(shell, p.woodDark, 2.28, 0.72, 0.7, -4.38, 0.78, -4.15);
  addBox(shell, p.wood, 2.45, 0.105, 0.8, -4.38, 1.19, -4.15);
  addBox(shell, p.paperLight, 0.5, 0.03, 0.34, -4.74, 1.255, -4.14);
  addBox(shell, p.paperLight, 0.42, 0.03, 0.3, -4.53, 1.285, -4.15);
  addBox(shell, p.red, 0.2, 0.06, 0.11, -4.98, 1.23, -4.12);
  addSphere(shell, p.brass, -5.08, 1.25, -3.97, 0.07, 0.07, 0.06, false);
  addBox(shell, p.woodDark, 0.5, 0.06, 0.08, -4.06, 1.13, -3.78);
  for (const x of [-4.31, -3.84]) {
    addBox(shell, p.woodDark, 0.08, 0.7, 0.08, x, 0.76, -4.35);
  }
  addBox(shell, p.wood, 0.07, 0.78, 0.07, -4.95, 0.8, -3.29);
  addBox(shell, p.redDark, 0.55, 0.92, 0.04, -4.95, 1.37, -3.27);
  addSphere(shell, p.gold, -4.95, 1.67, -3.23, 0.13, 0.13, 0.055, false);
  // 告示栏、立旗与“肃静”木牌。
  addBox(shell, p.woodDark, 2.7, 1.56, 0.11, 2.95, 2.03, -5.06);
  addBox(shell, p.wood, 2.86, 0.14, 0.4, 2.95, 1.26, -4.99);
  addBox(shell, p.wood, 2.86, 0.14, 0.4, 2.95, 2.72, -4.99);
  const noticeTex = signTexture("告示", {
    width: 512,
    height: 360,
    fontSize: 96,
    background: "#e9dbbd",
    foreground: "#3e3b32",
    border: "#92794f",
  });
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: noticeTex,
      color: noticeTex ? 0xffffff : 0xe9dbbd,
      roughness: 0.92,
    }),
    2.1,
    1.12,
    2.95,
    2.01,
    -4.9,
  );
  addBox(shell, p.redDark, 0.17, 2.8, 0.12, 5.76, 1.44, -2.75);
  addBox(shell, p.red, 0.6, 1.14, 0.035, 5.75, 2.28, -2.78);
  const silence = signTexture("肃静", {
    vertical: true,
    width: 160,
    height: 512,
    fontSize: 88,
    background: "#5c2d25",
    foreground: "#f0d698",
    border: "#ba9c60",
  });
  addBox(shell, p.woodDark, 0.06, 1.82, 0.06, -6.2, 0.92, -1.3);
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: silence,
      color: silence ? 0xffffff : 0x5c2d25,
      roughness: 0.92,
      side: T.DoubleSide,
    }),
    0.49,
    1.42,
    -6.17,
    1.48,
    -1.27,
  );
  addBox(shell, p.woodDark, 0.42, 0.17, 0.42, -4.0, -0.0, 2.45);
  const drum = new T.Mesh(
    new T.CylinderGeometry(0.52, 0.52, 0.38, 16),
    p.redDark,
  );
  drum.rotation.x = Math.PI / 2;
  drum.position.set(-4.0, 0.82, 2.49);
  drum.castShadow = true;
  shell.add(drum);
  addBox(shell, p.wood, 0.1, 0.55, 0.1, -4.0, 0.28, 2.45);
  addHangingLamp(shell, p, 2.5, 3.45, -1.3, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.92,
    x: -4.38,
    z: -3.48,
    y: 0.48,
    work: "write",
    seed: 361,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 0,
    seed: 362,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sweep",
      "sort",
      "arrange",
      "sort",
      "write",
      "polish",
      "sweep",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

/* ------------------------------------------------------------------ 灯影阁 */
export function buildYunxiShadowPuppetInterior() {
  const room = R.yunxiShadowPuppet;
  const p = linjiangPalette({
    plaster: 0xe5d8bc,
    wood: 0x6c4634,
    woodDark: 0x34241d,
    woodLight: 0xa17a52,
    woodPale: 0xc09a69,
    floor: 0x826044,
    floorAlt: 0x8c6849,
    floorDark: 0x59412e,
    green: 0x3c6154,
    red: 0xa3432e,
    redDark: 0x6c2c21,
    gold: 0xd0a75a,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xebe0cb,
    rugColor: 0xb8a17d,
  });
  // 后墙的灯影幕：白色影窗上画着《雁归渡》的提灯女子、纸马与纸船。
  addBox(shell, p.woodDark, 4.4, 0.22, 0.22, -4.35, 0.16, -4.57);
  addBox(shell, p.wood, 4.5, 0.13, 0.34, -4.35, 0.32, -4.57);
  addBox(shell, p.woodDark, 4.04, 0.11, 0.16, -4.35, 3.11, -4.77);
  addBox(shell, p.woodDark, 0.12, 2.6, 0.16, -6.32, 1.8, -4.77);
  addBox(shell, p.woodDark, 0.12, 2.6, 0.16, -2.38, 1.8, -4.77);
  const puppetMap = canvasTexture(640, 360, (ctx) => {
    const w = 640,
      h = 360;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#f5e9bf");
    g.addColorStop(1, "#d9c185");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2d251fcc";
    // 桥与提灯女子
    ctx.fillRect(65, 238, 265, 15);
    ctx.fillRect(100, 250, 16, 75);
    ctx.fillRect(260, 250, 16, 75);
    ctx.beginPath();
    ctx.arc(200, 115, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(170, 196);
    ctx.quadraticCurveTo(200, 136, 230, 196);
    ctx.lineTo(238, 246);
    ctx.lineTo(160, 246);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2d251fcc";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(232, 182);
    ctx.lineTo(276, 156);
    ctx.lineTo(282, 180);
    ctx.stroke();
    ctx.fillStyle = "#b44d31";
    ctx.beginPath();
    ctx.arc(281, 186, 16, 0, Math.PI * 2);
    ctx.fill();
    // 纸马与纸船
    ctx.fillStyle = "#33261fdd";
    ctx.beginPath();
    ctx.ellipse(425, 212, 61, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(386, 224, 13, 68);
    ctx.fillRect(438, 224, 13, 68);
    ctx.beginPath();
    ctx.moveTo(385, 186);
    ctx.lineTo(403, 155);
    ctx.lineTo(415, 191);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(362, 188);
    ctx.lineTo(342, 215);
    ctx.lineTo(380, 204);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(466, 280);
    ctx.quadraticCurveTo(530, 308, 610, 279);
    ctx.lineTo(582, 328);
    ctx.lineTo(492, 328);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(533, 244, 5, 51);
    ctx.beginPath();
    ctx.moveTo(536, 244);
    ctx.lineTo(538, 292);
    ctx.lineTo(579, 280);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5e6b7b";
    for (let i = 0; i < 5; i++)
      ctx.fillRect(20 + i * 37, 318 + (i % 2) * 7, 170, 4);
  });
  addPlane(
    shell,
    new T.MeshBasicMaterial({
      map: puppetMap,
      color: puppetMap ? 0xffffff : 0xf1dfae,
      toneMapped: false,
    }),
    3.77,
    2.5,
    -4.35,
    1.76,
    -4.68,
  );
  // 幕后灯架与影人箱。
  for (const x of [-5.63, -3.08]) {
    addBox(shell, p.woodDark, 0.07, 2.3, 0.07, x, 1.4, -4.27);
    addBox(shell, p.woodDark, 0.46, 0.07, 0.46, x, 2.61, -4.27);
    addSphere(
      shell,
      new T.MeshBasicMaterial({ color: 0xffd78b }),
      x,
      2.83,
      -4.27,
      0.16,
      0.2,
      0.16,
      false,
    );
  }
  addBox(shell, p.woodDark, 1.35, 0.68, 0.57, -5.76, 0.39, -1.65);
  addBox(shell, p.wood, 1.42, 0.08, 0.63, -5.76, 0.76, -1.65);
  for (let i = 0; i < 4; i++) {
    addBox(
      shell,
      p.paperLight,
      0.31,
      0.021,
      0.44,
      -6.14 + i * 0.26,
      0.81,
      -1.62,
    ).rotation.y = 0.05 + i * 0.05;
  }
  // 前台的两张长凳与灯影架。
  addBox(shell, p.woodDark, 2.7, 0.17, 0.57, -1.4, 0.36, 1.15);
  addBox(shell, p.wood, 2.74, 0.08, 0.63, -1.4, 0.47, 1.15);
  for (const x of [-2.46, -0.34]) {
    addBox(shell, p.woodDark, 0.12, 0.38, 0.45, x, 0.19, 1.15);
  }
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "灯影戏楼",
    plaqueColors: { background: "#5a3027", foreground: "#efd18c" },
  });
  addBox(counter, p.redDark, 0.64, 0.035, 0.4, 1.25, 1.085, 1.8);
  addBox(counter, p.paperLight, 0.28, 0.022, 0.35, 1.12, 1.11, 1.8);
  addBox(counter, p.paperLight, 0.28, 0.022, 0.35, 1.4, 1.11, 1.8);
  for (let i = 0; i < 4; i++) {
    addBox(
      counter,
      i % 2 ? p.red : p.gold,
      0.2,
      0.045,
      0.28,
      2.15 + i * 0.26,
      1.12 + i * 0.025,
      1.78,
    ).rotation.y = i * 0.2;
  }
  addCurio(counter, p, 3.45, 1.08, 1.77, "jar", 1.1, p.jarBrown);
  addCurio(counter, p, 4.05, 1.08, 1.77, "box", 0.93, p.paper);
  addHangingLamp(shell, p, 1.2, 3.4, -1.25, 0.84);
  addHangingLamp(shell, p, 4.65, 3.43, -1.1, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 2,
    scale: 0.93,
    x: 1.9,
    z: 0.55,
    work: "arrange",
    seed: 371,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 8,
    seed: 372,
    firstDelay: 1.5,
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

/* ------------------------------------------------------------------ 恒通当铺 */
export function buildYunxiPawnshopInterior() {
  const room = R.yunxiPawnshop;
  const p = linjiangPalette({
    plaster: 0xe4dcc9,
    wood: 0x594e41,
    woodDark: 0x2e2923,
    woodLight: 0x8d7b62,
    woodPale: 0xad997c,
    floor: 0x786b59,
    floorAlt: 0x827564,
    floorDark: 0x544a3e,
    green: 0x475e52,
    red: 0x99452f,
    redDark: 0x632b22,
    gold: 0xcba656,
    brass: 0xbb9b55,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildExtraRoom(room, p, {
    background: 0xe9e1d2,
    rugColor: 0xa9aa95,
  });
  // 柜台后一整面高架，摆着封了当票的旧物。
  addBox(shell, p.woodDark, 4.8, 1.95, 0.14, 2.86, 2.03, -5.04);
  for (const y of [1.42, 2.04, 2.66]) {
    addBox(shell, p.woodDark, 4.72, 0.09, 0.45, 2.86, y - 0.045, -4.93);
  }
  for (const x of [0.46, 2.86, 5.26]) {
    addBox(shell, p.wood, 0.14, 1.98, 0.46, x, 2.04, -4.92);
  }
  const goods = [
    ["jar", p.jarBlue, 1.0],
    ["book", p.paper, 1.0],
    ["box", p.woodPale, 1.0],
    ["jar", p.jarBrown, 0.86],
    ["box", p.paper, 0.9],
    ["bottle", p.jarBlue, 1.0],
    ["jar", p.ceramic, 1.1],
    ["box", p.jarBrown, 1.0],
    ["bottle", p.green, 0.95],
    ["book", p.paperLight, 0.9],
    ["jar", p.jarBlue, 0.95],
    ["box", p.paperLight, 0.9],
  ];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4; i++) {
      const g = goods[r * 4 + i];
      addCurio(
        shell,
        p,
        0.95 + i * 1.24,
        [1.48, 2.1, 2.72][r],
        -4.82,
        g[0],
        g[2],
        g[1],
      );
    }
  }
  // 一块大“當”字招牌。
  const dangMap = signTexture("當", {
    width: 256,
    height: 256,
    fontSize: 168,
    background: "#762f25",
    foreground: "#f0d288",
    border: "#b89957",
  });
  addPlane(
    shell,
    new T.MeshStandardMaterial({
      map: dangMap,
      color: dangMap ? 0xffffff : 0x762f25,
      roughness: 0.86,
    }),
    0.94,
    0.94,
    -4.45,
    2.5,
    -5.01,
  );
  // 高柜台与验物灯。
  const counter = addShopCounter(shell, p, {
    x: 1.9,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "童叟无欺",
    plaqueColors: { background: "#3e3f35", foreground: "#ead18c" },
  });
  addBox(counter, p.woodDark, 0.78, 0.18, 0.55, 1.0, 1.16, 1.78);
  addBox(counter, p.paperLight, 0.48, 0.035, 0.38, 1.0, 1.27, 1.78);
  addBox(counter, p.red, 0.15, 0.03, 0.18, 0.88, 1.3, 1.78).rotation.y = 0.22;
  addBox(counter, p.brass, 0.28, 0.15, 0.25, 2.05, 1.155, 1.76);
  addSphere(counter, p.paperLight, 2.05, 1.24, 1.76, 0.12, 0.028, 0.1, false);
  // 算盘与当票账册。
  addBox(counter, p.woodDark, 0.74, 0.045, 0.33, 2.78, 1.105, 1.78);
  for (const z of [-0.12, 0.12]) {
    addBox(counter, p.woodLight, 0.74, 0.04, 0.035, 2.78, 1.145, 1.78 + z);
  }
  for (let i = 0; i < 5; i++) {
    const x = 2.52 + i * 0.13;
    addBox(counter, p.ink, 0.011, 0.016, 0.27, x, 1.17, 1.78, {
      shadow: false,
    });
    for (let j = 0; j < 2; j++)
      addSphere(
        counter,
        j === 0 ? p.red : p.brass,
        x,
        1.194,
        1.71 + j * 0.075,
        0.027,
        0.021,
        0.027,
        false,
      );
  }
  addBox(counter, p.redDark, 0.55, 0.035, 0.42, 3.73, 1.085, 1.81);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.61, 1.11, 1.81);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.35, 3.84, 1.11, 1.81);
  addCandleStand(counter, p, 3.1, 1.7, 0.85);
  addHangingLamp(shell, p, -1.2, 3.5, -1.25, 0.82);
  addHangingLamp(shell, p, 4.5, 3.47, -1.2, 0.8);

  const owner = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: 1.9,
    z: 0.55,
    work: "write",
    seed: 381,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 5,
    seed: 382,
    firstDelay: 1.5,
    works: [
      "arrange",
      "sort",
      "sweep",
      "arrange",
      "sort",
      "write",
      "polish",
      "arrange",
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}

export const YUNXI_EXTRA_BUILDERS = Object.freeze({
  yunxiHotSpring: buildYunxiHotSpringInterior,
  yunxiWaterfall: buildYunxiWaterfallInterior,
  yunxiPrefect: buildYunxiPrefectInterior,
  yunxiOutpost: buildYunxiOutpostInterior,
  yunxiNoodle: buildYunxiNoodleInterior,
  yunxiHuaman: buildYunxiHuamanInterior,
  yunxiExecutionGround: buildYunxiExecutionInterior,
  yunxiShadowPuppet: buildYunxiShadowPuppetInterior,
  yunxiPawnshop: buildYunxiPawnshopInterior,
  yunxiWangfu: buildYunxiWangfuInterior,
});
