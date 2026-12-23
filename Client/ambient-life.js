import * as T from "three";
import { ground } from "./roads.js";

// 不抢主线、不进存档、不参与寻路的乡野生气：
// 云溪河里的鱼影、荷上蜻蜓与青蛙、花间蜂群和偶尔露面的蛇；
// 临江的鱼、乌龟、鹅、草坡上的猪；青岚草地的小鸡、刺猬与花边蝴蝶。
// 所有动画都只依赖经过的秒数，暂停或刷新不会累积脏状态。

const TAU = Math.PI * 2;
const WATER_Y = -0.38; // 与 surfaces.js 的河面平齐
const YUNXI_GRASS_Y = -0.05; // land.js 草地顶面，低于角色行走高度
const YUNXI_WATER = WATER_Y + 0.011;
const YUNXI_PAD = WATER_Y + 0.017;
const RIVER_SHADOW_COLOR = 0x173f3b;

function flat(color, roughness = 0.9) {
  return new T.MeshStandardMaterial({ color, roughness, flatShading: true });
}

function soft(color, opacity = 1) {
  return new T.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
    side: T.DoubleSide,
  });
}

const sphereGeo = new T.SphereGeometry(1, 8, 6);
const coneGeo = new T.ConeGeometry(1, 1, 6);
const cylinderGeo = new T.CylinderGeometry(1, 1, 1, 6);
const discGeo = new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const wingGeo = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
const rippleGeo = new T.RingGeometry(0.64, 1, 20).rotateX(-Math.PI / 2);

function piece(geo, material, sx = 1, sy = sx, sz = sx) {
  const m = new T.Mesh(geo, material);
  m.scale.set(sx, sy, sz);
  return m;
}

function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

const fishTailGeo = (() => {
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-0.44, 0.31);
  shape.lineTo(-0.31, 0);
  shape.lineTo(-0.44, -0.31);
  shape.closePath();
  return new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
})();

// 十瓣花冠：从上方看是一圈花瓣，不用几十个独立网格。
const blossomGeo = (() => {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const r = i % 2 ? 0.48 : 1;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
})();

function fishShadow(length, opacity = 0.32) {
  const group = new T.Group();
  group.name = "河里鱼影";
  const material = soft(RIVER_SHADOW_COLOR, opacity);
  const body = piece(sphereGeo, material, length * 0.38, 0.009, length * 0.115);
  const tail = new T.Mesh(fishTailGeo, material);
  tail.scale.setScalar(length * 0.94);
  tail.position.x = -length * 0.3;
  const fin = piece(sphereGeo, material, length * 0.12, 0.005, length * 0.05);
  fin.position.set(length * 0.02, 0.002, length * 0.12);
  fin.rotation.y = 0.5;
  group.add(body, tail, fin);
  return { group, tail };
}

function addFish(shadowScene, spec) {
  const group = new T.Group();
  group.name = spec.name || "临江水鱼";
  let tail;
  if (spec.shadow) {
    const made = fishShadow(spec.length, spec.opacity);
    tail = made.tail;
    group.add(...made.group.children);
  } else {
    const material = new T.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.58,
      flatShading: true,
      transparent: (spec.opacity ?? 1) < 1,
      opacity: spec.opacity ?? 1,
      depthWrite: (spec.opacity ?? 1) >= 1,
    });
    const body = piece(
      sphereGeo,
      material,
      spec.length * 0.36,
      spec.length * 0.068,
      spec.length * 0.15,
    );
    tail = new T.Mesh(fishTailGeo, material);
    tail.scale.setScalar(spec.length * 0.94);
    tail.position.x = -spec.length * 0.3;
    const fin = piece(
      coneGeo,
      material,
      spec.length * 0.075,
      spec.length * 0.08,
      spec.length * 0.04,
    );
    fin.position.set(-spec.length * 0.01, spec.length * 0.06, 0);
    group.add(body, tail, fin);
    if (spec.length > 0.8) {
      for (const side of [-1, 1]) {
        const eye = piece(sphereGeo, soft(0x1d1a16), 0.017, 0.017, 0.017);
        eye.position.set(
          spec.length * 0.24,
          spec.length * 0.022,
          side * spec.length * 0.078,
        );
        group.add(eye);
      }
    }
  }
  shadowScene.add(group);
  return {
    ...spec,
    group,
    tail,
    current: { x: spec.cx, z: spec.cz },
  };
}

function updateFish(fish, time) {
  const a = fish.phase + fish.speed * time;
  const x = fish.cx + fish.rx * Math.cos(a);
  const z = fish.cz + fish.rz * Math.sin(a);
  const vx = -fish.rx * Math.sin(a) * fish.speed;
  const vz = fish.rz * Math.cos(a) * fish.speed;
  fish.current.x = x;
  fish.current.z = z;
  fish.group.position.set(
    x,
    fish.y + Math.sin(a * 2.3 + fish.phase) * 0.003,
    z,
  );
  fish.group.rotation.y = Math.atan2(-vz, vx);
  fish.tail.rotation.y =
    Math.sin(time * (fish.tailRate || 5.2) + fish.phase) * 0.42;
}

function addYunxiFish(scene) {
  const specs = [
    {
      length: 1.1,
      cx: -10.3,
      cz: 4.15,
      rx: 4.4,
      rz: 1.35,
      speed: 0.095,
      phase: 0.4,
      y: YUNXI_WATER + 0.004,
      opacity: 0.34,
      shadow: true,
    },
    {
      length: 0.82,
      cx: 5.1,
      cz: 3.45,
      rx: 4.1,
      rz: 1.45,
      speed: -0.12,
      phase: 2.1,
      y: YUNXI_WATER + 0.002,
      opacity: 0.31,
      shadow: true,
    },
    {
      length: 0.58,
      cx: -16.2,
      cz: 5.0,
      rx: 3.35,
      rz: 0.92,
      speed: 0.17,
      phase: 3.4,
      y: YUNXI_WATER + 0.001,
      opacity: 0.3,
      shadow: true,
    },
    {
      length: 0.5,
      cx: -6.4,
      cz: 2.9,
      rx: 2.6,
      rz: 0.86,
      speed: 0.23,
      phase: 5.2,
      y: YUNXI_WATER + 0.002,
      opacity: 0.27,
      shadow: true,
    },
    {
      length: 0.78,
      cx: 18.6,
      cz: 4.55,
      rx: 3.65,
      rz: 1.28,
      speed: -0.13,
      phase: 1.3,
      y: YUNXI_WATER + 0.003,
      opacity: 0.3,
      shadow: true,
    },
  ];
  const fish = specs.map((spec) => addFish(scene, spec));
  for (const f of fish) updateFish(f, 0);
  return fish;
}

