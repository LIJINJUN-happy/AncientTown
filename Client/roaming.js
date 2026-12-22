// 镇民的随机漫游：只负责“下一步去哪、怎么转向”，不碰模型与存档。
// 每次歇够了就在家/摊位附近随机抽一个能走到的地点，走过去再歇，路线不复用。
const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);

export function angleDelta(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

export function turnToward(current, target, rate) {
  return current + angleDelta(target, current) * rate;
}

/** 检查一条直线（可选连带检查身后的牲畜长度）是否都在可行走区域。 */
export function clearWalkPath(
  pass,
  x,
  z,
  tx,
  tz,
  { pad = 0.14, trail = 0, tailPad = 0.12 } = {},
) {
  const dx = tx - x,
    dz = tz - z,
    distance = Math.hypot(dx, dz);
  if (distance < 1e-5) return false;
  const ux = dx / distance,
    uz = dz / distance;
  const steps = Math.max(1, Math.ceil(distance / 0.18));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      px = x + dx * t,
      pz = z + dz * t;
    if (!pass(px, pz, pad)) return false;
    if (trail > 0) {
      for (const back of [trail * 0.5, trail]) {
        if (!pass(px - ux * back, pz - uz * back, tailPad)) return false;
      }
    }
  }
  return true;
}

/**
 * 在 home 附近随机找落脚点。从该点出发后的第一段路也必须是通的。
 * trail 是领路人身后的家畜长度，牵牛/赶驴时会把身后的身位也校验进去。
 */
export function createRoamer({
  homeX,
  homeZ,
  radius,
  speed,
  pad = 0.14,
  trail = 0,
  tailPad = 0.12,
  restMin = 1.2,
  restMax = 5,
  startRadius = 1.25,
  heading = null,
  turnRate = 1.8,
  forwardMinDot = -0.15,
  pass = () => true,
  random = Math.random,
}) {
  const roamer = {
    homeX,
    homeZ,
    radius,
    speed,
    pad,
    trail,
    tailPad,
    restMin,
    restMax,
    turnRate,
    forwardMinDot,
    x: homeX,
    z: homeZ,
    heading: heading ?? random() * TAU,
    target: null,
    targetHeading: heading ?? 0,
    mode: "rest",
    timer: between(random, 0.15, Math.min(1.3, restMax)),
    moving: 0,
    stride: random() * TAU,
  };
  // 起点也随机，不在同一个 reload 永远站同一个门口。
  for (let attempt = 0; attempt < 24; attempt++) {
    const a = random() * TAU,
      r = Math.sqrt(random()) * Math.min(startRadius, radius * 0.5);
    const tx = homeX + Math.sin(a) * r,
      tz = homeZ + Math.cos(a) * r;
    if (!passFootprint(pass, tx, tz, roamer.heading, trail, pad, tailPad))
      continue;
    roamer.x = tx;
    roamer.z = tz;
    break;
  }
  return roamer;
}

function passFootprint(pass, x, z, heading, trail, pad, tailPad) {
  if (!pass(x, z, pad)) return false;
  if (trail > 0) {
    const bx = x - Math.sin(heading) * trail,
      bz = z - Math.cos(heading) * trail;
    if (!pass(bx, bz, tailPad)) return false;
  }
  return true;
}

export function pickRoamTarget(
  roamer,
  pass,
  random = Math.random,
  { minDot = -1 } = {},
) {
  for (const scale of [1, 0.55]) {
    for (let attempt = 0; attempt < 34; attempt++) {
      const a = random() * TAU;
      const r = Math.sqrt(random()) * roamer.radius * scale;
      const tx = roamer.homeX + Math.sin(a) * r,
        tz = roamer.homeZ + Math.cos(a) * r;
      const dx = tx - roamer.x,
        dz = tz - roamer.z,
        distance = Math.hypot(dx, dz);
      if (distance < 0.8) continue;
      if (
        minDot > -1 &&
        (dx * Math.sin(roamer.heading) + dz * Math.cos(roamer.heading)) /
          distance <
          minDot
      )
        continue;
      if (
        !clearWalkPath(pass, roamer.x, roamer.z, tx, tz, {
          pad: roamer.pad,
          trail: roamer.trail,
          tailPad: roamer.tailPad,
        })
      )
        continue;
      return { x: tx, z: tz };
    }
  }
  return null;
}

/** 把一只游荡者送到家附近的随机空地，并让它随后重新选路。 */
export function scatterRoamer(roamer, pass, random = Math.random) {
  for (let attempt = 0; attempt < 28; attempt++) {
    const a = random() * TAU,
      r = Math.sqrt(random()) * Math.min(1.6, roamer.radius * 0.5);
    const tx = roamer.homeX + Math.sin(a) * r,
      tz = roamer.homeZ + Math.cos(a) * r;
    const heading = random() * TAU;
    if (
      !passFootprint(
        pass,
        tx,
        tz,
        heading,
        roamer.trail,
        roamer.pad,
        roamer.tailPad,
      )
    )
      continue;
    roamer.x = tx;
    roamer.z = tz;
    roamer.heading = heading;
    break;
  }
  roamer.target = null;
  roamer.mode = "rest";
  roamer.timer = between(random, 0.25, 1.3);
  roamer.moving = 0;
  roamer.stride = random() * TAU;
  return roamer;
}

