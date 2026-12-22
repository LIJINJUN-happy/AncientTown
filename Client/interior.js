import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { pose, resident } from "./villagers.js";
import { inkPass } from "./ink.js";

// 可进入的室内场景。第一间是西市回春药铺：顾棠在收银台后候客。
// 室内只是主游戏页面里的独立小场景（切走外景并暂停室外时钟），不新增页面加载、
// 不把主角坐标改成室内坐标，也不改服务端移动地图或存档结构。
export const INTERIORS = Object.freeze({
  pharmacy: Object.freeze({
    id: "pharmacy",
    name: "回春药铺",
    seal: "药",
    area: "西市",
    keeper: "顾棠",
    role: "掌柜",
    greeting:
      "客官里边请。外头风冷，先暖暖手。看诊、抓药都在这张柜台前，您今日哪里不舒坦？",
    exitLabel: "回到西市街口",
  }),
});

/** 只有可进入的房屋才会走这套室内页。 */
export function hasInterior(id) {
  return Object.hasOwn(INTERIORS, id);
}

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
      const gap = (height - 80) / chars.length;
      chars.forEach((ch, i) =>
        ctx.fillText(ch, width / 2, 40 + gap * (i + 0.5)),
      );
    } else {
      const gap = (width - 70) / chars.length;
      chars.forEach((ch, i) =>
        ctx.fillText(ch, 35 + gap * (i + 0.5), height * 0.52),
      );
    }
    if (seal) {
      ctx.fillStyle = "#a7472f";
      ctx.fillRect(width - 122, height - 116, 64, 64);
      ctx.fillStyle = "#f7e4b8";
      ctx.font = `bold 36px ${FONT}`;
      ctx.fillText("回春", width - 90, height - 84);
    }
  });
}

