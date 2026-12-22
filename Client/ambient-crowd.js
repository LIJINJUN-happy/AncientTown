import { ground } from "./roads.js";
import { pose } from "./villagers.js";
import {
  clearWalkPath,
  createRoamer,
  stepRoamer,
  turnToward,
} from "./roaming.js";

// 原住民不再沿着固定公式绕圈：每批人在自己的落脚街区附近随机找下一处地方，
// 走到就歇、歇够再换目标；每次刷新后的起点、方向、速度也不一样。
// 12 个外围落脚点沿用旧巡游覆盖的街区，另加主街中段，避免人全挤到码头。
const CROWD_ANCHORS = [
  [-26, -4, 4.8],
  [26, -4, 4.8],
  [-26, 8, 4.8],
  [26, 8, 4.8],
  [-15, -18, 4.8],
  [15, -18, 4.8],
  [-18, 18, 4.8],
  [18, 18, 4.8],
  [0, -18, 4.8],
  [0, 18, 4.8],
  [-25, 0, 4.2],
  [25, 0, 4.2],
  [-8, 7.72, 4.1],
  [-3, 7.7, 3.8],
  [2, 7.72, 3.8],
  [7, 7.72, 3.8],
  [12, 7.72, 3.8],
  [17, 7.72, 3.8],
];

