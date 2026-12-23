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

test("室内站定的手头事手臂近乎垂直放下：十五种动作只保留一点手头弯曲，不再僵尸式平举", () => {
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
        // 先守住上一轮的防僵尸底线：不能双臂同相地停在胸肩高度。
        assert.ok(
          !(
            left < -0.65 &&
            right < -0.65 &&
            Math.abs(left - right) < 0.25
          ),
          `${kind} seed=${seed} t=${time.toFixed(2)}: ${left.toFixed(2)}, ${right.toFixed(2)}`,
        );
        // 这一轮进一步放低：任何时刻至少一只手臂应近乎垂直（> -0.25rad，
        // 约 14° 以内），另一只也只保留小幅抬手，绝不能超过约 37°。
        assert.ok(
          Math.max(left, right) > -0.25 && left > -0.65 && right > -0.65,
          `${kind} seed=${seed} t=${time.toFixed(2)} 手臂仍抬起过多: ${left.toFixed(2)}, ${right.toFixed(2)}`,
        );
      }
    }
  }
});
