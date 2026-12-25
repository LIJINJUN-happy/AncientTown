import { districts } from "./districts.js";
import { groveReserved } from "./worldmap.js";
import * as T from "three";
import { rand as r } from "./models.js";
export function painted(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function ellipse(ctx, x, y, w, h, color, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
  ctx.fill();
}
function foliage(kind, autumn) {
  return painted(512, 512, (c) => {
    const colors = [
      ["#24483b", "#326353", "#588369", "#7f9c5e", "#adc378", "#e1dc94"],
      autumn
        ? ["#702e1d", "#9d4222", "#c65b26", "#e98836", "#ffb658", "#ffdc83"]
        : ["#943f42", "#bc5755", "#e1867a", "#ffad9e", "#ffd0b5", "#fff2df"],
      ["#344d34", "#486747", "#7c9842", "#96ac4a", "#c2cc67", "#ebdf95"],
      ["#274947", "#365b4c", "#477954", "#78964d", "#a4b959", "#dec85c"],
    ][kind];
    const branch = (x, y, u, v, size) => {
      c.lineCap = "round";
      for (const [color, width] of [
        ["#392e28", size],
        ["#77533a", size * 0.57],
        ["#bc9663", size * 0.15],
      ]) {
        c.beginPath();
        c.strokeStyle = color;
        c.lineWidth = width;
        c.moveTo(x, y);
        c.quadraticCurveTo(x + (u - x) * 0.26 - 12, y + (v - y) * 0.64, u, v);
        c.stroke();
      }
    };
    branch(258, 504, 242, 315, 30);
    branch(242, 323, 282, 164, 19);
    for (let i = 0; i < 14; i++) {
      let a = i * 2.4,
        x = 245 + Math.cos(a) * (104 + r() * 62),
        y = 193 + Math.sin(a) * (84 + r() * 55);
      branch(244, 315, x, y, 9 + r() * 6);
      for (let j = 0; j < 3; j++)
        branch(x, y, x + r() * 100 - 50, y - r() * 50, 4);
    }
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        rx = Math.sqrt(r()),
        x = 253 + Math.cos(a) * rx * 174,
        y = 300 - i * 7.55 + r() * 26;
      const d = 39 + r() * 26;
      for (let j = 0; j < 17; j++) {
        const u = x + r() * d * 1.8 - d * 0.9,
          v = y + r() * d * 0.68;
        const width = (0.18 + r() * 0.48) * d;
        ellipse(c, u, v, width, width * 0.69, colors[0]);
        ellipse(
          c,
          u,
          v - 3,
          width - 1,
          width * 0.67,
          colors[1 + Math.floor(r() * 2)],
        );
      }
      for (let j = 0; j < 380; j++) {
        const angle = r() * 6.28,
          t = Math.sqrt(r()),
          dx = Math.cos(angle) * d * 1.33 * t,
          dy = Math.sin(angle) * d * 0.75 * t;
        const tone = Math.min(
          5,
          Math.max(
            0,
            Math.floor(2.1 + r() * 2.9 - (dy / d) * 3 - (dx / d) * 0.6),
          ),
        );
        ellipse(
          c,
          x + dx,
          y + dy + 6,
          2 + r() * 6,
          1 + r() * 3,
          colors[tone],
          angle + r(),
        );
      }
      if (kind === 2)
        for (let j = 0; j < 13; j++) {
          let u = x + r() * 120 - 60,
            v = y + 20,
            len = (0.2 + r()) * Math.min(190, 410 - v);
          c.beginPath();
          c.strokeStyle = "#587039";
          c.lineWidth = 1.5;
          c.moveTo(u, v);
          c.quadraticCurveTo(u - 11, v + 30, u + 6, v + len);
          c.stroke();
          for (let k = 0; k < len; k += 4)
            ellipse(
              c,
              u - 6 * Math.sin((k / len) * 3) + (k / len) * 6 + r() * 7 - 3,
              v + k,
              6,
              1.7,
              colors[2 + Math.floor(r() * 4)],
              1.2 + r() * 0.85,
            );
        }
    }
  });
}
// 树冠绕自身中心转动，画幅下方的树干始终接到原处的树根。
// 最陡俯视时，平面四角的水平半径也不超过这个值（以树宽为单位）。
const root = 0.025;
// 接缝落在低垂枝叶下方，以免俯视时树冠下沿被截平。
const crownBase = 0.24;
const crownHalf = (1 - crownBase) / 2;
const crownCenter = 1 - crownHalf;
const crownRadius = Math.hypot(0.5, crownHalf);
// 树冠在 mesh 本地坐标（y 尚未乘 height）中绕这个高度转；同一常数也给
// 归雁圣树的挂饰用，保证俯仰视角下许愿牌与树冠绕同一个中心。
export const TREE_CROWN_PIVOT = crownCenter - root;
function treeShape() {
  const geometry = new T.PlaneGeometry(1, 1, 1, 2);
  const { position, uv } = geometry.attributes;
  uv.setY(2, crownBase);
  uv.setY(3, crownBase);
  const direction = new T.Vector3(0, 0, -1);
  // 全镇共享这六个顶点。包围球覆盖所有镜头朝向，避免视野边缘闪烁。
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.5 - root, 0), 0.85);
  function faceCamera(camera) {
    if (camera) camera.getWorldDirection(direction);
    const horizontal = Math.hypot(direction.x, direction.z);
    const dx = horizontal ? direction.x / horizontal : 0;
    const dz = horizontal ? direction.z / horizontal : -1;
    for (let i = 0; i < position.count; i++) {
      const x = uv.getX(i) - 0.5;
      const v = uv.getY(i);
      const offset = v - crownCenter;
      const depth = v === 0 ? 0 : -direction.y * offset;
      const y = v === 0 ? -root : crownCenter - root + horizontal * offset;
      position.setXYZ(i, -dz * x + dx * depth, y, dx * x + dz * depth);
    }
    position.needsUpdate = true;
  }
  faceCamera();
  return { geometry, faceCamera };
}

