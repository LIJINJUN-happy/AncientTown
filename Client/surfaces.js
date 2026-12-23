import * as T from "three";
import { painted } from "./garden.js";
import { rand as r, paint } from "./models.js";
import { addSnowShader } from "./season-material.js";
// 屋顶瓦片 UV 使用这张墨瓦纹理。邻镇独立页面没有 surfaces() 的街道，但仍需要这层瓦纹，
// 否则 models.roof 的瓦面会显示成纯白。
export function applyRoofTiles() {
  paint.map = painted(512, 512, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 512, 512);
    for (let x = 4; x < 500; x += 17)
      for (let y = 0; y < 500; y += 32) {
        c.fillStyle = ["#45565a", "#536262", "#596c70", "#516069"][
          Math.floor(r() * 4)
        ];
        c.fillRect(x, y, 17, 32);
        c.fillStyle = "#263536";
        c.fillRect(x, y, 4, 32);
        c.fillRect(x, y + 29, 17, 3);
        c.fillStyle = "#94a099";
        c.fillRect(x + 5, y, 3, 31);
        c.fillRect(x + 4, y + 28, 13, 2);
      }
    c.fillStyle = "#fff";
    c.fillRect(0, 504, 32, 8);
  });
  paint.needsUpdate = true;
}

// 街道铺石的唯一结构表：surfaces() 用它铺路面，rain-puddles.js 也用同一批
// 长条/小巷来选雨后积水的位置，免得路面改了而水洼留在草里。
export const PAVED_AREAS = Object.freeze([
  ...[0.04, 7.96, -4, -18, 18].map((z) => ({
    x: 0,
    z,
    y: 0.002,
    along: 84,
    across: z === -4 ? 1.3 : 1.6,
    rotation: 0,
    texture: "pave",
    repeat: 10,
  })),
  ...[-26, 0, 26].flatMap((x) =>
    [-12, 20].map((z) => ({
      x,
      z,
      y: 0.006,
      along: 25,
      across: 1.8,
      rotation: Math.PI / 2,
      texture: "path",
      repeat: 3,
    })),
  ),
  ...[
    [-30, 20.9],
    [-11, 20.9],
    [16, 20.9],
    [29, 15.1],
    [-16, -20.9],
    [18, -20.9],
    [-34, -2],
    [-23, -2],
    [23, -2],
    [35, -4.8],
  ].map(([x, z]) => ({
    x,
    z,
    y: 0.01,
    along: 6,
    across: 1.24,
    rotation: Math.PI / 2,
    texture: "lane",
    repeat: 1,
  })),
]);

