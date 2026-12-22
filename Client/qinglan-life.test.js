import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTownById } from "./othertowns.js";
import { qinglanLandscape } from "./townpages.js";
import { qinglanActivities } from "./qinglan-life.js";

const qinglan = otherTownById.qinglan;

test("青岚矿事 NPC 数据：采石、采矿、矿车搬运与两位苦力", () => {
  const byId = Object.fromEntries(qinglan.npcs.map((npc) => [npc.id, npc]));
  assert.deepEqual(
    Object.keys(byId)
      .filter((id) => byId[id].activity)
      .sort(),
    ["agui", "ali", "laogao", "shidan", "shizao"],
  );
  assert.equal(byId.shizao.activity, "quarrying");
  assert.equal(byId.laogao.activity, "mining");
  assert.equal(byId.agui.activity, "minecart");
  assert.equal(byId.shidan.activity, "hauling");
  assert.equal(byId.ali.activity, "breaking");
  assert.ok(qinglan.spots.some((spot) => spot.id === "caishichang"));
  assert.ok(qinglan.spots.some((spot) => spot.id === "kuangdong"));
  for (const npc of qinglan.npcs)
    assert.ok(
      npc.x >= -108 && npc.x <= -38 && npc.z >= -41 && npc.z <= -2,
      npc.id,
    );
});

test("青岚活动层驱动五类矿事人物、矿车与挑石路线", () => {
  const scene = new Scene();
  qinglanLandscape(scene);
  const life = qinglanActivities(scene, qinglan.npcs);
  assert.equal(life.states.size, 5);
  assert.equal(life.models.length, 6);
  assert.ok(life.cart);
  assert.ok(life.cart.position.x === -42);
  const cart0 = life.cart.position.z;
  const agui0 = { ...life.states.get("agui") };
  const shidan0 = { ...life.states.get("shidan") };
  life.update(5);
  assert.ok(Math.abs(life.cart.position.z - cart0) > 0.2);
  assert.ok(
    Math.hypot(
      life.states.get("agui").x - agui0.x,
      life.states.get("agui").z - agui0.z,
    ) > 0.05,
  );
  assert.ok(
    Math.hypot(
      life.states.get("shidan").x - shidan0.x,
      life.states.get("shidan").z - shidan0.z,
    ) > 0.1,
  );
  // 采石、采矿、碎石三人守着自己的工作面，不被误当成会走路的搬运人物。
  assert.equal(life.states.get("shizao").x, -44.35);
  assert.equal(life.states.get("laogao").z, -29.5);
  assert.equal(life.states.get("ali").x, -45.25);
  for (const dt of [9, 17, 33, 61]) life.update(dt);
  for (const state of life.states.values()) {
    assert.ok(Number.isFinite(state.x) && Number.isFinite(state.z));
    assert.ok(state.height > 0);
  }
  assert.ok(
    Number.isFinite(life.cart.position.x) &&
      Number.isFinite(life.cart.position.z),
  );
});
