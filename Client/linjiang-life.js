import * as T from "three";
import { box, cone, flush } from "./models.js";
import { pose, resident } from "./villagers.js";
import { addLinjiangAmbient } from "./ambient-life.js";

// 临江镇的水上生计：湖田插秧、湖岸垂钓、扁舟撒网与采菱，加上一群在湖面游弋的鸭。
// 镇页静态 NPC 仍由 town-page.js 创建；这里接管 town.npcs 中带 activity 的条目。
// 坐标与朝向只影响临江独立页的表现，不碰云溪存档、云溪移动地图或其它镇页。

const WOOD = () =>
  new T.MeshStandardMaterial({ color: 0x6c4a32, roughness: 0.9 });
const DARK_WOOD = () =>
  new T.MeshStandardMaterial({ color: 0x513724, roughness: 0.92 });
const LINE = () =>
  new T.LineBasicMaterial({
    color: 0xd7d5bf,
    transparent: true,
    opacity: 0.82,
  });
const TAU = Math.PI * 2;
const BOAT_ROUTES = {
  ajie: { cx: 98, cz: 36, rx: 14.2, rz: 7.8, phase: 3.35, speed: 0.055 },
  xiaoling: { cx: 98, cz: 36, rx: 11.0, rz: 5.8, phase: 0.85, speed: -0.07 },
  sawang: { cx: 98, cz: 36, rx: 13.3, rz: 6.6, phase: 2.25, speed: 0.045 },
};

const fishGeo = new T.SphereGeometry(1, 8, 5);
const ballGeo = new T.SphereGeometry(1, 8, 5);
const rodGeo = new T.CylinderGeometry(0.018, 0.03, 3.3, 6);

function routePoint(route, t) {
  const a = route.phase + route.speed * t;
  const cos = Math.cos(a),
    sin = Math.sin(a);
  const vx = -route.rx * sin * route.speed;
  const vz = route.rz * cos * route.speed;
  return {
    x: route.cx + route.rx * cos,
    z: route.cz + route.rz * sin,
    heading: Math.atan2(-vz, vx),
    vx,
    vz,
  };
}

