// 卷五《金殿灯书》的京城章图：一张城墙围合的京城总图，连着十处可入的旧景建筑。
// 视口正交镜头、墨线渲染与行走沿用首版骨架；总图与各景的建筑、灯火、水另行深度绘制。
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { inkPass } from "./ink.js";
import { traveller, pose } from "./villagers.js";
import { mountVolumeStory, volumeSaveKey } from "./volume-story-ui.js";
import { volumeUnlocked } from "./volume-story.js";
import {
  buildCapitalScene,
  CAPITAL_CITY_PLACES,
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
const camera = new T.OrthographicCamera(-16, 16, 10, -10, -220, 400);
camera.position.set(13, 20, 28);
camera.lookAt(0, 1, 0);
camera.updateMatrixWorld();
const paint = inkPass(render);
const hero = traveller();
scene.add(hero);
const goal = new T.Vector3();

const controls = new OrbitControls(camera, render.domElement);
controls.enableZoom = false;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.minPolarAngle = 0.3;
controls.maxPolarAngle = 1.16;
const walkButton = document.querySelector("#city-walk");
const keys = new Set();
let roaming = false;
let path = [];
const sceneCache = new Map();
function toggleRoam(value) {
  roaming = value;
  document.body.classList.toggle("roaming", value);
  controls.enablePan = !value;
  hint.innerHTML = value ? "方向键 / WASD 行走　点击地面寻路　<kbd>Tab</kbd> 全景" : "拖动旋转　右键平移　<kbd>Tab</kbd> 漫步";
  walkButton.textContent = value ? "返回全景" : "漫步";
  walkButton.setAttribute("aria-pressed", String(value));
  keys.clear();
  path = [];
  goal.copy(hero.position);
  const target = value
    ? hero.position.clone()
    : new T.Vector3(...CAPITAL_SITES.city.target);
  if (value) target.y += 0.75;
  controls.target.copy(target);
  camera.position.copy(target).add(new T.Vector3(13, 19, 28));
  controls.update();
  setZoom(value ? 2.3 : CAPITAL_SITES.city.zoom);
  updateCityLabels();
}
walkButton.addEventListener("click", () => {
  if (active === "city" && !reader?.isOpen()) toggleRoam(!roaming);
  walkButton.blur();
});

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
const citySpotHost = document.querySelector("#capital-spots");
const hint = document.querySelector(".capital-hint");
const placesToggle = document.querySelector("#places-toggle");
placesToggle.addEventListener("click", () => {
  destinations.hidden = !destinations.hidden;
  placesToggle.setAttribute("aria-expanded", String(!destinations.hidden));
});
document.querySelector("#story-toggle").addEventListener("click", () => reader.open());
document.querySelector("#zoom-in").addEventListener("click", () => setZoom(zoom * 1.28));
document.querySelector("#zoom-out").addEventListener("click", () => setZoom(zoom / 1.28));
document.querySelector("#zoom-reset").addEventListener("click", () => {
  if (active === "city") toggleRoam(roaming);
  else showReset();
});
function showReset() {
  const site = CAPITAL_SITES[active];
  controls.target.set(...site.target);
  camera.position.copy(controls.target).add(new T.Vector3(13,19,28));
  controls.update();
  setZoom(site.zoom ?? 1);
}
const STORY_KEYS = new Set(["gate", "hall", "bridge"]);
const LOOK_DEFAULT = CAPITAL_SITES.city.look;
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
    return JSON.parse(localStorage.getItem(volumeSaveKey(slot)) || "null")
      ?.hero;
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
  if (!STORY_KEYS.has(key)) return true;
  if (!access) return false;
  const p = progress();
  if (key === "gate") return p >= 9;
  if (key === "hall") return p >= 10;
  if (key === "bridge") return p >= 18;
  return true;
}
const zoomRange = () =>
  active === "city" ? (roaming ? [1.1, 4] : [0.12, 1.45]) : [0.7, 2.05];
function setZoom(value) {
  const [lo, hi] = zoomRange();
  zoom = T.MathUtils.clamp(value, lo, hi);
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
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
function fitSunShadow(key) {
  // 京城总图扩成两坊一街后需要更宽的阴影正交盒；回到旧景时恢复原有精度。
  const wide = key === "city";
  Object.assign(sun.shadow.camera, {
    left: wide ? -88 : -24,
    right: wide ? 88 : 24,
    top: wide ? 66 : 26,
    bottom: wide ? -66 : -26,
    far: wide ? 150 : 65,
  });
  sun.shadow.camera.updateProjectionMatrix();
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
  if (noteList) for (const b of noteList.children) b.disabled = false;
}
function setPressed() {
  for (const button of destinations.children)
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.place === active),
    );
}
function friendlyName(key) {
  return CAPITAL_SITES[key]?.name || key;
}

