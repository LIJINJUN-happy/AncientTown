import * as T from "three";

// 侧厢在旧内堂边界外扩建，给人物巡走、工位和原有动画保留净空。
const plans = [
  [
    "庭院",
    0x496956,
    "yunxiHotSpring yunxiWaterfall qinglanFlowerShop yunxiHuaman",
  ],
  [
    "藏书阁",
    0x344e5b,
    "qinglanAcademy qinglanPaintingShop qinglanInkWorkshop qinglanQinglou3",
  ],
  ["戏台", 0x953c38, "qinglanQinglou qinglanOpera yunxiShadowPuppet"],
  [
    "楼座",
    0x804553,
    "qinglanQinglou2 tingchao qinglanInn qinglanRestaurant teahouse qinglanCasino shiguDrumTower",
  ],
  [
    "工棚",
    0x875334,
    "smith qinglanMill qinglanStoneShop linjiangWinery yunxiNoodle",
  ],
  [
    "货栈",
    0x76623c,
    "grainShop general linjiangGranary linjiangRiceSale yunxiPawnshop yunxiArmory shiguSaltStore",
  ],
  [
    "石关",
    0x525e62,
    "yunxiExecutionGround yunxiOutpost linjiangGate qinglanPrison",
  ],
  [
    "礼堂",
    0x893d2b,
    "yunxiPrefect yunxiWangfu linjiangRuinedTemple qinglanMountainShrine yamen qinglanDaoist linjiangBuddhistTemple",
  ],
  ["水榭", 0x26666b, "linjiangFishMarket linjiangLanternShop"],
  ["绣廊", 0x625481, "silkShop qinglanWeavingShop"],
  [
    "铺面",
    0x416053,
    "pharmacy hudongXiu yuhang yunxiBunShop linjiangRiceWineShop shiguTea",
  ],
];
export const layouts = Object.fromEntries(
  plans.flatMap(([name, color, ids]) =>
    ids.split(" ").map((id, index) => [id, { name, color, index }]),
  ),
);

