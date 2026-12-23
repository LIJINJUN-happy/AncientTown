import * as T from "three";

// 小动物用低面数的 Three.js 几何体拼成，颜色与人物/建筑的“墨色纸镇”一致。
// 材质按颜色共享；这些模型不写碰撞、不碰任何随机布局，只是场景表现。
const materials = new Map();
function material(color) {
  let m = materials.get(color);
  if (!m) {
    m = new T.MeshStandardMaterial({
      color,
      roughness: 0.96,
      metalness: 0,
      flatShading: true,
      side: T.DoubleSide,
    });
    materials.set(color, m);
  }
  return m;
}

const unitSphere = new T.SphereGeometry(1, 10, 7);
const unitCone = new T.ConeGeometry(1, 1, 7);
const unitCylinder = new T.CylinderGeometry(1, 1, 1, 7);
const tailCone = new T.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
const collarRing = new T.TorusGeometry(1, 0.15, 6, 14);

function add(
  parent,
  geometry,
  color,
  position,
  scale,
  rotation,
  castShadow = true,
) {
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = castShadow;
  parent.add(mesh);
  return mesh;
}

export const DOG_COATS = [
  {
    name: "元宝",
    role: "guard",
    shop: "云溪杂货铺",
    home: [5.65, 8.42],
    coat: "#c58a4d",
    belly: "#f3ddb2",
    accent: "#6d482c",
    collar: "#a23f2f",
    ears: "droop",
    facing: Math.atan2(5.15 - 5.65, 6.74 - 8.42),
    scale: 0.74,
  },
  {
    name: "阿黄",
    role: "wander",
    home: [8.4, 8.2],
    roam: 4.1,
    speed: 0.65,
    coat: "#d6a45d",
    belly: "#f8e7bc",
    accent: "#78502b",
    collar: "#2d6d68",
    ears: "perk",
    facing: Math.PI / 2,
    scale: 0.76,
  },
  {
    name: "墨团",
    role: "wander",
    home: [-2.8, 8.3],
    roam: 4.4,
    speed: 0.7,
    coat: "#3e3b3b",
    belly: "#f3ecdf",
    accent: "#181717",
    collar: "#b44a35",
    ears: "perk",
    facing: -Math.PI / 2,
    scale: 0.7,
  },
  {
    name: "花卷",
    role: "wander",
    home: [12, 9],
    roam: 3.9,
    speed: 0.6,
    coat: "#cfac7c",
    belly: "#fff1d5",
    accent: "#8b5a36",
    patch: "#996541",
    collar: "#4e7668",
    ears: "droop",
    facing: -Math.PI / 2,
    scale: 0.73,
  },
];

/**
 * 一只面向 +Z、脚底在 y=0 的小狗。可选垂耳/立耳、项圈、背部花色。
 * 返回根 Group，userData.parts 给行为层做四肢/尾巴/头部动画。
 */
export function createDogModel(spec) {
  const root = new T.Group();
  root.name = spec.name;
  root.scale.setScalar(spec.scale);
  const body = new T.Group();
  root.add(body);

  add(body, unitSphere, spec.coat, [0, 0.43, -0.02], [0.245, 0.22, 0.44]);
  add(body, unitSphere, spec.belly, [0, 0.42, 0.22], [0.2, 0.2, 0.225]);
  if (spec.patch)
    add(body, unitSphere, spec.patch, [0, 0.585, -0.09], [0.22, 0.075, 0.235]);
  add(body, unitSphere, spec.coat, [0, 0.47, 0.31], [0.175, 0.18, 0.16]);

  const head = new T.Group();
  head.position.set(0, 0.6, 0.36);
  body.add(head);
  add(head, unitSphere, spec.coat, [0, 0.08, 0.1], [0.195, 0.185, 0.19]);
  add(head, unitSphere, spec.belly, [0, 0.025, 0.275], [0.112, 0.085, 0.145]);
  add(head, unitSphere, "#2b211d", [0, 0.06, 0.405], [0.045, 0.038, 0.035]);
  for (const side of [-1, 1]) {
    add(
      head,
      unitSphere,
      "#1b1515",
      [side * 0.098, 0.118, 0.255],
      [0.026, 0.031, 0.03],
    );
    if (spec.ears === "perk")
      add(
        head,
        unitCone,
        spec.accent,
        [side * 0.115, 0.255, 0.11],
        [0.075, 0.19, 0.075],
        [0, 0, -side * 0.24],
      );
    else
      add(
        head,
        unitSphere,
        spec.accent,
        [side * 0.175, 0.075, 0.11],
        [0.075, 0.145, 0.095],
        [0, 0, side * 0.55],
      );
  }
  // 一圈项圈加小铜铃，守店的元宝戴红项圈。
  add(
    body,
    collarRing,
    spec.collar,
    [0, 0.55, 0.31],
    [0.15, 0.15, 0.17],
    [0.25, 0, 0],
  );
  add(body, unitSphere, "#e3b14e", [0, 0.455, 0.415], [0.043, 0.043, 0.043]);

  const legs = [];
  for (const [x, z] of [
    [-0.155, 0.25],
    [0.155, 0.25],
    [-0.155, -0.25],
    [0.155, -0.25],
  ]) {
    const leg = new T.Group();
    leg.position.set(x, 0.36, z);
    add(leg, unitCylinder, spec.coat, [0, -0.13, 0], [0.052, 0.27, 0.052]);
    add(leg, unitSphere, spec.belly, [0, -0.27, 0.035], [0.067, 0.047, 0.092]);
    body.add(leg);
    legs.push(leg);
  }

  const tail = new T.Group();
  tail.position.set(0, 0.49, -0.36);
  tail.rotation.x = -0.95;
  add(tail, tailCone, spec.accent, [0, 0, 0], [0.07, 0.3, 0.07]);
  body.add(tail);

  root.userData.parts = { body, head, legs, tail };
  root.userData.dog = spec;
  return root;
}

