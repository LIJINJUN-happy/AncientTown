import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { folk } from "./town.js";
import { outfits, freshOutfit } from "./inventory/wardrobe.js";

// Each costume uses a different silhouette as well as a distinct dye.
const wardrobe = [
  ["#64783c", "#465837", "#9f4b2f", "#efb37c"],
  ["#c94431", "#862c2c", "#295557", "#ffcca0"],
  ["#276b73", "#23475c", "#8c4130", "#e8a071"],
  ["#345277", "#24324d", "#80b5a9", "#f4bf94"],
  ["#5c7e98", "#344151", "#b36136", "#d18a60"],
  ["#58a999", "#166458", "#bb5047", "#ffcea7"],
];
const silk = "#fff0ca",
  gold = "#e4ad54",
  ink = "#261e24",
  jade = "#78cbb1";
const material = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.9,
});
const templates = new Map();
const sides = [-1, 1];
const vec = (a) => new T.Vector3(...a);
const tau = Math.PI * 2;

// All dimensions are in character space, facing +Z. Bake decorations into
// their moving part so each sleeve, leg, head etc. needs only one draw call.
class Sculpt {
  pieces = [];
  constructor(distant = false) {
    this.distant = distant;
  }
  add(g, color, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
    if (!g.attributes.normal) g.computeVertexNormals();
    g.rotateX(rx);
    g.rotateZ(rz);
    g.rotateY(ry);
    g.translate(x, y, z);
    const c = new T.Color(color),
      colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    g.deleteAttribute("uv");
    this.pieces.push(g.index ? g.toNonIndexed() : g);
  }
  oval(color, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    if (this.distant && Math.max(w, h, d) < 0.044) return;
    this.add(
      new T.SphereGeometry(
        1,
        this.distant ? 7 : 14,
        this.distant ? 5 : 10,
      ).scale(w, h, d),
      color,
      x,
      y,
      z,
      rz,
      ry,
      rx,
    );
  }
  // Rings run from bottom to top. Vary the depth and offset for chin, cheeks and folded silk.
  shape(color, rings, n = 24, folds = 0) {
    if (this.distant) n = Math.min(n, 10);
    const xyz = [],
      indices = [];
    rings.forEach(([y, w, d, z = 0, x = 0], k) => {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          f = 1 + folds * Math.cos(a * 10);
        xyz.push(x + w * f * Math.sin(a), y, z + d * f * Math.cos(a));
        if (!k) continue;
        const l = (k - 1) * n + j,
          r = (k - 1) * n + ((j + 1) % n);
        indices.push(l, r, r + n, l, r + n, l + n);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(indices);
    this.add(g, color);
  }
  // Tapered strokes for hair, brows, seams and cords.
  stroke(color, points, radius, depth = 1) {
    if (this.distant && Math.max(...[radius].flat()) < 0.024) return;
    const curve = new T.CatmullRomCurve3(points.map(vec));
    const segments = this.distant ? 1 : 3,
      sides = this.distant ? 4 : 6;
    const steps = (points.length - 1) * segments,
      g = new T.TubeGeometry(curve, steps, 1, sides, false);
    const pos = g.attributes.position;
    for (let j = 0; j <= steps; j++) {
      const center = curve.getPointAt(j / steps);
      const t = j / segments,
        i = Math.floor(t);
      const r = Array.isArray(radius)
        ? T.MathUtils.lerp(
            radius[i],
            radius[Math.min(i + 1, radius.length - 1)],
            t - i,
          )
        : radius;
      for (let k = 0; k <= sides; k++) {
        const id = j * (sides + 1) + k;
        pos.setXYZ(
          id,
          center.x + r * (pos.getX(id) - center.x),
          center.y + r * (pos.getY(id) - center.y),
          center.z + r * depth * (pos.getZ(id) - center.z),
        );
      }
    }
    this.add(g, color);
  }
  finish(name, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(mergeGeometries(this.pieces), material);
    mesh.castShadow = true;
    mesh.name = name;
    mesh.position.set(x, y, z);
    this.pieces = [];
    return mesh;
  }
}

function sculptHead(g, kind, skin, accent) {
  const woman = kind === 1 || kind === 5,
    mature = kind === 4 || kind === 3,
    hair = kind === 4 ? "#474043" : "#241f29";
  const jaw = [0.15, 0.133, 0.175, 0.142, 0.164, 0.117][kind];
  const eyes = new Sculpt(g.distant);
  g.shape(
    skin,
    [
      [-0.253, 0.001, 0.001, 0.116],
      [-0.244, 0.059, 0.059, 0.102],
      [-0.201, jaw, 0.135, 0.055],
      [-0.131, 0.202, 0.18, 0.033],
      [-0.059, 0.234, 0.216, 0.006],
      [0.029, 0.242, 0.216],
      [0.109, 0.24, 0.217],
      [0.188, 0.215, 0.195],
      [0.24, 0.16, 0.15],
      [0.28, 0, 0],
    ],
    20,
  );
  for (const s of sides) {
    g.oval(skin, s * 0.233, -0.061, -0.004, 0.044, 0.064, 0.033, -s * 0.28);
    g.oval("#c27554", s * 0.241, -0.06, 0.019, 0.021, 0.038, 0.012, -s * 0.29);
    if (woman) {
      g.oval(gold, s * 0.246, -0.115, 0.015, 0.013, 0.016, 0.013);
      g.stroke(
        gold,
        [
          [s * 0.246, -0.119, 0.015],
          [s * 0.249, -0.163, 0.016],
        ],
        0.004,
      );
      g.oval(jade, s * 0.249, -0.171, 0.016, 0.013, 0.024, 0.013);
    }
    const a = s * 0.097;
    // Brow ridge and cheek colouring follow the same curvature as the eye sockets.
    if (woman)
      g.oval(
        woman ? "#f79a82" : "#cb795b",
        s * 0.14,
        -0.091,
        0.177,
        0.044,
        0.012,
        0.005,
        s * 0.06,
        s * 0.61,
      );
    const brow = [0.061, 0.057, 0.046, 0.053, 0.04, 0.064][kind];
    g.stroke(
      hair,
      [
        [s * 0.039, brow, 0.216],
        [s * 0.081, brow + 0.015, 0.207],
        [s * 0.13, brow + (kind === 2 ? 0.036 : 0.017), 0.182],
        [s * 0.179, brow + 0.002, 0.148],
      ],
      [0.004, woman ? 0.009 : 0.015, 0.009, 0.001],
      0.67,
    );
    if (mature)
      g.stroke(
        "#ad654c",
        [
          [s * 0.143, -0.044, 0.176],
          [s * 0.178, -0.061, 0.148],
        ],
        [0.004, 0.0001],
      );
    eyes.oval(
      "#fff0d9",
      a,
      -0.019,
      0.199,
      0.061,
      woman ? 0.03 : 0.022,
      0.012,
      s * 0.11,
      s * 0.42,
    );
    eyes.oval(
      "#633624",
      a,
      -0.018,
      0.21,
      0.026,
      woman ? 0.029 : 0.023,
      0.009,
      0,
      s * 0.42,
    );
    eyes.oval(
      "#291d21",
      a,
      -0.014,
      0.216,
      0.019,
      woman ? 0.024 : 0.018,
      0.007,
      0,
      s * 0.42,
    );
    eyes.oval("#fff8dd", a - 0.007, -0.006, 0.224, 0.0065, 0.0065, 0.004);
    eyes.stroke(
      ink,
      [
        [s * 0.037, -0.021, 0.218],
        [s * 0.069, 0.001, 0.216],
        [s * 0.115, 0.006, 0.203],
        [s * 0.15, -0.002, 0.18],
        [s * (woman ? 0.172 : 0.157), woman ? 0.01 : -0.009, 0.164],
      ],
      woman
        ? [0.002, 0.006, 0.009, 0.008, 0.0001]
        : [0.002, 0.005, 0.006, 0.004, 0.0001],
    );
    eyes.stroke(
      "#763e30",
      [
        [s * 0.05, -0.034, 0.215],
        [s * 0.1, woman ? -0.047 : -0.041, 0.206],
        [s * 0.15, -0.024, 0.18],
      ],
      [0.001, 0.003, 0.001],
    );
  }
  g.shape(
    skin,
    [
      [-0.118, 0.006, 0.005, 0.213],
      [-0.105, 0.033, 0.018, 0.214],
      [-0.087, 0.024, 0.035, 0.216],
      [-0.055, 0.018, 0.017, 0.217],
      [0.032, 0.024, 0.005, 0.212],
    ],
    9,
  );
  for (const s of sides)
    g.oval("#995038", s * 0.017, -0.104, 0.229, 0.006, 0.0028, 0.004);
  g.oval(woman ? "#cb544d" : "#b3604a", 0, -0.152, 0.21, 0.038, 0.011, 0.007);
  // Fine facial planes keep the smaller face readable at close range.
  g.stroke(
    "#e7a48a",
    [
      [-0.008, -0.115, 0.229],
      [0.008, -0.124, 0.23],
      [0.026, -0.12, 0.225],
    ],
    [0.002, 0.003, 0.0001],
  );
  g.stroke(
    "#a45c4e",
    [
      [-0.105, -0.182, 0.159],
      [-0.058, -0.203, 0.174],
      [0, -0.208, 0.18],
      [0.058, -0.203, 0.174],
      [0.105, -0.182, 0.159],
    ],
    [0.001, 0.0025, 0.003, 0.0025, 0.001],
    0.7,
  );
  g.stroke(
    woman ? "#9b342e" : "#743e32",
    [
      [-0.059, -0.138, 0.198],
      [-0.03, -0.145, 0.21],
      [0, -0.146, 0.214],
      [0.029, -0.145, 0.21],
      [0.058, -0.136, 0.198],
    ],
    [0.001, 0.006, 0.004, 0.006, 0.001],
  );
  if (mature) {
    for (const s of sides)
      g.stroke(
        hair,
        [
          [0, -0.122, 0.218],
          [s * 0.04, -0.131, 0.217],
          [s * 0.096, -0.17, 0.181],
        ],
        [0.006, 0.014, 0.001],
      );
    g.stroke(
      hair,
      [
        [0, -0.173, 0.177],
        [0, -0.238, 0.179],
        [0.009, kind === 4 ? -0.275 : -0.356, 0.17],
      ],
      [0.043, 0.035, 0.001],
      0.45,
    );
  }
  // Swept hairline, long tapered temple locks and crown.
  g.oval(hair, 0, 0.078, -0.073, 0.266, 0.252, 0.215);
  g.oval(hair, 0, 0.203, -0.006, 0.252, 0.135, 0.225);
  for (const s of sides) {
    g.oval(hair, s * 0.216, 0.088, 0.006, 0.053, 0.115, 0.099);
    const lock = [
      [-s * 0.014, 0.171, 0.196],
      [s * 0.129, 0.167, 0.153],
      [s * 0.209, 0.103, 0.071],
      [s * 0.224, 0.013, 0.055],
      [s * 0.21, woman ? -0.192 : -0.093, 0.095],
    ];
    g.stroke(hair, lock, [0.053, 0.075, 0.071, 0.041, 0.002]);
    for (let j = 0; j < 3; j++) {
      g.stroke(
        "#463844",
        [
          [s * 0.01, 0.19 + j * 0.023, 0.209 - j * 0.012],
          [s * 0.13, 0.193 + j * 0.02, 0.213 - j * 0.017],
          [s * 0.227, 0.121 + j * 0.017, 0.128 - j * 0.018],
          [s * 0.25, 0.044, 0.056],
        ],
        [0.001, 0.003, 0.003, 0.0001],
      );
    }
  }
  if (woman) {
    if (kind === 5)
      g.stroke(
        hair,
        [
          [0.137, 0.21, 0.17],
          [0.012, 0.126, 0.233],
          [-0.124, 0.092, 0.192],
          [-0.186, 0.01, 0.148],
        ],
        [0.04, 0.036, 0.022, 0.001],
        0.63,
      );
    g.oval(hair, 0, 0.28, -0.141, 0.17, 0.162, 0.162);
    g.oval(hair, 0, 0.207, -0.21, 0.21, 0.126, 0.121);
    g.oval(accent, 0, 0.309, -0.12, 0.177, 0.036, 0.158);
    g.stroke(
      gold,
      [
        [-0.267, 0.231, -0.075],
        [0.287, 0.34, -0.119],
      ],
      0.009,
    );
    for (let j = 0; j < 5; j++)
      g.oval(
        kind === 1 ? "#e95746" : "#ffecd5",
        0.196 + Math.sin((j * tau) / 5) * 0.042,
        0.245 + Math.cos((j * tau) / 5) * 0.042,
        0.125,
        0.025,
        0.041,
        0.023,
        (-j * tau) / 5,
      );
    g.oval(gold, 0.196, 0.245, 0.147, 0.024, 0.024, 0.021);
    for (let j = 0; j < 3; j++) {
      const x = 0.261 + j * 0.019;
      g.stroke(
        gold,
        [
          [x, 0.317, -0.109],
          [x, 0.147 - j * 0.036, -0.095],
        ],
        0.003,
      );
      g.oval(jade, x, 0.142 - j * 0.036, -0.095, 0.009, 0.02, 0.009);
    }
    g.stroke(
      hair,
      [
        [-0.05, 0.19, 0.202],
        [-0.14, 0.123, 0.195],
        [-0.187, 0.05, 0.158],
        [-0.202, -0.11, 0.146],
      ],
      [0.031, 0.033, 0.021, 0.001],
      0.61,
    );
  } else if (kind === 0 || kind === 4) {
    const straw = kind === 0 ? "#d1a554" : "#b3884e";
    g.shape(
      straw,
      [
        [0.141, 0, 0],
        [0.145, 0.426, 0.403],
        [0.178, 0.421, 0.399],
        [0.309, 0.2, 0.196],
        [0.409, 0.062, 0.061],
        [0.413, 0, 0],
      ],
      32,
    );
    g.shape(
      "#885636",
      [
        [0.143, 0.43, 0.406],
        [0.165, 0.43, 0.407],
      ],
      32,
    );
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      g.stroke(
        "#916331",
        [
          [0.06 * Math.sin(a), 0.41, 0.06 * Math.cos(a)],
          [0.204 * Math.sin(a), 0.31, 0.2 * Math.cos(a)],
          [0.42 * Math.sin(a), 0.177, 0.4 * Math.cos(a)],
        ],
        0.0032,
      );
    }
    for (const s of sides)
      g.stroke(
        "#70482d",
        [
          [s * 0.248, 0.147, 0.087],
          [s * 0.219, -0.11, 0.097],
          [s * 0.084, -0.256, 0.084],
          [0, -0.282, 0.066],
        ],
        0.006,
      );
  } else {
    g.oval(hair, 0, 0.334, -0.076, 0.112, 0.103, 0.105);
    g.shape(kind === 3 ? "#33415d" : accent, [
      [0.272, 0.135, 0.121, -0.06],
      [0.316, 0.13, 0.12, -0.06],
      [0.33, 0.107, 0.101, -0.06],
    ]);
    g.stroke(
      gold,
      [
        [-0.19, 0.316, -0.064],
        [0.18, 0.339, -0.064],
      ],
      0.01,
    );
    if (kind === 3) {
      g.oval("#353656", 0, 0.331, -0.066, 0.127, 0.133, 0.124);
      g.oval(jade, 0, 0.339, 0.061, 0.025, 0.03, 0.011);
    } else
      g.stroke(
        accent,
        [
          [-0.131, 0.291, -0.093],
          [-0.188, 0.218, -0.217],
          [-0.273, 0.009, -0.28],
        ],
        [0.025, 0.032, 0.007],
        0.26,
      );
  }
  const eyeMesh = eyes.finish("eyes", 0, -0.02, 0);
  eyeMesh.geometry.translate(0, 0.02, 0);
  return eyeMesh;
}

// 诗落凝的专用脸部：工匠之女，柳叶眉、杏眼、花钿、珍珠耳坠与归雁簪。
// 只在 traveller() 中使用；其余六位主事与行人仍走上面的通用脸模。
function sculptHeroHead(g, skin, accent, look = {}) {
  const hair = "#271d27",
    lash = "#2b1821",
    lipDark = "#8b3540",
    pearl = "#fff4df";
  const headgear = look.head || "none",
    metal =
      headgear === "gold"
        ? gold
        : headgear === "wood"
          ? "#82522f"
          : headgear === "bamboo"
            ? "#b6c3bc"
            : headgear === "lotus"
              ? "#b7c6cc"
              : headgear === "apricot"
                ? "#b07d52"
                : "#cdbb9a",
    pendant = ["wood", "gold", "bamboo", "lotus"].includes(headgear),
    crown = headgear === "gold";
  const eyes = new Sculpt(g.distant);

  // 脸颊柔和、下颌收窄的脸型。
  g.shape(
    skin,
    [
      [-0.254, 0.001, 0.001, 0.114],
      [-0.245, 0.049, 0.053, 0.103],
      [-0.208, 0.112, 0.124, 0.061],
      [-0.139, 0.181, 0.174, 0.034],
      [-0.061, 0.216, 0.21, 0.007],
      [0.029, 0.233, 0.214],
      [0.109, 0.233, 0.216],
      [0.188, 0.21, 0.194],
      [0.24, 0.156, 0.146],
      [0.28, 0, 0],
    ],
    24,
  );
  for (const s of sides) {
    // 耳朵与金托珍珠耳坠。
    g.oval(skin, s * 0.226, -0.061, -0.002, 0.04, 0.06, 0.032, -s * 0.28);
    g.oval("#d99377", s * 0.236, -0.06, 0.02, 0.021, 0.034, 0.012, -s * 0.29);
    g.oval(gold, s * 0.241, -0.116, 0.014, 0.012, 0.015, 0.012);
    g.stroke(
      gold,
      [
        [s * 0.241, -0.122, 0.014],
        [s * 0.242, -0.155, 0.015],
      ],
      0.003,
    );
    g.oval(pearl, s * 0.242, -0.17, 0.016, 0.012, 0.02, 0.011);
    g.oval(jade, s * 0.242, -0.193, 0.016, 0.006, 0.01, 0.006);

    // 深浅两层杏色腮红。
    g.oval(
      "#f2ac95",
      s * 0.137,
      -0.088,
      0.169,
      0.047,
      0.021,
      0.004,
      s * 0.05,
      s * 0.62,
    );
    g.oval(
      "#f8c6b0",
      s * 0.133,
      -0.084,
      0.173,
      0.03,
      0.012,
      0.003,
      s * 0.05,
      s * 0.62,
    );

    // 柳叶眉：眉头略低，眉峰轻挑，眉尾渐细。
    g.stroke(
      hair,
      [
        [s * 0.031, 0.049, 0.217],
        [s * 0.074, 0.069, 0.212],
        [s * 0.121, 0.068, 0.194],
        [s * 0.16, 0.05, 0.172],
      ],
      [0.0025, 0.008, 0.006, 0.0001],
      0.68,
    );

    // 杏眼：眼白、三层虹膜、瞳孔、大小两点高光与上挑的眼尾。
    const ex = s * 0.098;
    eyes.oval(
      "#fff4e3",
      ex,
      -0.016,
      0.2,
      0.067,
      0.031,
      0.012,
      s * 0.11,
      s * 0.42,
    );
    eyes.oval("#4e2f21", ex, -0.014, 0.211, 0.03, 0.031, 0.008, 0, s * 0.42);
    eyes.oval("#9a5e34", ex, -0.014, 0.2165, 0.021, 0.026, 0.006, 0, s * 0.42);
    eyes.oval("#20161d", ex, -0.012, 0.221, 0.013, 0.019, 0.005, 0, s * 0.42);
    eyes.oval("#fff9e8", ex - 0.008, -0.003, 0.228, 0.008, 0.008, 0.004);
    eyes.oval("#fff9e8", ex + 0.007, -0.021, 0.225, 0.0035, 0.0035, 0.002);
    eyes.stroke(
      lash,
      [
        [s * 0.033, -0.021, 0.215],
        [s * 0.066, 0.001, 0.218],
        [s * 0.112, 0.009, 0.207],
        [s * 0.15, 0.002, 0.186],
        [s * 0.177, 0.017, 0.166],
      ],
      [0.002, 0.0065, 0.01, 0.009, 0.0001],
    );
    eyes.stroke(
      lash,
      [
        [s * 0.161, 0.006, 0.181],
        [s * 0.188, 0.027, 0.16],
      ],
      [0.004, 0.0001],
    );
    for (let j = 0; j < 2; j++)
      eyes.stroke(
        lash,
        [
          [s * (0.133 + j * 0.014), 0.008 - j * 0.003, 0.195 - j * 0.006],
          [s * (0.151 + j * 0.014), 0.026 - j * 0.006, 0.178 - j * 0.008],
        ],
        [0.003, 0.0001],
      );
    eyes.stroke(
      "#6b3b31",
      [
        [s * 0.05, -0.035, 0.214],
        [s * 0.102, -0.044, 0.206],
        [s * 0.15, -0.024, 0.184],
      ],
      [0.001, 0.0025, 0.0005],
    );
    // 浅浅的眼睑褶线。
    eyes.stroke(
      "#b57a6a",
      [
        [s * 0.045, -0.003, 0.214],
        [s * 0.094, 0.022, 0.207],
        [s * 0.146, 0.016, 0.191],
      ],
      [0.0015, 0.003, 0.0003],
    );
  }

  // 鼻梁与鼻尖。
  g.shape(
    skin,
    [
      [-0.116, 0.004, 0.004, 0.212],
      [-0.104, 0.025, 0.013, 0.214],
      [-0.089, 0.018, 0.025, 0.216],
      [-0.065, 0.012, 0.013, 0.217],
      [0.024, 0.017, 0.003, 0.212],
    ],
    10,
  );
  for (const s of sides)
    g.oval("#a95f4c", s * 0.017, -0.103, 0.228, 0.005, 0.0025, 0.0035);

  // 朱唇：分成上唇两瓣与下唇，唇峰带一点亮色。
  g.oval("#cb5d61", -0.015, -0.139, 0.213, 0.023, 0.008, 0.006, 0.08, 0.12);
  g.oval("#cb5d61", 0.015, -0.139, 0.213, 0.023, 0.008, 0.006, -0.08, -0.12);
  g.oval("#d36f71", 0, -0.151, 0.215, 0.031, 0.013, 0.007);
  g.oval("#f3b5a6", -0.005, -0.152, 0.223, 0.012, 0.004, 0.002);
  g.stroke(
    lipDark,
    [
      [-0.057, -0.137, 0.201],
      [-0.03, -0.143, 0.213],
      [0, -0.143, 0.219],
      [0.03, -0.143, 0.213],
      [0.057, -0.137, 0.201],
    ],
    [0.001, 0.004, 0.003, 0.004, 0.001],
    0.9,
  );

  // 眉心一点朱砂五瓣花钿。
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5;
    g.oval(
      "#c8433e",
      Math.sin(a) * 0.013,
      0.119 + Math.cos(a) * 0.014,
      0.216,
      0.0075,
      0.013,
      0.003,
      -a,
      0.25,
    );
  }
  g.oval(gold, 0, 0.119, 0.221, 0.006, 0.006, 0.003);

