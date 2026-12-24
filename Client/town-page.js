import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { townArt } from "./town-art.js";
import { townHud } from "./town-hud.js";
import { inkPass } from "./ink.js";
import { otherTownById } from "./othertowns.js";
import { qinglanLandscape, linjiangLandscape } from "./townpages.js";
import { linjiangActivities } from "./linjiang-life.js";
import { qinglanActivities } from "./qinglan-life.js";
import { shiguLandscape, shiguScenery } from "./shigu-scene.js";
import { shiguActivities } from "./shigu-life.js";
import { traveller, resident, pose } from "./villagers.js";
import { applyRoofTiles } from "./surfaces.js";
import { createInteriorPage } from "./interior.js";
import { interiorsForTown, TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";
import { regionalOutfitChannels } from "./inventory/wardrobe.js";
import { createRegionalOutfitShop } from "./regional-outfit-shop.js";
import "./interior.css";
import "./barks.css";
import { createBarkDirector, createBarkLayer } from "./ambient-barks.js";
import { townBarkLines } from "./bark-lines.js";
import { createTownRoam } from "./town-roam.js";
import { mountVolumeStory } from "./volume-story-ui.js";
import { chooseTownWeather, isNightWeather, readTownClock } from "./town-atmosphere.js";

const townId = document.body.dataset.town;
const town = otherTownById[townId];
if (!town) throw new Error("unknown town page: " + townId);
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const slot = params.get("slot") === "2" ? 2 : 1;

// ── 文案、导航与存档槽位 ─────────────────────────────────────────────────────
const guide = townHud(town, slot);
mountVolumeStory({ townId, slot });
document.title = `${town.name} · ${town.subtitle} | 云溪镇`;

// ── 渲染器、镜头与各自的光 ────────────────────────────────────────────────────
const host = $("#scene");
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
host.append(renderer.domElement);

const scene = new T.Scene();
const paint = inkPass(renderer);
// 石鼓镇是草棚顶：不铺青岚 / 临江的瓦面贴图，让红砖房与草檐的固有色出来。
if (townId !== "shigu") applyRoofTiles();
let life = null;
if (townId === "qinglan") {
  qinglanLandscape(scene);
  life = qinglanActivities(scene, town.npcs || []);
} else if (townId === "linjiang") {
  linjiangLandscape(scene);
  life = linjiangActivities(scene, town.npcs || []);
} else if (townId === "shigu") {
  shiguLandscape(scene);
  life = shiguActivities(scene, town.npcs || []);
} else {
  throw new Error("unknown town scene: " + townId);
}

const hemi = new T.HemisphereLight(0xffffff, 0xb5b0a0, 1.2);
const sun = new T.DirectionalLight(0xffffff, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 24,
  bottom: -24,
  near: 0.5,
  far: 155,
});
scene.add(hemi, sun, sun.target);

