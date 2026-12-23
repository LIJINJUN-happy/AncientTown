import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { limits } from "./worldmap.js";
import {
  SQUIRREL_TREE_TARGETS,
  treeWildlife,
  isSquirrelSeason,
  WOODPECKER_MEAN,
} from "./tree-wildlife.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function fakeTree(x, z, h = 4.6, w = 3.4) {
  const m = new T.Object3D();
  m.position.set(x, 0, z);
  m.scale.set(w, h, w);
  return { m, width: w, height: h, bucket: 0 };
}

function targetTrees() {
  return SQUIRREL_TREE_TARGETS.map((t) => fakeTree(t.x, t.z));
}

function camera() {
  const c = new T.OrthographicCamera(-32, 32, 24, -24, 0.1, 220);
  c.position.set(0, 78, 60);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  return c;
}

test("松鼠只认春夏两季，四个枝头点位都在云溪镇内", () => {
  assert.equal(isSquirrelSeason({ seasonIndex: 0 }), true);
  assert.equal(isSquirrelSeason({ seasonIndex: 1 }), true);
  assert.equal(isSquirrelSeason({ seasonIndex: 2 }), false);
  assert.equal(isSquirrelSeason({ seasonIndex: 3 }), false);
  assert.equal(isSquirrelSeason({}), false);
  assert.equal(SQUIRREL_TREE_TARGETS.length, 4);
  assert.equal(
    new Set(SQUIRREL_TREE_TARGETS.map((t) => t.id)).size,
    SQUIRREL_TREE_TARGETS.length,
  );
  for (const t of SQUIRREL_TREE_TARGETS) {
    assert.ok(
      t.x >= limits.west &&
        t.x <= limits.east &&
        t.z >= limits.north &&
        t.z <= limits.south,
      t.id,
    );
  }
});

test("春夏切换能即时显示和藏起四只枝头松鼠", () => {
  const scene = new T.Scene();
  const cam = camera();
  const view = treeWildlife(scene, targetTrees(), seeded(7));
  view.update(0.1, 0, { seasonIndex: 0, canopy: 1 }, cam, 12);
  assert.equal(view.getActive().squirrels, 4);

  view.update(0.1, 0.1, { seasonIndex: 1, canopy: 1 }, cam, 12);
  assert.equal(view.getActive().squirrels, 4);
  for (const seasonIndex of [2, 3]) {
    view.update(0.1, 0.2, { seasonIndex, canopy: 0.86 }, cam, 12);
    assert.equal(view.getActive().squirrels, 0);
  }
  view.update(0.1, 0.3, { seasonIndex: 0, canopy: 0.92 }, cam, 12);
  assert.equal(view.getActive().squirrels, 4);
  assert.equal(scene.children.filter((o) => o.visible).length, 4);
});

test("啄木鸟白天偶现、夜间收工，平均等待比云雀更久", () => {
  assert.equal(WOODPECKER_MEAN, 300);
  const scene = new T.Scene();
  const cam = camera();
  const view = treeWildlife(scene, targetTrees(), seeded(42));
  let active = false,
    starts = 0,
    activeFrames = 0,
    maxActiveFrames = 0;
  for (let i = 0; i < 36000; i++) {
    view.update(0.1, i * 0.1, { seasonIndex: 2, canopy: 0.9 }, cam, 12);
    const now = view.getActive().woodpecker;
    if (now && !active) starts++;
    if (now) {
      activeFrames++;
      maxActiveFrames = Math.max(maxActiveFrames, activeFrames);
    } else activeFrames = 0;
    active = now;
  }
  assert.ok(starts >= 4 && starts <= 30, `starts=${starts}`);
  assert.ok(maxActiveFrames >= 46 && maxActiveFrames <= 84);

  for (let i = 0; i < 100; i++)
    view.update(0.1, 3600 + i * 0.1, { seasonIndex: 0 }, cam, 23);
  assert.equal(view.getActive().woodpecker, false);
  for (const obj of scene.children)
    if (obj !== undefined && !obj.userData.parts?.tail)
      assert.equal(obj.visible, false);
});

test("?wildlife=woodpecker 是白天验收触发，入镜即有啄木鸟", () => {
  const previous = globalThis.location;
  globalThis.location = { search: "?wildlife=woodpecker" };
  try {
    const scene = new T.Scene();
    const view = treeWildlife(scene, targetTrees(), seeded(1));
    view.update(0.1, 0, { seasonIndex: 0, canopy: 1 }, camera(), 12);
    assert.equal(view.getActive().woodpecker, true);
  } finally {
    if (previous === undefined) delete globalThis.location;
    else globalThis.location = previous;
  }
});
