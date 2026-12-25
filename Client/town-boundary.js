import * as T from "three";
import { box, cone, flush } from "./models.js";
import { peak } from "./scenery.js";
import { styledArch } from "./architecture.js";
import { townRoad } from "./town-surfaces.js";

// 三镇边界的山水与关楼：
// - 青岚：镇外石峰合成一圈石山，西、北各留一道山门；
// - 临江：外江抱城，西、东各有一座跨江石桥和临江水门；
// - 云溪：沿用原有边界群山与两座北/南牌坊（不在本模块内改动）。
// 这里的数据只用于两座独立镇页，不进入云溪世界地图、存档或服务端位移协议。

export const qinglanBoundaryPeaks = [
  // 北面石脊：在 x=-86 的苍梧山道口留出山口。
  [-116, -42, 6.0, 15],
  [-110, -45, 6.8, 19],
  [-103, -46.5, 5.6, 15],
  [-96, -44.8, 6.2, 18],
  [-91, -47.4, 4.6, 12],
  [-80, -46.8, 5.8, 17],
  [-74, -45.5, 5.0, 14],
  [-68, -47.2, 6.8, 20],
  [-62, -45.6, 5.4, 16],
  [-56, -46.8, 6.2, 19],
  [-50, -45.4, 5.4, 15],
  [-44, -46.8, 5.8, 17],
  [-38, -45.0, 5.0, 14],
  [-33, -43.0, 4.8, 13],
  // 西面石脊：正对主街西口的 x=-106.6 / z=-16 处留山口。
  [-115, -36, 5.8, 17],
  [-114.5, -29, 5.4, 15],
  [-115.8, -22, 5.4, 15],
  [-115.2, -8.0, 5.2, 15],
  [-114.5, -3.0, 5.0, 14],
  // 东面石脊（窑洞与采石场在山脚一侧）。
  [-33, -37, 5.0, 15],
  [-31, -30, 4.8, 14],
  [-32, -23, 4.5, 13],
  [-31, -16, 4.4, 12],
  [-32.5, -9, 4.5, 13],
  [-33, -3, 4.6, 13],
  // 南岸远石：隔着青岚水圳，不看成一堵近墙。
  [-114, 42.5, 5.4, 10],
  [-107, 44.5, 6.2, 12],
  [-100, 43, 5.2, 10],
  [-93, 44.8, 6.4, 13],
  [-86, 42.5, 5.2, 10],
  [-79, 45, 6.3, 13],
  [-72, 43, 5.3, 10],
  [-65, 45, 6.2, 12],
  [-58, 42.8, 5.4, 11],
  [-51, 45, 5.9, 12],
  [-44, 43, 5.2, 10],
  [-37, 44.5, 5.5, 11],
  [-30, 42.8, 4.8, 9],
];

// 北门保留原来的内侧石牌坊，另加一道山口牌坊；西门为新的西关。
export const boundaryGates = {
  qinglan: [
    {
      id: "qinglan-west",
      name: "青岚西门",
      plaque: "青岚",
      x: -106.6,
      z: -16,
      angle: Math.PI / 2,
      span: 4.4,
      style: "mountain",
      posts: [
        [-106.6, -18.2],
        [-106.6, -13.8],
      ],
    },
    {
      id: "qinglan-north",
      name: "青岚北门",
      plaque: "青岚",
      x: -86,
      z: -38.4,
      angle: 0,
      span: 4.2,
      style: "mountain",
      posts: [
        [-88.1, -38.4],
        [-83.9, -38.4],
      ],
    },
  ],
  linjiang: [
    {
      id: "linjiang-west",
      name: "临江西门",
      plaque: "临江",
      x: 39.4,
      z: 16,
      angle: Math.PI / 2,
      span: 5.2,
      style: "water",
      posts: [
        [39.4, 13.4],
        [39.4, 18.6],
      ],
    },
    {
      id: "linjiang-east",
      name: "临江东门",
      plaque: "临江",
      x: 137.7,
      z: 16,
      angle: -Math.PI / 2,
      span: 5.2,
      style: "water",
      posts: [
        [137.7, 13.4],
        [137.7, 18.6],
      ],
    },
  ],
};

// 圆角矩形的外/内边界；outer 与 inner 之间就是临江新的一圈江水。
export const linjiangMoat = {
  outer: { x0: 29, z0: 0.2, x1: 148, z1: 64, radius: 12 },
  inner: { x0: 38, z0: 7.24, x1: 139, z1: 55, radius: 10 },
};