// 在屋顶的局部坐标里量到最近檐边或檐角的距离。屋基只用于角色碰撞。
export function roofClearance(scene, includeFacades) {
  const roofs = [];
  for (const m of scene.children) {
    let bounds = m.userData.roofs;
    if (
      m.userData.houseHull ||
      (includeFacades && (m.userData.house || m.userData.style))
    ) {
      // 邻镇还有外挑的马头墙、彩棚和无瓦顶石楼；靖王府的大屋顶与院墙
      // 则需要整座合并网格的包围盒，避免大树冠从外侧搭进飞檐。
      m.geometry.computeBoundingBox();
      const { min, max } = m.geometry.boundingBox;
      bounds = [
        {
          x: (min.x + max.x) / 2,
          z: (min.z + max.z) / 2,
          hw: (max.x - min.x) / 2,
          hd: (max.z - min.z) / 2,
        },
      ];
    }
    if (!bounds) continue;
    const c = Math.cos(m.rotation.y),
      s = Math.sin(m.rotation.y);
    for (const { x, z, hw, hd } of bounds) {
      roofs.push({
        x: m.position.x + x * c + z * s,
        z: m.position.z + z * c - x * s,
        hw,
        hd,
        c,
        s,
      });
    }
  }
  return (x, z) => {
    let nearest = Infinity;
    for (const b of roofs) {
      const dx = x - b.x,
        dz = z - b.z;
      const u = Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.hw);
      const v = Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.hd);
      nearest = Math.min(nearest, u * u + v * v);
    }
    return Math.sqrt(nearest);
  };
}

