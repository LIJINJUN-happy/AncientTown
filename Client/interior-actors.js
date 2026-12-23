import { pose } from "./villagers.js";

// 室内人物的轻量自主状态机：守店的掌柜固定站在岗位上做手头事，伙计按安全点位
// 自己走一圈、到点停下手里的活儿干一阵，再换下一处；每次停留时长与折返方向
// 由各人的固定种子决定（同一次进店每次看到的节奏不完全一样，刷新也不乱）。
// 全部是人物模型的姿态与位移，不碰外部世界、不写入存档、不调用 models.rand。

const TAU = Math.PI * 2;

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function turnToward(current, target, amount) {
  let diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * Math.max(0, Math.min(1, amount));
}

/**
 * 给站定的“手头事”叠加很轻的肩臂动作。人物没有肘关节，所以把手臂的默认
 * 站姿放得几乎垂直、只稍向前/内收一点；活动时也只在身侧或腰前小幅动作，
 * 不把两条手臂同时抬到胸前，避免像僵尸，也不会把袖子撑在半空。
 */
export function workGesture(model, kind, time, seed = 0) {
  const [head, , leftArm, , rightArm] = model.children;
  if (!leftArm || !rightArm || !head) return;
  const t = time * 1.7 + seed * 0.71;
  switch (kind) {
    case "hammer": {
      const swing = Math.sin(time * 5.4 + seed) * 0.5 + 0.5;
      rightArm.rotation.x = -0.16 - swing * 0.48;
      rightArm.rotation.z = 0.05;
      leftArm.rotation.x = -0.13;
      leftArm.rotation.z = 0.055;
      head.rotation.x += 0.08;
      break;
    }
    case "stoke": {
      const push = Math.sin(time * 3.3 + seed);
      rightArm.rotation.x = -0.22 - push * 0.12;
      leftArm.rotation.x = -0.15 - push * 0.08;
      rightArm.rotation.z = -0.06;
      leftArm.rotation.z = 0.06;
      head.rotation.x += 0.05;
      break;
    }
    case "arrange": {
      const push = Math.sin(time * 2.1 + seed);
      rightArm.rotation.x = -0.3 - push * 0.08;
      leftArm.rotation.x = -0.13 + push * 0.04;
      rightArm.rotation.z = -0.06;
      leftArm.rotation.z = 0.08;
      head.rotation.x += 0.15;
      break;
    }
    case "sort":
    case "weigh": {
      const push = Math.sin(time * 2.6 + seed);
      rightArm.rotation.x = -0.26 + push * 0.07;
      leftArm.rotation.x = -0.12 - push * 0.04;
      rightArm.rotation.z = -0.07;
      leftArm.rotation.z = 0.07;
      head.rotation.x += 0.14;
      break;
    }
    case "write": {
      rightArm.rotation.x = -0.42 + Math.sin(time * 4.8 + seed) * 0.04;
      rightArm.rotation.z = -0.05;
      leftArm.rotation.x = -0.11;
      leftArm.rotation.z = 0.06;
      head.rotation.x += 0.16;
      break;
    }
    case "sweep": {
      rightArm.rotation.x = -0.2;
      rightArm.rotation.z = 0.16 + Math.sin(time * 2.4 + seed) * 0.12;
      leftArm.rotation.x = -0.11;
      leftArm.rotation.z = 0.05;
      head.rotation.x += 0.1;
      break;
    }
    case "serve":
    case "pour": {
      rightArm.rotation.x = -0.42 + Math.sin(t * 1.6) * 0.06;
      rightArm.rotation.z = 0.04;
      leftArm.rotation.x = -0.11;
      leftArm.rotation.z = 0.08;
      head.rotation.x += 0.08;
      break;
    }
    case "weave":
    case "sew": {
      const push = Math.sin(time * 3.7 + seed);
      rightArm.rotation.x = -0.22 + push * 0.05;
      rightArm.rotation.z = -0.1;
      leftArm.rotation.x = -0.26 - push * 0.05;
      leftArm.rotation.z = 0.1;
      head.rotation.x += 0.18;
      break;
    }
    case "sip": {
      rightArm.rotation.x = -0.58 + Math.sin(t * 0.8) * 0.04;
      rightArm.rotation.z = 0.03;
      leftArm.rotation.x = -0.12;
      head.rotation.x += 0.04 + Math.max(0, Math.sin(t * 0.8)) * 0.08;
      break;
    }
    case "polish": {
      rightArm.rotation.x = -0.3 + Math.sin(time * 3.1 + seed) * 0.06;
      rightArm.rotation.z = -0.06;
      leftArm.rotation.x = -0.12;
      leftArm.rotation.z = 0.06;
      head.rotation.x += 0.14;
      break;
    }
    case "fan": {
      rightArm.rotation.x = -0.26;
      rightArm.rotation.z = 0.16 + Math.sin(time * 4.1 + seed) * 0.12;
      leftArm.rotation.x = -0.12;
      head.rotation.x += 0.08;
      break;
    }
    case "story": {
      const sweep = Math.sin(time * 1.9 + seed);
      rightArm.rotation.x = -0.3 + sweep * 0.1;
      rightArm.rotation.z = 0.12 + sweep * 0.1;
      leftArm.rotation.x = -0.12;
      leftArm.rotation.z = 0.05;
      head.rotation.x += 0.05 + Math.sin(time * 2.4 + seed) * 0.04;
      break;
    }
    case "play": {
      const sway = Math.sin(time * 2.2 + seed);
      rightArm.rotation.x = -0.24 + sway * 0.05;
      rightArm.rotation.z = -0.08 - sway * 0.04;
      leftArm.rotation.x = -0.21 - sway * 0.04;
      leftArm.rotation.z = 0.1 + sway * 0.03;
      head.rotation.x += 0.06 + Math.sin(time * 1.2 + seed) * 0.035;
      break;
    }
    default:
      break;
  }
}