function rugTexture() {
  return canvasTexture(640, 320, (ctx) => {
    const w = 640,
      h = 320;
    ctx.fillStyle = "#754333";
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
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = w / 2 + side * (165 + i * 36);
        ctx.fillStyle = i % 2 ? "#d1a56c" : "#456f64";
        ctx.beginPath();
        ctx.ellipse(x, h / 2, 12, 19, side * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

const mat = (color, extra = {}) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.86,
    flatShading: true,
    ...extra,
  });

/**
 * 生成回春药铺的完整室内场景（不含 WebGL 渲染器，Node 测试可直接构建）。
 * 场景对象名 / userData 供测试和排查使用："顾棠"(keeper)、"收银台"(counter)、
 * "百子柜"(medicine-cabinet)、"算盘"、"账本"、"钱箱"。
 */
export function buildPharmacyInterior() {
  const scene = new T.Scene();
  scene.background = new T.Color(0xf0e3c8);
  scene.name = "回春药铺 · 内堂";

  const camera = new T.OrthographicCamera(-8.8, 8.8, 5.8, -5.8, 0.1, 100);
  camera.position.set(8.2, 9.2, 13.4);
  camera.lookAt(0, 1.75, -0.4);
  camera.updateMatrixWorld();

  const hemisphere = new T.HemisphereLight(0xfff4df, 0x584335, 1.55);
  scene.add(hemisphere);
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

  const palette = {
    plaster: mat(0xe7d8b9),
    plasterShade: mat(0xd5c19c),
    wood: mat(0x835a3b),
    woodDark: mat(0x4e3225),
    woodLight: mat(0xa8784e),
    woodPale: mat(0xc09363),
    floor: mat(0x936744, { roughness: 0.78 }),
    floorAlt: mat(0x9f734b, { roughness: 0.78 }),
    floorDark: mat(0x69472f),
    paper: mat(0xe9d8ad),
    paperLight: mat(0xf4e6c5),
    ink: mat(0x2e3934),
    brass: mat(0xc09245, { metalness: 0.28, roughness: 0.5 }),
    gold: mat(0xe3b957, { metalness: 0.25, roughness: 0.48 }),
    red: mat(0xa74731),
    redDark: mat(0x753226),
    green: mat(0x3f6453),
    greenLight: mat(0x648267),
    greenDark: mat(0x2c4e46),
    ceramic: mat(0xd8d0bb, { roughness: 0.65 }),
    celadon: mat(0x8aaea1, { roughness: 0.58 }),
    jarBlue: mat(0x466c7e, { roughness: 0.62 }),
    jarBrown: mat(0x806046, { roughness: 0.74 }),
    egg: mat(0xd7c194),
    floorPaper: mat(0xb08a60),
  };

  const room = new T.Group();
  room.name = "回春药铺 · 室内";
  room.userData.interior = "pharmacy";
  scene.add(room);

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

  // 房间地板、墙裙与主墙。
  addBox(room, palette.floorDark, 15.5, 0.17, 10.8, 0, -0.085, -0.1, {
    shadow: false,
  });
  for (let i = 0; i < 15; i++) {
    const z = -4.86 + i * 0.68;
    addBox(
      room,
      i % 3 === 1 ? palette.floorAlt : palette.floor,
      14.88,
      0.045,
      0.64,
      0,
      0.017,
      z,
      { shadow: false },
    );
  }
  addBox(room, palette.woodDark, 15.3, 0.25, 0.26, 0, 0.12, -5.12);
  addBox(room, palette.plaster, 15.5, 4.45, 0.3, 0, 2.225, -5.36);
  addBox(room, palette.wood, 15.3, 1.08, 0.12, 0, 0.62, -5.18);
  addBox(room, palette.woodLight, 15.3, 0.09, 0.16, 0, 1.19, -5.14);
  addBox(room, palette.woodDark, 15.3, 0.1, 0.15, 0, 0.09, -5.14);
  for (const x of [-7.48, -1.3, 5.25, 7.48]) {
    addBox(room, palette.woodDark, 0.17, 4.45, 0.16, x, 2.225, -5.19);
  }
  addBox(room, palette.woodDark, 15.5, 0.19, 0.3, 0, 4.45, -5.18);
  // 左墙，以及右侧裁低只留墙脚，让室内像一座打开的立体屋。
  addBox(room, palette.plaster, 0.3, 4.45, 10.55, -7.6, 2.225, -0.15);
  addBox(room, palette.wood, 0.11, 1.08, 10.4, -7.42, 0.62, -0.15);
  addBox(room, palette.woodLight, 0.1, 0.09, 10.4, -7.4, 1.19, -0.15);
  addBox(room, palette.woodDark, 0.14, 0.12, 10.4, -7.38, 0.09, -0.15);
  addBox(room, palette.woodDark, 0.16, 4.45, 0.16, -7.5, 2.225, 4.82);
  addBox(room, palette.wood, 0.29, 0.42, 10.5, 7.62, 0.21, -0.1);
  addBox(room, palette.woodLight, 0.33, 0.08, 10.5, 7.62, 0.46, -0.1);
  addBox(room, palette.woodDark, 0.17, 4.45, 0.16, 7.48, 2.225, -5.2);
  // 前厅地毯。
  const rugMap = rugTexture();
  const rugMaterial = new T.MeshStandardMaterial({
    map: rugMap,
    color: rugMap ? 0xffffff : 0x754333,
    roughness: 0.96,
  });
  addBox(room, rugMaterial, 5.3, 0.022, 2.62, 0.95, 0.053, 3.12, {
    shadow: false,
  });

  // 百子柜：八列五行的小药抽屉，药签与铜拉手。
  const cabinet = new T.Group();
  cabinet.name = "百子柜";
  cabinet.userData.kind = "medicine-cabinet";
  room.add(cabinet);
  addBox(cabinet, palette.woodDark, 5.6, 3.35, 0.56, -4.05, 2.16, -4.87);
  addBox(cabinet, palette.woodDark, 5.82, 0.16, 0.7, -4.05, 3.88, -4.85);
  addBox(cabinet, palette.woodLight, 5.75, 0.09, 0.68, -4.05, 3.78, -4.84);
  addBox(cabinet, palette.woodDark, 5.7, 0.22, 0.68, -4.05, 0.43, -4.84);
  addBox(cabinet, palette.wood, 0.15, 3.2, 0.68, -6.86, 2.12, -4.83);
  addBox(cabinet, palette.wood, 0.15, 3.2, 0.68, -1.24, 2.12, -4.83);
  addBox(cabinet, palette.wood, 5.55, 0.1, 0.68, -4.05, 1.12, -4.84);
  addBox(cabinet, palette.wood, 5.55, 0.1, 0.68, -4.05, 2.06, -4.84);
  addBox(cabinet, palette.wood, 5.55, 0.1, 0.68, -4.05, 3.0, -4.84);
  const drawerUnit = new T.SphereGeometry(1, 8, 6);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const x = -6.7 + (col + 0.5) * 0.6175;
      const y = 0.66 + row * 0.6;
      const drawer = addBox(
        cabinet,
        [palette.woodLight, palette.wood, palette.woodPale][(row + col) % 3],
        0.55,
        0.5,
        0.1,
        x,
        y,
        -4.545,
      );
      drawer.name = `药抽屉 ${row * 8 + col + 1}`;
      addBox(
        cabinet,
        palette.paperLight,
        0.25,
        0.1,
        0.028,
        x,
        y + 0.07,
        -4.48,
        {
          shadow: false,
        },
      );
      addBox(cabinet, palette.brass, 0.1, 0.035, 0.05, x, y - 0.1, -4.47, {
        shadow: false,
      });
    }
  }
  for (const x of [-6.72, -4.76, -2.8, -1.38]) {
    for (const y of [0.55, 1.46, 2.48, 3.48]) {
      spherePart(cabinet, drawerUnit, palette.gold, x, y, -4.51, 0.037, 7);
    }
  }

  // 回春药铺大匾、窗格与对联。
  const titleMap = signTexture("回春药铺", {
    fontSize: 160,
    seal: true,
  });
  const titleMat = new T.MeshStandardMaterial({
    map: titleMap,
    color: titleMap ? 0xffffff : 0x234b43,
    roughness: 0.8,
  });
  addPlane(room, titleMat, 4.6, 1.12, 3.05, 3.62, -5.02);

  // 窗：木格窗棂 + 透亮的冬日天光。
  addBox(room, palette.woodDark, 2.95, 1.88, 0.13, 3.1, 2.46, -5.12);
  addBox(
    room,
    new T.MeshBasicMaterial({ color: 0xb9d3d2 }),
    2.5,
    1.52,
    0.03,
    3.1,
    2.46,
    -5.055,
    { shadow: false, receive: false },
  );
  for (const x of [1.78, 2.55, 3.1, 3.65, 4.42]) {
    addBox(room, palette.woodDark, 0.055, 1.55, 0.07, x, 2.46, -5.01, {
      shadow: false,
    });
  }
  for (const y of [1.67, 2.13, 2.79, 3.25]) {
    addBox(room, palette.woodDark, 2.67, 0.055, 0.07, 3.1, y, -5.01, {
      shadow: false,
    });
  }
  addBox(room, palette.woodLight, 3.15, 0.12, 0.32, 3.1, 1.53, -4.98);
  const winterLight = new T.PointLight(0xbcdbe4, 1.15, 7, 2);
  winterLight.position.set(3.1, 2.45, -4.25);
  room.add(winterLight);

  for (const [x, text] of [
    [1.12, "但愿世间人无病"],
    [4.93, "何妨架上药生尘"],
  ]) {
    addBox(room, palette.woodDark, 0.43, 2.48, 0.09, x, 2.34, -5.04);
    const coupletMap = signTexture(text, {
      width: 160,
      height: 640,
      fontSize: 66,
      vertical: true,
      background: "#f0e2c0",
      foreground: "#2d5047",
      border: "#b38a50",
    });
    const coupletMat = new T.MeshStandardMaterial({
      map: coupletMap,
      color: coupletMap ? 0xffffff : 0xf0e2c0,
      roughness: 0.9,
    });
    addPlane(room, coupletMat, 0.35, 2.3, x, 2.34, -4.985);
  }

  // 左墙的草药架：陶罐、药坛与抽屉盒。
  addBox(room, palette.woodDark, 0.16, 3.45, 3.25, -7.34, 1.95, 0.8);
  for (const y of [0.55, 1.28, 2.02, 2.77, 3.49]) {
    addBox(room, palette.wood, 0.55, 0.075, 3.08, -7.11, y, 0.8);
  }
  for (const x of [-7.33, -6.86]) {
    addBox(room, palette.woodDark, 0.07, 3.35, 0.1, x, 1.95, 0.8);
  }
  const jarGeometry = new T.CylinderGeometry(1, 1, 1, 10);
  const lidGeometry = new T.CylinderGeometry(0.82, 0.82, 0.16, 10);
  const jarColors = [
    palette.ceramic,
    palette.jarBlue,
    palette.celadon,
    palette.jarBrown,
    palette.ceramic,
  ];
  for (let level = 0; level < 3; level++) {
    for (let i = 0; i < 5; i++) {
      const z = -0.42 + i * 0.6 + (level % 2) * 0.08;
      const y = [0.55, 1.28, 2.02][level] + 0.038;
      const radius = 0.125 + ((i + level) % 3) * 0.013;
      const height = 0.27 + ((i + level) % 2) * 0.07;
      const jar = new T.Mesh(jarGeometry, jarColors[(i + level * 2) % 5]);
      jar.position.set(-6.98, y + height / 2, z);
      jar.scale.set(radius, height, radius);
      jar.castShadow = true;
      room.add(jar);
      const lid = new T.Mesh(lidGeometry, palette.brass);
      lid.position.set(-6.98, y + height + 0.012, z);
      lid.scale.set(radius, 0.17, radius);
      lid.castShadow = false;
      room.add(lid);
      addBox(
        room,
        palette.paperLight,
        0.018,
        0.085,
        0.16,
        -6.84,
        y + height * 0.53,
        z,
        {
          shadow: false,
        },
      );
    }
  }
  for (const [z, count] of [
    [1.78, 3],
    [2.22, 2],
  ]) {
    for (let i = 0; i < count; i++)
      addBox(
        room,
        i % 2 ? palette.woodPale : palette.woodLight,
        0.33,
        0.18 + i * 0.045,
        0.31,
        -7.05,
        3.54 + i * 0.09,
        z,
      );
  }

  // 柜台：深色木身、浅木嵌板与厚台面；这就是顾棠候客的收银台。
  const counter = new T.Group();
  counter.name = "收银台";
  counter.userData.kind = "counter";
  room.add(counter);
  addBox(counter, palette.woodDark, 5.58, 0.86, 1.02, 1.5, 0.5, 1.86);
  addBox(counter, palette.wood, 5.86, 0.14, 1.28, 1.5, 0.955, 1.86);
  addBox(counter, palette.woodLight, 5.92, 0.06, 1.33, 1.5, 1.045, 1.86);
  addBox(counter, palette.woodDark, 5.72, 0.1, 1.08, 1.5, 0.16, 1.86);
  for (const x of [-0.02, 1.5, 3.02]) {
    addBox(counter, palette.wood, 1.42, 0.54, 0.065, x, 0.49, 2.39);
    addBox(counter, palette.woodLight, 1.22, 0.38, 0.045, x, 0.49, 2.43);
  }
  addBox(counter, palette.brass, 5.84, 0.036, 0.07, 1.5, 0.865, 2.485, {
    shadow: false,
  });
  // 柜台正前方小招牌。
  const counterSignMap = signTexture("照方抓药", {
    width: 512,
    height: 176,
    fontSize: 96,
    background: "#2d4d43",
    foreground: "#e9cb86",
  });
  const counterSignMat = new T.MeshStandardMaterial({
    map: counterSignMap,
    color: counterSignMap ? 0xffffff : 0x2d4d43,
    roughness: 0.85,
  });
  addPlane(counter, counterSignMat, 1.25, 0.43, 1.5, 0.48, 2.462);

  // 算盘。
  const abacus = new T.Group();
  abacus.name = "算盘";
  abacus.position.set(-0.55, 1.075, 1.79);
  counter.add(abacus);
  addBox(abacus, palette.woodDark, 0.75, 0.045, 0.36, 0, 0.02, 0);
  for (const z of [-0.15, 0.15])
    addBox(abacus, palette.woodLight, 0.75, 0.045, 0.035, 0, 0.05, z);
  for (const x of [-0.36, 0.36])
    addBox(abacus, palette.woodLight, 0.035, 0.045, 0.33, x, 0.05, 0);
  for (let i = 0; i < 5; i++) {
    const x = -0.24 + i * 0.12;
    addBox(abacus, palette.ink, 0.012, 0.017, 0.28, x, 0.075, 0, {
      shadow: false,
    });
    for (let j = 0; j < 3; j++) {
      const bead = spherePart(
        abacus,
        drawerUnit,
        j === 0 ? palette.red : palette.brass,
        x,
        0.1,
        -0.077 + j * 0.077,
        0.031,
        16,
      );
      bead.scale.y = 0.024;
    }
  }

  // 账本、毛笔与一方砚。
  const ledger = new T.Group();
  ledger.name = "账本";
  ledger.position.set(0.55, 1.08, 1.77);
  counter.add(ledger);
  addBox(ledger, palette.redDark, 0.65, 0.035, 0.42, 0, 0, 0);
  addBox(ledger, palette.paperLight, 0.29, 0.024, 0.35, -0.16, 0.029, 0);
  addBox(ledger, palette.paperLight, 0.29, 0.024, 0.35, 0.16, 0.029, 0);
  addBox(ledger, palette.red, 0.024, 0.01, 0.36, 0, 0.025, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      addBox(
        ledger,
        palette.ink,
        0.13 - (i % 2) * 0.025,
        0.004,
        0.012,
        side * 0.16,
        0.043,
        -0.1 + i * 0.063,
        { shadow: false },
      );
    }
  }
  const brush = addBox(
    ledger,
    palette.woodLight,
    0.35,
    0.025,
    0.025,
    0.52,
    0.035,
    -0.11,
    { shadow: false },
  );
  brush.rotation.z = 0.18;
  addBox(ledger, palette.ink, 0.095, 0.028, 0.028, 0.72, 0.07, -0.11, {
    shadow: false,
  }).rotation.z = 0.18;
  addBox(ledger, palette.ink, 0.15, 0.045, 0.13, 0.7, 0.02, 0.14);

  // 钱箱与铜钱。
  const cash = new T.Group();
  cash.name = "钱箱";
  cash.position.set(2.32, 1.077, 1.76);
  counter.add(cash);
  addBox(cash, palette.woodDark, 0.48, 0.15, 0.31, 0, 0.075, 0);
  addBox(cash, palette.woodLight, 0.5, 0.05, 0.33, 0, 0.15, 0);
  addBox(cash, palette.brass, 0.2, 0.075, 0.029, 0, 0.085, 0.16, {
    shadow: false,
  });
  const coinGeometry = new T.CylinderGeometry(0.062, 0.062, 0.025, 12);
  for (const [x, z, y] of [
    [-0.11, 0.05, 0.15],
    [-0.01, -0.02, 0.18],
    [0.1, 0.07, 0.15],
    [0.03, 0.09, 0.18],
  ]) {
    const coin = new T.Mesh(coinGeometry, palette.gold);
    coin.position.set(x, y, z);
    coin.castShadow = false;
    cash.add(coin);
  }

  // 药碾与药杵。
  const mortar = new T.Mesh(
    new T.CylinderGeometry(0.18, 0.13, 0.22, 10),
    palette.ceramic,
  );
  mortar.position.set(3.36, 1.075, 1.72);
  mortar.castShadow = true;
  counter.add(mortar);
  addBox(counter, palette.celadon, 0.19, 0.018, 0.19, 3.36, 1.188, 1.72, {
    shadow: false,
  });
  const pestle = new T.Mesh(
    new T.CylinderGeometry(0.025, 0.036, 0.46, 6),
    palette.woodDark,
  );
  pestle.position.set(3.51, 1.24, 1.76);
  pestle.rotation.z = -0.6;
  pestle.castShadow = true;
  counter.add(pestle);
  // 几包已经抓好的药，纸绳系好。
  for (const [x, z, color] of [
    [4.0, 1.72, palette.paper],
    [4.06, 1.92, palette.egg],
  ]) {
    addBox(counter, color, 0.22, 0.13, 0.28, x, 1.11, z);
    addBox(counter, palette.red, 0.025, 0.135, 0.29, x, 1.11, z, {
      shadow: false,
    });
    addBox(counter, palette.red, 0.225, 0.015, 0.29, x, 1.11, z, {
      shadow: false,
    });
  }

  // 两盏纸灯与温暖的点光源。
  function addLantern(x, y, z, scale = 1) {
    const lantern = new T.Group();
    lantern.name = "药铺纸灯";
    lantern.position.set(x, y, z);
    const cord = new T.Mesh(
      new T.CylinderGeometry(0.012, 0.012, 0.85, 5),
      palette.woodDark,
    );
    cord.position.y = 0.8 + 0.42;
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
    for (const yOff of [0.45, 1.11]) {
      const cap = new T.Mesh(
        new T.CylinderGeometry(0.11 * scale, 0.14 * scale, 0.075, 8),
        palette.woodDark,
      );
      cap.position.y = yOff;
      lantern.add(cap);
    }
    const tassel = addBox(
      lantern,
      palette.red,
      0.035,
      0.23,
      0.035,
      0,
      0.23,
      0,
      { shadow: false },
    );
    tassel.name = "灯穗";
    const light = new T.PointLight(0xffbd75, 1.55 * scale, 8, 2);
    light.position.y = 0.78;
    lantern.add(light);
    room.add(lantern);
  }
  addLantern(-2.0, 3.46, -1.55, 0.95);
  addLantern(5.9, 3.55, -0.65, 0.95);

  // 门边两盆药草。
  function addHerbPot(x, z, scale = 1) {
    const pot = new T.Group();
    pot.position.set(x, 0.04, z);
    pot.scale.setScalar(scale);
    const vase = new T.Mesh(
      new T.CylinderGeometry(0.19, 0.135, 0.29, 9),
      palette.jarBlue,
    );
    vase.position.y = 0.145;
    vase.castShadow = true;
    pot.add(vase);
    const soil = new T.Mesh(
      new T.CylinderGeometry(0.17, 0.17, 0.025, 9),
      palette.woodDark,
    );
    soil.position.y = 0.292;
    pot.add(soil);
    for (let i = 0; i < 5; i++) {
      const leaf = new T.Mesh(
        new T.ConeGeometry(0.085, 0.44, 5),
        i % 2 ? palette.green : palette.greenLight,
      );
      leaf.position.set(
        Math.cos(i * 1.26) * 0.09,
        0.47 + (i % 2) * 0.05,
        Math.sin(i * 1.26) * 0.09,
      );
      leaf.rotation.z = Math.cos(i * 1.26) * 0.28;
      leaf.rotation.x = Math.sin(i * 1.26) * 0.28;
      leaf.castShadow = true;
      pot.add(leaf);
    }
    room.add(pot);
    return pot;
  }
  addHerbPot(-4.95, 3.67, 1.13);
  addHerbPot(5.32, 3.62, 1.04);

  // 掌柜顾棠：站在收银台后，面向客人候着。
  const keeper = resident(5);
  keeper.name = "顾棠";
  keeper.userData.kind = "keeper";
  keeper.userData.role = "掌柜";
  keeper.position.set(1.55, 0.02, 0.58);
  keeper.rotation.y = 0.12;
  keeper.scale.setScalar(0.94);
  scene.add(keeper);
  const headBaseY = keeper.children[0].position.y;

  // 给柜台上的小物件补一道落影，让它们不漂在台面上。
  const floorLine = addBox(
    room,
    palette.woodDark,
    15.1,
    0.02,
    0.055,
    0,
    0.052,
    4.97,
    { shadow: false },
  );
  floorLine.name = "门槛压条";

  function update(time, talking = false) {
    pose(keeper, 5, time, 0, 0);
    // 候客时轻轻呼吸；说话时点头更明显。
    keeper.rotation.y = 0.12 + Math.sin(time * 0.55) * 0.022;
    const head = keeper.children[0];
    head.rotation.x += talking
      ? Math.sin(time * 4.6) * 0.028
      : Math.sin(time * 1.1) * 0.014;
    head.position.y = headBaseY + Math.sin(time * 1.55) * 0.006;
  }

  return { scene, camera, keeper, update };
}

