import * as T from "three";
import { createNightSchedule, isNightHour } from "./night-wildlife-schedule.js";

// 夜间才出现的三种小访客：草间的萤火虫、谷口的蝙蝠、树上偶叫的猫头鹰。
// 全部只是场景表现：不写存档、不进入 roads 碰撞、不调用 models.rand，
// 不改变云溪行走边界或服务端移动地图。
// 等待均值（现实秒）在 night-wildlife-schedule.js：fireflies 70 / bats 130 / owl 95；
// 都只在 18:00–06:00 的夜间时钟内推进，触发后重新抽，偶尔才来一次。

const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => v * v * (3 - 2 * v);

export const FIREFLY_ZONES = [
  {
    id: "west-meadow",
    name: "西郊草甸",
    x: -51,
    z: 10,
    y: 1.05,
    w: 6.4,
    d: 4.4,
    count: 15,
  },
  {
    id: "east-meadow",
    name: "东郊松畔",
    x: 51,
    z: 11,
    y: 1.05,
    w: 6.4,
    d: 4.4,
    count: 15,
  },
  {
    id: "herb-garden",
    name: "百草园花圃",
    x: -16,
    z: -19.3,
    y: 1.05,
    w: 3.8,
    d: 2.3,
    count: 12,
  },
  {
    id: "rice-field",
    name: "稻香田边",
    x: -10,
    z: -1.8,
    y: 1.35,
    w: 4.6,
    d: 1.5,
    count: 14,
  },
  {
    id: "orchard",
    name: "桃源果庄",
    x: -32.5,
    z: 27,
    y: 1.05,
    w: 5.2,
    d: 2.2,
    count: 13,
  },
];

export const BAT_ROOSTS = [
  {
    id: "northwest-gap",
    name: "北岭西谷口",
    x: -24,
    z: -46,
    y: 6.0,
    rx: 4.8,
    rz: 3.1,
  },
  {
    id: "northeast-gap",
    name: "北岭东谷口",
    x: 26,
    z: -46,
    y: 5.9,
    rx: 4.4,
    rz: 2.9,
  },
  {
    id: "west-gap",
    name: "西坡谷口",
    x: -52,
    z: -13,
    y: 5.8,
    rx: 4.0,
    rz: 2.7,
  },
  { id: "east-gap", name: "东谷口", x: 51, z: 8, y: 5.7, rx: 4.2, rz: 2.8 },
  {
    id: "southwest-gap",
    name: "南坡西谷口",
    x: -25,
    z: 44.5,
    y: 5.9,
    rx: 4.5,
    rz: 2.9,
  },
  {
    id: "southeast-gap",
    name: "南坡东谷口",
    x: 25,
    z: 44.5,
    y: 5.8,
    rx: 4.3,
    rz: 2.8,
  },
];

// 这些是 garden.js 里手工种在镇子周围的树（x,z,height）；夜里猫头鹰偶尔落上去。
// 高度用 y≈h×树冠比例估算，树冠在冬季会缩；实际高度在 update 时用 look.canopy 校正。
export const OWL_PERCHES = [
  { id: "xinghua-west", name: "杏花里老树", x: -10, z: 10, h: 5 },
  { id: "east-garden", name: "东园树", x: 11, z: 10, h: 4 },
  { id: "northeast-tree", name: "东北坡树", x: 12, z: -8, h: 5 },
  { id: "north-tree", name: "北巷树", x: -6, z: -8, h: 5 },
  { id: "west-tree", name: "西巷树", x: -15, z: 9, h: 5 },
  { id: "north-centre", name: "听松院外树", x: 2, z: -9, h: 4.5 },
];

const owlColours = {
  brown: "#756047",
  dark: "#4e3e32",
  light: "#dfcba1",
  beak: "#d6a04c",
  eye: "#ffe48d",
  pupil: "#1d211d",
};

function owlTop(perch, look) {
  const canopy = Number.isFinite(look?.canopy) ? look.canopy : 1;
  return perch.h * canopy * 0.975;
}

