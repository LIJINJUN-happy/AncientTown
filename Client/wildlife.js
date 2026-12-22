import * as T from "three";
import { ground } from "./roads.js";
import {
  CAT_COATS,
  createCatModel,
  createDogModel,
  createFlyingBird,
  DOG_COATS,
} from "./wildlife-models.js";
import { createWildlifeSchedule } from "./wildlife-schedule.js";

const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);
const angleTo = (fromX, fromZ, toX, toZ) =>
  Math.atan2(toX - fromX, toZ - fromZ);

function turnToward(current, target, rate) {
  const diff = ((target - current + Math.PI * 3) % TAU) - Math.PI;
  return current + diff * rate;
}

function clearLine(pass, x, z, tx, tz, pad) {
  const distance = Math.hypot(tx - x, tz - z);
  const steps = Math.max(1, Math.ceil(distance / 0.18));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!pass(x + (tx - x) * t, z + (tz - z) * t, pad)) return false;
  }
  return true;
}

// 三只在街巷里各自过日子的狗：大部分时间打盹、嗅地、摇尾，偶尔才起身走一小段；
// 元宝固定守在云溪杂货铺门前，只在原地张望，不占玩家的碰撞也不参与寻路。
function dogAt(spec, pass, random) {
  const [homeX, homeZ] = spec.home;
  const model =
    spec.species === "cat" ? createCatModel(spec) : createDogModel(spec);
  const dog = {
    spec,
    model,
    x: homeX,
    z: homeZ,
    homeX,
    homeZ,
    heading: spec.facing,
    mode: "rest",
    timer: between(random, 2.5, spec.role === "guard" ? 6 : 11),
    target: null,
    stride: 0,
    moving: 0,
    phase: random() * TAU,
    excited: 0,
  };
  model.position.set(homeX, ground(homeX, homeZ) + 0.014, homeZ);
  model.rotation.y = dog.heading;
  return dog;
}

function chooseDogTarget(dog, pass, random) {
  const { spec } = dog;
  for (let attempt = 0; attempt < 24; attempt++) {
    const angle = random() * TAU;
    const radius = between(random, 1.25, spec.roam);
    const tx = dog.homeX + Math.sin(angle) * radius;
    const tz = dog.homeZ + Math.cos(angle) * radius;
    if (Math.hypot(tx - dog.x, tz - dog.z) < 0.9) continue;
    if (!pass(tx, tz, 0.14)) continue;
    if (!clearLine(pass, dog.x, dog.z, tx, tz, 0.14)) continue;
    return { x: tx, z: tz };
  }
  return null;
}

function animateDog(dog, time) {
  const { body, head, legs, tail } = dog.model.userData.parts;
  const stepping = dog.moving;
  const cat = dog.spec.species === "cat";
  for (let i = 0; i < legs.length; i++) {
    // 0/3 与 1/2 分别是两组对角腿：小跑时对角同相，另一边反相。
    legs[i].rotation.x =
      Math.sin(dog.stride + (i === 0 || i === 3 ? 0 : Math.PI)) *
      (cat ? 0.3 : 0.5) *
      stepping;
  }
  body.position.y =
    Math.abs(Math.sin(dog.stride)) * (cat ? 0.014 : 0.025) * stepping +
    Math.sin(time * 1.5 + dog.phase) * 0.008 * (1 - stepping);
  head.rotation.x =
    -0.05 +
    Math.sin(time * 1.2 + dog.phase) * 0.035 -
    stepping * 0.04 +
    Math.sin(dog.stride * 2) * 0.025 * stepping;
  head.rotation.y =
    Math.sin(time * (0.65 + stepping * 0.2) + dog.phase) *
      (0.2 * (1 - stepping) + 0.08 * stepping) +
    (dog.excite ? Math.sin(time * 2.2 + dog.phase) * 0.05 : 0);
  tail.rotation.z =
    Math.sin(time * (dog.excite ? 8 : cat ? 2.4 : 3.2) + dog.phase) *
      (dog.excite ? 0.46 : cat ? 0.3 : 0.22) +
    Math.sin(dog.stride) * 0.08 * stepping;
}

