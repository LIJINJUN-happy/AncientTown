import * as T from "three";
import { ground } from "./roads.js";
import { pose, resident } from "./villagers.js";
import {
  animateLivestock,
  createCowModel,
  createDonkeyModel,
  createHorseModel,
  createSheepModel,
} from "./livestock-models.js";
import {
  angleDelta,
  createRoamer,
  scatterRoamer,
  stepRoamer,
  stepSteerRoamer,
  steerToward,
} from "./roaming.js";
import { recordTrail, sampleTrailBehind } from "./herd-trail.js";

// 镇里原本的乡民都是脚力步行的大人。这里添一些真正“过日子”的街景：
// 牵牛、牵羊、赶驴、骑马，以及带拐杖的老者、牵在一起的阿婆和孙儿、跑着玩的小孩。
// 全部是表现层 NPC：随机选落脚点、走通行区、歇够了再换下一处，不写存档、不占碰撞。
// 牵牲畜和骑马的四组只是偶尔上街（同一时间最多一组），其余老者孩子一直在镇上。
const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);

const simpleMaterials = new Map();
function simpleMaterial(color) {
  let m = simpleMaterials.get(color);
  if (!m) {
    m = new T.MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
      side: T.DoubleSide,
    });
    simpleMaterials.set(color, m);
  }
  return m;
}
const sphere = new T.SphereGeometry(1, 10, 7);
const ROPE_POINTS = 12;
const ropeMaterial = new T.LineBasicMaterial({ color: "#5b3726" });

function makeRope(scene) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array((ROPE_POINTS + 1) * 3), 3),
  );
  const line = new T.Line(geometry, ropeMaterial);
  line.frustumCulled = false;
  line.visible = false;
  line.renderOrder = 4;
  scene.add(line);
  return line;
}

// heading 与 Three 的 rotation.y 同向：局部 +Z 是身前，+X 是右手边。
function worldOffset(x, z, heading, local) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return {
    x: x + local[0] * c + local[2] * s,
    z: z - local[0] * s + local[2] * c,
  };
}

function placeGroup(root, actor) {
  root.position.set(actor.x, ground(actor.x, actor.z) + 0.021, actor.z);
  root.rotation.y = actor.heading;
}

// 年长者的头发、胡子与拐杖。只改自己那份头部几何，不会动原有乡民模板。
function greyHair(model, kind, hairColor) {
  const head = model.children[0];
  const geometry = head.geometry.clone();
  const colors = geometry.getAttribute("color");
  const sourceA = new T.Color("#241f29");
  const sourceB = new T.Color("#474043");
  const target = new T.Color(hairColor);
  let recolored = 0;
  for (let i = 0; i < colors.count; i++) {
    const r = colors.getX(i),
      g = colors.getY(i),
      b = colors.getZ(i);
    const matches = [sourceA, sourceB].some(
      (source) =>
        Math.abs(r - source.r) < 0.004 &&
        Math.abs(g - source.g) < 0.004 &&
        Math.abs(b - source.b) < 0.004,
    );
    if (matches) {
      colors.setXYZ(i, target.r, target.g, target.b);
      recolored++;
    }
  }
  colors.needsUpdate = true;
  head.geometry = geometry;
  head.userData.recoloredHair = recolored;
  return recolored;
}