function addDragonfly(scene, pad, index, wingsMat) {
  const group = new T.Group();
  group.name = "荷上蜻蜓";
  const bodyMat = flat(index % 2 ? 0x1f8195 : 0x29815f, 0.6);
  const tail = piece(cylinderGeo, bodyMat, 0.018, 0.19, 0.018);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.105;
  const thorax = piece(sphereGeo, bodyMat, 0.055, 0.045, 0.048);
  thorax.position.x = 0.055;
  const head = piece(sphereGeo, bodyMat, 0.043, 0.045, 0.041);
  head.position.x = 0.14;
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, soft(0x152f32), 0.024, 0.026, 0.023);
    eye.position.set(0.165, 0.026, side * 0.035);
    group.add(eye);
    eyes.push(eye);
  }
  group.add(tail, thorax, head);
  const wings = [];
  for (const [x, span] of [
    [0.075, 0.18],
    [-0.005, 0.155],
  ]) {
    for (const side of [-1, 1]) {
      const wing = new T.Mesh(wingGeo, wingsMat);
      wing.position.set(x, 0.055, 0);
      wing.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      wing.scale.set(span, 1, span * 0.34);
      group.add(wing);
      wings.push({ mesh: wing, span });
    }
  }
  group.scale.setScalar(1.15);
  scene.add(group);
  const spec = [
    { phase: 0.2, rest: 6.4, period: 17.5, radius: 0.82, speed: 1.18 },
    { phase: 3.1, rest: 5.2, period: 18.8, radius: 0.72, speed: -1.04 },
    { phase: 8.2, rest: 5.8, period: 16.7, radius: 0.96, speed: 1.32 },
    { phase: 11.4, rest: 6.9, period: 19.4, radius: 0.68, speed: -1.1 },
  ][index % 4];
  return { group, wings, pad, ...spec, landed: false, yaw: index * 1.7 + 0.4 };
}

function updateDragonfly(d, time) {
  const cycle = (((time + d.phase) % d.period) + d.period) % d.period;
  const landed = cycle < d.rest;
  d.landed = landed;
  if (landed) {
    d.group.position.set(
      d.pad.x + Math.sin(time * 1.4 + d.phase) * 0.035,
      d.pad.y + 0.078 + Math.sin(time * 2.1 + d.phase) * 0.006,
      d.pad.z + Math.cos(time * 1.1 + d.phase) * 0.03,
    );
    d.group.rotation.y = d.yaw + Math.sin(time * 0.6 + d.phase) * 0.12;
    for (const wing of d.wings) {
      const fold = 0.5 + 0.025 * Math.sin(time * 2.3 + d.phase);
      wing.mesh.scale.x = wing.span * fold;
    }
    return;
  }
  const a = time * d.speed + d.phase;
  const x = d.pad.x + Math.cos(a) * d.radius;
  const z = d.pad.z + Math.sin(a) * d.radius * 0.68;
  const vx = -Math.sin(a) * d.speed;
  const vz = Math.cos(a) * d.speed * 0.68;
  d.group.position.set(x, d.pad.y + 0.42 + Math.sin(a * 2.2) * 0.11, z);
  d.group.rotation.y = Math.atan2(-vz, vx);
  for (const wing of d.wings) {
    const flutter = 0.82 + 0.16 * Math.sin(time * 41 + d.phase);
    wing.mesh.scale.x = wing.span * flutter;
  }
}

function addLotusPads(scene) {
  const padMats = [
    flat(0x5d8c53, 0.95),
    flat(0x719b5b, 0.95),
    flat(0x4f7e54, 0.95),
  ];
  const budMat = flat(0xe8a6a8, 0.82);
  const centerMat = flat(0xf5d86f, 0.8);
  const specs = [
    [-12.5, 2.05, 0.34],
    [-11.7, 2.6, 0.45],
    [-10.85, 2.0, 0.27],
    [-11.05, 2.92, 0.3],
    [-3.45, 5.3, 0.32],
    [-2.63, 5.82, 0.41],
    [-1.92, 5.15, 0.26],
    [-2.0, 4.75, 0.2],
    [5.57, 2.05, 0.36],
    [6.46, 2.44, 0.49],
    [7.23, 1.97, 0.3],
  ];
  const pads = specs.map(([x, z, r], i) => {
    const y = YUNXI_PAD + (i % 3) * 0.001;
    const pad = new T.Mesh(discGeo, padMats[i % padMats.length]);
    pad.name = "荷叶";
    pad.position.set(x, y, z);
    pad.scale.set(r, 1, r * (0.75 + (i % 2) * 0.08));
    pad.rotation.y = i * 0.71;
    pad.receiveShadow = true;
    scene.add(pad);
    if (i % 3 === 1) {
      const bud = new T.Mesh(coneGeo, budMat);
      bud.name = "荷花苞";
      bud.position.set(x + r * 0.28, y + 0.09, z - r * 0.12);
      bud.scale.set(0.046, 0.15, 0.046);
      bud.rotation.z = 0.12;
      scene.add(bud);
      const center = piece(sphereGeo, centerMat, 0.033, 0.02, 0.033);
      center.position.set(x + r * 0.28, y + 0.17, z - r * 0.12);
      scene.add(center);
    }
    return { x, z, y };
  });
  // 清早开放的几朵小荷花：只做低面数点缀，不参与交互。
  const bloomOffsets = [0.16, -0.18, 0.22, -0.12];
  for (const [i, dx] of bloomOffsets.entries()) {
    const anchor = pads[[1, 6, 9, 3][i]];
    if (!anchor) continue;
    const bloom = new T.Mesh(
      blossomGeo,
      i % 2 ? flat(0xf2b5b7) : flat(0xf9d9c4),
    );
    bloom.position.set(
      anchor.x + dx * 0.7,
      anchor.y + 0.052,
      anchor.z + dx * 0.38,
    );
    bloom.scale.setScalar(0.095);
    bloom.rotation.y = i * 1.1;
    scene.add(bloom);
    const heart = piece(sphereGeo, centerMat, 0.027, 0.018, 0.027);
    heart.position.copy(bloom.position);
    heart.position.y += 0.01;
    scene.add(heart);
  }
  return pads;
}

