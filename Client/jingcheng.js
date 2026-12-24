// 卷五《金殿灯书》的京城章图：十处可切换的小场景（前端布景，不是经营镇）。
// 视口正交镜头、墨线渲染与行走沿用首版骨架；每景的建筑、灯火、水与 UI 另行深度绘制。
import * as T from "three";
import { inkPass } from "./ink.js";
import { traveller, pose } from "./villagers.js";
import {
  mountVolumeStory,
  volumeSaveKey,
} from "./volume-story-ui.js";
import { volumeUnlocked } from "./volume-story.js";
import {
  buildCapitalScene,
  CAPITAL_SCENE_KEYS,
  CAPITAL_SITES,
} from "./jingcheng-scenes.js";
import "./jingcheng.css";

const slot = new URLSearchParams(location.search).get("slot") === "2" ? 2 : 1;
const params = new URLSearchParams(location.search);
for (const link of document.querySelectorAll(".capital-return a")) {
  const url = new URL(link.href);
  url.searchParams.set("slot", slot);
  link.href = url;
}

const host = document.querySelector("#capital");
const render = new T.WebGLRenderer({ antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
host.append(render.domElement);
const scene = new T.Scene();
scene.background = new T.Color(0xefe0c1);
const sun = new T.DirectionalLight(0xffe2b4, 2.5);
sun.position.set(-14, 28, 17);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 26,
  bottom: -26,
  far: 65,
  near: 0.5,
});
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.035;
sun.shadow.camera.updateProjectionMatrix();
const hemi = new T.HemisphereLight(0xfff4db, 0x8a7160, 2.1);
scene.add(sun, sun.target, hemi);
const camera = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 120);
camera.position.set(13, 20, 28);
camera.lookAt(0, 1, 0);
camera.updateMatrixWorld();
const paint = inkPass(render);
const hero = traveller();
scene.add(hero);
const goal = new T.Vector3();

let active = null;
let stage = null;
let current = null;
let access = false;
let reader;
let zoom = 1;
const destinations = document.querySelector("#destinations");
const noteList = document.querySelector("#capital-note-list");
const noteText = document.querySelector("#capital-note-text");
const sceneIndex = document.querySelector("#scene-index");
const STORY_KEYS = new Set(["gate", "hall", "bridge"]);
const LOOK_DEFAULT = CAPITAL_SITES.street.look;
// 走路的范围。每景的可走区域按它的布景来收，免得人一脚踩进河里或穿到供桌后面。
const WALK = {
  street: { x: [-4.5, 4.5], z: [-2.0, 12.1] },
  dock: { x: [-4.2, 4.2], z: [7.1, 12.2] },
  inn: { x: [-3.6, 3.6], z: [-0.7, 5.75] },
  tea: { x: [-3.7, 3.7], z: [-0.2, 5.95] },
  mansion: { x: [-3.8, 3.8], z: [-0.7, 5.95] },
  archive: { x: [-3.7, 3.7], z: [-0.2, 5.9] },
  sluice: { x: [-4.5, 4.5], z: [8.1, 11.6] },
  gate: { x: [-4.2, 4.2], z: [2.8, 11.3] },
  hall: { x: [-3.4, 3.4], z: [2.4, 6.7] },
  bridge: { x: [-2.2, 2.2], z: [6.0, 10.6] },
};

const heroFromSave = () => {
  try {
    return JSON.parse(localStorage.getItem(volumeSaveKey(slot)) || "null")?.hero;
  } catch {
    return null;
  }
};
const progress = () => {
  const heroSave = heroFromSave();
  try {
    return Number(heroSave?.volumeStory?.jingcheng?.step) || 0;
  } catch {
    return 0;
  }
};
function storyAccessible(key) {
  if (!access) return false;
  const p = progress();
  if (key === "gate") return p >= 9;
  if (key === "hall") return p >= 10;
  if (key === "bridge") return p >= 18;
  return true;
}
function applyLook(look = LOOK_DEFAULT) {
  const l = look || LOOK_DEFAULT;
  scene.background = new T.Color(l.bg);
  scene.fog =
    l.fog === undefined
      ? null
      : new T.Fog(l.fog, l.fogNear ?? 30, l.fogFar ?? 80);
  sun.color.setHex(l.sunColor);
  sun.intensity = l.sunIntensity;
  hemi.color.setHex(l.sky);
  hemi.groundColor.setHex(l.ground);
  hemi.intensity = l.hemi;
}
function showNotes(site) {
  if (!noteList) return;
  noteList.replaceChildren();
  const items = site.landmarks || [];
  let chosen = 0;
  const draw = () => {
    for (const [i, button] of [...noteList.children].entries())
      button.setAttribute("aria-pressed", String(i === chosen));
    if (noteText) noteText.textContent = items[chosen]?.[1] || "";
  };
  for (const [i, item] of items.entries()) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "capital-note-button";
    b.textContent = item[0];
    b.title = item[1];
    b.addEventListener("click", () => {
      chosen = i;
      draw();
    });
    noteList.append(b);
  }
  draw();
}
function refreshDestinations() {
  for (const button of destinations.children) {
    button.disabled = !storyAccessible(button.dataset.place);
  }
  if (noteList)
    for (const b of noteList.children) b.disabled = false;
}
function setPressed() {
  for (const button of destinations.children)
    button.setAttribute("aria-pressed", String(button.dataset.place === active));
}
function friendlyName(key) {
  return CAPITAL_SITES[key]?.name || key;
}

