import { finishRoom } from "./room-finishes.js";
import { fitInterior, layouts } from "./interior-layout.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { pose, resident } from "./villagers.js";
import { inkPass } from "./ink.js";
import { indoorActor } from "./interior-actors.js";
import { createBarkDirector, createBarkLayer } from "./ambient-barks.js";
import { roomVoice } from "./bark-lines.js";
import { createInteriorWalk } from "./interior-walk.js";
import { YUNXI_EXTRA_INTERIORS } from "./yunxi-extra-interiors.js";
import { YUNXI_EXTRA_BUILDERS } from "./yunxi-extra-builders.js";
import { YUNXI_CIVIC_INTERIORS } from "./civic-interiors.js";
import { CIVIC_INTERIOR_BUILDERS } from "./civic-builders.js";
import {
  buildGeneralStoreInterior,
  buildGrainShopInterior,
  buildSilkShopInterior,
  buildSmithyInterior,
  buildTeahouseInterior,
} from "./interior-shops.js";

// 可进入的室内场景。第一间是西市回春药铺：顾棠在收银台后候客。
// 室内只是主游戏页面里的独立小场景（切走外景并暂停室外时钟），不新增页面加载、
// 不把主角坐标改成室内坐标，也不改服务端移动地图或存档结构。
const YUNXI_BASE_INTERIORS = Object.freeze({
  pharmacy: Object.freeze({
    id: "pharmacy",
    name: "回春药铺",
    seal: "药",
    area: "西市",
    subtitle: "坐堂问诊",
    keeper: "顾棠",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在收银台候客",
    greeting:
      "客官里边请。外头风冷，先暖暖手。看诊、抓药都在这张柜台前，您今日哪里不舒坦？",
    exitLabel: "回到西市街口",
    shopLabel: "抓药 · 看看药柜",
    workLabel: "请顾棠看诊",
    workSite: "回春药铺",
    footKicker: "回春药铺 · 收银台",
    footNote: "掌柜正在柜后等候接客",
    accent: "#2d5a4e",
  }),
  smith: Object.freeze({
    id: "smith",
    name: "铁匠铺",
    seal: "铁",
    area: "东市",
    subtitle: "炉火正旺",
    keeper: "铁山",
    role: "铁匠",
    badgeTitle: "当炉铁匠",
    badgeNote: "在砧前掌锤",
    greeting:
      "客官里边请。炉火正旺，我正给这把锄头收口。打农具，还是挑件趁手的铁器？",
    exitLabel: "回到东市街口",
    shopLabel: "挑件铁器 · 看看货架",
    workLabel: "请铁山打件农具",
    workSite: "铁匠铺",
    footKicker: "铁匠铺 · 炉前",
    footNote: "铁山在砧前掌锤，徒弟阿炭在添炭拉风箱",
    accent: "#a3532c",
  }),
  grainShop: Object.freeze({
    id: "grainShop",
    name: "丰年米铺",
    seal: "米",
    area: "西市",
    subtitle: "新米满仓",
    keeper: "田丰",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在米柜后量米",
    greeting:
      "客官来量米？今年新晒的稻谷，粒粒干爽。开仓的新米也在柜上，您先瞧瞧。",
    exitLabel: "回到西市街口",
    shopLabel: "看看新米 · 看看米铺",
    workLabel: "开仓购新米",
    workSite: "丰年米铺",
    footKicker: "丰年米铺 · 米柜",
    footNote: "田丰在米柜后量米，伙计小穗在仓边翻晒",
    accent: "#98722b",
  }),
  teahouse: Object.freeze({
    id: "teahouse",
    name: "听雨茶楼",
    seal: "茶",
    area: "南岸",
    subtitle: "听雨品茗",
    keeper: "叶清",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在茶柜后温壶",
    greeting: "客官楼上坐。新到的雨前茶刚滚，正好听檐前雨声。您想喝哪一壶？",
    exitLabel: "回到南岸茶楼门口",
    shopLabel: "看看茶单 · 买茶",
    workLabel: "请叶清烹茶待客",
    workSite: "听雨茶楼",
    footKicker: "听雨茶楼 · 茶柜",
    footNote: "叶清在茶柜后温壶，茶博士阿茗正在堂里斟茶",
    accent: "#2e665c",
  }),
  silkShop: Object.freeze({
    id: "silkShop",
    name: "锦绣坊",
    seal: "绣",
    area: "南岸",
    subtitle: "绫罗新裁",
    keeper: "柳绣",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在绣架前理线",
    greeting: "客官来得巧，新染的春衫刚上架。想挑料子，还是看绣样？",
    exitLabel: "回到南岸锦绣坊门口",
    shopLabel: "看看绫罗绸缎",
    workLabel: "交一批织锦",
    workSite: "锦绣坊",
    footKicker: "锦绣坊 · 绣架",
    footNote: "柳绣在绣架前理线，学徒阿绢正往货架送绸",
    accent: "#9f4a56",
  }),
  general: Object.freeze({
    id: "general",
    name: "云溪杂货铺",
    seal: "货",
    area: "柳溪渡口",
    subtitle: "柴米油盐",
    keeper: "周有余",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在柜台后理货",
    greeting: "客官随便看。针头线脑、灯油纸笔，过日子的物件咱这儿都齐备。",
    exitLabel: "回到柳溪渡口",
    shopLabel: "看看杂货 · 挑些日用",
    footKicker: "云溪杂货铺 · 柜台",
    footNote: "周有余在柜台后理账，伙计阿福在货架前补货",
    accent: "#4b6a80",
  }),
});
export const INTERIORS = Object.freeze({
  ...YUNXI_BASE_INTERIORS,
  ...YUNXI_EXTRA_INTERIORS,
  ...YUNXI_CIVIC_INTERIORS,
});