function addFrog(scene, pad, water, index) {
  const group = new T.Group();
  group.name = "荷叶青蛙";
  const green = flat(index % 2 ? 0x5d8a49 : 0x6a9551);
  const light = flat(0xc8c787, 0.94);
  const body = piece(sphereGeo, green, 0.13, 0.085, 0.17);
  body.position.set(-0.02, 0.075, 0);
  const throat = piece(sphereGeo, light, 0.095, 0.036, 0.12);
  throat.position.set(0.01, 0.036, 0);
  const head = piece(sphereGeo, green, 0.09, 0.063, 0.095);
  head.position.set(0.125, 0.082, 0);
  group.add(body, throat, head);
  for (const side of [-1, 1]) {
    const haunch = piece(sphereGeo, green, 0.085, 0.06, 0.071);
    haunch.position.set(-0.09, 0.062, side * 0.103);
    group.add(haunch);
    const eye = piece(sphereGeo, green, 0.038, 0.032, 0.035);
    eye.position.set(0.165, 0.133, side * 0.048);
    group.add(eye);
    const pupil = piece(sphereGeo, soft(0x142115), 0.018, 0.02, 0.018);
    pupil.position.set(0.184, 0.15, side * 0.049);
    group.add(pupil);
    const foot = piece(cylinderGeo, green, 0.017, 0.055, 0.017);
    foot.position.set(0.095, 0.032, side * 0.09);
    foot.rotation.x = side * 0.6;
    group.add(foot);
  }
  const rippleMat = new T.MeshBasicMaterial({
    color: 0xe2f7e8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const ripple = new T.Mesh(rippleGeo, rippleMat);
  ripple.position.y = 0.012;
  group.add(ripple);
  scene.add(group);
  const period = 27 + index * 3;
  return {
    group,
    ripple,
    pad,
    water,
    index,
    period,
    offset: index === 0 ? 0 : period * 0.55 + 2.4,
    stage: "pad",
  };
}

function updateFrog(f, time) {
  const u = (((time + f.offset) % f.period) + f.period) % f.period;
  const sit = f.period * 0.42;
  const jump = f.period * 0.055;
  const swim = f.period * 0.3;
  const back = jump;
  let stage = "pad";
  let x = f.pad.x;
  let z = f.pad.z;
  let y = f.pad.y + 0.012;
  if (u < sit) {
    y += Math.abs(Math.sin(time * 1.6 + f.index)) * 0.006;
    f.group.rotation.y = f.index * 1.8 + Math.sin(time * 0.45 + f.index) * 0.28;
  } else if (u < sit + jump) {
    stage = "air";
    const t = (u - sit) / jump;
    x = f.pad.x + (f.water.x - f.pad.x) * t;
    z = f.pad.z + (f.water.z - f.pad.z) * t;
    y = f.pad.y + 0.02 + Math.sin(t * Math.PI) * 0.34;
    f.group.rotation.y = Math.atan2(
      -(f.water.z - f.pad.z),
      f.water.x - f.pad.x,
    );
  } else if (u < sit + jump + swim) {
    stage = "water";
    const t = u - sit - jump;
    const a = f.index * 1.9 + t * 0.55;
    x = f.water.x + Math.cos(a) * 0.3;
    z = f.water.z + Math.sin(a) * 0.19;
    y = f.water.y + 0.012;
    f.group.rotation.y = -a - Math.PI / 2;
  } else if (u < sit + jump + swim + back) {
    stage = "air";
    const t = (u - sit - jump - swim) / back;
    x = f.water.x + (f.pad.x - f.water.x) * t;
    z = f.water.z + (f.pad.z - f.water.z) * t;
    y =
      f.water.y +
      0.012 +
      (f.pad.y + 0.012 - f.water.y - 0.012) * t +
      Math.sin(t * Math.PI) * 0.3;
  } else {
    y += Math.abs(Math.sin(time * 1.4 + f.index)) * 0.004;
    f.group.rotation.y = f.index * 1.8;
  }
  f.stage = stage;
  f.group.position.set(x, y, z);
  f.ripple.visible = stage === "water";
  if (f.ripple.visible) {
    const scale = 0.34 + 0.1 * ((time * 0.35 + f.index * 0.27) % 1);
    f.ripple.scale.set(scale, 1, scale * 0.68);
    f.ripple.material.opacity = 0.32;
  }
  f.group.scale.y =
    stage === "air" ? 1 + Math.sin((u / f.period) * Math.PI * 2) * 0.04 : 1;
}

function addFlowers(scene, spec, options = {}) {
  const { pass, height = ground } = options;
  const group = new T.Group();
  group.name = spec.label || "野花";
  const stemMat = flat(0x5e7b45, 0.92);
  const palette = (
    spec.palette || [0xf3b1b7, 0xf6d26e, 0xf3e8cc, 0xc8a1d8]
  ).map((c) => flat(c, 0.84));
  const centerMat = flat(0xf4cd57, 0.82);
  const flowers = [];
  const count = spec.count || 10;
  for (let i = 0; i < count; i++) {
    const a = i * 2.399 + (spec.phase || 0);
    const radius = 0.16 + ((i * 7) % 5) * 0.115;
    const x = spec.x + Math.cos(a) * radius * (spec.spreadX ?? 1.3);
    const z = spec.z + Math.sin(a) * radius * (spec.spreadZ ?? 0.85);
    if (pass && !pass(x, z, 0.06)) continue;
    const y = height(x, z);
    const h = 0.16 + ((i * 5) % 4) * 0.03;
    const stem = piece(cylinderGeo, stemMat, 0.01, h / 2, 0.01);
    stem.position.set(x, y + h / 2, z);
    group.add(stem);
    const blossom = new T.Mesh(blossomGeo, palette[i % palette.length]);
    blossom.position.set(x, y + h, z);
    blossom.scale.setScalar(0.075 + (i % 3) * 0.013);
    blossom.rotation.y = a;
    group.add(blossom);
    const heart = piece(sphereGeo, centerMat, 0.025, 0.016, 0.025);
    heart.position.set(x, y + h + 0.008, z);
    group.add(heart);
    flowers.push({ x, z, y: y + h + 0.04 });
  }
  scene.add(group);
  return { group, flowers, ...spec };
}

function addBeeSwarm(scene, cluster, random = Math.random) {
  const bees = [];
  const bodyMat = flat(0xe3a72f, 0.72);
  const darkMat = flat(0x33261e);
  const wingMat = soft(0xe8f3eb, 0.56);
  for (let i = 0; i < 8; i++) {
    const group = new T.Group();
    group.name = "采蜜蜂";
    const body = piece(sphereGeo, bodyMat, 0.052, 0.033, 0.034);
    const stripe = piece(sphereGeo, darkMat, 0.013, 0.034, 0.033);
    stripe.position.x = 0.004;
    const head = piece(sphereGeo, darkMat, 0.026, 0.028, 0.028);
    head.position.x = 0.05;
    group.add(body, stripe, head);
    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new T.Mesh(wingGeo, wingMat);
      wing.position.set(0.005, 0.033, side * 0.022);
      wing.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      wing.scale.set(0.07, 1, 0.05);
      group.add(wing);
      wings.push({ mesh: wing, span: 0.07 });
    }
    scene.add(group);
    bees.push({
      group,
      wings,
      anchor: cluster.flowers[i % Math.max(1, cluster.flowers.length)],
      phase: i * 1.93 + (random() - 0.5) * 0.35,
      radius: 0.38 + (i % 4) * 0.15,
      speed: 0.62 + (i % 3) * 0.21,
      center: cluster,
    });
  }
  return bees;
}

function updateBee(bee, time) {
  const pulse = Math.sin(time * 0.48 + bee.phase * 2.1);
  const sipping = pulse > 0.36;
  const a = bee.phase + time * bee.speed;
  let x = bee.center.x + Math.cos(a) * bee.radius;
  let z = bee.center.z + Math.sin(a) * bee.radius * 0.58;
  let y = YUNXI_GRASS_Y + 0.35 + Math.sin(a * 1.7) * 0.12;
  if (sipping && bee.anchor) {
    x = bee.anchor.x + Math.sin(time * 4.1 + bee.phase) * 0.035;
    z = bee.anchor.z + Math.cos(time * 3.7 + bee.phase) * 0.035;
    y = bee.anchor.y + 0.04;
  }
  bee.group.position.set(x, y, z);
  bee.group.rotation.y = -a;
  for (const wing of bee.wings) {
    wing.mesh.scale.x =
      wing.span *
      (sipping ? 0.42 : 0.82 + 0.16 * Math.sin(time * 48 + bee.phase));
  }
}

function makeSnake(scene, spec) {
  const group = new T.Group();
  group.name = "草边蛇";
  const bodyMat = flat(0x81734a, 0.92);
  const backMat = flat(0x4d4a2e, 0.93);
  const segments = [];
  for (let i = 0; i < 12; i++) {
    const segment = piece(
      sphereGeo,
      i % 3 === 1 ? backMat : bodyMat,
      0.047 - i * 0.0016,
      0.033 - i * 0.0011,
      0.075,
    );
    segment.position.z = -i * 0.088;
    group.add(segment);
    segments.push(segment);
  }
  const head = piece(sphereGeo, bodyMat, 0.064, 0.043, 0.075);
  head.position.set(0.016, 0.004, 0.075);
  group.add(head);
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, soft(0x11150e), 0.011, 0.012, 0.011);
    eye.position.set(0.052, 0.027, 0.095 + side * 0.027);
    group.add(eye);
  }
  group.visible = false;
  scene.add(group);
  return {
    group,
    segments,
    head,
    ...spec,
    active: false,
  };
}

