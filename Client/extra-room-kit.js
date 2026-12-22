import * as T from "three";
import { indoorActor } from "./interior-actors.js";
import {
  addBox,
  addHangingLamp,
  addPlane,
  addResident,
  addShopCounter,
  addSign,
  addSphere,
  canvasTexture,
  makeActorsUpdate,
  mat,
  signTexture,
  themePalette,
} from "./interior-shops.js";
import {
  addRoundTeaTable,
  addRoundView,
  addTeaPot,
  addViewWindow,
  buildTownRoom,
  linjiangPalette,
  qinglanPalette,
  viewTexture,
} from "./town-interior-rooms.js";

export {
  addBox,
  addHangingLamp,
  addPlane,
  addResident,
  addShopCounter,
  addSign,
  addSphere,
  addRoundTeaTable,
  addRoundView,
  addTeaPot,
  addViewWindow,
  buildTownRoom,
  canvasTexture,
  linjiangPalette,
  makeActorsUpdate,
  mat,
  qinglanPalette,
  signTexture,
  themePalette,
  viewTexture,
};

// 避开柜台/桌椅等陈设的一圈室内“巡逻线”：前厅 3 点、右侧、后厅、左侧。
export const SAFE_ROUTE = Object.freeze([
  { x: -5.65, z: 0.5, face: 2.4 },
  { x: -3.85, z: 3.14, face: 0.7 },
  { x: -0.4, z: 3.16, face: Math.PI },
  { x: 4.65, z: 3.12, face: Math.PI },
  { x: 5.75, z: 0.75, face: 2.5 },
  { x: 5.35, z: -2.55, face: Math.PI },
  { x: -0.2, z: -2.7, face: Math.PI },
  { x: -3.95, z: -2.65, face: Math.PI },
]);

export const DEFAULT_WORKS = [
  "arrange",
  "sweep",
  "sort",
  "arrange",
  "sort",
  "write",
  "arrange",
  "polish",
];

export function defineExtraRoom(id, townId, data) {
  return Object.freeze({
    id,
    townId,
    area:
      townId === "qinglan"
        ? "青岚镇"
        : townId === "linjiang"
          ? "临江镇"
          : "云溪镇",
    badgeTitle: "今日当值",
    exitLabel: `回到${data.name}门口`,
    footKicker: `${data.name} · ${data.subtitle}`,
    chatter: [],
    ...data,
  });
}

export function buildExtraRoom(room, p, options = {}) {
  const { signText = room.name, signColors = {}, ...rest } = options;
  const theme = room.townId === "qinglan" ? "mountain" : "waterside";
  const built = buildTownRoom(room.id, room.name, p, theme, rest);
  const background =
    signColors.background ??
    (room.townId === "qinglan"
      ? "#3a4c3c"
      : room.townId === "linjiang"
        ? "#28505b"
        : "#28483e");
  addSign(built.room, signText, {
    background,
    foreground: signColors.foreground ?? "#f2d893",
    border: signColors.border ?? "#bd9758",
    fontSize: signColors.fontSize ?? 150,
    seal: true,
    sealText:
      signColors.sealText ??
      (room.townId === "qinglan"
        ? "青岚"
        : room.townId === "linjiang"
          ? "临江"
          : "云溪"),
  });
  return built;
}

export function addExtraKeeper(scene, room, options = {}) {
  const {
    kind = 3,
    scale = 0.93,
    x = 1.9,
    z = 0.55,
    face = 0.08,
    work = "write",
    seed = 201,
    y = 0.035,
  } = options;
  const model = addResident(scene, kind, {
    name: room.keeper,
    role: room.role,
    scale,
  });
  return indoorActor({
    model,
    name: room.keeper,
    role: room.role,
    primary: true,
    seed,
    y,
    nodes: [{ x, z, face, work }],
  });
}

