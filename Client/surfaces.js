import * as T from "three";
import { painted } from "./garden.js";
import { rand as r, paint } from "./models.js";
export function surfaces(scene) {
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
  function strip(x, z, y, w, d, map, rotation = 0, repeat = 1) {
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = repeat;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)),
      new T.MeshStandardMaterial({ map }),
    );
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
    120,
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
    6,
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
  for (const z of [0.04, 7.96, -4])
    strip(0, z, 0.002, 48, z === -4 ? 1.3 : 1.6, stone(), 0, 6);
  for (const z of [-8.5, 16.5])
    strip(0, z, 0.006, 17, 2, stone(), Math.PI / 2, 2);
}
