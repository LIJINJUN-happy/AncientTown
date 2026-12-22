import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  createUmbrellas,
  selectUmbrellaModels,
  UMBRELLA_COLOURS,
} from "./umbrella.js";

function dummyModel(name, cane = false) {
  const root = new T.Group();
  root.name = name;
  root.add(
    new T.Group(),
    new T.Group(),
    new T.Group(),
    new T.Group(),
    new T.Group(),
    new T.Group(),
  );
  if (cane) root.userData.parts = { cane: new T.Group() };
  return root;
}

test("雨中撑伞：普通人抬右手，拿拐杖的老人用左手；伞挂在 body 下不破坏六段骨骼", () => {
  const young = dummyModel("乡民 8");
  const elder = dummyModel("周伯", true);
  const hero = dummyModel("诗落凝");
  const system = createUmbrellas([young, elder, hero]);
  assert.equal(system.items.length, 3);
  for (const model of [young, elder, hero]) {
    assert.equal(model.children.length, 6); // 头、身、左右臂、左右腿顺序不变
    const umbrellas = model.children[1].children;
    assert.equal(umbrellas.length, 1);
    assert.equal(umbrellas[0].visible, false);
  }
  system.update(0.42);
  for (const item of system.items) {
    assert.equal(item.group.visible, true);
    assert.equal(item.arm.rotation.x, -0.78);
  }
  assert.equal(system.items[0].side, 1);
  assert.equal(system.items[0].arm, young.children[4]);
  assert.equal(system.items[1].side, -1);
  assert.equal(system.items[1].arm, elder.children[2]);
  assert.ok(system.items[0].group.position.x > 0);
  assert.ok(system.items[1].group.position.x < 0);
  // 非雨天：只把伞藏起来，不覆盖手臂；下一次 pose() 会给出正常摆动。
  system.update(0);
  for (const item of system.items) assert.equal(item.group.visible, false);
  assert.equal(system.items[0].arm.rotation.x, -0.78);

  const colours = new Set(
    system.items.map((item) =>
      item.group.children[2].material.color.getHexString(),
    ),
  );
  assert.ok(colours.size >= 2);
  assert.ok(UMBRELLA_COLOURS.length >= 4);
});

test("撑伞名单包含主角、镇民、漫游老人孩子与更夫，不包含牵牲畜的人和骑手", () => {
  const hero = dummyModel("诗落凝");
  const people = [dummyModel("乡民 8"), dummyModel("乡民 9")];
  const locals = [dummyModel("外街镇民")];
  const elder = dummyModel("周伯", true);
  const child = dummyModel("阿豆");
  const herder = dummyModel("牛伯");
  const rider = dummyModel("顾客商");
  const watchman = dummyModel("打更人");
  const models = selectUmbrellaModels({
    hero,
    people,
    locals: locals.map((m) => ({ m })),
    village: [
      { type: "stroller", members: [{ model: elder }, { model: child }] },
      { type: "herder", person: herder, members: [] },
      { type: "rider", rider },
    ],
    nightShift: [{ root: watchman }],
  });
  assert.deepEqual(models, [
    hero,
    ...people,
    ...locals,
    elder,
    child,
    watchman,
  ]);
  assert.ok(!models.includes(herder));
  assert.ok(!models.includes(rider));
});