function updateDog(dog, dt, time, hero, pass, random) {
  const { spec, model } = dog;
  const distanceHero = Math.hypot(hero.x - dog.x, hero.z - dog.z);
  dog.excite = spec.role === "guard" && distanceHero < 3.9;
  if (spec.role === "guard") {
    // 固定岗位：坐标永不改变，只朝路过的人缓慢转头，或在空街时轻轻张望。
    const wanted = dog.excite
      ? angleTo(dog.x, dog.z, hero.x, hero.z)
      : spec.facing + Math.sin(time * 0.23 + dog.phase) * 0.35;
    dog.heading = turnToward(dog.heading, wanted, 1 - Math.exp(-dt * 2.1));
    model.rotation.y = dog.heading;
    model.position.y = ground(dog.x, dog.z) + 0.014;
    animateDog(dog, time);
    return;
  }

  if (dog.mode === "walk") {
    const dx = dog.target.x - dog.x,
      dz = dog.target.z - dog.z,
      left = Math.hypot(dx, dz);
    if (left < 0.055) {
      dog.mode = "rest";
      dog.target = null;
      dog.timer = between(random, 7, 24);
    } else {
      const step = Math.min(left, spec.speed * dt);
      const nx = dog.x + (dx / left) * step,
        nz = dog.z + (dz / left) * step;
      if (!pass(nx, nz, 0.14)) {
        dog.mode = "rest";
        dog.target = null;
        dog.timer = between(random, 3, 8);
      } else {
        dog.x = nx;
        dog.z = nz;
        dog.heading = turnToward(
          dog.heading,
          Math.atan2(dx, dz),
          1 - Math.exp(-dt * 8),
        );
        dog.stride += step * 11;
        dog.moving += (1 - dog.moving) * Math.min(1, dt * 5);
      }
    }
  } else {
    dog.timer -= dt;
    dog.moving += (0 - dog.moving) * Math.min(1, dt * 6);
    if (dog.timer <= 0) {
      const target = chooseDogTarget(dog, pass, random);
      if (target) {
        dog.mode = "walk";
        dog.target = target;
      } else dog.timer = between(random, 1.5, 4);
    }
    // 歇着的时候偶尔朝殿客/邻居的方向看，不需要任何周期。
    if (distanceHero < 2.4 && random() < dt * 0.3)
      dog.heading = angleTo(dog.x, dog.z, hero.x, hero.z);
  }
  model.position.set(dog.x, ground(dog.x, dog.z) + 0.014, dog.z);
  model.rotation.y = dog.heading;
  animateDog(dog, time);
}

function skyPoint(nx, ny, height, camera, ray, plane, ndc, out) {
  ndc.set(nx, ny);
  ray.setFromCamera(ndc, camera);
  plane.constant = -height;
  const hit = ray.ray.intersectPlane(plane, out);
  if (!hit) return out.set(0, height, 0);
  return out;
}

/**
 * 天空偶现：普通日间按指数等待随机触发一小群麻雀、雁阵或一只展翼滑翔的老鹰；
 * 各事件只在当前镜头可达的天空出现，时长/路线/队形都由 Math.random 当场生成。
 */