export function addExtraWalker(scene, room, which = "helper", options = {}) {
  if (typeof which === "object") {
    options = which;
    which = "helper";
  }
  const helper = room[which];
  if (!helper) return null;
  const {
    kind = 8,
    scale = 0.82,
    seed = 202,
    speed = 0.5,
    firstDelay = 1.5,
    start = 2,
    works = DEFAULT_WORKS,
    y = 0.035,
    route = SAFE_ROUTE,
  } = options;
  const model = addResident(scene, kind, {
    name: helper.name,
    role: helper.role,
    scale,
  });
  const nodes = route.map((node, index) => ({
    ...node,
    work: works[index % works.length],
    dwell: 2.8 + (index % 3) * 0.3,
  }));
  const actor = indoorActor({
    model,
    name: helper.name,
    role: helper.role,
    seed,
    start,
    speed,
    firstDelay,
    y,
    nodes,
  });
  actor.talkLines = helper.lines ?? [];
  return actor;
}

export function addExtraFixed(scene, entry, options = {}) {
  const {
    kind = 4,
    scale = 0.84,
    x = -2.2,
    z = -1.6,
    y = 0.035,
    face = 0.08,
    work = "story",
    seed = 203,
  } = options;
  const model = addResident(scene, kind, {
    name: entry.name,
    role: entry.role,
    scale,
  });
  const actor = indoorActor({
    model,
    name: entry.name,
    role: entry.role,
    fixed: true,
    seed,
    y,
    nodes: [{ x, z, face, work }],
  });
  actor.talkLines = entry.lines ?? [];
  return actor;
}

export function addSquareTable(room, p, x, z, options = {}) {
  const {
    w = 1.6,
    d = 0.82,
    h = 0.82,
    matTop = p.wood,
    matLeg = p.woodDark,
  } = options;
  addBox(room, matTop, w, 0.09, d, x, h, z);
  addBox(room, matLeg, w * 0.82, 0.12, d * 0.74, x, h - 0.1, z, {
    shadow: false,
  });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        room,
        matLeg,
        0.1,
        h - 0.1,
        0.1,
        x + sx * (w * 0.39),
        (h - 0.1) / 2,
        z + sz * (d * 0.32),
      );
    }
  }
}

export function addStools(room, p, x, z, positions = [[0, 0.8]]) {
  for (const [dx, dz] of positions) {
    const top = new T.Mesh(new T.CylinderGeometry(0.23, 0.2, 0.13, 10), p.wood);
    top.position.set(x + dx, 0.46, z + dz);
    top.castShadow = true;
    room.add(top);
    const leg = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.13, 0.4, 8),
      p.woodDark,
    );
    leg.position.set(x + dx, 0.22, z + dz);
    room.add(leg);
  }
}

export function addPottedPlant(room, p, x, z, scale = 1, bloom = p.red) {
  const plant = new T.Group();
  plant.name = "盆栽";
  plant.position.set(x, 0.04, z);
  const pot = new T.Mesh(
    new T.CylinderGeometry(0.27 * scale, 0.2 * scale, 0.4 * scale, 10),
    p.jarBrown,
  );
  pot.position.y = 0.2 * scale;
  pot.castShadow = true;
  plant.add(pot);
  addSphere(
    plant,
    p.woodDark,
    x * 0 + 0,
    0.41 * scale,
    0,
    0.2 * scale,
    0.035 * scale,
    0.2 * scale,
    false,
  );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.08;
    const leaf = addSphere(
      plant,
      i % 2 ? p.green : p.greenLight,
      Math.cos(a) * 0.23 * scale,
      (0.56 + (i % 3) * 0.12) * scale,
      Math.sin(a) * 0.15 * scale,
      0.16 * scale,
      0.07 * scale,
      0.11 * scale,
    );
    leaf.rotation.z = Math.cos(a) * 0.4;
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4;
    addSphere(
      plant,
      bloom,
      Math.cos(a) * 0.23 * scale,
      (0.84 + (i % 2) * 0.1) * scale,
      Math.sin(a) * 0.15 * scale,
      0.075 * scale,
      0.06 * scale,
      0.075 * scale,
      false,
    );
  }
  room.add(plant);
  return plant;
}