function makeElder(kind, name, { hair = "#b8b3a8", beard = false } = {}) {
  const model = resident(kind);
  model.name = name;
  model.scale.multiplyScalar(0.97);
  greyHair(model, kind, hair);
  const head = model.children[0];
  if (beard) {
    const beardColor = "#e2ddd0";
    for (const [x, y, z, sx, sy, sz] of [
      [0, -0.175, 0.165, 0.092, 0.135, 0.07],
      [-0.042, -0.105, 0.19, 0.052, 0.038, 0.036],
      [0.042, -0.105, 0.19, 0.052, 0.038, 0.036],
    ]) {
      const tuft = new T.Mesh(sphere, simpleMaterial(beardColor));
      tuft.position.set(x, y, z);
      tuft.scale.set(sx, sy, sz);
      head.add(tuft);
    }
  }
  // 一根略弯的枣木拐杖，在身体右前侧。
  const cane = new T.Group();
  const stick = new T.Mesh(
    new T.CylinderGeometry(0.03, 0.042, 0.86, 6),
    simpleMaterial("#69462f"),
  );
  stick.position.y = 0.46;
  stick.castShadow = true;
  cane.add(stick);
  const knob = new T.Mesh(sphere, simpleMaterial("#4f3324"));
  knob.position.set(0, 0.885, 0.015);
  knob.scale.set(0.078, 0.052, 0.068);
  cane.add(knob);
  cane.position.set(0.39, 0.02, 0.1);
  cane.rotation.z = -0.065;
  model.add(cane);
  model.userData.parts = { cane };
  return model;
}

function makeChild(kind, name, { buns = true } = {}) {
  const model = resident(kind);
  model.name = name;
  // 比大人矮、头更大、圆髻；不是简单的“缩小版大人”。
  model.scale.multiplyScalar(0.69);
  const head = model.children[0];
  head.scale.multiplyScalar(1.14);
  if (buns)
    for (const side of [-1, 1]) {
      const bun = new T.Mesh(sphere, simpleMaterial("#2a2021"));
      bun.position.set(side * 0.145, 0.235, -0.015);
      bun.scale.set(0.092, 0.095, 0.092);
      head.add(bun);
      const tie = new T.Mesh(
        sphere,
        simpleMaterial(side < 0 ? "#b44135" : "#d0a14b"),
      );
      tie.position.set(side * 0.169, 0.192, 0.015);
      tie.scale.set(0.027, 0.027, 0.027);
      head.add(tie);
    }
  return model;
}

function makeHerder(scene, config, random, pass) {
  const root = new T.Group();
  root.name = config.name;
  scene.add(root);
  const person = resident(config.kind);
  person.name = config.name;
  root.add(person);
  // 牲畜从领路人的 root 中拆出来：它有自己的位置、朝向和步态，只跟着足迹走。
  const animalRoot = new T.Group();
  animalRoot.name = config.animalName ?? "牲畜";
  animalRoot.visible = false;
  scene.add(animalRoot);
  const animal = config.animal();
  animalRoot.add(animal);
  const rope = makeRope(scene);
  const actor = createRoamer({
    homeX: config.home[0],
    homeZ: config.home[1],
    radius: config.radius,
    speed: between(random, config.speed[0], config.speed[1]),
    pad: config.pad ?? 0.18,
    restMin: config.restMin ?? 1.2,
    restMax: config.restMax ?? 4.2,
    startRadius: config.startRadius ?? 1.1,
    turnRate: config.turnRate ?? 1.35,
    forwardMinDot: -0.1,
    random,
    pass,
  });
  const tow = {
    x: actor.x,
    z: actor.z,
    heading: actor.heading,
    speed: actor.speed * 1.04,
    stride: random() * TAU,
    moving: 0,
    visible: false,
  };
  return {
    type: "herder",
    root,
    person,
    animalRoot,
    animal,
    rope,
    actor,
    seed: config.kind,
    phase: random() * TAU,
    lag: -config.behind,
    ropeFrom: [0.16, 0.35, 0.02],
    ropeTo: config.ropeTo,
    trail: [],
    tow,
    leaderGone: false,
    arriving: false,
    leaving: false,
    path: null,
    exit: null,
  };
}

