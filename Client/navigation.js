import { limits } from "./districts.js";
const keys = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
};
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

// Move the camera and its look-at target together, along screen axes projected onto the ground.
export function pan(camera, controls, right, up, step) {
  const t = controls.target,
    angle = controls.getAzimuthalAngle();
  const c = Math.cos(angle),
    s = Math.sin(angle),
    distance = step / Math.max(1, Math.hypot(right, up));
  const x = clamp(
    t.x + (right * c - up * s) * distance,
    limits.west,
    limits.east,
  );
  const z = clamp(
    t.z - (right * s + up * c) * distance,
    limits.north,
    limits.south,
  );
  camera.position.x += x - t.x;
  camera.position.z += z - t.z;
  t.x = x;
  t.z = z;
}

export function navigation(camera, controls, enabled, travel) {
  const held = new Map();
  let fast = false;
  function move(directions, dt) {
    const motion = (a, b) =>
      Number(directions.has(a)) - Number(directions.has(b));
    const right = motion("right", "left"),
      up = motion("up", "down");
    if (!controls.enablePan)
      travel(right, up, dt, fast, controls.getAzimuthalAngle());
    else
      pan(camera, controls, right, up, (dt * (fast ? 32 : 14)) / camera.zoom);
  }
  function press(key, dir) {
    if (held.has(key)) return;
    held.set(key, dir);
    // A tap shorter than one frame still advances by one small step.
    move(new Set(held.values()), 0.055);
  }
  window.addEventListener("keydown", (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.isComposing ||
      !enabled() ||
      e.target.isContentEditable ||
      e.target.matches?.("textarea,input,select")
    )
      return;
    fast = e.shiftKey;
    if (keys[e.code]) {
      e.preventDefault();
      press(e.code, keys[e.code]);
    }
  });
  window.addEventListener("keyup", (e) => {
    held.delete(e.code);
    fast = e.shiftKey;
  });
  const reset = () => {
    held.clear();
    fast = false;
  };
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  for (const b of document.querySelectorAll("[data-pan]")) {
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      b.setPointerCapture(e.pointerId);
      if (enabled()) press(e.pointerId, b.dataset.pan);
    });
    b.addEventListener("lostpointercapture", (e) => held.delete(e.pointerId));
    b.addEventListener("click", (e) => {
      if (!e.detail && enabled()) move(new Set([b.dataset.pan]), 0.12);
    });
  }
  return (dt) => {
    if (!enabled()) return reset();
    move(new Set(held.values()), Math.min(dt, 0.12));
  };
}
