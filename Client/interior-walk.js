import * as T from "three";
import { layouts } from "./interior-layout.js";
import { pose } from "./villagers.js";

// 内景步行层：地板边界、家具碰撞、路径、近身互动与上下楼都只依赖场景几何。
// 不读写存档，也不改外景移动地图；所有 47 间共用一套逻辑。
export const INTERIOR_WALK_RADIUS = 0.24;
export const INTERIOR_TALK_RANGE = 1.72;
// 内景演员为了微缩景深都比外景放大了（0.80–0.96）；主角进内景也按同一量级
// 显示。traveller() 外景的 0.58 直接带进来会只有掌柜的三分之二高。
export const INTERIOR_HERO_SCALE = 0.9;
const CELL = 0.22;
const WALK_SPEED = 2.25;
const RUN_SPEED = 3.8;
const MAX_STEP = 0.06;
const EXIT_RANGE = 0.95;
const STAIR_RANGE = 1.05;

const PLAN_DEPTH = {
  庭院: 3.35,
  水榭: 3.35,
  楼座: 2.65,
  戏台: 2.65,
};
const planDepth = (name) => PLAN_DEPTH[name] ?? 2.1;

// 倚翠楼是唯一的多层内景。A 梯连通一层/二层，B 梯连通二层/三层。
// x/z 是楼梯在房间里的中心，ax/az 是上楼前站定的落点。
const STAIR_PLANS = {
  qinglanQinglou: [
    {
      id: "stair-a",
      target: "qinglanQinglou2",
      targetLabel: "二层观舞",
      direction: "up",
      x: 6.02,
      z: 3.84,
      ax: 4.08,
      az: 3.84,
    },
  ],
  qinglanQinglou2: [
    {
      id: "stair-a",
      target: "qinglanQinglou",
      targetLabel: "一层听曲",
      direction: "down",
      x: 6.02,
      z: 3.84,
      ax: 4.08,
      az: 3.84,
    },
    {
      id: "stair-b",
      target: "qinglanQinglou3",
      targetLabel: "三层琴室",
      direction: "up",
      x: 6.02,
      z: 1.96,
      ax: 4.08,
      az: 1.96,
    },
  ],
  qinglanQinglou3: [
    {
      id: "stair-b",
      target: "qinglanQinglou2",
      targetLabel: "二层观舞",
      direction: "down",
      x: 6.02,
      z: 1.96,
      ax: 4.08,
      az: 1.96,
    },
  ],
};

export function interiorStairs(id) {
  return STAIR_PLANS[id] ?? [];
}

export function interiorDoorX(id) {
  const { name, index } = layouts[id];
  return name === "礼堂" ? 0 : ((index % 3) - 1) * 3;
}

// 主厅是 15.5×10.8 的地板；除铺面外，fitInterior 还会把楼梯/货架所在的
// 侧厢向左扩出 depth。边界比实际几何留出一圈身位，真正的家具由碰撞盒阻挡。
export function interiorWalkBounds(id) {
  const { name } = layouts[id];
  return {
    minX: name === "铺面" ? -7.48 : -7.65 - planDepth(name) + 0.2,
    maxX: 7.12,
    minZ: -4.72,
    maxZ: 4.66,
  };
}

