import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { otherTowns, otherTownById, withSlot } from "./othertowns.js";
import { qinglanLandscape, linjiangLandscape } from "./townpages.js";
import { linjiangActivities } from "./linjiang-life.js";
import { qinglanActivities } from "./qinglan-life.js";
import { traveller, resident, pose } from "./villagers.js";
import { applyRoofTiles } from "./surfaces.js";
import { createInteriorPage } from "./interior.js";
import { interiorsForTown, TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";
import "./interior.css";
import "./barks.css";
import { createBarkDirector, createBarkLayer } from "./ambient-barks.js";
import { townBarkLines } from "./bark-lines.js";
import { createTownRoam } from "./town-roam.js";

const townId = document.body.dataset.town;
const town = otherTownById[townId];
if (!town) throw new Error("unknown town page: " + townId);
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const slot = params.get("slot") === "2" ? 2 : 1;

// ── 文案、导航与存档槽位 ─────────────────────────────────────────────────────
for (const a of $$("[data-link]"))
  a.setAttribute("href", withSlot("./" + a.dataset.link, slot));
$(".slot-pill").textContent =
  slot === 2 ? "第二册 · 同册旅途" : "第一册 · 同册旅途";
for (const el of $$('[data-bind="seal"]')) el.textContent = town.seal;
$('[data-bind="name"]').textContent = town.name;
$('[data-bind="subtitle"]').textContent = town.subtitle;
$('[data-bind="tagline"]').textContent = town.tagline;
$('[data-bind="intro"]').textContent = town.intro;
$('[data-bind="loading"]').textContent =
  townId === "qinglan" ? "入山 · 青岚镇" : "渡湖 · 临江镇";
$(".next-link").textContent =
  otherTowns.find((t) => t.id !== townId).name + " →";
$("#traits").innerHTML = town.highlights
  .map((v) => `<span>${v}</span>`)
  .join("");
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
applyRoofTiles();
let life = null;
if (townId === "qinglan") {
  qinglanLandscape(scene);
  life = qinglanActivities(scene, town.npcs || []);
} else {
  linjiangLandscape(scene);
  life = linjiangActivities(scene, town.npcs || []);
}

const hemi = new T.HemisphereLight(0xffffff, 0xb5b0a0, 1.2);
const sun = new T.DirectionalLight(0xffffff, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
Object.assign(sun.shadow.camera, {
  left: -58,
  right: 58,
  top: 58,
  bottom: -58,
  near: 0.5,
  far: 230,
});
scene.add(hemi, sun, sun.target);

const looks = {
  qinglan: {
    mist: {
      bg: 0xd0c8b9,
      near: 24,
      far: 98,
      sunColor: 0xffe2bf,
      sunIntensity: 1.45,
      sky: 0xf3ede2,
      ground: 0xa69a88,
      hemiIntensity: 1.08,
      exposure: 1.0,
    },
    clear: {
      bg: 0xe6dcc8,
      near: 46,
      far: 140,
      sunColor: 0xffdfb2,
      sunIntensity: 2.18,
      sky: 0xfff7e8,
      ground: 0xb3a68f,
      hemiIntensity: 1.3,
      exposure: 1.03,
    },
  },
  linjiang: {
    day: {
      bg: 0xe1e9df,
      near: 48,
      far: 150,
      sunColor: 0xffe6c2,
      sunIntensity: 2.15,
      sky: 0xf6f8ee,
      ground: 0xaeb69f,
      hemiIntensity: 1.28,
      exposure: 1.02,
    },
    night: {
      bg: 0x16283a,
      near: 26,
      far: 118,
      sunColor: 0xffc081,
      sunIntensity: 0.72,
      sky: 0x7697b3,
      ground: 0x1b2832,
      hemiIntensity: 0.8,
      exposure: 0.98,
    },
  },
};
const cameraSpec = town.camera;
const camera = new T.PerspectiveCamera(
  cameraSpec.fov,
  innerWidth / innerHeight,
  0.1,
  600,
);
const homeTarget = new T.Vector3(...cameraSpec.target);
const homePosition = new T.Vector3(...cameraSpec.position);
camera.position.copy(homePosition);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(homeTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;
controls.panSpeed = 0.75;
controls.minDistance = cameraSpec.minDistance;
controls.maxDistance = cameraSpec.maxDistance;
controls.minPolarAngle = 0.38;
controls.maxPolarAngle = 1.38;
controls.update();

let weatherId = town.weather[0].id;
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
  renderer.toneMappingExposure = w.exposure;
  sun.target.position.set(homeTarget.x, 0, homeTarget.z);
  sun.position.set(homeTarget.x - 30, 58, homeTarget.z + 34);
  sun.target.updateMatrixWorld();
  for (const b of $$(".weather-switch button"))
    b.setAttribute("aria-pressed", String(b.dataset.weather === id));
}
const weatherBox = $("#weather-switch");
weatherBox.innerHTML = town.weather
  .map(
    (w) =>
      `<button type="button" data-weather="${w.id}" aria-pressed="false">${w.label}</button>`,
  )
  .join("");
weatherBox.addEventListener("click", (e) => {
  const button = e.target.closest("[data-weather]");
  if (button) applyWeather(button.dataset.weather);
});
applyWeather(weatherId);

// ── 主角也来这一页看看（沿用同册存档里的衣着；不写回坐标） ───────────────────
let hero = null;
try {
  const key = slot === 2 ? "yunxi.save.v1.second" : "yunxi.save.v1";
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  hero = traveller(saved?.hero?.outfit);
  hero.position.set(town.visitor[0], 0.022, town.visitor[1]);
  hero.rotation.y = town.visitor[2];
  scene.add(hero);
} catch {
  hero = null;
}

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
  // 人物在场景里只露一个单字铜印，悬停/聚焦才展开全名；完整名字在左侧「镇上的人」。
  b.textContent =
    kind === "npc" ? spot.name.split("·").pop().slice(-1) : spot.name;
  if (kind === "npc") b.dataset.label = spot.name;
  b.setAttribute("aria-label", "查看" + spot.name);
  b.addEventListener("click", () => openSpot(spot.id));
  hotspotHost.append(b);

  const li = document.createElement("button");
  li.type = "button";
  li.className = "spot-button";
  li.dataset.spot = spot.id;
  li.innerHTML = `<span>${spot.name}</span><small>${String(i + 1).padStart(2, "0")}</small>`;
  li.addEventListener("click", () => openSpot(spot.id));
  (kind === "npc" ? npcListHost : listHost).append(li);
  // 人物的小铜印贴在人物头顶附近，给它一个独立高度，别压住屋檐上的风物路牌。
  const state = kind === "npc" ? life?.states.get(spot.id) : null;
  const height =
    state?.height ??
    (kind === "npc" ? Math.max(0.55, spot.height - 0.9) : spot.height);
  return { spot, marker: b, row: li, kind, height, state };
});