const looks = {
  qinglan: {
    mist: {
      bg: 0xf5e6ce,
      near: 48,
      far: 86,
      sunColor: 0xffe6bb,
      sunIntensity: 2.05,
      sky: 0xf3ede2,
      ground: 0xa69a88,
      hemiIntensity: 1.84,
    },
    clear: {
      bg: 0xe6dcc8,
      near: 61,
      far: 140,
      sunColor: 0xffdfb2,
      sunIntensity: 2.18,
      sky: 0xfff7e8,
      ground: 0xb3a68f,
      hemiIntensity: 1.89,
    },
    night: {
      bg: 0x1c252d,
      near: 45,
      far: 95,
      sunColor: 0x9fb8ef,
      sunIntensity: 0.65,
      sky: 0x6f86a1,
      ground: 0x1a242d,
      hemiIntensity: 0.9,
    },
    nightMist: {
      bg: 0x222c33,
      near: 33,
      far: 70,
      sunColor: 0x8ea7d6,
      sunIntensity: 0.52,
      sky: 0x60788c,
      ground: 0x19242b,
      hemiIntensity: 0.84,
    },
  },
  linjiang: {
    day: {
      bg: 0xe1e9df,
      near: 54,
      far: 104,
      sunColor: 0xffe6c2,
      sunIntensity: 2.15,
      sky: 0xf6f8ee,
      ground: 0xaeb69f,
      hemiIntensity: 1.87,
    },
    night: {
      bg: 0x16283a,
      near: 47,
      far: 93,
      sunColor: 0x9bb6ed,
      sunIntensity: 0.72,
      sky: 0x7697b3,
      ground: 0x1b2832,
      hemiIntensity: 1.1,
    },
    mist: {
      bg: 0xdbe2d7,
      near: 48,
      far: 92,
      sunColor: 0xffe8c2,
      sunIntensity: 1.95,
      sky: 0xf4f4e8,
      ground: 0xa7b0a0,
      hemiIntensity: 1.75,
    },
    nightMist: {
      bg: 0x1d2d3c,
      near: 35,
      far: 72,
      sunColor: 0x8ea7d6,
      sunIntensity: 0.55,
      sky: 0x5f7891,
      ground: 0x19242d,
      hemiIntensity: 0.95,
    },
  },
  shigu: {
    day: {
      bg: 0xe8d5ae,
      near: 76,
      far: 230,
      sunColor: 0xffdfa6,
      sunIntensity: 2.12,
      sky: 0xfff2d6,
      ground: 0x9e8666,
      hemiIntensity: 1.8,
    },
    mist: {
      bg: 0xeee3ca,
      near: 36,
      far: 78,
      sunColor: 0xffe7bc,
      sunIntensity: 1.7,
      sky: 0xfaf2e1,
      ground: 0xa89279,
      hemiIntensity: 1.72,
    },
    night: {
      bg: 0x1b2231,
      near: 45,
      far: 93,
      sunColor: 0x9cb5e8,
      sunIntensity: 0.62,
      sky: 0x7387a1,
      ground: 0x1c2229,
      hemiIntensity: 0.92,
    },
    nightMist: {
      bg: 0x222836,
      near: 32,
      far: 68,
      sunColor: 0x8fa5cf,
      sunIntensity: 0.5,
      sky: 0x63758b,
      ground: 0x1a2129,
      hemiIntensity: 0.86,
    },
  },
};
const cameraSpec = town.camera;
// A wide orthographic view can see foreground terrain behind the orbit eye.
// Reserve signed view-space depth for it at the widest zoom and lowest pitch.
const camera = new T.OrthographicCamera(-15, 15, 10, -10, -240, 4000);
const homeTarget = new T.Vector3(...cameraSpec.target);
const offset = new T.Vector3(...cameraSpec.offset).setLength(47);
const homePosition = homeTarget.clone().add(offset);
function resizeCamera() {
  const aspect = innerWidth / innerHeight,
    h = Math.max(11.45, 10 / Math.max(0.59, aspect));
  Object.assign(camera, {
    left: -h * aspect,
    right: h * aspect,
    top: h,
    bottom: -h,
  });
  camera.updateProjectionMatrix();
}
function overviewZoom() {
  return Math.max(0.29, Math.min(0.78, (2 * camera.right) / cameraSpec.width));
}
function walkZoom() {
  return innerWidth < 700 ? 3.4 : 2.42;
}
function setZoom(value) {
  camera.zoom = T.MathUtils.clamp(value, controls.minZoom, controls.maxZoom);
  camera.updateProjectionMatrix();
}
resizeCamera();
camera.position.copy(homePosition);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(homeTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;
controls.panSpeed = 0.75;
controls.screenSpacePanning = false;
controls.minZoom = 0.22;
controls.maxZoom = 5.4;
controls.minPolarAngle = 0.37;
controls.maxPolarAngle = 1.19;
controls.zoomToCursor = true;
setZoom(overviewZoom());
controls.update();

let weatherId = (() => {
  const clock = readTownClock(localStorage, slot);
  return chooseTownWeather(townId, clock.hour, clock.day);
})();
function applyWeather(id) {
  const w = looks[townId][id];
  if (!w) return;
  weatherId = id;
  document.body.dataset.weather = id;
  const bg = new T.Color(w.bg);
  scene.background = bg;
  scene.fog = new T.Fog(bg, w.near, w.far);
  sun.color.setHex(w.sunColor);
  sun.intensity = w.sunIntensity;
  hemi.color.setHex(w.sky);
  hemi.groundColor.setHex(w.ground);
  hemi.intensity = w.hemiIntensity;
}
function syncWeather() {
  const clock = readTownClock(localStorage, slot);
  const next = chooseTownWeather(townId, clock.hour, clock.day);
  if (next !== weatherId) applyWeather(next);
}
addEventListener("storage", () => syncWeather());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncWeather();
});
setInterval(syncWeather, 30000);
applyWeather(weatherId);

// ── 主角也来这一页看看（沿用同册存档里的衣着；不写回坐标） ───────────────────
let outfit;
try {
  const key = slot === 2 ? "yunxi.save.v1.second" : "yunxi.save.v1";
  outfit = JSON.parse(localStorage.getItem(key) || "null")?.hero?.outfit;
} catch {
  /* 浏览器禁用本地存储时仍能用初始装束漫步。 */
}
const hero = traveller(outfit);
hero.position.set(town.visitor[0], 0.024, town.visitor[1]);
hero.rotation.y = town.visitor[2];
scene.add(hero);

// 镇上的人：每人有名字、站位与几句可听的话；与风物路牌共用卡片。
// 有 activity 的矿事/渔事/田事人物由各镇的 life 模块接管；其余镇民仍是原地站立。
const npcs = (town.npcs || [])
  .filter((npc) => !(life && npc.activity))
  .map((npc, i) => {
    const model = resident(npc.kind ?? i + 1);
    model.name = npc.name;
    model.position.set(npc.x, 0.022, npc.z);
    model.rotation.y = npc.angle ?? 0;
    scene.add(model);
    return { npc, model, phase: i };
  });