const floorRay = new T.Raycaster();
const downward = new T.Vector3(0, -1, 0);
function placeFeet() {
  if (active === "city") {
    hero.position.y = current.streets.height(hero.position.x, hero.position.z);
    return;
  }
  floorRay.ray.origin.copy(hero.position);
  floorRay.ray.origin.y += 0.24;
  floorRay.ray.direction.copy(downward);
  floorRay.far = 0.65;
  const hit = floorRay
    .intersectObjects(current.floorMeshes, false)
    .find((hit) => hit.face?.normal.y > 0.6);
  if (hit) hero.position.y = hit.point.y;
}

function show(key) {
  const site = CAPITAL_SITES[key];
  if (!site) return;
  if (key === active) {
    setPressed();
    return;
  }
  // 卷中三景只有随着卷册进度才放进导航；onScene 触发的瞬间进度已到当前节。
  if (STORY_KEYS.has(key) && !storyAccessible(key)) return;
  if (stage) scene.remove(stage);
  active = key;
  roaming = false;
  document.body.classList.remove("roaming");
  controls.enablePan = true;
  keys.clear();
  path = [];
  walkButton.hidden = key !== "city";
  walkButton.textContent = "漫步";
  walkButton.setAttribute("aria-pressed", "false");
  if (!sceneCache.has(key)) sceneCache.set(key, buildCapitalScene(key));
  current = sceneCache.get(key);
  stage = current.group;
  scene.add(stage);
  if (key !== "city" && !current.floorMeshes) {
    stage.updateMatrixWorld(true);
    current.floorMeshes = [];
    stage.traverse((m) => {
      if (m.isMesh && !m.material.transparent) current.floorMeshes.push(m);
    });
  }
  applyLook(site.look);
  fitSunShadow(key);
  const [cx, cy, cz] = site.target || [0, 1, 0];
  camera.position.set(cx + 13, cy + 19, cz + 28);
  controls.target.set(cx, cy, cz);
  controls.update();
  camera.updateMatrixWorld();
  const [hx, hy, hz] = site.hero || [0, 0.035, 4.7];
  hero.position.set(hx, hy, hz);
  hero.scale.setScalar(key === "city" ? 0.78 : 0.58);
  placeFeet();
  hero.rotation.set(0, 0, 0);
  goal.copy(hero.position);
  zoom = site.zoom ?? 1;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  document.body.dataset.scene = key;
  document.querySelector("#place").textContent = site.name;
  document.querySelector("#scene-note").textContent = site.note;
  if (hint)
    hint.innerHTML =
      key === "city"
        ? "拖动旋转　右键平移　<kbd>Tab</kbd> 漫步"
        : "点地面 / 方向键行走　·　滚轮缩放　·　<kbd>E</kbd> 打开卷册";
  if (sceneIndex)
    sceneIndex.textContent = `${String(CAPITAL_SCENE_KEYS.indexOf(key) + 1).padStart(2, "0")} / ${String(CAPITAL_SCENE_KEYS.length).padStart(2, "0")}`;
  refreshDestinations();
  setPressed();
  showNotes(site);
  updateCityLabels();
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
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

const cityLabels = new Map();
if (citySpotHost) {
  for (const place of CAPITAL_CITY_PLACES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "capital-city-spot";
    button.dataset.place = place.key;
    button.textContent = place.name;
    button.title = `进入 · ${CAPITAL_SITES[place.key].name}`;
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      show(place.key);
    });
    citySpotHost.append(button);
    cityLabels.set(place.key, { button, place });
  }
}
const projectedCityPoint = new T.Vector3();
function updateCityLabels() {
  if (!citySpotHost) return;
  const visible = active === "city" && !(reader && reader.isOpen());
  citySpotHost.hidden = !visible;
  if (!visible) return;
  const labelScale = zoom < 0.21 ? 0.86 : 1;
  for (const { button, place } of cityLabels.values()) {
    projectedCityPoint.set(place.x, place.y, place.z).project(camera);
    const x = Math.round(((projectedCityPoint.x + 1) * innerWidth) / 2);
    const y = Math.round(((1 - projectedCityPoint.y) * innerHeight) / 2);
    const nearby =
      !roaming ||
      Math.hypot(hero.position.x - place.x, hero.position.z - place.z) < 6;
    const inView =
      nearby &&
      projectedCityPoint.z > -1 &&
      projectedCityPoint.z < 1 &&
      x > 42 &&
      x < innerWidth - 42 &&
      y > 58 &&
      y < innerHeight - 62;
    button.hidden = !inView || !storyAccessible(place.key);
    button.disabled = !storyAccessible(place.key);
    if (inView)
      button.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px) scale(${labelScale})`;
  }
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
  button.addEventListener("click", () => {
    show(key);
    destinations.hidden = true;
    placesToggle.setAttribute("aria-expanded", "false");
  });
  destinations.append(button);
}
show("city");
// 放在首景之后挂载：`?story=1` 会自动打开卷册，它的 onScene 能立刻把场景切到当前节点。
reader = mountVolumeStory({ townId: "jingcheng", slot, onScene: show });

const requestedScene = params.get("scene");
if (requestedScene && CAPITAL_SITES[requestedScene]) show(requestedScene);
refreshDestinations();
if (active === "city" && params.get("roam") === "1" && !reader.isOpen())
  toggleRoam(true);

const ray = new T.Raycaster();
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
function walk(x, z) {
  const range = WALK[active] || { x: [-4, 4], z: [-1, 11] };
  goal.x = T.MathUtils.clamp(x, range.x[0], range.x[1]);
  goal.z = T.MathUtils.clamp(z, range.z[0], range.z[1]);
}
let down;
render.domElement.addEventListener("pointerdown", (e) => {
  down = [e.clientX, e.clientY];
});
render.domElement.addEventListener("click", (e) => {
  if (
    reader.isOpen() ||
    !down ||
    Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5
  )
    return;
  if (active === "city" && !roaming) return;
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    camera,
  );
  const hit = ray.ray.intersectPlane(ground, new T.Vector3());
  if (!hit) return;
  if (roaming) {
    path = current.streets.route(
      hero.position.x,
      hero.position.z,
      hit.x,
      hit.z,
    );
    goal.copy(hero.position);
  } else walk(hit.x, hit.z);
});
render.domElement.addEventListener(
  "wheel",
  (e) => {
    if (reader.isOpen()) return;
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.09 : 1 / 1.09));
  },
  { passive: false },
);
render.domElement.addEventListener("dblclick", () => {
  setZoom(roaming ? 2.3 : (CAPITAL_SITES[active]?.zoom ?? 1));
});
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
  if (reader.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (key === "tab" && active === "city") {
    e.preventDefault();
    toggleRoam(!roaming);
    return;
  }
  if (key === "escape" && roaming) {
    toggleRoam(false);
    return;
  }
  if (movement.has(key)) {
    e.preventDefault();
    keys.add(key);
  }
  if (key === "e") reader.open();
  if (e.key === "=" || e.key === "+") {
    setZoom(zoom * 1.1);
  }
  if (e.key === "-") {
    setZoom(zoom / 1.1);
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

const goalOffset = new T.Vector3();
let before = 0,
  stride = 0;
render.setAnimationLoop((ms) => {
  const t = ms / 1000,
    dt = Math.min(0.05, t - before);
  before = t;
  if (current) current.update(t, dt);
  if (active === "city" && !roaming && !reader.isOpen()) {
    const dx = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft"));
    const dz = Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup"));
    const yaw = controls.getAzimuthalAngle();
    const delta = new T.Vector3(dx * Math.cos(yaw) + dz * Math.sin(yaw), 0, dz * Math.cos(yaw) - dx * Math.sin(yaw)).multiplyScalar(dt * 25);
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
  }
  if (!reader.isOpen() && (roaming || active !== "city")) {
    const dx =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft"));
    const dz =
      Number(keys.has("s") || keys.has("arrowdown")) -
      Number(keys.has("w") || keys.has("arrowup"));
    if (roaming) {
      if (dx || dz) {
        path = [];
        const yaw = controls.getAzimuthalAngle();
        const step = (dt * 4.2) / Math.hypot(dx, dz);
        const x =
          hero.position.x + (dx * Math.cos(yaw) + dz * Math.sin(yaw)) * step;
        const z =
          hero.position.z + (dz * Math.cos(yaw) - dx * Math.sin(yaw)) * step;
        goal.copy(hero.position);
        if (current.streets.open(x, goal.z)) goal.x = x;
        if (current.streets.open(goal.x, z)) goal.z = z;
      } else if (path.length && hero.position.distanceTo(goal) < 0.016) {
        const [x, z] = path.shift();
        goal.set(x, hero.position.y, z);
      }
    } else if (dx || dz)
      walk(hero.position.x + dx * 0.25, hero.position.z + dz * 0.25);
    const distance = hero.position.distanceTo(goal);
    if (distance > 0.015) {
      hero.rotation.y = Math.atan2(
        goal.x - hero.position.x,
        goal.z - hero.position.z,
      );
      const step = Math.min(distance, dt * 4.2);
      hero.position.lerp(goal, step / distance);
      placeFeet();
      goal.y = hero.position.y;
      stride += step * 7;
      pose(hero, 6, t, stride, 1);
    } else pose(hero, 6, t, stride, 0);
    if (roaming) {
      const delta = goalOffset.copy(hero.position);
      delta.y += 0.75;
      delta.sub(controls.target);
      camera.position.add(delta);
      controls.target.add(delta);
      controls.update();
    }
  }
  updateCityLabels();
  paint(scene, camera);
});
