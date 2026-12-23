import * as T from "three";
import { inkPass } from "./ink.js";
import { traveller, pose } from "./villagers.js";
import { mountVolumeStory, volumeSaveKey } from "./volume-story-ui.js";
import { volumeUnlocked } from "./volume-story.js";
import "./jingcheng.css";

const slot = new URLSearchParams(location.search).get("slot") === "2" ? 2 : 1;
for (const link of document.querySelectorAll(".capital-return a")) {
  const url = new URL(link.href);
  url.searchParams.set("slot", slot);
  link.href = url;
}
const sites = {
  street: ["京城南门", "点地面或用方向键沿长街行走，按 E 打开卷册。"],
  dock: ["北河官舫", "官船在河岸交接诏书和四镇账箱。"],
  inn: ["南门客馆", "两卷文书摊在长案上，等候入宫。"],
  tea: ["长街茶楼", "醒木、茶座与听书的木台。"],
  mansion: ["靖王府听雁堂", "旧河图前留着一盏灯。"],
  archive: ["都水监旧档房", "河图沿墙装匣，案上留着待查的残卷。"],
  sluice: ["北河旧闸", "闸房的水位石与值簿可以互证。"],
  gate: ["宫门", "宫门前验印，通政司在阶下收折。"],
  hall: ["金殿", "四镇凭据由此递到御阶前。"],
  bridge: ["云溪归雁桥", "隔年正月十五，归雁桥头的灯亮了。"],
};

