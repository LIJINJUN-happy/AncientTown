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
  createRoamer,
  scatterRoamer,
  stepRoamer,
  turnToward,
} from "./roaming.js";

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
const ropeMaterial = simpleMaterial("#5b3d2b");

function addRope(root, from, to) {
  const mid = new T.Vector3(
    (from.x + to.x) / 2,
    Math.min(from.y, to.y) - 0.1,
    (from.z + to.z) / 2,
  );
  const curve = new T.CatmullRomCurve3([from, mid, to]);
  const rope = new T.Mesh(
    new T.TubeGeometry(curve, 10, 0.014, 4, false),
    ropeMaterial,
  );
  root.add(rope);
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
  const animal = config.animal();
  root.add(animal);
  animal.position.set(0, 0, config.behind);
  addRope(
    root,
    new T.Vector3(0.16, 0.35, 0.02),
    new T.Vector3(
      config.ropeTo[0],
      config.ropeTo[1],
      config.behind + config.ropeTo[2],
    ),
  );
  const actor = createRoamer({
    homeX: config.home[0],
    homeZ: config.home[1],
    radius: config.radius,
    speed: between(random, config.speed[0], config.speed[1]),
    pad: config.pad ?? 0.18,
    trail: -config.behind,
    tailPad: 0.16,
    restMin: config.restMin ?? 1.2,
    restMax: config.restMax ?? 4.2,
    startRadius: config.startRadius ?? 1.1,
    random,
    pass,
  });
  return {
    type: "herder",
    root,
    person,
    animal,
    actor,
    seed: config.kind,
    phase: random() * TAU,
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
        behind: -1.44,
        ropeTo: [0, 0.84, 0.58],
        home: [2.2, 7.62],
        radius: 4.2,
        speed: [0.28, 0.4],
        pad: 0.2,
        restMin: 1.2,
        restMax: 4.2,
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
        behind: -1.06,
        ropeTo: [0, 0.69, 0.46],
        home: [8.0, 7.58],
        radius: 4.0,
        speed: [0.3, 0.42],
        pad: 0.19,
        restMin: 1.2,
        restMax: 4.2,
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
        behind: -1.16,
        ropeTo: [0, 0.83, 0.4],
        home: [12.2, 7.62],
        radius: 4.0,
        speed: [0.3, 0.42],
        pad: 0.19,
        restMin: 1.2,
        restMax: 4.2,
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
      animateLivestock(
        entry.animal,
        actor.stride * 1.03 + 0.7,
        actor.moving,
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

  function followExit(entry, dt) {
    const r = entry.actor;
    const path = entry.path;
    while (path.length) {
      const [tx, tz] = path[0];
      const dx = tx - r.x,
        dz = tz - r.z,
        left = Math.hypot(dx, dz);
      if (left < 0.08) {
        r.x = tx;
        r.z = tz;
        path.shift();
        continue;
      }
      const stepLength = Math.min(left, r.speed * dt);
      const nx = r.x + (dx / left) * stepLength;
      const nz = r.z + (dz / left) * stepLength;
      // routeFrom 已用 0.026 的间隙验过整段路线，贴着路点走时沿用同一余量。
      if (!pass(nx, nz, 0.025)) {
        entry.path = null;
        return false;
      }
      r.x = nx;
      r.z = nz;
      r.heading = turnToward(
        r.heading,
        Math.atan2(dx, dz),
        1 - Math.exp(-dt * 6),
      );
      r.stride += stepLength * 10;
      r.moving += (1 - r.moving) * Math.min(1, dt * 5);
      return true;
    }
    return false;
  }

  function finishAnimal(index) {
    const entry = animalActors[index];
    entry.root.visible = false;
    entry.leaving = false;
    entry.arriving = false;
    entry.path = null;
    entry.exit = null;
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
      placeGroup(entry.root, r);
    } else {
      scatterRoamer(r, pass, random);
      placeGroup(entry.root, r);
      entry.root.visible = true;
    }
  }

  function update(dt, time) {
    const step = Math.max(0, Math.min(0.1, dt));
    for (const entry of strollers) {
      stepRoamer(entry.actor, step, pass, random);
      placeGroup(entry.root, entry.actor);
      animateActor(entry, time);
    }
    if (activeAnimal >= 0) {
      const entry = animalActors[activeAnimal];
      const r = entry.actor;
      if (entry.leaving) {
        followExit(entry, step);
        if (entry.path === null || entry.path.length === 0) {
          finishAnimal(activeAnimal);
        } else {
          placeGroup(entry.root, r);
          animateActor(entry, time);
        }
      } else if (entry.arriving) {
        followExit(entry, step);
        if (entry.path === null || entry.path.length === 0) {
          entry.arriving = false;
          r.mode = "rest";
          r.timer = between(random, 0.15, 0.8);
          r.target = null;
          r.moving = 0;
        }
        placeGroup(entry.root, r);
        animateActor(entry, time);
      } else {
        stepRoamer(r, step, pass, random);
        placeGroup(entry.root, r);
        animateActor(entry, time);
        activeLeft -= step;
        if (activeLeft <= 0) beginExit(activeAnimal);
      }
    } else {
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