function updateSnake(snake, time, hour, hero) {
  const local =
    (((time + snake.phase) % snake.period) + snake.period) % snake.period;
  const night = Number.isFinite(hour) && (hour < 6 || hour >= 20);
  const hx = hero?.x ?? hero?.position?.x;
  const hz = hero?.z ?? hero?.position?.z;
  const near =
    Number.isFinite(hx) &&
    Number.isFinite(hz) &&
    Math.hypot(hx - snake.x, hz - snake.z) < 3.4;
  const active = local < snake.duration && !night && !near;
  snake.active = active;
  snake.group.visible = active;
  if (!active) return;
  const a = snake.phase + time * snake.speed;
  const x = snake.x + Math.cos(a) * snake.rx;
  const z = snake.z + Math.sin(a) * snake.rz;
  const vx = -Math.sin(a) * snake.speed * snake.rx;
  const vz = Math.cos(a) * snake.speed * snake.rz;
  snake.group.position.set(x, ground(x, z) + 0.035, z);
  snake.group.rotation.y = Math.atan2(-vz, vx);
  for (let i = 0; i < snake.segments.length; i++) {
    snake.segments[i].position.x =
      Math.sin(time * 3.1 - i * 0.62 + snake.phase) *
      0.085 *
      Math.min(1, i * 0.22);
  }
  snake.head.rotation.y = Math.sin(time * 1.7 + snake.phase) * 0.08;
}

