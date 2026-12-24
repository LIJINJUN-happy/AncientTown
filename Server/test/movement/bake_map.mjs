// 从客户端真实场景生成 interactive_server 的碰撞地图与规则探针。
//
// 运行（在 Server 目录）：
//   node test/movement/bake_map.mjs
//
// 只调用建场景的纯 JS 模块；用一个只记录调用的 canvas 2D 上下文替代浏览器画布。
// 客户端今后改场景/碰撞后重新运行本脚本，地图版本与 golden 探针一起更新。
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, "../..");
const clientDir = path.resolve(serverDir, "../Client");
const output = path.join(serverDir, "src/movement/mapdata/yunxi.json");
const fixtures = path.join(here, "map_parity.json");
const client = (file) => pathToFileURL(path.join(clientDir, file)).href;

// garden.painted() 只需要一个能接受 CanvasRenderingContext2D 调用的对象。
// 画面本身不会被读取，因此所有绘制方法都是 no-op。
function fakeContext() {
  const gradient = { addColorStop() {} };
  const methods = {
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => ({}),
    measureText: (text) => ({ width: String(text).length * 32 }),
  };
  return new Proxy(
    {},
    {
      get(target, key) {
        if (key in methods) return methods[key];
        if (key in target) return target[key];
        if (typeof key === "symbol") return undefined;
        return () => {};
      },
      set(target, key, value) {
        target[key] = value;
        return true;
      },
    },
  );
}
globalThis.document = {
  createElement(tag) {
    if (tag !== "canvas") throw new Error("unexpected DOM element: " + tag);
    return { width: 0, height: 0, getContext: () => fakeContext() };
  },
};

const T = await import(
  pathToFileURL(path.join(clientDir, "node_modules/three/build/three.module.js")).href
);
const { landscape } = await import(client("land.js"));
const { grove } = await import(client("garden.js"));
const { roads } = await import(client("roads.js"));
const { createJourney } = await import(client("journey.js"));
const { limits, crossings, extraBlocks, waters } = await import(
  client("worldmap.js")
);
const { SACRED_TREE } = await import(client("yunxi-sacred-tree.js"));

const round = (n) => Number(n.toFixed(9));
function sceneColliders() {
  const scene = new T.Scene();
  // world.js 中 roads(scene, ...) 之前会建好的、带碰撞标记的对象。
  landscape(scene);
  grove(scene);
  const boxes = [];
  const add = (x, z, w, d, angle = 0) => {
    boxes.push({
      x: round(x),
      z: round(z),
      hw: round(w / 2 + 0.15),
      hd: round(d / 2 + 0.15),
      angle: round(angle),
    });
  };
  for (const obj of scene.children) {
    if (obj.userData.house) {
      const { x, z, w, d, angle } = obj.userData.house;
      add(x, z, w + 0.13, d + 0.15, angle);
    } else if (obj.userData.trunk) {
      add(obj.position.x, obj.position.z, 0.22, 0.22);
    }
  }
  // 与 roads.js 同源的固定碰撞块（旧设施 + 县衙院墙 + 牌坊柱）。
  for (const rect of extraBlocks) add(...rect);
  // 开市后额外出现的五个摊位（roads.js 的 stalls，无 0.15 的额外膨胀）。
  const marketBoxes = [
    [5.7, 0.45],
    [10, 0.35],
    [-4.9, 0.32],
    [-10, 7.48],
    [7.3, 7.5],
  ].map(([x, z]) => ({
    x,
    z,
    hw: 0.82,
    hd: 0.43,
    angle: 0,
  }));
  return { scene, boxes, marketBoxes };
}

const map = {
  id: "yunxi",
  version: 8,
  source:
    "Client/land.js landscape + Client/garden.js grove + Client/roads.js colliders",
  bounds: limits,
  spawn: { x: 5.15, z: 6.74, angle: 0.42 },
  speeds: { walk: 3.05, run: 5.8 },
  timings: { max_elapsed_ms: 100, max_substep: 0.095 },
  river: {
    z_min: 0.77,
    z_max: 7.23,
    crossings_x: crossings,
    crossing_half_width: 0.52,
    center_half_width: 0.7,
    bridge_z_min: 2.18,
    bridge_z_max: 5.82,
    docks: [
      { x_min: 4.12, x_max: 6.36, z_min: 4.97, z_max: 7.23 },
      { x_min: -31.24, x_max: -26.68, z_min: 5.61, z_max: 7.23 },
    ],
  },
  waters: waters.map((w) => ({ ...w })),
  boxes: [],
  market_boxes: [],
};

const { scene, boxes, marketBoxes } = sceneColliders();
map.boxes = boxes;
map.market_boxes = marketBoxes;
writeFileSync(output, JSON.stringify(map, null, 2) + "\n");

// 同时从客户端真实 roads().pass 生成 golden 探针。服务端用这些探针证明
// “服务器规则与当前客户端规则一致”，而不是仅凭手写测试自证。
const cases = {
  bridge_closed: "plan",
  bridge_open: "farmer",
  market_open: "bowl",
  all_finished: "end",
};
function heroFor(quest) {
  const hero = createJourney();
  hero.quest = quest;
  return hero;
}
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const probes = [];
const rand = seededRandom(20261222);
const special = [
  [5.15, 6.74],
  // 临街树木移栽前后的树干中心，防止留下看不见的碰撞。
  [-2, -1],
  [-1.28, -1],
  [1.7, -5],
  [1.28, -5],
  [0, 4],
  [0, 2.2],
  [0, 5.8],
  [0, 2.1],
  [0, 5.9],
  [0.71, 4],
  [12.4, 4],
  [-13, 4],
  [-26, 4],
  [13, 4],
  [26, 4],
  [5.7, 0.45],
  [-10, 7.48],
  [4.9, 5.1],
  [-30, 5.8],
  [-39, -30],
  [SACRED_TREE.x, SACRED_TREE.z],
  [SACRED_TREE.viewingSpot.x, SACRED_TREE.viewingSpot.z],
  [39, 31],
  [0, -34.2],
  [0, 35.95],
  [-9.3, -42],
  [0, -48.35],
  [0, -40.5],
  [-61.5, 0],
  [61.8, -20],
  [61.9, 0],
  [0, -57.8],
  [0, 51.8],
  [-75, -16],
  [98, 36],
];
for (const [x, z] of special)
  probes.push({ x: round(x), z: round(z) });
for (let i = 0; i < 420; i++) {
  probes.push({
    x: round(limits.west + rand() * (limits.east - limits.west)),
    z: round(limits.north + rand() * (limits.south - limits.north)),
  });
}
for (const name of Object.keys(cases)) {
  const quest = cases[name];
  const hero = heroFor(quest);
  const grid = roads(scene, hero);
  for (const p of probes) {
    p[name] = grid.pass(p.x, p.z);
  }
}
writeFileSync(
  fixtures,
  JSON.stringify(
    {
      generated_by: "test/movement/bake_map.mjs",
      map_id: map.id,
      map_version: map.version,
      probe_source: "Client/roads.js roads(scene, hero).pass(x,z)",
      probes,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `wrote ${boxes.length} boxes, ${marketBoxes.length} market boxes, ${probes.length} probes × ${Object.keys(cases).length} scenes`,
);