// ── 风物路牌、导览清单与卡片 ────────────────────────────────────────────────────
const hotspotHost = $("#hotspots");
const listHost = $("#spot-list");
const npcListHost = $("#npc-list");
const card = $("#spot-card");
// 风物卡随屏幕停靠在右侧、底部或左侧。平移投影，让交互对象居于余下画面中央，
// 不改变漫步跟随点、寻路或旋转中心。只在卡片布局变化时读取尺寸。
const cardOffset = new T.Vector2();
const viewOffset = new T.Vector2();
function measureCard() {
  const rect = card.getBoundingClientRect();
  if (!rect.width) cardOffset.set(0, 0);
  else if (innerHeight <= 540) cardOffset.set(-rect.right / 2, 0);
  else if (innerWidth <= 740)
    cardOffset.set(0, (innerHeight - rect.top - 76) / 2);
  else cardOffset.set((innerWidth - rect.left) / 2, 0);
}
new ResizeObserver(measureCard).observe(card);
function frameCard(dt) {
  if (viewOffset.equals(cardOffset)) return;
  viewOffset.lerp(cardOffset, 1 - Math.exp(-10 * dt));
  if (viewOffset.distanceToSquared(cardOffset) < 0.01)
    viewOffset.copy(cardOffset);
  if (viewOffset.lengthSq() === 0) camera.clearViewOffset();
  else
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      viewOffset.x,
      viewOffset.y,
      innerWidth,
      innerHeight,
    );
}
let activeSpot = null,
  activeKind = "spot",
  page = 0,
  focusGoal = null;

const entries = [
  ...town.spots.map((spot, i) => ({ spot, kind: "spot", i })),
  ...(town.npcs || []).map((spot, i) => ({ spot, kind: "npc", i })),
];
const markers = entries.map(({ spot, kind, i }) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = kind === "npc" ? "hotspot npc" : "hotspot";
  b.dataset.spot = spot.id;
  b.textContent =
    kind === "npc" ? spot.name.split("·").pop() : spot.name.split(" · ")[0];
  b.setAttribute("aria-label", "查看" + spot.name);
  b.addEventListener("click", () => openSpot(spot.id));
  hotspotHost.append(b);

  const li = document.createElement("button");
  li.type = "button";
  li.className = "spot-button";
  li.dataset.spot = spot.id;
  const [role, name] = spot.name.split("·");
  li.innerHTML = `<span class="stamp">${kind === "npc" ? (name?.at(-1) ?? role.at(-1)) : String(i + 1).padStart(2, "0")}</span><span><b>${kind === "npc" ? name || role : spot.name}</b>${kind === "npc" ? "<small>" + role + "</small>" : ""}</span>`;
  li.addEventListener("click", () => openSpot(spot.id));
  (kind === "npc" ? npcListHost : listHost).append(li);
  const state = kind === "npc" ? life?.states.get(spot.id) : null;
  const height = state?.height ?? (kind === "npc" ? 1.02 : spot.height);
  return { spot, marker: b, row: li, kind, height, state };
});

// ── 入镇漫步：诗落凝不再只是镇口的陈列，而是能在石街、桥、矿场与湖岸走的角色 ─────
const roamMap = createTownRoam(townId, scene);
hero.position.y = roamMap.groundAt(hero.position.x, hero.position.z);

if(townId === "shigu"){
  const groundRay=new T.Raycaster();
  const staticMeshes=scene.children.filter(mesh=>mesh.isMesh&&!mesh.userData.house&&!mesh.userData.surface);
  scene.updateMatrixWorld(true);
  for(const {npc,model} of npcs){
    groundRay.set(new T.Vector3(npc.x,1.2,npc.z),new T.Vector3(0,-1,0));
    const hit=groundRay.intersectObjects(staticMeshes,false)[0];
    model.position.y=Math.max(roamMap.groundAt(npc.x,npc.z),hit?.point.y??0)+.012;
  }
}
const roamToggle = $("#roam-toggle");
const scenery =
  townId === "shigu"
    ? shiguScenery(scene, roamMap)
    : townArt(scene, townId === "qinglan", roamMap);
const overviewHint = "拖动旋转　右键平移　<kbd>Tab</kbd> 漫步";
const roamHint =
  "<kbd>WASD</kbd> 移动　<kbd>Shift</kbd> 跑　<kbd>Tab</kbd> 全景";
$(".town-foot").innerHTML = overviewHint;
const roamPrompt = document.createElement("button");
roamPrompt.type = "button";
roamPrompt.id = "roam-prompt";
roamPrompt.className = "roam-prompt";
roamPrompt.hidden = true;
document.body.append(roamPrompt);
const roamNotice = document.createElement("p");
roamNotice.id = "roam-notice";
roamNotice.className = "roam-notice";
roamNotice.hidden = true;
document.body.append(roamNotice);
let roaming = false,
  roamPath = [],
  roamStride = 0,
  roamMoved = 0,
  roamStuck = 0,
  roamNoticeTimer = 0;
const roamKeys = new Set();
const roamRaycaster = new T.Raycaster();
const roamNdc = new T.Vector2();
const roamPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
const roamHit = new T.Vector3();
let roamPointer = null;
const roamHalo = new T.Mesh(
  new T.RingGeometry(0.342, 0.385, 48),
  new T.MeshBasicMaterial({ color: 0xffde84, side: T.DoubleSide }),
);
roamHalo.rotation.x = -Math.PI / 2;
roamHalo.visible = false;
const roamGoalMark = new T.Mesh(
  new T.RingGeometry(0.2, 0.275, 36),
  new T.MeshBasicMaterial({
    color: 0xfff0b6,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  }),
);
roamGoalMark.rotation.x = -Math.PI / 2;
roamGoalMark.visible = false;
scene.add(roamHalo, roamGoalMark);