function createOwl() {
  const root = new T.Group();
  const sphere = new T.SphereGeometry(1, 10, 7);
  const cone = new T.ConeGeometry(1, 1, 8);
  const box = new T.BoxGeometry(1, 1, 1);
  const standard = (color, extra = {}) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.95,
      flatShading: true,
      ...extra,
    });
  const brown = standard(owlColours.brown, {
    emissive: 0x2a2118,
    emissiveIntensity: 0.35,
  });
  const dark = standard(owlColours.dark);
  const light = standard(owlColours.light, {
    emissive: 0x463a28,
    emissiveIntensity: 0.4,
  });
  const beak = standard(owlColours.beak);
  const eye = new T.MeshBasicMaterial({
    color: owlColours.eye,
    toneMapped: false,
  });
  const pupil = new T.MeshBasicMaterial({ color: owlColours.pupil });
  const add = (parent, geo, mat, pos, scale, rot) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    return m;
  };

  add(root, sphere, brown, [0, 0.36, 0], [0.225, 0.31, 0.195]);
  add(root, sphere, light, [0, 0.34, 0.075], [0.158, 0.235, 0.15]);
  add(
    root,
    sphere,
    dark,
    [-0.2, 0.37, 0.01],
    [0.095, 0.255, 0.155],
    [0, 0, -0.1],
  );
  add(
    root,
    sphere,
    dark,
    [0.2, 0.37, 0.01],
    [0.095, 0.255, 0.155],
    [0, 0, 0.1],
  );
  add(root, cone, dark, [0, 0.13, -0.17], [0.13, 0.28, 0.09], [0.55, 0, 0]);
  add(root, box, beak, [-0.075, 0.055, 0.055], [0.065, 0.075, 0.11]);
  add(root, box, beak, [0.075, 0.055, 0.055], [0.065, 0.075, 0.11]);

  const head = new T.Group();
  head.position.set(0, 0.66, 0.035);
  root.add(head);
  add(head, sphere, brown, [0, 0, 0], [0.225, 0.205, 0.19]);
  add(head, sphere, light, [-0.095, 0.01, 0.158], [0.108, 0.11, 0.036]);
  add(head, sphere, light, [0.095, 0.01, 0.158], [0.108, 0.11, 0.036]);
  for (const s of [-1, 1]) {
    add(head, sphere, eye, [s * 0.09, 0.02, 0.195], [0.037, 0.038, 0.025]);
    add(head, sphere, pupil, [s * 0.09, 0.02, 0.215], [0.015, 0.02, 0.011]);
    add(
      head,
      cone,
      dark,
      [s * 0.13, 0.225, 0.005],
      [0.053, 0.17, 0.053],
      [0, 0, -s * 0.2],
    );
  }
  add(
    head,
    cone,
    beak,
    [0, -0.018, 0.23],
    [0.048, 0.11, 0.05],
    [Math.PI / 2, 0, 0],
  );
  add(head, sphere, light, [0, 0.14, 0.07], [0.13, 0.075, 0.1]);

  root.userData.head = head;
  root.scale.setScalar(0.78);
  root.visible = false;
  return root;
}

function hootTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 176;
  const x = c.getContext("2d");
  if (!x) return null;
  const round = (X, Y, W, H, R) => {
    x.beginPath();
    x.moveTo(X + R, Y);
    x.arcTo(X + W, Y, X + W, Y + H, R);
    x.arcTo(X + W, Y + H, X, Y + H, R);
    x.arcTo(X, Y + H, X, Y, R);
    x.arcTo(X, Y, X + W, Y, R);
    x.closePath();
  };
  x.clearRect(0, 0, 512, 176);
  x.lineJoin = "round";
  x.lineWidth = 7;
  x.strokeStyle = "#6d5843";
  x.fillStyle = "#fff7e2";
  round(24, 12, 464, 112, 28);
  x.fill();
  x.stroke();
  x.beginPath();
  x.moveTo(180, 121);
  x.lineTo(218, 164);
  x.lineTo(250, 121);
  x.closePath();
  x.fillStyle = "#fff7e2";
  x.fill();
  x.strokeStyle = "#6d5843";
  x.stroke();
  x.fillStyle = "#fff7e2";
  x.fillRect(174, 112, 86, 18);
  x.fillStyle = "#3a3127";
  x.font = "bold 70px KaiTi, STKaiti, 'Microsoft YaHei', serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("咕——咕——", 256, 70);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function glowTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  if (!x) return null;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,224,1)");
  g.addColorStop(0.22, "rgba(255,239,145,0.96)");
  g.addColorStop(0.5, "rgba(255,217,82,0.32)");
  g.addColorStop(1, "rgba(255,195,40,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function dotGeometry(count) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  geometry.setAttribute(
    "color",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  return geometry;
}