function spherePart(parent, geometry, material, x, y, z, scale, segments = 1) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(scale);
  mesh.userData.segmentHint = segments;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * 浏览器里的室内页面：独立的 canvas、镜头、灯光与 UI。
 * handlers: { onExit(), onShop(), onConsult()→提示文字 }
 */
export function createInteriorPage(handlers) {
  if (typeof document === "undefined") return null;
  const root = document.createElement("section");
  root.id = "house-interior";
  root.className = "house-interior";
  root.hidden = true;
  root.setAttribute("aria-label", "回春药铺内景");
  root.innerHTML = [
    '<div class="interior-stage"></div>',
    '<div class="interior-head">',
    '  <button type="button" class="interior-back paper" data-inside="leave"><kbd>Esc</kbd> 回到西市街口</button>',
    '  <div class="interior-title"><span class="seal">药</span><span><small>西市 · 坐堂问诊</small><strong>回春药铺</strong></span></div>',
    '  <div class="interior-badge paper"><small>今日掌柜</small><b>顾棠</b><span>在收银台候客</span></div>',
    "</div>",
    '<div class="interior-hint">拖动看看 · 滚轮缩放</div>',
    '<button type="button" class="interior-tag" data-inside="talk" hidden>顾棠 · 掌柜</button>',
    '<article class="interior-talk paper" hidden aria-live="polite">',
    '  <button type="button" class="interior-x" data-inside="close-talk" aria-label="收起对话">×</button>',
    '  <small class="interior-kicker">回春药铺 · 掌柜</small>',
    "  <h2>顾棠</h2>",
    '  <p class="interior-line"></p>',
    '  <div class="interior-talk-options">',
    '    <button type="button" class="primary" data-inside="consult">请顾棠看诊</button>',
    '    <button type="button" data-inside="shop">抓药 · 看看药柜</button>',
    '    <button type="button" data-inside="close-talk">只是路过</button>',
    "  </div>",
    "</article>",
    '<footer class="interior-foot paper">',
    "  <div><small>回春药铺 · 收银台</small><p><b>顾棠</b><span>掌柜正在柜后等候接客</span></p></div>",
    '  <div class="interior-actions">',
    '    <button type="button" class="primary" data-inside="talk"><kbd>E</kbd> 与顾棠说话</button>',
    '    <button type="button" data-inside="shop">药柜抓药</button>',
    '    <button type="button" data-inside="leave">离开药铺</button>',
    "  </div>",
    "</footer>",
  ].join("");
  document.body.append(root);

  const stage = root.querySelector(".interior-stage");
  const talk = root.querySelector(".interior-talk");
  const line = root.querySelector(".interior-line");
  const tag = root.querySelector(".interior-tag");
  const greeting = INTERIORS.pharmacy.greeting;
  let activeId = null;
  let built = false;
  let renderer,
    camera,
    scene,
    keeper,
    updateScene,
    paint,
    controls,
    resizeObserver;
  const corner = new T.Vector3();

  function build() {
    if (built) return;
    built = true;
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    stage.append(renderer.domElement);
    ({ scene, camera, keeper, update: updateScene } = buildPharmacyInterior());
    paint = inkPass(renderer);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.75, -0.3);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minZoom = 0.86;
    controls.maxZoom = 2.1;
    controls.minPolarAngle = 0.72;
    controls.maxPolarAngle = 1.34;
    controls.minAzimuthAngle = -0.65;
    controls.maxAzimuthAngle = 0.65;
    controls.update();
    resize();
    renderer.setAnimationLoop((now) => {
      if (!activeId) return;
      updateScene(now / 1000, !talk.hidden);
      controls.update();
      camera.updateMatrixWorld();
      paint(scene, camera, null);
      corner.set(
        keeper.position.x,
        keeper.position.y + 1.72,
        keeper.position.z,
      );
      corner.project(camera);
      tag.style.left = `${((corner.x + 1) * innerWidth) / 2}px`;
      tag.style.top = `${((1 - corner.y) * innerHeight) / 2}px`;
    });
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
  }

  function resize() {
    if (!renderer) return;
    const w = Math.max(1, stage.clientWidth || innerWidth);
    const h = Math.max(1, stage.clientHeight || innerHeight);
    const aspect = w / h;
    const halfHeight = Math.max(5.8, 8.7 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function openTalk() {
    if (!activeId) return;
    line.textContent = "“" + greeting + "”";
    talk.hidden = false;
  }
  function closeTalk() {
    talk.hidden = true;
  }
  function enter(id, options = {}) {
    if (!Object.hasOwn(INTERIORS, id)) return false;
    build();
    activeId = id;
    root.hidden = false;
    tag.hidden = false;
    document.body.classList.add("inside");
    controls.target.set(0, 1.75, -0.3);
    camera.position.set(8.2, 9.2, 13.4);
    camera.zoom = 1;
    controls.update();
    resize();
    if (options.talk !== false) openTalk();
    else closeTalk();
    return true;
  }
  function exit() {
    activeId = null;
    root.hidden = true;
    tag.hidden = true;
    closeTalk();
    document.body.classList.remove("inside");
  }
  function keydown(e) {
    if (e.code === "KeyE") {
      if (talk.hidden) openTalk();
      return true;
    }
    if (e.key === "Escape") {
      if (!talk.hidden) closeTalk();
      else handlers.onExit?.();
      return true;
    }
    return false;
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-inside]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const action = button.dataset.inside;
    if (action === "leave") handlers.onExit?.();
    else if (action === "talk") openTalk();
    else if (action === "close-talk") closeTalk();
    else if (action === "shop") {
      closeTalk();
      handlers.onShop?.();
    } else if (action === "consult") {
      const message = handlers.onConsult?.();
      if (message) line.textContent = "顾棠｜“" + message + "”";
    }
  });

  return {
    enter,
    exit,
    keydown,
    openTalk,
    closeTalk,
    get active() {
      return activeId;
    },
    get talkOpen() {
      return !talk.hidden;
    },
  };
}
