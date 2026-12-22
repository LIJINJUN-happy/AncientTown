import * as T from "three";

// 场景级雨丝与雨脚，只读 rain-schedule.js 的 kind/amount；不存档、不碰碰撞、不调用 models.rand。
// 雨丝是一组 LineSegments（每条两顶点），雨脚水花是一组 Points；都只在当前镜头附近生成。
const MAX_DROPS = 1250;
const MAX_SPLASHES = 100;
const TOP = 14;
const PROFILES = {
  drizzle: {
    drops: 440,
    speed: 10.5,
    length: 0.28,
    lengthJitter: 0.16,
    wind: 0.36,
    opacity: 0.28,
    splashes: 16,
    splashOpacity: 0.25,
  },
  light: {
    drops: 700,
    speed: 13.5,
    length: 0.34,
    lengthJitter: 0.2,
    wind: 0.45,
    opacity: 0.36,
    splashes: 36,
    splashOpacity: 0.34,
  },
  heavy: {
    drops: 1150,
    speed: 20,
    length: 0.5,
    lengthJitter: 0.34,
    wind: 0.72,
    opacity: 0.5,
    splashes: 88,
    splashOpacity: 0.52,
  },
};

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function softDisc() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const c = canvas.getContext("2d");
  if (!c) return null;
  const g = c.createRadialGradient(12, 12, 0, 12, 12, 12);
  g.addColorStop(0, "rgba(225,246,255,1)");
  g.addColorStop(0.45, "rgba(185,229,248,.65)");
  g.addColorStop(1, "rgba(170,220,240,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 24, 24);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/**
 * 返回 { update(state, dt, time, target, camera, quality) }。
 * state 来自 rain-schedule.js 的 rainAt()：{ kind: "dry"|"drizzle"|"light"|"heavy", amount }。
 */
export function rainWeather(scene) {
  const random = generator(0x0b11c3);
  const rx = new Float32Array(MAX_DROPS);
  const rz = new Float32Array(MAX_DROPS);
  const speed = new Float32Array(MAX_DROPS);
  const size = new Float32Array(MAX_DROPS);
  const y = new Float32Array(MAX_DROPS);
  for (let i = 0; i < MAX_DROPS; i++) {
    rx[i] = random() * 2 - 1;
    rz[i] = random() * 2 - 1;
    speed[i] = 0.72 + random() * 0.58;
    size[i] = 0.72 + random() * 0.55;
    y[i] = random() * TOP;
  }
  const linePositions = new Float32Array(MAX_DROPS * 6);
  const lineGeometry = new T.BufferGeometry();
  const lineAttribute = new T.BufferAttribute(linePositions, 3);
  lineGeometry.setAttribute("position", lineAttribute);
  const lineMaterial = new T.LineBasicMaterial({
    color: 0xd0e2ef,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    toneMapped: false,
  });
  const lines = new T.LineSegments(lineGeometry, lineMaterial);
  lines.frustumCulled = false;
  lines.renderOrder = 26;
  lines.visible = false;
  scene.add(lines);

  const splashRx = new Float32Array(MAX_SPLASHES);
  const splashRz = new Float32Array(MAX_SPLASHES);
  const splashPhase = new Float32Array(MAX_SPLASHES);
  for (let i = 0; i < MAX_SPLASHES; i++) {
    splashRx[i] = random() * 2 - 1;
    splashRz[i] = random() * 2 - 1;
    splashPhase[i] = random() * Math.PI * 2;
  }
  const splashPositions = new Float32Array(MAX_SPLASHES * 3);
  const splashGeometry = new T.BufferGeometry();
  const splashAttribute = new T.BufferAttribute(splashPositions, 3);
  splashGeometry.setAttribute("position", splashAttribute);
  const splashMaterial = new T.PointsMaterial({
    color: 0xdbeeff,
    map: softDisc(),
    size: 5 * Math.min(globalThis.devicePixelRatio || 1, 1.5),
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    alphaTest: 0.02,
    toneMapped: false,
  });
  const splashes = new T.Points(splashGeometry, splashMaterial);
  splashes.frustumCulled = false;
  splashes.renderOrder = 24;
  splashes.visible = false;
  scene.add(splashes);

  return {
    lines,
    splashes,
    update(state, dt, time, target, camera, quality = 1) {
      const profile = PROFILES[state?.kind];
      if (!profile || !(state.amount > 0)) {
        lines.visible = false;
        splashes.visible = false;
        return;
      }
      const safeDt = Math.max(0, Math.min(0.1, dt));
      const zoom = Math.max(0.2, camera.zoom);
      const halfWidth = (camera.right - camera.left) / (2 * zoom);
      const halfHeight = (camera.top - camera.bottom) / (2 * zoom);
      const radius = Math.min(
        42,
        Math.max(9, Math.max(halfWidth, halfHeight) * 0.92),
      );
      const active = Math.min(
        MAX_DROPS,
        Math.round(
          profile.drops * quality * Math.max(0.55, state.amount / 0.55),
        ),
      );
      lines.visible = true;
      lineGeometry.setDrawRange(0, active * 2);
      lineMaterial.opacity = profile.opacity * (0.78 + 0.22 * state.amount);
      for (let i = 0; i < active; i++) {
        let yy = y[i] - profile.speed * speed[i] * safeDt;
        if (yy < 0.16) yy += TOP;
        y[i] = yy;
        const x = target.x + rx[i] * radius;
        const z = target.z + rz[i] * radius;
        const len =
          profile.length * size[i] +
          profile.lengthJitter * (0.3 + (0.7 * (size[i] - 0.72)) / 0.55);
        const i6 = i * 6;
        linePositions[i6] = x;
        linePositions[i6 + 1] = yy;
        linePositions[i6 + 2] = z;
        linePositions[i6 + 3] = x - profile.wind * len;
        linePositions[i6 + 4] = yy + len;
        linePositions[i6 + 5] = z + profile.wind * len * 0.22;
      }
      lineAttribute.needsUpdate = true;

      const splashCount = Math.min(
        MAX_SPLASHES,
        Math.round(profile.splashes * quality),
      );
      splashes.visible = splashCount > 0;
      splashGeometry.setDrawRange(0, splashCount);
      splashMaterial.opacity =
        profile.splashOpacity * (0.78 + 0.22 * state.amount);
      for (let i = 0; i < splashCount; i++) {
        const i3 = i * 3;
        splashPositions[i3] = target.x + splashRx[i] * radius * 0.95;
        splashPositions[i3 + 1] = 0.075;
        splashPositions[i3 + 2] = target.z + splashRz[i] * radius * 0.95;
      }
      splashAttribute.needsUpdate = true;
    },
  };
}
