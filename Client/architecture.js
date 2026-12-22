import { box, cone, flush, lantern, roof, roofAt } from "./models.js";

// 云溪镇仍是粉墙黛瓦的江南水乡；两座新镇各有自己的做法：
// 青岚镇是山居石木楼（石基、木楼、晒台、陡坡石瓦、望楼），
// 临江镇是临湖商埠（马头墙、排门花窗、彩布雨棚、朱栏听潮楼）。
// 这里只写外观；house 数据由各函数写回 mesh.userData.house，供 roads.js / 烤图同一套收集。

const GLOW = "#f8c576";

function windowAt(x, y, z, out, w, h, frame, glow = GLOW) {
  box(frame, x, y, z, w, h, 0.08);
  box(glow, x, y, z + out * 0.047, w * 0.78, h * 0.75, 0.032);
  box(frame, x, y, z + out * 0.068, 0.045, h * 0.86, 0.045);
  box(frame, x, y, z + out * 0.069, w * 0.84, 0.035, 0.045);
  for (const side of [-1, 1]) {
    box(
      frame,
      x + side * w * 0.245,
      y,
      z + out * 0.066,
      0.023,
      h * 0.79,
      0.036,
    );
    box(
      frame,
      x,
      y + side * h * 0.235,
      z + out * 0.068,
      w * 0.82,
      0.018,
      0.035,
    );
  }
  box("#986f4b", x, y - h * 0.52, z + out * 0.055, w + 0.073, 0.045, 0.124);
}

function mountPalette() {
  return { ink: "#565b5a", edge: "#b6aa91", drip: "#2f3333" };
}
function waterPalette() {
  return { ink: "#2d4959", edge: "#d0c6ab", drip: "#203541" };
}

// 檐下逐间出挑，梁头包铜，门边的坛罐压在石基上。
function shopFront(w, d, top, mountain) {
  const frame = mountain ? "#644734" : "#744331";
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const x = i * w * 0.108,
        z = side * (d / 2 + 0.18);
      box(frame, x, top - 0.065, z, 0.068, 0.087, 0.45);
      box("#d4aa69", x, top - 0.065, z + side * 0.226, 0.055, 0.056, 0.013);
    }
    box(frame, 0, top - 0.113, side * (d / 2 + 0.069), w + 0.13, 0.115, 0.108);
    for (const end of [-1, 1]) {
      const x = end * (w / 2 - 0.14);
      box("#644130", x, top - 0.22, side * (d / 2 + 0.072), 0.095, 0.18, 0.094);
      box("#a97447", x, top - 0.147, side * (d / 2 + 0.16), 0.225, 0.082, 0.22);
    }
  }
  const x = w * 0.322,
    z = d / 2 + 0.33;
  for (let i = 0; i < 2; i++) {
    const u = x - i * 0.339,
      scale = i ? 0.73 : 1;
    const body = mountain ? "#985535" : "#487570";
    cone(body, u, 0.17 * scale, z, 0.123 * scale, 0.36 * scale, 0.213 * scale);
    cone(
      body,
      u,
      0.386 * scale,
      z,
      0.214 * scale,
      0.104 * scale,
      0.124 * scale,
    );
    cone(
      "#533822",
      u,
      0.445 * scale,
      z,
      0.142 * scale,
      0.046 * scale,
      0.142 * scale,
    );
    cone(
      i ? "#622f26" : "#c59a56",
      u,
      0.482 * scale,
      z,
      0.135 * scale,
      0.036 * scale,
      0.084 * scale,
    );
    cone(
      "#c69454",
      u,
      0.261 * scale,
      z,
      0.193 * scale,
      0.025 * scale,
      0.195 * scale,
    );
  }
}