export const CAT_COATS = [
  {
    name: "橘座",
    role: "wander",
    species: "cat",
    home: [1.6, 8.33],
    roam: 3.4,
    speed: 0.5,
    coat: "#c88745",
    belly: "#f5dfb9",
    accent: "#8f522a",
    stripe: "#9f612e",
    ears: "perk",
    facing: Math.PI / 2,
    scale: 0.58,
  },
  {
    name: "乌梅",
    role: "wander",
    species: "cat",
    home: [7.4, 8.75],
    roam: 3.1,
    speed: 0.57,
    coat: "#2e2c30",
    belly: "#f2eadb",
    accent: "#19181c",
    ears: "perk",
    facing: -Math.PI / 2,
    scale: 0.55,
  },
];

/** 流浪猫：尖耳、长尾、软肉垫，橘座有虎斑，乌梅是踏雪奶牛猫。 */
export function createCatModel(spec) {
  const root = new T.Group();
  root.name = spec.name;
  root.scale.setScalar(spec.scale);
  const body = new T.Group();
  root.add(body);
  add(body, unitSphere, spec.coat, [0, 0.33, -0.02], [0.155, 0.135, 0.29]);
  add(body, unitSphere, spec.belly, [0, 0.315, 0.16], [0.115, 0.11, 0.15]);
  if (spec.stripe) {
    for (const [z, w] of [
      [-0.14, 0.095],
      [-0.045, 0.12],
      [0.055, 0.1],
    ])
      add(body, unitSphere, spec.stripe, [0, 0.435, z], [w, 0.024, 0.038]);
  }

  const head = new T.Group();
  head.position.set(0, 0.445, 0.235);
  body.add(head);
  add(head, unitSphere, spec.coat, [0, 0.06, 0.08], [0.15, 0.135, 0.14]);
  for (const side of [-1, 1]) {
    add(
      head,
      unitSphere,
      spec.belly,
      [side * 0.05, 0.005, 0.195],
      [0.064, 0.05, 0.06],
    );
    add(
      head,
      unitSphere,
      "#2b2a22",
      [side * 0.078, 0.09, 0.185],
      [0.026, 0.032, 0.022],
    );
    add(
      head,
      unitCone,
      spec.accent,
      [side * 0.099, 0.215, 0.075],
      [0.073, 0.165, 0.068],
      [0, 0, -side * 0.2],
    );
    add(
      head,
      unitSphere,
      "#d79b92",
      [side * 0.101, 0.2, 0.127],
      [0.032, 0.085, 0.023],
      [0, 0, -side * 0.2],
    );
  }
  add(head, unitSphere, "#cc9189", [0, 0.045, 0.248], [0.025, 0.019, 0.02]);
  if (spec.stripe)
    for (const x of [-0.08, 0, 0.08])
      add(
        head,
        unitSphere,
        spec.stripe,
        [x, 0.172, 0.095],
        [0.023, 0.016, 0.075],
      );

  const legs = [];
  for (const [x, z] of [
    [-0.095, 0.18],
    [0.095, 0.18],
    [-0.095, -0.2],
    [0.095, -0.2],
  ]) {
    const leg = new T.Group();
    leg.position.set(x, 0.24, z);
    add(leg, unitCylinder, spec.coat, [0, -0.095, 0], [0.035, 0.19, 0.035]);
    add(leg, unitSphere, spec.belly, [0, -0.205, 0.025], [0.05, 0.033, 0.065]);
    body.add(leg);
    legs.push(leg);
  }

  const tail = new T.Group();
  tail.position.set(0, 0.37, -0.28);
  const tailCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0, 0.11, -0.07),
    new T.Vector3(0, 0.27, -0.055),
    new T.Vector3(0, 0.4, 0.025),
  ]);
  add(
    tail,
    new T.TubeGeometry(tailCurve, 10, 0.033, 5, false),
    spec.coat,
    [0, 0, 0],
    [1, 1, 1],
  );
  add(tail, unitSphere, spec.accent, [0, 0.405, 0.027], [0.043, 0.05, 0.043]);
  body.add(tail);

  root.userData.parts = { body, head, legs, tail };
  root.userData.cat = spec;
  return root;
}