function makeRider(scene, config, random, pass) {
  const root = new T.Group();
  root.name = config.name;
  scene.add(root);
  const horse = createHorseModel();
  root.add(horse);
  const rider = resident(config.kind);
  rider.name = config.name;
  rider.position.set(0, 0.73, -0.07);
  root.add(rider);
  const actor = createRoamer({
    homeX: config.home[0],
    homeZ: config.home[1],
    radius: config.radius,
    speed: between(random, config.speed[0], config.speed[1]),
    pad: 0.2,
    restMin: config.restMin ?? 1.2,
    restMax: config.restMax ?? 4.2,
    startRadius: config.startRadius ?? 1.1,
    turnRate: config.turnRate ?? 1.55,
    forwardMinDot: -0.1,
    random,
    pass,
  });
  return {
    type: "rider",
    root,
    animal: horse,
    rider,
    seed: config.kind,
    phase: random() * TAU,
    riderBaseY: 0.73,
    actor,
  };
}

function makeStroller(scene, config, random, pass) {
  const root = new T.Group();
  root.name = config.name;
  scene.add(root);
  const members = [];
  if (config.elder) {
    const elder = makeElder(config.kind, config.elder.name, config.elder);
    root.add(elder);
    members.push({ model: elder, seed: config.kind, strideScale: 0.92 });
  }
  if (config.child) {
    const child = makeChild(config.child.kind, config.child.name, config.child);
    child.position.set(
      config.child.offset?.[0] ?? 0.2,
      0,
      config.child.offset?.[2] ?? 0.26,
    );
    root.add(child);
    members.push({
      model: child,
      seed: config.child.kind,
      strideScale: config.child.strideScale ?? 1.08,
    });
  }
  const actor = createRoamer({
    homeX: config.home[0],
    homeZ: config.home[1],
    radius: config.radius,
    speed: between(random, config.speed[0], config.speed[1]),
    pad: 0.14,
    restMin: config.restMin ?? 1.5,
    restMax: config.restMax ?? 5.5,
    startRadius: config.startRadius ?? 1.25,
    random,
    pass,
  });
  return { type: "stroller", root, members, actor, phase: random() * TAU };
}

