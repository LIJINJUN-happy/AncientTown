import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildWaterfallScene, WATERFALL_VIEWS } from "./waterfall-scene.js";

const params = new URLSearchParams(location.search);
const slot = params.get("slot") === "2" ? 2 : 1;
for (const link of document.querySelectorAll("a[data-wf-link]")) {
  const url = new URL(link.getAttribute("href"), location.href);
  if (slot === 2) url.searchParams.set("slot", "2");
  // 链接文字里的 href="./" 解析后是站点根目录 "/"；不能只取最后一段，
  // 否则会得到 "?slot=2"，反而又打开 waterfall.html。保留解析后的完整地址。
  link.setAttribute("href", url.href);
}

const canvas = document.querySelector("#wf-canvas");
const loading = document.querySelector("#wf-loading");
const hint = document.querySelector("#wf-view-hint");
const viewButtons = [...document.querySelectorAll("[data-wf-view]")];
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
} catch (error) {
  loading.textContent = "这片山岚需要在支持 WebGL 的浏览器里观看。";
  loading.classList.add("wf-loading-error");
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = T.SRGBColorSpace;

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(39, 1, 0.1, 190);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.rotateSpeed = 0.46;
controls.zoomSpeed = 0.72;
controls.minDistance = 8;
controls.maxDistance = 52;
controls.minPolarAngle = 0.42;
controls.maxPolarAngle = 1.94;
controls.minAzimuthAngle = -0.72;
controls.maxAzimuthAngle = 0.84;

const world = buildWaterfallScene(scene);
let activeView = WATERFALL_VIEWS[params.get("view")]
  ? params.get("view")
  : "terrace";
let tween = null;

function viewForScreen(view) {
  const aspect = innerWidth / innerHeight;
  const scale = aspect < 1.22 ? 1 + (1.22 - aspect) * 0.85 : 1;
  return {
    ...view,
    position: [
      view.position[0] * scale,
      view.position[1],
      view.position[2] * scale,
    ],
    fov:
      aspect < 1.22
        ? Math.min(view.fov + (1.22 - aspect) * 9, view.fov + 10)
        : view.fov,
  };
}

function setPressed() {
  for (const button of viewButtons) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.wfView === activeView),
    );
  }
  hint.textContent = WATERFALL_VIEWS[activeView].hint;
}

function applyView(name, immediate = false) {
  const view = viewForScreen(WATERFALL_VIEWS[name]);
  activeView = name;
  setPressed();
  if (immediate) {
    camera.position.fromArray(view.position);
    controls.target.fromArray(view.target);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    controls.update();
    tween = null;
  } else {
    tween = {
      elapsed: 0,
      duration: 1.35,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      fromFov: camera.fov,
      toPosition: new T.Vector3(...view.position),
      toTarget: new T.Vector3(...view.target),
      toFov: view.fov,
    };
  }
  const next = new URL(location.href);
  if (name === "terrace") next.searchParams.delete("view");
  else next.searchParams.set("view", name);
  history.replaceState(null, "", next);
}

applyView(activeView, true);
for (const button of viewButtons) {
  button.addEventListener("click", () => applyView(button.dataset.wfView));
}
controls.addEventListener("start", () => {
  tween = null;
});
canvas.addEventListener("pointerdown", () => {
  document.body.classList.add("wf-touched");
});

function resize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (!tween) {
    const view = viewForScreen(WATERFALL_VIEWS[activeView]);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
  }
}
addEventListener("resize", resize);
resize();

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  elapsed += dt;
  world.update(elapsed);
  if (tween) {
    tween.elapsed += dt;
    const k = Math.min(1, tween.elapsed / tween.duration);
    const e = k * k * (3 - 2 * k);
    camera.position.lerpVectors(tween.fromPosition, tween.toPosition, e);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
    camera.fov = tween.fromFov + (tween.toFov - tween.fromFov) * e;
    camera.updateProjectionMatrix();
    if (k >= 1) tween = null;
  }
  controls.update();
  renderer.render(scene, camera);
  if (!document.body.classList.contains("wf-ready")) {
    document.body.classList.add("wf-ready");
    loading?.classList.add("wf-loaded");
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
