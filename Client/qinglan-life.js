import * as T from "three";
import { box, cone, flush } from "./models.js";
import { pose, resident } from "./villagers.js";
import { qinglanQuarry as Q } from "./townpages.js";
import { addQinglanAmbient } from "./ambient-life.js";

// 青岚镇东门外的矿事：采石匠、矿洞把式、碎石苦力和一车一担的搬运人。
// activity 人物由这里接管；其余 Qinglan 镇民仍由 town-page.js 的 resident/pose 管理。

const WOOD = () =>
  new T.MeshStandardMaterial({ color: 0x674832, roughness: 0.92 });
const IRON = () =>
  new T.MeshStandardMaterial({
    color: 0x4c504d,
    roughness: 0.55,
    metalness: 0.28,
    flatShading: true,
  });
const TAU = Math.PI * 2;

function smoothstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function attachTool(arm, type) {
  const tool = new T.Group();
  tool.position.set(0.077, -0.56, 0.085);
  const wood = WOOD();
  const iron = IRON();
  if (type === "pick") {
    const handle = new T.Mesh(
      new T.CylinderGeometry(0.022, 0.035, 1.1, 6),
      wood,
    );
    handle.position.y = -0.55;
    handle.castShadow = true;
    tool.add(handle);
    const head = new T.Mesh(new T.BoxGeometry(0.7, 0.105, 0.13), iron);
    head.position.y = -1.08;
    head.castShadow = true;
    tool.add(head);
    for (const s of [-1, 1]) {
      const tip = new T.Mesh(new T.ConeGeometry(0.075, 0.26, 5), iron);
      tip.rotation.z = -s * (Math.PI / 2);
      tip.position.set(s * 0.47, -1.08, 0);
      tip.castShadow = true;
      tool.add(tip);
    }
  } else {
    const handle = new T.Mesh(
      new T.CylinderGeometry(0.023, 0.034, 0.8, 6),
      wood,
    );
    handle.position.y = -0.4;
    handle.castShadow = true;
    tool.add(handle);
    const head = new T.Mesh(new T.BoxGeometry(0.5, 0.16, 0.18), iron);
    head.position.y = -0.8;
    head.castShadow = true;
    tool.add(head);
  }
  arm.add(tool);
  return tool;
}

function addQuarryingRig(scene, npc, index, states, updaters, models) {
  const model = resident(npc.kind ?? 2);
  model.name = npc.name;
  model.userData.kind = "quarrying";
  model.position.set(npc.x, npc.groundY ?? Q.floorY, npc.z);
  model.rotation.order = "YXZ";
  model.rotation.y = npc.angle ?? Math.PI;
  model.scale.setScalar(0.51);
  scene.add(model);
  const rightArm = model.children[4],
    leftArm = model.children[2],
    head = model.children[0];
  attachTool(rightArm, "hammer");
  const state = { x: npc.x, z: npc.z, height: 1.17 };
  states.set(npc.id, state);
  models.push(model);
  const phase = index * 1.63 + 0.35;

  function update(t) {
    pose(model, index, t, 0, 0);
    const swing = Math.sin(t * 2.45 + phase);
    model.rotation.x = 0.1 + Math.max(0, swing) * 0.045;
    rightArm.rotation.x = -0.98 + swing * 0.62;
    leftArm.rotation.x = -0.86 + swing * 0.46;
    rightArm.rotation.z = 0.105;
    leftArm.rotation.z = -0.13;
    head.rotation.x += 0.09 + swing * 0.035;
  }
  update(0);
  updaters.push(update);
}

function addMiningRig(scene, npc, index, states, updaters, models) {
  const model = resident(npc.kind ?? 5);
  model.name = npc.name;
  model.userData.kind = "mining";
  model.position.set(npc.x, npc.groundY ?? Q.floorY, npc.z);
  model.rotation.order = "YXZ";
  model.rotation.y = npc.angle ?? Math.PI;
  model.scale.setScalar(0.51);
  scene.add(model);
  const rightArm = model.children[4],
    leftArm = model.children[2],
    head = model.children[0];
  attachTool(rightArm, "pick");
  const state = { x: npc.x, z: npc.z, height: 1.2 };
  states.set(npc.id, state);
  models.push(model);
  const phase = index * 1.51 + 0.7;

  function update(t) {
    pose(model, index, t, 0, 0);
    const swing = Math.sin(t * 1.95 + phase);
    model.rotation.x = 0.13 + Math.max(0, swing) * 0.06;
    rightArm.rotation.x = -1.08 + swing * 0.68;
    leftArm.rotation.x = -1.0 + swing * 0.52;
    rightArm.rotation.z = 0.12;
    leftArm.rotation.z = -0.13;
    head.rotation.x += 0.08 + swing * 0.03;
  }
  update(0);
  updaters.push(update);
}

