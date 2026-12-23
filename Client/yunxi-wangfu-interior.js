import * as T from "three";
import {
  addBox,
  addCandleStand,
  addExtraKeeper,
  addExtraWalker,
  addHangingLamp,
  addPottedPlant,
  addSign,
  addViewWindow,
  buildTownRoom,
  linjiangPalette,
  makeExtraActors,
} from "./extra-room-kit.js";
import { YUNXI_EXTRA_INTERIORS } from "./yunxi-extra-interiors.js";

const R = YUNXI_EXTRA_INTERIORS;

// 围绕正殿宝座两旁与屏风前留出的安全巡行线；不穿过台基和正中长案。
const ROYAL_ROUTE = [
  { x: -5.65, z: 0.5, face: 2.4 },
  { x: -4.6, z: 2.8, face: 0.7 },
  { x: -2.4, z: 3.18, face: 1.05 },
  { x: 0, z: 3.22, face: 0 },
  { x: 2.4, z: 3.18, face: -1.05 },
  { x: 4.6, z: 2.8, face: -0.7 },
  { x: 5.65, z: 0.5, face: -2.4 },
];

function gildedPanel(shell, p, x, y, z, w, h) {
  addBox(shell, p.woodDark, w, h, 0.12, x, y, z);
  addBox(shell, p.greenDark, w - 0.14, h - 0.16, 0.03, x, y, z + 0.075);
  addBox(shell, p.gold, w - 0.45, 0.035, 0.025, x, y + h * 0.24, z + 0.1);
  addBox(shell, p.gold, w - 0.45, 0.035, 0.025, x, y - h * 0.24, z + 0.1);
  addBox(shell, p.gold, 0.045, h - 0.45, 0.025, x, y, z + 0.1);
}

function carvedScreen(shell, p) {
  // 正殿屏风：四扇木框里嵌青绿屏心，上下压金线，不挡住两侧漏窗。
  addBox(shell, p.woodDark, 4.65, 2.25, 0.14, 0, 1.72, -4.39);
  addBox(shell, p.gold, 4.72, 0.09, 0.16, 0, 2.78, -4.38);
  for (const x of [-1.68, -0.56, 0.56, 1.68])
    gildedPanel(shell, p, x, 1.68, -4.3, 1.0, 1.8);
  addBox(shell, p.woodDark, 4.95, 0.16, 0.34, 0, 0.47, -4.31);
  addBox(shell, p.gold, 4.95, 0.045, 0.34, 0, 0.56, -4.31);
}

function throne(shell, p) {
  // 高位台基与宝座。台基占正殿后部，巡行线从前方绕行。
  addBox(shell, p.woodDark, 5.3, 0.23, 2.25, 0, 0.115, -3.0);
  addBox(shell, p.wood, 5.05, 0.075, 2.0, 0, 0.267, -3.0);
  addBox(shell, p.redDark, 4.2, 0.026, 1.45, 0, 0.32, -3.0);
  addBox(shell, p.gold, 4.23, 0.03, 0.05, 0, 0.325, -3.73);
  addBox(shell, p.redDark, 3.1, 0.15, 0.34, 0, 0.13, -1.68);
  addBox(shell, p.wood, 2.7, 0.12, 0.3, 0, 0.26, -1.84);

  addBox(shell, p.woodDark, 1.38, 0.3, 0.7, 0, 0.46, -3.0);
  addBox(shell, p.red, 1.24, 0.13, 0.6, 0, 0.65, -3.0);
  addBox(shell, p.woodDark, 1.18, 1.13, 0.15, 0, 1.07, -3.37);
  addBox(shell, p.red, 0.9, 0.7, 0.055, 0, 1.1, -3.27);
  addBox(shell, p.gold, 0.58, 0.035, 0.025, 0, 1.4, -3.225);
  for (const sx of [-1, 1]) {
    addBox(shell, p.woodDark, 0.17, 0.61, 0.61, sx * 0.63, 0.62, -2.97);
    addBox(shell, p.gold, 0.2, 0.06, 0.63, sx * 0.63, 0.94, -2.97);
  }
  addBox(shell, p.gold, 1.23, 0.08, 0.18, 0, 1.66, -3.36);
  addBox(shell, p.gold, 0.13, 0.17, 0.17, 0, 1.82, -3.36);
}