export function surfaces(scene) {
  applyRoofTiles();
  function strip(x, z, y, w, d, map, rotation = 0, repeat = 1) {
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = repeat;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)),
      new T.MeshStandardMaterial({ map }),
    );
    if (y > -0.2) addSnowShader(m.material, "ground");
    m.rotation.order = "YXZ";
    m.rotation.x = -Math.PI / 2;
    m.rotation.y = rotation;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  strip(
    0,
    4,
    -0.38,
    300,
    6,
    painted(1536, 512, (c) => {
      const gradient = c.createLinearGradient(0, 0, 0, 512);
      for (const [p, color] of [
        [0, "#296359"],
        [0.12, "#568d7e"],
        [0.46, "#92c9b1"],
        [0.68, "#80baab"],
        [0.95, "#589486"],
        [1, "#326757"],
      ])
        gradient.addColorStop(p, color);
      c.fillStyle = gradient;
      c.fillRect(0, 0, 1536, 512);
      for (let i = 0; i < 3300; i++) {
        let x = r() * 1536,
          y = r() * 512;
        c.strokeStyle = i % 3 ? "#19484227" : "#fffbd747";
        c.lineWidth = r() * 2.5;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 15, y + r() * 6, x + r() * 80, y);
        c.stroke();
      }
      for (let i = 0; i < 40; i++) {
        let x = r() * 1536,
          y = i % 2 ? r() * 47 : 512 - r() * 54;
        for (let j = 0; j < 11; j++) {
          let u = x + r() * 115,
            v = y + 40 * r() - 20,
            a = r() * 14 + 4;
          c.fillStyle = ["#326956", "#578c56", "#8ba954", "#a3bb66"][j % 4];
          c.beginPath();
          c.moveTo(u, v);
          c.arc(u, v, a, j, j + 5.78);
          c.fill();
          c.strokeStyle = "#335d49";
          c.stroke();
        }
        if (i % 3 === 0)
          for (let j = -2; j <= 2; j++) {
            c.fillStyle = j % 2 ? "#ea8091" : "#ffd4c9";
            c.beginPath();
            c.ellipse(x + 52 + j * 4, y, 5, 12, j * 0.45, 0, 7);
            c.fill();
          }
      }
    }),
    0,
    15,
  );
  function stone() {
    return painted(1024, 192, (c) => {
      c.fillStyle = "#9b9986";
      c.fillRect(0, 0, 1024, 192);
      for (let i = 0; i < 5; i++)
        for (let j = -1; j < 12; j++) {
          let x = j * 96 + (i % 2) * 48;
          c.fillStyle = ["#c8bfa6", "#e1d8bf", "#d2cdb7", "#dad2b9"][
            Math.floor(r() * 4)
          ];
          c.beginPath();
          c.roundRect(x, i * 38.4, 94, 36, 4);
          c.fill();
          c.fillStyle = "#fff5de";
          c.fillRect(x + 4, i * 38.4, 85, 2);
        }
      for (let i = 0; i < 5100; i++) {
        c.fillStyle = "#76644730";
        c.fillRect(r() * 1024, r() * 192, r() * 7, 2);
      }
    });
  }
  const pave = stone();
  const path = stone();
  const lane = stone();
  for (const area of PAVED_AREAS)
    strip(
      area.x,
      area.z,
      area.y,
      area.along,
      area.across,
      area.texture === "pave" ? pave : area.texture === "path" ? path : lane,
      area.rotation,
      area.repeat,
    );
  for (const [x, z, word, color, front = 0] of [
    [-23, -4.14, "藥", "#1d564c"],
    // 米铺的绿白遮阳棚伸到檐口外；单字牌必须再让出 0.45 米，
    // 才不会被棚面挡住（其它四块直接贴檐口）。
    [-34, -4.14, "米", "#aa5225", 0.45],
    [23, -4.1, "鐵", "#243c4c"],
    [-11, 25.32, "茶", "#355c3b"],
    [16, 26.68, "錦", "#9c4046"],
  ]) {
    const map = painted(128, 240, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 128, 240);
      c.strokeStyle = c.fillStyle = "#ffe1a1";
      c.lineWidth = 4;
      c.strokeRect(7, 7, 114, 226);
      c.font = "bold 96px KaiTi,serif";
      c.textAlign = "center";
      c.fillText(word, 64, 151);
      for (let y of [36, 204]) c.fillRect(37, y, 54, 4);
    });
    const sign = new T.Mesh(
      new T.BoxGeometry(0.66, 1.27, 0.07),
      new T.MeshStandardMaterial({ map }),
    );
    // 单字店招挂在正对檐口的外沿，而不是悬在街心。以最近的那栋铺面为锚：
    // 高处的檐瓦到墙顶 0.94 米，檐口最低点约在墙顶 -0.14 米；招牌顶边留
    // 0.15 米余量，贴着檐口但不穿瓦。1 层铺会放得较低，2 层铺在高檐下。
    const house = scene.children
      .filter((m) => m.userData.house)
      .reduce((best, m) => {
        const h = m.userData.house;
        const d = Math.hypot(h.x - (x - 1.83), h.z - (z + 0.1));
        return !best || d < best.d ? { house: h, d } : best;
      }, null).house;
    sign.userData.sign = word;
    sign.name = "店招 · " + word;
    const signX = x - 1.83;
    const signZ = house.z + house.d / 2 + 0.6 + front;
    sign.position.set(
      signX,
      0.24 + (house.floors || 1) * 1.38 - 0.15 - 1.27 / 2,
      signZ,
    );
    scene.add(sign);
  }
}