  // 乌发：后脑与鬓角。
  g.oval(hair, 0, 0.075, -0.068, 0.263, 0.25, 0.215);
  g.oval(hair, 0, 0.2, -0.005, 0.248, 0.133, 0.223);
  for (const s of sides) {
    g.oval(hair, s * 0.213, 0.088, 0.006, 0.05, 0.115, 0.097);
    // 中分后向两侧拢起的长刘海。
    g.stroke(
      hair,
      [
        [s * 0.014, 0.2, 0.198],
        [s * 0.1, 0.183, 0.186],
        [s * 0.19, 0.12, 0.108],
        [s * 0.222, 0.03, 0.06],
      ],
      [0.018, 0.032, 0.028, 0.001],
      0.62,
    );
    // 鬓边垂下的两缕发丝，勾出脸颊。
    g.stroke(
      hair,
      [
        [s * 0.223, 0.03, 0.062],
        [s * 0.232, -0.075, 0.072],
        [s * 0.214, -0.195, 0.094],
      ],
      [0.022, 0.021, 0.001],
      0.55,
    );
    // 额前细碎的小发丝。
    g.stroke(
      hair,
      [
        [s * 0.03, 0.198, 0.203],
        [s * 0.07, 0.152, 0.214],
        [s * 0.108, 0.108, 0.213],
      ],
      [0.009, 0.006, 0.0001],
      0.55,
    );
  }
  // 高髻与发带。
  g.oval(hair, 0, 0.29, -0.13, 0.158, 0.146, 0.15);
  g.oval(hair, 0, 0.2, -0.215, 0.195, 0.11, 0.113);
  g.shape(accent, [
    [0.284, 0.163, 0.151, -0.124],
    [0.307, 0.16, 0.148, -0.12],
    [0.313, 0.125, 0.118, -0.12],
  ]);
  // 金簪横贯发髻，簪头是一只小归雁。
  g.stroke(
    metal,
    [
      [-0.24, 0.286, -0.082],
      [0, 0.315, -0.115],
      [0.25, 0.349, -0.12],
    ],
    0.0085,
  );
  g.oval(gold, -0.224, 0.292, -0.093, 0.022, 0.014, 0.014);
  g.stroke(
    metal,
    [
      [-0.224, 0.292, -0.093],
      [-0.279, 0.327, -0.078],
      [-0.305, 0.322, -0.071],
    ],
    [0.009, 0.006, 0.0001],
  );
  g.stroke(
    metal,
    [
      [-0.224, 0.292, -0.093],
      [-0.276, 0.266, -0.081],
      [-0.3, 0.255, -0.075],
    ],
    [0.009, 0.005, 0.0001],
  );
  // 簪尾垂下的金链、青玉与红穗（素布头巾无垂饰）。
  if (pendant) {
    g.stroke(
      metal,
      [
        [0.243, 0.347, -0.117],
        [0.252, 0.278, -0.108],
        [0.247, 0.221, -0.104],
      ],
      0.003,
    );
    g.oval(jade, 0.247, 0.207, -0.103, 0.012, 0.018, 0.012);
    g.stroke(
      "#a8332d",
      [
        [0.247, 0.191, -0.103],
        [0.249, 0.131, -0.098],
      ],
      [0.009, 0.008],
      0.55,
    );
  }
  // 归雁金冠：金箍压住高髻，三枚金羽与青玉点在前额上方。
  if (crown) {
    g.shape(gold, [
      [0.29, 0.169, 0.159, -0.124],
      [0.322, 0.166, 0.156, -0.121],
      [0.337, 0.132, 0.127, -0.12],
    ]);
    for (const x of [-0.073, 0, 0.073])
      g.oval(gold, x, 0.377 - Math.abs(x) * 0.28, -0.064, 0.025, 0.05, 0.021);
    g.oval(jade, 0, 0.311, 0.04, 0.018, 0.025, 0.009);
  }
  // 鬓边一朵白梅，金蕊；杏花绢花把两鬓的素梅换成一左一右的杏花。
  const blossomColor = headgear === "apricot" ? "#f2b394" : silk;
  for (let n = 0; n < 5; n++) {
    const a = (n * tau) / 5;
    g.oval(
      blossomColor,
      -0.178 + Math.sin(a) * 0.027,
      0.235 + Math.cos(a) * 0.027,
      0.133,
      0.019,
      0.031,
      0.013,
      -a,
      -0.25,
    );
  }
  g.oval(gold, -0.178, 0.235, 0.151, 0.015, 0.015, 0.01);
  if (headgear === "apricot") {
    for (let n = 0; n < 5; n++) {
      const a = (n * tau) / 5;
      g.oval(
        blossomColor,
        0.178 + Math.sin(a) * 0.027,
        0.235 + Math.cos(a) * 0.027,
        0.133,
        0.019,
        0.031,
        0.013,
        a,
        0.25,
      );
    }
    g.oval(gold, 0.178, 0.235, 0.151, 0.015, 0.015, 0.01);
  }
  if (headgear === "bamboo") {
    g.oval("#6d9c7b", 0.175, 0.292, 0.112, 0.021, 0.078, 0.011, -0.48, -0.2);
    g.oval("#8bb49a", 0.214, 0.253, 0.1, 0.019, 0.063, 0.01, 0.28, -0.25);
    g.oval("#5b886b", 0.143, 0.318, 0.112, 0.015, 0.052, 0.009, 0.42, -0.18);
  }
  if (headgear === "lotus") {
    // 临江莲纹银簪：右鬓一朵浅粉并蒂莲，外瓣舒展、内瓣合拢，下托青叶。
    for (const [x, y, w, h, d, rz] of [
      [0.185, 0.283, 0.021, 0.052, 0.012, -0.45],
      [0.208, 0.294, 0.021, 0.06, 0.012, 0],
      [0.232, 0.282, 0.02, 0.052, 0.011, 0.45],
    ])
      g.oval("#e8b8c2", x, y, 0.112, w, h, d, rz, 0.18);
    for (const [x, y, rz] of [
      [0.197, 0.268, -0.22],
      [0.224, 0.265, 0.25],
    ])
      g.oval("#f3d4d2", x, y, 0.132, 0.017, 0.036, 0.011, rz, 0.2);
    g.oval("#f7e4d7", 0.211, 0.249, 0.144, 0.018, 0.022, 0.009);
    g.oval(gold, 0.211, 0.253, 0.153, 0.012, 0.012, 0.007);
    g.oval("#7aa58e", 0.166, 0.257, 0.105, 0.014, 0.041, 0.009, -0.72, 0.15);
    g.oval("#7aa58e", 0.251, 0.253, 0.103, 0.014, 0.038, 0.009, 0.68, 0.12);
  }