function councilTable(shell, p) {
  // 正殿中的长案：《同舟约》《同灯约》《回声约》的抄本与四镇舆图都摊在这里。
  addBox(shell, p.woodDark, 3.5, 0.1, 1.08, -0.45, 0.83, 1.25);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      addBox(
        shell,
        p.woodDark,
        0.16,
        0.78,
        0.16,
        -0.45 + sx * 1.45,
        0.39,
        1.25 + sz * 0.39,
      );
  addBox(shell, p.woodLight, 3.65, 0.055, 1.18, -0.45, 0.885, 1.25);
  addBox(shell, p.paperLight, 1.18, 0.025, 0.72, -1.25, 0.922, 1.24);
  addBox(shell, p.paperLight, 0.82, 0.025, 0.58, 0.54, 0.922, 1.15);
  addBox(shell, p.paperLight, 0.56, 0.025, 0.4, 0.63, 0.939, 1.2);
  for (let i = 0; i < 4; i++)
    addBox(shell, p.ink, 0.36, 0.01, 0.015, -1.45, 0.941, 1.08 + i * 0.08);
  addBox(shell, p.woodDark, 0.46, 0.035, 0.13, -0.15, 0.93, 1.55);
  addBox(shell, p.gold, 0.26, 0.035, 0.07, -0.16, 0.954, 1.55);
  addBox(shell, p.ceramic, 0.28, 0.34, 0.28, 0.98, 1.04, 1.42);
  addBox(shell, p.ceramic, 0.28, 0.34, 0.28, -2.17, 1.04, 1.18);
}

function recordCabinet(shell, p) {
  // 东墙下的旧档柜：王爷旧河工图与四镇名册收在柜中。
  addBox(shell, p.woodDark, 2.15, 1.62, 0.72, 4.65, 0.84, -3.82);
  addBox(shell, p.woodLight, 2.22, 0.08, 0.78, 4.65, 1.69, -3.82);
  for (const x of [4.0, 4.65, 5.3])
    addBox(shell, p.wood, 0.5, 0.42, 0.035, x, 1.22, -3.45);
  for (const x of [4.0, 4.65, 5.3])
    addBox(shell, p.gold, 0.09, 0.09, 0.035, x, 1.19, -3.42);
  addBox(shell, p.paperLight, 0.68, 0.035, 0.42, 4.65, 1.73, -3.84);
  addBox(shell, p.paperLight, 0.45, 0.025, 0.35, 4.42, 1.765, -3.79);
  addBox(shell, p.gold, 1.3, 0.055, 0.15, 4.65, 0.56, -3.45);
}

export function buildYunxiWangfuInterior() {
  const room = R.yunxiWangfu;
  const p = linjiangPalette({
    plaster: 0xe7d6b5,
    plasterShade: 0xd6be96,
    wood: 0x5b3327,
    woodDark: 0x291b18,
    woodLight: 0x8f5c3d,
    woodPale: 0xb58a5e,
    floor: 0x654534,
    floorAlt: 0x72503b,
    floorDark: 0x3f2c23,
    red: 0xa43b2b,
    redDark: 0x6d281f,
    green: 0x2f594e,
    greenLight: 0x507b68,
    greenDark: 0x223f3a,
    gold: 0xd9ae58,
    brass: 0xbd9450,
    celadon: 0x9bb6a6,
  });
  const {
    scene,
    camera,
    room: shell,
  } = buildTownRoom(room.id, room.name, p, "waterside", {
    background: 0xe9dcc4,
    rugColor: 0x773d31,
  });
  addSign(shell, room.name, {
    x: 0,
    y: 3.33,
    w: 4.6,
    h: 1.0,
    fontSize: 112,
    background: "#38201c",
    foreground: "#f5d68f",
    border: "#c9a054",
    seal: true,
    sealText: "靖",
  });
  addViewWindow(shell, p, "mountain", {
    x: -3.18,
    y: 2.0,
    z: -5.02,
    w: 2.6,
    h: 1.4,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  addViewWindow(shell, p, "mountain", {
    x: 3.18,
    y: 2.0,
    z: -5.02,
    w: 2.6,
    h: 1.4,
    cols: 3,
    rows: 2,
    frame: p.woodDark,
  });
  for (const x of [-5.47, 5.47]) {
    const pillar = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.2, 3.72, 12),
      p.redDark,
    );
    pillar.position.set(x, 1.88, -3.34);
    pillar.castShadow = true;
    shell.add(pillar);
  }
  carvedScreen(shell, p);
  throne(shell, p);
  councilTable(shell, p);
  recordCabinet(shell, p);
  addHangingLamp(shell, p, -1.15, 3.47, -1.2, 0.88);
  addHangingLamp(shell, p, 4.2, 3.45, -1.05, 0.84);
  addHangingLamp(shell, p, -4.55, 3.42, 1.25, 0.8);
  addCandleStand(shell, p, -3.2, -2.15, 1.04);
  addCandleStand(shell, p, 3.05, -2.15, 1.04);
  addPottedPlant(shell, p, 6.25, 3.72, 0.95, p.greenLight);
  addPottedPlant(shell, p, -6.52, 3.72, 0.95, p.gold);

  const keeper = addExtraKeeper(scene, room, {
    kind: 3,
    scale: 0.93,
    x: 4.08,
    z: -2.96,
    face: 0.34,
    work: "sort",
    seed: 341,
  });
  const helper = addExtraWalker(scene, room, {
    kind: 5,
    scale: 0.82,
    seed: 342,
    firstDelay: 1.5,
    route: ROYAL_ROUTE,
    works: ["sort", "arrange", "write", "polish", "arrange", "write", "sort"],
  });
  const actors = [keeper, helper];
  return { scene, camera, actors, update: makeExtraActors(actors) };
}
