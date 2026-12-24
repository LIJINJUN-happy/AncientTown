import * as T from "three";
import { box, cone, lantern, flush } from "./models.js";
import { painted } from "./garden.js";
import { places, letters } from "./story.js";
import { finished } from "./journey.js";
import { ground } from "./roads.js";

function sign(scene, word, x, y, z, color, width = 0.52, height = 1.36) {
  const map = painted(128, 320, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 128, 320);
    c.strokeStyle = c.fillStyle = "#ffe6a6";
    c.lineWidth = 5;
    c.strokeRect(7, 7, 114, 306);
    c.font = "bold 82px KaiTi, SimSun, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    [...word].forEach((ch, i) =>
      c.fillText(ch, 64, 25 + ((i + 0.5) * 270) / word.length),
    );
  });
  const m = new T.Mesh(
    new T.BoxGeometry(width, height, 0.055),
    new T.MeshStandardMaterial({ map }),
  );
  m.name = "招牌 · " + word;
  m.userData.sign = word;
  scene.add(m);
  m.position.set(x, y, z);
  return m;
}

export function revival(scene, land, p) {
  const cedar = "#71432b",
    gold = "#e5a443",
    red = "#bf3c26";
  function prop(id) {
    const [, x, z] = places[id];
    return flush(scene, x, ground(x, z), z);
  }
  // 这两块是单层铺面的店招：挂在檐口外沿，顶边在檐瓦最低点之下，
  // 同时把“钱庄 / 杂货”的整块木牌收小到能放进一层檐下。
  sign(scene, "杂货", 4.95, 0.975, 8.41, "#9b4228", 0.46, 1.0);
  sign(scene, "钱庄", -3.03, 0.97, -0.04, "#26625c", 0.46, 1.0);
  const piles = ["beam", "pine", "oak", "elm"].map((id, k) => {
    for (let i = 0; i < 3; i++)
      box(
        ["#9e6038", "#c88a47", "#98643e", "#b17b4e"][k],
        0,
        0.09 + 0.17 * i,
        0,
        1.32 - i * 0.12,
        0.16,
        0.49,
        i * 0.08,
      );
    for (const x of [-0.34, 0.34]) box(red, x, 0.28, 0, 0.073, 0.54, 0.59);
    return [id, prop(id)];
  });
  const notes = Object.keys(letters).map((id) => {
    box("#fff1cc", 0, 0.28, 0, 0.43, 0.28, 0.055);
    box(red, 0, 0.28, 0.032, 0.09, 0.09, 0.018);
    box(cedar, 0, 0.085, 0, 0.49, 0.17, 0.26);
    return [id, prop(id)];
  });
  for (const x of [-0.43, 0.43]) box(cedar, x, 0.47, 0, 0.12, 0.97, 0.13);
  for (let j = 0; j < 4; j++)
    box("#b1773d", 0, 0.16 + j * 0.18, 0, 0.84, 0.14, 0.12);
  prop("sluice");
  box("#817e69", 0, 0.16, 0, 1.24, 0.31, 0.65);
  box("#a6a493", 0, 0.84, 0, 0.91, 1.42, 0.39);
  prop("stone");
  sign(scene, "归雁碑", 0.84, 0.91, -19, "#474d44", 0.48, 1.17);
  for (const id of ["pot", "grain"]) {
    box(cedar, 0, 0.24, 0, 1, 0.42, 0.57);
    cone(id === "pot" ? "#38444a" : "#ecce8e", 0, 0.56, 0, 0.21, 0.34, 0.37);
    prop(id);
  }
  for (const s of [-1, 1]) {
    box(cedar, 0.64 * s, 0.49, 0, 0.067, 0.99, 0.067);
    box(red, 0, 0.68, 0, 1.28, 0.11, 0.084);
    for (let j = -2; j <= 2; j++)
      box(gold, j * 0.25, 0.68, 0.05, 0.11, 0.12, 0.03, 0.15);
  }
  const fence = prop("bridge");
  for (let i = -2; i <= 2; i++)
    box("#715039", i * 0.2, 0.3, 0, 0.18, 0.6, 0.44);
  box("#a68458", 0, 0.54, 0, 1.14, 0.08, 0.53);
  const shutter = prop("stall");
  for (let i = 0; i < 12; i++)
    box("#8a6749", -13.08 + i * 0.576, 0.014, -1.86, 0.51, 0.05, 3.93);
  const mud = flush(scene);
  for (let j = 0; j < 3; j++)
    box("#70aea3", -13.07 + j * 2.23, 0.16, -1.86, 0.13, 0.05, 3.92);
  const channels = flush(scene);
  for (const x of [1.62, 3.28]) {
    box(cedar, x, 0.99, 0.56, 0.065, 2.02, 0.065);
    lantern(x, 1.8, 0.56);
  }
  for (let i = 0; i < 5; i++) lantern(-7.12 + 0.57 * i, 1.38, 8.44);
  const market = flush(scene);
  const banner = sign(scene, "同渡面", 3.3, 1.23, 0.61, "#96311e");
  const charity = sign(scene, "施粥", 1.62, 1.11, 0.61, "#35655a", 0.39, 0.87);
  const trade = sign(scene, "商旅", 1.62, 1.11, 0.61, "#76462e", 0.39, 0.87);
  for (const x of [-7.6, -4.45]) {
    cone("#884d33", x, 0.23, 8.57, 0.18, 0.44, 0.24);
    for (let i = -1; i <= 1; i++)
      cone("#3c7752", x + i * 0.115, 0.54, 8.57, 0.093, 0.54, 0.034);
    lantern(x, 1.11, 8.57);
  }
  const home = flush(scene);
  // Two lines of lanterns follow the arch, with one oil lamp afloat per family.
  for (const s of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      const z = 4 + i * 1.06,
        y = ground(0, z);
      box(cedar, s * 0.89, y + 0.82, z, 0.045, 1.66, 0.045);
      box(gold, s * 0.89, y + 1.64, z, 0.38, 0.039, 0.052);
      lantern(s * 1.04, y + 1.45, z);
    }
  const arch = flush(scene);
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 ? -1 : 1) * (1.69 + ((i * 2.47) % 9.28)),
      z = 1.52 + ((i * 3.71) % 5.1);
    cone("#a44022", x, 0, z, 0.122, 0.096, 0.16);
    cone("#f8c576", x, 0.105, z, 0.099, 0.145, 0.075);
    cone("#ffe586", x, 0.214, z, 0.053, 0.126);
  }
  const lamps = flush(scene);
  const light = new T.PointLight(0xffaa55, 4, 6);
  light.position.set(0, 2.9, 4);
  scene.add(light);
  return (t) => {
    land.bridge.visible = finished(p, "repair");
    fence.visible = !land.bridge.visible;
    // 稻香田的四档样貌由 upgrades.js 按 town.levels[0] 绘制。旧秧田与湿地遮罩
    // 改为隐藏，水渠仍是“修渠疏水”主线给这片田留下的可见成果。
    channels.visible = finished(p, "water");
    land.crops.visible = false;
    mud.visible = false;
    market.visible = banner.visible = land.stalls.visible = finished(p, "open");
    charity.visible = market.visible && p.route === "kitchen";
    trade.visible = market.visible && p.route === "trade";
    shutter.visible = !market.visible;
    home.visible = finished(p, "house");
    lamps.visible = arch.visible = light.visible = finished(p, "festival");
    lamps.position.y = -0.34 + 0.025 * Math.sin(t * 1.6);
    lamps.position.x = 0.16 * Math.sin(t * 0.46);
    for (const [id, m] of piles) m.visible = !p.found.includes(id);
    for (const [id, m] of notes) m.visible = !p.notes.includes(id);
  };
}