function show(key) {
  const site = CAPITAL_SITES[key];
  if (!site) return;
  if (key === active) {
    setPressed();
    return;
  }
  // 卷中三景只有随着卷册进度才放进导航；onScene 触发的瞬间进度已到当前节。
  // 未解锁时仍画出长街作卷册的背景（与旧版一致），只是所有去处按钮都锁着。
  if ((!access && key !== "street") || (STORY_KEYS.has(key) && !storyAccessible(key)))
    return;
  if (stage) scene.remove(stage);
  active = key;
  current = buildCapitalScene(key);
  stage = current.group;
  scene.add(stage);
  applyLook(site.look);
  const [hx, hy, hz] = site.hero || [0, 0.035, 4.7];
  hero.position.set(hx, hy, hz);
  hero.rotation.set(0, 0, 0);
  goal.copy(hero.position);
  zoom = site.zoom ?? 1;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  document.body.dataset.scene = key;
  document.querySelector("#place").textContent = site.name;
  document.querySelector("#scene-note").textContent = site.note;
  if (sceneIndex)
    sceneIndex.textContent = `${String(CAPITAL_SCENE_KEYS.indexOf(key) + 1).padStart(2, "0")} / ${String(CAPITAL_SCENE_KEYS.length).padStart(2, "0")}`;
  refreshDestinations();
  setPressed();
  showNotes(site);
  // 轻轻换景：画布淡入并上提一点，旧场景直接替换、不闪白。
  try {
    render.domElement.animate(
      [
        { opacity: 0.32, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0px)" },
      ],
      { duration: 380, easing: "cubic-bezier(.2,.75,.3,1)" },
    );
  } catch {}
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

// 卷册入口保持在 chapters 的同一份卷内进度上；打开卷册时 onScene 直接切景。
try {
  const save = JSON.parse(localStorage.getItem(volumeSaveKey(slot)) || "null");
  access = volumeUnlocked(save?.hero, "jingcheng");
} catch {}
for (const [key, site] of Object.entries(CAPITAL_SITES)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.place = key;
  button.textContent = site.name;
  button.title =
    key === "gate"
      ? "宫门 · 沿卷册到第 10 节后开启"
      : key === "hall"
        ? "金殿 · 沿卷册到第 11 节后开启"
        : key === "bridge"
          ? "云溪归雁桥 · 卷五完卷后开启"
          : site.note;
  if (STORY_KEYS.has(key)) button.classList.add("is-story");
  button.disabled = !storyAccessible(key);
  button.addEventListener("click", () => show(key));
  destinations.append(button);
}
show("street");
// 放在首景之后挂载：`?story=1` 会自动打开卷册，它的 onScene 能立刻把场景切到当前节点。
reader = mountVolumeStory({ townId: "jingcheng", slot, onScene: show });
if (!access) reader.open();
const requestedScene = params.get("scene");
if (access && requestedScene && CAPITAL_SITES[requestedScene]) show(requestedScene);
refreshDestinations();

const ray = new T.Raycaster();
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
function walk(x, z) {
  const range = WALK[active] || { x: [-4, 4], z: [-1, 11] };
  goal.x = T.MathUtils.clamp(x, range.x[0], range.x[1]);
  goal.z = T.MathUtils.clamp(z, range.z[0], range.z[1]);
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
render.domElement.addEventListener(
  "wheel",
  (e) => {
    if (!access || reader.isOpen()) return;
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom * (e.deltaY < 0 ? 1.09 : 1 / 1.09), 0.7, 2.05);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  },
  { passive: false },
);
render.domElement.addEventListener("dblclick", () => {
  zoom = CAPITAL_SITES[active]?.zoom ?? 1;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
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
  if (key === "e") reader.open();
  if (e.key === "=" || e.key === "+") {
    zoom = Math.min(2.05, zoom * 1.1);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  if (e.key === "-") {
    zoom = Math.max(0.7, zoom / 1.1);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
function resize() {
  const a = innerWidth / innerHeight;
  const h = Math.max(10, 15 / a);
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
  if (current) current.update(t, dt);
  if (access && !reader.isOpen()) {
    const dx =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft"));
    const dz =
      Number(keys.has("s") || keys.has("arrowdown")) -
      Number(keys.has("w") || keys.has("arrowup"));
    if (dx || dz) walk(hero.position.x + dx * 0.25, hero.position.z + dz * 0.25);
    const distance = hero.position.distanceTo(goal);
    if (distance > 0.015) {
      hero.rotation.y = Math.atan2(
        goal.x - hero.position.x,
        goal.z - hero.position.z,
      );
      const step = Math.min(distance, dt * 4.2);
      hero.position.lerp(goal, step / distance);
      stride += step * 7;
      pose(hero, 6, t, stride, 1);
    } else pose(hero, 6, t, stride, 0);
  }
  paint(scene, camera);
});