// 跨江石桥：方向沿 x（rotate=true 的桥跨方向）。中央的步行宽度会按桥面收窄。
export const linjiangBoundaryBridges = [
  {
    id: "linjiang-west-bridge",
    x: 33.5,
    z: 16,
    span: 9.6,
    width: 3.8,
    rise: 0.32,
    rotate: true,
  },
  {
    id: "linjiang-east-bridge",
    x: 143.5,
    z: 16,
    span: 9.6,
    width: 3.8,
    rise: 0.32,
    rotate: true,
  },
];

function roundedRectSdf(x, z, rect) {
  const cx = (rect.x0 + rect.x1) / 2,
    cz = (rect.z0 + rect.z1) / 2;
  const qx = Math.abs(x - cx) - ((rect.x1 - rect.x0) / 2 - rect.radius);
  const qz = Math.abs(z - cz) - ((rect.z1 - rect.z0) / 2 - rect.radius);
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qz), 0) -
    rect.radius
  );
}

// 有符号距离 <= pad 表示在圆角矩形内（pad 为负就是向里收）。
export function insideRoundedRect(x, z, rect, pad = 0) {
  return roundedRectSdf(x, z, rect) <= pad;
}

// pad 为给步行者留出的离水距离：外岸只允许到外边界内 pad，内岸要向里留 pad。
export function inLinjiangMoat(x, z, pad = 0) {
  return (
    insideRoundedRect(x, z, linjiangMoat.outer, pad) &&
    !insideRoundedRect(x, z, linjiangMoat.inner, -pad)
  );
}