export function stepRoamer(roamer, dt, pass, random = Math.random) {
  const step = Math.max(0, Math.min(0.1, dt));
  if (roamer.mode === "rest") {
    roamer.moving += (0 - roamer.moving) * Math.min(1, step * 6);
    roamer.timer -= step;
    if (roamer.timer <= 0) {
      const target = pickRoamTarget(roamer, pass, random);
      if (target) {
        roamer.target = target;
        roamer.targetHeading = Math.atan2(
          target.x - roamer.x,
          target.z - roamer.z,
        );
        roamer.mode = "turn";
      } else roamer.timer = between(random, 0.4, 1.2);
    }
    return;
  }
  if (roamer.mode === "turn") {
    roamer.moving += (0 - roamer.moving) * Math.min(1, step * 8);
    roamer.heading = turnToward(
      roamer.heading,
      roamer.targetHeading,
      1 - Math.exp(-step * 5.7),
    );
    if (Math.abs(angleDelta(roamer.targetHeading, roamer.heading)) < 0.045) {
      roamer.heading = roamer.targetHeading;
      roamer.mode = "walk";
    }
    return;
  }
  const dx = roamer.target.x - roamer.x,
    dz = roamer.target.z - roamer.z,
    left = Math.hypot(dx, dz);
  if (left < 0.055) {
    roamer.mode = "rest";
    roamer.target = null;
    roamer.timer = between(random, roamer.restMin, roamer.restMax);
    return;
  }
  const stepLength = Math.min(left, roamer.speed * step);
  const nx = roamer.x + (dx / left) * stepLength,
    nz = roamer.z + (dz / left) * stepLength;
  if (!pass(nx, nz, roamer.pad)) {
    roamer.mode = "rest";
    roamer.target = null;
    roamer.timer = between(random, 0.35, 1.2);
    return;
  }
  roamer.x = nx;
  roamer.z = nz;
  roamer.heading = turnToward(
    roamer.heading,
    Math.atan2(dx, dz),
    1 - Math.exp(-step * 8),
  );
  roamer.stride += stepLength * 10;
  roamer.moving += (1 - roamer.moving) * Math.min(1, step * 5);
}

/**
 * 朝目标“开着走”的一步：只能一边前进一边转，角速度有上限，越偏越慢。
 * 返回 arrived/blocked/moving，供队伍与带路马匹使用；绝不会原地旋转。
 */
export function steerToward(
  roamer,
  tx,
  tz,
  dt,
  pass,
  { turnRate = roamer.turnRate ?? 1.8, pad = roamer.pad } = {},
) {
  const step = Math.max(0, Math.min(0.1, dt));
  const dx = tx - roamer.x,
    dz = tz - roamer.z,
    left = Math.hypot(dx, dz);
  if (left < 0.06) {
    roamer.moving += (0 - roamer.moving) * Math.min(1, step * 6);
    return "arrived";
  }
  const desired = Math.atan2(dx, dz);
  const diff = angleDelta(desired, roamer.heading);
  const previousHeading = roamer.heading;
  roamer.heading =
    previousHeading +
    Math.sign(diff) * Math.min(Math.abs(diff), turnRate * step);
  const error = Math.abs(angleDelta(desired, roamer.heading));
  const slow = Math.max(0.16, Math.cos(Math.min(error, Math.PI / 2)));
  const stepLength = Math.min(left, roamer.speed * slow * step);
  const nx = roamer.x + Math.sin(roamer.heading) * stepLength,
    nz = roamer.z + Math.cos(roamer.heading) * stepLength;
  if (!pass(nx, nz, pad)) {
    // 没走成就不留下原地摆头的半帧。
    roamer.heading = previousHeading;
    roamer.moving += (0 - roamer.moving) * Math.min(1, step * 6);
    return "blocked";
  }
  roamer.x = nx;
  roamer.z = nz;
  roamer.stride += stepLength * 10;
  roamer.moving += (1 - roamer.moving) * Math.min(1, step * 5);
  return "moving";
}

/**
 * 带牲畜的领路人与骑手用的随机漫游。没有原地 turn 状态：
 * 选到目标后直接弧线转过去，且优先选身前方向的目标，避免无意义的 180° 调头。
 */
export function stepSteerRoamer(roamer, dt, pass, random = Math.random) {
  const step = Math.max(0, Math.min(0.1, dt));
  if (roamer.mode === "rest") {
    roamer.moving += (0 - roamer.moving) * Math.min(1, step * 6);
    roamer.timer -= step;
    if (roamer.timer <= 0) {
      let target = pickRoamTarget(roamer, pass, random, {
        minDot: roamer.forwardMinDot,
      });
      if (!target) target = pickRoamTarget(roamer, pass, random);
      if (target) {
        roamer.target = target;
        roamer.mode = "walk";
      } else roamer.timer = between(random, 0.4, 1.2);
    }
    return;
  }
  if (!roamer.target) {
    roamer.mode = "rest";
    roamer.timer = between(random, 0.2, 0.8);
    return;
  }
  const result = steerToward(
    roamer,
    roamer.target.x,
    roamer.target.z,
    step,
    pass,
    { turnRate: roamer.turnRate },
  );
  if (result !== "moving") {
    roamer.mode = "rest";
    roamer.target = null;
    roamer.timer =
      result === "blocked"
        ? between(random, 0.2, 0.7)
        : between(random, roamer.restMin, roamer.restMax);
  }
}