function addGoose(scene, spec, index) {
  const group = new T.Group();
  group.name = "临江湖鹅";
  const feather = flat(index ? 0xf0eee2 : 0xe6e3d8, 0.93);
  const shadowFeather = flat(0xc9c7bb, 0.94);
  const orange = flat(0xd9873d, 0.8);
  const dark = soft(0x1d1b17);
  const body = piece(sphereGeo, feather, 0.33, 0.21, 0.22);
  body.position.set(0, 0.25, 0);
  const tail = piece(coneGeo, shadowFeather, 0.105, 0.22, 0.1);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-0.3, 0.29, 0);
  const neck = piece(cylinderGeo, feather, 0.056, 0.29, 0.056);
  neck.position.set(0.2, 0.52, 0);
  neck.rotation.z = -0.23;
  const head = piece(sphereGeo, feather, 0.095, 0.082, 0.08);
  head.position.set(0.285, 0.78, 0);
  const bill = piece(coneGeo, orange, 0.052, 0.15, 0.047);
  bill.rotation.z = -Math.PI / 2;
  bill.position.set(0.405, 0.772, 0);
  group.add(body, tail, neck, head, bill);
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, dark, 0.017, 0.019, 0.017);
    eye.position.set(0.328, 0.815, side * 0.063);
    group.add(eye);
    const winglet = piece(sphereGeo, shadowFeather, 0.25, 0.12, 0.038);
    winglet.position.set(-0.035, 0.275, side * 0.19);
    winglet.rotation.x = side * 0.22;
    group.add(winglet);
  }
  const wake = new T.Mesh(
    rippleGeo,
    new T.MeshBasicMaterial({
      color: 0xe5f4e9,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  wake.position.set(-0.3, 0.024, 0);
  wake.scale.set(0.4, 1, 0.2);
  group.add(wake);
  group.scale.setScalar(spec.scale || 1);
  group.position.y = 0.002;
  scene.add(group);
  return { ...spec, group, wake, index };
}

function updateGoose(goose, time) {
  const a = goose.phase + goose.speed * time;
  const x = goose.cx + goose.rx * Math.cos(a);
  const z = goose.cz + goose.rz * Math.sin(a);
  const vx = -goose.rx * Math.sin(a) * goose.speed;
  const vz = goose.rz * Math.cos(a) * goose.speed;
  goose.group.position.set(
    x,
    0.002 + Math.sin(time * 1.3 + goose.phase) * 0.006,
    z,
  );
  goose.group.rotation.y = Math.atan2(-vz, vx);
  goose.group.rotation.z = Math.sin(time * 1.1 + goose.phase) * 0.025;
  goose.group.rotation.x = Math.sin(time * 0.9 + goose.phase) * 0.02;
  goose.wake.scale.x = 0.4 + Math.sin(time * 1.3 + goose.phase) * 0.045;
}

function addTurtle(scene, spec, index) {
  const group = new T.Group();
  group.name = "临江水龟";
  const shellMat = flat(spec.color, 0.82);
  const skin = flat(0x778b5e, 0.86);
  const bellyMat = flat(0xc5b78b, 0.92);
  const shell = piece(sphereGeo, shellMat, 0.27, 0.115, 0.21);
  shell.position.y = 0.105;
  const belly = piece(sphereGeo, bellyMat, 0.24, 0.067, 0.175);
  belly.position.y = 0.069;
  const neck = piece(cylinderGeo, skin, 0.055, 0.12, 0.055);
  neck.rotation.z = Math.PI / 2;
  neck.position.set(0.27, 0.1, 0);
  const head = piece(sphereGeo, skin, 0.085, 0.065, 0.077);
  head.position.set(0.345, 0.105, 0);
  group.add(shell, belly, neck, head);
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, soft(0x172015), 0.013, 0.014, 0.013);
    eye.position.set(0.387, 0.13, side * 0.05);
    group.add(eye);
    for (const fore of [-1, 1]) {
      const flipper = piece(sphereGeo, skin, 0.089, 0.025, 0.056);
      flipper.position.set(fore * 0.16, 0.076, side * 0.19);
      flipper.rotation.y = side * fore * 0.43;
      group.add(flipper);
    }
  }
  const tail = piece(coneGeo, skin, 0.043, 0.12, 0.043);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-0.285, 0.085, 0);
  group.add(tail);
  const wake = new T.Mesh(
    rippleGeo,
    new T.MeshBasicMaterial({
      color: 0xe6f4e8,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  wake.position.y = 0.004;
  wake.scale.set(0.3, 1, 0.22);
  group.add(wake);
  group.scale.setScalar(spec.scale || 1);
  group.position.y = 0.036;
  scene.add(group);
  return { ...spec, group, wake, index };
}

function updateTurtle(turtle, time) {
  const a = turtle.phase + turtle.speed * time;
  const x = turtle.cx + turtle.rx * Math.cos(a);
  const z = turtle.cz + turtle.rz * Math.sin(a);
  const vx = -turtle.rx * Math.sin(a) * turtle.speed;
  const vz = turtle.rz * Math.cos(a) * turtle.speed;
  turtle.group.position.set(
    x,
    0.036 + Math.sin(time * 1.1 + turtle.phase) * 0.005,
    z,
  );
  turtle.group.rotation.y = Math.atan2(-vz, vx) + 0.1;
  turtle.group.rotation.z = Math.sin(time * 0.8 + turtle.phase) * 0.025;
  turtle.wake.scale.set(
    0.3 + Math.sin(time * 1.2 + turtle.phase) * 0.035,
    1,
    0.22,
  );
}

function addPig(scene, spec, index) {
  const group = new T.Group();
  group.name = "田边花猪";
  const skin = flat(index ? 0xca9a8c : 0xd5a391, 0.92);
  const snoutMat = flat(index ? 0xb77f74 : 0xbf897b, 0.9);
  const dark = flat(0x453b34, 0.9);
  const body = piece(sphereGeo, skin, 0.43, 0.29, 0.31);
  body.position.y = 0.43;
  const belly = piece(sphereGeo, snoutMat, 0.3, 0.16, 0.25);
  belly.position.y = 0.31;
  group.add(body, belly);
  const head = new T.Group();
  head.position.set(0.38, 0.43, 0);
  const face = piece(sphereGeo, skin, 0.245, 0.235, 0.23);
  face.position.x = 0.075;
  const snout = piece(cylinderGeo, snoutMat, 0.115, 0.12, 0.135);
  snout.rotation.z = Math.PI / 2;
  snout.position.set(0.3, -0.035, 0);
  head.add(face, snout);
  for (const side of [-1, 1]) {
    const ear = piece(coneGeo, snoutMat, 0.085, 0.16, 0.043);
    ear.position.set(0.11, 0.235, side * 0.15);
    ear.rotation.x = side * -0.35;
    ear.rotation.z = -0.28;
    head.add(ear);
    const eye = piece(sphereGeo, dark, 0.019, 0.02, 0.019);
    eye.position.set(0.215, 0.065, side * 0.125);
    head.add(eye);
    const nostril = piece(sphereGeo, dark, 0.013, 0.025, 0.013);
    nostril.position.set(0.361, -0.025, side * 0.052);
    head.add(nostril);
  }
  group.add(head);
  for (const x of [-0.23, 0.22]) {
    for (const z of [-0.17, 0.17]) {
      const leg = piece(cylinderGeo, skin, 0.064, 0.2, 0.064);
      leg.position.set(x, 0.19, z);
      const hoof = piece(sphereGeo, dark, 0.064, 0.038, 0.064);
      hoof.position.set(x, 0.047, z);
      group.add(leg, hoof);
    }
  }
  for (const [sx, sy, sz, x, z] of [
    [0.115, 0.035, 0.09, -0.13, 0.13],
    [0.07, 0.026, 0.06, 0.07, -0.15],
  ]) {
    const spot = piece(sphereGeo, dark, sx, sy, sz);
    spot.position.set(x, 0.69, z);
    group.add(spot);
  }
  const tail = new T.TorusGeometry(0.075, 0.02, 5, 10, Math.PI * 1.45);
  const curl = new T.Mesh(tail, snoutMat);
  curl.position.set(-0.42, 0.46, 0.07);
  curl.rotation.y = Math.PI / 2;
  curl.rotation.z = -0.4;
  group.add(curl);
  group.scale.setScalar(spec.scale || 1);
  scene.add(group);
  return { ...spec, group, head, index };
}

function updatePig(pig, time) {
  const a = pig.phase + pig.speed * time;
  const x = pig.cx + pig.rx * Math.cos(a);
  const z = pig.cz + pig.rz * Math.sin(a);
  const vx = -pig.rx * Math.sin(a) * pig.speed;
  const vz = pig.rz * Math.cos(a) * pig.speed;
  pig.group.position.set(
    x,
    0.024 + Math.abs(Math.sin(time * 1.8 + pig.phase)) * 0.012,
    z,
  );
  pig.group.rotation.y = Math.atan2(-vz, vx);
  pig.head.rotation.z = -0.09 + Math.sin(time * 1.5 + pig.phase) * 0.1;
  pig.head.position.y = 0.43 + Math.sin(time * 2.12 + pig.phase) * 0.018;
}

function addChick(scene, spec, index) {
  const group = new T.Group();
  group.name = "草地小鸡";
  const yellow = flat(index % 3 === 2 ? 0xdcc474 : 0xe7c860, 0.9);
  const pale = flat(0xf1d985, 0.9);
  const orange = flat(0xd88b38, 0.82);
  const dark = soft(0x291f17);
  const body = piece(sphereGeo, yellow, 0.115, 0.096, 0.103);
  body.position.y = 0.1;
  const head = piece(sphereGeo, pale, 0.073, 0.073, 0.07);
  head.position.set(0.084, 0.177, 0);
  const beak = piece(coneGeo, orange, 0.024, 0.055, 0.02);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.155, 0.163, 0);
  group.add(body, head, beak);
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, dark, 0.013, 0.014, 0.013);
    eye.position.set(0.128, 0.195, side * 0.035);
    group.add(eye);
    const wing = piece(sphereGeo, yellow, 0.061, 0.052, 0.036);
    wing.position.set(-0.018, 0.112, side * 0.094);
    wing.rotation.z = side * 0.35;
    group.add(wing);
  }
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = piece(cylinderGeo, orange, 0.012, 0.058, 0.012);
    leg.position.set(0.01, 0.039, side * 0.038);
    group.add(leg);
    legs.push(leg);
  }
  group.scale.setScalar(spec.scale || 1);
  scene.add(group);
  return { ...spec, group, body, head, legs, index };
}