function addBreakingRig(scene, npc, index, states, updaters, models) {
  const model = resident(npc.kind ?? 1);
  model.name = npc.name;
  model.userData.kind = "breaking";
  model.position.set(npc.x, npc.groundY ?? Q.floorY, npc.z);
  model.rotation.order = "YXZ";
  model.rotation.y = npc.angle ?? 1.4;
  model.scale.setScalar(0.51);
  scene.add(model);
  const rightArm = model.children[4],
    leftArm = model.children[2],
    head = model.children[0];
  attachTool(rightArm, "hammer");
  const state = { x: npc.x, z: npc.z, height: 1.02 };
  states.set(npc.id, state);
  models.push(model);
  const phase = index * 1.41 + 0.2;

  function update(t) {
    pose(model, index, t, 0, 0);
    const swing = Math.sin(t * 2.15 + phase);
    model.rotation.x = 0.32 + Math.max(0, swing) * 0.055;
    rightArm.rotation.x = -0.76 + swing * 0.5;
    leftArm.rotation.x = -0.68 + swing * 0.32;
    rightArm.rotation.z = 0.09;
    leftArm.rotation.z = -0.13;
    head.rotation.x += 0.16;
  }
  update(0);
  updaters.push(update);
}

function addShoulderLoad(model) {
  const load = new T.Group();
  model.add(load);
  box("#765339", 0, 1.15, 0, 1.5, 0.055, 0.055);
  for (const s of [-1, 1]) {
    box("#8d7a5c", s * 0.67, 1.0, 0, 0.025, 0.27, 0.025);
    box("#6d4d36", s * 0.67, 0.87, 0, 0.36, 0.035, 0.035);
    cone("#b18854", s * 0.67, 0.82, 0, 0.23, 0.3, 0.26);
    cone("#caa572", s * 0.67, 0.955, 0, 0.245, 0.035, 0.245);
    box("#99958c", s * 0.67, 1.02, 0, 0.28, 0.18, 0.24, s * 0.24);
    box("#b9b2a4", s * 0.67, 1.135, 0, 0.2, 0.1, 0.17, -s * 0.18);
  }
  const mesh = flush(load);
  mesh.castShadow = true;
  return load;
}

function addHaulingRig(scene, npc, index, states, updaters, models) {
  const model = resident(npc.kind ?? 4);
  model.name = npc.name;
  model.userData.kind = "hauling";
  model.position.set(npc.x, 0.035, npc.z);
  model.rotation.y = 0;
  model.scale.setScalar(0.51);
  scene.add(model);
  addShoulderLoad(model);
  const state = { x: npc.x, z: npc.z, height: 1.16 };
  states.set(npc.id, state);
  models.push(model);
  const { ax, az, bx, bz } = Q.haul;
  const dx = bx - ax,
    dz = bz - az,
    dist = Math.hypot(dx, dz);
  const rate = 0.2;
  const phase = index * 0.91;
  let heading = Math.atan2(dx, dz);

  function update(t) {
    const a = t * rate + phase;
    const u = 0.5 - 0.5 * Math.cos(a);
    const du = 0.5 * Math.sin(a) * rate;
    const x = ax + dx * u,
      z = az + dz * u;
    if (Math.abs(du) > 1e-6)
      heading = Math.atan2(dx * Math.sign(du), dz * Math.sign(du));
    model.position.set(x, 0.035, z);
    model.rotation.y = heading;
    // 扁担压在肩上，步子顺着坡道慢而稳；到端头时缓一缓再折返。
    const stride = u * dist * 8.2 + index * 2.3;
    const moving = Math.min(1, Math.abs(du) * 180);
    pose(model, index, t, stride, moving);
    model.children[4].rotation.x = -0.22 + Math.sin(stride) * 0.1 * moving;
    model.children[2].rotation.x = -0.2 - Math.sin(stride) * 0.1 * moving;
    state.x = x;
    state.z = z;
  }
  update(0);
  updaters.push(update);
}

function buildMineCart() {
  const cart = new T.Group();
  cart.scale.setScalar(0.88);
  box("#55463d", 0, 0.08, 0, 1.02, 0.06, 1.22);
  box("#5d4d43", 0, 0.23, 0, 0.94, 0.28, 1.12);
  box("#736153", 0, 0.385, 0, 1.04, 0.08, 1.22);
  for (const s of [-1, 1]) {
    box("#4e3f36", s * 0.48, 0.24, 0, 0.06, 0.3, 1.08);
    box("#6e5948", 0, 0.47, s * 0.6, 0.96, 0.045, 0.12);
    for (const z of [-0.38, 0.38])
      box("#6e5948", s * 0.49, 0.23, z, 0.075, 0.38, 0.07);
  }
  for (const [x, y, z, r, h] of [
    [-0.25, 0.53, 0.2, 0.23, 0.2],
    [0.16, 0.58, -0.13, 0.27, 0.24],
    [-0.05, 0.51, -0.31, 0.2, 0.17],
    [0.26, 0.53, 0.27, 0.19, 0.17],
  ])
    cone("#5c686b", x, y, z, r, h, 0.09);
  for (let i = 0; i < 8; i++)
    box(
      i % 2 ? "#c69c52" : "#8b9a9c",
      -0.32 + ((i * 0.17) % 0.62),
      0.62 + (i % 3) * 0.055,
      -0.28 + (i % 4) * 0.18,
      0.055,
      0.045,
      0.045,
      i * 0.4,
    );
  flush(cart);
  const wheels = [];
  const wheelGeo = new T.CylinderGeometry(0.17, 0.17, 0.075, 10);
  const iron = IRON();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(sx * 0.51, 0.17, sz * 0.36);
      const wheel = new T.Mesh(wheelGeo, iron);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      pivot.add(wheel);
      cart.add(pivot);
      wheels.push(pivot);
    }
  }
  return { cart, wheels };
}