export function wildlife(scene, pass, random = Math.random) {
  const dogs = DOG_COATS.map((spec) => dogAt(spec, pass, random));
  const cats = CAT_COATS.map((spec) => dogAt(spec, pass, random));
  [...dogs, ...cats].forEach((pet) => scene.add(pet.model));

  const schedule = createWildlifeSchedule(random);
  const active = new Map();
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    ndc = new T.Vector2(),
    start = new T.Vector3(),
    end = new T.Vector3();

  const query = typeof location !== "undefined" ? location.search : "";
  let requested = new URLSearchParams(query).get("wildlife");
  if (!["birds", "geese", "eagle"].includes(requested)) requested = null;

  function launch(kind, camera) {
    if (active.has(kind)) return;
    // 首帧由 ?wildlife= 触发时渲染器还没替我们刷新矩阵；先把相机矩阵算到当前帧。
    camera.updateMatrixWorld();
    const direction = random() < 0.5 ? 1 : -1;
    const height =
      kind === "eagle" ? between(random, 7.2, 9) : between(random, 5.6, 8);
    // 以屏幕 NDC 选取进出的边，再用射线投到同一高度平面；这样镜头旋转、缩放后
    // 也不会把鸟生在屏幕外。小的抖动是飞行高度/路线的逐次差异，不是固定轨迹。
    const fromY = between(random, 0.2, 0.62),
      toY = Math.min(0.85, Math.max(0.08, fromY + between(random, -0.3, 0.3)));
    skyPoint(-1.2 * direction, fromY, height, camera, ray, plane, ndc, start);
    skyPoint(1.2 * direction, toY, height, camera, ray, plane, ndc, end);
    const forward = new T.Vector3().subVectors(end, start);
    forward.y = 0;
    const length = forward.length() || 1;
    forward.normalize();
    const side = new T.Vector3(-forward.z, 0, forward.x);
    const heading = Math.atan2(forward.x, forward.z);
    const duration =
      kind === "birds"
        ? between(random, 5.5, 10)
        : kind === "geese"
          ? between(random, 10, 16)
          : between(random, 13, 21);
    const event = { kind, elapsed: 0, duration, members: [] };

    if (kind === "geese") {
      const count = 5 + Math.floor(random() * 4);
      const spacing = between(random, 0.62, 0.82);
      for (let i = 0; i < count; i++) {
        const rank = i === 0 ? 0 : Math.ceil(i / 2);
        const wing = i === 0 ? 0 : i % 2 ? 1 : -1;
        const obj = createFlyingBird("geese", Math.floor(random() * 12));
        const scale = between(random, 0.68, 0.8);
        obj.scale.setScalar(scale);
        scene.add(obj);
        event.members.push({
          obj,
          scale,
          back: rank * spacing,
          lateral: wing * rank * spacing * 0.82,
          lift: between(random, -0.08, 0.08),
          phase: random() * TAU,
          headingOffset: wing * 0.035,
        });
      }
    } else if (kind === "birds") {
      const count = 3 + Math.floor(random() * 4);
      for (let i = 0; i < count; i++) {
        const obj = createFlyingBird("birds", Math.floor(random() * 12));
        const scale = between(random, 0.35, 0.48);
        obj.scale.setScalar(scale);
        scene.add(obj);
        event.members.push({
          obj,
          scale,
          back: between(random, 0, 1.7) + i * 0.18,
          lateral: between(random, -1.5, 1.5),
          lift: between(random, -0.45, 0.45),
          phase: random() * TAU,
          headingOffset: between(random, -0.16, 0.16),
        });
      }
    } else {
      const obj = createFlyingBird("eagle", 0);
      const scale = between(random, 1.25, 1.52);
      obj.scale.setScalar(scale);
      scene.add(obj);
      event.members.push({
        obj,
        scale,
        back: 0,
        lateral: 0,
        lift: 0,
        phase: random() * TAU,
        headingOffset: 0,
      });
    }
    active.set(kind, {
      ...event,
      start: start.clone(),
      end: end.clone(),
      forward,
      side,
      heading,
      length,
      maxBack: Math.max(...event.members.map((member) => member.back)),
      sway: between(random, 0.2, 0.65),
      swayPhase: random() * TAU,
    });
  }

  function update(dt, time, look, camera, hero, hour) {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    for (const dog of [...dogs, ...cats]) {
      updateDog(dog, safeDt, time, hero, pass, random);
    }
    const busy = Object.fromEntries([...active.keys()].map((k) => [k, true]));
    if (requested && !active.has(requested)) {
      // ?wildlife=birds|geese|eagle 是验收用的单次触发；平时完全不会走这里。
      launch(requested, camera);
      requested = null;
    }
    for (const kind of schedule.update(safeDt, hour, busy)) {
      launch(kind, camera);
    }
    for (const [kind, event] of active) {
      event.elapsed += safeDt;
      const progress = Math.min(1, event.elapsed / event.duration);
      for (const member of event.members) {
        const { obj } = member;
        // 队列沿世界前向推进，成员按自身的前后/左右偏移编队，并在高度上轻轻起伏。
        const travel = progress * (event.length + event.maxBack);
        const along = travel - member.back;
        const wave = Math.sin(progress * Math.PI) * event.sway;
        obj.position.set(
          event.start.x +
            event.forward.x * along +
            event.side.x * (member.lateral + wave),
          event.start.y +
            member.lift +
            Math.sin(progress * Math.PI * 3 + member.phase) * 0.16,
          event.start.z +
            event.forward.z * along +
            event.side.z * (member.lateral + wave),
        );
        obj.rotation.y = event.heading + member.headingOffset;
        const wings = obj.userData.wings;
        const { flapSpeed, phase } = obj.userData;
        const streak = Math.sin(time * flapSpeed + member.phase + phase);
        if (kind === "eagle") {
          // 老鹰多数时间展翼滑翔，偶尔扇两下；不是节拍器。
          const burst = Math.max(0, Math.sin(time * 0.39 + member.phase)) ** 8;
          const lift =
            0.055 + streak * 0.028 + burst * Math.sin(time * 4.2 + phase) * 0.3;
          wings[0].rotation.z = -lift;
          wings[1].rotation.z = lift;
          obj.rotation.z = Math.sin(progress * Math.PI) * 0.09;
        } else {
          const lift =
            Math.sin(time * flapSpeed + member.phase + phase) *
            (kind === "geese" ? 0.34 : 0.48);
          wings[0].rotation.z = -lift;
          wings[1].rotation.z = lift;
          obj.rotation.z = Math.sin(progress * Math.PI) * 0.05;
        }
      }
      if (progress >= 1) {
        for (const member of event.members) scene.remove(member.obj);
        active.delete(kind);
      }
    }
  }

  return { update, dogs, cats, active };
}