function roundedLoop(rect, pad = 0) {
  const x0 = rect.x0 - pad,
    x1 = rect.x1 + pad,
    z0 = rect.z0 - pad,
    z1 = rect.z1 + pad,
    r = rect.radius + pad;
  const points = [];
  const corners = [
    [x1 - r, z0 + r, -Math.PI / 2],
    [x1 - r, z1 - r, 0],
    [x0 + r, z1 - r, Math.PI / 2],
    [x0 + r, z0 + r, Math.PI],
  ];
  for (const [cx, cz, start] of corners)
    for (let i = 0; i <= 8; i++) {
      const a = start + (Math.PI / 2) * (i / 8);
      points.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  return points;
}

function roundedGeometry(rect, pad, uv) {
  const points = roundedLoop(rect, pad);
  const shape = new T.Shape();
  shape.moveTo(points[0][0], -points[0][1]);
  for (const [x, z] of points.slice(1)) shape.lineTo(x, -z);
  shape.closePath();
  const geometry = new T.ShapeGeometry(shape, 12);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeBoundingBox();
  const pos = geometry.attributes.position,
    uvAttribute = geometry.attributes.uv;
  const box = geometry.boundingBox;
  for (let i = 0; i < pos.count; i++) {
    if (uv === "water")
      uvAttribute.setXY(
        i,
        (pos.getX(i) - box.min.x) / (box.max.x - box.min.x),
        (pos.getZ(i) - box.min.z) / (box.max.z - box.min.z),
      );
    else uvAttribute.setXY(i, pos.getX(i) / 15, pos.getZ(i) / 15);
  }
  uvAttribute.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function addSurface(scene, geometry, kind, y, color, tag) {
  const material = color
    ? new T.MeshStandardMaterial({ color, roughness: 1 })
    : new T.MeshStandardMaterial();
  const mesh = new T.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  if (kind) mesh.userData.surface = kind;
  if (tag) mesh.userData.boundary = tag;
  scene.add(mesh);
  return mesh;
}

function plaqueTexture(text) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 112;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#2d2118";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#d3ac67";
  context.lineWidth = 7;
  context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  context.fillStyle = "#f5e5bd";
  context.font = 'bold 78px "KaiTi","STKaiti","Microsoft YaHei",serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 3);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function addBoundaryGate(scene, gate) {
  const group = new T.Group();
  group.name = gate.id;
  group.userData.boundaryGate = gate.id;
  group.userData.plaque = gate.plaque;
  group.position.set(gate.x, 0, gate.z);
  group.rotation.y = gate.angle;
  // styledArch 在世界坐标的 x/z 上落笔；把他放进局部坐标为 0 的组，
  // 再把整组转到街口的方向，东西向的牌坊就不用重写四种屋架。
  styledArch(group, { x: 0, z: 0, span: gate.span, style: gate.style });

  // 檐下木匾：先画木框、金边，再在浏览器里叠加两字镇名。
  const plaqueY = 2.02;
  group.userData.plaqueLocal = { y: plaqueY, z: 0.412, width: 1.56, height: 0.32 };
  box("#35261d", 0, plaqueY, 0.32, 1.86, 0.56, 0.12);
  box("#c9a35c", 0, plaqueY, 0.39, 1.68, 0.38, 0.035);
  flush(group);
  const texture = plaqueTexture(gate.plaque);
  if (texture) {
    const plaque = new T.Mesh(
      new T.PlaneGeometry(1.56, 0.32),
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    plaque.position.set(0, plaqueY, 0.412);
    plaque.renderOrder = 3;
    group.add(plaque);
  }
  scene.add(group);
  return group;
}

function addBoundaryBridge(scene, bridge) {
  const { x, z, span, width, rise } = bridge;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      u = -span / 2 + span * t,
      y = 0.07 + rise * Math.sin(Math.PI * t);
    box(
      i % 2 ? "#c9bfa9" : "#b8ae98",
      x + u,
      y,
      z,
      span / n + 0.04,
      0.11,
      width,
    );
    box(
      "#e1d8c4",
      x + u - (span / n) * 0.4,
      y + 0.057,
      z,
      (span / n) * 0.24,
      0.007,
      width,
    );
    for (const side of [-1, 1]) {
      const dz = side * (width / 2 - 0.07);
      box("#796f5e", x + u, y - 0.085, z + dz, span / n + 0.01, 0.19, 0.15);
      box("#bcb49d", x + u, y + 0.523, z + dz, span / n + 0.02, 0.082, 0.121);
      if (i % 2 === 0)
        box("#a8a28d", x + u, y + 0.389, z + dz, 0.065, 0.275, 0.065);
    }
  }
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const u = (end * span) / 2,
        y = 0.07 + rise * Math.sin(Math.PI * (end < 0 ? 0 : 1));
      box(
        "#958c7a",
        x + u,
        y + 0.34,
        z + s * (width / 2 - 0.07),
        0.15,
        0.72,
        0.15,
      );
      box(
        "#c9bfaa",
        x + u,
        y + 0.73,
        z + s * (width / 2 - 0.07),
        0.22,
        0.07,
        0.22,
      );
      cone(
        "#958c7b",
        x + u,
        y + 0.8,
        z + s * (width / 2 - 0.07),
        0.1,
        0.13,
        0.02,
      );
    }
  const mesh = flush(scene);
  mesh.userData.boundaryBridge = bridge.id;
  return mesh;
}

export function buildQinglanBoundary(scene, palette) {
  for (const [x, z, r, h] of qinglanBoundaryPeaks)
    peak(scene, x, z, r, h, palette);
  flush(scene);
  for (const gate of boundaryGates.qinglan) addBoundaryGate(scene, gate);
}

export function buildLinjiangBoundary(scene) {
  // 外江是一整片圆角水面；再以较高的草地岛面盖住内圈，形成有厚度的护城江。
  // 顺序与高差：旧地面 -0.038 < 外江 -0.020 < 沙岸 -0.017 < 岛面 -0.014；
  // 镇内原有水巷/湖面在 0.028/0.026，仍露在岛面之上。
  addSurface(
    scene,
    roundedGeometry(linjiangMoat.outer, 0, "water"),
    "lake",
    -0.02,
    null,
    "linjiang-moat",
  );
  addSurface(
    scene,
    roundedGeometry(linjiangMoat.inner, 0.85, "color"),
    null,
    -0.017,
    "#c3b69b",
    "linjiang-moat-shore",
  );
  addSurface(
    scene,
    roundedGeometry(linjiangMoat.inner, 0, "grass"),
    "grass",
    -0.014,
    null,
    "linjiang-island",
  );

  // 主街两端铺到江边，再上跨江石桥。
  townRoad(scene, 45, 16, 38.2, 16, 2.2);
  townRoad(scene, 132, 16, 138.8, 16, 2.2);
  for (const bridge of linjiangBoundaryBridges)
    addBoundaryBridge(scene, bridge);
  for (const gate of boundaryGates.linjiang) addBoundaryGate(scene, gate);
}
