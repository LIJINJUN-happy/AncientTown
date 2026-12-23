import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { INTERIORS, INTERIOR_BUILDERS } from "./interior.js";
import { TOWN_INTERIORS, TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";
import {
  INTERIOR_HERO_SCALE,
  createInteriorWalk,
} from "./interior-walk.js";
import { pose, resident, traveller } from "./villagers.js";
import { workGesture } from "./interior-actors.js";

const rooms = { ...INTERIORS, ...TOWN_INTERIORS };
const builders = { ...INTERIOR_BUILDERS, ...TOWN_INTERIOR_BUILDERS };
const size = (model) =>
  new T.Box3().setFromObject(model).getSize(new T.Vector3());

test("室内主角与 NPC 同一量级：0.9 缩放后不再比掌柜矮三分之一", () => {
  const entry = INTERIOR_BUILDERS.pharmacy();
  const walk = createInteriorWalk("pharmacy", entry, { rooms });
  const hero = traveller();
  walk.attachHero(hero);
  assert.equal(hero.scale.x, INTERIOR_HERO_SCALE);
  const heroHeight = size(hero).y;
  assert.ok(heroHeight > 1.7 && heroHeight < 1.85, `主角身高 ${heroHeight}`);
  for (const actor of entry.actors) {
    const ratio = heroHeight / size(actor.model).y;
    assert.ok(ratio > 0.9 && ratio < 1.15, `主角与 ${actor.name} 比例 ${ratio}`);
  }
  // 城镇页与主页的 actor 来源不同（traveller / hero.clone），但同一步行层
  // 都会调用 attachHero；再挂一个已带外景缩放的模型，结果仍应固定为 0.9。
  const cloned = traveller();
  cloned.scale.setScalar(0.58);
  walk.attachHero(cloned);
  assert.equal(cloned.scale.x, INTERIOR_HERO_SCALE);
});

test("三镇 47 间内景：动画十秒内所有 NPC 的头部都固定在颈根，不再累加漂移", () => {
  let actors = 0;
  for (const [id, build] of Object.entries(builders)) {
    const entry = build();
    const start = entry.actors.map((actor) => actor.model.children[0].position.y);
    let maxDrift = 0;
    for (let frame = 0; frame < 600; frame++) {
      entry.update((frame + 1) / 60, false);
      for (const [index, actor] of entry.actors.entries()) {
        const drift = Math.abs(
          actor.model.children[0].position.y - start[index],
        );
        if (drift > maxDrift) maxDrift = drift;
        assert.ok(
          drift < 0.013,
          `${id} ${actor.name} 的头部离开了颈根：${drift.toFixed(3)}`,
        );
      }
    }
    actors += entry.actors.length;
    assert.ok(maxDrift < 0.013, id);
  }
  assert.equal(actors, 101);
});

test("室内站定的手头事不再僵尸式双手平举：十五种动作始终至少有一只手臂放低或明显错开", () => {
  const kinds = [
    "arrange",
    "sweep",
    "sort",
    "write",
    "polish",
    "hammer",
    "stoke",
    "fan",
    "weigh",
    "pour",
    "serve",
    "sew",
    "weave",
    "play",
    "story",
  ];
  for (const kind of kinds) {
    for (const seed of [1, 5, 11, 17]) {
      const model = resident(0);
      for (let frame = 0; frame < 240; frame++) {
        const time = frame / 24;
        pose(model, 0, time, 0, 0);
        workGesture(model, kind, time, seed);
        const left = model.children[2].rotation.x;
        const right = model.children[4].rotation.x;
        // 旧版 sort/weigh/sew/arrange/polish 等把两臂同时抬到约 -0.9rad 且同相，
        // 没有肘关节时看起来像僵尸。新的阈值要求不能双臂同时僵直停在胸肩高度。
        assert.ok(
          !(
            left < -0.65 &&
            right < -0.65 &&
            Math.abs(left - right) < 0.25
          ),
          `${kind} seed=${seed} t=${time.toFixed(2)}: ${left.toFixed(2)}, ${right.toFixed(2)}`,
        );
      }
    }
  }
});