const host = document.querySelector("#capital");
const render = new T.WebGLRenderer({ antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 1.5));
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
host.append(render.domElement);
const scene = new T.Scene();
scene.background = new T.Color(0xeee3c9);
const sun = new T.DirectionalLight(0xffe2b4, 2.5);
sun.position.set(-14, 28, 17);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 26,
  bottom: -26,
  far: 65,
});
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, new T.HemisphereLight(0xfff4db, 0x8a7160, 2.1));
const camera = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 120);
camera.position.set(13, 20, 28);
camera.lookAt(0, 1, 0);
const paint = inkPass(render);
const geom = new T.BoxGeometry();
const colors = {
  stone: 0xaca18c,
  edge: 0x726354,
  red: 0x8c4537,
  wood: 0x654330,
  roof: 0x3e5150,
  plaster: 0xe3d6b6,
  gold: 0xd7a452,
  water: 0x4d8285,
  paper: 0xe9d4a0,
};
const mats = Object.fromEntries(
  Object.entries(colors).map(([k, color]) => [
    k,
    new T.MeshStandardMaterial({ color, roughness: 0.91 }),
  ]),
);
const sets = new Map();
let group;
function box(color, x, y, z, w, h, d) {
  const m = new T.Mesh(geom, mats[color]);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = h > 0.19;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
function steps(x, z, w, n) {
  for (let i = 0; i < n; i++)
    box("stone", x, 0.08 * (i + 1), z - 0.34 * i, w, 0.16 * (i + 1), 0.36);
}
function roof(x, y, z, w, d) {
  for (const side of [-1, 1]) {
    const span = d * 0.55;
    const slab = box("roof", x, y + 0.31, z + side * d * 0.24, w, 0.16, span);
    slab.rotation.x = side * 0.39;
    for (let i = 0; i < Math.ceil(w / 0.25); i++) {
      const tile = box(
        "edge",
        x - w * 0.49 + i * 0.25,
        y + 0.4,
        z + side * d * 0.24,
        0.047,
        0.055,
        span,
      );
      tile.rotation.x = side * 0.39;
    }
  }
  box("gold", x, y + 0.66, z, w * 0.93, 0.13, 0.16);
}
function gateway(z, large) {
  const w = large ? 15 : 12,
    h = large ? 6 : 4.8;
  for (const side of [-1, 1]) {
    box("edge", side * (w + 2.4) * 0.34, h / 2, z, w * 0.33, h, 1.6);
    box("red", side * 2.15, h / 2, z, 0.48, h, 0.65);
  }
  box("red", 0, h - 0.34, z, w * 0.65, 0.68, 1.83);
  box("gold", 0, h - 0.86, z + 0.95, 2.6, 0.47, 0.12);
  roof(0, h + 0.13, z, w, 2.89);
}
function table(x, z, w = 2, d = 0.86) {
  for (const dx of [-0.39, 0.39])
    for (const dz of [-0.32, 0.32])
      box("wood", x + w * dx, 0.36, z + d * dz, 0.14, 0.72, 0.16);
  box("wood", x, 0.77, z, w, 0.14, d);
}
function lamp(x, z) {
  box("wood", x, 0.86, z, 0.13, 1.72, 0.13);
  box("gold", x, 1.56, z, 0.39, 0.43, 0.39);
  box("roof", x, 1.83, z, 0.49, 0.13, 0.49);
}
function build(key) {
  group = new T.Group();
  const open = ["street", "dock", "sluice", "gate", "bridge"].includes(key);
  box("edge", 0, -0.18, 0, open ? 32 : 19, 0.35, open ? 28 : 13);
  for (let row = 0; row < (open ? 20 : 10); row++) {
    const count = open ? 16 : 10;
    for (let i = 0; i < count; i++)
      box(
        (row + i) % 5 ? "stone" : "plaster",
        (i - (count - 1) / 2) * (open ? 1.99 : 1.88),
        0.003,
        (row - (open ? 9.5 : 4.5)) * (open ? 1.39 : 1.28),
        open ? 1.96 : 1.85,
        0.045,
        open ? 1.36 : 1.24,
      );
  }
  if (key === "street" || key === "gate") {
    gateway(key === "gate" ? -4 : -7, key === "gate");
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = 7 - i * 4.2;
        lamp(side * 4.65, z);
        if (key === "street") {
          box("plaster", side * 10.8, 1.55, z, 7.3, 3.1, 3.3);
          box("red", side * 10.8, 1.4, z + 1.7, 2.4, 2.8, 0.19);
          roof(side * 10.8, 3.2, z, 7.7, 4.2);
        }
      }
      box("red", side * 10.5, 2.1, -9, 10.5, 4.2, 1.08);
    }
    if (key === "gate") {
      steps(0, -0.7, 5, 6);
      table(3.7, 1.3);
    }
  } else if (key === "bridge") {
    box("water", 0, 0.048, -2, 31, 0.09, 8);
    for (let i = 0; i < 24; i++) {
      const z = -6.6 + i * 0.4,
        y = 0.17 + 0.92 * (1 - ((z + 2) / 4.8) ** 2);
      box("wood", 0, y, z, 4.2, 0.15, 0.41);
      for (const x of [-2, 2]) {
        box("gold", x, y + 0.7, z, 0.09, 0.07, 0.42);
        if (i % 4 === 0) box("red", x, y + 0.4, z, 0.14, 0.86, 0.15);
      }
    }
    for (const x of [-4.9, -2.7, 2.7, 4.9]) lamp(x, 3.5);
  } else if (key === "dock" || key === "sluice") {
    box("water", 0, 0.055, -4, 31, 0.04, 15);
    for (let i = 0; i < 14; i++)
      box("wood", -8 + i * 1.2, 0.18, 3.9, 1.12, 0.18, 1.75);
    if (key === "dock") {
      box("wood", 0, 0.36, -1.4, 9, 0.68, 3.5);
      box("plaster", 0.4, 1.42, -1.4, 5, 1.5, 2.85);
      roof(0.4, 2.18, -1.4, 5.5, 3.4);
      for (const x of [-3.7, 3.75]) lamp(x, -0.25);
    } else {
      for (const x of [-3.6, 3.6]) {
        box("stone", x, 1.5, -2.3, 2.4, 3.05, 5.3);
        for (let i = 0; i < 4; i++)
          box("edge", x - 1.21, 0.3 + i * 0.44, -0.45, 0.04, 0.036, 0.44);
      }
      for (let i = 0; i < 19; i++)
        box("wood", -2.3 + i * 0.25, 1.07, -2, 0.235, 2.1, 0.31);
      box("red", 0, 3.02, -2, 10.1, 0.28, 0.42);
      roof(0, 3.34, -2, 10.5, 3.1);
      table(5.6, 4.4);
      box("paper", 5.5, 0.88, 4.4, 0.5, 0.045, 0.36);
    }
  } else {
    box("plaster", 0, 2.16, -6.45, 19, 4.3, 0.24);
    box("plaster", -9.42, 2.16, -0.03, 0.24, 4.3, 12.82);
    for (const x of [-9.25, -5.55, -1.85, 1.85, 5.55, 9.25])
      box("red", x, 2.17, -6.26, 0.24, 4.34, 0.37);
    box("wood", 0, 4.35, -6.25, 19, 0.26, 0.46);
    box("wood", -9.28, 4.35, -0.03, 0.46, 0.26, 12.82);
    if (key === "hall") {
      box("edge", 0, 0.24, -4.3, 13, 0.46, 3.56);
      steps(0, -1.8, 5, 3);
      box("red", 0, 0.05, 2.4, 3, 0.054, 7.25);
      table(0, -4.42, 4);
      box("gold", 0, 1.67, -5, 1.74, 1.05, 0.3);
      for (const x of [-6.1, -3.9, 3.9, 6.1]) {
        box("red", x, 2, -2.7, 0.37, 4, 0.4);
        lamp(x, 2.3);
      }
    } else if (key === "archive") {
      for (const x of [-6, -2, 2, 6])
        for (const y of [0.4, 1.27, 2.14, 3.01]) {
          box("wood", x, y, -5.73, 3.37, 0.11, 0.81);
          for (let i = 0; i < 6; i++)
            box(
              i % 3 ? "paper" : "red",
              x - 1.4 + i * 0.52,
              y + 0.23,
              -5.65,
              0.45,
              0.37,
              0.59,
            );
        }
      table(-0.5, 0.5, 5, 1.3);
      box("paper", 0, 0.88, 0.47, 1.7, 0.03, 0.85);
    } else if (key === "mansion") {
      box("paper", 0, 2.65, -6.22, 7.8, 2.78, 0.16);
      for (let i = 0; i < 9; i++)
        box(
          "water",
          -2.8 + i * 0.7,
          2.6 + Math.sin(i) * 0.4,
          -6.11,
          0.85,
          0.09,
          0.03,
        ).rotation.z = Math.cos(i) * 0.29;
      table(0, -2.2, 5, 1.4);
      lamp(-2.9, -1.5);
      lamp(2.9, -1.5);
    } else if (key === "tea") {
      box("wood", 0, 0.41, -4.3, 9, 0.8, 3.1);
      table(0, -3.9, 2);
      box("red", 0, 2.6, -6.22, 5.3, 1.2, 0.2);
      for (const x of [-5, 0, 5])
        for (const z of [1.2, 4]) {
          table(x, z, 1.8, 1.2);
          box("stone", x - 0.4, 0.88, z, 0.24, 0.14, 0.24);
        }
    } else {
      for (const x of [-6.5, 6.5]) {
        box("wood", x, 0.46, -3.4, 2.55, 0.52, 4.38);
        box("red", x, 0.83, -3.45, 2.48, 0.26, 4.27);
      }
      table(0, 0, 5, 1.5);
      for (const x of [-1.2, 1.2]) box("paper", x, 0.9, 0, 1.5, 0.09, 1.08);
      lamp(-3.2, 0.6);
    }
  }
  sets.set(key, group);
  return group;
}
const hero = traveller();
scene.add(hero);
const goal = new T.Vector3();
let active,
  stage,
  access = false,
  reader;