  const eyeMesh = eyes.finish("eyes", 0, -0.02, 0);
  eyeMesh.geometry.translate(0, 0.02, 0);
  return eyeMesh;
}
function makeTemplate(kind, distant, player = false, look = null) {
  const [coat, hem, belt, skin] = player
      ? look
        ? [look.coat, look.hem, look.belt, "#f7c1a0"]
        : ["#cf4f2c", "#542c36", "#195458", "#f7c1a0"]
      : wardrobe[kind],
    long = player || [1, 3, 5].includes(kind),
    shoe = player && look?.shoe ? look.shoe : "#40333a",
    shoeDark = player && look?.shoe ? look.shoe : "#352a2a",
    sole = player && look?.sole ? look.sole : "#ae8d65";
  const m = new T.Group(),
    g = new Sculpt(distant);
  const eyes = player
    ? sculptHeroHead(g, skin, belt, look)
    : sculptHead(g, kind, skin, belt);
  const face = g.finish("head", 0, 1.518, 0);
  face.add(eyes);
  // Keep the face delicate against the larger costume silhouette.
  face.scale.setScalar(player ? 0.94 : 0.9);
  face.position.y += player ? 0.04 : 0.055;
  m.add(face);
  const bottom = long ? 0.176 : 0.451;
  g.shape(
    coat,
    [
      [bottom, 0, 0],
      [bottom, 0.302, 0.213],
      [bottom + 0.12, 0.276, 0.193],
      [0.805, 0.181, 0.124],
      [0.889, 0.179, 0.126],
      [1.13, 0.225, 0.149],
      [1.197, 0.196, 0.13],
      [1.228, 0.103, 0.1],
      [1.221, 0, 0],
    ],
    40,
    0.045,
  );
  g.shape(
    hem,
    [
      [bottom - 0.006, 0.305, 0.216],
      [bottom + 0.045, 0.299, 0.212],
    ],
    40,
    0.045,
  );
  g.shape(
    gold,
    [
      [bottom + 0.042, 0.299, 0.212],
      [bottom + 0.052, 0.298, 0.211],
    ],
    40,
    0.045,
  );
  g.shape(hem, [
    [1.185, 0.12, 0.111],
    [1.244, 0.107, 0.098],
    [1.251, 0.083, 0.081],
  ]);
  g.shape(skin, [
    [1.16, 0.09, 0.08],
    [1.338, 0.081, 0.08],
  ]);
  // Two overlapping lapels and the edge of the wrap.
  g.stroke(
    hem,
    [
      [-0.074, 1.229, 0.055],
      [-0.045, 1.169, 0.141],
      [0.072, 1.038, 0.144],
      [0.158, 0.925, 0.08],
    ],
    0.047,
    0.44,
  );
  g.stroke(
    silk,
    [
      [-0.068, 1.234, 0.071],
      [-0.028, 1.167, 0.167],
      [0.08, 1.052, 0.168],
      [0.15, 0.948, 0.105],
    ],
    0.017,
    0.56,
  );
  g.stroke(
    hem,
    [
      [0.082, 1.226, 0.05],
      [0.058, 1.171, 0.145],
      [-0.045, 1.054, 0.161],
      [-0.15, 0.95, 0.096],
      [-0.175, 0.886, 0.05],
    ],
    0.049,
    0.51,
  );
  g.stroke(
    silk,
    [
      [0.079, 1.231, 0.077],
      [0.042, 1.168, 0.175],
      [-0.048, 1.07, 0.19],
      [-0.145, 0.974, 0.129],
      [-0.177, 0.905, 0.091],
    ],
    0.02,
    0.52,
  );
  g.stroke(
    gold,
    [
      [0.101, 1.219, 0.093],
      [0.09, 1.145, 0.168],
      [-0.027, 1.019, 0.183],
      [-0.155, 0.914, 0.094],
    ],
    0.005,
  );
  g.shape(belt, [
    [0.799, 0.198, 0.142],
    [0.894, 0.198, 0.142],
  ]);
  for (let h of [0.8, 0.887])
    g.shape(gold, [
      [h, 0.2, 0.145],
      [h + 0.009, 0.2, 0.145],
    ]);
  g.oval(gold, 0, 0.85, 0.147, 0.058, 0.05, 0.012);
  g.oval(jade, 0, 0.85, 0.157, 0.037, 0.031, 0.012);
  g.stroke(
    belt,
    [
      [0, 0.823, 0.145],
      [0.093, 0.767, 0.131],
      [0.17, bottom + 0.11, 0.19],
    ],
    [0.023, 0.037, 0.023],
    0.33,
  );
  g.stroke(
    hem,
    [
      [-0.14, 0.831, 0.112],
      [-0.177, 0.68, 0.122],
      [-0.221, bottom + 0.069, 0.145],
    ],
    0.008,
  );
  g.stroke(
    gold,
    [
      [-0.108, 0.856, 0.133],
      [-0.117, 0.75, 0.142],
      [-0.125, 0.648, 0.163],
    ],
    0.005,
  );
  g.oval(jade, -0.125, 0.633, 0.169, 0.029, 0.038, 0.014);
  for (let i = -2; i <= 2; i++)
    g.stroke(
      belt,
      [
        [-0.125, 0.61, 0.171],
        [-0.12 + i * 0.008, 0.483, 0.204],
      ],
      [0.004, 0.006],
    );
  if (player) {
    // 衣着决定随身配件：不再让所有衣袍共用同一套木背架和行卷。
    if (look?.gear === "pouch") {
      // 青布衫：一只洗旧的亚麻布腰囊，装针线与小物。
      g.oval("#b89a67", 0.158, 0.78, 0.113, 0.068, 0.078, 0.044, 0.05, 0.32);
      g.oval("#d0b585", 0.158, 0.81, 0.122, 0.067, 0.032, 0.044, 0.05, 0.32);
      g.stroke(
        "#6d4d37",
        [
          [0.15, 0.836, 0.122],
          [0.161, 0.86, 0.13],
        ],
        0.012,
      );
      g.oval(gold, 0.158, 0.81, 0.16, 0.012, 0.013, 0.009);
    }
    if (look?.gear === "sachet") {
      // 绣梅春衫：裙侧悬一只浅绸香囊，梅红结下带一截丝穗。
      g.stroke(
        "#8d3c52",
        [
          [0.158, 0.858, 0.13],
          [0.16, 0.827, 0.12],
        ],
        0.012,
      );
      g.oval("#f2d7ad", 0.157, 0.766, 0.116, 0.057, 0.065, 0.04, 0.05, 0.3);
      g.oval("#a3435a", 0.157, 0.829, 0.127, 0.04, 0.019, 0.03, 0.05, 0.3);
      g.stroke(
        "#a3435a",
        [
          [0.158, 0.73, 0.14],
          [0.151, 0.707, 0.139],
          [0.162, 0.68, 0.132],
        ],
        [0.008, 0.004, 0.002],
      );
      for (let n = 0; n < 5; n++) {
        const a = (n * tau) / 5;
        g.oval(
          "#b84f68",
          0.157 + 0.013 * Math.sin(a),
          0.778 + 0.013 * Math.cos(a),
          0.157,
          0.011,
          0.014,
          0.004,
          -a,
        );
      }
      g.oval(gold, 0.157, 0.778, 0.161, 0.006, 0.006, 0.004);
      g.oval(gold, 0.157, 0.829, 0.156, 0.013, 0.013, 0.008);
    }
    if (look?.gear === "roll") {
      // 青藤行装：后腰斜系一小卷油布，只用两道短皮带束住。
      const tilt = 1.03;
      const at = (s) => [-Math.sin(tilt) * s, 1.035 + Math.cos(tilt) * s];
      g.add(
        new T.CylinderGeometry(0.066, 0.066, 0.52, 16),
        "#3e5548",
        ...at(0),
        -0.185,
        tilt,
      );
      for (const s of sides) {
        g.add(
          new T.CylinderGeometry(0.071, 0.071, 0.038, 16),
          "#a57a49",
          ...at(s * 0.16),
          -0.185,
          tilt,
        );
        g.add(
          new T.CylinderGeometry(0.05, 0.05, 0.013, 16),
          "#283a32",
          ...at(s * 0.26),
          -0.185,
          tilt,
        );
      }
      g.oval(gold, 0, 1.035, -0.254, 0.024, 0.025, 0.009);
      for (const s of sides)
        g.stroke(
          "#5c3e2c",
          [
            [s * 0.12, 0.866, -0.131],
            [s * 0.128, 0.94, -0.182],
            [s * 0.106, 0.975, -0.219],
          ],
          0.022,
        );
    }
    if (look?.gear === "tools") {
      // 工匠之女的腰间工具袋与两把小刻刀。
      g.add(
        new T.BoxGeometry(0.115, 0.135, 0.075),
        "#74452c",
        0.158,
        0.79,
        0.105,
        0.05,
        0.32,
      );
      g.add(
        new T.BoxGeometry(0.125, 0.031, 0.085),
        "#b67a3e",
        0.158,
        0.852,
        0.106,
        0.05,
        0.32,
      );
      g.oval(gold, 0.158, 0.812, 0.151, 0.024, 0.024, 0.01, 0.05, 0.32);
      for (let j = 0; j < 2; j++)
        g.stroke(
          j ? "#d9b278" : "#bb8f5a",
          [
            [0.133 + j * 0.036, 0.872, 0.118],
            [0.121 + j * 0.042, 0.978 + j * 0.004, 0.134],
          ],
          [0.01, 0.013],
          0.75,
        );
      g.oval("#8c5b36", 0.121, 0.986, 0.135, 0.012, 0.013, 0.011);
      g.oval("#8c5b36", 0.163, 0.99, 0.135, 0.012, 0.013, 0.011);
    }
    if (look?.armor) {
      // 盛装的叠片、铜镜与肩饰（只覆盖躯干，不改变专属脸模）。
      const steel = "#8d8b86",
        steelDark = "#5c5b5d";
      g.shape(
        steel,
        [
          [0.925, 0.199, 0.154],
          [1.003, 0.214, 0.158],
          [1.083, 0.225, 0.161],
          [1.142, 0.236, 0.166],
        ],
        40,
      );
      g.shape(
        gold,
        [
          [0.912, 0.201, 0.156],
          [0.925, 0.199, 0.154],
        ],
        40,
      );
      for (const s of sides) {
        g.oval(
          steelDark,
          s * 0.236,
          1.145,
          0.018,
          0.094,
          0.066,
          0.108,
          s * 0.26,
        );
        g.oval(gold, s * 0.246, 1.174, 0.03, 0.068, 0.019, 0.08, s * 0.26);
        g.stroke(
          gold,
          [
            [s * 0.2, 1.12, 0.085],
            [s * 0.2, 0.93, 0.115],
          ],
          0.004,
        );
      }
      g.oval(gold, 0, 1.058, 0.169, 0.066, 0.066, 0.024);
      g.oval(jade, 0, 1.058, 0.188, 0.035, 0.035, 0.016);
      g.oval("#fff0ca", 0, 1.058, 0.2, 0.011, 0.011, 0.008);
    }
    if (look?.official) {
      // 管事袍：襟前金雁徽与一道垂下的金线。
      g.oval(gold, 0, 1.05, 0.16, 0.032, 0.044, 0.011);
      g.stroke(
        silk,
        [
          [-0.017, 1.05, 0.168],
          [0, 1.069, 0.172],
          [0.017, 1.05, 0.168],
        ],
        0.0035,
      );
    }
  }
  if (kind === 5 || kind === 4) {
    g.stroke(
      "#805436",
      [
        [-0.145, 1.204, 0.09],
        [0, 1.06, 0.205],
        [0.211, 0.833, 0.12],
      ],
      0.025,
    );
    g.add(
      new T.BoxGeometry(0.17, 0.194, 0.227),
      "#894525",
      0.195,
      0.776,
      0.048,
    );
    g.add(
      new T.BoxGeometry(0.185, 0.04, 0.237),
      "#ba7638",
      0.195,
      0.857,
      0.048,
    );
    g.oval(gold, 0.204, 0.808, 0.168, 0.025, 0.026, 0.009);
  }
  if (kind === 1 || kind === 5) {
    // Embroidered plum sprays along the skirt.
    g.stroke(
      gold,
      [
        [-0.207, 0.276, 0.157],
        [-0.136, 0.369, 0.188],
        [-0.044, 0.406, 0.205],
        [0.012, 0.498, 0.192],
      ],
      0.005,
    );
    for (const [x, y, z] of [
      [-0.141, 0.38, 0.185],
      [-0.056, 0.406, 0.204],
      [0.01, 0.498, 0.193],
    ]) {
      for (let n = 0; n < 5; n++) {
        const a = (n * tau) / 5;
        g.oval(
          silk,
          x + 0.022 * Math.sin(a),
          y + 0.022 * Math.cos(a),
          z,
          0.011,
          0.019,
          0.007,
          -a,
        );
      }
      g.oval(gold, x, y, z, 0.012, 0.012, 0.008);
    }
  }
  m.add(g.finish("coat"));
  for (const s of sides) {
    // Arms pivot at the shoulder. Cuffs widen toward the wrist.
    const out = 0.076 * s;
    g.shape(
      coat,
      [
        [-0.467, 0.11, 0.111, 0.053, out],
        [-0.307, 0.096, 0.107, 0.014, out * 0.83],
        [-0.137, 0.085, 0.09, 0, out * 0.52],
        [0.01, 0.075, 0.076],
        [0.048, 0.041, 0.046],
        [0.056, 0, 0],
      ],
      24,
      0.035,
    );
    g.shape(hem, [
      [-0.484, 0, 0, 0.061, out],
      [-0.485, 0.117, 0.116, 0.061, out],
      [-0.431, 0.113, 0.116, 0.045, out],
    ]);
    g.shape(gold, [
      [-0.442, 0.116, 0.119, 0.052, out],
      [-0.429, 0.114, 0.117, 0.046, out],
    ]);
    g.shape(silk, [
      [-0.518, 0.082, 0.085, 0.072, out],
      [-0.48, 0.092, 0.094, 0.056, out],
    ]);
    g.oval(skin, out, -0.54, 0.085, 0.049, 0.083, 0.056);
    g.oval(skin, out - s * 0.042, -0.538, 0.121, 0.021, 0.045, 0.024);
    for (let j = 0; j < 3; j++)
      g.oval(skin, out, -0.587, 0.063 + j * 0.025, 0.038, 0.039, 0.018);
    m.add(g.finish("arm" + s, s * 0.199, 1.146, 0));
    g.shape(hem, [
      [-0.474, 0.058, 0.067],
      [-0.355, 0.071, 0.077],
      [-0.316, 0.086, 0.084],
      [-0.22, 0.081, 0.081],
      [0, 0.092, 0.091],
    ]);
    g.shape(shoe, [
      [-0.53, 0.072, 0.085],
      [-0.352, 0.074, 0.086],
    ]);
    g.shape(belt, [
      [-0.385, 0.076, 0.089],
      [-0.355, 0.076, 0.089],
    ]);
    g.oval(shoeDark, 0, -0.518, 0.041, 0.081, 0.075, 0.148);
    g.oval(sole, 0, -0.57, 0.041, 0.082, 0.023, 0.15);
    m.add(g.finish("leg" + s, s * 0.095, 0.593, 0));
  }
  return m;
}