export function treeNursery(
  scene,
  { autumn = false, includeFacades = false } = {},
) {
  const shape = treeShape();
  const clearance = roofClearance(scene, includeFacades);
  const materials = [0, 1, 2, 3, 0, 1, 2, 3].map(
    (k) =>
      new T.MeshBasicMaterial({
        map: foliage(k, autumn),
        alphaTest: 0.4,
        transparent: false,
      }),
  );
  // 每种树纹各做三个轻微不同的色调/抽芽节奏，让秋色和春芽不是整片同时切换。
  const seasonalMaterials = materials.map((base) => [
    base,
    base.clone(),
    base.clone(),
  ]);
  const trees = [];
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: painted(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, "#2c3927ae");
      g.addColorStop(1, "#32483600");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  const plane = new T.PlaneGeometry(1, 1);
  function plant(x, z, h, k, minimum = h > 2 ? 2.05 : 0.42) {
    // 即使候选点在屋里也消耗同样的随机数，不能让后面的整片树林换位置。
    const bucket = trees.length % 3;
    const material = seasonalMaterials[k + (r() > 0.5 ? 4 : 0)][bucket];
    const width = Math.min(
      h * (0.78 + r() * 0.23),
      (clearance(x, z) - 0.09) / crownRadius,
    );
    // 临檐留出空隙，窄处用小树；连小树都容不下的点不生成树、阴影或碰撞。
    const height = Math.min(h, width / 0.54);
    if (height < minimum) return;
    const m = new T.Mesh(shape.geometry, material);
    m.userData.tree = true;
    m.userData.trunk = height > 2;
    m.position.set(x, 0, z);
    m.scale.set(width, height, width);
    trees.push({ m, width, height, bucket });
    scene.add(m);
    const shadow = new T.Mesh(plane, shade);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.025, z);
    shadow.scale.set(width, width * 0.7, 1);
    scene.add(shadow);
    return m;
  }
  const treesAtDusk = new T.Color(0x637397),
    treesAtDay = new T.Color(0xffffff),
    lightTint = new T.Color();
  const variation = [
    [1, 1, 1],
    [1.04, 0.96, 0.92],
    [0.95, 1.02, 1.05],
  ];
  const growthPace = [1, 0.8, 1.15];
  let previousCanopy = Number.NaN;
  return {
    plant,
    trees,
    update(daylight, look, camera) {
      shape.faceCamera(camera);
      lightTint.copy(treesAtDusk).lerp(treesAtDay, daylight);
      for (let i = 0; i < seasonalMaterials.length; i++) {
        const [red, green, blue] = i % 4 === 1 ? look.blossomTint : look.tint;
        for (let bucket = 0; bucket < 3; bucket++) {
          const v = variation[bucket];
          seasonalMaterials[i][bucket].color.setRGB(
            lightTint.r * red * v[0],
            lightTint.g * green * v[1],
            lightTint.b * blue * v[2],
          );
        }
      }
      if (!(Math.abs(look.canopy - previousCanopy) < 0.0003)) {
        for (const tree of trees) {
          const grow = 1 - (1 - look.canopy) * growthPace[tree.bucket];
          tree.m.scale.set(
            tree.width * grow,
            tree.height * grow,
            tree.width * grow,
          );
        }
        previousCanopy = look.canopy;
      }
    },
  };
}

export function grove(scene) {
  const nursery = treeNursery(scene);
  const { plant } = nursery;
  for (let i = 0; i < 645; i++) {
    let x = r() * 96 - 48,
      z = r() * 78 - 39;
    if (groveReserved(x, z)) continue;
    if ((Math.abs(x) < 14 && z > -10 && z < 13) || (z > 0 && z < 8)) continue;
    if (
      districts.some(
        ({ at: [u, , v] }) => Math.abs(x - u) < 4.8 && Math.abs(z - v) < 4.4,
      )
    )
      continue;
    if (
      [-18, -4, 0, 8, 18].some((v) => Math.abs(z - v) < 1.3) ||
      [-26, 0, 26].some((u) => Math.abs(x - u) < 1.25)
    )
      continue;
    plant(x, z, 2.5 + r() * 4, i % 8 === 0 ? 1 : i % 2 ? 3 : 0);
  }
  for (const [x, z, k, h] of [
    [-7, -1.5, 1, 3.6],
    [-1.28, -1, 2, 3.4],
    [1.28, -5, 0, 4.2],
    [14.3, -3.2, 1, 3.9],
    [10.15, 8.95, 2, 4.4],
    [-10.25, 9.05, 2, 4.1],
    [-2.25, 9.05, 1, 3.7],
    [12.2, -1.2, 2, 4.2],
    [-7, -6, 0, 4.5],
    [7, -7, 3, 4],
    [-14, -2, 0, 5],
    [-14, -6, 1, 4],
    [-1.18, -8.04, 1, 4.5],
    [11, 10, 0, 4],
    [-11.65, 10.4, 3, 5],
    [-1.45, 10.95, 2, 3.1],
    [-7.05, -7.85, 3, 5],
    [6.95, -5.1, 0, 3.5],
    [14.8, -7.8, 1, 5],
    [-9.75, 11.1, 1, 4],
    [7.75, 10.65, 1, 5],
    [13.95, 10.1, 0, 4],
    [-15, 9, 1, 5],
    [-14, 0, 2, 4.5],
  ])
    plant(x, z, h, k);
  for (let i = 0; i < 110; i++) {
    let x = r() * 34 - 17,
      z = [-8.2, -4.9, 8.74, 11.4, -0.65][i % 5] + r() * 0.5;
    if (Math.abs(x) < 1.4 || (z < 0 && x < -7 && x > -13 && z > -4)) continue;
    plant(x, z, 0.45 + r() * 0.74, i % 3 ? 0 : 3);
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const x = -36 + 3 * i,
        z = 21 + 2.3 * j;
      if (Math.abs(x + 30) > 2) plant(x, z, 2.6 + r() * 0.55, 1);
      plant(29 + i * 2.7, -16 + j * 2.35, 3.1 + r() * 1.95, 3);
    }
  return nursery;
}