// 天空里的鸟以单位翼展为 1 建模，根节点缩放决定它是小鸟、大雁还是老鹰。
function wingGeometry(kind, sign) {
  const shape = {
    birds: [
      [0, 0.17],
      [0.52, -0.025],
      [0.27, -0.14],
      [0, -0.17],
    ],
    geese: [
      [0, 0.2],
      [0.58, -0.06],
      [0.3, -0.16],
      [0, -0.2],
    ],
    eagle: [
      [0, 0.2],
      [0.38, 0.08],
      [0.6, -0.07],
      [0.4, -0.15],
      [0.18, -0.13],
      [0, -0.2],
    ],
  }[kind];
  const points = shape.map(([x, z]) => [x * sign, 0, z]);
  const triangles =
    kind === "eagle"
      ? [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5]
      : [0, 1, 2, 0, 2, 3];
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}

const birdStyles = {
  birds: [
    ["#896039", "#69472b", "#d5b17a", "#c6923f"],
    ["#6d5d4a", "#514336", "#ddd0b6", "#b8904d"],
    ["#967044", "#745231", "#e0bf8b", "#c9a049"],
    ["#52616b", "#394852", "#d9d7cb", "#c4a55e"],
  ],
  geese: [
    ["#8b8777", "#615f58", "#ede8d7", "#c79a4e"],
    ["#9d9480", "#6e6759", "#f0e8d5", "#cf9f4c"],
  ],
  eagle: [["#584337", "#362a24", "#f3ede1", "#e2b34e"]],
};

/**
 * 天空访客的原型。variant 选羽色与细小体型差异；所有飞鸟共用一个方向约定：
 * 根节点 -Z 是后方，+Z 是进行方向，左右翼绕 Z 轴扑动。
 */
export function createFlyingBird(kind, variant = 0) {
  const styles = birdStyles[kind];
  const [bodyColor, wingColor, lightColor, beakColor] =
    styles[Math.abs(variant) % styles.length];
  const root = new T.Group();
  const wings = [];
  for (const sign of [-1, 1]) {
    const pivot = new T.Group();
    const wing = new T.Mesh(wingGeometry(kind, sign), material(wingColor));
    wing.castShadow = false;
    pivot.add(wing);
    root.add(pivot);
    wings.push(pivot);
  }
  const addBird = (geo, color, pos, scale, rot = null) =>
    add(root, geo, color, pos, scale, rot, false);
  const longNeck = kind === "geese",
    eagleHead = kind === "eagle";
  addBird(
    unitSphere,
    bodyColor,
    [0, 0, 0.02],
    [0.115, 0.07, kind === "birds" ? 0.22 : 0.27],
  );
  addBird(unitSphere, lightColor, [0, -0.01, 0.1], [0.075, 0.045, 0.14]);
  if (longNeck) {
    addBird(
      unitCylinder,
      lightColor,
      [0, 0.055, 0.28],
      [0.045, 0.34, 0.045],
      [0.95, 0, 0],
    );
    addBird(unitSphere, lightColor, [0, 0.125, 0.455], [0.075, 0.065, 0.09]);
    for (const side of [-1, 1])
      addBird(
        unitSphere,
        "#fffaf0",
        [side * 0.045, 0.125, 0.475],
        [0.032, 0.032, 0.042],
      );
    addBird(
      unitCone,
      beakColor,
      [0, 0.11, 0.54],
      [0.035, 0.095, 0.035],
      [Math.PI / 2, 0, 0],
    );
  } else if (eagleHead) {
    addBird(unitSphere, lightColor, [0, 0.055, 0.3], [0.112, 0.105, 0.12]);
    addBird(
      unitCone,
      beakColor,
      [0, 0.035, 0.43],
      [0.055, 0.13, 0.05],
      [Math.PI / 2, 0, 0],
    );
    addBird(unitSphere, lightColor, [0, 0.005, -0.25], [0.14, 0.03, 0.16]);
  } else {
    addBird(unitSphere, bodyColor, [0, 0.055, 0.225], [0.09, 0.085, 0.1]);
    addBird(
      unitCone,
      beakColor,
      [0, 0.04, 0.33],
      [0.036, 0.085, 0.036],
      [Math.PI / 2, 0, 0],
    );
    addBird(
      unitCone,
      wingColor,
      [0, 0, -0.23],
      [0.075, 0.2, 0.02],
      [-Math.PI / 2, 0, 0],
    );
    if (variant % 2)
      addBird(unitSphere, lightColor, [0, 0.045, 0.132], [0.083, 0.07, 0.075]);
  }
  root.userData = {
    kind,
    wings,
    flapSpeed: kind === "eagle" ? 2.15 : kind === "geese" ? 3.25 : 6.3,
    phase: (variant * 1.71) % (Math.PI * 2),
  };
  return root;
}