function shuffle(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const between = (random, min, max) => min + random() * (max - min);

/**
 * 替换原 `people[6..]` 的固定 `walk()` 路线。每人一组随机游荡状态。
 * `update(dt, time, population)` 同时管理人数：人多了就从一扇屋门走出来，
 * 人少了就沿寻路路线走到屋门、进了门再隐藏，绝不会走到半路凭空消失。
 */
export function crowdWanderers(
  people,
  pass,
  random = Math.random,
  routing = {},
) {
  const { routeFrom = null, doors = [] } = routing;
  const states = new Map();
  let deck = [];
  let initialized = false;
  let lastWanted = 0;

  function nextAnchor() {
    if (!deck.length) deck = shuffle(CROWD_ANCHORS, random);
    return deck.pop();
  }

  function ensure(i) {
    let state = states.get(i);
    if (state) return state;
    const [homeX, homeZ, radius] = nextAnchor();
    const roamer = createRoamer({
      homeX,
      homeZ,
      radius,
      speed: 0.55 + random() * 0.45,
      pad: 0.14,
      restMin: 0.9,
      restMax: 4.6,
      startRadius: 1.6,
      random,
      pass,
    });
    state = {
      roamer,
      seed: i,
      rendered: false,
      leaving: false,
      arriving: false,
      path: null,
      exit: null,
    };
    states.set(i, state);
    return state;
  }

  function render(model, state, time) {
    const roamer = state.roamer;
    model.position.set(roamer.x, ground(roamer.x, roamer.z) + 0.021, roamer.z);
    model.rotation.y = roamer.heading;
    pose(model, state.seed, time, roamer.stride, roamer.moving);
  }

  function pathToDoor(x, z) {
    const nearest = [...doors]
      .map((door) => ({ door, distance: Math.hypot(door.x - x, door.z - z) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8);
    for (const { door } of nearest) {
      if (routeFrom) {
        const path = routeFrom(x, z, door.x, door.z, 0.28);
        if (path) return { door, path };
      } else if (
        clearWalkPath(pass, x, z, door.x, door.z, {
          pad: 0.14,
        })
      )
        return { door, path: [[door.x, door.z]] };
    }
    return null;
  }

  function pathHome(state) {
    const r = state.roamer;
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

  function startLeaving(i) {
    const state = states.get(i);
    if (!state || !state.rendered || state.leaving) return;
    const r = state.roamer;
    const route = pathToDoor(r.x, r.z);
    if (!route) {
      // 没有门/寻路数据时的安全兜底；真实场景总会走门。
      state.rendered = false;
      people[i].visible = false;
      return;
    }
    state.leaving = true;
    state.arriving = false;
    state.path = route.path;
    state.exit = route.door;
    state.roamer.target = null;
    state.roamer.mode = "rest";
    state.roamer.timer = 0;
  }

  function startArrival(i) {
    let state = states.get(i);
    if (state?.rendered) {
      // 刚准备离家又多了人口：留在原地，不再走。
      state.leaving = false;
      state.path = null;
      state.roamer.mode = "rest";
      state.roamer.timer = between(random, 0.2, 0.8);
      return;
    }
    if (!state) state = ensure(i);
    const r = state.roamer;
    const route = pathHome(state);
    if (!route) {
      state.rendered = true;
      state.leaving = false;
      state.arriving = false;
      return;
    }
    state.leaving = false;
    state.arriving = true;
    state.rendered = true;
    state.path = route.path;
    state.exit = null;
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
    r.stride = random() * Math.PI * 2;
    people[i].visible = true;
  }

  function followPath(state, dt) {
    const r = state.roamer;
    const path = state.path;
    while (path.length) {
      const [tx, tz] = path[0];
      const dx = tx - r.x,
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
      // routeFrom 已用 0.026 的间隙验过整段路线，贴着路点走时沿用同一余量。
      if (!pass(nx, nz, 0.025)) {
        state.path = null;
        return false;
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
      return true;
    }
    return false;
  }

  function update(dt, time, population = lastWanted || people.length) {
    const wanted = Math.max(6, Math.min(people.length, Math.round(population)));
    if (!initialized) {
      initialized = true;
      lastWanted = wanted;
      for (let i = 6; i < people.length; i++) {
        if (i < wanted) {
          const state = ensure(i);
          state.rendered = true;
          people[i].visible = true;
          render(people[i], state, time);
        } else people[i].visible = false;
      }
    } else if (wanted !== lastWanted) {
      if (wanted > lastWanted)
        for (let i = lastWanted; i < wanted; i++) startArrival(i);
      else for (let i = wanted; i < lastWanted; i++) startLeaving(i);
      lastWanted = wanted;
    }

    const step = Math.max(0, Math.min(0.1, dt));
    for (const [i, state] of states) {
      const model = people[i];
      if (!state.rendered) {
        model.visible = false;
        continue;
      }
      model.visible = true;
      const r = state.roamer;
      if (state.leaving) {
        const moving = followPath(state, step);
        if (state.path === null || !moving) {
          // 到门口的最后一步走完，才淡出（隐藏）。此处已经是屋门位置。
          if (state.path === null || state.path.length === 0) {
            state.rendered = false;
            state.leaving = false;
            state.path = null;
            state.exit = null;
            r.moving = 0;
            model.visible = false;
            continue;
          }
        }
      } else if (state.arriving) {
        followPath(state, step);
        if (state.path === null || state.path.length === 0) {
          state.arriving = false;
          r.mode = "rest";
          r.timer = between(random, 0.15, 0.8);
          r.target = null;
          r.moving = 0;
        }
      } else stepRoamer(r, step, pass, random);
      render(model, state, time);
    }
  }

  return { update, states };
}

/** 七个散居镇外的固定镇民也改为在各自原地附近随机散步，不再永远站着。 */
export function localWanderers(townsfolk, pass, random = Math.random) {
  const states = townsfolk.map(({ m, kind }) => {
    const roamer = createRoamer({
      homeX: m.position.x,
      homeZ: m.position.z,
      radius: 3.4,
      speed: 0.42 + random() * 0.34,
      pad: 0.14,
      restMin: 1.2,
      restMax: 5,
      startRadius: 1.2,
      heading: m.rotation.y,
      random,
      pass,
    });
    return { m, kind, roamer };
  });
  function update(dt, time) {
    for (const { m, kind, roamer } of states) {
      stepRoamer(roamer, dt, pass, random);
      m.position.set(roamer.x, ground(roamer.x, roamer.z) + 0.021, roamer.z);
      m.rotation.y = roamer.heading;
      pose(m, kind, time, roamer.stride, roamer.moving);
    }
  }
  return { update, states };
}
