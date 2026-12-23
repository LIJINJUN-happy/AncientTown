import * as T from "three";
import { exponentialWait, isDaylightHour } from "./wildlife-schedule.js";

// 树上的小住客：松鼠只在春夏露面，啄木鸟则是白天偶尔来访的稀客。
// 两者都站在 grove 实际生成的树旁，并随树冠缩放调整位置，不写碰撞也不动存档。
const TAU = Math.PI * 2;
const between = (random, min, max) => min + random() * (max - min);

const unitSphere = new T.SphereGeometry(1, 9, 7);
const unitCone = new T.ConeGeometry(1, 1, 7);
const materials = new Map();

function material(color) {
  let m = materials.get(color);
  if (!m) {
    m = new T.MeshStandardMaterial({
      color,
      roughness: 0.95,
      flatShading: true,
    });
    materials.set(color, m);
  }
  return m;
}

function add(parent, geometry, color, position, scale, rotation = null) {
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

// 四棵镇内老树，取自 garden.js 的手植树坐标；运行时仍会按实际树冠位置贴靠。
export const SQUIRREL_TREE_TARGETS = [
  {
    id: "xinghua-old",
    x: -10.25,
    z: 9.05,
    side: -0.18,
    height: 0.54,
    turn: -0.24,
  },
  { id: "east-garden", x: 11, z: 10, side: 0.17, height: 0.57, turn: 0.28 },
  { id: "northwest", x: -14, z: -2, side: 0.16, height: 0.52, turn: 0.22 },
  { id: "northeast", x: 12.2, z: -1.2, side: -0.17, height: 0.6, turn: -0.3 },
];

export const SQUIRREL_SCALE = 0.58;
// 啄木鸟的等待是只在白天推进的指数分布，平均 5 分钟现实时间才来一次。
export const WOODPECKER_MEAN = 300;
export const isSquirrelSeason = (look) =>
  look?.seasonIndex === 0 || look?.seasonIndex === 1;

function createSquirrel(variant = 0) {
  const palette = [
    {
      coat: "#b77548",
      belly: "#f2d4a4",
      dark: "#513522",
      tail: "#9e5630",
      tip: "#d79a5c",
    },
    {
      coat: "#8d7a66",
      belly: "#eee0c7",
      dark: "#45392f",
      tail: "#766553",
      tip: "#b8a48b",
    },
  ][variant % 2];
  const root = new T.Group();
  root.scale.setScalar(SQUIRREL_SCALE);

  for (const side of [-1, 1]) {
    add(
      root,
      unitSphere,
      palette.dark,
      [side * 0.062, 0.045, 0.05],
      [0.04, 0.034, 0.075],
    );
  }
  const body = new T.Group();
  root.add(body);
  add(body, unitSphere, palette.coat, [0, 0.25, 0], [0.102, 0.138, 0.13]);
  add(body, unitSphere, palette.belly, [0, 0.235, 0.07], [0.07, 0.103, 0.07]);
  for (const side of [-1, 1]) {
    add(
      body,
      unitSphere,
      palette.dark,
      [side * 0.086, 0.275, 0.075],
      [0.032, 0.065, 0.035],
    );
  }

  const head = new T.Group();
  head.position.set(0, 0.405, 0.1);
  body.add(head);
  add(head, unitSphere, palette.coat, [0, 0, 0], [0.082, 0.08, 0.084]);
  add(
    head,
    unitSphere,
    palette.belly,
    [0, -0.022, 0.061],
    [0.046, 0.038, 0.052],
  );
  add(head, unitSphere, palette.dark, [0, -0.008, 0.106], [0.02, 0.019, 0.022]);
  for (const side of [-1, 1]) {
    add(
      head,
      unitSphere,
      palette.dark,
      [side * 0.037, 0.025, 0.069],
      [0.013, 0.015, 0.013],
    );
    add(
      head,
      unitCone,
      palette.coat,
      [side * 0.048, 0.077, 0.006],
      [0.026, 0.072, 0.026],
    );
    add(
      head,
      unitCone,
      palette.belly,
      [side * 0.048, 0.076, 0.014],
      [0.013, 0.045, 0.013],
    );
  }

  const tail = new T.Group();
  tail.position.set(0, 0.23, -0.1);
  body.add(tail);
  add(tail, unitSphere, palette.tail, [0, 0.07, -0.035], [0.075, 0.13, 0.065]);
  add(tail, unitSphere, palette.tail, [0, 0.23, -0.075], [0.112, 0.18, 0.083]);
  add(tail, unitSphere, palette.tip, [0, 0.385, -0.024], [0.085, 0.135, 0.07]);
  add(tail, unitSphere, palette.tip, [0, 0.475, 0.047], [0.054, 0.082, 0.045]);

  root.userData.parts = { body, head, tail };
  root.userData.kind = "squirrel";
  return root;
}

function createWoodpecker() {
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  const dark = "#29332f",
    wing = "#35443b",
    cream = "#eee0bf",
    red = "#b93a2f",
    beak = "#4a3b30";

  add(body, unitSphere, dark, [0, 0.235, 0], [0.085, 0.19, 0.09]);
  add(body, unitSphere, cream, [0, 0.215, 0.047], [0.063, 0.152, 0.058]);
  for (const side of [-1, 1]) {
    add(
      body,
      unitSphere,
      wing,
      [side * 0.067, 0.25, -0.004],
      [0.032, 0.142, 0.075],
    );
    for (const [y, z, sy, sz] of [
      [0.315, -0.012, 0.042, 0.041],
      [0.235, 0.002, 0.034, 0.044],
      [0.16, -0.018, 0.03, 0.04],
    ])
      add(body, unitSphere, cream, [side * 0.087, y, z], [0.013, sy, sz]);
  }
  add(body, unitSphere, dark, [0, 0.066, -0.06], [0.047, 0.115, 0.035]);
  add(body, unitSphere, cream, [0, 0.04, -0.058], [0.032, 0.025, 0.03]);

  const head = new T.Group();
  head.position.set(0, 0.395, 0);
  body.add(head);
  add(head, unitSphere, dark, [0, 0.026, 0], [0.076, 0.073, 0.08]);
  add(head, unitSphere, cream, [0, 0.014, 0.054], [0.052, 0.048, 0.035]);
  add(head, unitSphere, red, [0, 0.086, -0.008], [0.055, 0.052, 0.067]);
  add(
    head,
    unitCone,
    red,
    [0, 0.127, -0.04],
    [0.022, 0.085, 0.023],
    [-0.44, 0, 0],
  );
  add(
    head,
    unitCone,
    beak,
    [0, 0.018, 0.127],
    [0.029, 0.14, 0.03],
    [Math.PI / 2, 0, 0],
  );
  for (const side of [-1, 1]) {
    add(
      head,
      unitSphere,
      "#171c19",
      [side * 0.05, 0.042, 0.054],
      [0.014, 0.015, 0.013],
    );
    add(
      head,
      unitSphere,
      cream,
      [side * 0.064, 0.018, -0.006],
      [0.014, 0.037, 0.04],
    );
  }
  root.userData.parts = { body, head };
  root.userData.kind = "woodpecker";
  return root;
}

function nearestTree(trees, target) {
  let best = null,
    bestDistance = 1.1;
  for (const tree of trees) {
    const m = tree?.m;
    if (!m?.position) continue;
    const distance = Math.hypot(
      m.position.x - target.x,
      m.position.z - target.z,
    );
    if (distance < bestDistance) {
      best = tree;
      bestDistance = distance;
    }
  }
  return best;
}

// 与 garden.js 的树面朝向一致：X 轴沿屏幕向右，面向镜头的是 +Z 一侧。
const cameraForward = new T.Vector3();
function cameraBasis(camera) {
  camera.getWorldDirection(cameraForward);
  let fx = cameraForward.x,
    fz = cameraForward.z;
  const horizontal = Math.hypot(fx, fz);
  if (horizontal < 0.0001) {
    fx = 0;
    fz = -1;
  } else {
    fx /= horizontal;
    fz /= horizontal;
  }
  return { rightX: -fz, rightZ: fx, toCameraX: -fx, toCameraZ: -fz };
}

const projected = new T.Vector3();
function inView(camera, x, y, z, margin = 0.92) {
  projected.set(x, y, z).project(camera);
  return (
    projected.z > -1 &&
    projected.z < 1 &&
    Math.abs(projected.x) < margin &&
    Math.abs(projected.y) < margin
  );
}

/**
 * 树上小动物。trees 是 garden.js 的 nursery.trees（实际种下的树冠记录），
 * update 在 foliage.update 之后调用，让松鼠/啄木鸟跟着当帧的树冠缩放和镜头转向。
 */
export function treeWildlife(scene, trees = [], random = Math.random) {
  const squirrels = [];
  const used = new Set();
  for (const [i, target] of SQUIRREL_TREE_TARGETS.entries()) {
    const tree = nearestTree(trees, target);
    if (!tree || used.has(tree)) continue;
    used.add(tree);
    const model = createSquirrel(i);
    model.visible = false;
    scene.add(model);
    squirrels.push({
      tree,
      target,
      model,
      phase: random() * TAU,
    });
  }

  const woodpecker = createWoodpecker();
  woodpecker.visible = false;
  scene.add(woodpecker);
  const woodpeckerTrees = trees.filter(
    (tree) => tree?.m && tree.height >= 3.4 && tree.width >= 1.1,
  );
  let visitor = null;
  let wait = exponentialWait(WOODPECKER_MEAN, random);

  let requestedWoodpecker = false;
  if (typeof location !== "undefined") {
    requestedWoodpecker =
      new URLSearchParams(location.search).get("wildlife") === "woodpecker";
  }

  function poseSquirrel(squirrel, time, camera) {
    const { tree, target, model, phase } = squirrel;
    const m = tree.m;
    const width = Math.max(0, m.scale.x || tree.width || 0);
    const height = Math.max(0, m.scale.y || tree.height || 0);
    const basis = cameraBasis(camera);
    model.visible = true;
    model.position.set(
      m.position.x +
        basis.rightX * target.side * width +
        basis.toCameraX * 0.13,
      target.height * height,
      m.position.z +
        basis.rightZ * target.side * width +
        basis.toCameraZ * 0.13,
    );
    model.rotation.y =
      Math.atan2(basis.toCameraX, basis.toCameraZ) + target.turn;
    const { head, tail } = model.userData.parts;
    head.rotation.y = Math.sin(time * 0.8 + phase) * 0.34;
    head.rotation.x = Math.sin(time * 1.1 + phase * 0.5) * 0.055;
    tail.rotation.z = Math.sin(time * 1.6 + phase) * 0.12;
    tail.rotation.x = Math.sin(time * 1.2 + phase) * 0.06;
  }

  const blockers = [];
  scene.traverse((object) => {
    if (object.isMesh && object.userData.house) blockers.push(object);
  });
  const ray = new T.Raycaster();
  const rayNdc = new T.Vector2();
  const rayPoint = new T.Vector3();

  function perchVisible(tree, camera) {
    const m = tree.m;
    const y = (m.scale.y || tree.height) * 0.31;
    // 留在画面中间的安全区，避开左上任务/人物栏和底部菜单。
    if (!inView(camera, m.position.x, y, m.position.z, 0.65)) return false;
    // 把建筑当作遮挡物：别让啄木鸟落在屋面后，投影看上去在屏内却看不到。
    rayNdc.set(projected.x, projected.y);
    ray.setFromCamera(rayNdc, camera);
    rayPoint.set(m.position.x, y, m.position.z);
    const distance = rayPoint.distanceTo(ray.ray.origin);
    const hit = ray.intersectObjects(blockers, false)[0];
    return !hit || hit.distance > distance - 0.2;
  }

  function pickWoodpeckerTree(camera) {
    const visible = woodpeckerTrees.filter((tree) =>
      perchVisible(tree, camera),
    );
    return visible.length
      ? visible[Math.floor(random() * visible.length)]
      : null;
  }

  function startWoodpecker(tree) {
    visitor = {
      tree,
      elapsed: 0,
      duration: between(random, 4.6, 8.4),
      // 停在树冠下方的裸树干上，从俯视镜头能完整看到啄木的动作。
      height: between(random, 0.13, 0.2),
      phase: random() * TAU,
      scale: Math.min(
        1,
        Math.max(0.72, (tree.m.scale.y || tree.height) * 0.18),
      ),
    };
    woodpecker.visible = true;
  }

  function poseWoodpecker(time, camera) {
    const { tree, height, scale, elapsed, phase, duration } = visitor;
    const m = tree.m;
    const basis = cameraBasis(camera);
    const h = m.scale.y || tree.height;
    // 身子在树干右侧，喙尖朝左贴着树干；镜头转动时仍保持在可见的一侧。
    woodpecker.scale.setScalar(scale);
    woodpecker.position.set(
      m.position.x + basis.rightX * scale * 0.155 + basis.toCameraX * 0.06,
      height * h,
      m.position.z + basis.rightZ * scale * 0.155 + basis.toCameraZ * 0.06,
    );
    woodpecker.rotation.y = Math.atan2(-basis.rightX, -basis.rightZ);
    const { body, head } = woodpecker.userData.parts;
    const gate = Math.max(0, Math.sin(elapsed * 1.55 + phase)) ** 3;
    const peck = Math.sin(time * 27 + phase) * gate;
    body.rotation.x = 0.06 + peck * 0.035;
    head.position.z = peck * 0.036;
    if (elapsed >= duration) {
      woodpecker.visible = false;
      visitor = null;
      wait = exponentialWait(WOODPECKER_MEAN, random);
    }
  }

  function update(dt, time, look, camera, hour = 12) {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    camera.updateMatrixWorld();
    const season = isSquirrelSeason(look);
    for (const squirrel of squirrels) {
      if (season) poseSquirrel(squirrel, time, camera);
      else squirrel.model.visible = false;
    }

    const daylight = isDaylightHour(hour);
    if (visitor) {
      if (!daylight) {
        visitor = null;
        woodpecker.visible = false;
        wait = exponentialWait(WOODPECKER_MEAN, random);
      } else {
        visitor.elapsed += safeDt;
        poseWoodpecker(time, camera);
      }
    } else if (daylight) {
      if (requestedWoodpecker) {
        // 验收触发用当前入镜的第一棵老树，镜头看见它后才出现。
        const tree = woodpeckerTrees.find((t) => perchVisible(t, camera));
        if (tree) {
          requestedWoodpecker = false;
          startWoodpecker(tree);
          poseWoodpecker(time, camera);
          wait = exponentialWait(WOODPECKER_MEAN, random);
        }
      } else {
        wait -= safeDt;
        if (wait <= 0) {
          const tree = pickWoodpeckerTree(camera);
          if (tree) {
            startWoodpecker(tree);
            poseWoodpecker(time, camera);
          } else wait = between(random, 1.2, 3.2);
        }
      }
    }
  }

  return {
    update,
    getActive: () => ({
      squirrels: squirrels.filter((s) => s.model.visible).length,
      woodpecker: !!visitor,
    }),
  };
}