export function addShelfBoard(room, p, x, y, z, w = 3.6, d = 0.44) {
  return addBox(room, p.woodDark, w, 0.085, d, x, y - 0.042, z);
}

/** 给多宝格/货架摆一排容易认的小物，type: jar|book|box|bottle|bowl。 */
export function addCurio(
  room,
  p,
  x,
  y,
  z,
  type = "jar",
  size = 1,
  color = null,
) {
  const m1 = color ?? p.ceramic;
  if (type === "book") {
    for (let i = 0; i < 3; i++) {
      addBox(
        room,
        i % 2 ? p.paper : p.paperLight,
        0.33 * size,
        0.055 * size,
        0.24 * size,
        x,
        y + 0.028 * size + i * 0.058 * size,
        z,
      );
    }
    addBox(
      room,
      p.redDark,
      0.35 * size,
      0.03 * size,
      0.26 * size,
      x,
      y + 0.01,
      z,
      {
        shadow: false,
      },
    );
  } else if (type === "box") {
    addBox(
      room,
      m1,
      0.39 * size,
      0.28 * size,
      0.28 * size,
      x,
      y + 0.14 * size,
      z,
    );
    addBox(
      room,
      p.paperLight,
      0.2 * size,
      0.1 * size,
      0.018 * size,
      x,
      y + 0.16 * size,
      z + 0.15 * size,
      {
        shadow: false,
      },
    );
  } else if (type === "bottle") {
    const body = new T.Mesh(
      new T.CylinderGeometry(0.09 * size, 0.12 * size, 0.29 * size, 9),
      m1,
    );
    body.position.set(x, y + 0.145 * size, z);
    body.castShadow = true;
    room.add(body);
    addBox(
      room,
      p.woodDark,
      0.08 * size,
      0.08 * size,
      0.08 * size,
      x,
      y + 0.33 * size,
      z,
    );
  } else if (type === "bowl") {
    const bowl = new T.Mesh(
      new T.CylinderGeometry(
        0.18 * size,
        0.12 * size,
        0.12 * size,
        10,
        1,
        true,
      ),
      m1,
    );
    bowl.material = m1.clone();
    bowl.material.side = T.DoubleSide;
    bowl.position.set(x, y + 0.06 * size, z);
    room.add(bowl);
  } else {
    const jar = new T.Mesh(
      new T.CylinderGeometry(0.14 * size, 0.125 * size, 0.32 * size, 10),
      m1,
    );
    jar.position.set(x, y + 0.16 * size, z);
    jar.castShadow = true;
    room.add(jar);
    addSphere(
      room,
      p.brass,
      x,
      y + 0.335 * size,
      z,
      0.115 * size,
      0.035 * size,
      0.115 * size,
      false,
    );
  }
}

export function addCandleStand(room, p, x, z, scale = 1) {
  addBox(
    room,
    p.brass,
    0.16 * scale,
    0.04 * scale,
    0.16 * scale,
    x,
    0.04 + 0.02 * scale,
    z,
  );
  addBox(
    room,
    p.brass,
    0.045 * scale,
    0.46 * scale,
    0.045 * scale,
    x,
    0.3 * scale,
    z,
  );
  addBox(
    room,
    p.paper,
    0.075 * scale,
    0.17 * scale,
    0.075 * scale,
    x,
    0.62 * scale,
    z,
  );
  const flame = new T.Mesh(
    new T.ConeGeometry(0.045 * scale, 0.14 * scale, 6),
    new T.MeshBasicMaterial({ color: 0xffd37b }),
  );
  flame.position.set(x, 0.78 * scale, z);
  room.add(flame);
}

export function addTextileRoll(room, p, x, y, z, material, length = 0.8) {
  const roll = new T.Mesh(
    new T.CylinderGeometry(0.105, 0.105, length, 9),
    material,
  );
  roll.rotation.z = Math.PI / 2;
  roll.position.set(x, y, z);
  roll.castShadow = true;
  room.add(roll);
  return roll;
}

export function makeExtraActors(actors) {
  return makeActorsUpdate(actors);
}