export function traveller(outfit) {
  // kind=1 的及踝长衣与裙摆绣梅为诗落凝提供女子轮廓；脸与发饰另走专属的 sculptHeroHead。
  // 衣着只换配色、头饰与盛装/管事袍叠层；脸模本身保持不变。
  const worn = outfit || freshOutfit();
  const robe = outfits.get(+worn.robe),
    head = outfits.get(+worn.head),
    feet = outfits.get(+worn.feet);
  const look = {
    coat: "#d9c4a5",
    hem: "#8a6b58",
    belt: "#7a4b38",
    ...(robe?.look || outfits.get(60001).look),
    ...(robe ? {} : { coat: "#d9c4a5", hem: "#8a6b58", belt: "#7a4b38" }),
    head: head?.look?.head || "none",
    shoe: feet?.look?.shoe || "#d9a17e",
    sole: feet?.look?.sole || "#c39a7d",
  };
  const m = makeTemplate(1, false, true, look);
  m.scale.setScalar(0.58);
  m.name = "诗落凝";
  m.userData.gear = look.gear || "none";
  m.userData.headgear = look.head || "none";
  return m;
}
export function resident(i) {
  const kind = i % wardrobe.length;
  if (!templates.has(kind)) {
    templates.set(kind, makeTemplate(kind, false));
    templates.set(kind + wardrobe.length, makeTemplate(kind, true));
  }
  const root = templates.get(kind).clone();
  root.scale.setScalar(0.51);
  root.name = i < folk.length ? folk[i][0] : "乡民 " + (i + 1);
  return root;
}