function batWingGeometry(sign) {
  const outline = [
    [0, 0, 0.06],
    [0.26, 0.055, 0.07],
    [0.67, 0, -0.04],
    [0.52, -0.045, -0.23],
    [0.37, -0.03, -0.1],
    [0.22, -0.04, -0.24],
    [0.1, -0.02, -0.12],
  ];
  const points = outline.flatMap(([x, y, z]) => [x * sign, y, z]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex([0, 1, 2, 0, 2, 4, 2, 3, 4, 0, 4, 6, 4, 5, 6]);
  g.computeVertexNormals();
  return g;
}

function createBat() {
  const root = new T.Group();
  const sphere = new T.SphereGeometry(1, 8, 6);
  const cone = new T.ConeGeometry(1, 1, 6);
  const bodyMat = new T.MeshBasicMaterial({ color: 0x51454e });
  const wingMat = new T.MeshBasicMaterial({
    color: 0x70616d,
    side: T.DoubleSide,
  });
  const eyeMat = new T.MeshBasicMaterial({
    color: 0xffe08a,
    toneMapped: false,
  });
  const mk = (geo, mat, pos, scale, rot) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    root.add(m);
    return m;
  };
  mk(sphere, bodyMat, [0, 0, 0], [0.1, 0.075, 0.19]);
  mk(sphere, bodyMat, [0, 0.035, 0.16], [0.082, 0.075, 0.085]);
  for (const s of [-1, 1]) {
    mk(
      cone,
      bodyMat,
      [s * 0.05, 0.12, 0.13],
      [0.03, 0.105, 0.03],
      [0, 0, -s * 0.25],
    );
    mk(sphere, eyeMat, [s * 0.038, 0.052, 0.228], [0.018, 0.015, 0.013]);
  }
  mk(
    cone,
    bodyMat,
    [0, 0.01, -0.19],
    [0.055, 0.14, 0.065],
    [-Math.PI / 2, 0, 0],
  );
  const wings = [];
  for (const sign of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(sign * 0.05, 0.03, 0.07);
    const sheet = new T.Mesh(batWingGeometry(sign), wingMat);
    pivot.add(sheet);
    root.add(pivot);
    wings.push({ pivot, sign });
  }
  root.userData.wings = wings;
  root.scale.setScalar(0.86);
  root.visible = false;
  return root;
}

function inView(camera, x, y, z, margin = 0.98) {
  const p = new T.Vector3(x, y, z).project(camera);
  return (
    p.z > -1 && p.z < 1 && Math.abs(p.x) < margin && Math.abs(p.y) < margin
  );
}

function pickCandidate(list, camera, random) {
  const visible = list.filter((c) => inView(camera, c.vx, c.vy, c.vz));
  return visible.length ? visible[Math.floor(random() * visible.length)] : null;
}

/**
 * 夜间野生动物。返回 { update, getActive }：
 * update(dt, hour, look, time, camera) 每帧由 world.js 调用。
 * `?nightlife=fireflies|bats|owl` 是验收用的一次性触发，仍需先到夜间，
 * 并把镜头移到相应地方（它会等到有目标入镜才出现）。
 */