// ── 青岚镇：山居石木楼 ───────────────────────────────────────────────────────
export function mountainHouse(
  parent,
  x,
  z,
  w = 3.4,
  d = 2.1,
  floors = 1,
  angle = 0,
  opts = {},
) {
  const stone = "#979287",
    stoneDark = "#746f65",
    stoneLight = "#b3ad9e",
    wood = "#6b4935",
    woodDark = "#50362a",
    beam = "#463026",
    pal = mountPalette();

  // 高石基与石阶是山居的第一眼特征。
  box(stoneDark, 0, 0.22, 0, w + 0.36, 0.44, d + 0.36);
  box(stoneLight, 0, 0.46, 0, w + 0.16, 0.06, d + 0.16);
  box("#bdb5a4", 0, 0.12, d / 2 + 0.47, w * 0.4, 0.12, 0.54);
  box("#a9a291", 0, 0.26, d / 2 + 0.35, w * 0.32, 0.12, 0.42);

  const y0 = 0.46,
    h1 = floors > 1 ? 1.14 : 1.28;
  box(stone, 0, y0 + h1 / 2, 0, w, h1, d);
  for (const out of [1, -1])
    for (let i = 0; i < 2; i++)
      box(
        stoneDark,
        0,
        y0 + 0.3 + i * 0.42,
        out * (d / 2 + 0.025),
        w * 0.97,
        0.045,
        0.045,
      );
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let k = 0; k < 2; k++)
        box(
          stoneDark,
          sx * (w / 2 - 0.02),
          y0 + 0.3 + k * 0.5,
          sz * (d / 2 - 0.02),
          0.22,
          0.22,
          0.22,
        );
  // 石砌山墙上的错缝石块：让青岚的石墙比木楼更先被看见。
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let k = 0; k < 3; k++)
        box(
          k % 2 ? stoneDark : stoneLight,
          sx * w * 0.43,
          y0 + 0.19 + k * 0.27,
          sz * (d / 2 + 0.018),
          w * 0.105,
          0.095,
          0.04,
        );

  // 大门与两扇山窗。
  box("#3d2c23", 0, y0 + 0.48, d / 2 + 0.025, w * 0.235, 0.94, 0.09);
  box("#7c5638", -w * 0.058, y0 + 0.47, d / 2 + 0.08, w * 0.095, 0.86, 0.04);
  box("#7c5638", w * 0.058, y0 + 0.47, d / 2 + 0.08, w * 0.095, 0.86, 0.04);
  box(beam, 0, y0 + 1.0, d / 2 + 0.07, w * 0.31, 0.13, 0.18);
  box("#d0a858", w * 0.032, y0 + 0.5, d / 2 + 0.11, 0.045, 0.075, 0.04);
  windowAt(
    -w * 0.29,
    y0 + h1 * 0.6,
    d / 2 + 0.02,
    1,
    w * 0.17,
    h1 * 0.4,
    woodDark,
  );
  windowAt(
    w * 0.29,
    y0 + h1 * 0.6,
    d / 2 + 0.02,
    1,
    w * 0.17,
    h1 * 0.4,
    woodDark,
  );
  windowAt(
    -w * 0.25,
    y0 + h1 * 0.6,
    -d / 2 - 0.02,
    -1,
    w * 0.19,
    h1 * 0.4,
    woodDark,
  );
  windowAt(
    w * 0.25,
    y0 + h1 * 0.6,
    -d / 2 - 0.02,
    -1,
    w * 0.19,
    h1 * 0.4,
    woodDark,
  );
  // 门头木匾与山家晒的红椒、玉米。
  box(beam, 0, y0 + h1 - 0.15, d / 2 + 0.055, w * 0.36, 0.17, 0.07);
  for (let i = 0; i < 3; i++)
    box(
      "#b43d2a",
      w * 0.17 + i * 0.07,
      y0 + h1 - 0.38 - i * 0.05,
      d / 2 + 0.12,
      0.06,
      0.14,
      0.06,
    );
  for (let i = 0; i < 3; i++)
    box(
      "#d2a447",
      -w * 0.175 - i * 0.065,
      y0 + h1 - 0.1,
      d / 2 + 0.15,
      0.055,
      0.16,
      0.055,
    );

  let top;
  if (floors > 1) {
    const y1 = y0 + h1;
    box(beam, 0, y1 + 0.04, 0, w + 0.08, 0.12, d + 0.08);
    box(wood, 0, y1 + 0.58, 0, w * 0.97, 1.04, d * 0.96);
    for (const out of [1, -1])
      for (let i = -3; i <= 3; i++)
        if (i)
          box(
            woodDark,
            i * w * 0.115,
            y1 + 0.58,
            out * (d * 0.48 + 0.02),
            0.036,
            0.96,
            0.035,
          );
    for (const sx of [-1, 1]) {
      windowAt(
        sx * w * 0.26,
        y1 + 0.63,
        d * 0.48 + 0.02,
        1,
        w * 0.18,
        0.44,
        beam,
      );
      windowAt(
        sx * w * 0.26,
        y1 + 0.63,
        -d * 0.48 - 0.02,
        -1,
        w * 0.18,
        0.44,
        beam,
      );
    }
    // 吊脚晒台：挑出的一截木台、栏杆与灯笼。
    if (opts.balcony !== false) {
      const deckY = y1 + 0.1;
      box(wood, 0, deckY, d / 2 + 0.23, w * 0.86, 0.075, 0.48);
      for (const sx of [-1, 1]) {
        box(
          woodDark,
          sx * w * 0.4,
          deckY + 0.19,
          d / 2 + 0.385,
          0.07,
          0.37,
          0.07,
        );
        box(woodDark, sx * w * 0.4, y1 - 0.16, d / 2 + 0.34, 0.07, 0.32, 0.07);
      }
      for (const sx of [-0.5, 0, 0.5])
        box(beam, sx * w * 0.4, deckY + 0.27, d / 2 + 0.46, 0.045, 0.34, 0.045);
      box(beam, 0, deckY + 0.43, d / 2 + 0.46, w * 0.82, 0.06, 0.07);
      box(beam, 0, deckY + 0.25, d / 2 + 0.46, w * 0.82, 0.04, 0.05);
      lantern(-w * 0.29, deckY - 0.18, d / 2 + 0.35);
    }
    top = y1 + 1.1;
  } else {
    top = y0 + h1;
  }

  box(beam, 0, top + 0.02, 0, w + 0.05, 0.1, d + 0.05);
  shopFront(w, d, top, true);
  roof(top, w + 0.82, d + 0.92, 1.06, pal);
  // 后坡石烟囱与炊烟。
  box(stoneDark, w * 0.27, top + 0.65, -d * 0.16, 0.27, 0.85, 0.32);
  box("#77736a", w * 0.27, top + 1.1, -d * 0.16, 0.37, 0.07, 0.42);
  box("#50483b", w * 0.27, top + 1.14, -d * 0.16, 0.22, 0.025, 0.23);
  lantern(-w * 0.34, top - 0.29, d / 2 + 0.36);
  lantern(w * 0.34, top - 0.29, d / 2 + 0.36);

  // 青岚驿的望楼：四柱木楼 + 自己的小屋顶，站远也认得出。
  if (opts.watch) {
    const wy = top + 0.98;
    box("#604330", 0, wy - 0.03, 0, w * 0.34, 0.09, d * 0.38);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        box(beam, sx * 0.53, wy + 0.47, sz * 0.38, 0.085, 1.36, 0.085);
    for (const out of [-1, 1]) {
      box(beam, 0, wy + 0.82, out * 0.38, 1.12, 0.055, 0.055);
      box(beam, 0, wy + 0.44, out * 0.38, 1.12, 0.045, 0.045);
      for (const sx of [-0.44, 0, 0.44])
        box(beam, sx, wy + 0.62, out * 0.38, 0.045, 0.46, 0.045);
    }
    roof(wy + 1.34, 1.92, 1.76, 0.55, pal);
    lantern(0, wy + 0.72, 0.4);
    cone("#d2a44e", 0, wy + 2.03, 0, 0.09, 0.32, 0.02);
  }

  const m = flush(parent, x, 0, z);
  m.userData.house = { x, z, w, d, angle, floors };
  m.userData.style = "qinglan-mountain";
  m.rotation.y = angle;
  return m;
}

