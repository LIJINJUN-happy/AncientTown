import { fitInterior } from "./interior-layout.js";
import * as T from "three";
import { resident } from "./villagers.js";
import { indoorActor } from "./interior-actors.js";

// 其余可进入的五家特色店铺。每间房沿用回春药铺的敞开式内堂尺度与 /interior 页，
// 但家具、色板、店员与手头活不同；所有布置都用 Three 几何 + CanvasTexture。
const FONT = 'KaiTi, STKaiti, "Noto Serif SC", "Microsoft YaHei", serif';

function canvasTexture(width, height, draw) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function signTexture(text, options = {}) {
  const {
    width = 1024,
    height = 256,
    background = "#234b43",
    foreground = "#f1d18b",
    border = "#b58b50",
    fontSize = 150,
    vertical = false,
    seal = false,
    sealText = "云溪",
  } = options;
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, width - 52, height - 52);
    ctx.fillStyle = foreground;
    ctx.font = `bold ${fontSize}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const chars = [...text];
    if (vertical) {
      const gap = (height - 70) / chars.length;
      chars.forEach((ch, i) =>
        ctx.fillText(ch, width / 2, 35 + gap * (i + 0.5)),
      );
    } else {
      const gap = (width - 70) / chars.length;
      chars.forEach((ch, i) =>
        ctx.fillText(ch, 35 + gap * (i + 0.5), height * 0.52),
      );
    }
    if (seal) {
      ctx.fillStyle = "#a7472f";
      ctx.fillRect(width - 118, height - 112, 60, 60);
      ctx.fillStyle = "#f7e4b8";
      ctx.font = `bold 32px ${FONT}`;
      ctx.fillText(sealText, width - 88, height - 82);
    }
  });
}

function rugTexture(tint = "#754333", petals = 0) {
  return canvasTexture(640, 320, (ctx) => {
    const w = 640,
      h = 320;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#d1a56c";
    ctx.lineWidth = 15;
    ctx.strokeRect(15, 15, w - 30, h - 30);
    ctx.strokeStyle = "#31524a";
    ctx.lineWidth = 10;
    ctx.strokeRect(38, 38, w - 76, h - 76);
    ctx.strokeStyle = "#c9a26d";
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, w - 112, h - 112);

    if (petals) {
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = "#ecd195";
      ctx.lineWidth = 5;
      for (let i = 0; i < petals; i++) {
        ctx.rotate((2 * Math.PI) / petals);
        ctx.beginPath();
        ctx.ellipse(0, 48, 21, 47, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const x of [-190, 190]) {
        ctx.beginPath();
        ctx.arc(x, 0, 43, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = "#244c45";
    ctx.beginPath();
    ctx.moveTo(w / 2, 95);
    ctx.lineTo(w / 2 + 104, h / 2);
    ctx.lineTo(w / 2, h - 95);
    ctx.lineTo(w / 2 - 104, h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d6ac72";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, 146);
    ctx.lineTo(w / 2 + 42, h / 2);
    ctx.lineTo(w / 2, h - 146);
    ctx.lineTo(w / 2 - 42, h / 2);
    ctx.closePath();
    ctx.fillStyle = "#b06e42";
    ctx.fill();
  });
}

const mat = (color, extra = {}) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.86,
    flatShading: true,
    ...extra,
  });

const unitBox = new T.BoxGeometry(1, 1, 1);

function addBox(parent, material, w, h, d, x, y, z, options = {}) {
  const mesh = new T.Mesh(unitBox, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = options.shadow ?? true;
  mesh.receiveShadow = options.receive ?? true;
  if (options.name) mesh.name = options.name;
  parent.add(mesh);
  return mesh;
}

function addPlane(parent, material, w, h, x, y, z, rotation = 0) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.z = rotation;
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, material, x, y, z, rx, ry, rz, castShadow = true) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 10, 7), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  parent.add(mesh);
  return mesh;
}

function themePalette(c) {
  return {
    plaster: mat(c.plaster),
    plasterShade: mat(c.plasterShade ?? c.plaster),
    wood: mat(c.wood),
    woodDark: mat(c.woodDark),
    woodLight: mat(c.woodLight ?? c.wood),
    woodPale: mat(c.woodPale ?? c.woodLight ?? c.wood),
    floor: mat(c.floor, { roughness: 0.78 }),
    floorAlt: mat(c.floorAlt ?? c.floor, { roughness: 0.78 }),
    floorDark: mat(c.floorDark ?? c.woodDark),
    paper: mat(c.paper ?? 0xe9d8ad),
    paperLight: mat(c.paperLight ?? 0xf4e6c5),
    ink: mat(0x2e3934),
    brass: mat(c.brass ?? 0xc09245, { metalness: 0.28, roughness: 0.5 }),
    gold: mat(c.gold ?? 0xe3b957, { metalness: 0.25, roughness: 0.48 }),
    red: mat(c.red ?? 0xa74731),
    redDark: mat(c.redDark ?? 0x753226),
    green: mat(c.green ?? 0x3f6453),
    greenLight: mat(c.greenLight ?? 0x648267),
    greenDark: mat(c.greenDark ?? 0x2c4e46),
    ceramic: mat(0xd8d0bb, { roughness: 0.65 }),
    celadon: mat(c.celadon ?? 0x8aaea1, { roughness: 0.58 }),
    jarBlue: mat(c.jarBlue ?? 0x466c7e, { roughness: 0.62 }),
    jarBrown: mat(c.jarBrown ?? 0x806046, { roughness: 0.74 }),
    egg: mat(c.egg ?? 0xd7c194),
  };
}

function buildRoom(id, name, p, options = {}) {
  const scene = new T.Scene();
  scene.background = new T.Color(options.background ?? 0xf0e3c8);
  scene.name = `${name} · 内堂`;
  const camera = new T.OrthographicCamera(-8.8, 8.8, 5.8, -5.8, 0.1, 100);
  camera.position.set(8.2, 9.2, 13.4);
  camera.lookAt(0, 1.75, -0.4);
  camera.updateMatrixWorld();

  scene.add(new T.HemisphereLight(0xfff4df, 0x584335, 1.55));
  const sun = new T.DirectionalLight(0xffe7c2, 2.15);
  sun.position.set(-6.5, 11, 9.5);
  sun.target.position.set(0, 1.2, -0.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 0.5,
    far: 35,
  });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  const room = new T.Group();
  room.name = `${name} · 室内`;
  room.userData.interior = id;
  scene.add(room);

  addBox(room, p.floorDark, 15.5, 0.17, 10.8, 0, -0.085, -0.1, {
    shadow: false,
  });
  for (let i = 0; i < 15; i++) {
    const z = -4.86 + i * 0.68;
    addBox(
      room,
      i % 3 === 1 ? p.floorAlt : p.floor,
      14.88,
      0.045,
      0.64,
      0,
      0.017,
      z,
      { shadow: false },
    );
  }
  addBox(room, p.woodDark, 15.3, 0.25, 0.26, 0, 0.12, -5.12);
  addBox(room, p.plaster, 15.5, 4.45, 0.3, 0, 2.225, -5.36);
  addBox(room, p.wood, 15.3, 1.08, 0.12, 0, 0.62, -5.18);
  addBox(room, p.woodLight, 15.3, 0.09, 0.16, 0, 1.19, -5.14);
  addBox(room, p.woodDark, 15.3, 0.1, 0.15, 0, 0.09, -5.14);
  for (const x of [-7.48, -1.3, 5.25, 7.48])
    addBox(room, p.woodDark, 0.17, 4.45, 0.16, x, 2.225, -5.19);
  addBox(room, p.woodDark, 15.5, 0.19, 0.3, 0, 4.45, -5.18);
  fitInterior(room, p, id);
  addBox(room, p.wood, 0.29, 0.42, 10.5, 7.62, 0.21, -0.1);
  addBox(room, p.woodLight, 0.33, 0.08, 10.5, 7.62, 0.46, -0.1);
  addBox(room, p.woodDark, 0.17, 4.45, 0.16, 7.48, 2.225, -5.2);
  addBox(room, p.woodDark, 15.1, 0.02, 0.055, 0, 0.052, 4.97, {
    shadow: false,
  }).name = "门槛压条";

  if (options.rug !== false) {
    const map = rugTexture();
    const rugMaterial = new T.MeshStandardMaterial({
      map,
      color: map ? (options.rugColor ?? 0xffffff) : 0x754333,
      roughness: 0.96,
    });
    addBox(room, rugMaterial, 5.3, 0.022, 2.62, 0.95, 0.053, 3.12, {
      shadow: false,
    });
  }
  return { scene, camera, room };
}

function addSign(room, text, options = {}) {
  const {
    x = 3.05,
    y = 3.62,
    z = -5.025,
    w = 4.4,
    h = 1.06,
    background = "#234b43",
    foreground = "#f1d18b",
    border = "#b58b50",
    fontSize = 150,
    seal = false,
    sealText = "云溪",
  } = options;
  const map = signTexture(text, {
    background,
    foreground,
    border,
    fontSize,
    seal,
    sealText,
  });
  const material = new T.MeshStandardMaterial({
    map,
    color: map ? 0xffffff : background,
    roughness: 0.8,
  });
  return addPlane(room, material, w, h, x, y, z);
}

function addHangingLamp(room, p, x, y, z, scale = 1, color = 0xffbd75) {
  const lantern = new T.Group();
  lantern.name = "纸灯";
  lantern.position.set(x, y, z);
  const cord = new T.Mesh(
    new T.CylinderGeometry(0.012, 0.012, 0.85, 5),
    p.woodDark,
  );
  cord.position.y = 1.22;
  lantern.add(cord);
  const shade = new T.Mesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial({
      color: 0xf0be71,
      emissive: 0x9d5624,
      emissiveIntensity: 0.7,
      roughness: 0.8,
    }),
  );
  shade.scale.set(0.26 * scale, 0.33 * scale, 0.26 * scale);
  shade.position.y = 0.78;
  lantern.add(shade);
  for (const lift of [-0.185, 0, 0.185]) {
    const radius = 0.265 * Math.sqrt(1 - (lift / 0.33) ** 2);
    const rib = new T.Mesh(
      new T.TorusGeometry(radius * scale, 0.011 * scale, 4, 16),
      p.brass,
    );
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.78 + lift * scale;
    lantern.add(rib);
  }
  for (const yOff of [0.78 - 0.33 * scale, 0.78 + 0.33 * scale]) {
    const cap = new T.Mesh(
      new T.CylinderGeometry(0.11 * scale, 0.14 * scale, 0.075, 8),
      p.woodDark,
    );
    cap.position.y = yOff;
    lantern.add(cap);
  }
  const drop = 0.78 - 0.33 * scale;
  addBox(
    lantern,
    p.red,
    0.032,
    0.26 * scale,
    0.032,
    0,
    drop - 0.13 * scale,
    0,
    { shadow: false },
  );
  addSphere(
    lantern,
    p.gold,
    0,
    drop - 0.255 * scale,
    0,
    0.042,
    0.058,
    0.042,
    false,
  );
  const light = new T.PointLight(color, 1.55 * scale, 8, 2);
  light.position.y = 0.78;
  lantern.add(light);
  room.add(lantern);
  return lantern;
}

function addShopCounter(room, p, options = {}) {
  const {
    x = 1.8,
    z = 1.9,
    w = 4.4,
    d = 1.02,
    plaque = "",
    plaqueColors = {},
  } = options;
  const counter = new T.Group();
  counter.name = "柜台";
  counter.userData.kind = "counter";
  room.add(counter);
  addBox(counter, p.woodDark, w, 0.86, d, x, 0.5, z);
  addBox(counter, p.wood, w + 0.26, 0.14, d + 0.25, x, 0.955, z);
  addBox(counter, p.woodLight, w + 0.32, 0.06, d + 0.3, x, 1.045, z);
  addBox(counter, p.woodDark, w + 0.14, 0.1, d + 0.06, x, 0.16, z);
  const panels = 3;
  for (let i = 0; i < panels; i++) {
    const px = x - w / 2 + ((i + 0.5) * w) / panels;
    addBox(
      counter,
      p.wood,
      w / panels - 0.16,
      0.54,
      0.065,
      px,
      0.49,
      z + d / 2 + 0.005,
    );
    addBox(
      counter,
      p.woodLight,
      w / panels - 0.36,
      0.38,
      0.045,
      px,
      0.49,
      z + d / 2 + 0.045,
    );
  }
  addBox(counter, p.brass, w + 0.2, 0.036, 0.07, x, 0.865, z + d / 2 + 0.12, {
    shadow: false,
  });
  if (plaque) {
    const map = signTexture(plaque, {
      width: 512,
      height: 176,
      fontSize: 94,
      background: plaqueColors.background ?? "#2d4d43",
      foreground: plaqueColors.foreground ?? "#e9cb86",
    });
    const material = new T.MeshStandardMaterial({
      map,
      color: map ? 0xffffff : (plaqueColors.background ?? 0x2d4d43),
      roughness: 0.85,
    });
    addPlane(counter, material, 1.25, 0.43, x, 0.48, z + d / 2 + 0.09);
  }
  return counter;
}

function makeActorsUpdate(actors) {
  let last;
  return (time, talking = false) => {
    const dt = last === undefined ? 0 : Math.max(0, Math.min(0.1, time - last));
    last = time;
    for (const actor of actors) actor.update(dt, time, talking);
  };
}

function addResident(scene, kind, { name, role, scale = 0.9 }) {
  const model = resident(kind);
  model.name = name;
  model.userData.role = role;
  model.scale.setScalar(scale);
  scene.add(model);
  return model;
}

/* ------------------------------------------------------------------ 铁匠铺 */
export function buildSmithyInterior() {
  const p = themePalette({
    plaster: 0xd0bea0,
    wood: 0x694732,
    woodDark: 0x33241d,
    woodLight: 0x9b6d45,
    woodPale: 0xb58258,
    floor: 0x695947,
    floorAlt: 0x72614d,
    floorDark: 0x3d3027,
    green: 0x3e534a,
    red: 0xa04a2e,
    redDark: 0x6d3021,
    gold: 0xc99a4d,
  });
  const { scene, camera, room } = buildRoom("smith", "铁匠铺", p, {
    background: 0xe8dcc5,
    rugColor: 0xb7a998,
  });
  addSign(room, "铁匠铺", {
    background: "#24343b",
    foreground: "#f2d38c",
    fontSize: 158,
    seal: true,
  });

  // 炉灶：砖石炉身、炉口火光、烟罩。
  const brick = mat(0x6b5b4d);
  const brickDark = mat(0x42362d);
  const iron = mat(0x46535a, { metalness: 0.42, roughness: 0.45 });
  const fire = new T.MeshStandardMaterial({
    color: 0xf07a2c,
    emissive: 0xff5512,
    emissiveIntensity: 1.25,
    roughness: 0.78,
    flatShading: true,
  });
  addBox(room, brick, 4.0, 2.25, 1.15, -4.0, 1.13, -4.28);
  addBox(room, brickDark, 3.58, 0.28, 1.38, -4.0, 2.44, -4.22);
  addBox(room, brickDark, 3.25, 0.78, 1.1, -4.0, 2.95, -4.31);
  addBox(room, brickDark, 1.9, 0.84, 0.65, -4.0, 3.55, -4.51);
  addBox(room, mat(0x1f1b19), 1.8, 1.18, 0.12, -4.0, 0.98, -3.69);
  addBox(room, fire, 1.22, 0.63, 0.1, -4.0, 0.61, -3.62);
  addBox(room, brickDark, 2.1, 0.2, 0.25, -4.0, 1.6, -3.59);
  const emberGeo = new T.SphereGeometry(1, 6, 4);
  for (const [x, y, z, s] of [
    [-4.35, 0.3, -3.55, 0.15],
    [-4.02, 0.22, -3.5, 0.12],
    [-3.67, 0.31, -3.54, 0.14],
  ]) {
    const ember = new T.Mesh(emberGeo, fire);
    ember.position.set(x, y, z);
    ember.scale.setScalar(s);
    room.add(ember);
  }
  const fireLight = new T.PointLight(0xff7833, 1.6, 7, 2);
  fireLight.position.set(-3.8, 1.15, -2.8);
  room.add(fireLight);

  // 煤堆、风箱与水槽。
  const coal = mat(0x292927, { roughness: 0.98 });
  for (let i = 0; i < 11; i++) {
    addSphere(
      room,
      coal,
      -6.05 + Math.sin(i * 2.4) * 0.47,
      0.11 + (i % 3) * 0.075,
      -3.28 + Math.cos(i * 1.8) * 0.32,
      0.16 + (i % 3) * 0.022,
      0.12,
      0.15,
    );
  }
  addBox(room, p.woodDark, 1.2, 0.22, 0.85, -6.05, 0.09, -3.25);
  // 风箱。
  const bellows = new T.Group();
  bellows.name = "风箱";
  bellows.position.set(-2.35, 0.05, -2.88);
  addBox(bellows, p.woodDark, 0.95, 0.34, 0.46, 0, 0.27, 0);
  addBox(bellows, p.woodLight, 0.82, 0.22, 0.5, 0, 0.55, 0);
  addBox(bellows, p.wood, 0.13, 0.13, 0.8, -0.52, 0.53, 0.15);
  addBox(bellows, p.ink, 0.12, 0.12, 0.35, -0.93, 0.53, 0.3);
  room.add(bellows);
  // 水槽。
  addBox(room, p.woodDark, 1.55, 0.64, 0.9, 2.75, 0.32, -3.2);
  addBox(
    room,
    new T.MeshBasicMaterial({ color: 0x5d8790 }),
    1.32,
    0.035,
    0.68,
    2.75,
    0.655,
    -3.2,
    { shadow: false, receive: false },
  );

  // 铁砧与树墩。
  const anvil = new T.Group();
  anvil.name = "铁砧";
  anvil.position.set(-1.95, 0.035, -0.95);
  const stump = new T.Mesh(
    new T.CylinderGeometry(0.43, 0.48, 0.56, 10),
    p.woodDark,
  );
  stump.position.y = 0.28;
  stump.castShadow = true;
  anvil.add(stump);
  addBox(anvil, iron, 0.88, 0.17, 0.46, 0, 0.62, 0);
  addBox(anvil, iron, 0.88, 0.2, 0.36, 0, 0.74, 0);
  addBox(anvil, iron, 0.52, 0.26, 0.3, 0, 0.5, 0);
  addBox(anvil, iron, 0.17, 0.26, 0.38, 0.48, 0.74, 0);
  const horn = new T.Mesh(new T.ConeGeometry(0.15, 0.58, 6), iron);
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(-0.67, 0.75, 0);
  horn.castShadow = true;
  anvil.add(horn);
  room.add(anvil);

  // 工具墙：挂锤、钳、镰与铁器。
  addBox(room, p.woodDark, 4.15, 1.55, 0.1, 3.3, 1.95, -5.08);
  for (const x of [1.45, 2.45, 3.45, 4.45, 5.15]) {
    addBox(room, p.woodLight, 0.045, 1.48, 0.05, x, 1.95, -5.0, {
      shadow: false,
    });
  }
  for (const [x, kind] of [
    [1.75, "hammer"],
    [2.72, "hammer"],
    [3.68, "tongs"],
    [4.7, "sickle"],
  ]) {
    if (kind === "hammer") {
      addBox(room, p.woodLight, 0.075, 0.82, 0.075, x, 1.83, -4.94);
      addBox(room, iron, 0.33, 0.15, 0.11, x, 2.2, -4.92);
    } else if (kind === "tongs") {
      addBox(room, iron, 0.055, 0.9, 0.055, x - 0.045, 1.88, -4.94);
      addBox(room, iron, 0.055, 0.9, 0.055, x + 0.045, 1.88, -4.94);
      addBox(room, iron, 0.18, 0.06, 0.06, x, 2.32, -4.94);
    } else {
      addBox(room, p.woodDark, 0.07, 0.84, 0.07, x, 1.87, -4.94);
      const blade = new T.Mesh(
        new T.TorusGeometry(0.3, 0.045, 5, 10, Math.PI * 1.15),
        iron,
      );
      blade.position.set(x - 0.12, 2.34, -4.93);
      blade.rotation.z = 0.5;
      blade.castShadow = true;
      room.add(blade);
    }
  }
  for (const x of [1.6, 2.95, 4.2]) {
    const pot = addSphere(room, iron, x, 1.25, -4.74, 0.25, 0.12, 0.21);
    pot.name = "铁锅";
    addBox(room, iron, 0.07, 0.45, 0.07, x, 1.45, -4.74);
  }
  addBox(room, p.woodDark, 1.55, 0.65, 0.75, 5.86, 0.33, -3.22);
  for (let i = 0; i < 3; i++) {
    addBox(room, p.woodLight, 1.1, 0.25, 0.42, 5.86, 0.82 + i * 0.29, -3.22);
    addBox(room, iron, 0.75, 0.09, 0.17, 5.86, 0.98 + i * 0.29, -3.22, {
      shadow: false,
    });
  }
  addHangingLamp(room, p, 3.8, 3.42, -1.3, 0.84);
  addHangingLamp(room, p, -1.0, 3.52, -2.9, 0.8);

  const smith = addResident(scene, 2, {
    name: "铁山",
    role: "铁匠",
    scale: 0.96,
  });
  const smithActor = indoorActor({
    model: smith,
    name: "铁山",
    role: "铁匠",
    primary: true,
    seed: 21,
    nodes: [{ x: -1.95, z: -1.62, face: 0.1, work: "hammer" }],
  });
  const apprenticeModel = addResident(scene, 8, {
    name: "阿炭",
    role: "学徒",
    scale: 0.8,
  });
  const apprentice = indoorActor({
    model: apprenticeModel,
    name: "阿炭",
    role: "学徒",
    seed: 22,
    start: 0,
    speed: 0.5,
    firstDelay: 1.8,
    nodes: [
      { x: -5.68, z: -2.85, face: 2.7, work: "stoke", dwell: 3.5 },
      { x: -4.45, z: -2.35, face: Math.PI, work: "stoke", dwell: 3.3 },
      { x: -3.0, z: -1.85, face: 2.4, work: "fan", dwell: 3.4 },
      { x: 2.58, z: -2.5, face: Math.PI, work: "polish", dwell: 3.3 },
      { x: 4.7, z: 3.12, face: 0.4, work: "sweep", dwell: 3.6 },
      { x: -3.82, z: 3.12, face: -0.7, work: "arrange", dwell: 3.4 },
    ],
  });
  const actors = [smithActor, apprentice];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 丰年米铺 */
export function buildGrainShopInterior() {
  const p = themePalette({
    plaster: 0xe9d8b6,
    wood: 0x8a5b36,
    woodDark: 0x4c3424,
    woodLight: 0xb7814e,
    woodPale: 0xd1a36d,
    floor: 0x987148,
    floorAlt: 0xa47b50,
    floorDark: 0x654a31,
    green: 0x4e6651,
    red: 0xa4482f,
    gold: 0xdcb154,
  });
  const { scene, camera, room } = buildRoom("grainShop", "丰年米铺", p, {
    background: 0xf1e5c8,
    rugColor: 0xd7bc87,
  });
  addSign(room, "丰年米铺", {
    background: "#3c4a2c",
    foreground: "#f5d794",
    border: "#c39a56",
    fontSize: 152,
    seal: true,
  });
  const grain = mat(0xe2c273, { roughness: 0.98 });
  const grainLight = mat(0xeed48d, { roughness: 0.98 });
  const grainBrown = mat(0xcfa966, { roughness: 0.98 });

  // 三只敞口粮囤，冒出冒尖的新米。
  function addBin(x, radius, top, label) {
    const bin = new T.Group();
    bin.name = label;
    const body = new T.Mesh(
      new T.CylinderGeometry(radius * 0.92, radius, top, 14),
      p.wood,
    );
    body.position.set(x, top / 2 + 0.04, -4.07);
    body.castShadow = true;
    body.receiveShadow = true;
    bin.add(body);
    const rim = new T.Mesh(
      new T.TorusGeometry(radius * 0.92, 0.05, 5, 16),
      p.woodLight,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, top + 0.04, -4.07);
    bin.add(rim);
    for (let i = 0; i < 3; i++) {
      addSphere(
        bin,
        i % 2 ? grain : grainLight,
        x + (i - 1) * radius * 0.27,
        top + 0.06 + (i === 1 ? 0.05 : 0),
        -4.07 + (i === 1 ? -0.04 : 0.05),
        radius * (0.48 - Math.abs(i - 1) * 0.03),
        0.24,
        radius * 0.39,
      );
    }
    for (const dx of [-radius * 0.45, radius * 0.45]) {
      addBox(
        bin,
        p.woodDark,
        0.055,
        top + 0.05,
        0.055,
        x + dx,
        (top + 0.05) / 2 + 0.04,
        -4.07 + radius * 0.9,
        { shadow: false },
      );
    }
    const labelMap = signTexture(label, {
      width: 256,
      height: 128,
      fontSize: 70,
      background: "#f3e5bf",
      foreground: "#4c3d26",
      border: "#a88750",
    });
    const labelMat = new T.MeshStandardMaterial({
      map: labelMap,
      color: labelMap ? 0xffffff : 0xf3e5bf,
      roughness: 0.9,
    });
    addPlane(bin, labelMat, 0.58, 0.29, x, top - 0.38, -4.07 + radius + 0.045);
    room.add(bin);
  }
  addBin(-5.52, 0.74, 1.08, "新米");
  addBin(-3.98, 0.81, 1.2, "粳米");
  addBin(-2.32, 0.71, 1.02, "糯米");

  // 左边几只扎口的米袋。
  const sackGeo = new T.SphereGeometry(1, 10, 7);
  const sackColors = [mat(0xc4a772), mat(0xd0b47f), mat(0xb99a65)];
  for (const [x, z, y, rx, ry, rz, colorIndex] of [
    [-6.35, 2.3, 0.27, 0.39, 0.28, 0.32, 0],
    [-5.72, 2.65, 0.25, 0.37, 0.25, 0.32, 1],
    [-6.76, 2.87, 0.22, 0.34, 0.23, 0.29, 2],
    [-6.12, 2.18, 0.2, 0.3, 0.22, 0.27, 2],
  ]) {
    const sack = new T.Mesh(sackGeo, sackColors[colorIndex]);
    sack.position.set(x, y, z);
    sack.scale.set(rx, ry, rz);
    sack.castShadow = true;
    room.add(sack);
    addBox(room, p.woodDark, 0.12, 0.06, 0.12, x, y + ry + 0.02, z);
    addBox(room, p.paperLight, 0.19, 0.13, 0.018, x, y + 0.02, z + rz + 0.005, {
      shadow: false,
    });
  }

  const counter = addShopCounter(room, p, {
    x: 1.8,
    z: 1.9,
    w: 4.4,
    d: 1.02,
    plaque: "新米开仓",
    plaqueColors: { background: "#3d4d30", foreground: "#ebd08e" },
  });

  // 米斗：大木斗里盛着新米。
  const bucket = new T.Group();
  bucket.name = "米斗";
  bucket.position.set(0.02, 1.075, 1.8);
  const bucketBody = new T.Mesh(
    new T.CylinderGeometry(0.27, 0.23, 0.28, 12, 1, true),
    p.wood,
  );
  bucketBody.material = p.wood.clone();
  bucketBody.material.side = T.DoubleSide;
  bucketBody.position.y = 0.14;
  bucketBody.castShadow = true;
  bucket.add(bucketBody);
  const bucketInside = new T.Mesh(
    new T.ConeGeometry(0.255, 0.16, 12),
    grainLight,
  );
  bucketInside.position.y = 0.24;
  bucketInside.castShadow = true;
  bucket.add(bucketInside);
  for (const y of [0.03, 0.255]) {
    const ring = new T.Mesh(new T.TorusGeometry(0.262, 0.025, 5, 14), p.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    bucket.add(ring);
  }
  room.add(bucket);
  // 斗旁的一小碗样品米。
  for (const [x, z, m] of [
    [-0.55, 1.86, grain],
    [-0.9, 1.55, grainBrown],
  ]) {
    const bowl = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.11, 0.12, 10, 1, true),
      p.ceramic,
    );
    bowl.material = p.ceramic.clone();
    bowl.material.side = T.DoubleSide;
    bowl.position.set(x, 1.14, z);
    bowl.castShadow = true;
    counter.add(bowl);
    addSphere(counter, m, x, 1.205, z, 0.14, 0.05, 0.14);
  }
  // 柜台上的小秤。
  const scale = new T.Group();
  scale.name = "米秤";
  scale.position.set(2.38, 1.075, 1.76);
  addBox(scale, p.brass, 0.42, 0.045, 0.28, 0, 0.025, 0);
  addBox(scale, p.brass, 0.05, 0.82, 0.05, 0, 0.43, 0);
  addBox(scale, p.brass, 0.95, 0.045, 0.055, 0, 0.82, 0);
  for (const side of [-1, 1]) {
    addBox(scale, p.brass, 0.018, 0.42, 0.018, side * 0.42, 0.61, 0);
    addBox(scale, p.ink, 0.35, 0.018, 0.26, side * 0.42, 0.39, 0);
    addBox(scale, p.brass, 0.31, 0.035, 0.23, side * 0.42, 0.42, 0);
  }
  counter.add(scale);
  // 账本与算盘。
  addBox(counter, p.redDark, 0.66, 0.035, 0.42, 3.35, 1.085, 1.78);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.36, 3.2, 1.11, 1.78);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.36, 3.5, 1.11, 1.78);
  addBox(counter, p.red, 0.025, 0.01, 0.37, 3.35, 1.108, 1.78);
  // 秤杆与账本旁的小算盘。
  const abacus = new T.Group();
  abacus.name = "算盘";
  abacus.position.set(4.0, 1.08, 1.78);
  addBox(abacus, p.woodDark, 0.68, 0.045, 0.32, 0, 0.02, 0);
  for (const z of [-0.13, 0.13])
    addBox(abacus, p.woodLight, 0.68, 0.045, 0.035, 0, 0.05, z);
  for (let i = 0; i < 5; i++) {
    const x = -0.23 + i * 0.115;
    addBox(abacus, p.ink, 0.011, 0.016, 0.25, x, 0.072, 0, {
      shadow: false,
    });
    for (let j = 0; j < 3; j++)
      addSphere(
        abacus,
        j === 0 ? p.red : p.brass,
        x,
        0.095,
        -0.07 + j * 0.07,
        0.027,
        0.021,
        0.027,
        false,
      );
  }
  counter.add(abacus);

  // 墙边一列米瓮和斗笠。
  for (const [x, z, scale, color] of [
    [5.96, -2.96, 1, p.jarBrown],
    [5.96, -2.2, 0.83, p.ceramic],
    [-6.54, -3.11, 0.8, p.jarBrown],
  ]) {
    const jar = new T.Mesh(new T.CylinderGeometry(0.27, 0.22, 0.55, 10), color);
    jar.position.set(x, 0.3, z);
    jar.scale.setScalar(scale);
    jar.castShadow = true;
    room.add(jar);
    addSphere(
      room,
      p.brass,
      x,
      0.62 * scale + 0.02,
      z,
      0.2 * scale,
      0.05,
      0.2 * scale,
      false,
    );
  }
  for (const [x, y, z, r] of [
    [4.04, 2.35, -5.01, 0.52],
    [4.65, 2.95, -5.01, 0.43],
  ]) {
    const hat = new T.Mesh(new T.ConeGeometry(r, 0.2, 16, 1, true), p.paper);
    hat.material = p.paper.clone();
    hat.material.side = T.DoubleSide;
    hat.rotation.x = Math.PI / 2;
    hat.position.set(x, y, z);
    room.add(hat);
  }
  addHangingLamp(room, p, 4.9, 3.46, -1.25, 0.83);
  addHangingLamp(room, p, -0.3, 3.5, -2.35, 0.78);

  const ownerModel = addResident(scene, 3, {
    name: "田丰",
    role: "掌柜",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "田丰",
    role: "掌柜",
    primary: true,
    seed: 31,
    nodes: [{ x: 1.8, z: 0.55, face: 0.08, work: "weigh" }],
  });
  const helperModel = addResident(scene, 7, {
    name: "小穗",
    role: "伙计",
    scale: 0.82,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "小穗",
    role: "伙计",
    seed: 32,
    start: 2,
    speed: 0.51,
    firstDelay: 1.5,
    nodes: [
      { x: -4.2, z: -2.68, face: Math.PI, work: "sort", dwell: 3.7 },
      { x: -5.9, z: 0.9, face: 2.5, work: "arrange", dwell: 3.2 },
      { x: -3.7, z: 3.0, face: 0.8, work: "sweep", dwell: 3.6 },
      { x: 4.9, z: 3.05, face: 2.5, work: "arrange", dwell: 3.1 },
      { x: 5.75, z: 0.65, face: Math.PI, work: "write", dwell: 2.8 },
      { x: 5.3, z: -1.65, face: 2.3, work: "arrange", dwell: 3.2 },
      { x: -0.15, z: -2.95, face: Math.PI, work: "weigh", dwell: 3.5 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 听雨茶楼 */
export function buildTeahouseInterior() {
  const p = themePalette({
    plaster: 0xe1d6b8,
    wood: 0x604531,
    woodDark: 0x35261e,
    woodLight: 0x987651,
    woodPale: 0xc09b6d,
    floor: 0x79593d,
    floorAlt: 0x836246,
    floorDark: 0x4c3728,
    green: 0x315e52,
    greenLight: 0x64866a,
    greenDark: 0x26473e,
    red: 0xa44931,
    redDark: 0x6e3023,
    gold: 0xd9b060,
  });
  const { scene, camera, room } = buildRoom("teahouse", "听雨茶楼", p, {
    background: 0xeee4c8,
    rugColor: 0xc9c6a5,
  });
  addSign(room, "听雨茶楼", {
    background: "#203b34",
    foreground: "#f3d999",
    border: "#bd9654",
    fontSize: 152,
    seal: true,
  });

  // 山水小景挂轴。
  const scrollMap = canvasTexture(512, 320, (ctx) => {
    const w = 512,
      h = 320;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#e5dbc1");
    sky.addColorStop(0.55, "#c8d0c2");
    sky.addColorStop(1, "#9fb4a8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#b55e48";
    ctx.beginPath();
    ctx.arc(380, 82, 30, 0, Math.PI * 2);
    ctx.fill();
    const layers = [
      ["#81988d", 0.58, 0.18],
      ["#55786f", 0.68, 0.24],
      ["#31584f", 0.82, 0.31],
    ];
    for (const [color, base, amp] of layers) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * base);
      for (let i = 0; i <= 8; i++) {
        const x = (i / 8) * w;
        const y =
          h * base -
          Math.sin(i * 1.67 + 0.3) * h * amp -
          Math.cos(i * 0.82) * h * amp * 0.5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#304e46";
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "#304e46";
    ctx.font = `bold 50px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText("听雨", w - 30, 134);
    ctx.fillStyle = "#b44d36";
    ctx.fillRect(w - 70, 158, 35, 35);
    ctx.fillStyle = "#f4e3b8";
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("茶", w - 52, 183);
  });
  const scrollMat = new T.MeshStandardMaterial({
    map: scrollMap,
    color: scrollMap ? 0xffffff : 0xd5cfb6,
    roughness: 0.9,
  });
  addBox(room, p.woodDark, 3.35, 2.02, 0.07, -3.82, 2.46, -5.05);
  addPlane(room, scrollMat, 3.2, 1.86, -3.82, 2.46, -4.99);
  const scrollKnobTop = new T.Mesh(
    new T.CylinderGeometry(0.08, 0.08, 3.5, 8),
    p.woodLight,
  );
  scrollKnobTop.rotation.z = Math.PI / 2;
  scrollKnobTop.position.set(-3.82, 3.5, -4.98);
  room.add(scrollKnobTop);
  const scrollKnobBottom = scrollKnobTop.clone();
  scrollKnobBottom.position.y = 1.42;
  room.add(scrollKnobBottom);

  // 茶柜后面的茶罐架。
  addBox(room, p.woodDark, 4.2, 0.09, 0.42, 2.72, 1.5, -4.98);
  addBox(room, p.woodDark, 4.2, 0.09, 0.42, 2.72, 2.1, -4.98);
  addBox(room, p.woodDark, 4.2, 0.09, 0.42, 2.72, 2.7, -4.98);
  for (const x of [0.67, 2.7, 4.77]) {
    addBox(room, p.wood, 0.12, 2.05, 0.44, x, 2.12, -4.97);
  }
  const jarGeo = new T.CylinderGeometry(1, 1, 1, 9);
  const jarLidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 9);
  const jarMats = [p.ceramic, p.celadon, p.jarBlue, p.jarBrown];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++) {
      const x = 0.95 + i * 0.81 + (row === 1 ? 0.12 : 0);
      const yBase = [1.545, 2.145, 2.745][row];
      const height = 0.28 + ((i + row) % 2) * 0.07;
      const width = 0.15 + ((i + row) % 3) * 0.011;
      const jar = new T.Mesh(jarGeo, jarMats[(i + row * 2) % 4]);
      jar.position.set(x, yBase + height / 2, -4.73);
      jar.scale.set(width, height, width);
      jar.castShadow = true;
      room.add(jar);
      const lid = new T.Mesh(jarLidGeo, p.brass);
      lid.position.set(x, yBase + height + 0.012, -4.73);
      lid.scale.set(width, 0.15, width);
      room.add(lid);
      addBox(
        room,
        p.paperLight,
        0.18,
        0.075,
        0.018,
        x,
        yBase + height * 0.52,
        -4.56,
        {
          shadow: false,
        },
      );
    }
  }

  // 桌椅与茶具。
  const tableGeoTop = new T.CylinderGeometry(0.8, 0.8, 0.1, 18);
  const cupGeo = new T.CylinderGeometry(0.052, 0.042, 0.075, 9);
  function addTeapot(parent, material, x, y, z, scale = 1) {
    const pot = new T.Group();
    pot.position.set(x, y, z);
    pot.scale.setScalar(scale);
    const body = new T.Mesh(new T.SphereGeometry(1, 10, 7), material);
    body.scale.set(0.18, 0.135, 0.16);
    body.position.y = 0.14;
    body.castShadow = true;
    pot.add(body);
    const lid = addSphere(pot, material, 0, 0.265, 0, 0.075, 0.04, 0.075);
    lid.name = "壶盖";
    addSphere(pot, p.brass, 0, 0.305, 0, 0.03, 0.03, 0.03, false);
    const spout = new T.Mesh(new T.ConeGeometry(0.05, 0.25, 6), material);
    spout.rotation.z = -Math.PI / 2;
    spout.position.set(0.23, 0.17, 0);
    pot.add(spout);
    const handle = new T.Mesh(new T.TorusGeometry(0.1, 0.022, 5, 12), material);
    handle.rotation.y = Math.PI / 2;
    handle.position.set(-0.17, 0.16, 0);
    pot.add(handle);
    parent.add(pot);
    return pot;
  }
  function addTeaTable(cx, cz) {
    const table = new T.Group();
    table.name = "茶桌";
    table.position.set(cx, 0.04, cz);
    const top = new T.Mesh(tableGeoTop, p.wood);
    top.position.y = 0.76;
    top.castShadow = true;
    top.receiveShadow = true;
    table.add(top);
    const pedestal = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.26, 0.71, 10),
      p.woodDark,
    );
    pedestal.position.y = 0.375;
    pedestal.castShadow = true;
    table.add(pedestal);
    const foot = new T.Mesh(
      new T.CylinderGeometry(0.46, 0.5, 0.08, 12),
      p.woodDark,
    );
    foot.position.y = 0.06;
    table.add(foot);
    addTeapot(table, p.jarBrown, 0.02, 0.82, -0.05, 0.94);
    for (const [x, z] of [
      [0.33, 0.15],
      [-0.22, 0.2],
      [0.38, -0.26],
    ]) {
      const cup = new T.Mesh(cupGeo, p.ceramic);
      cup.position.set(x, 0.86, z);
      cup.castShadow = true;
      table.add(cup);
    }
    room.add(table);
    for (const [sx, sz] of [
      [0.98, 0.1],
      [-0.1, 0.96],
    ]) {
      const stool = new T.Mesh(
        new T.CylinderGeometry(0.24, 0.21, 0.13, 10),
        p.wood,
      );
      stool.position.set(cx + sx, 0.43 + 0.04, cz + sz);
      stool.castShadow = true;
      room.add(stool);
      const leg = new T.Mesh(
        new T.CylinderGeometry(0.09, 0.13, 0.4, 8),
        p.woodDark,
      );
      leg.position.set(cx + sx, 0.22, cz + sz);
      room.add(leg);
    }
  }
  addTeaTable(-4.8, -1.9);
  addTeaTable(-4.8, 1.3);

  const counter = addShopCounter(room, p, {
    x: 2.35,
    z: 1.86,
    w: 4.35,
    d: 1.02,
    plaque: "香茗待客",
    plaqueColors: { background: "#24483f", foreground: "#ecd18d" },
  });
  addTeapot(counter, p.celadon, 3.16, 1.08, 1.82, 1);
  for (const [x, z] of [
    [2.68, 1.8],
    [3.64, 1.65],
  ]) {
    const cup = new T.Mesh(cupGeo, p.ceramic);
    cup.position.set(x, 1.12, z);
    counter.add(cup);
  }
  addBox(counter, p.woodDark, 0.82, 0.06, 0.48, 3.16, 1.09, 1.82);
  // 茶罐、茶则与账本。
  const caddy = new T.Mesh(jarGeo, p.jarBlue);
  caddy.position.set(1.12, 1.25, 1.78);
  caddy.scale.set(0.19, 0.36, 0.19);
  caddy.castShadow = true;
  counter.add(caddy);
  addSphere(counter, p.brass, 1.12, 1.45, 1.78, 0.15, 0.04, 0.15, false);
  addBox(counter, p.redDark, 0.65, 0.035, 0.4, 0.58, 1.085, 1.82);
  addBox(counter, p.paperLight, 0.28, 0.024, 0.35, 0.43, 1.11, 1.82);
  addBox(counter, p.paperLight, 0.28, 0.024, 0.35, 0.73, 1.11, 1.82);
  addBox(counter, p.red, 0.024, 0.01, 0.36, 0.58, 1.108, 1.82);
  addBox(counter, p.woodLight, 0.32, 0.025, 0.045, 4.0, 1.1, 1.9);
  addSphere(counter, p.ink, 0.28, 1.105, 1.85, 0.12, 0.035, 0.11, false);

  addHangingLamp(room, p, -2.5, 3.48, -1.1, 0.86);
  addHangingLamp(room, p, 4.3, 3.46, -1.0, 0.82);

  const ownerModel = addResident(scene, 1, {
    name: "叶清",
    role: "掌柜",
    scale: 0.92,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "叶清",
    role: "掌柜",
    primary: true,
    seed: 41,
    nodes: [{ x: 2.35, z: 0.5, face: 0.08, work: "pour" }],
  });
  const serverModel = addResident(scene, 9, {
    name: "阿茗",
    role: "茶博士",
    scale: 0.82,
  });
  const server = indoorActor({
    model: serverModel,
    name: "阿茗",
    role: "茶博士",
    seed: 42,
    start: 0,
    speed: 0.55,
    firstDelay: 1.2,
    nodes: [
      { x: -1.0, z: 3.22, face: 2.8, work: "serve", dwell: 2.8 },
      { x: -3.9, z: 3.25, face: Math.PI, work: "pour", dwell: 3.2 },
      { x: -6.3, z: 2.5, face: 2.2, work: "serve", dwell: 3.0 },
      { x: -6.3, z: -0.3, face: 1.2, work: "arrange", dwell: 3.0 },
      { x: -6.35, z: -2.8, face: -0.5, work: "pour", dwell: 3.1 },
      { x: -4.7, z: -3.72, face: 2.4, work: "polish", dwell: 3.3 },
      { x: -1.1, z: -3.55, face: 2.4, work: "arrange", dwell: 2.8 },
      { x: 2.3, z: -3.45, face: 3.0, work: "sort", dwell: 3.0 },
      { x: 5.55, z: -2.6, face: 2.4, work: "pour", dwell: 3.2 },
      { x: 5.55, z: 1.7, face: 2.2, work: "serve", dwell: 3.0 },
      { x: 4.7, z: 3.15, face: 2.6, work: "serve", dwell: 2.9 },
    ],
  });
  const actors = [owner, server];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 锦绣坊 */
