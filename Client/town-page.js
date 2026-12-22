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
    barkSeen.set(
      entry.spot.id,
      Math.hypot(x - controls.target.x, z - controls.target.z),
    );
  }
  const active = barkDirector.update(sec, barkSeen, {
    enabled: true,
    allowNear: true,
    allowFar: true,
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
  focusGoal = new T.Vector3(hit.x, 1.25, hit.z);
  if (activeKind === "npc") {
    const state = life?.states.get(id);
    if (state) focusGoal.set(state.x, 1.25, state.z);
  }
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
  if (!activeSpot) return;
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

function animate(now) {
  requestAnimationFrame(animate);
  if (interiorPage.active) return;
  const sec = now / 1000;
  controls.update();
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
  for (const { model, phase } of npcs) pose(model, phase, sec);
  life?.update(sec);
  const wheel = scene.userData.qlWheel;
  if (wheel) wheel.rotation.z = sec * 0.42;
  renderer.render(scene, camera);
  updateMarkers();
  updateTownBarks(sec);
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