// ── 入镇漫步：诗落凝不再只是镇口的陈列，而是能在石街、桥、矿场与湖岸走的角色 ─────
// 原观景页仍是默认入口：旋转/缩放/点路牌看风物全保留；点「入镇漫步」后才接管人物。
const roamMap = createTownRoam(townId, scene);
const roamToggle = $("#roam-toggle");
const overviewHint = $(".town-foot").textContent;
const roamHint =
  "WASD / 方向键移动 · Shift 奔跑 · 点击地面行走 · 拖动旋转镜头 · 滚轮缩放";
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
  if (!roaming || !hero) return null;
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
  const near = roaming && card.hidden ? nearestInteractable() : null;
  if (!near) {
    roamPrompt.hidden = true;
    return;
  }
  if (roamPrompt.dataset.spot !== near.id) {
    roamPrompt.dataset.spot = near.id;
    roamPrompt.textContent = `E · ${near.name}`;
    roamPrompt.setAttribute("aria-label", "查看" + near.name);
  }
  roamPrompt.hidden = false;
}

function enterRoam() {
  if (roaming || !hero) return;
  roaming = true;
  document.body.classList.add("roaming");
  roamToggle.hidden = true;
  stopRoamPath();
  roamKeys.clear();
  roamNotice.hidden = true;
  closeSpot();
  focusGoal = null;
  $(".town-foot").textContent = roamHint;
  controls.enablePan = false;
  controls.zoomToCursor = false;
  controls.minDistance = 7;
  controls.maxDistance = 45;
  controls.minPolarAngle = 0.42;
  controls.maxPolarAngle = 1.28;
  const ground = roamMap.groundAt(hero.position.x, hero.position.z);
  hero.position.y = ground;
  roamHalo.visible = true;
  roamGoalMark.visible = false;
  const offset = camera.position.clone().sub(controls.target).normalize();
  controls.target.set(hero.position.x, ground + 0.68, hero.position.z);
  camera.position.copy(controls.target).addScaledVector(offset, 23);
  controls.update();
  updateRoamPrompt();
}
function exitRoam() {
  if (!roaming) return;
  roaming = false;
  document.body.classList.remove("roaming");
  roamToggle.hidden = false;
  roamKeys.clear();
  stopRoamPath();
  roamPrompt.hidden = true;
  roamNotice.hidden = true;
  roamHalo.visible = false;
  roamGoalMark.visible = false;
  $(".town-foot").textContent = overviewHint;
  closeSpot();
  focusGoal = null;
  controls.enablePan = true;
  controls.zoomToCursor = true;
  controls.minDistance = cameraSpec.minDistance;
  controls.maxDistance = cameraSpec.maxDistance;
  controls.minPolarAngle = 0.38;
  controls.maxPolarAngle = 1.38;
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();
}
function updateRoam(dt) {
  let right = 0,
    up = 0,
    moved = 0;
  if (card.hidden) {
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
  if (interiorPage.active || !roaming || e.ctrlKey || e.metaKey || e.altKey)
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
const interiorPage = createInteriorPage(
  {
    onExit: () => interiorPage.exit(),
    onShop: () => {
      const room = townInteriors[interiorPage.active];
      if (room?.prevFloor && interiorPage.enter(room.prevFloor))
        return townInteriors[room.prevFloor].greeting;
      return room?.shopReply ?? "";
    },
    onConsult: () => {
      const room = townInteriors[interiorPage.active];
      if (room?.nextFloor && interiorPage.enter(room.nextFloor))
        return townInteriors[room.nextFloor].greeting;
      return room?.workReply ?? "";
    },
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
  button.innerHTML = `<span>${room.name}</span><small>入屋 ›</small>`;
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
  const enabled = card.hidden && document.body.classList.contains("ready");
  if (!enabled) {
    barkSeen.clear();
    barkDirector.update(sec, barkSeen, { enabled: false });
    barkLayer.hide();
    return;
  }
  const panel = $(".town-panel")?.getBoundingClientRect();
  // 还要给气泡本身的宽度留出位置，不能只保证“尾巴尖”在面板右边。
  const leftLimit = innerWidth > 900 && panel ? panel.right + 24 + 140 : 105;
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
function enterTownInterior(id) {
  if (!interiorPage || !Object.hasOwn(townInteriors, id)) return false;
  barkDirector.clear();
  barkLayer.hide();
  if (roaming) {
    stopRoamPath();
    roamKeys.clear();
  }
  closeSpot();
  focusGoal = null;
  const opened = interiorPage.enter(id);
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
    roamGoTo(tx, tz);
  } else focusGoal = new T.Vector3(tx, 1.25, tz);
}
function closeSpot() {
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

// 回望全镇。天气保留玩家当前选的，不强制切回默认。
$("#reset-view").addEventListener("click", () => {
  if (roaming) return exitRoam();
  focusGoal = null;
  closeSpot();
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();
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
  for (const { spot, marker, height, state } of markers) {
    projected
      .set(state?.x ?? spot.x, state?.height ?? height, state?.z ?? spot.z)
      .project(camera);
    const x = (projected.x * 0.5 + 0.5) * innerWidth,
      y = (-projected.y * 0.5 + 0.5) * innerHeight;
    const on =
      projected.z > -1 &&
      projected.z < 1 &&
      x > -40 &&
      x < innerWidth + 40 &&
      y > -30 &&
      y < innerHeight + 30;
    marker.hidden = !on;
    if (on)
      marker.style.transform = `translate(-50%, -100%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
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
      delta.copy(focusGoal).sub(controls.target).multiplyScalar(0.09);
      if (delta.lengthSq() < 0.0009) {
        delta.copy(focusGoal).sub(controls.target);
        focusGoal = null;
      }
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
  renderer.render(scene, camera);
  updateMarkers();
  updateTownBarks(sec);
  updateRoamPrompt();
  if (!document.body.classList.contains("ready"))
    requestAnimationFrame(() => document.body.classList.add("ready"));
}
requestAnimationFrame(animate);

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// 验收直达：qinglan.html?interior=qinglanInn、linjiang.html?interior=tingchao 等。
const requestedInterior = params.get("interior");
if (requestedInterior && Object.hasOwn(townInteriors, requestedInterior))
  enterTownInterior(requestedInterior);
if (params.get("roam") === "1" && !interiorPage.active) enterRoam();