export function nightWildlife(scene, camera, random = Math.random) {
  const schedule = createNightSchedule(random);
  const glow = glowTexture();
  const fireflies = FIREFLY_ZONES.map((zone) => {
    const geometry = dotGeometry(zone.count);
    const material = new T.PointsMaterial({
      size: 15 * Math.min(globalThis.devicePixelRatio || 1, 1.5),
      map: glow,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      sizeAttenuation: false,
      toneMapped: false,
    });
    const points = new T.Points(geometry, material);
    points.visible = false;
    points.frustumCulled = false;
    points.renderOrder = 3;
    scene.add(points);
    return {
      zone,
      geometry,
      material,
      points,
      flies: [],
      elapsed: 0,
      duration: 0,
    };
  });

  const bats = Array.from({ length: 5 }, () => {
    const b = createBat();
    scene.add(b);
    return b;
  });

  const owl = createOwl();
  scene.add(owl);
  const hoot = new T.Sprite(
    new T.SpriteMaterial({
      map: hootTexture(),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    }),
  );
  hoot.position.set(0, 1.27, 0);
  hoot.scale.set(3.4, 1.17, 1);
  hoot.renderOrder = 8;
  owl.add(hoot);
  const owlHead = owl.userData.head;

  let fireflyEvent = null;
  let batEvent = null;
  let owlEvent = null;
  let requested = null;
  if (typeof location !== "undefined") {
    const q = new URLSearchParams(location.search).get("nightlife");
    if (["fireflies", "bats", "owl"].includes(q)) requested = q;
  }

  function launchFireflies(cam) {
    const items = fireflies.map((f) => ({
      ...f,
      x: f.zone.x,
      z: f.zone.z,
      vx: f.zone.x,
      vy: f.zone.y + 0.2,
      vz: f.zone.z,
    }));
    const picked = pickCandidate(items, cam, random);
    if (!picked) return null;
    const state = fireflies.find((f) => f.zone === picked.zone);
    state.elapsed = 0;
    state.duration = between(random, 12, 22);
    const flies = [];
    for (let i = 0; i < state.zone.count; i++) {
      const a = random() * TAU,
        r = Math.sqrt(random());
      flies.push({
        dx: Math.cos(a) * r * state.zone.w * 0.5,
        dz: Math.sin(a) * r * state.zone.d * 0.5,
        dy: between(random, -0.28, 0.54),
        ax: between(random, 0.2, 0.6),
        ay: between(random, 0.12, 0.32),
        az: between(random, 0.2, 0.55),
        sx: between(random, 0.35, 0.8),
        sy: between(random, 0.45, 0.95),
        sz: between(random, 0.35, 0.8),
        phase: random() * TAU,
        tw: between(random, 1.1, 2.8),
        bright: between(random, 0.55, 1),
      });
    }
    state.flies = flies;
    state.points.visible = true;
    fireflyEvent = state;
    return state;
  }

  function updateFireflies(elapsed, time) {
    if (!fireflyEvent) return;
    const state = fireflyEvent;
    const env = smooth(
      clamp01(Math.min(elapsed / 1.1, (state.duration - elapsed) / 2.0)),
    );
    state.material.opacity = env * 0.95;
    const pos = state.geometry.attributes.position.array;
    const col = state.geometry.attributes.color.array;
    for (let i = 0; i < state.zone.count; i++) {
      const f = state.flies[i];
      pos[i * 3] = state.zone.x + f.dx + Math.sin(time * f.sx + f.phase) * f.ax;
      pos[i * 3 + 1] =
        state.zone.y + f.dy + Math.sin(time * f.sy + f.phase * 1.7) * f.ay;
      pos[i * 3 + 2] =
        state.zone.z + f.dz + Math.cos(time * f.sz + f.phase * 0.7) * f.az;
      const twinkle = Math.pow(Math.sin(time * f.tw + f.phase) * 0.5 + 0.5, 3);
      const b = f.bright * (0.22 + 0.78 * twinkle);
      col[i * 3] = b;
      col[i * 3 + 1] = b * 0.91;
      col[i * 3 + 2] = b * 0.4;
    }
    state.geometry.attributes.position.needsUpdate = true;
    state.geometry.attributes.color.needsUpdate = true;
    if (elapsed >= state.duration) {
      state.points.visible = false;
      fireflyEvent = null;
    }
  }

  function launchBats(cam) {
    const list = BAT_ROOSTS.map((r) => ({ ...r, vx: r.x, vy: r.y, vz: r.z }));
    const roost = pickCandidate(list, cam, random);
    if (!roost) return null;
    const count = 3 + Math.floor(random() * 3);
    const duration = between(random, 8, 14);
    const members = [];
    for (let i = 0; i < bats.length; i++) bats[i].visible = false;
    for (let i = 0; i < count; i++) {
      members.push({
        model: bats[i],
        phase: random() * TAU,
        rx: between(random, 2.2, roost.rx),
        rz: between(random, 1.5, roost.rz),
        speed: between(random, 0.62, 1.05),
        dir: random() < 0.5 ? -1 : 1,
        lift: between(random, -0.55, 0.7),
        flap: between(random, 8.5, 11.5),
        swing: random() * TAU,
      });
      bats[i].visible = true;
    }
    batEvent = { roost, elapsed: 0, duration, members };
    return batEvent;
  }

  function updateBats(elapsed, time) {
    if (!batEvent) return;
    const e = batEvent;
    for (const m of e.members) {
      const a = m.phase + elapsed * m.speed * m.dir;
      const x =
        e.roost.x +
        Math.cos(a) * m.rx +
        Math.cos(a * 3 + m.swing) * m.rx * 0.12;
      const z =
        e.roost.z +
        Math.sin(a) * m.rz +
        Math.sin(a * 2 + m.swing) * m.rz * 0.14;
      const y =
        e.roost.y +
        m.lift +
        Math.sin(a * 2 + m.swing) * 0.48 +
        Math.sin(time * 1.7 + m.phase) * 0.12;
      const da = 0.02;
      const aa = a + da * m.speed * m.dir;
      const x2 =
        e.roost.x +
        Math.cos(aa) * m.rx +
        Math.cos(aa * 3 + m.swing) * m.rx * 0.12;
      const z2 =
        e.roost.z +
        Math.sin(aa) * m.rz +
        Math.sin(aa * 2 + m.swing) * m.rz * 0.14;
      m.model.position.set(x, y, z);
      m.model.rotation.set(
        Math.sin(a * 2 + m.swing) * 0.08,
        Math.atan2(x2 - x, z2 - z),
        -0.18 * Math.cos(a * 2 + m.swing),
      );
      const lift = Math.sin(time * m.flap + m.phase) * 0.86;
      m.model.userData.wings[0].pivot.rotation.z =
        lift * m.model.userData.wings[0].sign;
      m.model.userData.wings[1].pivot.rotation.z =
        lift * m.model.userData.wings[1].sign;
    }
    if (elapsed >= e.duration) {
      for (const m of e.members) m.model.visible = false;
      batEvent = null;
    }
  }

  function launchOwl(look, cam) {
    const list = OWL_PERCHES.map((p) => ({
      ...p,
      y: owlTop(p, look),
      vx: p.x,
      vy: owlTop(p, look) + 0.35,
      vz: p.z,
    }));
    const perch = pickCandidate(list, cam, random);
    if (!perch) return null;
    owl.position.set(perch.x, perch.y, perch.z);
    owl.rotation.set(
      0,
      Math.atan2(cam.position.x - perch.x, cam.position.z - perch.z),
      0,
    );
    owl.visible = true;
    owlEvent = {
      elapsed: 0,
      duration: between(random, 3.25, 4.15),
      perch,
      hoot,
    };
    return owlEvent;
  }

  function updateOwl(elapsed) {
    if (!owlEvent) return;
    const e = owlEvent;
    const pulse = (a, b) =>
      smooth(clamp01((elapsed - a) / 0.16)) *
      smooth(clamp01((b - elapsed) / 0.28));
    const envelope = Math.max(pulse(0.22, 1.12), pulse(1.4, 2.34));
    e.hoot.material.opacity = envelope * 0.96;
    e.hoot.visible = envelope > 0.005;
    owlHead.rotation.z = Math.sin(elapsed * 15) * 0.075 * envelope;
    owlHead.rotation.x = -0.05 + Math.sin(elapsed * 11) * 0.05 * envelope;
    if (elapsed >= e.duration) {
      owl.visible = false;
      owlEvent = null;
    }
  }

  function hideAll() {
    for (const f of fireflies) {
      f.points.visible = false;
      f.material.opacity = 0;
    }
    for (const b of bats) b.visible = false;
    owl.visible = false;
    hoot.visible = false;
    hoot.material.opacity = 0;
    owlHead.rotation.set(0, 0, 0);
    fireflyEvent = null;
    batEvent = null;
    owlEvent = null;
  }

  function update(dt, hour, look, time, cam = camera, rain = null) {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    if (!isNightHour(hour)) {
      hideAll();
      return;
    }
    cam.updateMatrixWorld();
    if (fireflyEvent && (rain?.amount ?? 0) > 0.06) {
      fireflyEvent.points.visible = false;
      fireflyEvent = null;
    }
    if (requested) {
      const kind = requested;
      if (launch(kind, look, cam, true, rain)) requested = null;
    }
    const busy = {
      fireflies: !!fireflyEvent,
      bats: !!batEvent,
      owl: !!owlEvent,
    };
    for (const kind of schedule.update(safeDt, hour, busy))
      launch(kind, look, cam, false, rain);
    if (fireflyEvent) {
      fireflyEvent.elapsed += safeDt;
      updateFireflies(fireflyEvent.elapsed, time);
      if (fireflyEvent && fireflyEvent.elapsed >= fireflyEvent.duration) {
        fireflyEvent.points.visible = false;
        fireflyEvent = null;
      }
    }
    if (batEvent) {
      batEvent.elapsed += safeDt;
      updateBats(batEvent.elapsed, time);
      if (batEvent && batEvent.elapsed >= batEvent.duration) {
        for (const m of batEvent.members) m.model.visible = false;
        batEvent = null;
      }
    }
    if (owlEvent) {
      owlEvent.elapsed += safeDt;
      updateOwl(owlEvent.elapsed);
      if (owlEvent && owlEvent.elapsed >= owlEvent.duration) {
        owl.visible = false;
        owlEvent = null;
      }
    }
  }

  function launch(kind, look, cam, debug, rain = null) {
    if (kind === "fireflies") {
      if (
        !debug &&
        ((typeof look?.snow === "number" && look.snow > 0.55) ||
          (rain?.amount ?? 0) > 0.02)
      )
        return null;
      return launchFireflies(cam);
    }
    if (kind === "bats") return launchBats(cam);
    if (kind === "owl") return launchOwl(look, cam);
    return null;
  }

  return {
    update,
    getActive: () => ({
      fireflies: !!fireflyEvent,
      bats: !!batEvent,
      owl: !!owlEvent,
    }),
  };
}