/** 只有可进入的房屋才会走这套室内页。 */
export function hasInterior(id) {
  return Object.hasOwn(INTERIORS, id);
}

export const INTERIOR_BUILDERS = Object.freeze({
  pharmacy: buildPharmacyInterior,
  smith: buildSmithyInterior,
  grainShop: buildGrainShopInterior,
  teahouse: buildTeahouseInterior,
  silkShop: buildSilkShopInterior,
  general: buildGeneralStoreInterior,
  ...YUNXI_EXTRA_BUILDERS,
  yamen: CIVIC_INTERIOR_BUILDERS.yamen,
  yunxiBunShop: CIVIC_INTERIOR_BUILDERS.yunxiBunShop,
  yunxiArmory: CIVIC_INTERIOR_BUILDERS.yunxiArmory,
});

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
  fitInterior(room, palette, "pharmacy");
  scene.add(room);

  // 房间地板、墙裙与主墙。
  addBox(room, palette.floorDark, 15.5, 0.17, 10.8, 0, -0.085, -0.1, {
    shadow: false,
  });
  finishRoom(room, palette, addBox);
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
  // 药童阿苓：在百子柜、药罐架与前厅之间慢慢巡一圈，到点做点手头活。
  const apprenticeModel = resident(8);
  apprenticeModel.name = "阿苓";
  apprenticeModel.userData.role = "药童";
  apprenticeModel.scale.setScalar(0.82);
  scene.add(apprenticeModel);
  const apprentice = indoorActor({
    model: apprenticeModel,
    name: "阿苓",
    role: "药童",
    seed: 11,
    start: 2,
    speed: 0.48,
    firstDelay: 2.2,
    nodes: [
      { x: -5.55, z: 1.0, face: -Math.PI / 2, work: "arrange", dwell: 3.2 },
      { x: -5.0, z: 3.0, face: 0.7, work: "sweep", dwell: 3.8 },
      { x: -1.6, z: 3.25, face: Math.PI, work: "sort", dwell: 3.6 },
      { x: 3.3, z: 3.2, face: Math.PI, work: "arrange", dwell: 3.2 },
      { x: 5.75, z: 2.6, face: 2.5, work: "write", dwell: 2.7 },
      { x: 5.75, z: -1.4, face: Math.PI, work: "polish", dwell: 3.2 },
      { x: -2.0, z: -3.3, face: Math.PI, work: "sort", dwell: 3.8 },
    ],
  });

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

  let lastTime;
  function update(time, talking = false) {
    const dt =
      lastTime === undefined ? 0 : Math.max(0, Math.min(0.1, time - lastTime));
    lastTime = time;
    pose(keeper, 5, time, 0, 0);
    // 候客时轻轻呼吸；说话时点头更明显。
    keeper.rotation.y = 0.12 + Math.sin(time * 0.55) * 0.022;
    const head = keeper.children[0];
    head.rotation.x += talking
      ? Math.sin(time * 4.6) * 0.028
      : Math.sin(time * 1.1) * 0.014;
    head.position.y = headBaseY + Math.sin(time * 1.55) * 0.006;
    apprentice.update(dt, time, talking);
  }

  return {
    scene,
    camera,
    keeper,
    actors: [
      { name: "顾棠", role: "掌柜", primary: true, model: keeper },
      apprentice,
    ],
    update,
  };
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
 * 缓存各间室内场景，切换时只换当前场景/Controls/人物标签，不刷新页面。
 * handlers: { onExit(), onShop()→可选提示文字, onConsult()→提示文字 }
 * registry 可传 { rooms, builders }；缺省用云溪的 INTERIORS / INTERIOR_BUILDERS。
 */