export function villageLife(
  scene,
  pass = () => true,
  random = Math.random,
  routing = {},
) {
  const { routeFrom = null, doors = [] } = routing;
  const actors = [
    makeHerder(
      scene,
      {
        name: "牛伯",
        kind: 0,
        animal: createCowModel,
        animalName: "黄牛",
        behind: -1.44,
        ropeTo: [0, 0.84, 0.58],
        home: [2.2, 7.62],
        radius: 4.2,
        speed: [0.28, 0.4],
        pad: 0.2,
        restMin: 1.2,
        restMax: 4.2,
        turnRate: 1.05,
      },
      random,
      pass,
    ),
    makeHerder(
      scene,
      {
        name: "小禾",
        kind: 2,
        animal: createSheepModel,
        animalName: "绵羊",
        behind: -1.06,
        ropeTo: [0, 0.69, 0.46],
        home: [8.0, 7.58],
        radius: 4.0,
        speed: [0.3, 0.42],
        pad: 0.19,
        restMin: 1.2,
        restMax: 4.2,
        turnRate: 1.45,
      },
      random,
      pass,
    ),
    makeHerder(
      scene,
      {
        name: "老赵",
        kind: 4,
        animal: createDonkeyModel,
        animalName: "灰驴",
        behind: -1.16,
        ropeTo: [0, 0.83, 0.4],
        home: [12.2, 7.62],
        radius: 4.0,
        speed: [0.3, 0.42],
        pad: 0.19,
        restMin: 1.2,
        restMax: 4.2,
        turnRate: 1.3,
      },
      random,
      pass,
    ),
    makeRider(
      scene,
      {
        name: "顾客商",
        kind: 2,
        home: [4.4, 7.76],
        radius: 4.4,
        speed: [0.3, 0.44],
        restMin: 1.2,
        restMax: 4.2,
        turnRate: 1.5,
      },
      random,
      pass,
    ),
    makeStroller(
      scene,
      {
        name: "周伯",
        kind: 3,
        elder: { name: "周伯", hair: "#c6c1b6", beard: true },
        home: [2.2, 7.62],
        radius: 4.2,
        speed: [0.17, 0.25],
        restMin: 2,
        restMax: 6,
        startRadius: 1.1,
      },
      random,
      pass,
    ),
    makeStroller(
      scene,
      {
        name: "阿婆与小满",
        kind: 5,
        elder: { name: "阿婆", hair: "#d6d0c2" },
        child: {
          name: "小满",
          kind: 3,
          buns: true,
          offset: [0.22, 0, 0.25],
          strideScale: 1.08,
        },
        home: [9.2, 7.6],
        radius: 4.0,
        speed: [0.17, 0.25],
        restMin: 1.8,
        restMax: 5.5,
      },
      random,
      pass,
    ),
    makeStroller(
      scene,
      {
        name: "阿豆",
        kind: 1,
        child: {
          name: "阿豆",
          kind: 1,
          buns: true,
          offset: [0, 0, 0],
          strideScale: 1.22,
        },
        home: [6.0, 7.72],
        radius: 5.0,
        speed: [0.4, 0.6],
        restMin: 0.6,
        restMax: 2.2,
      },
      random,
      pass,
    ),
  ];

  function poseHerder(person, seed, time, stride, moving) {
    pose(person, seed, time, stride, moving);
    const rightArm = person.children[4];
    rightArm.rotation.x = -0.5 + Math.sin(stride) * 0.045 * moving;
    rightArm.rotation.z = 0.22;
  }

  function poseRider(rider, seed, time) {
    pose(rider, seed, time, 0, 0);
    const [, , leftArm, leftLeg, rightArm, rightLeg] = rider.children;
    leftArm.rotation.x = -0.5 + Math.sin(time * 1.2) * 0.025;
    rightArm.rotation.x = -0.5 - Math.sin(time * 1.2) * 0.025;
    leftArm.rotation.z = -0.16;
    rightArm.rotation.z = 0.16;
    leftLeg.rotation.x = -0.95;
    rightLeg.rotation.x = -0.95;
    leftLeg.rotation.z = -0.34;
    rightLeg.rotation.z = 0.34;
    rider.children[0].rotation.x = 0.035;
  }

  const animalActors = actors.slice(0, 4);
  const strollers = actors.slice(4);
  animalActors.forEach((entry) => {
    entry.root.visible = false;
  });
  for (const entry of strollers) {
    entry.curfewHour = 21 + random() * 0.8;
    entry.wakeHour = 5 + random() * 0.75;
    entry.rendered = true;
    entry.leaving = false;
    entry.arriving = false;
    entry.path = null;
    entry.exit = null;
  }
  let strollersInitialized = false;
  let wasAnimalNight = false;
  const animalByParam = { cow: 0, sheep: 1, donkey: 2, horse: 3 };
  const query =
    typeof location !== "undefined"
      ? new URLSearchParams(location.search)
      : null;
  let forcedIndex = animalByParam[query?.get("animal")] ?? -1;
  let activeAnimal = -1;
  let activeLeft = 0;
  let lastAnimal = -1;
  // 偶现日程：每次随机在街上停留 12–20 秒，退场后随机安静 60–110 秒，同一时间最多一组。
  let quietLeft = forcedIndex >= 0 ? 0 : between(random, 5, 16);

  function animateActor(entry, time) {
    const actor = entry.actor;
    if (entry.type === "herder") {
      poseHerder(entry.person, entry.seed, time, actor.stride, actor.moving);
      const tow = entry.tow;
      animateLivestock(
        entry.animal,
        tow.stride + 0.7,
        tow.moving,
        time,
        entry.phase,
      );
    } else if (entry.type === "rider") {
      poseRider(entry.rider, entry.seed, time);
      entry.rider.position.y =
        entry.riderBaseY +
        Math.abs(Math.sin(actor.stride * 1.04 + 0.4)) * 0.018 * actor.moving;
      animateLivestock(
        entry.animal,
        actor.stride * 1.04 + 0.4,
        actor.moving,
        time,
        entry.phase,
      );
    } else {
      for (const member of entry.members) {
        pose(
          member.model,
          member.seed,
          time,
          actor.stride * member.strideScale + entry.phase,
          actor.moving,
        );
        const cane = member.model.userData.parts?.cane;
        if (cane)
          cane.rotation.x = Math.sin(actor.stride) * 0.09 * actor.moving;
      }
    }
  }

  function routeHomeFor(roamer) {
    if (!routeFrom) return null;
    const nearest = [...doors]
      .map((door) => ({
        door,
        distance: Math.hypot(door.x - roamer.homeX, door.z - roamer.homeZ),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10);
    const options = [];
    for (const { door } of nearest) {
      const path = routeFrom(door.x, door.z, roamer.homeX, roamer.homeZ, 0.45);
      if (path) options.push({ door, path });
      if (options.length >= 3) break;
    }
    return options.length
      ? options[Math.floor(random() * options.length)]
      : null;
  }

  function routeOutFor(roamer) {
    if (!routeFrom) return null;
    const nearest = [...doors]
      .map((door) => ({
        door,
        distance: Math.hypot(door.x - roamer.x, door.z - roamer.z),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10);
    for (const { door } of nearest) {
      const path = routeFrom(roamer.x, roamer.z, door.x, door.z, 0.28);
      if (path) return { door, path };
    }
    return null;
  }

  function placeAnimal(entry) {
    const tow = entry.tow;
    entry.animalRoot.position.set(tow.x, ground(tow.x, tow.z) + 0.021, tow.z);
    entry.animalRoot.rotation.y = tow.heading;
  }

  function resetTow(entry, visible) {
    const r = entry.actor,
      tow = entry.tow;
    entry.trail = [{ x: r.x, z: r.z }];
    tow.x = r.x;
    tow.z = r.z;
    tow.heading = r.heading;
    tow.stride = random() * TAU;
    tow.moving = 0;
    tow.visible = visible;
    entry.leaderGone = false;
    entry.exitLag = entry.lag;
    entry.animalRoot.visible = visible;
    entry.rope.visible = visible;
  }

  function updateRope(entry) {
    if (!entry.rope.visible) return;
    const r = entry.actor,
      tow = entry.tow;
    const hand = worldOffset(r.x, r.z, r.heading, entry.ropeFrom),
      halter = worldOffset(tow.x, tow.z, tow.heading, entry.ropeTo);
    const hy = ground(r.x, r.z) + 0.021 + entry.ropeFrom[1],
      ay = ground(tow.x, tow.z) + 0.021 + entry.ropeTo[1];
    const sag =
      0.1 +
      Math.min(0.09, Math.hypot(halter.x - hand.x, halter.z - hand.z) * 0.02);
    const position = entry.rope.geometry.attributes.position;
    for (let i = 0; i <= ROPE_POINTS; i++) {
      const t = i / ROPE_POINTS;
      position.setXYZ(
        i,
        hand.x + (halter.x - hand.x) * t,
        hy + (ay - hy) * t - Math.sin(Math.PI * t) * sag,
        hand.z + (halter.z - hand.z) * t,
      );
    }
    position.needsUpdate = true;
  }

  // 牲畜沿领路人踩过的足迹走，而不是围着领路人当前点画圆。
  function updateFollower(entry, dt) {
    const r = entry.actor,
      tow = entry.tow;
    let target;
    if (entry.leaderGone) {
      if (!tow.visible) return;
      // 领路人已经进了门：让“缰绳余量”沿足迹逐渐收短到 0，
      // 牲畜沿同一条轨迹跟到门口，而不是抄直线撞向门框。
      entry.exitLag = Math.max(0, entry.exitLag - tow.speed * dt);
      target = sampleTrailBehind(entry.trail, r.x, r.z, entry.exitLag);
    } else {
      target = sampleTrailBehind(entry.trail, r.x, r.z, entry.lag);
      if (!tow.visible) {
        if (!target.enough) return;
        tow.visible = true;
        entry.animalRoot.visible = true;
        entry.rope.visible = true;
      }
    }
    const dx = target.x - tow.x,
      dz = target.z - tow.z,
      left = Math.hypot(dx, dz);
    if (left < 0.035) {
      tow.moving += (0 - tow.moving) * Math.min(1, dt * 6);
      return;
    }
    const desired = Math.atan2(dx, dz);
    const diff = angleDelta(desired, tow.heading);
    const turnRate = entry.type === "herder" ? 2.3 : 1.5;
    tow.heading += Math.sign(diff) * Math.min(Math.abs(diff), turnRate * dt);
    const error = Math.abs(angleDelta(desired, tow.heading));
    const slow = 0.34 + 0.66 * Math.cos(Math.min(error, Math.PI / 2));
    const stepLength = Math.min(left, tow.speed * slow * dt);
    const nx = tow.x + (dx / left) * stepLength,
      nz = tow.z + (dz / left) * stepLength;
    if (!pass(nx, nz, 0.025)) {
      tow.moving += (0 - tow.moving) * Math.min(1, dt * 6);
      return;
    }
    tow.x = nx;
    tow.z = nz;
    tow.stride += stepLength * 10;
    tow.moving += (1 - tow.moving) * Math.min(1, dt * 5);
  }

  // 沿寻路路径点时优先用“边前进边打方向”的转向；贴着路角若被挡，
  // 再沿这条已验证过的直线路点慢半步，绝不原地旋转，也不直接隐藏。
  function advanceAlongPath(entry, dt) {
    const r = entry.actor,
      path = entry.path;
    while (path && path.length) {
      const [tx, tz] = path[0];
      const result = steerToward(r, tx, tz, dt, pass, {
        turnRate: r.turnRate,
        pad: 0.025,
      });
      if (result === "arrived") {
        path.shift();
        continue;
      }
      if (result === "moving") return result;
      // steering 弧线切到墙角时，用原路线方向直接迈小步兜底。
      const dx = tx - r.x,
        dz = tz - r.z,
        left = Math.hypot(dx, dz);
      const stepLength = Math.min(left, r.speed * dt * 0.7);
      const nx = r.x + (dx / left) * stepLength,
        nz = r.z + (dz / left) * stepLength;
      if (!pass(nx, nz, 0.025)) return "blocked";
      r.x = nx;
      r.z = nz;
      const headingDiff = angleDelta(Math.atan2(dx, dz), r.heading);
      r.heading +=
        Math.sign(headingDiff) *
        Math.min(Math.abs(headingDiff), r.turnRate * dt);
      r.stride += stepLength * 10;
      r.moving += (1 - r.moving) * Math.min(1, dt * 5);
      return "moving";
    }
    return "done";
  }

  function updateHerder(entry, dt, time) {
    const r = entry.actor;
    if (entry.leaving) {
      if (!entry.leaderGone) {
        const result = advanceAlongPath(entry, dt);
        recordTrail(entry.trail, r.x, r.z);
        if (result === "done" || result === "blocked") {
          entry.leaderGone = true;
          entry.exitLag = entry.lag;
          entry.root.visible = false;
          entry.rope.visible = false;
        }
      }
      if (entry.leaderGone) {
        updateFollower(entry, dt);
        placeAnimal(entry);
        if (
          !entry.tow.visible ||
          (entry.exitLag <= 1e-4 &&
            Math.hypot(entry.tow.x - r.x, entry.tow.z - r.z) < 0.075)
        )
          return false;
      } else {
        updateFollower(entry, dt);
        placeGroup(entry.root, r);
        placeAnimal(entry);
        updateRope(entry);
      }
    } else if (entry.arriving) {
      const result = advanceAlongPath(entry, dt);
      if (result === "done" || result === "blocked") {
        entry.arriving = false;
        r.mode = "rest";
        r.timer = between(random, 0.15, 0.8);
        r.target = null;
        r.moving = 0;
      }
      recordTrail(entry.trail, r.x, r.z);
      updateFollower(entry, dt);
      placeGroup(entry.root, r);
      placeAnimal(entry);
      updateRope(entry);
    } else {
      stepSteerRoamer(r, dt, pass, random);
      recordTrail(entry.trail, r.x, r.z);
      updateFollower(entry, dt);
      placeGroup(entry.root, r);
      placeAnimal(entry);
      updateRope(entry);
    }
    animateActor(entry, time);
    return true;
  }

  function localHour(hour) {
    return ((hour % 24) + 24) % 24;
  }

  function strollerAllowed(entry, hour) {
    const h = localHour(hour);
    if (h < 5 || h < entry.wakeHour) return false;
    return h < entry.curfewHour;
  }

  function startStrollerLeaving(entry) {
    if (!entry.rendered || entry.leaving) return;
    const route = routeOutFor(entry.actor);
    if (!route) {
      entry.rendered = false;
      entry.root.visible = false;
      return;
    }
    entry.leaving = true;
    entry.arriving = false;
    entry.path = route.path;
    entry.exit = route.door;
    entry.actor.mode = "rest";
    entry.actor.target = null;
    entry.actor.timer = 0;
  }

  function startStrollerArrival(entry) {
    if (entry.rendered) return;
    const r = entry.actor;
    const route = routeHomeFor(r);
    entry.rendered = true;
    entry.root.visible = true;
    if (!route) return;
    entry.arriving = true;
    entry.leaving = false;
    entry.path = route.path;
    entry.exit = null;
    r.x = route.door.x;
    r.z = route.door.z;
    r.heading = Math.atan2(
      (route.path[0]?.[0] ?? r.homeX) - r.x,
      (route.path[0]?.[1] ?? r.homeZ) - r.z,
    );
    r.mode = "rest";
    r.target = null;
    r.timer = 0;
    r.moving = 0;
    r.stride = random() * TAU;
  }

  function updateStroller(entry, dt, time) {
    if (!entry.rendered) {
      entry.root.visible = false;
      return;
    }
    entry.root.visible = true;
    const r = entry.actor;
    if (entry.leaving) {
      const result = advanceAlongPath(entry, dt);
      if (result === "done" || result === "blocked") {
        entry.rendered = false;
        entry.leaving = false;
        entry.path = null;
        entry.exit = null;
        r.moving = 0;
        entry.root.visible = false;
        return;
      }
    } else if (entry.arriving) {
      const result = advanceAlongPath(entry, dt);
      if (result === "done" || result === "blocked") {
        entry.arriving = false;
        r.mode = "rest";
        r.timer = between(random, 0.15, 0.8);
        r.target = null;
        r.moving = 0;
      }
    } else stepRoamer(r, dt, pass, random);
    placeGroup(entry.root, r);
    animateActor(entry, time);
  }

  function finishAnimal(index) {
    const entry = animalActors[index];
    entry.root.visible = false;
    if (entry.type === "herder") {
      entry.animalRoot.visible = false;
      entry.rope.visible = false;
      entry.tow.visible = false;
    }
    entry.leaving = false;
    entry.arriving = false;
    entry.path = null;
    entry.exit = null;
    entry.leaderGone = false;
    lastAnimal = index;
    activeAnimal = -1;
    quietLeft = between(random, 60, 110);
  }

  function beginExit(index) {
    const entry = animalActors[index];
    const route = routeOutFor(entry.actor);
    if (!route) {
      finishAnimal(index);
      return;
    }
    entry.leaving = true;
    entry.arriving = false;
    entry.path = route.path;
    entry.exit = route.door;
    entry.actor.target = null;
    entry.actor.mode = "rest";
    entry.actor.timer = 0;
  }

  function showAnimal(index) {
    const entry = animalActors[index];
    const r = entry.actor;
    activeAnimal = index;
    activeLeft = between(random, 12, 20);
    entry.leaving = false;
    entry.arriving = false;
    entry.path = null;
    entry.exit = null;
    const route = routeHomeFor(r);
    if (route) {
      r.x = route.door.x;
      r.z = route.door.z;
      r.heading = Math.atan2(
        (route.path[0]?.[0] ?? r.homeX) - r.x,
        (route.path[0]?.[1] ?? r.homeZ) - r.z,
      );
      r.mode = "rest";
      r.timer = 0;
      r.target = null;
      r.moving = 0;
      r.stride = random() * TAU;
      entry.path = route.path;
      entry.arriving = true;
      entry.root.visible = true;
      if (entry.type === "herder") resetTow(entry, false);
      placeGroup(entry.root, r);
      if (entry.type === "herder") {
        placeAnimal(entry);
        updateRope(entry);
      }
    } else {
      scatterRoamer(r, pass, random);
      placeGroup(entry.root, r);
      entry.root.visible = true;
      if (entry.type === "herder") {
        resetTow(entry, true);
        placeAnimal(entry);
        updateRope(entry);
      }
    }
  }

  function update(dt, time, hour = 12) {
    const step = Math.max(0, Math.min(0.1, dt));
    const h = localHour(hour);
    const animalDaytime = h >= 5 && h < 21;
    if (animalDaytime) {
      if (wasAnimalNight) {
        wasAnimalNight = false;
        quietLeft = Math.min(quietLeft, between(random, 0.2, 3));
      }
    } else wasAnimalNight = true;
    if (!strollersInitialized) {
      strollersInitialized = true;
      for (const entry of strollers) {
        entry.rendered = strollerAllowed(entry, h);
        entry.root.visible = entry.rendered;
        if (entry.rendered) placeGroup(entry.root, entry.actor);
      }
    } else {
      for (const entry of strollers) {
        const allowed = strollerAllowed(entry, h);
        if (entry.rendered) {
          if (!allowed && !entry.leaving) startStrollerLeaving(entry);
        } else if (allowed && !entry.leaving) startStrollerArrival(entry);
      }
    }
    for (const entry of strollers) updateStroller(entry, step, time);
    if (activeAnimal >= 0) {
      const entry = animalActors[activeAnimal];
      const r = entry.actor;
      if (entry.type === "herder") {
        if (!updateHerder(entry, step, time)) {
          finishAnimal(activeAnimal);
          return;
        }
      } else {
        if (entry.leaving) {
          const result = advanceAlongPath(entry, step);
          if (result === "done" || result === "blocked") {
            finishAnimal(activeAnimal);
            return;
          }
          placeGroup(entry.root, r);
          animateActor(entry, time);
        } else if (entry.arriving) {
          const result = advanceAlongPath(entry, step);
          if (result === "done" || result === "blocked") {
            entry.arriving = false;
            r.mode = "rest";
            r.timer = between(random, 0.15, 0.8);
            r.target = null;
            r.moving = 0;
          }
          placeGroup(entry.root, r);
          animateActor(entry, time);
        } else {
          stepSteerRoamer(r, step, pass, random);
          placeGroup(entry.root, r);
          animateActor(entry, time);
        }
      }
      if (activeAnimal >= 0 && !entry.leaving && !entry.arriving) {
        activeLeft -= step;
        if (activeLeft <= 0) beginExit(activeAnimal);
      }
    } else if (animalDaytime) {
      quietLeft -= step;
      if (quietLeft <= 0) {
        let next;
        if (forcedIndex >= 0) next = forcedIndex;
        else {
          next = Math.floor(random() * animalActors.length);
          if (next === lastAnimal)
            next =
              (next + 1 + Math.floor(random() * (animalActors.length - 1))) %
              animalActors.length;
        }
        forcedIndex = -1;
        showAnimal(next);
      }
    }
  }

  return {
    update,
    actors,
    get activeAnimal() {
      return activeAnimal;
    },
  };
}
