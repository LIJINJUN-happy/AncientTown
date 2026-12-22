import * as T from "three";

// 牛、羊、驴、马与拉车/驮货的生活细节，同样走低面数墨色纸镇风格。
// 所有家畜均面向 +Z；根节点的 y=0 是蹄子落地处。这里只做造型，不含行为。
const materials = new Map();
function material(color) {
  let m = materials.get(color);
  if (!m) {
    m = new T.MeshStandardMaterial({
      color,
      roughness: 0.95,
      metalness: 0,
      flatShading: true,
      side: T.DoubleSide,
    });
    materials.set(color, m);
  }
  return m;
}
const sphere = new T.SphereGeometry(1, 10, 7);
const cone = new T.ConeGeometry(1, 1, 7);
const cylinder = new T.CylinderGeometry(1, 1, 1, 8);
const box = new T.BoxGeometry(1, 1, 1);
const hoop = new T.TorusGeometry(1, 0.1, 6, 14);

function add(parent, geometry, color, position, scale, rotation = null) {
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function legs(parent, positions, options) {
  const { pivotY, length, radius, coat, hoof, hoofColor = "#312822" } = options;
  const out = [];
  for (const [x, z] of positions) {
    const leg = group(parent, x, pivotY, z);
    add(leg, cylinder, coat, [0, -length / 2, 0], [radius, length, radius]);
    add(leg, sphere, hoofColor, [0, -length - 0.01, 0.035], hoof);
    out.push(leg);
  }
  return out;
}

/** 老黄牛：宽背、弯角、绳鼻与牛铃。 */
export function createCowModel() {
  const root = new T.Group();
  root.name = "老黄牛";
  const body = group(root);
  const coat = "#8e7962",
    light = "#ccb591",
    dark = "#4a382d",
    horn = "#e2d5b2";
  add(body, sphere, coat, [0, 0.79, -0.04], [0.35, 0.31, 0.61]);
  add(body, sphere, coat, [0, 0.96, 0.24], [0.28, 0.26, 0.34]);
  add(body, sphere, light, [0, 0.59, 0.12], [0.24, 0.16, 0.39]);
  add(body, sphere, light, [0, 0.58, 0.36], [0.2, 0.19, 0.21]);
  const head = group(body, 0, 1.01, 0.55);
  add(head, sphere, coat, [0, 0.08, 0.12], [0.235, 0.215, 0.25]);
  add(head, sphere, light, [0, -0.055, 0.31], [0.165, 0.13, 0.165]);
  add(head, sphere, "#3b2a24", [0, -0.03, 0.453], [0.082, 0.06, 0.045]);
  for (const side of [-1, 1]) {
    add(
      head,
      sphere,
      "#211a18",
      [side * 0.153, 0.14, 0.27],
      [0.027, 0.032, 0.028],
    );
    add(
      head,
      sphere,
      coat,
      [side * 0.235, 0.1, 0.105],
      [0.085, 0.045, 0.13],
      [0, side * 0.35, side * 0.35],
    );
    add(
      head,
      cone,
      horn,
      [side * 0.171, 0.255, 0.09],
      [0.07, 0.29, 0.07],
      [0.15, 0, -side * 0.82],
    );
    add(
      head,
      cone,
      horn,
      [side * 0.3, 0.398, 0.086],
      [0.045, 0.18, 0.045],
      [0.05, 0, -side * 0.34],
    );
    add(head, sphere, horn, [side * 0.27, 0.135, 0.07], [0.075, 0.06, 0.075]);
    add(
      head,
      sphere,
      "#3b2a24",
      [side * 0.064, -0.036, 0.452],
      [0.022, 0.016, 0.013],
    );
  }
  add(head, sphere, dark, [0, 0.235, 0.13], [0.09, 0.043, 0.08]);
  add(
    head,
    sphere,
    "#b49c75",
    [0, 0.042, 0.29],
    [0.15, 0.04, 0.08],
    [0.1, 0, 0],
  );
  // 颈下的小铜铃。
  add(body, sphere, "#d9aa49", [0, 0.63, 0.49], [0.065, 0.075, 0.055]);
  const sw = legs(
    body,
    [
      [-0.235, 0.38],
      [0.235, 0.38],
      [-0.235, -0.35],
      [0.235, -0.35],
    ],
    {
      pivotY: 0.55,
      length: 0.44,
      radius: 0.072,
      coat,
      hoof: [0.092, 0.07, 0.13],
    },
  );
  const tail = group(body, 0, 0.86, -0.56);
  add(
    tail,
    cylinder,
    coat,
    [0, -0.27, -0.04],
    [0.035, 0.55, 0.035],
    [0.18, 0, 0],
  );
  add(tail, sphere, dark, [0, -0.56, -0.1], [0.075, 0.09, 0.075]);
  root.userData.parts = {
    body,
    head,
    legs: sw,
    tail,
    swing: 0.27,
    headBob: 0.035,
    graze: true,
  };
  // 参照约 1.02 高的人：牛肩背约到成人肩头，比原先的 1.4 倍高度收敛。
  root.scale.setScalar(0.8);
  return root;
}

/** 绵羊：一圈蓬松的羊毛团、浅脸、垂耳、细腿。 */
export function createSheepModel() {
  const root = new T.Group();
  root.name = "绵羊";
  const body = group(root);
  const wool = "#efe4ce",
    shade = "#d8c9ac",
    face = "#8d7866",
    dark = "#4e4036";
  add(body, sphere, wool, [0, 0.45, -0.03], [0.27, 0.25, 0.39]);
  for (const [x, y, z, s, c] of [
    [0, 0.63, -0.19, 0.16, shade],
    [0.115, 0.65, -0.06, 0.145, wool],
    [-0.115, 0.65, -0.06, 0.145, wool],
    [0, 0.665, 0.07, 0.15, wool],
    [0.19, 0.51, 0.02, 0.13, wool],
    [-0.19, 0.51, 0.02, 0.13, wool],
    [0.13, 0.46, -0.25, 0.15, shade],
    [-0.13, 0.46, -0.25, 0.15, shade],
  ])
    add(body, sphere, c, [x, y, z], [s, s * 0.95, s]);
  const head = group(body, 0, 0.6, 0.33);
  add(head, sphere, face, [0, 0.045, 0.08], [0.13, 0.145, 0.15]);
  add(head, sphere, wool, [0, 0.145, 0.015], [0.135, 0.12, 0.13]);
  add(head, sphere, shade, [0, -0.04, 0.19], [0.077, 0.07, 0.075]);
  add(head, sphere, "#bb8e84", [0, -0.006, 0.257], [0.028, 0.022, 0.018]);
  for (const side of [-1, 1]) {
    add(
      head,
      sphere,
      "#211a17",
      [side * 0.075, 0.077, 0.17],
      [0.022, 0.027, 0.022],
    );
    add(
      head,
      sphere,
      shade,
      [side * 0.151, 0.035, 0.04],
      [0.08, 0.045, 0.115],
      [0, 0, side * 0.48],
    );
  }
  const sw = legs(
    body,
    [
      [-0.125, 0.21],
      [0.125, 0.21],
      [-0.125, -0.23],
      [0.125, -0.23],
    ],
    {
      pivotY: 0.29,
      length: 0.245,
      radius: 0.038,
      coat: dark,
      hoofColor: "#342a25",
      hoof: [0.05, 0.035, 0.065],
    },
  );
  const tail = group(body, 0, 0.48, -0.37);
  add(tail, sphere, wool, [0, 0.015, -0.055], [0.105, 0.1, 0.1]);
  root.userData.parts = {
    body,
    head,
    legs: sw,
    tail,
    swing: 0.22,
    headBob: 0.025,
  };
  return root;
}

/** 赶集的灰驴：长耳、背上的布鞍与一对货筐。 */
export function createDonkeyModel() {
  const root = new T.Group();
  root.name = "灰驴";
  const body = group(root);
  const coat = "#8f887a",
    light = "#d4c8b0",
    dark = "#50473e",
    hoofColor = "#302722";
  add(body, sphere, coat, [0, 0.69, -0.01], [0.25, 0.235, 0.49]);
  add(body, sphere, light, [0, 0.59, 0.1], [0.2, 0.13, 0.35]);
  add(body, sphere, coat, [0, 0.855, 0.3], [0.17, 0.23, 0.19], [-0.32, 0, 0]);
  const head = group(body, 0, 0.985, 0.42);
  add(head, sphere, coat, [0, 0.04, 0.13], [0.145, 0.15, 0.2]);
  add(head, sphere, light, [0, -0.045, 0.306], [0.105, 0.09, 0.13]);
  add(head, sphere, "#382b25", [0, -0.022, 0.425], [0.058, 0.04, 0.032]);
  for (const side of [-1, 1]) {
    add(
      head,
      sphere,
      "#1e1917",
      [side * 0.096, 0.098, 0.24],
      [0.024, 0.027, 0.025],
    );
    add(
      head,
      cone,
      dark,
      [side * 0.102, 0.275, 0.025],
      [0.06, 0.3, 0.054],
      [0.1, 0, -side * 0.12],
    );
    add(
      head,
      sphere,
      "#c8aa9b",
      [side * 0.105, 0.266, 0.065],
      [0.031, 0.17, 0.025],
      [0.1, 0, -side * 0.12],
    );
  }
  for (let i = 0; i < 4; i++)
    add(
      body,
      sphere,
      dark,
      [0, 1.025 - i * 0.035, 0.255 + i * 0.055],
      [0.05, 0.07, 0.055],
    );

  // 货鞍：暖褐色垫布、靛蓝卷毯、左右竹筐。
  add(body, sphere, "#803b2e", [0, 0.889, -0.09], [0.283, 0.07, 0.28]);
  add(
    body,
    cylinder,
    "#365b59",
    [0, 0.979, -0.15],
    [0.105, 0.55, 0.105],
    [0, 0, Math.PI / 2],
  );
  for (const side of [-1, 1]) {
    add(
      body,
      sphere,
      "#c79b5d",
      [side * 0.312, 0.76, -0.05],
      [0.105, 0.235, 0.26],
    );
    add(
      body,
      sphere,
      "#a6753c",
      [side * 0.348, 0.89, -0.05],
      [0.083, 0.042, 0.22],
    );
    add(
      body,
      cylinder,
      "#604b3c",
      [side * 0.29, 0.9, 0.2],
      [0.025, 0.3, 0.025],
      [0.6, 0, 0],
    );
  }
  const sw = legs(
    body,
    [
      [-0.15, 0.27],
      [0.15, 0.27],
      [-0.15, -0.27],
      [0.15, -0.27],
    ],
    {
      pivotY: 0.44,
      length: 0.36,
      radius: 0.053,
      coat,
      hoofColor,
      hoof: [0.067, 0.05, 0.085],
    },
  );
  const tail = group(body, 0, 0.79, -0.47);
  add(
    tail,
    cylinder,
    coat,
    [0, -0.21, -0.045],
    [0.031, 0.42, 0.031],
    [0.2, 0, 0],
  );
  add(tail, sphere, dark, [0, -0.435, -0.09], [0.064, 0.085, 0.06]);
  root.userData.parts = {
    body,
    head,
    legs: sw,
    tail,
    swing: 0.3,
    headBob: 0.04,
  };
  root.scale.setScalar(0.8);
  return root;
}

/** 供客人骑乘的枣红马：长颈、黑鬃、鞍毯与鞍座。 */
export function createHorseModel() {
  const root = new T.Group();
  root.name = "枣红马";
  const body = group(root);
  const coat = "#8d593b",
    light = "#bd845d",
    dark = "#3e2a21",
    saddle = "#71372e",
    blanket = "#2e5a57",
    gold = "#d2a148";
  add(body, sphere, coat, [0, 0.88, 0], [0.3, 0.29, 0.58]);
  add(body, sphere, coat, [0, 0.91, -0.24], [0.285, 0.265, 0.32]);
  add(body, sphere, light, [0, 0.64, 0.06], [0.215, 0.14, 0.4]);
  add(body, sphere, coat, [0, 0.92, 0.33], [0.255, 0.31, 0.27]);
  add(body, sphere, coat, [0, 1.12, 0.4], [0.2, 0.35, 0.22], [-0.36, 0, 0]);
  const head = group(body, 0, 1.31, 0.51);
  add(head, sphere, coat, [0, 0.055, 0.135], [0.13, 0.16, 0.23]);
  add(head, sphere, light, [0, -0.035, 0.3], [0.095, 0.08, 0.13]);
  add(head, sphere, "#352723", [0, -0.015, 0.417], [0.055, 0.036, 0.03]);
  for (const side of [-1, 1]) {
    add(
      head,
      sphere,
      "#1c1715",
      [side * 0.086, 0.115, 0.228],
      [0.023, 0.028, 0.025],
    );
    add(
      head,
      cone,
      coat,
      [side * 0.066, 0.237, 0.015],
      [0.048, 0.165, 0.046],
      [0, 0, -side * 0.12],
    );
    add(
      head,
      sphere,
      light,
      [side * 0.105, -0.015, 0.332],
      [0.058, 0.075, 0.067],
    );
  }
  for (let i = 0; i < 5; i++)
    add(
      body,
      sphere,
      dark,
      [0, 1.35 - i * 0.092, 0.19 + i * 0.06],
      [0.055, 0.115, 0.085],
    );
  add(head, sphere, dark, [0, 0.215, 0.07], [0.08, 0.075, 0.075]);
  // 额前几绺黑鬃与鼻梁上的皮络。
  for (const x of [-0.055, 0, 0.055])
    add(
      head,
      sphere,
      dark,
      [x, 0.185, 0.165],
      [0.037, 0.07, 0.055],
      [0.2, 0, x * 2.6],
    );
  add(head, hoop, dark, [0, -0.015, 0.288], [0.118, 0.105, 0.12], [0, 0, 0]);
  for (const side of [-1, 1])
    add(head, sphere, gold, [side * 0.119, 0.0, 0.295], [0.026, 0.026, 0.022]);

  // 鞍毯、皮鞍、鞍桥与铜钉。
  add(body, sphere, blanket, [0, 1.075, -0.07], [0.315, 0.072, 0.31]);
  add(body, sphere, saddle, [0, 1.12, -0.07], [0.245, 0.085, 0.25]);
  add(body, sphere, saddle, [0, 1.178, 0.105], [0.075, 0.07, 0.06]);
  add(body, sphere, gold, [0, 1.19, 0.143], [0.034, 0.034, 0.026]);
  for (const side of [-1, 1])
    add(body, sphere, gold, [side * 0.247, 1.1, -0.02], [0.03, 0.03, 0.03]);
  // 垂在腹侧的鞍带和踏马镫的皮带。
  add(body, box, dark, [0.275, 0.95, -0.04], [0.04, 0.34, 0.085]);
  add(body, sphere, gold, [0.3, 0.78, -0.04], [0.06, 0.035, 0.075]);

  const sw = legs(
    body,
    [
      [-0.19, 0.34],
      [0.19, 0.34],
      [-0.19, -0.34],
      [0.19, -0.34],
    ],
    {
      pivotY: 0.64,
      length: 0.58,
      radius: 0.061,
      coat,
      hoofColor: "#2e2520",
      hoof: [0.081, 0.06, 0.095],
    },
  );
  const tail = group(body, 0, 1.0, -0.55);
  const tailCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0, -0.16, -0.13),
    new T.Vector3(0, -0.42, -0.2),
    new T.Vector3(0, -0.6, -0.12),
  ]);
  add(
    tail,
    new T.TubeGeometry(tailCurve, 10, 0.052, 5, false),
    dark,
    [0, 0, 0],
    [1, 1, 1],
  );
  root.userData.parts = {
    body,
    head,
    legs: sw,
    tail,
    swing: 0.36,
    headBob: 0.055,
  };
  // 马保留长腿高颈的修长比例；整体收到约 1.4 高，骑手总高约 1.75。
  root.scale.setScalar(0.86);
  return root;
}