const destinations = document.querySelector("#destinations");

function show(key) {
  if (key === active) return;
  if (stage) scene.remove(stage);
  active = key;
  stage = sets.get(key) ?? build(key);
  scene.add(stage);
  hero.position.set(0, 0.035, key === "street" ? 9 : 4.7);
  goal.copy(hero.position);
  document.querySelector("#place").textContent = sites[key][0];
  document.querySelector("#scene-note").textContent = sites[key][1];
  for (const button of destinations.children)
    button.setAttribute("aria-pressed", String(button.dataset.place === key));
}
try {
  const save = JSON.parse(localStorage.getItem(volumeSaveKey(slot)));
  access = volumeUnlocked(save?.hero, "jingcheng");
} catch {}
for (const [key, [label]] of Object.entries(sites)) {
  if (["gate", "hall", "bridge"].includes(key)) continue;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.place = key;
  button.textContent = label;
  button.disabled = !access;
  button.addEventListener("click", () => show(key));
  destinations.append(button);
}
show("street");
reader = mountVolumeStory({ townId: "jingcheng", slot, onScene: show });
if (!access) reader.open();
const ray = new T.Raycaster();
const ground = new T.Plane(new T.Vector3(0, 1, 0), -0.035);
function walk(x, z) {
  goal.x = T.MathUtils.clamp(x, -4, 4);
  goal.z = T.MathUtils.clamp(
    z,
    active === "street"
      ? -6
      : active === "dock" || active === "sluice"
        ? 4
        : 2.6,
    active === "street" ? 11 : 5.8,
  );
}
render.domElement.addEventListener("click", (e) => {
  if (!access || reader.isOpen()) return;
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    camera,
  );
  const hit = ray.ray.intersectPlane(ground, new T.Vector3());
  if (hit) walk(hit.x, hit.z);
});
const keys = new Set();
const movement = new Set([
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
]);
window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (!access || reader.isOpen() || e.target.closest("button,a")) return;
  if (movement.has(key)) {
    e.preventDefault();
    keys.add(key);
  }
  if (key === "e") {
    const index = Math.round((9 - hero.position.z) / 3);
    if (active === "street" && road[index]) show(road[index]);
    else reader.open();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
function resize() {
  const a = innerWidth / innerHeight,
    h = Math.max(10, 15 / a);
  Object.assign(camera, { left: -h * a, right: h * a, top: h, bottom: -h });
  camera.updateProjectionMatrix();
  render.setSize(innerWidth, innerHeight);
}
window.addEventListener("resize", resize);
resize();
let before = 0,
  stride = 0;
render.setAnimationLoop((ms) => {
  const t = ms / 1000,
    dt = Math.min(0.05, t - before);
  before = t;
  if (access && !reader.isOpen()) {
    const dx =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft"));
    const dz =
      Number(keys.has("s") || keys.has("arrowdown")) -
      Number(keys.has("w") || keys.has("arrowup"));
    if (dx || dz) walk(hero.position.x + dx, hero.position.z + dz);
    const distance = hero.position.distanceTo(goal);
    if (distance > 0.015) {
      hero.rotation.y = Math.atan2(
        goal.x - hero.position.x,
        goal.z - hero.position.z,
      );
      const step = Math.min(distance, dt * 4);
      hero.position.lerp(goal, step / distance);
      stride += step * 7;
      pose(hero, 6, t, stride, 1);
    } else pose(hero, 6, t, stride, 0);
  }
  paint(scene, camera);
});