function addMinecartRig(scene, npc, index, states, updaters, models) {
  const { cart, wheels } = buildMineCart();
  cart.name = npc.name + " · 矿车";
  cart.position.set(Q.mineX, 0.15, Q.cart.zMin);
  scene.add(cart);
  const model = resident(npc.kind ?? 0);
  model.name = npc.name;
  model.userData.kind = "minecart";
  model.scale.setScalar(0.51);
  model.rotation.order = "YXZ";
  scene.add(model);
  models.push(cart, model);
  const state = { x: npc.x, z: npc.z, height: 1.22 };
  states.set(npc.id, state);
  const rightArm = model.children[4],
    leftArm = model.children[2];
  const rate = 0.17;
  const phase = index * 0.73 + 0.4;
  const { zMin, zMax } = Q.cart;
  const span = zMax - zMin;

  function workerAt(a) {
    const mod = ((a % TAU) + TAU) % TAU;
    const turn = 0.3;
    let phi = -Math.PI / 2;
    if (mod >= Math.PI - turn && mod < Math.PI + turn) {
      phi =
        -Math.PI / 2 +
        Math.PI * smoothstep((mod - (Math.PI - turn)) / (2 * turn));
    } else if (mod >= Math.PI + turn && mod < TAU - turn) {
      phi = Math.PI / 2;
    } else if (mod >= TAU - turn) {
      phi =
        Math.PI / 2 + Math.PI * smoothstep((mod - (TAU - turn)) / (2 * turn));
    }
    return {
      x: Q.mineX + Math.cos(phi) * 0.93,
      z: zMin + span * (0.5 - 0.5 * Math.cos(a)) + Math.sin(phi) * 0.93,
    };
  }

  let heading = Math.PI; // 起始时车在洞前、向石场南沿进发，推车人面朝 +z。
  function update(t) {
    const a = t * rate + phase;
    const cartZ = zMin + span * (0.5 - 0.5 * Math.cos(a));
    const p = workerAt(a);
    const p0 = workerAt(a - 0.012);
    const vx = p.x - p0.x,
      vz = p.z - p0.z;
    if (Math.hypot(vx, vz) > 0.0008) heading = Math.atan2(vx, vz);
    cart.position.set(Q.mineX, 0.15 + Math.sin(t * 4.1 + phase) * 0.006, cartZ);
    cart.rotation.x = Math.sin(t * 4.1 + phase) * 0.008;
    for (const w of wheels) w.rotation.x = -cartZ / 0.17;
    model.position.set(p.x, 0.112 + Math.sin(t * 4.1 + phase) * 0.008, p.z);
    model.rotation.y = heading;
    const speed = Math.hypot(vx, vz) / 0.012;
    const moving = Math.min(1, speed * 0.75);
    pose(model, index, t, cartZ * 4.6, moving);
    model.rotation.x = 0.075;
    rightArm.rotation.x = -1.01 + Math.sin(t * 3.8) * 0.035;
    leftArm.rotation.x = -0.96 - Math.sin(t * 3.8) * 0.035;
    rightArm.rotation.z = 0.1;
    leftArm.rotation.z = -0.1;
    state.x = p.x;
    state.z = p.z;
  }
  update(0);
  updaters.push(update);
  return cart;
}

/**
 * 返回 { states, update(time), models, cart }。states 给镇页路牌投用，跟着阿轨的石车走。
 */
export function qinglanActivities(scene, npcs = []) {
  const states = new Map();
  const updaters = [];
  const models = [];
  let cart = null;

  npcs.forEach((npc, index) => {
    if (!npc.activity) return;
    if (npc.activity === "quarrying") {
      addQuarryingRig(scene, npc, index, states, updaters, models);
    } else if (npc.activity === "mining") {
      addMiningRig(scene, npc, index, states, updaters, models);
    } else if (npc.activity === "breaking") {
      addBreakingRig(scene, npc, index, states, updaters, models);
    } else if (npc.activity === "hauling") {
      addHaulingRig(scene, npc, index, states, updaters, models);
    } else if (npc.activity === "minecart") {
      cart = addMinecartRig(scene, npc, index, states, updaters, models);
    } else {
      const model = resident(npc.kind ?? index % 6);
      model.name = npc.name;
      model.position.set(npc.x, npc.groundY ?? 0.022, npc.z);
      model.rotation.y = npc.angle ?? 0;
      scene.add(model);
      models.push(model);
      states.set(npc.id, { x: npc.x, z: npc.z, height: 1.1 });
    }
  });
  const ambient = addQinglanAmbient(scene);

  function update(time) {
    for (const updater of updaters) updater(time);
    ambient.update(time);
  }
  update(0);
  return { states, update, models, cart, ambient };
}