/** 按动物类别行走摆腿、点头、摆尾，与村中 NPC 的步态分层使用。 */
export function animateLivestock(model, stride, moving, time, phase = 0) {
  const { body, head, legs, tail, swing, headBob, graze } =
    model.userData.parts;
  for (let i = 0; i < legs.length; i++) {
    legs[i].rotation.x =
      Math.sin(stride + (i === 0 || i === 3 ? 0 : Math.PI)) * swing * moving;
  }
  body.position.y =
    Math.abs(Math.sin(stride)) * 0.022 * moving +
    Math.sin(time * 1.15 + phase) * 0.005 * (1 - moving);
  // 迈步时躯干轻轻侧摆、前肩起伏；牛站着时偶尔低头嗅地。
  body.rotation.z = Math.sin(stride) * 0.014 * moving;
  body.rotation.x = Math.sin(stride * 2 + phase) * 0.006 * moving;
  const sniff = graze
    ? Math.max(0, Math.sin(time * 0.34 + phase)) ** 8 * (1 - moving)
    : 0;
  head.rotation.x =
    Math.sin(time * 1.25 + phase) * 0.028 +
    Math.sin(stride * 2 + phase) * headBob * moving +
    sniff * 0.2;
  head.rotation.y = Math.sin(time * 0.62 + phase) * 0.055;
  tail.rotation.z = Math.sin(time * 2.05 + phase) * 0.34;
  tail.rotation.x = Math.sin(time * 1.17 + phase) * 0.1;
}