function showRoamNotice(text) {
  roamNotice.textContent = text;
  roamNotice.hidden = false;
  clearTimeout(roamNoticeTimer);
  roamNoticeTimer = setTimeout(() => (roamNotice.hidden = true), 1800);
}
function stopRoamPath() {
  roamPath = [];
  roamStuck = 0;
}
function roamGoTo(x, z) {
  stopRoamPath();
  const path = roamMap.route(hero.position.x, hero.position.z, x, z);
  if (!path) {
    showRoamNotice("那边走不过去，换条路试试");
    return false;
  }
  roamPath = path;
  return true;
}
function nearestInteractable() {
  if (!roaming) return null;
  let best = null;
  for (const { spot, kind } of entries) {
    let x = spot.x,
      z = spot.z;
    if (kind === "npc") {
      const state = life?.states.get(spot.id);
      if (state) {
        x = state.x;
        z = state.z;
      }
    }
    const distance = Math.hypot(x - hero.position.x, z - hero.position.z);
    const reach = kind === "npc" ? 2.55 : 3.35;
    if (distance > reach) continue;
    // 两个人同时在近处时先照顾人；同等距离再比谁更近。
    const score = distance / reach + (kind === "spot" ? 0.16 : 0);
    if (!best || score < best.score)
      best = { id: spot.id, kind, name: spot.name, score };
  }
  return best;
}
function updateRoamPrompt() {
  const near =
    roaming && card.hidden && guide.panel.hidden ? nearestInteractable() : null;
  if (!near) {
    roamPrompt.hidden = true;
    return;
  }
  if (roamPrompt.dataset.spot !== near.id) {
    roamPrompt.dataset.spot = near.id;
    roamPrompt.innerHTML = `<kbd>E</kbd> ${near.kind === "npc" ? "交谈" : "查看"} · ${near.name.split("·").pop()}`;
    roamPrompt.setAttribute("aria-label", "查看" + near.name);
  }
  roamPrompt.hidden = false;
}

function enterRoam() {
  if (roaming || !hero) return;
  roaming = true;
  document.body.classList.add("roaming");
  guide.close();
  stopRoamPath();
  roamKeys.clear();
  roamNotice.hidden = true;
  closeSpot();
  focusGoal = null;
  $(".town-foot").innerHTML = roamHint;
  controls.enablePan = false;
  controls.zoomToCursor = false;
  controls.minZoom = 1.1;
  setZoom(walkZoom());
  const ground = roamMap.groundAt(hero.position.x, hero.position.z);
  hero.position.y = ground;
  roamHalo.visible = true;
  roamGoalMark.visible = false;
  controls.target.set(hero.position.x, ground + 0.68, hero.position.z);
  camera.position.copy(controls.target).add(offset);
  controls.update();
  updateRoamPrompt();
}
function exitRoam() {
  if (!roaming) return;
  roaming = false;
  document.body.classList.remove("roaming");
  guide.close();
  roamKeys.clear();
  stopRoamPath();
  roamPrompt.hidden = true;
  roamNotice.hidden = true;
  roamHalo.visible = false;
  roamGoalMark.visible = false;
  $(".town-foot").innerHTML = overviewHint;
  closeSpot();
  focusGoal = null;
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;
  controls.minZoom = 0.22;
  setZoom(overviewZoom());
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();
}
function updateRoam(dt) {
  let right = 0,
    up = 0,
    moved = 0;
  if (card.hidden && guide.panel.hidden) {
    right =
      (roamKeys.has("KeyD") || roamKeys.has("ArrowRight") ? 1 : 0) -
      (roamKeys.has("KeyA") || roamKeys.has("ArrowLeft") ? 1 : 0);
    up =
      (roamKeys.has("KeyW") || roamKeys.has("ArrowUp") ? 1 : 0) -
      (roamKeys.has("KeyS") || roamKeys.has("ArrowDown") ? 1 : 0);
  }
  const bx = hero.position.x,
    bz = hero.position.z;
  if (right || up) {
    stopRoamPath();
    const angle = controls.getAzimuthalAngle();
    const speed =
      roamKeys.has("ShiftLeft") || roamKeys.has("ShiftRight") ? 5.4 : 3.05;
    const len = (dt * speed) / Math.hypot(right, up);
    moved = roamMap.move(
      hero.position,
      (right * Math.cos(angle) - up * Math.sin(angle)) * len,
      (-right * Math.sin(angle) - up * Math.cos(angle)) * len,
    );
  } else if (roamPath.length) {
    const [u, v] = roamPath[0];
    const dx = u - hero.position.x,
      dz = v - hero.position.z,
      distance = Math.hypot(dx, dz);
    if (distance < 0.045) roamPath.shift();
    else {
      const f = Math.min(1, (2.85 * dt) / Math.max(distance, 0.001));
      moved = roamMap.move(hero.position, dx * f, dz * f);
      if (Math.hypot(u - hero.position.x, v - hero.position.z) < 0.035)
        roamPath.shift();
      else if (moved < 0.002) roamStuck += dt;
      else roamStuck = 0;
      if (roamStuck > 0.65) {
        stopRoamPath();
        showRoamNotice("前面挡住了，换个方向试试");
      }
    }
  }
  if (moved > 0.0001)
    hero.rotation.y = Math.atan2(hero.position.x - bx, hero.position.z - bz);
  roamMoved = moved;
}