// ── 临江镇：临湖商埠 ────────────────────────────────────────────────────────
export function waterHouse(
  parent,
  x,
  z,
  w = 3.4,
  d = 2.0,
  floors = 1,
  angle = 0,
  opts = {},
) {
  const accent = opts.accent || "#2e6a70",
    cream = "#f6eedb",
    wood = "#5f3c2d",
    woodDark = "#442d24",
    stone = "#8f897b",
    pal = waterPalette(),
    glow = GLOW;

  box(stone, 0, 0.16, 0, w + 0.3, 0.32, d + 0.3);
  box("#d6cdb8", 0, 0.34, 0, w + 0.12, 0.05, d + 0.12);
  box("#b9b09c", 0, 0.13, d / 2 + 0.42, w * 0.42, 0.11, 0.45);
  const y0 = 0.36,
    h1 = floors > 1 ? 1.17 : 1.3;
  box(cream, 0, y0 + h1 / 2, 0, w, h1, d);
  box("#a49b8b", 0, y0 + 0.1, 0, w + 0.035, 0.18, d + 0.035);
  for (const sx of [-1, 1]) {
    box(wood, sx * (w / 2 - 0.06), y0 + h1 / 2, d / 2 + 0.025, 0.11, h1, 0.09);
    box(wood, sx * (w / 2 - 0.06), y0 + h1 / 2, -d / 2 - 0.025, 0.11, h1, 0.09);
  }

  // 排门店铺：大门、暖窗、花格与彩布雨棚。
  const doorX = -w * 0.24,
    shopX = w * 0.15;
  box(woodDark, doorX, y0 + 0.52, d / 2 + 0.035, w * 0.22, 1.02, 0.09);
  box(
    "#996740",
    doorX - w * 0.052,
    y0 + 0.52,
    d / 2 + 0.09,
    w * 0.082,
    0.94,
    0.04,
  );
  box(
    "#996740",
    doorX + w * 0.052,
    y0 + 0.52,
    d / 2 + 0.09,
    w * 0.082,
    0.94,
    0.04,
  );
  box(accent, doorX, y0 + 1.02, d / 2 + 0.075, w * 0.29, 0.11, 0.15);
  windowAt(
    shopX,
    y0 + h1 * 0.6,
    d / 2 + 0.025,
    1,
    w * 0.36,
    h1 * 0.54,
    woodDark,
    glow,
  );
  box(
    wood,
    shopX,
    y0 + h1 * 0.6 - h1 * 0.29,
    d / 2 + 0.08,
    w * 0.42,
    0.06,
    0.15,
  );
  for (const sx of [-1, 1])
    windowAt(
      sx * w * 0.25,
      y0 + h1 * 0.62,
      -d / 2 - 0.025,
      -1,
      w * 0.19,
      h1 * 0.42,
      woodDark,
    );

  if (opts.awning !== false) {
    const ay = y0 + h1 * 0.93;
    box(accent, 0, ay, d / 2 + 0.27, w * 0.82, 0.038, 0.56);
    for (const x of [-0.3, 0, 0.3])
      box(
        "#f1e2bd",
        x * w * 0.82,
        ay + 0.025,
        d / 2 + 0.27,
        w * 0.055,
        0.018,
        0.56,
      );
    box(accent, 0, ay - 0.075, d / 2 + 0.53, w * 0.82, 0.1, 0.045);
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * w * 0.074;
      box(accent, x, ay - 0.133, d / 2 + 0.54, w * 0.072, 0.11, 0.05);
      box("#edd29c", x, ay - 0.172, d / 2 + 0.569, w * 0.07, 0.021, 0.012);
    }
    for (const sx of [-1, 1])
      box(woodDark, sx * w * 0.37, ay / 2, d / 2 + 0.5, 0.055, ay, 0.055);
  }
  // 黑底金字的店招与挑出的布招。
  box(accent, w * 0.1, y0 + h1 - 0.14, d / 2 + 0.055, w * 0.38, 0.24, 0.075);
  box("#e2bf77", w * 0.1, y0 + h1 - 0.14, d / 2 + 0.1, w * 0.31, 0.045, 0.025);
  box(woodDark, w * 0.5, y0 + h1 * 0.62, d / 2 + 0.045, 0.06, 0.75, 0.06);
  box(accent, w * 0.5 + 0.2, y0 + h1 * 0.63, d / 2 + 0.075, 0.32, 0.62, 0.035);
  box(
    "#e9d6a2",
    w * 0.5 + 0.2,
    y0 + h1 * 0.63,
    d / 2 + 0.097,
    0.25,
    0.05,
    0.02,
  );

  let top;
  if (floors > 1) {
    const y1 = y0 + h1;
    box(wood, 0, y1 + 0.035, 0, w + 0.08, 0.1, d + 0.08);
    box(cream, 0, y1 + 0.55, 0, w * 0.96, 1.04, d * 0.96);
    for (const sx of [-1, 1])
      for (const out of [-1, 1])
        box(
          wood,
          sx * (w * 0.48 - 0.03),
          y1 + 0.56,
          out * (d * 0.48 + 0.02),
          0.1,
          1.02,
          0.09,
        );
    for (const out of [1, -1]) {
      const z = out * (d * 0.48 + 0.02);
      for (const sx of [-1, 1])
        windowAt(sx * w * 0.24, y1 + 0.61, z, out, w * 0.22, 0.42, woodDark);
    }
    if (opts.balcony !== false) {
      const by = y1 + 0.08;
      box("#7a4a35", 0, by, d / 2 + 0.2, w * 0.78, 0.07, 0.4);
      for (const sx of [-1, 1])
        box(woodDark, sx * w * 0.36, by + 0.25, d / 2 + 0.38, 0.06, 0.44, 0.06);
      for (const sx of [-0.52, 0, 0.52])
        box(wood, sx * w * 0.34, by + 0.3, d / 2 + 0.39, 0.045, 0.35, 0.045);
      box(accent, 0, by + 0.48, d / 2 + 0.39, w * 0.74, 0.055, 0.065);
      box(wood, 0, by + 0.25, d / 2 + 0.39, w * 0.74, 0.04, 0.05);
      lantern(-w * 0.3, by - 0.04, d / 2 + 0.32);
    }
    top = y1 + 1.08;
  } else {
    top = y0 + h1;
  }
  box(woodDark, 0, top + 0.02, 0, w + 0.06, 0.1, d + 0.06);
  shopFront(w, d, top, false);
  roof(top, w + 0.92, d + 0.86, 1.0, pal);

  // 徽式马头墙：三级白墙挑出屋面，压深青瓦帽。这是临江镇最醒目的轮廓。
  for (const sx of [-1, 1]) {
    const gx = sx * (w / 2 + 0.5);
    for (const [zc, len, rise] of [
      [0, d * 0.46, 1.15],
      [d * 0.3, d * 0.27, 0.8],
      [-d * 0.3, d * 0.27, 0.8],
      [d * 0.44, d * 0.16, 0.48],
      [-d * 0.44, d * 0.16, 0.48],
    ]) {
      const gtop = top + rise + 0.18;
      box(cream, gx, (0.2 + gtop) / 2, zc, 0.2, gtop - 0.2, len);
      box(pal.ink, gx, gtop + 0.04, zc, 0.31, 0.09, len + 0.06);
      box(pal.ink, gx + sx * 0.1, gtop + 0.1, zc, 0.14, 0.07, len + 0.12);
    }
  }
  lantern(-w * 0.32, top - 0.39, d / 2 + 0.61);
  lantern(w * 0.32, top - 0.39, d / 2 + 0.61);

  const m = flush(parent, x, 0, z);
  m.userData.house = { x, z, w, d, angle, floors };
  m.userData.style = "linjiang-water";
  m.rotation.y = angle;
  return m;
}

