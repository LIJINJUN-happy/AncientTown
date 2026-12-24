import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import {
  start,
  restore,
  advance,
  act,
  cap,
  income,
  cost,
  prices,
} from "./town.js";
import { landscape } from "./land.js";
import { steps, places, letters } from "./story.js";
import {
  canals,
  rotate,
  irrigate,
  solved,
  complete,
  readNote,
  eat,
  inventory,
  objective,
  distance,
  rank,
  interactions,
  reach,
} from "./journey.js";
import { roads, ground } from "./roads.js";
import { newcomers, traveller, resident, pose } from "./villagers.js";

const scene = new Scene();
landscape(scene);
const pathAnswers = {
  join: [2, 3, 1, 0],
  herb: [2, 1],
  rubbing: [2, 3, 0, 1],
  canal: [...canals],
};
for (const label of [4, 1, 1, 2, 8, 9, 9, 6]) {
  const n = label - 1;
  pathAnswers.canal[n] = rotate(pathAnswers.canal[n]);
}

function approach(p, id) {
  const [, x, z] = places[id],
    grid = roads(scene, p);
  const path = grid.route(x, z, reach - 0.32);
  assert.ok(path, "unreachable " + id);
  for (const [u, v] of path) {
    const dx = u - p.x,
      dz = v - p.z,
      n = Math.ceil(Math.hypot(dx, dz) / 0.165);
    for (let i = 0; i < n; i++) {
      grid.move(dx / n, dz / n);
      assert.ok(grid.pass(p.x, p.z), "collision " + id);
    }
    assert.ok(Math.hypot(u - p.x, v - p.z) < 0.025, "stuck " + id);
  }
  assert.ok(distance(p, id) <= reach, id);
}
test("主线从渡口开始，远程、跳步、缺材料、重复拾取和解谜失败均不结算", () => {
  const s = start(),
    p = s.hero;
  assert.equal(interactions(p), "lu");
  assert.equal(complete(s, "gu"), undefined);
  complete(s, "lu");
  assert.equal(complete(s, "gu"), undefined);
  approach(p, "gu");
  complete(s, "gu");
  approach(p, "oak");
  complete(s, "oak");
  assert.deepEqual(objective(p).at, ["beam", "pine", "elm"]);
  assert.equal(complete(s, "oak"), undefined);
  assert.equal(complete(s, "bridge", pathAnswers.join), undefined);
  for (const id of ["beam", "pine", "elm"]) {
    approach(p, id);
    complete(s, id);
  }
  approach(p, "bridge");
  const before = structuredClone(s);
  assert.equal(complete(s, "bridge", [2, 1, 0]), undefined);
  assert.deepEqual(s, before);
  advance(s, 24 * 12);
  assert.equal(p.quest, "repair");
  assert.ok(complete(s, "bridge", pathAnswers.join));
  assert.equal(rank(p), "云溪郡主");
  assert.ok(!inventory(p).some(([n]) => n === "旧船梁"));
});
test("四捆木料散在云溪四向，旧档已收三捆仍能继续找榆木榫", () => {
  const timber = steps.find((step) => step.id === "timber");
  assert.equal(timber.title, "四捆木料");
  assert.deepEqual(timber.at, ["beam", "pine", "oak", "elm"]);
  const points = timber.at.map((id) => places[id]);
  assert.deepEqual(
    points.map(([name]) => name),
    ["旧船梁", "松木料", "橡木楔", "榆木榫"],
  );
  const xs = points.map(([, x]) => x);
  const zs = points.map(([, , z]) => z);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 55, "木料横贯云溪东西");
  assert.ok(Math.max(...zs) - Math.min(...zs) >= 50, "木料纵贯云溪南北");
  let nearest = Infinity;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      nearest = Math.min(
        nearest,
        Math.hypot(points[i][1] - points[j][1], points[i][2] - points[j][2]),
      );
  assert.ok(nearest >= 14, "四捆木料不再挤在南岸一段");
  const old = start();
  old.hero.quest = "timber";
  old.hero.found = ["beam", "pine", "oak"];
  const restored = restore(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(restored.hero.found, ["beam", "pine", "oak"]);
  assert.deepEqual(objective(restored.hero).at, ["elm"]);
});
test("引水必须从河口连通至出口，旋转四次复原，水流不可左右穿行换行", () => {
  assert.equal(solved("canal", canals), false);
  assert.equal(solved("canal", pathAnswers.canal), true);
  assert.equal(solved("canal", Array(9).fill(15)), false);
  for (const m of canals) assert.equal(rotate(rotate(rotate(rotate(m)))), m);
  assert.deepEqual([...irrigate([0, 0, 2, 8, 0, 0, 0, 0, 0])], [3]);
  assert.equal(solved("canal", []), false);
});
for (const route of ["kitchen", "trade"]) {
  test("实景通行并在每次交付后读档，完成十八节 " + route, () => {
    let s = start();
    const original = income(s);
    s.pop = cap(s);
    const pop = s.pop;
    s.mood = 55;
    for (const step of steps) {
      assert.equal(s.hero.quest, step.id);
      const ids = objective(s.hero).at;
      if (step.id === "order")
        assert.deepEqual(ids, route === "kitchen" ? ["grain"] : ["pot"]);
      for (const id of ids) {
        const p = s.hero;
        approach(p, id);
        assert.equal(interactions(p), id);
        if (step.id === "choose")
          assert.equal(complete(s, id, [], "invalid"), undefined);
        if (step.puzzle) assert.equal(complete(s, id, []), undefined);
        const args = [id, pathAnswers[step.puzzle], route];
        assert.ok(complete(s, ...args), step.id);
        const after = structuredClone(s);
        assert.equal(complete(s, ...args), undefined);
        assert.deepEqual(s, after);
        s = restore(JSON.parse(JSON.stringify(s)));
        assert.deepEqual(s, after);
      }
    }
    const p = s.hero;
    assert.equal(p.quest, "end");
    assert.equal(objective(p), null);
    assert.equal(p.fame, 165); // 135 点原有威望 + 原记在功勋里的 30 点
    assert.equal(p.route, route);
    assert.equal(s.pop, pop + 3);
    assert.equal(s.pop, cap(s));
    assert.equal(s.mood, route === "trade" ? 63 : 75);
    assert.equal(income(s).cash - original.cash, route === "trade" ? 12 : 3);
    assert.equal(
      income(s).rice - original.rice,
      6 - (s.pop - 28) + (route === "trade" ? 0 : 3),
    );
    assert.equal(eat(s), undefined);
    approach(p, "stall");
    assert.ok(eat(s));
    assert.equal(eat(s), undefined);
    advance(s, 24);
    assert.ok(eat(s));
    assert.equal(p.coins, 20);
    for (const id of Object.keys(letters)) {
      approach(p, id);
      assert.ok(readNote(p, id));
      assert.equal(readNote(p, id), undefined);
    }
    assert.ok(inventory(p).some(([a]) => a === "木雁"));
    assert.equal(rank(p), "昭宁郡主");
    assert.equal(restore(JSON.parse(JSON.stringify(s))).hero.notes.length, 3);
  });
}
test("急跑不能过河、穿屋或跨断桥，修复后桥面升降正常，外侧木桥保持畅通", () => {
  const s = start(),
    p = s.hero,
    grid = roads(scene, p);
  Object.assign(p, { x: 0, z: 8 });
  grid.move(0, -8);
  assert.ok(p.z > 5.8);
  p.quest = "farmer";
  grid.move(0, -5);
  assert.ok(p.z < 1);
  assert.equal(ground(0, 4), 1.08);
  Object.assign(p, { x: 13, z: 8 });
  grid.move(0, -8);
  assert.ok(p.z < 0.1);
  // 稻田水闸正对的 x=-13 木桥已拆，桥位恢复成河面，不能从那里过河。
  Object.assign(p, { x: -13, z: 8 });
  grid.move(0, -8);
  assert.ok(p.z >= 7.23);
  assert.equal(grid.pass(-13, 4), false);
  assert.equal(grid.route(-12.2, 0.29, 0.3)?.length > 0, true);
  Object.assign(p, { x: 16, z: 8 });
  grid.move(0, -8);
  assert.ok(p.z >= 7.23);
  Object.assign(p, { x: 4, z: 0 });
  grid.move(0, -9);
  assert.ok(p.z > -0.65);
  assert.equal(grid.route(4, -1.65, 0.1), null);
  assert.equal(grid.pass(118.01, 0), false);
  assert.equal(grid.pass(39.01, 0), true);
});
test("老镇存档保留原账本和限时委托，补入旅程，非法坐标不污染位置", () => {
  const legacy = { ...start(), rice: 112, done: 3, stage: 1 };
  delete legacy.hero;
  const s = restore(legacy);
  assert.equal(s.stage, 1);
  assert.equal(s.rice, 112);
  assert.equal(s.hero.quest, "letter");
  s.hero.x = null;
  assert.deepEqual(restore(s).hero, start().hero);
  s.hero.quest = "bad-id";
  assert.deepEqual(restore(s).hero, start().hero);
});
test("个人钱袋、威望优惠与城镇收支分离", () => {
  const s = start();
  act(s, "accept");
  act(s, "deliver", 2);
  assert.equal(s.hero.coins, 32);
  assert.equal(s.hero.fame, 5);
  assert.equal(s.cash, 320);
  assert.equal(cost(s, 0).cash, 50);
  s.hero.fame = 35;
  assert.equal(cost(s, 0).cash, 45);
  act(s, "build", 0);
  assert.equal(s.cash, 275);
  s.hero.fame = 100;
  assert.equal(prices(s).rice, 20);
  act(s, "buy");
  assert.equal(s.cash, 255);
  s.hero.fame = 150;
  act(s, "feast");
  assert.equal(s.rice, 197);
  assert.equal(s.hero.coins, 32);
});
test("主角与迁入一家三口的动作、造型和高度有效", () => {
  const m = traveller();
  pose(m, 6, 1, 4, 1);
  for (const part of m.children) {
    assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(Number.isFinite(part.rotation.x));
  }
  for (const i of [6, 7, 8]) {
    const actor = resident(i);
    newcomers(actor, i, 0);
    assert.ok(actor.position.y > 1);
    newcomers(actor, i, 10);
    assert.ok(actor.position.z < 0.3);
  }
});
