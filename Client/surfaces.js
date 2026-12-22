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
  for (const z of [0.04, 7.96, -4, -18, 18])
    strip(0, z, 0.002, 84, z === -4 ? 1.3 : 1.6, pave, 0, 10);
  for (const x of [-26, 0, 26])
    for (const z of [-12, 20])
      strip(x, z, 0.006, 25, 1.8, path, Math.PI / 2, 3);
  // Small paths into the orchards and workshops.
  const lane = stone();
  for (const [x, z] of [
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
  ])
    strip(x, z, 0.01, 6, 1.24, lane, Math.PI / 2, 1);
  for (const [x, z, word, color] of [
    [-23, -4.14, "藥", "#1d564c"],
    [-34, -4.14, "米", "#aa5225"],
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
    sign.position.set(x - 1.83, 1.65, z + 0.1);
    scene.add(sign);
  }
}