/**
 * 创建一个室内人物。
 * nodes: 安全站位/工位 [{x,z,face,work,dwell}]；走动人物按这些点巡一圈，
 * 到点停下做 work，停留 dwell（秒）或随机 dwellMin~dwellMax。
 * primary 人物不出巡，在自己的服务位站定做 work。
 */
export function indoorActor({
  model,
  name,
  role,
  primary = false,
  fixed = false,
  nodes,
  seed = 1,
  start = 0,
  speed = 0.52,
  y = 0.035,
  firstDelay = 1.2,
}) {
  const random = generator(seed * 7919 + 17);
  const spawn = nodes[start];
  const head = model.children[0];
  const headBaseY = head.position.y;
  model.position.set(spawn.x, y, spawn.z);
  if (Number.isFinite(spawn.face)) model.rotation.y = spawn.face;
  const actor = {
    model,
    name,
    role,
    primary,
    fixed,
    nodes,
    seed,
    speed,
    state: "work",
    index: start,
    targetIndex: start,
    moving: 0,
    stride: random() * TAU,
    timer: primary || fixed ? Infinity : firstDelay + random() * 2.2,
    direction: random() < 0.5 ? 1 : -1,
    activity: spawn.work ?? "idle",
    get x() {
      return model.position.x;
    },
    get z() {
      return model.position.z;
    },
    get walking() {
      return actor.state === "walk";
    },
    update(dt, time, talking = false) {
      const safeDt = Math.max(0, Math.min(0.1, dt));
      // 每帧都从固定的颈根高度起算。以前这里用 += 累加正弦，等效于把
      // “每帧的微小起伏”积分成了越来越高的头部漂移，二十帧后就悬空。
      head.position.y =
        headBaseY + (primary || fixed ? Math.sin(time * 1.5 + seed) * 0.006 : 0);
      if (primary || fixed) {
        actor.state = "work";
        actor.activity = nodes[actor.index].work ?? "idle";
        model.rotation.y = turnToward(
          model.rotation.y,
          nodes[actor.index].face ?? model.rotation.y,
          safeDt * 6,
        );
        pose(model, seed, time, actor.stride, 0);
        workGesture(model, actor.activity, time, seed);
        if (talking && actor.primary)
          model.children[0].rotation.x += Math.sin(time * 4.7) * 0.027;
        return;
      }
      if (actor.state === "walk") {
        const dest = nodes[actor.targetIndex];
        const dx = dest.x - model.position.x;
        const dz = dest.z - model.position.z;
        const remaining = Math.hypot(dx, dz);
        const step = speed * safeDt;
        if (remaining <= Math.max(0.015, step)) {
          model.position.x = dest.x;
          model.position.z = dest.z;
          actor.index = actor.targetIndex;
          actor.state = "work";
          actor.moving = 0;
          actor.timer = dwellOf(dest, random);
          actor.activity = dest.work ?? "idle";
        } else {
          model.position.x += (dx / remaining) * step;
          model.position.z += (dz / remaining) * step;
          actor.stride += step * 10;
          actor.moving = Math.min(1, actor.moving + safeDt * 6);
          model.rotation.y = turnToward(
            model.rotation.y,
            Math.atan2(dx, dz),
            safeDt * 8,
          );
        }
      } else {
        actor.moving = Math.max(0, actor.moving - safeDt * 7);
        actor.timer -= safeDt;
        const node = nodes[actor.index];
        if (Number.isFinite(node.face))
          model.rotation.y = turnToward(
            model.rotation.y,
            node.face,
            safeDt * 5,
          );
        if (actor.timer <= 0) {
          if (
            actor.index > 0 &&
            actor.index < nodes.length - 1 &&
            random() < 0.24
          )
            actor.direction *= -1;
          let next = actor.index + actor.direction;
          if (next < 0 || next >= nodes.length) {
            actor.direction *= -1;
            next = actor.index + actor.direction;
          }
          actor.targetIndex = next;
          actor.state = "walk";
          actor.activity = "前往下一处";
        }
      }
      actor.model.position.y = y;
      pose(model, seed, time, actor.stride, actor.moving);
      if (!actor.walking) {
        workGesture(model, actor.activity, time, seed);
      } else {
        const dest = nodes[actor.targetIndex];
        if (dest.hold) workGesture(model, dest.hold, time, seed);
      }
    },
  };
  // 初始摆好站位。
  actor.update(0, 0, false);
  return actor;
}

function dwellOf(node, random) {
  if (Number.isFinite(node.dwell)) return node.dwell;
  if (Number.isFinite(node.dwellMin) && Number.isFinite(node.dwellMax))
    return node.dwellMin + random() * (node.dwellMax - node.dwellMin);
  return 2.8 + random() * 4.6;
}

/** 给室内人物加一件拿在手上的小道具（例如茶盘/扫帚），attach 到身体组。 */
export function attachProp(model, prop, x, y, z) {
  prop.position.set(x, y, z);
  prop.visible = false;
  model.children[1].add(prop);
  return prop;
}