export function buildSilkShopInterior() {
  const p = themePalette({
    plaster: 0xead8c3,
    wood: 0x81564b,
    woodDark: 0x4c3330,
    woodLight: 0xb38070,
    woodPale: 0xd0a48e,
    floor: 0x8e6a56,
    floorAlt: 0x98715c,
    floorDark: 0x60463b,
    green: 0x3f655b,
    greenLight: 0x718b75,
    greenDark: 0x2d4c44,
    red: 0xaa4a45,
    redDark: 0x712f33,
    gold: 0xd4ae66,
    brass: 0xc09753,
  });
  const { scene, camera, room } = buildRoom("silkShop", "锦绣坊", p, {
    background: 0xf1e5d4,
    rugColor: 0xe0c3b2,
  });
  addSign(room, "锦绣坊", {
    background: "#552e39",
    foreground: "#f4d8a8",
    border: "#c49b5e",
    fontSize: 158,
    seal: true,
  });

  const cloths = [
    mat(0xaa4b53, { flatShading: false, roughness: 0.98 }),
    mat(0x4f7b87, { flatShading: false, roughness: 0.98 }),
    mat(0xd3ad63, { flatShading: false, roughness: 0.98 }),
    mat(0x7c6ca6, { flatShading: false, roughness: 0.98 }),
    mat(0xd6b59c, { flatShading: false, roughness: 0.98 }),
  ];
  // 后墙垂挂的布样高架。
  addBox(room, p.woodDark, 4.25, 0.13, 0.2, -4.55, 3.02, -4.58);
  addBox(room, p.woodDark, 4.25, 0.11, 0.2, -4.55, 0.46, -4.58);
  for (const x of [-6.68, -4.55, -2.42]) {
    addBox(room, p.woodDark, 0.15, 2.67, 0.18, x, 1.73, -4.6);
  }
  for (let i = 0; i < 5; i++) {
    const x = -6.17 + i * 0.81;
    const height = 1.55 + (i % 3) * 0.12;
    addBox(room, cloths[i], 0.65, height, 0.035, x, 2.93 - height / 2, -4.41);
    addBox(room, p.woodLight, 0.76, 0.045, 0.07, x, 2.98, -4.41, {
      shadow: false,
    });
    addBox(room, p.gold, 0.5, 0.028, 0.02, x, 2.85 - height * 0.16, -4.385, {
      shadow: false,
    });
    addBox(
      room,
      p.paperLight,
      0.28,
      0.068,
      0.02,
      x,
      2.82 - height * 0.48,
      -4.385,
      {
        shadow: false,
      },
    );
  }
  // 左前方的木织机与半幅素绸。
  const loom = new T.Group();
  loom.name = "织机";
  loom.position.set(-5.08, 0.04, -1.48);
  for (const x of [-0.76, 0.76]) {
    for (const z of [-0.64, 0.64]) {
      addBox(loom, p.woodDark, 0.13, 1.72, 0.13, x, 0.86, z);
    }
  }
  for (const x of [-0.76, 0.76]) {
    addBox(loom, p.woodDark, 0.1, 0.11, 1.55, x, 1.66, 0);
    addBox(loom, p.wood, 0.1, 0.1, 1.35, x, 0.52, 0);
  }
  addBox(loom, p.wood, 1.76, 0.13, 0.12, 0, 1.7, -0.62);
  addBox(loom, p.wood, 1.76, 0.12, 0.12, 0, 1.6, 0.58);
  addBox(loom, p.paperLight, 1.3, 0.78, 0.035, 0, 1.18, 0.56);
  addBox(loom, cloths[1], 1.27, 0.42, 0.03, 0, 0.82, 0.58);
  for (let i = 0; i < 12; i++) {
    addBox(loom, p.paper, 0.016, 0.76, 0.018, -0.57 + i * 0.103, 1.25, 0.6, {
      shadow: false,
    });
  }
  addBox(loom, p.woodLight, 1.26, 0.07, 0.12, 0, 1.12, 0.51);
  addBox(loom, p.wood, 0.42, 0.12, 0.72, 0, 0.52, -0.25);
  addBox(loom, p.red, 0.12, 0.04, 0.6, 0.22, 1.06, 0.69, {
    shadow: false,
  });
  room.add(loom);
  // 织机旁的小线篮。
  const threadBasket = new T.Group();
  threadBasket.name = "线篮";
  threadBasket.position.set(-3.84, 0.04, -1.95);
  const basket = new T.Mesh(
    new T.CylinderGeometry(0.29, 0.22, 0.25, 12, 1, true),
    p.woodPale,
  );
  basket.material = p.woodPale.clone();
  basket.material.side = T.DoubleSide;
  basket.position.y = 0.14;
  basket.castShadow = true;
  threadBasket.add(basket);
  for (const [i, material] of cloths.entries()) {
    addSphere(
      threadBasket,
      material,
      Math.cos(i * 1.3) * 0.12,
      0.22 + (i % 2) * 0.06,
      Math.sin(i * 1.3) * 0.12,
      0.12,
      0.09,
      0.12,
    );
  }
  room.add(threadBasket);

  // 右后方叠放布匹的货架。
  for (const y of [1.42, 2.08, 2.74]) {
    addBox(room, p.woodDark, 4.05, 0.1, 0.46, 2.98, y, -4.97);
  }
  for (const x of [0.93, 2.95, 4.98]) {
    addBox(room, p.wood, 0.12, 1.55, 0.47, x, 2.05, -4.97);
  }
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      const x = 1.32 + i * 1.28 + (row % 2) * 0.1;
      const y = [1.58, 2.24, 2.9][row];
      addBox(room, cloths[(row + i * 2) % 5], 0.62, 0.14, 0.36, x, y, -4.72);
      addBox(
        room,
        cloths[(row + i * 2 + 1) % 5],
        0.57,
        0.11,
        0.33,
        x + 0.035,
        y + 0.14,
        -4.72,
      );
      addBox(room, p.paperLight, 0.16, 0.08, 0.02, x, y + 0.04, -4.5, {
        shadow: false,
      });
    }
  }

  const counter = addShopCounter(room, p, {
    x: 2.55,
    z: 1.86,
    w: 4.2,
    d: 1.02,
    plaque: "锦绣绫罗",
    plaqueColors: { background: "#5a2f3e", foreground: "#f0d59b" },
  });
  // 柜台上的绸卷、绣绷与线团。
  const boltGeo = new T.CylinderGeometry(0.105, 0.105, 0.86, 10);
  for (const [x, z, i] of [
    [2.0, 1.53, 0],
    [2.16, 1.87, 1],
    [2.31, 1.56, 2],
  ]) {
    const bolt = new T.Mesh(boltGeo, cloths[i]);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(x, 1.185, z);
    bolt.castShadow = true;
    counter.add(bolt);
    for (const off of [-0.32, 0.32]) {
      const end = new T.Mesh(
        new T.CylinderGeometry(0.11, 0.11, 0.035, 10),
        p.woodLight,
      );
      end.rotation.z = Math.PI / 2;
      end.position.set(x + off, 1.185, z);
      counter.add(end);
    }
  }
  const hoop = new T.Group();
  hoop.name = "绣绷";
  hoop.position.set(3.45, 1.09, 1.82);
  hoop.rotation.x = -Math.PI / 2 + 0.25;
  const rim = new T.Mesh(new T.TorusGeometry(0.27, 0.026, 5, 20), p.woodLight);
  hoop.add(rim);
  const canvas = new T.Mesh(
    new T.CylinderGeometry(0.255, 0.255, 0.012, 20),
    p.paperLight,
  );
  canvas.rotation.x = Math.PI / 2;
  hoop.add(canvas);
  for (const [x, z, material] of [
    [-0.08, 0.02, cloths[0]],
    [0.07, -0.05, cloths[3]],
    [0.13, 0.09, cloths[1]],
    [-0.04, -0.09, cloths[2]],
  ])
    addSphere(hoop, material, x, 0.02, z, 0.05, 0.012, 0.05, false);
  counter.add(hoop);
  for (let i = 0; i < 4; i++) {
    addSphere(
      counter,
      cloths[i],
      4.0 + (i % 2) * 0.06,
      1.11 + (i > 1 ? 0.08 : 0),
      1.8 + (i > 1 ? -0.07 : 0.02),
      0.1,
      0.09,
      0.1,
      false,
    );
  }
  addBox(counter, p.paperLight, 0.4, 0.035, 0.26, 0.9, 1.105, 1.82);
  addBox(counter, p.ink, 0.39, 0.012, 0.018, 0.9, 1.13, 1.76, {
    shadow: false,
  });
  addBox(counter, p.ink, 0.39, 0.012, 0.018, 0.9, 1.13, 1.86, {
    shadow: false,
  });
  addHangingLamp(room, p, -1.9, 3.48, -1.8, 0.83);
  addHangingLamp(room, p, 4.55, 3.48, -1.05, 0.8);

  const ownerModel = addResident(scene, 5, {
    name: "柳绣",
    role: "掌柜",
    scale: 0.92,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "柳绣",
    role: "掌柜",
    primary: true,
    seed: 51,
    nodes: [{ x: 2.55, z: 0.5, face: 0.08, work: "sew" }],
  });
  const helperModel = addResident(scene, 11, {
    name: "阿绢",
    role: "学徒",
    scale: 0.81,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿绢",
    role: "学徒",
    seed: 52,
    start: 2,
    speed: 0.5,
    firstDelay: 1.6,
    nodes: [
      { x: -6.08, z: -3.38, face: Math.PI, work: "arrange", dwell: 3.1 },
      { x: -6.2, z: -0.45, face: 1.45, work: "weave", dwell: 3.8 },
      { x: -3.8, z: 3.16, face: 2.5, work: "sort", dwell: 3.0 },
      { x: -0.82, z: 3.16, face: Math.PI, work: "arrange", dwell: 2.8 },
      { x: 4.48, z: 3.14, face: Math.PI, work: "sort", dwell: 3.0 },
      { x: 5.8, z: 1.0, face: 2.8, work: "arrange", dwell: 2.8 },
      { x: 5.55, z: -3.1, face: Math.PI, work: "write", dwell: 3.0 },
      { x: 1.48, z: -3.38, face: Math.PI, work: "arrange", dwell: 3.0 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

/* ------------------------------------------------------------------ 云溪杂货铺 */
export function buildGeneralStoreInterior() {
  const p = themePalette({
    plaster: 0xe1d6ba,
    wood: 0x6c4c35,
    woodDark: 0x3c2b22,
    woodLight: 0x9d7850,
    woodPale: 0xc29a66,
    floor: 0x8b6b49,
    floorAlt: 0x957350,
    floorDark: 0x5e452f,
    green: 0x3e5c4c,
    greenLight: 0x6c866d,
    greenDark: 0x2c443b,
    red: 0xa54a30,
    redDark: 0x6c3022,
    gold: 0xd3ac60,
    brass: 0xc39a56,
  });
  const { scene, camera, room } = buildRoom("general", "云溪杂货铺", p, {
    background: 0xeee5ce,
    rugColor: 0xb9c5b4,
  });
  addSign(room, "云溪杂货铺", {
    background: "#2c4652",
    foreground: "#f2d596",
    border: "#c19c5c",
    fontSize: 138,
    seal: true,
  });

  const jarGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeo = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarMats = [
    p.jarBlue,
    p.ceramic,
    p.jarBrown,
    p.celadon,
    p.redDark,
    p.green,
  ];
  const boxMats = [p.woodPale, p.woodLight, p.paper, p.redDark, p.paperLight];
  function addGoodsShelf(x0, x1, rows, seed = 0) {
    const width = x1 - x0;
    const cx = (x0 + x1) / 2;
    const z = -4.95;
    addBox(room, p.woodDark, width + 0.15, 2.88, 0.18, cx, 1.92, z - 0.1);
    for (const y of rows) {
      addBox(room, p.woodDark, width, 0.1, 0.5, cx, y - 0.05, z + 0.1);
    }
    for (const x of [x0, x1]) {
      addBox(room, p.wood, 0.13, 2.9, 0.48, x, 1.92, z + 0.08);
    }
    for (let r = 0; r < rows.length; r++) {
      const rowY = rows[r];
      for (let i = 0; i < 5; i++) {
        const x = x0 + ((i + 0.5) * width) / 5 + ((r % 2) - 0.5) * 0.08;
        if ((i + r + seed) % 3 === 0) {
          const w = 0.42 + ((i + r) % 2) * 0.1;
          const h = 0.28 + ((i * 2 + r) % 3) * 0.05;
          addBox(
            room,
            boxMats[(i + r + seed) % boxMats.length],
            w,
            h,
            0.29,
            x,
            rowY + h / 2,
            z + 0.2,
          );
          addBox(
            room,
            p.paperLight,
            0.18,
            0.095,
            0.025,
            x,
            rowY + h * 0.55,
            z + 0.355,
            {
              shadow: false,
            },
          );
          addBox(
            room,
            p.gold,
            w + 0.025,
            0.028,
            0.035,
            x,
            rowY + h - 0.02,
            z + 0.35,
            {
              shadow: false,
            },
          );
        } else {
          const h = 0.28 + ((i + r + seed) % 3) * 0.09;
          const rad = 0.13 + ((i + r) % 2) * 0.025;
          const jar = new T.Mesh(
            jarGeo,
            jarMats[(i + r * 2 + seed) % jarMats.length],
          );
          jar.position.set(x, rowY + h / 2, z + 0.18);
          jar.scale.set(rad, h, rad);
          jar.castShadow = true;
          room.add(jar);
          const lid = new T.Mesh(lidGeo, p.brass);
          lid.position.set(x, rowY + h + 0.015, z + 0.18);
          lid.scale.set(rad, 0.15, rad);
          room.add(lid);
          addBox(
            room,
            p.paperLight,
            0.15,
            0.085,
            0.02,
            x,
            rowY + h * 0.5,
            z + 0.18 + rad + 0.006,
            {
              shadow: false,
            },
          );
        }
      }
    }
  }
  addGoodsShelf(-6.75, -2.42, [1.05, 1.78, 2.5], 1);
  addGoodsShelf(0.18, 5.48, [1.22, 1.92, 2.62], 2);

  // 左前方的两只大陶瓮和竹篓。
  for (const [x, z, s, m] of [
    [-6.38, 1.88, 1.05, p.jarBlue],
    [-6.55, 2.84, 0.86, p.jarBrown],
  ]) {
    const urn = new T.Mesh(new T.CylinderGeometry(0.38, 0.3, 0.76, 12), m);
    urn.position.set(x, 0.04 + 0.38, z);
    urn.scale.setScalar(s);
    urn.castShadow = true;
    room.add(urn);
    addSphere(
      room,
      p.woodDark,
      x,
      0.04 + 0.79 * s,
      z,
      0.34 * s,
      0.08,
      0.34 * s,
      false,
    );
    addBox(
      room,
      p.paperLight,
      0.24,
      0.17,
      0.02,
      x,
      0.04 + 0.47 * s,
      z + 0.36 * s,
      {
        shadow: false,
      },
    );
  }
  for (const [x, z] of [
    [5.8, 2.75],
    [5.2, 3.45],
  ]) {
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.3, 0.23, 0.3, 12),
      p.woodPale,
    );
    basket.position.set(x, 0.19, z);
    basket.castShadow = true;
    room.add(basket);
    addSphere(room, p.redDark, x, 0.34, z, 0.25, 0.07, 0.25, false);
    const handle = new T.Mesh(
      new T.TorusGeometry(0.27, 0.025, 4, 12, Math.PI),
      p.woodDark,
    );
    handle.position.set(x, 0.36, z);
    room.add(handle);
  }

  const counter = addShopCounter(room, p, {
    x: 1.8,
    z: 1.86,
    w: 4.4,
    d: 1.02,
    plaque: "日用百货",
    plaqueColors: { background: "#2c4652", foreground: "#efd596" },
  });
  // 算盘、账本、茶罐、纸包与剪刀。
  const abacus = new T.Group();
  abacus.name = "算盘";
  abacus.position.set(-0.25, 1.08, 1.76);
  addBox(abacus, p.woodDark, 0.72, 0.045, 0.33, 0, 0.02, 0);
  for (const z of [-0.13, 0.13])
    addBox(abacus, p.woodLight, 0.72, 0.045, 0.035, 0, 0.05, z);
  for (let i = 0; i < 5; i++) {
    const x = -0.235 + i * 0.117;
    addBox(abacus, p.ink, 0.011, 0.016, 0.27, x, 0.072, 0, { shadow: false });
    for (let j = 0; j < 3; j++)
      addSphere(
        abacus,
        j === 0 ? p.red : p.brass,
        x,
        0.095,
        -0.075 + j * 0.075,
        0.028,
        0.021,
        0.028,
        false,
      );
  }
  counter.add(abacus);
  addBox(counter, p.redDark, 0.66, 0.035, 0.42, 0.5, 1.085, 1.8);
  addBox(counter, p.paperLight, 0.29, 0.024, 0.36, 0.35, 1.11, 1.8);
  addBox(counter, p.paperLight, 0.3, 0.024, 0.36, 0.66, 1.11, 1.8);
  addBox(counter, p.red, 0.024, 0.01, 0.37, 0.5, 1.108, 1.8);
  for (let i = 0; i < 3; i++) {
    addBox(
      counter,
      p.paper,
      0.31,
      0.095,
      0.24,
      2.95 + (i % 2) * 0.06,
      1.13 + i * 0.1,
      1.72 + (i % 2) * 0.04,
      {
        shadow: false,
      },
    );
    addBox(
      counter,
      p.red,
      0.022,
      0.1,
      0.245,
      2.95 + (i % 2) * 0.06,
      1.13 + i * 0.1,
      1.72 + (i % 2) * 0.04,
      {
        shadow: false,
      },
    );
  }
  const tin = new T.Mesh(jarGeo, p.jarBlue);
  tin.position.set(1.62, 1.25, 1.7);
  tin.scale.set(0.16, 0.33, 0.16);
  tin.castShadow = true;
  counter.add(tin);
  addSphere(counter, p.brass, 1.62, 1.44, 1.7, 0.13, 0.035, 0.13, false);
  const jarCandy = new T.Mesh(jarGeo, p.celadon);
  jarCandy.position.set(3.75, 1.25, 1.8);
  jarCandy.scale.set(0.17, 0.34, 0.17);
  jarCandy.castShadow = true;
  counter.add(jarCandy);
  addSphere(counter, p.red, 3.75, 1.44, 1.8, 0.13, 0.035, 0.13, false);
  for (let i = 0; i < 5; i++)
    addSphere(
      counter,
      [p.red, p.gold, p.green][i % 3],
      3.68 + (i % 3) * 0.07,
      1.2 + (i % 2) * 0.025,
      1.77 + (i % 2) * 0.04,
      0.04,
      0.04,
      0.04,
      false,
    );
  addHangingLamp(room, p, -2.55, 3.47, -1.1, 0.84);
  addHangingLamp(room, p, 4.55, 3.46, -1.05, 0.83);

  const ownerModel = addResident(scene, 6, {
    name: "周有余",
    role: "掌柜",
    scale: 0.93,
  });
  const owner = indoorActor({
    model: ownerModel,
    name: "周有余",
    role: "掌柜",
    primary: true,
    seed: 61,
    nodes: [{ x: 1.8, z: 0.52, face: 0.08, work: "write" }],
  });
  const helperModel = addResident(scene, 12, {
    name: "阿福",
    role: "伙计",
    scale: 0.82,
  });
  const helper = indoorActor({
    model: helperModel,
    name: "阿福",
    role: "伙计",
    seed: 62,
    start: 2,
    speed: 0.52,
    firstDelay: 1.4,
    nodes: [
      { x: -5.55, z: 0.4, face: 2.5, work: "arrange", dwell: 3.2 },
      { x: -4.0, z: 3.12, face: 0.8, work: "sort", dwell: 3.1 },
      { x: -0.62, z: 3.16, face: Math.PI, work: "arrange", dwell: 2.8 },
      { x: 4.5, z: 3.12, face: Math.PI, work: "arrange", dwell: 3.1 },
      { x: 5.8, z: 0.7, face: 2.7, work: "arrange", dwell: 3.0 },
      { x: 5.56, z: -2.99, face: Math.PI, work: "sort", dwell: 3.0 },
      { x: -0.5, z: -2.94, face: Math.PI, work: "sort", dwell: 3.1 },
    ],
  });
  const actors = [owner, helper];
  return { scene, camera, actors, update: makeActorsUpdate(actors) };
}

// 青岚、临江两镇的室内构造共用同一套材质、招牌、柜台与人物工厂。
export {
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
  rugTexture,
  signTexture,
  themePalette,
};