roamToggle.addEventListener("click", enterRoam);
roamPrompt.addEventListener("click", () => {
  const near = nearestInteractable();
  if (near) openSpot(near.id);
});
addEventListener("keydown", (e) => {
  if (
    interiorPage.active ||
    !guide.panel.hidden ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (e.code === "KeyE" && !e.repeat) {
    if (!card.hidden) return;
    const near = nearestInteractable();
    if (near) {
      e.preventDefault();
      openSpot(near.id);
    }
    return;
  }
  if (!card.hidden) return;
  if (
    [
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ShiftLeft",
      "ShiftRight",
    ].includes(e.code)
  ) {
    roamKeys.add(e.code);
    e.preventDefault();
  }
});
addEventListener("keyup", (e) => roamKeys.delete(e.code));
addEventListener("blur", () => roamKeys.clear());
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (!guide.panel.hidden) {
    guide.close();
    return;
  }
  if (!roaming || !card.hidden || e.button !== 0) return;
  roamPointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!roamPointer || roamPointer.id !== e.pointerId) return;
  const pointer = roamPointer;
  roamPointer = null;
  if (
    e.button !== 0 ||
    Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6
  )
    return;
  if (!roaming || !card.hidden) return;
  roamNdc.set(
    (e.clientX / innerWidth) * 2 - 1,
    -(e.clientY / innerHeight) * 2 + 1,
  );
  roamRaycaster.setFromCamera(roamNdc, camera);
  if (!roamRaycaster.ray.intersectPlane(roamPlane, roamHit)) return;
  // 桥上和木栈高于地面，第二次求交把点击位置落在脚下的高度。
  roamPlane.constant = -roamMap.groundAt(roamHit.x, roamHit.z);
  roamRaycaster.ray.intersectPlane(roamPlane, roamHit);
  roamPlane.constant = 0;
  roamGoTo(roamHit.x, roamHit.z);
});
renderer.domElement.addEventListener(
  "pointercancel",
  () => (roamPointer = null),
);

// ── 可进入的特色屋子（青岚十四间、临江十间，其中倚翠楼分三层） ───────────────
const townInteriors = interiorsForTown(townId);
const interiorBySpot = Object.fromEntries(
  Object.values(townInteriors)
    .filter((room) => room.spotId)
    .map((room) => [room.spotId, room.id]),
);
const outfitCounterRoom = regionalOutfitChannels[townId]?.interior;
const outfitCounter = outfitCounterRoom
  ? createRegionalOutfitShop({ region: townId, slot })
  : { open() {} };
const interiorPage = createInteriorPage(
  {
    onExit: () => interiorPage.exit(),
    onShop: () => {
      const room = townInteriors[interiorPage.active];
      if (
        room?.prevFloor &&
        interiorPage.enter(room.prevFloor, { from: room.id })
      )
        return townInteriors[room.prevFloor].greeting;
      if (room?.id === outfitCounterRoom) {
        outfitCounter.open();
        return "";
      }
      return room?.shopReply ?? "";
    },
    onConsult: () => {
      const room = townInteriors[interiorPage.active];
      if (
        room?.nextFloor &&
        interiorPage.enter(room.nextFloor, { from: room.id })
      )
        return townInteriors[room.nextFloor].greeting;
      return room?.workReply ?? "";
    },
    heroModel: () => hero.clone(),
  },
  { rooms: townInteriors, builders: TOWN_INTERIOR_BUILDERS },
);
const interiorListHost = $("#interior-list");
for (const room of Object.values(townInteriors)) {
  if (room.floorParent) continue;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "spot-button interior-button";
  button.dataset.interior = room.id;
  button.innerHTML = `<span class="stamp" style="color:${room.accent || "var(--accent)"}">${room.seal}</span><span><b>${room.name}</b><small>${room.keeper} · ${room.role}</small></span>`;
  button.title = `${room.keeper} · ${room.badgeNote}`;
  button.addEventListener("click", () => enterTownInterior(room.id));
  interiorListHost.append(button);
}
// 环境短话：只挂镇上的人，位置来自他们头顶的铜印锚点（随舟/随车的人也会跟着走）。
// 放在 body 这一层，z-index 7：在风物铜印(6)之上、镇务面板(10+)之下；
// 入屋时由 barks.css 的 body[data-town].inside 规则一起隐藏。
const barkLayer = createBarkLayer({ container: document.body });
const barkSpeakers = (town.npcs || [])
  .map((npc) => ({ id: npc.id, lines: townBarkLines(townId, npc.id) }))
  .filter((speaker) => speaker.lines.length);
