import * as T from "three";
import { ground } from "./roads.js";
import { pose, resident } from "./villagers.js";
import {
  clearWalkPath,
  createRoamer,
  stepRoamer,
  turnToward,
} from "./roaming.js";

const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);
const hour24 = (hour) => ((hour % 24) + 24) % 24;

function makeLantern(root) {
  const wood = new T.MeshStandardMaterial({
    color: "#4b3023",
    roughness: 0.9,
    flatShading: true,
  });
  const glow = new T.MeshBasicMaterial({ color: "#ffd07b" });
  const prop = new T.Group();
  const staff = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1.55, 6), wood);
  staff.position.set(0.43, 0.73, 0.2);
  staff.rotation.z = -0.08;
  prop.add(staff);
  const lantern = new T.Group();
  lantern.position.set(0.55, 1.35, 0.37);
  const paper = new T.Mesh(new T.SphereGeometry(1, 8, 6), glow);
  paper.scale.set(0.16, 0.21, 0.14);
  lantern.add(paper);
  for (const y of [-0.2, 0.2]) {
    const cap = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.07, 6), wood);
    cap.position.y = y;
    lantern.add(cap);
  }
  const light = new T.PointLight(0xffb85c, 1.1, 3.4, 2);
  light.position.set(0, 0, 0.12);
  lantern.add(light);
  prop.add(lantern);
  root.add(prop);
  root.userData.lantern = lantern;
  return prop;
}

/**
 * 夜间巡街：更夫提灯绕镇走，另留两个夜归人在主街走动。
 * 普通路人回家之后才陆续出现，天亮前先走回屋门消失；深夜不会出现牲畜队伍。
 */