function addBox(parent, color, w, h, d, x, y, z, rot = null) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }),
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  if (rot) mesh.rotation.set(...rot);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 木楼梯是真正的场景物件：从房间地面往右上方升起，并进入自动碰撞。
function addStaircase(scene, plan) {
  const name = "室内楼梯 · " + plan.id;
  if (scene.getObjectByName(name)) return;
  const group = new T.Group();
  group.name = name;
  group.userData.interiorStair = plan.id;
  const wood = 0x765237,
    light = 0xc69459,
    dark = 0x3f2b21;
  const steps = 7,
    run = 0.24,
    rise = 0.18,
    width = 1.02,
    startX = plan.x - (steps * run) / 2;
  for (let i = 0; i < steps; i++) {
    addBox(
      group,
      i % 2 ? light : wood,
      run + 0.012,
      (i + 1) * rise,
      width,
      startX + (i + 0.5) * run,
      ((i + 1) * rise) / 2,
      plan.z,
    );
    addBox(
      group,
      light,
      run + 0.018,
      0.025,
      width + 0.02,
      startX + (i + 0.5) * run,
      (i + 1) * rise + 0.012,
      plan.z,
    );
  }
  const topX = startX + steps * run + 0.17;
  addBox(group, wood, 0.46, steps * rise, width, topX, (steps * rise) / 2, plan.z);
  for (const side of [-1, 1]) {
    addBox(
      group,
      dark,
      0.085,
      1.1,
      0.085,
      startX - 0.05,
      0.55,
      plan.z + side * (width / 2 + 0.02),
    );
    addBox(
      group,
      dark,
      0.085,
      1.55,
      0.085,
      topX + 0.15,
      0.775,
      plan.z + side * (width / 2 + 0.02),
    );
    addBox(
      group,
      light,
      1.96,
      0.09,
      0.085,
      (startX + topX + 0.15) / 2,
      1.28,
      plan.z + side * (width / 2 + 0.02),
      [0, 0, 0.65],
    );
    addBox(
      group,
      light,
      0.12,
      0.12,
      0.12,
      startX - 0.05,
      1.14,
      plan.z + side * (width / 2 + 0.02),
    );
    addBox(
      group,
      light,
      0.12,
      0.12,
      0.12,
      topX + 0.15,
      1.6,
      plan.z + side * (width / 2 + 0.02),
    );
  }
  scene.add(group);
}

/**
 * 从已生成的内景几何提取家具碰撞盒。只跳过地面/地毯/挂饰和演员模型，
 * 保留柜台、桌凳、货架、台阶等真正挡人的体块。
 */
export function interiorObstacles(scene, actors, bounds) {
  scene.updateMatrixWorld(true);
  const skip = new Set();
  for (const actor of actors) actor.model.traverse((o) => skip.add(o));
  const rects = [];
  const box = new T.Box3(),
    matrix = new T.Matrix4(),
    instance = new T.Matrix4();
  const visit = (b) => {
    if (b.max.y <= 0.24 || b.min.y >= 1.15) return;
    if (
      b.max.x <= bounds.minX ||
      b.min.x >= bounds.maxX ||
      b.max.z <= bounds.minZ ||
      b.min.z >= bounds.maxZ
    )
      return;
    rects.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
  };
  scene.traverse((object) => {
    if (!object.isMesh || skip.has(object) || object.visible === false) return;
    const geometry = object.geometry;
    if (!geometry?.attributes?.position) return;
    geometry.computeBoundingBox();
    if (!geometry.boundingBox) return;
    if (object.isInstancedMesh) {
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, instance);
        matrix.multiplyMatrices(object.matrixWorld, instance);
        box.copy(geometry.boundingBox).applyMatrix4(matrix);
        visit(box);
      }
    } else {
      box.copy(geometry.boundingBox).applyMatrix4(object.matrixWorld);
      visit(box);
    }
  });
  return rects;
}

const KEY_DIRECTIONS = new Map([
  ["KeyW", "up"],
  ["ArrowUp", "up"],
  ["KeyS", "down"],
  ["ArrowDown", "down"],
  ["KeyA", "left"],
  ["ArrowLeft", "left"],
  ["KeyD", "right"],
  ["ArrowRight", "right"],
]);

function turnToward(current, target, rate) {
  const diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * rate;
}

/**
 * 创建一间的步行控制器。entry 是 buildXInterior() 的返回值，
 * rooms 用于给上下楼的目标生成中文提示；onTalk/onStairs/onExit 是页面回调。
 */
