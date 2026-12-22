import { box, cone, rock } from "./models.js";

// 镇与镇之间的共用风景笔触：石板路、广场、松树、山峰。
// 云溪的 hinterland.js 与邻镇页面的 townpages.js 都只借用这些形体；建筑仍各用各的风格模块。

const STONE = "#cfc5aa",
  STONE_ALT = "#bfb498",
  STONE_DARK = "#8c8372";

export function road(scene, x1, z1, x2, z2, w = 2.2) {
  const dx = x2 - x1,
    dz = z2 - z1,
    len = Math.hypot(dx, dz),
    a = Math.atan2(dx, dz),
    n = Math.max(1, Math.ceil(len / 1.15));
  for (let i = 0; i < n; i++) {
    box(
      i % 2 ? STONE_ALT : STONE,
      x1 + (dx * (i + 0.5)) / n,
      -0.004,
      z1 + (dz * (i + 0.5)) / n,
      w,
      0.024,
      len / n + 0.025,
      a,
    );
  }
}
export function plaza(scene, x, z, w, d) {
  const cols = Math.max(1, Math.round(w / 1.15)),
    rows = Math.max(1, Math.round(d / 1.05));
  box(STONE_DARK, x, -0.017, z, w + 0.22, 0.022, d + 0.22);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      box(
        (i + j) % 2 ? STONE_ALT : STONE,
        x - w / 2 + (i + 0.5) * (w / cols),
        0.002,
        z - d / 2 + (j + 0.5) * (d / rows),
        w / cols - 0.045,
        0.02,
        d / rows - 0.045,
      );
}
export function pine(scene, x, z, h = 5, pal = {}) {
  const p = { trunk: "#63462f", dark: "#456c5e", light: "#527a66", ...pal };
  box(p.trunk, x, h * 0.27, z, h * 0.05, h * 0.54, h * 0.05);
  for (let j = 0; j < 4; j++)
    cone(
      j % 2 ? p.dark : p.light,
      x,
      h * 0.55 + j * h * 0.105,
      z,
      h * (0.215 - j * 0.045),
      h * 0.22,
      0.012,
    );
}
export function peak(scene, x, z, r, h, pal = {}) {
  const p = {
    base: "#526f62",
    mid: "#688575",
    high: "#7d9888",
    cap: "#d4ded3",
    ...pal,
  };
  rock(p.base, x, h * 0.24, z, r, h * 0.52, r * 0.88);
  rock(
    p.mid,
    x + r * 0.26,
    h * 0.46,
    z - r * 0.16,
    r * 0.63,
    h * 0.42,
    r * 0.58,
  );
  rock(
    p.high,
    x + r * 0.08,
    h * 0.64,
    z - r * 0.24,
    r * 0.37,
    h * 0.34,
    r * 0.34,
  );
  rock(
    p.cap,
    x + r * 0.11,
    h * 0.79,
    z - r * 0.2,
    r * 0.21,
    h * 0.21,
    r * 0.21,
  );
}