function updateChick(chick, time) {
  const a = chick.phase + chick.speed * time;
  const x = chick.cx + chick.rx * Math.cos(a);
  const z = chick.cz + chick.rz * Math.sin(a);
  const vx = -chick.rx * Math.sin(a) * chick.speed;
  const vz = chick.rz * Math.cos(a) * chick.speed;
  chick.group.position.set(
    x,
    0.024 + Math.abs(Math.sin(time * 7.5 + chick.phase)) * 0.015,
    z,
  );
  chick.group.rotation.y = Math.atan2(-vz, vx);
  chick.group.rotation.z = Math.sin(time * 8.2 + chick.phase) * 0.045;
  for (let i = 0; i < chick.legs.length; i++) {
    chick.legs[i].rotation.x =
      Math.sin(time * 11 + chick.phase + i * Math.PI) * 0.65;
  }
  chick.head.rotation.z = Math.sin(time * 5.3 + chick.phase) * 0.07;
}

function addHedgehog(scene, spec) {
  const group = new T.Group();
  group.name = "草间刺猬";
  const fur = flat(0x927b5f, 0.94);
  const spine = flat(0x5e4c39, 0.96);
  const snoutMat = flat(0x5b4737, 0.9);
  const body = piece(sphereGeo, fur, 0.3, 0.19, 0.205);
  body.position.y = 0.165;
  const face = piece(sphereGeo, fur, 0.143, 0.12, 0.13);
  face.position.set(0.255, 0.14, 0);
  const nose = piece(sphereGeo, snoutMat, 0.058, 0.045, 0.055);
  nose.position.set(0.365, 0.118, 0);
  const tip = piece(sphereGeo, soft(0x201915), 0.025, 0.023, 0.027);
  tip.position.set(0.407, 0.118, 0);
  group.add(body, face, nose, tip);
  for (const side of [-1, 1]) {
    const eye = piece(sphereGeo, soft(0x1b150f), 0.018, 0.019, 0.018);
    eye.position.set(0.33, 0.165, side * 0.065);
    group.add(eye);
    const ear = piece(sphereGeo, fur, 0.038, 0.044, 0.026);
    ear.position.set(0.23, 0.223, side * 0.1);
    group.add(ear);
    for (let i = 0; i < 4; i++) {
      const foot = piece(sphereGeo, snoutMat, 0.043, 0.03, 0.034);
      foot.position.set(0.14 - i * 0.13, 0.038, side * 0.135);
      group.add(foot);
    }
  }
  // 背上的刺用三排低面数圆锥，转一下就能看出不是一团毛球。
  for (let i = 0; i < 24; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6) - 1.5;
    const spike = piece(coneGeo, spine, 0.047, 0.17, 0.047);
    spike.position.set(
      -0.19 + col * 0.069,
      0.245 + (i % 3) * 0.024,
      row * 0.071,
    );
    spike.rotation.x = -row * 0.32;
    spike.rotation.z = (col - 2.5) * 0.09;
    group.add(spike);
  }
  group.position.y = 0.024;
  scene.add(group);
  return { ...spec, group, active: false };
}

function updateHedgehog(hedgehog, time) {
  const local =
    (((time + hedgehog.phase) % hedgehog.period) + hedgehog.period) %
    hedgehog.period;
  const active = local < hedgehog.duration;
  hedgehog.active = active;
  hedgehog.group.visible = active;
  if (!active) return;
  const a = hedgehog.phase + time * hedgehog.speed;
  const x = hedgehog.x + Math.cos(a) * hedgehog.rx;
  const z = hedgehog.z + Math.sin(a) * hedgehog.rz;
  const vx = -Math.sin(a) * hedgehog.speed * hedgehog.rx;
  const vz = Math.cos(a) * hedgehog.speed * hedgehog.rz;
  hedgehog.group.position.set(x, 0.024, z);
  hedgehog.group.rotation.y = Math.atan2(-vz, vx) + Math.sin(time * 0.7) * 0.4;
  hedgehog.group.rotation.z = Math.sin(time * 2.1) * 0.016;
}

