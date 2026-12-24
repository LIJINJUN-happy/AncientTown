import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { addSnowShader } from "./season-material.js";
let seed = 193;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// 纯装饰层的增删不应改变后续树木的坐标和通行地图。
export function withModelSeed(value, build) {
  const previous = seed;
  seed = value;
  try {
    return build();
  } finally {
    seed = previous;
  }
}
const parts = [];
const roofs = [];
const lanterns = [];
export const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  side: T.DoubleSide,
});
// Preserve the warmth of lanterns and paper windows after dusk.
paint.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "attribute float glowing; varying float lamp;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nlamp = glowing;",
    );
  shader.fragmentShader =
    "varying float lamp;\n" +
    shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `
#include <emissivemap_fragment>
totalEmissiveRadiance += lamp*vec3(.55,.205,.038);
`,
    );
};
addSnowShader(paint, "paint");
function add(g, c, x, y, z, angle = 0) {
  g = g.index ? g.toNonIndexed() : g;
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      new Float32Array(g.attributes.position.count * 2),
      2,
    ),
  );
  const glow = ["#cf4823", "#f8c576", "#f6ba65"].includes(c);
  g.setAttribute(
    "glowing",
    new T.BufferAttribute(
      new Float32Array(g.attributes.position.count).fill(glow ? 1 : 0),
      1,
    ),
  );
  g.rotateY(angle);
  g.translate(x, y, z);
  const a = new Float32Array(g.attributes.position.count * 3),
    color = new T.Color(c);
  for (let i = 0; i < a.length; i += 3) color.toArray(a, i);
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  parts.push(g);
}
export function flush(parent, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(mergeGeometries(parts), paint);
  parts.length = 0;
  if (lanterns.length) m.userData.lanterns = lanterns.splice(0);
  if (roofs.length) m.userData.roofs = roofs.splice(0);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function box(c, x, y, z, w, h, d, a) {
  add(new T.BoxGeometry(w, h, d), c, x, y, z, a);
}
export function rock(c, x, y, z, w, h = w, d = w) {
  add(new T.DodecahedronGeometry(1).scale(w, h, d), c, x, y, z, rand() * 6);
}
export function cone(c, x, y, z, r, h, top = 0) {
  add(new T.CylinderGeometry(top, r, h, 8), c, x, y, z);
}
const beam = "#693d2b",
  red = "#cf4823",
  gold = "#ffb834",
  ink = "#435457",
  edge = "#9ca698";
export function lantern(x, y, z) {
  lanterns.push([x,y,z]);
  cone(gold, x, y - 0.24, z, 0.025, 0.24, 0.025);
  cone(red, x, y, z, 0.115, 0.26, 0.115);
  cone(gold, x, y + 0.14, z, 0.08, 0.04, 0.08);
  cone(gold, x, y - 0.14, z, 0.08, 0.04, 0.08);
}
// Curved tile courses meet at upturned hip ridges.
// palette 可换瓦色/压脊色：云溪用默认墨瓦，青岚用山青石瓦，临江用青蓝筒瓦。
export function roof(y, w, d, h, palette) {
  roofAt(0, 0, y, w, d, h, palette);
}
// 亭子和门楼常和别的陈设合并在同一网格内，瓦面、飞檐和脊饰必须一起对齐柱子。
export function roofAt(x, z, y, w, d, h, palette = {}) {
  // 合并后仍保留每座屋顶的局部覆盖范围，含 0.065 的翘脊。
  roofs.push({ x, z, hw: w / 2 + 0.065, hd: d / 2 + 0.065 });
  const ridge = Math.max(0.04, w - d);
  const tileColor = palette.ink || ink,
    rim = palette.edge || edge,
    drip = palette.drip || "#303e3d";
  function pt(u, v, t) {
    return new T.Vector3(
      x + (u * (w * (1 - t) + ridge * t)) / 2,
      y + h * t * t + 0.36 * Math.pow(Math.abs(u * v), 5) * (1 - t) ** 3,
      z + (v * d * (1 - t)) / 2,
    );
  }
  const coords = [],
    uv = [];
  function tri(...vs) {
    for (let v of vs) {
      coords.push(...v.toArray());
      uv.push(...v.tile);
    }
  }
  for (let sign of [-1, 1])
    for (let side of [false, true]) {
      const p = (a, t) => {
        let v = side ? pt(sign, a, t) : pt(a, sign, t);
        v.tile = [
          0.02 + 0.96 * ((side ? (v.z - z) / d : (v.x - x) / w) + 0.5),
          0.02 + t * 0.96,
        ];
        return v;
      };
      for (let j = 0; j < 12; j++) {
        let a = j / 6 - 1,
          b = a + 1 / 6;
        for (let k = 0; k < 5; k++) {
          let t = k / 5,
            r = t + 0.2;
          tri(p(a, t), p(a, r), p(b, t), p(b, t), p(a, r), p(b, r));
          if (k === 0)
            tri(
              p(a, t),
              p(b, t),
              p(a, t).setY(p(a, t).y - 0.09),
              p(b, t),
              p(b, t).setY(p(b, t).y - 0.09),
              p(a, t).setY(p(a, t).y - 0.09),
            );
        }
        if (j === 0)
          for (let k = 0; k < 5; k++)
            rod(rim, p(a, k / 5), p(a, (k + 1) / 5), 0.065);
        rod(drip, p(a, 0), p(b, 0), 0.047);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  g.computeVertexNormals();
  add(g, tileColor, 0, 0, 0);
  const tile = parts.at(-1),
    pos = tile.attributes.position;
  tile.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  // 邻镇屋顶靠 tile 贴图着色；章图等未启用瓦面贴图的场景可保留 palette.ink 的瓦色。
  if (!palette.preserve)
    for (let i = 0; i < pos.count; i++)
      tile.attributes.color.setXYZ(i, 0.9, 0.95, 1);
  // 草棚：沿坡面把顶点明暗织成一束束晒干的稻草，避免整片平涂。
  if (palette.straw) {
    const col = tile.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const u = uv[i * 2],
        v = uv[i * 2 + 1];
      const strand = 0.85 + 0.21 * Math.pow(Math.abs(Math.sin(u * 57.3 + v * 3.1)), 2);
      const fleck = 0.943 + 0.09 * Math.abs(Math.sin(i * 12.9898) % 1);
      col.setXYZ(i, col.getX(i) * strand, col.getY(i) * strand * 0.985 * fleck, col.getZ(i) * strand * 0.93);
    }
  }

  box(rim, x, y + h, z, ridge + 0.32, 0.12, 0.13);
}
function rod(c, a, b, r) {
  const diff = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5);
  add(
    new T.CylinderGeometry(r, r, diff.length(), 5).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        diff.normalize(),
      ),
    ),
    c,
    ...mid.toArray(),
  );
}
export function house(
  parent,
  x,
  z,
  w = 3,
  d = 2,
  floors = 1,
  angle = 0,
  tower = false,
) {
  const footprint = { x, z, w, d, angle, floors };
  let y = 0.24;
  box("#928977", 0, 0.12, 0, w + 0.28, 0.24, d + 0.26);
  for (let f = 0; f < floors; f++) {
    const h = tower ? 1.05 : 1.38;
    box(tower ? "#c34929" : "#fff1cf", 0, y + h / 2, 0, w, h, d);
    for (let s of [-1, 1]) {
      for (let t of [-1, 1]) {
        box(beam, (s * w) / 2, y + h / 2, (t * d) / 2, 0.11, h, 0.11);
        box(
          beam,
          (s * w) / 3,
          y + h * 0.51,
          t * d * 0.51,
          w * 0.21,
          h * 0.54,
          0.05,
        );
        for (let j = -1; j <= 1; j++)
          box(
            "#f8c576",
            (s * w) / 3 + j * w * 0.053,
            y + h * 0.53,
            t * (d / 2 + 0.05),
            w * 0.033,
            h * 0.32,
            0.04,
          );
      }
      box(beam, 0, y + h * 0.36, s * (d / 2 + 0.04), w * 0.22, h * 0.72, 0.06);
      box(beam, 0, y + h - 0.08, (s * d) / 2, w + 0.25, 0.16, 0.2);
      box(beam, (s * w) / 2, y + h * 0.58, 0, 0.08, h * 0.53, d * 0.5);
      for (let j = -2; j <= 2; j++)
        box(
          "#f6ba65",
          s * (w / 2 + 0.05),
          y + h * 0.58,
          j * d * 0.08,
          0.04,
          h * 0.34,
          d * 0.044,
        );
      if (f === 0 || tower)
        lantern(s * (w / 2 + 0.09), y + h - 0.24, d / 2 + 0.24);
    }
    for (const side of [-1, 1]) {
      const front = side * (d / 2 + 0.13);
      box("#382d26", 0, y + 0.04, front, w + 0.16, 0.08, 0.19);
      for (const dx of [-0.18, 0.18])
        box("#422e24", dx * w, y + h * 0.48, front, 0.075, h, 0.1);
      box("#41291b", 0, y + h * 0.78, front, w * 0.29, 0.23, 0.08);
      for (let j = -1; j <= 1; j++)
        box(
          "#d1a65d",
          j * 0.18,
          y + h * 0.78,
          front + side * 0.05,
          0.08,
          0.105,
          0.02,
        );
      for (let j = -6; j <= 6; j++)
        box("#915636", (j * w) / 13, y + h - 0.1, front, 0.065, 0.09, 0.38);
      if (f > 0 || tower) {
        box("#523020", 0, y - 0.08, front, w + 0.6, 0.18, 0.55);
        box("#af4428", 0, y + 0.32, front + side * 0.23, w + 0.6, 0.064, 0.068);
        for (let j = -6; j <= 6; j++)
          box(
            "#813d25",
            (j * (w + 0.52)) / 12,
            y + 0.15,
            front + side * 0.23,
            0.055,
            0.38,
            0.055,
          );
      }
    }
    y += h;
    roof(y, w + 1, d + 1, tower ? 0.62 : 0.94);
    y += tower ? 0.62 : 0.94;
    w *= 0.86;
    d *= 0.86;
  }
  if (tower) {
    cone(gold, 0, y + 0.52, 0, 0.13, 1.12);
    for (let i = 0; i < 4; i++)
      cone(gold, 0, y + i * 0.18, 0, 0.2 - i * 0.03, 0.09);
  }
  const m = flush(parent, x, 0, z);
  m.userData.house = footprint;
  m.rotation.y = angle;
  return m;
}