// 听潮楼：三层白墙、重檐青瓦、朱栏与鎏金顶，是临江镇的地标。
export function waterTower(parent, x, z, w = 4.0, d = 2.6, angle = 0) {
  const accent = "#b64831",
    cream = "#f7efdd",
    wood = "#5d3b2c",
    pal = waterPalette();

  box("#8f897c", 0, 0.2, 0, w + 0.36, 0.4, d + 0.36);
  box("#d6ccb7", 0, 0.44, 0, w + 0.16, 0.06, d + 0.16);
  let y = 0.45;
  // 一层：进楼的大门与临街排窗。
  box(cream, 0, y + 0.66, 0, w, 1.32, d);
  box(wood, 0, y + 0.66, d / 2 + 0.025, w + 0.04, 0.11, 0.1);
  box(wood, 0, y + 0.66, -d / 2 - 0.025, w + 0.04, 0.11, 0.1);
  box(wood, 0, y + 0.08, 0, w + 0.06, 0.14, d + 0.06);
  box("#3d2c23", 0, y + 0.58, d / 2 + 0.025, w * 0.22, 1.1, 0.08);
  box("#9b6840", -w * 0.052, y + 0.58, d / 2 + 0.078, w * 0.08, 1.02, 0.04);
  box("#9b6840", w * 0.052, y + 0.58, d / 2 + 0.078, w * 0.08, 1.02, 0.04);
  box(accent, 0, y + 1.26, d / 2 + 0.065, w * 0.72, 0.26, 0.08);
  box("#e3c17c", 0, y + 1.26, d / 2 + 0.11, w * 0.63, 0.045, 0.025);
  for (const sx of [-1, 1]) {
    windowAt(sx * w * 0.3, y + 0.7, d / 2 + 0.025, 1, w * 0.21, 0.62, wood);
    windowAt(sx * w * 0.26, y + 0.72, -d / 2 - 0.025, -1, w * 0.19, 0.58, wood);
  }
  lantern(-w / 2 + 0.35, y + 1.03, d / 2 + 0.32);
  lantern(w / 2 - 0.35, y + 1.03, d / 2 + 0.32);
  let top = y + 1.32;
  roof(top, w + 0.98, d + 0.98, 0.55, pal);
  y = top + 0.55;

  // 二层：收窄一圈的白墙、朱色回廊和一圈自己的小屋檐。
  const w2 = w * 0.76,
    d2 = d * 0.72;
  box(accent, 0, y + 0.01, 0, w2 + 0.5, 0.075, d2 + 0.5);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(
        wood,
        sx * (w2 / 2 + 0.17),
        y + 0.43,
        sz * (d2 / 2 + 0.17),
        0.07,
        0.78,
        0.07,
      );
  for (const out of [1, -1]) {
    box(accent, 0, y + 0.45, out * (d2 / 2 + 0.24), w2 + 0.38, 0.06, 0.06);
    for (const sx of [-0.45, 0, 0.45])
      box(
        wood,
        sx * (w2 / 2 + 0.14),
        y + 0.26,
        out * (d2 / 2 + 0.24),
        0.045,
        0.36,
        0.045,
      );
  }
  box(cream, 0, y + 0.48, 0, w2, 0.94, d2);
  for (const sx of [-1, 1]) {
    box(wood, sx * (w2 / 2 - 0.035), y + 0.48, d2 / 2 + 0.02, 0.09, 0.92, 0.08);
    windowAt(sx * w2 * 0.25, y + 0.53, d2 / 2 + 0.025, 1, w2 * 0.24, 0.5, wood);
    windowAt(
      sx * w2 * 0.25,
      y + 0.53,
      -d2 / 2 - 0.025,
      -1,
      w2 * 0.24,
      0.5,
      wood,
    );
  }
  // 朱栏灯笼挂在二层四角。
  for (const sx of [-1, 1]) {
    lantern(sx * (w2 / 2 + 0.2), y + 0.02, d2 / 2 + 0.23);
    lantern(sx * (w2 / 2 + 0.2), y + 0.02, -d2 / 2 - 0.23);
  }
  top = y + 0.94;
  roof(top, w2 + 0.86, d2 + 0.86, 0.5, pal);
  y = top + 0.5;

  // 三层：小阁楼与攒尖鎏金顶。
  const w3 = w * 0.5,
    d3 = d * 0.44;
  box(cream, 0, y + 0.41, 0, w3, 0.8, d3);
  for (const sx of [-1, 1])
    windowAt(
      sx * w3 * 0.24,
      y + 0.44,
      d3 / 2 + 0.024,
      1,
      w3 * 0.25,
      0.42,
      wood,
    );
  top = y + 0.8;
  roof(top, w3 + 0.76, d3 + 0.76, 0.66, pal);
  for (let i = 0; i < 3; i++)
    cone("#d7aa50", 0, top + 0.74 + i * 0.17, 0, 0.24 - i * 0.055, 0.1, 0.05);
  cone("#d7aa50", 0, top + 1.11, 0, 0.095, 0.56, 0.015);

  const m = flush(parent, x, 0, z);
  m.userData.house = { x, z, w, d, angle, floors: 2 };
  m.userData.style = "linjiang-tower";
  m.rotation.y = angle;
  return m;
}