const cube = new T.BoxGeometry();
const orb = new T.SphereGeometry(1, 12, 8);
function batchParts(group) {
  const groups = new Map();
  for (const part of group.children) {
    const key = part.material.uuid + part.geometry.uuid;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }
  for (const parts of groups.values()) {
    if (parts.length < 3) continue;
    const batch = new T.InstancedMesh(
      parts[0].geometry,
      parts[0].material,
      parts.length,
    );
    batch.castShadow = batch.receiveShadow = true;
    parts.forEach((part, i) => {
      part.updateMatrix();
      batch.setMatrixAt(i, part.matrix);
      group.remove(part);
    });
    group.add(batch);
  }
}
export function fitInterior(room, p, id, view) {
  const { name, color, index } = layouts[id];
  const group = new T.Group();
  group.name = name;
  room.add(group);
  const material = (color) =>
    new T.MeshStandardMaterial({ color, roughness: 0.85 });
  const ink = material(color),
    gold = material(0xd7ad62),
    stone = material(0x827f72),
    pale = material(0xeee0bc);
  const wood = p.wood,
    dark = p.woodDark,
    light = p.woodLight;
  function piece(g, m, x, y, z, w, h, d) {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.castShadow = true;
    obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }
  const box = (...a) => piece(cube, ...a);
  const ball = (...a) => piece(orb, ...a);
  const beam = (z, y, endZ, endY, x, m = wood, size = 0.12) => {
    const dz = endZ - z,
      dy = endY - y;
    box(
      m,
      x,
      (y + endY) / 2,
      (z + endZ) / 2,
      size,
      size,
      Math.hypot(dy, dz),
    ).rotation.x = -Math.atan2(dy, dz);
  };
  function rail(x, z, len, y) {
    for (const dy of [0.15, 0.78]) box(wood, x, y + dy, z, 0.13, 0.1, len);
    const n = Math.ceil(len / 0.36);
    for (let i = 0; i <= n; i++) {
      const post = i === 0 || i === n;
      const at = z - len / 2 + (i * len) / n;
      box(
        post ? dark : light,
        x,
        y + 0.43,
        at,
        post ? 0.16 : 0.05,
        post ? 0.94 : 0.64,
        post ? 0.16 : 0.05,
      );
      if (post) box(gold, x, y + 0.92, at, 0.19, 0.07, 0.19);
    }
  }
  const garden = name === "庭院",
    water = name === "水榭",
    open = garden || water;
  const hall = name === "礼堂",
    fort = name === "石关",
    loft = name === "楼座",
    stage = name === "戏台";
  const shop = name === "铺面";
  const depth = open ? 3.35 : loft || stage ? 2.65 : 2.1;
  const outer = -7.65 - depth,
    mid = -7.65 - depth / 2;
  const accent = stage || hall ? ink : dark;
  // 分段入口与向外跌落的台阶，沿剖面留出视线。
  const door = hall ? 0 : ((index % 3) - 1) * 3;
  const wide = hall || fort ? 5 : 3;
  const base = fort || hall || open ? stone : wood;
  for (let i = 0; i < 3; i++) {
    box(
      base,
      door,
      -0.05 - i * 0.09,
      5.5 + i * 0.31,
      wide + 0.27 * i,
      0.16,
      0.32,
    );
    box(
      base === stone ? pale : light,
      door,
      0.013 - i * 0.09,
      5.66 + i * 0.31,
      wide + 0.27 * i,
      0.032,
      0.035,
    );
  }
  for (const side of [-1, 1]) {
    const x = door + side * (wide / 2 + 0.22);
    box(base, x, 0.17, 5.08, 0.36, 0.45, 0.39);
    box(accent, x, 0.46, 5.08, 0.25, 0.21, 0.25);
    box(gold, x, 0.59, 5.08, 0.31, 0.06, 0.31);
    if (hall || fort || loft)
      box(
        base,
        (x + side * 7.55) / 2,
        0.105,
        5.08,
        7.55 - Math.abs(x),
        0.21,
        0.19,
      );
  }
  if (shop) {
    for (let i = 0; i < 6; i++) {
      const z = -4.42 + i * 1.74;
      box(dark, -7.14, 4.39, z, 0.94, 0.17, 0.21);
      box(light, -7.24, 4.22, z, 0.54, 0.17, 0.18);
      box(ink, -6.78, 4.4, z, 0.24, 0.23, 0.25);
    }
    box(wood, -6.82, 4.54, -0.1, 0.16, 0.14, 10.5);
    batchParts(group);
    return;
  }
  box(dark, mid, -0.1, -0.1, depth + 0.2, 0.18, 10.8);
  const lagoon = material(
    garden && id !== "yunxiHotSpring" ? 0x637d63 : 0x468685,
  );
  for (let i = 0; i < 16; i++)
    box(
      open ? lagoon : i % 3 ? wood : light,
      mid,
      0.008,
      -5.16 + i * 0.675,
      depth + 0.2,
      0.06,
      open ? 0.676 : 0.66,
    );
  // 远墙转折到侧厢。开放廊侧的远景留在柱后，近处为水池或庭石。
  box(p.plaster, mid, 2.19, -5.36, depth + 0.18, 4.38, 0.29);
  box(dark, mid, 4.43, -5.34, depth + 0.24, 0.2, 0.34);
  box(
    open ? stone : p.plaster,
    outer,
    open ? 0.48 : 2.22,
    -0.1,
    0.23,
    open ? 0.96 : 4.44,
    10.7,
  );
  box(dark, outer, open ? 1 : 4.46, -0.1, 0.32, 0.16, 10.85);
  if (open && view) {
    const sky = new T.MeshBasicMaterial({ map: view, side: T.DoubleSide });
    box(dark, outer, 2.62, -1.67, 0.14, 3.32, 7.43);
    box(sky, outer + 0.08, 2.62, -1.67, 0.03, 3.08, 7.19);
    for (const z of [-5.2, -2.8, -0.4, 1.92])
      box(wood, outer + 0.13, 2.62, z, 0.12, 3.32, 0.085);
  }
  for (const z of [-5.13, 5.08]) {
    const h = open && z > 0 ? 1.05 : 4.52;
    box(dark, outer, h / 2, z, 0.21, h, 0.22);
  }
  const bays = fort ? 5 : stage || loft ? 2 : 3;
  for (let i = 0; i <= bays; i++) {
    const z = -5.12 + (10.16 * i) / bays;
    box(accent, -7.53, 2.22, z, 0.24, 4.46, 0.24);
    box(stone, -7.53, 0.25, z, 0.42, 0.5, 0.42);
    box(light, -7.53, 4.1, z, 0.43, 0.15, 0.57);
    box(accent, -7.53, 4.27, z, 0.54, 0.17, 0.86);
    box(gold, -7.53, 3.97, z, 0.27, 0.08, 0.27);
  }
  box(accent, -7.53, 4.48, -0.06, 0.36, 0.24, 10.62);
  if (open) {
    // 廊下灯与垂穗，沿木栈外沿排布。
    const silk = material(id === "linjiangLanternShop" ? 0xd65e32 : 0xf7cc78);
    silk.emissive.setHex(0x693005);
    for (const z of [-3.4, 0, 3.3]) {
      box(dark, -7.51, 4, z, 0.025, 0.8, 0.025);
      ball(silk, -7.51, 3.28, z, 0.29, 0.41, 0.29);
      for (const y of [2.92, 3.65]) box(gold, -7.51, y, z, 0.35, 0.09, 0.35);
      box(wood, -7.51, 2.72, z, 0.045, 0.34, 0.045);
    }
    rail(-7.55, -3.43, 3.1, 0.05);
    rail(-7.55, 3.33, 3.1, 0.05);
    for (let i = 0; i < 8; i++)
      box(light, mid, 0.12, -1.16 + i * 0.31, depth, 0.16, 0.29);
    if (garden) {
      const leaves = material(id === "qinglanFlowerShop" ? 0xc86b78 : 0x3c7055);
      for (let i = 0; i < 3; i++) {
        const z = [-3.45, 2.45, 4.1][i],
          x = mid + (i - 1) * 0.53,
          h = 2.9 - i * 0.72;
        ball(stone, x, 0.34, z, 0.76, 0.58, 0.74);
        box(wood, x, h / 2, z, 0.12, h, 0.12).rotation.z = 0.12;
        for (let j = 0; j < 5; j++)
          ball(
            j % 2 ? ink : leaves,
            x - 0.15 + 0.44 * Math.sin(j * 4),
            h - 0.13 * j,
            z + 0.53 * Math.cos(j * 4),
            0.63,
            0.38,
            0.62,
          );
      }
    } else {
      for (const z of [-4, -3, 2, 3.45, 4.3]) {
        ball(ink, mid + 0.65 * Math.sin(z * 4), 0.07, z, 0.42, 0.045, 0.38);
        ball(pale, mid + 0.65 * Math.sin(z * 4), 0.17, z, 0.13, 0.14, 0.13);
      }
    }
  } else if (name === "藏书阁" || name === "货栈") {
    const books = name === "藏书阁";
    const paint = [ink, light, pale, material(0x884635)];
    for (let i = 0; i < 5; i++) {
      const z = -4.15 + i * 2;
      box(dark, outer + 0.4, 2.13, z - 0.98, 0.8, 4.22, 0.1);
      const rows = books ? 6 : 3;
      for (let j = 0; j <= rows; j++) {
        const y = 0.15 + (j * 3.91) / rows;
        box(wood, outer + 0.46, y, z, 0.92, 0.095, 2);
        if (j === rows) continue;
        if (books) {
          if ((i + j + index) % 4 === 0) {
            for (let k = 0; k < 4; k++) {
              const at = z + (k % 2 ? 0.12 : -0.08);
              box(
                paint[(j + k) % 4],
                outer + 0.54,
                y + 0.115 + k * 0.13,
                at,
                0.67,
                0.129,
                1.39,
              );
              box(
                pale,
                outer + 0.88,
                y + 0.115 + k * 0.13,
                at,
                0.025,
                0.072,
                1.22,
              );
            }
          } else
            for (let k = 0; k < 7; k++) {
              const at = z - 0.76 + k * 0.25,
                h = 0.53 - 0.041 * ((j + 2 * k + i) % 4);
              const tone = paint[(k + j * 3 + i + index) % 4];
              box(tone, outer + 0.58, y + 0.05 + h / 2, at, 0.61, h, 0.234);
              box(
                tone === pale ? ink : pale,
                outer + 0.89,
                y + h - 0.075,
                at,
                0.018,
                0.16,
                0.084,
              );
            }
          box(gold, outer + 0.93, y, z, 0.04, 0.12, 0.45);
        } else {
          box(light, outer + 0.64, y + 0.57, z, 1.14, 1.02, 1.68);
          for (const dz of [-0.55, 0.55])
            box(dark, outer + 0.65, y + 0.57, z + dz, 1.17, 1.05, 0.09);
          box(pale, outer + 1.225, y + 0.62, z, 0.03, 0.42, 0.29);
        }
      }
    }
    if (!books) rail(-7.55, 2.55, 4.8, 0.04);
  } else if (stage || loft) {
    const y = loft ? 2.54 : 0.45;
    box(wood, mid, y, loft ? -2.65 : -0.08, depth, 0.23, loft ? 5.02 : 10.35);
    box(gold, -7.56, y, loft ? -2.65 : -0.08, 0.06, 0.06, loft ? 5.02 : 10.35);
    if (loft) {
      rail(-7.59, -2.65, 5, 0.12 + y);
      for (const z of [-3.75, -1.65]) {
        box(dark, mid, 2.88, z, 1.4, 0.45, 0.64);
        box(ink, mid, 3.15, z, 1.44, 0.12, 0.69);
      }
      for (let i = 0; i < 10; i++) {
        const h = 0.26 * (i + 1);
        box(light, mid, h / 2, 3.43 - i * 0.34, depth - 0.4, h, 0.33);
      }
      beam(3.6, 0.8, 0.18, 3.4, -7.9);
      for (let i = 0; i <= 5; i++)
        box(dark, -7.9, 0.65 + i * 0.52, 3.43 - i * 0.68, 0.07, 0.8, 0.07);
    } else {
      // 两面立鼓与鼓架
      for (const z of [-2.55, 2.45]) {
        for (const d of [-0.58, 0.58]) {
          box(wood, mid, 1.27, z + d, 0.16, 1.44, 0.14);
          box(gold, mid, 1.99, z + d, 0.2, 0.09, 0.2);
        }
        box(dark, mid, 1.08, z, 0.18, 0.14, 1.55);
        ball(ink, mid, 1.64, z, 0.52, 0.63, 0.63);
        ball(pale, mid + 0.38, 1.64, z, 0.14, 0.51, 0.51);
        for (let i = 0; i < 12; i++)
          ball(
            gold,
            mid + 0.45,
            1.64 + 0.455 * Math.sin((i * Math.PI) / 6),
            z + 0.455 * Math.cos((i * Math.PI) / 6),
            0.038,
            0.038,
            0.038,
          );
      }
      for (let i = 0; i < 24; i++)
        box(
          i % 2 ? ink : dark,
          outer + 0.24 + 0.065 * (i % 2),
          2.46,
          -4.94 + i * 0.42,
          0.18,
          3.86,
          0.43,
        );
      for (const z of [-4.64, -0.58, 0.48, 4.54])
        box(ink, -7.58, 2.42, z, 0.35, 3.69, 0.82);
    }
    for (let i = 0; i < 24; i++) {
      const z = -4.93 + i * 0.42,
        dy = 0.36 + 0.43 * Math.abs(Math.sin(((i + 0.5) * Math.PI) / 12));
      box(ink, -7.39, 4.37 - dy / 2, z, 0.13, dy, 0.422);
      box(gold, -7.38, 4.37 - dy, z, 0.14, 0.054, 0.421);
    }
  } else if (fort || hall) {
    for (let i = 0; i < 10; i++) {
      box(
        i % 2 ? stone : dark,
        outer + 0.16,
        1.98,
        -4.72 + i * 1.035,
        0.26,
        3.94,
        1.02,
      );
      box(stone, outer, 4.74, -4.72 + i * 1.035, 0.48, 0.51, 0.66);
    }
    if (fort) {
      for (let i = 0; i < 31; i++)
        box(dark, -7.52, 2, -4.97 + i * 0.33, 0.095, 4, 0.095);
      for (const y of [0.48, 2.4, 3.68])
        box(wood, -7.49, y, 0, 0.17, 0.15, 10.3);
    } else {
      for (let i = 0; i < 3; i++) {
        const z = -3.43 + i * 3.38;
        box(ink, -7.51, 2.75, z, 0.055, 2.79, 1.27);
        box(gold, -7.47, 1.36, z, 0.1, 0.09, 1.4);
        box(gold, -7.47, 2.95, z, 0.06, 0.66, 0.66).rotation.x = Math.PI / 4;
      }
    }
  } else if (name === "绣廊") {
    for (let i = 0; i < 8; i++) {
      const z = -4.51 + i * 1.24,
        h = 2.2 + (i % 3) * 0.51;
      box(dark, mid, 3.94, z, depth, 0.11, 0.11);
      box([ink, pale, light][i % 3], mid, 3.9 - h / 2, z, 0.06, h, 1.09);
      for (const d of [0.12, 0.23])
        box(gold, mid, 3.9 - h + d, z, 0.09, 0.05, 1.1);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const z = -4.75 + i * 2.32;
      box(wood, mid, 4.42, z, depth + 0.36, 0.19, 0.2);
      for (const side of [-1, 1]) {
        box(
          light,
          mid + (side * depth) / 4,
          4.85,
          z,
          depth * 0.69,
          0.16,
          0.19,
        ).rotation.z = -side * 0.69;
      }
      box(wood, mid, 4.82, z, 0.14, 0.85, 0.14);
    }
    box(dark, mid, 5.25, -0.12, 0.22, 0.2, 10.36);
    for (const z of [-4, -2.6, 2.45, 4]) {
      ball(ink, mid, 0.69, z, 0.64, 0.78, 0.63);
      box(wood, mid, 1.4, z, 0.67, 0.09, 0.67);
    }
  }
  batchParts(group);
}