export function nightWatch(scene, pass, random = Math.random, routing = {}) {
  const { routeFrom = null, doors = [] } = routing;
  const makeActor = (config) => {
    const root = resident(config.kind);
    root.name = config.name;
    root.visible = false;
    scene.add(root);
    let lantern = null;
    if (config.lantern) lantern = makeLantern(root);
    const roamer = createRoamer({
      homeX: config.home[0],
      homeZ: config.home[1],
      radius: config.radius,
      speed: between(random, config.speed[0], config.speed[1]),
      pad: 0.14,
      restMin: 1.4,
      restMax: 5,
      startRadius: 1.2,
      random,
      pass,
    });
    return {
      root,
      lantern,
      kind: config.kind,
      roamer,
      startHour: config.startHour,
      endHour: config.endHour,
      rendered: false,
      leaving: false,
      arriving: false,
      path: null,
      exit: null,
    };
  };

  const actors = [
    makeActor({
      name: "打更人",
      kind: 4,
      home: [5.2, 7.75],
      radius: 4.6,
      speed: [0.3, 0.4],
      startHour: 20.9,
      endHour: 4.8,
      lantern: true,
    }),
    makeActor({
      name: "夜归人·阿青",
      kind: 2,
      home: [-1.4, 7.85],
      radius: 3.8,
      speed: [0.42, 0.56],
      startHour: 21.15,
      endHour: 4.55,
    }),
    makeActor({
      name: "夜归人·老宋",
      kind: 5,
      home: [11.5, 8.0],
      radius: 3.8,
      speed: [0.36, 0.5],
      startHour: 21.35,
      endHour: 4.9,
    }),
  ];
  let initialized = false;

  function inWindow(actor, hour) {
    const h = hour24(hour);
    return h >= actor.startHour || h < actor.endHour;
  }

  function pathToDoor(actor) {
    const r = actor.roamer;
    const nearest = [...doors]
      .map((door) => ({
        door,
        distance: Math.hypot(door.x - r.x, door.z - r.z),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8);
    for (const { door } of nearest) {
      if (routeFrom) {
        const path = routeFrom(r.x, r.z, door.x, door.z, 0.28);
        if (path) return { door, path };
      } else if (clearWalkPath(pass, r.x, r.z, door.x, door.z, { pad: 0.14 }))
        return { door, path: [[door.x, door.z]] };
    }
    return null;
  }

  function pathHome(actor) {
    const r = actor.roamer;
    const nearest = [...doors]
      .map((door) => ({
        door,
        distance: Math.hypot(door.x - r.homeX, door.z - r.homeZ),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10);
    const options = [];
    for (const { door } of nearest) {
      let path = null;
      if (routeFrom) path = routeFrom(door.x, door.z, r.homeX, r.homeZ, 0.45);
      else if (
        clearWalkPath(pass, door.x, door.z, r.homeX, r.homeZ, { pad: r.pad })
      )
        path = [[r.homeX, r.homeZ]];
      if (path) options.push({ door, path });
      if (options.length >= 3) break;
    }
    if (!options.length) return null;
    return options[Math.floor(random() * options.length)];
  }

  function startLeaving(actor) {
    if (!actor.rendered || actor.leaving) return;
    const route = pathToDoor(actor);
    if (!route) {
      actor.rendered = false;
      actor.root.visible = false;
      return;
    }
    actor.leaving = true;
    actor.arriving = false;
    actor.path = route.path;
    actor.exit = route.door;
    actor.roamer.mode = "rest";
    actor.roamer.target = null;
    actor.roamer.timer = 0;
  }

  function startArrival(actor) {
    if (actor.rendered) return;
    const r = actor.roamer;
    const route = pathHome(actor);
    actor.rendered = true;
    actor.root.visible = true;
    if (!route) return;
    actor.arriving = true;
    actor.leaving = false;
    actor.path = route.path;
    actor.exit = null;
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

  function follow(actor, dt) {
    const r = actor.roamer,
      path = actor.path;
    while (path.length) {
      const [tx, tz] = path[0],
        dx = tx - r.x,
        dz = tz - r.z,
        left = Math.hypot(dx, dz);
      if (left < 0.075) {
        r.x = tx;
        r.z = tz;
        path.shift();
        continue;
      }
      const stepLength = Math.min(left, r.speed * dt);
      const nx = r.x + (dx / left) * stepLength,
        nz = r.z + (dz / left) * stepLength;
      if (!pass(nx, nz, 0.025)) {
        actor.path = null;
        return;
      }
      r.x = nx;
      r.z = nz;
      r.heading = turnToward(
        r.heading,
        Math.atan2(dx, dz),
        1 - Math.exp(-dt * 7),
      );
      r.stride += stepLength * 10;
      r.moving += (1 - r.moving) * Math.min(1, dt * 5);
      return;
    }
  }

  function place(actor, time) {
    const r = actor.roamer;
    actor.root.position.set(r.x, ground(r.x, r.z) + 0.021, r.z);
    actor.root.rotation.y = r.heading;
    pose(actor.root, actor.kind, time, r.stride, r.moving);
  }

  function update(dt, time, hour = 12) {
    const step = Math.max(0, Math.min(0.1, dt));
    if (!initialized) {
      initialized = true;
      for (const actor of actors) {
        actor.rendered = inWindow(actor, hour);
        actor.root.visible = actor.rendered;
        if (actor.rendered) place(actor, time);
      }
    }
    for (const actor of actors) {
      const out = inWindow(actor, hour);
      if (actor.rendered) {
        if (!out && !actor.leaving) startLeaving(actor);
      } else if (out && !actor.leaving) startArrival(actor);
    }
    for (const actor of actors) {
      if (!actor.rendered) {
        actor.root.visible = false;
        continue;
      }
      actor.root.visible = true;
      const r = actor.roamer;
      if (actor.leaving) {
        follow(actor, step);
        if (actor.path === null || actor.path.length === 0) {
          actor.rendered = false;
          actor.leaving = false;
          actor.path = null;
          actor.exit = null;
          r.moving = 0;
          actor.root.visible = false;
          continue;
        }
      } else if (actor.arriving) {
        follow(actor, step);
        if (actor.path === null || actor.path.length === 0) {
          actor.arriving = false;
          r.mode = "rest";
          r.target = null;
          r.timer = between(random, 0.15, 0.8);
          r.moving = 0;
        }
      } else stepRoamer(r, step, pass, random);
      place(actor, time);
    }
  }

  return { update, actors };
}