// 湖畔听雨亭：柱子、美人靠、攒尖顶，仍用临江镇的青蓝瓦。
export function waterPavilion(parent, x, z) {
  const pal = waterPalette(),
    red = "#9f3f2e",
    wood = "#633e2d";
  box("#98917e", 0, 0.09, 0, 3.15, 0.18, 2.85);
  box("#d5cbb6", 0, 0.21, 0, 2.58, 0.06, 2.34);
  box("#b4aa94", 0, 0.25, 0, 2.3, 0.04, 2.06);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      box(red, sx * 0.95, 1.16, sz * 0.8, 0.13, 1.9, 0.13);
      box("#6c4b35", sx * 0.95, 0.32, sz * 0.8, 0.28, 0.2, 0.28);
    }
  for (const out of [-1, 1]) {
    box(red, 0, 1.97, out * 0.8, 2.18, 0.1, 0.12);
    box(red, 0, 2.13, out * 0.8, 2.23, 0.055, 0.07);
    for (const sx of [-0.56, 0, 0.56])
      box(red, sx, 1.27, out * 1.0, 0.055, 0.55, 0.055);
    box(wood, 0, 0.7, out * 1.05, 1.9, 0.07, 0.24);
  }
  for (const sx of [-1, 1]) {
    box(red, sx * 0.95, 2.08, 0, 0.09, 0.09, 1.64);
    box(wood, sx * 1.04, 0.7, 0, 0.24, 0.07, 1.5);
  }
  roof(2.0, 3.35, 3.18, 0.8, pal);
  cone("#d7aa50", 0, 3.08, 0, 0.16, 0.45, 0.03);
  lantern(-0.8, 1.68, 0.94);
  lantern(0.8, 1.68, 0.94);
  box("#b64630", 0, 2.34, 0.84, 0.88, 0.26, 0.06);
  box("#e3c17c", 0, 2.34, 0.875, 0.78, 0.04, 0.02);
  const m = flush(parent, x, 0, z);
  m.userData.style = "linjiang-pavilion";
  return m;
}