// Swap only the shared geometry. Joint transforms and current pose stay intact.
export function detailLevel(m, i, distant) {
  if (m.userData.distant === distant) return;
  const source = templates.get(
    (i % wardrobe.length) + (distant ? wardrobe.length : 0),
  );
  m.children.forEach((part, j) => {
    part.geometry = source.children[j].geometry;
  });
  m.children[0].children[0].visible = !distant;
  m.userData.distant = distant;
}

// Distance travelled drives the step cycle, including on the sloping bridge.
export function walk(m, i, t, open = true) {
  const phase = t * 0.088 + i * 34.3;
  const bridge = open && (i < 6 || i === 6 || i === 8 || i === 10),
    a = Math.sin(phase);
  const route =
    i < 16
      ? [0, [0.055, -4, 8.18][i % 3], 13]
      : [
          [-26, -4, 11],
          [26, -4, 11],
          [-26, 8, 11],
          [26, 8, 11],
          [-15, -18, 16],
          [15, -18, 16],
          [-18, 18, 16],
          [18, 18, 16],
          [0, -18, 13],
          [0, 18, 14],
          [-25, 0, 9],
          [25, 0, 9],
        ][(i - 16) % 12];
  const z = bridge ? 4 + 5.65 * a : route[1] + 0.135 * Math.cos(i);
  const y = bridge ? Math.max(0, 1.05 * (1 - ((z - 4) / 3.6) ** 2)) : 0.005;
  const x = bridge ? 0.408 * Math.cos(i) : route[0] + a * route[2];
  const stride = (bridge ? z : x) * 9.3 + i;
  const moving = Math.min(1, Math.abs(Math.cos(phase)) * 3);
  const step = Math.sin(stride) * moving;
  m.position.set(x, y + 0.021 + 0.013 * step * step, z);
  m.rotation.y =
    (bridge ? 0 : Math.PI / 2) +
    Math.atan2(0.123 * Math.sin(phase), Math.cos(phase));
  pose(m, i, t, stride, moving);
}
// A family crosses together when the stall opens, then walks the two banks.
export function newcomers(m, i, t) {
  const lane = i - 7;
  const phase = t * 0.15 + lane * 0.084;
  const z = 4 - 4.06 * Math.sin(phase);
  const height = Math.max(0, 1.05 * (1 - ((z - 4) / 3.6) ** 2));
  const stride = z * 9 + i,
    speed = Math.min(1, Math.abs(Math.cos(phase)) * 3);
  m.scale.setScalar(i === 8 ? 0.39 : 0.51);
  m.position.set(
    lane * 0.45,
    height + 0.026 + 0.012 * speed * Math.sin(stride) ** 2,
    z,
  );
  m.rotation.y = Math.atan2(0.125 * Math.sin(phase), -Math.cos(phase));
  pose(m, i, t, stride, speed);
}
export function pose(m, i, t, stride = 0, moving = 0) {
  const step = Math.sin(stride) * moving;
  // 站定的人也要有气息：四肢随呼吸轻轻换重，不再从头到脚只有头和眼睛在动。
  // moving=1 时这一项归零，赶路/干活的摆动完全照旧。
  const idle = 1 - Math.min(1, moving);
  const breathe = Math.sin(t * 1.28 + i * 0.67) * idle;
  const [head, body, leftArm, leftLeg, rightArm, rightLeg] = m.children;
  const blink = (t + i * 0.793) % (3.4 + (i % 5) * 0.37);
  head.children[0].scale.y =
    1 - 0.93 * Math.max(0, 1 - Math.abs(blink - 1.85) * 10);
  head.rotation.set(
    -0.049 + 0.032 * Math.sin(t * 2 + i),
    0.157 * Math.sin(t * 1.18 + i),
    0.023 * step,
  );
  body.rotation.y = 0.064 * step;
  leftLeg.rotation.x = 0.338 * step + 0.022 * breathe;
  rightLeg.rotation.x = -0.338 * step - 0.022 * breathe;
  leftArm.rotation.x = -0.249 * step - 0.126 + 0.034 * breathe;
  rightArm.rotation.x = 0.249 * step - 0.126 - 0.034 * breathe;
  leftArm.rotation.z = -0.071 - 0.032 * step;
  rightArm.rotation.z = 0.071 - 0.032 * step;
  for (const leg of [leftLeg, rightLeg])
    leg.position.y =
      0.593 +
      0.036 *
        Math.max(0, Math.cos(stride) * Math.sign(leg.position.x)) *
        moving;
}