function addButterfly(scene, spec, index) {
  const group = new T.Group();
  group.name = "花边蝴蝶";
  const wingMat = new T.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.8,
    side: T.DoubleSide,
    flatShading: true,
  });
  const dark = soft(0x3b2c25);
  const body = piece(sphereGeo, dark, 0.048, 0.034, 0.024);
  body.position.y = 0.02;
  group.add(body);
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new T.Group();
    const wing = new T.Mesh(wingGeo, wingMat);
    wing.scale.set(0.1, 1, 0.075);
    wing.position.z = side * 0.08;
    pivot.add(wing);
    pivot.position.y = 0.02;
    group.add(pivot);
    wings.push({ pivot, side });
  }
  scene.add(group);
  return { ...spec, group, wings, index };
}

function updateButterfly(butterfly, time) {
  const a = butterfly.phase + butterfly.speed * time;
  const x =
    butterfly.cluster.x +
    Math.cos(a) * butterfly.radius +
    Math.sin(a * 2.7 + butterfly.phase) * 0.13;
  const z =
    butterfly.cluster.z +
    Math.sin(a) * butterfly.radius * 0.65 +
    Math.cos(a * 2.1) * 0.1;
  butterfly.group.position.set(
    x,
    0.024 + butterfly.height + Math.sin(a * 2.3 + butterfly.phase) * 0.1,
    z,
  );
  butterfly.group.rotation.y = -a - Math.PI / 2 + Math.sin(a * 1.9) * 0.34;
  butterfly.group.rotation.z = Math.sin(a * 1.4) * 0.12;
  const flap = Math.sin(time * 19 + butterfly.phase) * 0.7 + 0.26;
  for (const wing of butterfly.wings) wing.pivot.rotation.x = wing.side * flap;
}

export function addYunxiAmbient(scene, options = {}) {
  const { pass, random = Math.random } = options;
  const fish = addYunxiFish(scene);
  const pads = addLotusPads(scene);
  const wingMat = soft(0xd8ece9, 0.58);
  // 蜻蜓与青蛙各有自己的荷叶；青蛙落水点也留在自己荷叶旁，避免叠在同一片叶上。
  const dragonflies = [0, 3, 4, 8].map((padIndex, i) =>
    addDragonfly(scene, pads[padIndex], i, wingMat),
  );
  const frogs = [
    addFrog(scene, pads[2], { x: -9.55, z: 3.1, y: YUNXI_WATER }, 0),
    addFrog(scene, pads[6], { x: -0.9, z: 4.2, y: YUNXI_WATER }, 1),
  ];
  // 花丛中心与路沿至少相隔 1.35，给最外圈的花瓣和蜜蜂留出草地。
  const flowerClusters = [
    { x: -15.5, z: -14.5, count: 11, phase: 0.2, label: "百草园野花" },
    { x: -23.75, z: 23.75, count: 9, phase: 1.7, label: "桃林边野花" },
    { x: 23.75, z: -15.25, count: 9, phase: 3.2, label: "东岭野花" },
  ].map((spec) =>
    addFlowers(scene, spec, { pass, height: () => YUNXI_GRASS_Y }),
  );
  const bees = flowerClusters.flatMap((cluster) =>
    addBeeSwarm(scene, cluster, random),
  );
  const snakes = [
    makeSnake(scene, {
      x: -31.2,
      z: -15.2,
      rx: 1.15,
      rz: 0.75,
      speed: 0.26,
      phase: 42,
      period: 57,
      duration: 11,
      name: "北岭草蛇",
    }),
    makeSnake(scene, {
      x: 29.8,
      z: -16.6,
      rx: 1.0,
      rz: 0.68,
      speed: -0.24,
      phase: 16,
      period: 53,
      duration: 10,
      name: "松林小蛇",
    }),
  ];

  function update(dt, time, hour, hero) {
    for (const f of fish) updateFish(f, time);
    for (const d of dragonflies) updateDragonfly(d, time);
    for (const f of frogs) updateFrog(f, time);
    for (const b of bees) updateBee(b, time);
    for (const s of snakes) updateSnake(s, time, hour, hero);
  }
  update(0, 0, 10, null);
  return {
    update,
    fish,
    pads,
    dragonflies,
    frogs,
    bees,
    flowerClusters,
    snakes,
  };
}