export function createInteriorPage(handlers, registry = {}) {
  if (typeof document === "undefined") return null;
  const rooms = registry.rooms ?? INTERIORS;
  const builders = registry.builders ?? INTERIOR_BUILDERS;
  const root = document.createElement("section");
  root.id = "house-interior";
  root.className = "house-interior";
  root.hidden = true;
  root.innerHTML = [
    '<div class="interior-stage"></div>',
    '<div class="interior-head">',
    '  <button type="button" class="interior-back paper" data-inside="leave"><kbd>Esc</kbd> <span class="interior-exit-label"></span></button>',
    '  <div class="interior-title"><span class="seal interior-seal"></span><span><small class="interior-subtitle"></small><strong class="interior-name"></strong></span></div>',
    '  <div class="interior-badge paper"><small class="interior-badge-title"></small><b class="interior-badge-name"></b><span class="interior-badge-note"></span></div>',
    "</div>",
    '<div class="interior-hint">WASD / 方向键走动 · Shift 快走 · 点地面寻路 · 靠近后按 E</div>',
    '<div class="interior-tags"></div>',
    '<article class="interior-talk paper" hidden aria-live="polite">',
    '  <button type="button" class="interior-x" data-inside="close-talk" aria-label="收起对话">×</button>',
    '  <small class="interior-kicker"></small>',
    '  <h2 class="interior-speaker"></h2>',
    '  <p class="interior-line"></p>',
    '  <div class="interior-talk-options">',
    '    <button type="button" class="primary" data-inside="consult"></button>',
    '    <button type="button" data-inside="shop"></button>',
    '    <button type="button" data-inside="close-talk">只是路过</button>',
    "  </div>",
    "</article>",
    '<footer class="interior-foot paper">',
    '  <div><small class="interior-foot-kicker"></small><p><b class="interior-foot-name"></b><span class="interior-foot-note"></span></p></div>',
    '  <div class="interior-actions">',
    '    <button type="button" class="primary" data-inside="talk"><kbd>E</kbd> <span class="interior-talk-label"></span></button>',
    '    <button type="button" data-inside="shop" class="interior-shop-label"></button>',
    '    <button type="button" data-inside="leave">离开</button>',
    "  </div>",
    "</footer>",
    '<button type="button" class="interior-prompt paper" data-inside="interact" hidden></button>',
  ].join("");
  document.body.append(root);
  const barkLayer = createBarkLayer({ container: root });

  const stage = root.querySelector(".interior-stage");
  const tagContainer = root.querySelector(".interior-tags");
  const talk = root.querySelector(".interior-talk");
  const line = root.querySelector(".interior-line");
  const speaker = root.querySelector(".interior-speaker");
  const kicker = root.querySelector(".interior-kicker");
  const consultButton = root.querySelector('[data-inside="consult"]');
  const shopButtons = [...root.querySelectorAll('[data-inside="shop"]')];
  const promptButton = root.querySelector(".interior-prompt");

  let activeId = null;
  let activeEntry = null;
  let heroModel = null;
  let lastFrame = null;
  let promptText = "";
  let renderer = null;
  let paint = null;
  let resizeObserver = null;
  const entries = new Map();
  const corner = new T.Vector3();
  const tagSlots = [];
  const barkSeen = new Map();
  const followOffset = new T.Vector3();
  const walkRay = new T.Raycaster();
  const walkNdc = new T.Vector2();
  const walkPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const walkHit = new T.Vector3();
  let walkPointer = null;

  function ensureRenderer() {
    if (renderer) return;
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    stage.append(renderer.domElement);
    renderer.domElement.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !activeEntry) return;
      walkPointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    renderer.domElement.addEventListener("pointerup", (e) => {
      const start = walkPointer;
      walkPointer = null;
      if (
        !start ||
        !activeEntry ||
        e.pointerId !== start.id ||
        !talk.hidden ||
        Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6
      )
        return;
      const rect = renderer.domElement.getBoundingClientRect();
      walkNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      walkRay.setFromCamera(walkNdc, activeEntry.camera);
      if (walkRay.ray.intersectPlane(walkPlane, walkHit))
        activeEntry.walk.goToPoint(walkHit.x, walkHit.z);
    });
    renderer.domElement.addEventListener("pointercancel", () => {
      walkPointer = null;
    });
    window.addEventListener("keyup", (e) => {
      activeEntry?.walk?.keyup(e);
    });
    window.addEventListener("blur", () => {
      activeEntry?.walk?._clearHeld();
    });
    paint = inkPass(renderer);
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    renderer.setAnimationLoop((now) => {
      if (!activeEntry) {
        lastFrame = null;
        return;
      }
      const sec = now / 1000;
      const dt =
        lastFrame === null ? 0 : Math.max(0, Math.min(0.1, sec - lastFrame));
      lastFrame = sec;
      const talking = !talk.hidden;
      activeEntry.walk.update(dt, sec, activeEntry.camera, !talking);
      if (activeEntry.walk) {
        followOffset.subVectors(
          activeEntry.camera.position,
          activeEntry.controls.target,
        );
        activeEntry.controls.target.set(
          activeEntry.walk.x,
          1.15,
          activeEntry.walk.z,
        );
        activeEntry.camera.position
          .copy(activeEntry.controls.target)
          .add(followOffset);
      }
      activeEntry.update(sec, !talk.hidden);
      activeEntry.controls.update();
      activeEntry.camera.updateMatrixWorld();
      paint(activeEntry.scene, activeEntry.camera, null);
      updatePrompt();
      barkSeen.clear();
      tagSlots.length = 0;
      for (const [index, tag] of activeEntry.tags.entries()) {
        corner.set(
          tag.actor.model.position.x,
          tag.y,
          tag.actor.model.position.z,
        );
        corner.project(activeEntry.camera);
        const sx = ((corner.x + 1) * innerWidth) / 2;
        const sy = ((1 - corner.y) * innerHeight) / 2;
        const width =
          innerWidth < 620
            ? 62
            : 28 + (tag.actor.name.length + tag.actor.role.length + 3) * 13;
        const x = T.MathUtils.clamp(
          sx,
          width / 2 + 5,
          innerWidth - width / 2 - 5,
        );
        let y = sy;
        for (let attempt = 0; attempt < tagSlots.length; attempt++) {
          if (
            !tagSlots.some(
              (p) =>
                Math.abs(x - p.x) < (width + p.width) / 2 &&
                Math.abs(y - p.y) < 32,
            )
          )
            break;
          y -= 34;
        }
        const on = sx > 0 && sx < innerWidth && y > 65 && sy < innerHeight - 35;
        tag.element.hidden = !on;
        if (!on) continue;
        tagSlots.push({ x, y, width });
        tag.element.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
        tag.x = x;
        tag.yScreen = y;
        if (
          !talking &&
          corner.z > -1 &&
          corner.z < 1 &&
          sx > 20 &&
          sx < innerWidth - 20 &&
          sy > 84 &&
          sy < innerHeight - 90
        ) {
          barkSeen.set(
            index,
            Math.hypot(
              tag.actor.model.position.x - activeEntry.controls.target.x,
              tag.actor.model.position.z - activeEntry.controls.target.z,
            ),
          );
        }
      }
      const activeBark = activeEntry.barks.update(sec, barkSeen, {
        enabled: !talking,
        allowNear: true,
        allowFar: true,
      });
      if (!activeBark) {
        barkLayer.hide();
        return;
      }
      const tag = activeEntry.tags[activeBark.id];
      if (!tag) {
        barkLayer.hide();
        return;
      }
      if (tag.element.hidden) {
        barkLayer.hide();
        return;
      }
      barkLayer.show(activeBark.text, {
        kind: activeBark.kind,
        speaker: tag.actor.name,
      });
      // 椅子/人物的大名牌仍在头顶；气泡再抬高一个名牌的高度，尾巴指向人物。
      barkLayer.move(tag.x, tag.yScreen - tag.element.offsetHeight - 9);
    });
  }

  function makeControls(camera) {
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.75, -0.3);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minZoom = 0.74;
    controls.maxZoom = 2.1;
    controls.minPolarAngle = 0.72;
    controls.maxPolarAngle = 1.34;
    controls.minAzimuthAngle = -0.65;
    controls.maxAzimuthAngle = 0.65;
    controls.update();
    return controls;
  }

  const talkCounts = Object.create(null);
  function makeTags(actors, id) {
    return actors.map((actor, index) => {
      const element = document.createElement("button");
      element.className = "interior-tag" + (actor.primary ? "" : " minor");
      element.textContent = actor.name;
      const role = document.createElement("span");
      role.textContent = " · " + actor.role;
      element.append(role);
      element.setAttribute("aria-label", actor.name + " · " + actor.role);
      element.title = actor.role;
      element.type = "button";
      element.dataset.inside = "talk";
      element.dataset.talk = String(index);
      const box = new T.Box3().setFromObject(actor.model);
      return { actor, element, y: box.max.y + 0.06 };
    });
  }

  function getEntry(id) {
    if (entries.has(id)) return entries.get(id);
    const builder = builders[id];
    if (!builder) return null;
    const built = builder();
    const roomConfig = rooms[id];
    const speakerLines = built.actors.map((actor, index) => ({
      id: index,
      lines: roomVoice(id, roomConfig, actor),
    }));
    const walk = createInteriorWalk(id, built, {
      rooms,
      onTalk: (index) => openTalk(index),
      onStairs: (target) => enter(target, { from: id, talk: false }),
      onExit: () => handlers.onExit?.(),
    });
    const entry = {
      ...built,
      walk,
      speakerLines,
      controls: makeControls(built.camera),
      tags: makeTags(built.actors, id),
      barks: createBarkDirector({
        speakers: speakerLines,
        nearRadius: 11,
        nearCooldown: [22, 36],
        farRange: [0.1, 20],
        farCooldown: [28, 46],
        farGap: [6, 11],
        firstDelay: [2, 3.6],
        duration: [2.4, 3.5],
      }),
    };
    entries.set(id, entry);
    return entry;
  }

  function focusWalkCamera() {
    const { camera, controls } = activeEntry;
    const { walk } = activeEntry;
    controls.target.set(walk.x, 1.15, walk.z);
    camera.position.set(walk.x + 5.4, 9.4, walk.z + 13.8);
    // 手机竖屏沿用旧画幅会把人缩得很小；竖屏时从一开始就贴近主角一些。
    camera.zoom = innerWidth < 700 ? 2.05 : 1.35;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function resize() {
    if (!renderer || !activeEntry) return;
    const w = Math.max(1, stage.clientWidth || innerWidth);
    const h = Math.max(1, stage.clientHeight || innerHeight);
    const aspect = w / h;
    const halfHeight = Math.max(5.95, 9.65 / aspect);
    const shift = aspect < 0.88 ? -halfHeight * 0.21 : -halfHeight * 0.012;
    activeEntry.camera.left = -halfHeight * aspect;
    activeEntry.camera.right = halfHeight * aspect;
    activeEntry.camera.top = halfHeight + shift;
    activeEntry.camera.bottom = -halfHeight + shift;
    activeEntry.camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function applyRoom(room) {
    root.dataset.interior = room.id;
    root.setAttribute("aria-label", `${room.name}内景`);
    root.style.setProperty("--interior-accent", room.accent ?? "#2d5a4e");
    root.querySelector(".interior-exit-label").textContent = room.exitLabel;
    root.querySelector(".interior-seal").textContent = room.seal;
    root.querySelector(".interior-subtitle").textContent =
      `${room.area} · ${room.subtitle}`;
    root.querySelector(".interior-name").textContent = room.name;
    root.querySelector(".interior-badge-title").textContent = room.badgeTitle;
    root.querySelector(".interior-badge-name").textContent = room.keeper;
    root.querySelector(".interior-badge-note").textContent = room.badgeNote;
    root.querySelector(".interior-talk-label").textContent =
      `与${room.keeper}说话`;
    for (const button of shopButtons) {
      button.textContent = room.shopLabel;
      button.hidden = false;
    }
    consultButton.hidden = !room.workLabel;
    consultButton.textContent = room.workLabel ?? "";
    root.querySelector(".interior-foot-kicker").textContent = room.footKicker;
    root.querySelector(".interior-foot-name").textContent = room.keeper;
    root.querySelector(".interior-foot-note").textContent = room.footNote;
    kicker.textContent = `${room.name} · ${room.role}`;
    speaker.textContent = room.keeper;
  }

  function updatePrompt() {
    const prompt =
      talk.hidden && activeEntry ? activeEntry.walk.getPrompt() : null;
    if (!prompt) {
      if (!promptButton.hidden) promptButton.hidden = true;
      promptText = "";
      return;
    }
    if (prompt.label !== promptText) {
      promptButton.textContent = "E　" + prompt.label;
      promptText = prompt.label;
    }
    promptButton.hidden = false;
  }

  function openTalk(actorIndex) {
    if (!activeId) return;
    activeEntry?.walk?.halt();
    promptButton.hidden = true;
    const room = rooms[activeId];
    const actors = activeEntry?.actors ?? [];
    const primaryIndex = Math.max(
      0,
      actors.findIndex((actor) => actor.primary),
    );
    const chosen =
      Number.isInteger(actorIndex) &&
      actorIndex >= 0 &&
      actorIndex < actors.length
        ? actorIndex
        : primaryIndex;
    const actor = actors[chosen];
    const primary = chosen === primaryIndex || !actor;
    const key = activeId + ":" + chosen;
    const round = talkCounts[key] ?? 0;
    talkCounts[key] = round + 1;
    const lines = activeEntry.speakerLines[chosen].lines;
    if (primary) {
      kicker.textContent = `${room.name} · ${room.role}`;
      speaker.textContent = room.keeper;
      line.textContent =
        "“" +
        (round === 0 ? room.greeting : lines[(round - 1) % lines.length]) +
        "”";
    } else {
      kicker.textContent = `${room.name} · ${actor.role}`;
      speaker.textContent = actor.name;
      line.textContent = "“" + lines[round % lines.length] + "”";
    }
    consultButton.hidden = !primary || !room.workLabel;
    for (const button of shopButtons) button.hidden = !primary;
    for (const [index, tag] of activeEntry.tags.entries())
      tag.element.setAttribute("aria-pressed", String(index === chosen));
    talk.hidden = false;
  }

  function closeTalk() {
    for (const tag of activeEntry?.tags ?? [])
      tag.element.removeAttribute("aria-pressed");
    talk.hidden = true;
    for (const button of shopButtons) button.hidden = false;
  }

  function enter(id, options = {}) {
    if (!Object.hasOwn(rooms, id)) return false;
    ensureRenderer();
    const entry = getEntry(id);
    if (!entry) return false;
    entry.barks.clear();
    barkLayer.hide();
    if (activeEntry) {
      activeEntry.controls.enabled = false;
      activeEntry.walk.halt();
      activeEntry.walk.detachHero();
    }
    if (heroModel?.parent) heroModel.parent.remove(heroModel);
    heroModel = null;
    entry.controls.enabled = true;
    activeEntry = entry;
    activeId = id;
    root.hidden = false;
    document.body.classList.add("inside");
    applyRoom(rooms[id]);
    tagContainer.replaceChildren(...entry.tags.map((tag) => tag.element));
    entry.walk.enter(options.from ?? null);
    heroModel = handlers.heroModel?.() ?? null;
    if (heroModel) entry.walk.attachHero(heroModel);
    focusWalkCamera();
    lastFrame = null;
    promptText = "";
    promptButton.hidden = true;
    entry.camera.updateMatrixWorld();
    resize();
    if (options.talk !== false) openTalk();
    else closeTalk();
    return true;
  }

  function exit() {
    activeEntry?.barks.clear();
    barkLayer.hide();
    activeEntry?.walk?.halt();
    activeEntry?.walk?.detachHero();
    if (heroModel?.parent) heroModel.parent.remove(heroModel);
    heroModel = null;
    promptButton.hidden = true;
    promptText = "";
    lastFrame = null;
    if (activeEntry) activeEntry.controls.enabled = false;
    activeEntry = null;
    activeId = null;
    root.hidden = true;
    tagContainer.replaceChildren();
    closeTalk();
    document.body.classList.remove("inside");
  }

  function keydown(e) {
    if (!talk.hidden) {
      if (e.code === "KeyE") {
        openTalk();
        return true;
      }
      if (e.key === "Escape") {
        closeTalk();
        return true;
      }
      return false;
    }
    if (e.code === "KeyE") {
      activeEntry?.walk?.interact();
      return true;
    }
    if (e.key === "Escape") {
      handlers.onExit?.();
      return true;
    }
    return activeEntry?.walk?.keydown(e) ?? false;
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-inside]");
    if (!button || !activeId) return;
    event.preventDefault();
    event.stopPropagation();
    const action = button.dataset.inside;
    if (action === "interact") {
      activeEntry?.walk?.interact();
    } else if (action === "leave") handlers.onExit?.();
    else if (action === "talk") {
      const actors = activeEntry?.actors ?? [];
      const speakerIndex = button.dataset.talk;
      const primaryIndex = Math.max(
        0,
        actors.findIndex((actor) => actor.primary),
      );
      const index =
        speakerIndex === undefined ? primaryIndex : Number(speakerIndex);
      if (activeEntry?.walk?.goToActor(index)) return;
      openTalk(index);
    } else if (action === "close-talk") closeTalk();
    else if (action === "shop") {
      if (talk.hidden) openTalk();
      const message = handlers.onShop?.();
      if (typeof message === "string" && message) {
        line.textContent = "“" + message + "”";
      } else {
        closeTalk();
      }
    } else if (action === "consult") {
      const message = handlers.onConsult?.();
      if (message) line.textContent = "“" + message + "”";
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
