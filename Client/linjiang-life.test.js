import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTownById } from "./othertowns.js";
import { linjiangLandscape } from "./townpages.js";
import { linjiangActivities } from "./linjiang-life.js";

const linjiang = otherTownById.linjiang;

test("临江渔事 NPC 数据：插秧、分秧、垂钓与三叶扁舟", () => {
  const byId = Object.fromEntries(linjiang.npcs.map((npc) => [npc.id, npc]));
  assert.deepEqual(
    Object.keys(byId)
      .filter((id) => byId[id].activity)
      .sort(),
    ["ajie", "atan", "chunhe", "liuweng", "sawang", "tianbo", "xiaoling"],
  );
  assert.equal(byId.liuweng.activity, "fishing");
  assert.equal(byId.chunhe.activity, "planting");
  assert.equal(byId.tianbo.activity, "seedling");
  assert.equal(byId.atan.activity, "fishing");
  assert.equal(byId.ajie.activity, "rowing");
  assert.equal(byId.xiaoling.activity, "lotus");
  assert.equal(byId.sawang.activity, "castnet");
  assert.ok(linjiang.spots.some((spot) => spot.id === "hutian"));
  for (const npc of linjiang.npcs)
    assert.ok(npc.x >= 49 && npc.x <= 133 && npc.z >= 8 && npc.z <= 53, npc.id);
  for (const npc of Object.values(byId).filter((n) => n.activity))
    assert.ok(
      npc.pages.length >= 2 && npc.pages.every((p) => p.includes("｜")),
    );
});

test("临江活动层实例化三类渔事与鸭群，舟上 NPC 与路牌位置一起移动", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  const life = linjiangActivities(scene, linjiang.npcs);
  assert.equal(life.boats.length, 3);
  assert.deepEqual(life.boats.sort(), ["ajie", "sawang", "xiaoling"]);
  assert.equal(life.duckCount, 8);
  assert.equal(life.states.size, 7);
  assert.equal(life.models.length, 7);

  const boat = life.states.get("ajie");
  const start = { x: boat.x, z: boat.z };
  assert.ok(Number.isFinite(start.x) && Number.isFinite(start.z));
  life.update(5);
  assert.ok(Math.hypot(boat.x - start.x, boat.z - start.z) > 0.05);
  for (const state of life.states.values()) {
    assert.ok(Number.isFinite(state.x) && Number.isFinite(state.z));
    assert.ok(state.height > 0);
  }
  // 岸上的钓翁与田里的阿婶是原地活动，不随水波漂走。
  assert.equal(life.states.get("liuweng").x, 79.9);
  assert.equal(life.states.get("liuweng").z, 30.4);
  assert.equal(life.states.get("chunhe").x, 56.3);
  assert.equal(life.states.get("chunhe").z, 34.5);
  // 鸭群也会动，并且没有 NaN 位置。
  const duck = life.ducks[0].group;
  const d0 = { x: duck.position.x, z: duck.position.z };
  life.update(7);
  assert.ok(duck.position.x !== d0.x || duck.position.z !== d0.z);
  for (const d of life.ducks) {
    assert.ok(Number.isFinite(d.group.position.x));
    assert.ok(Number.isFinite(d.group.position.z));
  }
});