export function addLinjiangAmbient(scene) {
  const fishSpecs = [
    {
      name: "大鲤鱼",
      size: "large",
      length: 1.45,
      color: 0x8b6e45,
      opacity: 0.72,
      cx: 82.5,
      cz: 40.5,
      rx: 5.2,
      rz: 2.0,
      speed: 0.045,
      phase: 0.4,
      y: 0.036,
    },
    {
      name: "大花鲤",
      size: "large",
      length: 1.2,
      color: 0xbe7745,
      opacity: 0.67,
      cx: 112.2,
      cz: 33.6,
      rx: 3.8,
      rz: 2.5,
      speed: -0.041,
      phase: 2.0,
      y: 0.035,
    },
    {
      name: "中青鱼",
      size: "medium",
      length: 0.86,
      color: 0x667463,
      opacity: 0.69,
      cx: 86.5,
      cz: 31.4,
      rx: 3.6,
      rz: 1.5,
      speed: 0.082,
      phase: 1.2,
      y: 0.035,
    },
    {
      name: "中草鱼",
      size: "medium",
      length: 0.78,
      color: 0x9e8553,
      opacity: 0.64,
      cx: 112.1,
      cz: 42.1,
      rx: 3.15,
      rz: 1.6,
      speed: -0.074,
      phase: 3.0,
      y: 0.035,
    },
    {
      name: "中鲢鱼",
      size: "medium",
      length: 0.82,
      color: 0xaca58f,
      opacity: 0.58,
      cx: 91.2,
      cz: 28.4,
      rx: 3.7,
      rz: 1.35,
      speed: 0.071,
      phase: 4.1,
      y: 0.034,
    },
    {
      name: "小银鱼一",
      size: "small",
      length: 0.43,
      color: 0xbab8a6,
      opacity: 0.62,
      cx: 90.1,
      cz: 29.5,
      rx: 4.4,
      rz: 1.55,
      speed: 0.17,
      phase: 0.3,
      y: 0.034,
    },
    {
      name: "小银鱼二",
      size: "small",
      length: 0.38,
      color: 0xc4b895,
      opacity: 0.57,
      cx: 102.2,
      cz: 44.8,
      rx: 4.15,
      rz: 1.45,
      speed: -0.15,
      phase: 1.8,
      y: 0.034,
    },
    {
      name: "小银鱼三",
      size: "small",
      length: 0.48,
      color: 0xa7af9c,
      opacity: 0.6,
      cx: 113.2,
      cz: 30.2,
      rx: 3.35,
      rz: 1.6,
      speed: 0.14,
      phase: 2.8,
      y: 0.034,
    },
    {
      name: "小银鱼四",
      size: "small",
      length: 0.36,
      color: 0xc8ad75,
      opacity: 0.59,
      cx: 85.2,
      cz: 42.4,
      rx: 3.55,
      rz: 1.5,
      speed: -0.18,
      phase: 4.4,
      y: 0.034,
    },
    {
      name: "小银鱼五",
      size: "small",
      length: 0.41,
      color: 0xafb29c,
      opacity: 0.55,
      cx: 67.9,
      cz: 25.6,
      rx: 1.55,
      rz: 0.8,
      speed: 0.15,
      phase: 1.1,
      y: 0.033,
    },
  ];
  const fish = fishSpecs.map((spec) => addFish(scene, spec));
  const turtles = [
    {
      name: "西湾水龟",
      cx: 87.4,
      cz: 33.0,
      rx: 2.4,
      rz: 1.0,
      speed: 0.056,
      phase: 0.8,
      scale: 1.04,
      color: 0x76855d,
    },
    {
      name: "东湾水龟",
      cx: 110.9,
      cz: 31.8,
      rx: 2.35,
      rz: 1.3,
      speed: -0.048,
      phase: 2.1,
      scale: 0.88,
      color: 0x6d7855,
    },
    {
      name: "荷塘小龟",
      cx: 68.55,
      cz: 26.5,
      rx: 1.0,
      rz: 0.55,
      speed: 0.04,
      phase: 1.7,
      scale: 0.84,
      color: 0x7e8b60,
    },
  ].map((spec, i) => addTurtle(scene, spec, i));
  const geese = [
    {
      cx: 109.2,
      cz: 43.8,
      rx: 3.1,
      rz: 1.55,
      speed: 0.061,
      phase: 0.5,
      scale: 1.03,
    },
    {
      cx: 89.0,
      cz: 43.0,
      rx: 2.4,
      rz: 1.15,
      speed: -0.055,
      phase: 2.6,
      scale: 0.9,
    },
  ].map((spec, i) => addGoose(scene, spec, i));
  const pigs = [
    {
      cx: 56.3,
      cz: 28.7,
      rx: 0.8,
      rz: 0.55,
      speed: 0.085,
      phase: 0.3,
      scale: 0.98,
    },
    {
      cx: 59.3,
      cz: 28.7,
      rx: 0.55,
      rz: 0.45,
      speed: -0.07,
      phase: 2.9,
      scale: 0.78,
    },
  ].map((spec, i) => addPig(scene, spec, i));
  const mudMat = flat(0x70543b, 0.99);
  for (const [x, z, sx, sz] of [
    [56.4, 28.7, 1.25, 0.64],
    [59.35, 28.7, 0.84, 0.5],
  ]) {
    const mud = new T.Mesh(discGeo, mudMat);
    mud.position.set(x, 0.025, z);
    mud.scale.set(sx, 1, sz);
    scene.add(mud);
  }

  function update(time) {
    for (const f of fish) updateFish(f, time);
    for (const t of turtles) updateTurtle(t, time);
    for (const g of geese) updateGoose(g, time);
    for (const p of pigs) updatePig(p, time);
  }
  update(0);
  return { update, fish, turtles, geese, pigs };
}

export function addQinglanAmbient(scene) {
  const flowerClusters = [
    { x: -76.5, z: 23.2, count: 9, phase: 0.3, label: "坡脚野花" },
    { x: -90.4, z: 21.0, count: 10, phase: 1.6, label: "田边紫花" },
    { x: -105.4, z: 22.4, count: 9, phase: 2.8, label: "牛棚外野花" },
  ].map((spec) => addFlowers(scene, spec, { height: () => 0.024 }));
  const chickSpecs = [
    {
      cx: -90.2,
      cz: 24.0,
      rx: 0.92,
      rz: 0.52,
      speed: 0.92,
      phase: 0.1,
      scale: 0.9,
    },
    {
      cx: -90.2,
      cz: 24.0,
      rx: 0.68,
      rz: 0.44,
      speed: -1.12,
      phase: 1.7,
      scale: 0.8,
    },
    {
      cx: -90.2,
      cz: 24.0,
      rx: 1.05,
      rz: 0.56,
      speed: 0.71,
      phase: 2.8,
      scale: 1.0,
    },
    {
      cx: -90.2,
      cz: 24.0,
      rx: 0.5,
      rz: 0.37,
      speed: 1.36,
      phase: 4.1,
      scale: 0.72,
    },
    {
      cx: -90.2,
      cz: 24.0,
      rx: 0.86,
      rz: 0.43,
      speed: -0.96,
      phase: 5.2,
      scale: 0.92,
    },
    {
      cx: -86.4,
      cz: 24.8,
      rx: 0.76,
      rz: 0.42,
      speed: 1.06,
      phase: 0.9,
      scale: 0.85,
    },
    {
      cx: -86.4,
      cz: 24.8,
      rx: 0.5,
      rz: 0.36,
      speed: -1.24,
      phase: 3.6,
      scale: 0.78,
    },
    {
      cx: -86.4,
      cz: 24.8,
      rx: 0.86,
      rz: 0.45,
      speed: 0.84,
      phase: 4.9,
      scale: 0.95,
    },
  ];
  const chicks = chickSpecs.map((spec, i) => addChick(scene, spec, i));
  const hedgehogs = [
    addHedgehog(scene, {
      name: "草间刺猬",
      x: -107.1,
      z: 22.25,
      rx: 0.5,
      rz: 0.34,
      speed: 0.25,
      phase: 0,
      period: 47,
      duration: 9.5,
    }),
  ];
  const colors = [0xf1b361, 0xf4d577, 0xb7c4e8, 0xe7a0b4, 0xf2cf89];
  const butterflies = Array.from({ length: 10 }, (_, i) => {
    const cluster = flowerClusters[i % flowerClusters.length];
    return addButterfly(
      scene,
      {
        cluster,
        color: colors[i % colors.length],
        phase: i * 1.37,
        speed: 0.7 + (i % 4) * 0.13,
        radius: 0.45 + (i % 3) * 0.19,
        height: 0.32 + (i % 3) * 0.1,
      },
      i,
    );
  });

  function update(time) {
    for (const c of chicks) updateChick(c, time);
    for (const h of hedgehogs) updateHedgehog(h, time);
    for (const b of butterflies) updateButterfly(b, time);
  }
  update(0);
  return { update, flowerClusters, chicks, hedgehogs, butterflies };
}