export function createInteriorWalk(id, entry, options = {}) {
  const rooms = options.rooms ?? {};
  const scene = entry.scene;
  const actors = entry.actors ?? [];
  const stairDefs = interiorStairs(id).map((plan) => ({ ...plan }));
  for (const stair of stairDefs) addStaircase(scene, stair);
  const bounds = interiorWalkBounds(id);
  const radius = INTERIOR_WALK_RADIUS;
  const rects = interiorObstacles(scene, actors, bounds);
  const cols = Math.ceil((bounds.maxX - bounds.minX) / CELL);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / CELL);
  const walkable = new Uint8Array(cols * rows);
  const xAt = (i) => bounds.minX + (i + 0.5) * CELL;
  const zAt = (j) => bounds.minZ + (j + 0.5) * CELL;

  function canStand(x, z, r = radius) {
    if (
      x < bounds.minX + r ||
      x > bounds.maxX - r ||
      z < bounds.minZ + r ||
      z > bounds.maxZ - r
    )
      return false;
    for (const q of rects) {
      const nx = Math.max(q.minX, Math.min(x, q.maxX));
      const nz = Math.max(q.minZ, Math.min(z, q.maxZ));
      const dx = x - nx,
        dz = z - nz;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  }

  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      walkable[j * cols + i] = canStand(xAt(i), zAt(j)) ? 1 : 0;

  function nearestCell(x, z, onlyWalkable = true) {
    let best = -1,
      bestDistance = Infinity;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const index = j * cols + i;
        if (onlyWalkable && !walkable[index]) continue;
        const dx = xAt(i) - x,
          dz = zAt(j) - z;
        const distance = dx * dx + dz * dz;
        if (distance < bestDistance) {
          best = index;
          bestDistance = distance;
        }
      }
    return best;
  }

  function component(start) {
    const parent = new Int32Array(cols * rows).fill(-1);
    if (start < 0 || !walkable[start]) return parent;
    parent[start] = start;
    const queue = [start];
    for (let head = 0; head < queue.length; head++) {
      const at = queue[head];
      const i = at % cols,
        j = Math.floor(at / cols);
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          const ni = i + di,
            nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
          const next = nj * cols + ni;
          if (parent[next] !== -1 || !walkable[next]) continue;
          if (
            di &&
            dj &&
            (!walkable[j * cols + ni] || !walkable[nj * cols + i])
          )
            continue;
          parent[next] = at;
          queue.push(next);
        }
    }
    return parent;
  }

  function hasLine(ax, az, bx, bz) {
    const dx = bx - ax,
      dz = bz - az,
      distance = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(distance / MAX_STEP));
    for (let i = 0; i <= steps; i++)
      if (!canStand(ax + (dx * i) / steps, az + (dz * i) / steps))
        return false;
    return true;
  }

  function simplify(points, ax, az) {
    if (!points.length) return [];
    const out = [];
    let fromX = ax,
      fromZ = az,
      i = 0;
    while (i < points.length) {
      let j = points.length - 1;
      while (j > i && !hasLine(fromX, fromZ, points[j][0], points[j][1])) j--;
      out.push(points[j]);
      fromX = points[j][0];
      fromZ = points[j][1];
      i = j + 1;
    }
    return out;
  }

  function pointsFrom(parent, start, goal) {
    const cells = [];
    for (let at = goal; at !== start; at = parent[at]) {
      if (at < 0) return null;
      cells.push(at);
    }
    cells.push(start);
    cells.reverse();
    return cells.map((cell) => [xAt(cell % cols), zAt(Math.floor(cell / cols))]);
  }

  function routeNearest(x, z, maxDistance = Infinity) {
    const start = nearestCell(walk.x, walk.z);
    if (start < 0) return null;
    const parent = component(start);
    let goal = -1,
      bestDistance = maxDistance === Infinity ? Infinity : maxDistance * maxDistance;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const at = j * cols + i;
        if (parent[at] === -1) continue;
        const dx = xAt(i) - x,
          dz = zAt(j) - z;
        const distance = dx * dx + dz * dz;
        if (distance < bestDistance) {
          bestDistance = distance;
          goal = at;
        }
      }
    if (goal < 0) return null;
    const points = pointsFrom(parent, start, goal);
    if (!points) return null;
    if (points.length === 1 && Math.hypot(walk.x - points[0][0], walk.z - points[0][1]) < MAX_STEP)
      return [];
    return simplify(points.slice(1), walk.x, walk.z);
  }

  const walk = {
    id,
    scene,
    actors,
    bounds,
    rects,
    stairs: stairDefs,
    hero: null,
    x: 0,
    z: 4,
    angle: 0,
    stride: 0,
    moving: 0,
    path: [],
    held: new Set(),
    onArrive: null,
    onTalk: options.onTalk,
    onStairs: options.onStairs,
    onExit: options.onExit,
    canStand,
    nearestCell,
    component,
    routeNearest,
    walkable,
    cols,
    rows,
  };

  // 把每段楼梯前的站位收进最近的可行走格，保证提示点和点击路径一致。
  for (const stair of stairDefs) {
    const cell = nearestCell(stair.ax, stair.az);
    stair.ax = xAt(cell % cols);
    stair.az = zAt(Math.floor(cell / cols));
    const targetName =
      stair.targetLabel || rooms[stair.target]?.name?.split("·").pop().trim();
    stair.label = (stair.direction === "up" ? "上楼" : "下楼") +
      (targetName ? " · " + targetName : "");
  }
  const doorX = interiorDoorX(id);
  const entranceCell = nearestCell(doorX, 4.05);
  walk.entrance = {
    x: xAt(entranceCell % cols),
    z: zAt(Math.floor(entranceCell / cols)),
  };
  walk.exit = { ...walk.entrance };

  walk.attachHero = (hero) => {
    if (walk.hero?.parent) walk.hero.parent.remove(walk.hero);
    walk.hero = hero;
    if (!hero) return;
    scene.add(hero);
    hero.scale.setScalar(INTERIOR_HERO_SCALE);
    hero.position.set(walk.x, 0.025, walk.z);
    hero.rotation.y = walk.angle;
    pose(hero, 6, 0, 0, 0);
  };
  walk.detachHero = () => {
    if (walk.hero?.parent) walk.hero.parent.remove(walk.hero);
    walk.hero = null;
  };
  walk.halt = () => {
    walk.path = [];
    walk.onArrive = null;
    walk.held.clear();
  };
  walk.enter = (fromId = null) => {
    const backStair = fromId
      ? stairDefs.find((stair) => stair.target === fromId)
      : null;
    const point = backStair ?? walk.entrance;
    walk.x = point.ax ?? point.x;
    walk.z = point.az ?? point.z;
    walk.angle = 0;
    walk.stride = 0;
    walk.moving = 0;
    walk.halt();
    if (walk.hero) {
      walk.hero.position.set(walk.x, 0.025, walk.z);
      walk.hero.rotation.y = walk.angle;
      pose(walk.hero, 6, 0, 0, 0);
    }
  };
  walk.goToPoint = (x, z) => {
    const route = routeNearest(x, z);
    if (!route) return false;
    walk.path = route;
    walk.onArrive = null;
    return true;
  };
  walk.goToActor = (index) => {
    const actor = actors[index];
    if (!actor) return false;
    if (
      Math.hypot(actor.model.position.x - walk.x, actor.model.position.z - walk.z) <=
      INTERIOR_TALK_RANGE
    ) {
      walk.onTalk?.(index);
      return true;
    }
    const route = routeNearest(
      actor.model.position.x,
      actor.model.position.z,
      INTERIOR_TALK_RANGE - 0.1,
    );
    if (!route) return false;
    walk.path = route;
    walk.onArrive = () => walk.onTalk?.(index);
    return true;
  };
  walk.moveVector = (dx, dz) => {
    const distance = Math.hypot(dx, dz);
    if (!distance) return 0;
    const steps = Math.max(1, Math.ceil(distance / MAX_STEP));
    const sx = dx / steps,
      sz = dz / steps;
    let moved = 0;
    for (let i = 0; i < steps; i++) {
      let step = 0;
      if (canStand(walk.x + sx, walk.z)) {
        walk.x += sx;
        step += Math.abs(sx);
      }
      if (canStand(walk.x, walk.z + sz)) {
        walk.z += sz;
        step += Math.abs(sz);
      }
      moved += step;
    }
    return moved;
  };
  walk.getPrompt = (allow = true) => {
    if (!allow) return null;
    let best = null;
    const consider = (kind, score, label, extra = {}) => {
      if (score > 1) return;
      if (!best || score < best.score) best = { kind, score, label, ...extra };
    };
    for (const [index, actor] of actors.entries()) {
      const distance = Math.hypot(
        actor.model.position.x - walk.x,
        actor.model.position.z - walk.z,
      );
      consider(
        "talk",
        distance / INTERIOR_TALK_RANGE,
        "与" + actor.name + "交谈",
        { index },
      );
    }
    for (const stair of stairDefs) {
      const distance = Math.hypot(stair.ax - walk.x, stair.az - walk.z);
      consider("stairs", distance / STAIR_RANGE, stair.label, {
        target: stair.target,
      });
    }
    const exitDistance = Math.hypot(walk.exit.x - walk.x, walk.exit.z - walk.z);
    consider("exit", exitDistance / EXIT_RANGE, "走出门外");
    return best;
  };
  walk.interact = () => {
    const prompt = walk.getPrompt();
    if (!prompt) return false;
    if (prompt.kind === "talk") walk.onTalk?.(prompt.index);
    else if (prompt.kind === "stairs") walk.onStairs?.(prompt.target);
    else walk.onExit?.();
    return true;
  };
  walk.keydown = (e) => {
    if (!KEY_DIRECTIONS.has(e.code) && e.code !== "ShiftLeft" && e.code !== "ShiftRight")
      return false;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    walk.held.add(e.code);
    if (KEY_DIRECTIONS.has(e.code)) walk.haltPath?.();
    return true;
  };
  walk.keyup = (e) => walk.held.delete(e.code);
  walk._clearHeld = () => walk.held.clear();
  walk.haltPath = () => {
    walk.path = [];
    walk.onArrive = null;
  };
  walk.update = (dt, time, camera, active = true) => {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    let moved = 0;
    if (active) {
      const right =
        Number(walk.held.has("KeyD") || walk.held.has("ArrowRight")) -
        Number(walk.held.has("KeyA") || walk.held.has("ArrowLeft"));
      const up =
        Number(walk.held.has("KeyW") || walk.held.has("ArrowUp")) -
        Number(walk.held.has("KeyS") || walk.held.has("ArrowDown"));
      if (right || up) {
        walk.haltPath();
        const direction = new T.Vector3();
        camera.getWorldDirection(direction);
        let dx = direction.x,
          dz = direction.z;
        const length = Math.hypot(dx, dz) || 1;
        dx /= length;
        dz /= length;
        const mx = -dz * right + dx * up;
        const mz = dx * right + dz * up;
        const norm = Math.hypot(mx, mz) || 1;
        const speed =
          walk.held.has("ShiftLeft") || walk.held.has("ShiftRight")
            ? RUN_SPEED
            : WALK_SPEED;
        moved = walk.moveVector(
          (mx / norm) * speed * safeDt,
          (mz / norm) * speed * safeDt,
        );
        if (moved > 0.0001) walk.angle = Math.atan2(mx, mz);
      } else if (walk.path.length) {
        const [tx, tz] = walk.path[0];
        const dx = tx - walk.x,
          dz = tz - walk.z,
          distance = Math.hypot(dx, dz);
        if (distance < 0.035) {
          walk.path.shift();
        } else {
          const step = Math.min(distance, WALK_SPEED * safeDt);
          moved = walk.moveVector((dx / distance) * step, (dz / distance) * step);
          walk.angle = turnToward(
            walk.angle,
            Math.atan2(dx, dz),
            1 - Math.exp(-safeDt * 10),
          );
          if (moved < 0.0001) walk.haltPath();
          else if (Math.hypot(tx - walk.x, tz - walk.z) < 0.035) walk.path.shift();
        }
      }
    }
    const arrived = !walk.path.length ? walk.onArrive : null;
    if (arrived) {
      walk.onArrive = null;
      arrived();
    }
    if (walk.hero) {
      walk.stride += moved * 8;
      walk.moving += ((moved > 0.0001 ? 1 : 0) - walk.moving) * Math.min(1, safeDt * 7);
      walk.hero.position.set(walk.x, 0.025, walk.z);
      walk.hero.rotation.y = walk.angle;
      pose(walk.hero, 6, time, walk.stride, walk.moving);
    }
    return moved;
  };
  return walk;
}