function attachWake(boat, list) {
  const wake = new T.Mesh(
    new T.RingGeometry(0.88, 1.02, 24),
    new T.MeshBasicMaterial({
      color: 0xd8eee1,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-0.58, 0.007, 0);
  wake.scale.set(1, 0.62, 1);
  boat.add(wake);
  list.push(wake);
  return wake;
}

function addFishingRig(scene, npc, index, states, updaters, models) {
  const model = resident(npc.kind ?? 4);
  model.name = npc.name;
  model.userData.kind = npc.activity;
  model.position.set(npc.x, npc.groundY ?? 0.022, npc.z);
  model.rotation.y = npc.angle ?? 0;
  model.scale.setScalar(0.51);
  scene.add(model);

  const wood = WOOD();
  const rod = new T.Group();
  rod.position.set(0.21, 1.06, 0.19);
  rod.rotation.x = 1.12;
  rod.rotation.z = -0.05;
  const stick = new T.Mesh(rodGeo, wood);
  stick.position.y = 1.65;
  stick.castShadow = true;
  rod.add(stick);
  model.add(rod);
  rod.updateMatrix();
  const tip = new T.Vector3(0, 3.27, 0).applyMatrix4(rod.matrix);

  const waterLocalY = (0.027 - model.position.y) / 0.51;
  const float = new T.Vector3(0.22, waterLocalY, 6.75);
  const floatMesh = new T.Mesh(
    ballGeo,
    new T.MeshStandardMaterial({ color: 0xd94e37, roughness: 0.7 }),
  );
  floatMesh.scale.set(0.07, 0.085, 0.07);
  floatMesh.position.copy(float);
  floatMesh.castShadow = false;
  model.add(floatMesh);

  const lineGeometry = new T.BufferGeometry();
  const linePositions = new Float32Array([
    tip.x,
    tip.y,
    tip.z,
    float.x,
    float.y,
    float.z,
  ]);
  lineGeometry.setAttribute(
    "position",
    new T.BufferAttribute(linePositions, 3),
  );
  const line = new T.Line(lineGeometry, LINE());
  line.frustumCulled = false;
  model.add(line);

  const state = { x: npc.x, z: npc.z, height: 1.25 };
  states.set(npc.id, state);
  models.push(model);
  const phase = index * 1.71 + 0.8;
  const head = model.children[0];
  const leftArm = model.children[2];
  const rightArm = model.children[4];

  function update(t) {
    pose(model, index, t, 0, 0);
    head.rotation.x += Math.sin(t * 0.72 + phase) * 0.018;
    rightArm.rotation.x = -1.05 + Math.sin(t * 0.37 + phase) * 0.025;
    rightArm.rotation.z = 0.14;
    leftArm.rotation.x = -0.82 + Math.sin(t * 0.37 + phase) * 0.018;
    leftArm.rotation.z = -0.12;
    // 浮子轻晃；每隔一阵轻轻一沉，像有鱼来探钩。
    const nibble =
      Math.max(0, Math.sin(t * 0.42 + phase)) > 0.96
        ? -0.12 * (Math.sin(t * 0.42 + phase) - 0.96) * 25
        : 0;
    floatMesh.position.y =
      waterLocalY + Math.sin(t * 1.9 + phase) * 0.025 + nibble;
    floatMesh.position.x = float.x + Math.sin(t * 0.58 + phase) * 0.06;
    linePositions[3] = floatMesh.position.x;
    linePositions[4] = floatMesh.position.y;
    lineGeometry.attributes.position.needsUpdate = true;
  }
  update(0);
  updaters.push(update);
}

function addPaddyWorker(scene, npc, index, states, updaters, models, seedling) {
  const model = resident(npc.kind ?? 4);
  model.name = npc.name;
  model.userData.kind = npc.activity;
  model.position.set(npc.x, npc.groundY ?? 0.085, npc.z);
  model.rotation.order = "YXZ";
  model.rotation.y = npc.angle ?? 0;
  model.scale.setScalar(0.51);
  scene.add(model);

  const state = { x: npc.x, z: npc.z, height: 1.08 };
  states.set(npc.id, state);
  models.push(model);
  const phase = index * 1.37 + 0.5;
  const head = model.children[0];
  const leftArm = model.children[2];
  const rightArm = model.children[4];

  if (seedling) {
    // 分秧老伯手边的一把秧苗与小竹篮。
    const basket = new T.Mesh(
      new T.CylinderGeometry(0.3, 0.22, 0.34, 8),
      new T.MeshStandardMaterial({
        color: 0xb58b55,
        roughness: 0.9,
        flatShading: true,
      }),
    );
    basket.position.set(-0.42, 0.96, 0.18);
    basket.scale.set(1, 1, 0.72);
    basket.castShadow = true;
    model.add(basket);
    const greens = new T.MeshStandardMaterial({
      color: 0x6c9d50,
      roughness: 0.9,
      flatShading: true,
    });
    for (let i = 0; i < 7; i++) {
      const blade = new T.Mesh(new T.ConeGeometry(0.055, 0.36, 5), greens);
      blade.position.set(
        -0.44 + Math.cos(i * 2.2) * 0.16,
        1.25 + (i % 2) * 0.045,
        0.15 + Math.sin(i * 2.2) * 0.12,
      );
      blade.rotation.z = Math.cos(i * 2.2) * 0.22;
      blade.castShadow = true;
      model.add(blade);
    }
  }

  function update(t) {
    pose(model, index, t, 0, 0);
    if (seedling) {
      model.rotation.x = 0.07 + Math.sin(t * 0.7 + phase) * 0.018;
      leftArm.rotation.x = -0.64 + Math.sin(t * 1.6 + phase) * 0.18;
      rightArm.rotation.x = -0.64 - Math.sin(t * 1.6 + phase) * 0.18;
      leftArm.rotation.z = -0.12;
      rightArm.rotation.z = 0.12;
      head.rotation.x += Math.sin(t * 1.1 + phase) * 0.03;
    } else {
      // 赤脚站在浅水里，俯身插秧；两只手按着同一个节奏起落。
      model.rotation.x = 0.3 + Math.sin(t * 0.62 + phase) * 0.075;
      leftArm.rotation.x = -0.86 - Math.sin(t * 2.4 + phase) * 0.26;
      rightArm.rotation.x = -0.76 + Math.sin(t * 2.4 + phase) * 0.26;
      leftArm.rotation.z = -0.14;
      rightArm.rotation.z = 0.14;
      head.rotation.x += Math.sin(t * 0.9 + phase) * 0.03;
    }
  }
  update(0);
  updaters.push(update);
}

function addSmallBoat(
  scene,
  npc,
  index,
  variant,
  states,
  updaters,
  models,
  wakes,
) {
  const route = BOAT_ROUTES[npc.id] ?? {
    cx: 98,
    cz: 36,
    rx: 12.5,
    rz: 6.8,
    phase: index * 0.9,
    speed: 0.05,
  };
  const boat = new T.Group();
  boat.name = npc.name;
  boat.userData.kind = variant;
  boat.scale.setScalar(0.82);
  boat.rotation.order = "YXZ";
  scene.add(boat);

  // 船身都是临江镇小舟的窄长形，船头朝本地 +X。先用 models 的笔刷色兜底。
  box("#6b4329", 0, 0.12, 0, 2.42, 0.2, 0.67);
  box("#966439", 0, 0.255, 0, 2.62, 0.09, 0.76);
  box("#a07144", 0.68, 0.345, 0, 0.74, 0.055, 0.68, 0.04);
  box("#8f5d36", -0.78, 0.33, 0, 0.5, 0.045, 0.68, -0.03);
  box("#ac7d4d", 0.36, 0.31, 0, 0.16, 0.04, 0.6);
  box("#ac7d4d", -0.5, 0.31, 0, 0.16, 0.04, 0.6);

  if (variant === "lotus") {
    // 船尾两只竹篓，盛着新采的菱角与几片菱叶。
    for (const s of [-1, 1]) {
      cone("#b98b56", -0.82, 0.37, s * 0.22, 0.22, 0.25, 0.27);
      cone("#d1af76", -0.82, 0.49, s * 0.22, 0.28, 0.035, 0.28);
      for (let j = 0; j < 3; j++)
        box(
          "#628b55",
          -0.82 + (j - 1) * 0.085,
          0.54,
          s * 0.22 + (j % 2 ? 0.055 : -0.03),
          0.17,
          0.025,
          0.13,
          j * 0.65,
        );
    }
  } else if (variant === "castnet") {
    // 船尾一小顶竹篾篷，船头留给撒网的人。
    cone("#4d5350", -0.62, 0.48, 0, 0.47, 0.32, 0.5);
  } else {
    // 艄公脚边一只装鱼的小篓。
    cone("#b78a53", -0.94, 0.37, 0.2, 0.16, 0.2, 0.2);
    box("#a9bbb3", -0.94, 0.49, 0.2, 0.1, 0.07, 0.065, 0.3);
  }
  const hull = flush(boat);
  hull.userData.feature = "small-moving-boat";
  attachWake(boat, wakes);

  const person = resident(npc.kind ?? 1);
  person.name = npc.name + " · 舟上";
  person.scale.setScalar(0.43);
  person.rotation.order = "YXZ";
  boat.add(person);
  const state = { x: npc.x, z: npc.z, height: 1.3 };
  states.set(npc.id, state);
  models.push(boat);
  const phase = index * 1.43 + 0.6;
  const dark = DARK_WOOD();

  let oar = null;
  let net = null;
  if (variant === "rowing") {
    person.position.set(-0.62, 0.275, 0);
    person.rotation.y = Math.PI / 2;
    oar = new T.Group();
    oar.position.set(-0.58, 0.47, 0.25);
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.022, 0.035, 1.85, 6),
      WOOD(),
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = 0.9;
    shaft.castShadow = true;
    oar.add(shaft);
    const blade = new T.Mesh(new T.BoxGeometry(0.42, 0.045, 0.28), dark);
    blade.position.x = 1.84;
    blade.castShadow = true;
    oar.add(blade);
    oar.rotation.z = -0.26;
    boat.add(oar);
  } else if (variant === "lotus") {
    person.position.set(0.13, 0.275, 0.02);
    person.rotation.y = 0.1;
    person.rotation.x = 0.23;
    person.rotation.z = -0.3;
  } else if (variant === "castnet") {
    person.position.set(0.42, 0.275, 0);
    person.rotation.y = Math.PI / 2;
    // 一张撒开的网浮在船头前的水面，中心略空、外圈有浮子。
    net = new T.Group();
    net.position.set(1.52, 0.015, 0);
    const circle = new T.Mesh(
      new T.RingGeometry(0.48, 0.8, 20),
      new T.MeshBasicMaterial({
        color: 0x3f6058,
        wireframe: true,
        transparent: true,
        opacity: 0.62,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    circle.rotation.x = -Math.PI / 2;
    net.add(circle);
    const center = new T.Mesh(
      new T.CircleGeometry(0.48, 18),
      new T.MeshBasicMaterial({
        color: 0x3f6058,
        wireframe: true,
        transparent: true,
        opacity: 0.32,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    center.rotation.x = -Math.PI / 2;
    net.add(center);
    for (let i = 0; i < 7; i++) {
      const float = new T.Mesh(
        ballGeo,
        new T.MeshStandardMaterial({ color: 0xd5bd86, roughness: 0.85 }),
      );
      float.scale.set(0.055, 0.04, 0.055);
      float.position.set(
        Math.cos(i * 0.9) * 0.75,
        0.03,
        Math.sin(i * 0.9) * 0.75,
      );
      net.add(float);
    }
    boat.add(net);
  }

  function update(t) {
    const r = routePoint(route, t);
    boat.position.set(r.x, 0.045 + Math.sin(t * 1.25 + phase) * 0.012, r.z);
    boat.rotation.y = r.heading;
    state.x = r.x;
    state.z = r.z;
    pose(person, index + 30, t, 0, 0);
    if (variant === "rowing") {
      const sway = Math.sin(t * 2.25 + phase);
      oar.rotation.y = -0.45 + sway * 0.38;
      oar.rotation.z = -0.26 + sway * 0.035;
      person.rotation.x += 0.055 + sway * 0.03;
      const left = person.children[2],
        right = person.children[4];
      left.rotation.x = -0.5 - sway * 0.18;
      right.rotation.x = -0.62 + sway * 0.22;
      left.rotation.z = -0.16;
      right.rotation.z = 0.16;
    } else if (variant === "lotus") {
      const reach = Math.sin(t * 1.45 + phase);
      person.rotation.x = 0.23 + reach * 0.11;
      person.rotation.z = -0.3 + Math.sin(t * 0.75 + phase) * 0.08;
      const left = person.children[2],
        right = person.children[4];
      left.rotation.x = -0.86 + reach * 0.22;
      right.rotation.x = -0.78 - reach * 0.2;
      left.rotation.z = -0.28;
      right.rotation.z = 0.18;
    } else if (variant === "castnet") {
      const cast = Math.sin(t * 0.7 + phase);
      person.rotation.x = 0.03 + Math.max(0, cast) * 0.2;
      const left = person.children[2],
        right = person.children[4];
      left.rotation.x = -0.72 - cast * 0.4;
      right.rotation.x = -0.78 - cast * 0.38;
      left.rotation.z = -0.2;
      right.rotation.z = 0.2;
      const breath = 0.97 + Math.sin(t * 1.8 + phase) * 0.035;
      net.scale.setScalar(breath);
      net.rotation.y = Math.sin(t * 0.35 + phase) * 0.18;
    }
  }
  update(0);
  updaters.push(update);
}

function addDucks(scene, updaters) {
  const created = [];
  const white = new T.MeshStandardMaterial({
    color: 0xf3f1e5,
    roughness: 0.9,
    flatShading: true,
  });
  const cream = new T.MeshStandardMaterial({
    color: 0xf1d98e,
    roughness: 0.92,
    flatShading: true,
  });
  const orange = new T.MeshStandardMaterial({
    color: 0xd58a3b,
    roughness: 0.82,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x3d3530, roughness: 0.8 });
  const wakeMat = new T.MeshBasicMaterial({
    color: 0xd9eee4,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const flock = [
    { cx: 94.6, cz: 32.7, rx: 2.8, rz: 1.45, speed: 0.11, phase: 0.2 },
    { cx: 106.3, cz: 42.0, rx: 2.1, rz: 1.15, speed: -0.095, phase: 2.6 },
  ];
  let n = 0;
  for (const f of flock) {
    for (let i = 0; i < 4; i++) {
      const adult = i === 0;
      const g = new T.Group();
      g.name = adult ? "湖面母鸭" : "湖面小鸭";
      const body = new T.Mesh(
        new T.SphereGeometry(1, 8, 6),
        adult ? white : cream,
      );
      body.scale.set(0.18, 0.115, 0.25);
      body.position.y = 0.115;
      body.castShadow = true;
      g.add(body);
      const head = new T.Mesh(
        new T.SphereGeometry(1, 8, 6),
        adult ? white : cream,
      );
      head.scale.set(0.085, 0.095, 0.085);
      head.position.set(0, 0.255, 0.175);
      head.castShadow = true;
      g.add(head);
      const beak = new T.Mesh(new T.ConeGeometry(0.036, 0.115, 5), orange);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.245, 0.265);
      g.add(beak);
      for (const s of [-1, 1]) {
        const eye = new T.Mesh(ballGeo, dark);
        eye.scale.setScalar(0.015);
        eye.position.set(s * 0.055, 0.275, 0.222);
        g.add(eye);
      }
      const tail = new T.Mesh(
        new T.ConeGeometry(0.07, 0.18, 5),
        adult ? white : cream,
      );
      tail.rotation.x = -Math.PI / 2;
      tail.position.set(0, 0.15, -0.25);
      g.add(tail);
      const wake = new T.Mesh(new T.RingGeometry(0.14, 0.2, 14), wakeMat);
      wake.rotation.x = -Math.PI / 2;
      wake.position.set(0, -0.08, -0.04);
      wake.scale.set(0.7, 1.1, 1);
      g.add(wake);
      g.scale.setScalar(adult ? 1 : 0.58 + i * 0.045);
      scene.add(g);
      const phase = f.phase + i * 0.12;
      const speed = f.speed;
      const duck = { group: g, wake, phase, speed, n };
      created.push(duck);
      updaters.push((t) => {
        const a = phase + speed * t;
        const x = f.cx + f.rx * Math.cos(a);
        const z = f.cz + f.rz * Math.sin(a);
        const dx = -f.rx * Math.sin(a) * speed;
        const dz = f.rz * Math.cos(a) * speed;
        g.position.set(x, 0.039 + Math.sin(t * 1.9 + phase) * 0.007, z);
        // 鸭头朝本地 +Z：让长颈沿航线切线朝前，不再横着漂。
        g.rotation.y =
          Math.atan2(dx, dz) + (adult ? 0 : Math.sin(t + phase) * 0.14);
        g.rotation.z = Math.sin(t * 1.4 + phase) * 0.035;
        wake.scale.x = 0.72 + Math.sin(t * 1.5 + phase) * 0.08;
      });
      n++;
    }
  }
  return created;
}

/**
 * 返回 { states, update(time), ducks, boats, models }。
 * states 以 npc.id 为键，给出随舟移动的实时 x/z 与名牌高度，供 town-page 的路牌投影用。
 */
export function linjiangActivities(scene, npcs = []) {
  const states = new Map();
  const updaters = [];
  const models = [];
  const wakes = [];
  const boats = [];
  let duckCount = 0;

  npcs.forEach((npc, index) => {
    if (!npc.activity) return;
    if (npc.activity === "fishing") {
      addFishingRig(scene, npc, index, states, updaters, models);
    } else if (npc.activity === "planting" || npc.activity === "seedling") {
      addPaddyWorker(
        scene,
        npc,
        index,
        states,
        updaters,
        models,
        npc.activity === "seedling",
      );
    } else if (["rowing", "lotus", "castnet"].includes(npc.activity)) {
      addSmallBoat(
        scene,
        npc,
        index,
        npc.activity,
        states,
        updaters,
        models,
        wakes,
      );
      boats.push(npc.id);
    } else {
      // 未知 activity 退化成原来的静止镇民，不让页面漏人。
      const model = resident(npc.kind ?? index % 6);
      model.name = npc.name;
      model.position.set(npc.x, 0.022, npc.z);
      model.rotation.y = npc.angle ?? 0;
      scene.add(model);
      models.push(model);
      states.set(npc.id, { x: npc.x, z: npc.z, height: 1.1 });
    }
  });

  const ducks = addDucks(scene, updaters);
  duckCount = ducks.length;
  const ambient = addLinjiangAmbient(scene);

  function update(time) {
    for (const updater of updaters) updater(time);
    ambient.update(time);
  }
  update(0);
  return { states, update, ducks, boats, models, duckCount, ambient };
}