// 三座牌坊四种做法：衙门朱柱、南市花檐、青岚石柱木梁、临江粉墙瓦帽。
export function styledArch(parent, a) {
  const style = a.style || "town";
  const pal =
    style === "mountain"
      ? mountPalette()
      : style === "water"
        ? waterPalette()
        : { ink: "#4e6465", edge: "#c9c2ad", drip: "#2e4041" };
  if (style === "mountain") {
    for (const s of [-1, 1]) {
      const x = a.x + (s * a.span) / 2;
      box("#89867d", x, 0.2, a.z, 0.7, 0.4, 0.76);
      box("#a29d91", x, 1.36, a.z, 0.42, 2.34, 0.42);
      box("#746f66", x, 2.5, a.z, 0.55, 0.11, 0.55);
      box("#bcb5a5", x, 0.53, a.z, 0.58, 0.1, 0.66);
      box("#6c685f", x, 0.94, a.z + 0.225, 0.17, 0.12, 0.035);
      box("#6c685f", x, 1.42, a.z + 0.225, 0.17, 0.12, 0.035);
    }
    box("#5e412f", a.x, 2.47, a.z, a.span + 0.55, 0.2, 0.3);
    box("#493126", a.x, 2.72, a.z, a.span + 0.23, 0.16, 0.24);
    roofAt(a.x, a.z, 2.86, a.span + 0.95, 0.86, 0.45, pal);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(
          "#b7422e",
          a.x + s * (a.span / 2 - 0.15),
          2.16 - i * 0.13,
          a.z + 0.27,
          0.08,
          0.17,
          0.07,
        );
    lantern(a.x, 2.23, a.z + 0.09);
  } else if (style === "water") {
    for (const s of [-1, 1]) {
      const x = a.x + (s * a.span) / 2;
      box("#9a9381", x, 0.17, a.z, 0.56, 0.34, 0.6);
      box("#f5ecd9", x, 1.42, a.z, 0.35, 2.3, 0.35);
      box("#2f6a70", x, 2.5, a.z, 0.42, 0.14, 0.42);
      box("#2f6a70", x, 0.7, a.z, 0.39, 0.12, 0.39);
    }
    box("#2f6a70", a.x, 2.33, a.z, a.span + 0.36, 0.17, 0.28);
    box("#d9af65", a.x, 2.6, a.z, a.span + 0.5, 0.09, 0.3);
    roofAt(a.x, a.z, 2.76, a.span + 1.05, 0.95, 0.44, pal);
    lantern(a.x - 0.58, 2.22, a.z + 0.08);
    lantern(a.x + 0.58, 2.22, a.z + 0.08);
  } else {
    for (const s of [-1, 1]) {
      const x = a.x + (s * a.span) / 2;
      box("#958b77", x, 0.08, a.z, 0.58, 0.3, 0.62);
      box("#9e432c", x, 1.34, a.z, 0.19, 2.5, 0.19);
      box("#6f3326", x, 2.58, a.z, 0.46, 0.12, 0.46);
    }
    box("#713727", a.x, 2.42, a.z, a.span + 0.6, 0.17, 0.25);
    box("#9d422b", a.x, 2.85, a.z, a.span + 0.35, 0.2, 0.32);
    box("#5b6c69", a.x, 3.08, a.z, a.span + 1.08, 0.13, 0.65);
    for (const s of [-1, 1])
      box("#7c8d87", a.x + s * (a.span / 2 + 0.5), 3.17, a.z, 0.34, 0.12, 0.78);
    lantern(a.x, 2.35, a.z + 0.04);
  }
  flush(parent);
}