const barkDirector = createBarkDirector({
  speakers: barkSpeakers,
  nearRadius: 5.2,
  nearCooldown: [24, 40],
  farRange: [5.5, 52],
  farCooldown: [44, 74],
  farGap: [8, 15],
  firstDelay: [2.8, 5],
  duration: [2.8, 4],
});
const barkNpcMarkers = markers.filter((entry) => entry.kind === "npc");
const barkSeen = new Map();
const barkPoint = new T.Vector3();
function updateTownBarks(sec) {
  const enabled =
    card.hidden &&
    guide.panel.hidden &&
    !hotspotHost.hidden &&
    document.body.classList.contains("ready");
  if (!enabled) {
    barkSeen.clear();
    barkDirector.update(sec, barkSeen, { enabled: false });
    barkLayer.hide();
    return;
  }
  const leftLimit = 100;
  const observer = roaming && hero ? hero.position : controls.target;
  barkSeen.clear();
  for (const entry of barkNpcMarkers) {
    const state = entry.state;
    const x = state?.x ?? entry.spot.x;
    const z = state?.z ?? entry.spot.z;
    const height = state?.height ?? entry.height;
    barkPoint.set(x, height, z).project(camera);
    if (barkPoint.z <= -1 || barkPoint.z >= 1) continue;
    const sx = ((barkPoint.x + 1) * innerWidth) / 2;
    const sy = ((1 - barkPoint.y) * innerHeight) / 2;
    if (
      sx < leftLimit ||
      sx > innerWidth - 28 ||
      sy < 150 ||
      sy > innerHeight - 96
    )
      continue;
    barkSeen.set(entry.spot.id, Math.hypot(x - observer.x, z - observer.z));
  }
  const active = barkDirector.update(sec, barkSeen, {
    enabled: true,
    allowNear: true,
    allowFar: true,
    nearRadius: roaming ? 3.25 : 5.2,
  });
  if (!active) {
    barkLayer.hide();
    return;
  }
  const entry = barkNpcMarkers.find((item) => item.spot.id === active.id);
  if (!entry) {
    barkLayer.hide();
    return;
  }
  const x = entry.state?.x ?? entry.spot.x;
  const z = entry.state?.z ?? entry.spot.z;
  const height = entry.state?.height ?? entry.height;
  barkPoint.set(x, height, z).project(camera);
  if (barkPoint.z <= -1 || barkPoint.z >= 1) {
    barkLayer.hide();
    return;
  }
  const sx = ((barkPoint.x + 1) * innerWidth) / 2;
  const sy = ((1 - barkPoint.y) * innerHeight) / 2;
  if (
    sx < leftLimit ||
    sx > innerWidth - 28 ||
    sy < 150 ||
    sy > innerHeight - 96
  ) {
    barkLayer.hide();
    return;
  }
  barkLayer.show(active.text, {
    kind: active.kind,
    speaker: entry.spot.name,
  });
  // 铜印的小圆牌占约 22px；气泡再抬高一些，尾巴仍指向人物。
  barkLayer.move(sx, sy - 38);
}
const INTERIOR_DOOR_REACH = 3.35;
function interiorDoor(id) {
  const room = townInteriors[id];
  return room?.spotId
    ? town.spots.find((spot) => spot.id === room.spotId)
    : null;
}
function atInteriorDoor(id) {
  const door = interiorDoor(id);
  return (
    roaming &&
    !!door &&
    !!hero &&
    Math.hypot(hero.position.x - door.x, hero.position.z - door.z) <=
      INTERIOR_DOOR_REACH
  );
}
function approachTownInterior(id) {
  if (!Object.hasOwn(townInteriors, id)) return false;
  const room = townInteriors[id];
  const door = interiorDoor(id);
  if (!door) return false;
  if (!roaming) enterRoam();
  openSpot(door.id);
  showRoamNotice("先走到" + room.name + "门口，再进去");
  return true;
}
function enterTownInterior(id, force = false) {
  if (!interiorPage || !Object.hasOwn(townInteriors, id)) return false;
  if (!force && !atInteriorDoor(id)) return approachTownInterior(id);
  guide.close();
  barkDirector.clear();
  barkLayer.hide();
  if (roaming) {
    stopRoamPath();
    roamKeys.clear();
  }
  closeSpot();
  focusGoal = null;
  const opened = interiorPage.enter(id, { talk: false });
  if (opened && document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
  return opened;
}

function drawCard() {
  if (!activeSpot) return;
  const [who, line] = activeSpot.pages[page].split("｜");
  $("#spot-kicker").textContent =
    town.name + (activeKind === "npc" ? " · 镇上的人" : " · 风物志");
  $("#spot-title").textContent = activeSpot.name;
  $("#spot-speaker").textContent = who || "";
  $("#spot-speaker").hidden = !who || who === activeSpot.name;
  $("#spot-text").textContent = line || "";
  $("#page-count").textContent = `${page + 1} / ${activeSpot.pages.length}`;
  $("#prev-page").disabled = page === 0;
  $("#next-page").disabled = page === activeSpot.pages.length - 1;
  const enterId = activeKind === "spot" ? interiorBySpot[activeSpot.id] : null;
  const enterButton = $("#spot-enter");
  enterButton.hidden = !enterId;
  if (enterId) {
    enterButton.textContent = `进入 · ${townInteriors[enterId].name}`;
    enterButton.dataset.interior = enterId;
  } else {
    delete enterButton.dataset.interior;
  }
}
function openSpot(id) {
  const hit =
    town.spots.find((s) => s.id === id) ||
    (town.npcs || []).find((s) => s.id === id);
  if (!hit) return;
  guide.close();
  activeSpot = hit;
  activeKind = (town.npcs || []).some((s) => s.id === id) ? "npc" : "spot";
  page = 0;
  card.hidden = false;
  drawCard();
  for (const m of markers) {
    const on = m.spot.id === id;
    m.marker.setAttribute("aria-current", String(on));
    m.row.setAttribute("aria-current", String(on));
  }
  const state = activeKind === "npc" ? life?.states.get(id) : null;
  const tx = state?.x ?? hit.x;
  const tz = state?.z ?? hit.z;
  if (roaming && hero) {
    // 漫步时点导览 = 让诗落凝走过去；观景时仍是原来的镜头缓移。
    focusGoal = null;
    if (nearestInteractable()?.id !== id) roamGoTo(tx, tz);
  } else
    focusGoal = {
      point: new T.Vector3(hit.focusX ?? tx, 1.06, tz),
      state,
      zoom: Math.max(camera.zoom, 1.78),
    };
}
function closeSpot() {
  focusGoal = null;
  activeSpot = null;
  card.hidden = true;
  for (const m of markers) {
    m.marker.setAttribute("aria-current", "false");
    m.row.setAttribute("aria-current", "false");
  }
}
$("#close-card").addEventListener("click", closeSpot);
$("#spot-enter").addEventListener("click", () => {
  const id = $("#spot-enter").dataset.interior;
  if (id) enterTownInterior(id);
});
$("#prev-page").addEventListener("click", () => {
  if (!activeSpot || page === 0) return;
  page--;
  drawCard();
});
$("#next-page").addEventListener("click", () => {
  if (!activeSpot || page === activeSpot.pages.length - 1) return;
  page++;
  drawCard();
});
addEventListener("keydown", (e) => {
  if (interiorPage.active) {
    if (interiorPage.keydown(e)) e.preventDefault();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (
    e.code === "Tab" &&
    !e.shiftKey &&
    (document.activeElement === document.body ||
      e.target === renderer.domElement)
  ) {
    e.preventDefault();
    if (!e.repeat) roaming ? exitRoam() : enterRoam();
    return;
  }
  if (e.code === "KeyM" && !e.repeat) {
    closeSpot();
    guide.toggle("spot");
    return;
  }
  if (!guide.panel.hidden) {
    if (e.key === "Escape") guide.close();
    return;
  }
  if (!activeSpot) {
    if (e.key === "Escape" && roaming) exitRoam();
    return;
  }
  if (e.key === "Escape") return closeSpot();
  if (e.key === "ArrowLeft" && page > 0) {
    page--;
    drawCard();
  } else if (e.key === "ArrowRight" && page < activeSpot.pages.length - 1) {
    page++;
    drawCard();
  }
});

// 镜头拖拽时停下自动移焦，让玩家接管。
controls.addEventListener("start", () => (focusGoal = null));

for (const button of $$("[data-guide]"))
  button.addEventListener("click", () => {
    closeSpot();
    roamKeys.clear();
  });
$("#overview").onclick = exitRoam;
$("#zoom-in").onclick = () => {
  focusGoal = null;
  setZoom(camera.zoom * 1.28);
};
$("#zoom-out").onclick = () => {
  focusGoal = null;
  setZoom(camera.zoom / 1.28);
};
$("#reset-view").onclick = () => {
  guide.close();
  closeSpot();
  if (!roaming) controls.target.copy(homeTarget);
  camera.position.copy(controls.target).add(offset);
  setZoom(roaming ? walkZoom() : overviewZoom());
  controls.update();
};
$("#town-hud").addEventListener("click", (e) => {
  if (e.detail > 0) document.activeElement?.blur();
});

// ── 投影路牌与镜头约束 ───────────────────────────────────────────────────────
const projected = new T.Vector3(),
  delta = new T.Vector3();
function clampTarget() {
  const t = controls.target,
    [x0, x1] = cameraSpec.targetX,
    [z0, z1] = cameraSpec.targetZ;
  const nx = Math.max(x0, Math.min(x1, t.x)),
    nz = Math.max(z0, Math.min(z1, t.z));
  if (nx === t.x && nz === t.z) return;
  camera.position.x += nx - t.x;
  camera.position.z += nz - t.z;
  t.x = nx;
  t.z = nz;
}
function updateMarkers() {
  if (hotspotHost.hidden) return;
  const taken = [];
  for (const { spot, kind, marker, height, state } of markers) {
    projected
      .set(state?.x ?? spot.x, state?.height ?? height, state?.z ?? spot.z)
      .project(camera);
    const x = Math.round(((projected.x + 1) * innerWidth) / 2),
      y = Math.round(((1 - projected.y) * innerHeight) / 2);
    const half = marker.textContent.length * 8 + 13;
    const on =
      projected.z > -1 &&
      projected.z < 1 &&
      x > half &&
      x < innerWidth - half &&
      y > 40 &&
      y < innerHeight - 78 &&
      !(y < 102 && (x < 245 + half || x > innerWidth - 270 - half)) &&
      (kind === "spot" || camera.zoom > 0.93 || spot === activeSpot) &&
      !taken.some(
        ([u, v, w]) => Math.abs(x - u) < w + half + 5 && Math.abs(y - v) < 42,
      );
    marker.hidden = !on;
    if (on) {
      taken.push([x, y, half]);
      marker.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
    }
  }
}

let lastFrame = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  if (interiorPage.active) {
    lastFrame = now;
    return;
  }
  const sec = now / 1000;
  const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (!roaming && card.hidden && guide.panel.hidden) {
    const dx = Number(roamKeys.has("KeyD") || roamKeys.has("ArrowRight"))
      - Number(roamKeys.has("KeyA") || roamKeys.has("ArrowLeft"));
    const dz = Number(roamKeys.has("KeyS") || roamKeys.has("ArrowDown"))
      - Number(roamKeys.has("KeyW") || roamKeys.has("ArrowUp"));
    const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
    right.y = 0;
    right.normalize();
    const forward = new T.Vector3().crossVectors(right, new T.Vector3(0, 1, 0));
    const movement = right.multiplyScalar(dx).addScaledVector(forward, dz)
      .multiplyScalar(dt * 12 / Math.max(0.6, camera.zoom));
    controls.target.add(movement);
    camera.position.add(movement);
  }
  controls.update();
  if (roaming && hero) {
    updateRoam(dt);
    const step = Math.min(1, roamMoved * 28);
    roamStride += roamMoved * 7;
    const ground = roamMap.groundAt(hero.position.x, hero.position.z);
    hero.position.y = ground + 0.012 * step * Math.sin(roamStride) ** 2;
    pose(hero, 6, sec, roamStride, step);
    roamHalo.position.set(hero.position.x, ground + 0.015, hero.position.z);
    if (roamPath.length) {
      const [gx, gz] = roamPath[roamPath.length - 1];
      roamGoalMark.position.set(gx, roamMap.groundAt(gx, gz) + 0.03, gz);
      roamGoalMark.scale.setScalar(1 + 0.07 * Math.sin(sec * 4.2));
      roamGoalMark.visible = true;
    } else roamGoalMark.visible = false;
    delta.set(
      hero.position.x - controls.target.x,
      ground + 0.68 - controls.target.y,
      hero.position.z - controls.target.z,
    );
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
    roamMoved = 0;
  } else {
    if (focusGoal) {
      const { point, state, zoom } = focusGoal;
      if (state) {
        point.x = state.x;
        point.z = state.z;
      }
      const ease = 1 - Math.exp(-5 * dt);
      delta.copy(point).sub(controls.target).multiplyScalar(ease);
      if (Math.abs(camera.zoom - zoom) > 0.001)
        setZoom(camera.zoom + (zoom - camera.zoom) * ease);
      if (
        !state &&
        delta.lengthSq() < 0.000001 &&
        Math.abs(camera.zoom - zoom) < 0.002
      )
        focusGoal = null;
      controls.target.add(delta);
      camera.position.add(delta);
      controls.update();
    }
    clampTarget();
    if (hero) pose(hero, 6, sec);
  }
  for (const { model, phase } of npcs) pose(model, phase, sec);
  life?.update(sec);
  const wheel = scene.userData.qlWheel;
  if (wheel) wheel.rotation.z = sec * 0.42;
  sun.target.position.set(controls.target.x, 0, controls.target.z);
  sun.position.set(-32, 52, 22).add(sun.target.position);
  const extent = camera.zoom < 1 ? 54 : 24;
  if (sun.shadow.camera.right !== extent) {
    Object.assign(sun.shadow.camera, {
      left: -extent,
      right: extent,
      top: extent,
      bottom: -extent,
    });
    sun.shadow.camera.updateProjectionMatrix();
  }
  frameCard(dt);
  scenery(sec, camera, isNightWeather(weatherId), roaming ? hero : null);
  paint(scene, camera);
  updateMarkers();
  updateTownBarks(sec);
  updateRoamPrompt();
  if (!document.body.classList.contains("ready"))
    requestAnimationFrame(() => document.body.classList.add("ready"));
}
requestAnimationFrame(animate);

addEventListener("resize", () => {
  resizeCamera();
  measureCard();
  camera.clearViewOffset();
  viewOffset.set(0, 0);
  renderer.setSize(innerWidth, innerHeight);
});

// 验收直达：qinglan.html?interior=qinglanInn、linjiang.html?interior=tingchao 等。
if (params.get("roam") !== "0") enterRoam();
const requestedInterior = params.get("interior");
if (requestedInterior && Object.hasOwn(townInteriors, requestedInterior))
  enterTownInterior(requestedInterior, true);
