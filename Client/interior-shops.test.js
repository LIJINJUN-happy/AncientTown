import test from "node:test";
import assert from "node:assert/strict";
import { hasInterior, INTERIOR_BUILDERS, INTERIORS } from "./interior.js";

const ids = [
  "pharmacy",
  "smith",
  "grainShop",
  "teahouse",
  "silkShop",
  "general",
];
const allIds = Object.keys(INTERIORS);
const extraIds = allIds.filter((id) => !ids.includes(id));

test("云溪原有六家特色店铺仍可进入，十二处新增建筑也已接入室内页", () => {
  assert.deepEqual(allIds.slice(0, 6), ids);
  assert.deepEqual(allIds, Object.keys(INTERIOR_BUILDERS));
  assert.equal(extraIds.length, 12);
  for (const id of allIds) {
    const room = INTERIORS[id];
    assert.equal(hasInterior(id), true);
    assert.equal(room.id, id);
    for (const key of [
      "name",
      "seal",
      "area",
      "subtitle",
      "keeper",
      "role",
      "badgeTitle",
      "badgeNote",
      "greeting",
      "exitLabel",
      "shopLabel",
      "footKicker",
      "footNote",
    ])
      assert.ok(room[key], `${id}.${key}`);
    assert.ok(room.greeting.length > 10);
    if (room.workSite) assert.ok(room.workLabel);
    if (extraIds.includes(id)) {
      assert.ok(room.workLabel, `${id}.workLabel`);
      assert.ok(room.shopReply, `${id}.shopReply`);
      assert.ok(room.workReply, `${id}.workReply`);
      assert.ok(room.chatter.length >= 2, `${id}.chatter`);
    }
  }
  assert.equal(INTERIORS.general.workSite, undefined);
  assert.equal(INTERIORS.pharmacy.workSite, "回春药铺");
  assert.equal(INTERIORS.smith.keeper, "铁山");
  assert.equal(INTERIORS.general.keeper, "周有余");
  assert.equal(INTERIORS.yunxiHotSpring.keeper, "白露");
  assert.equal(INTERIORS.yunxiPrefect.keeper, "周明远");
  assert.equal(INTERIORS.yunxiHuaman.guests.length, 3);
  assert.equal(INTERIORS.yamen.keeper, "宋怀民");
  assert.equal(INTERIORS.yunxiBunShop.keeper, "孟三娘");
  assert.equal(INTERIORS.yunxiArmory.keeper, "武平");
  assert.equal(hasInterior("bank"), false);
  assert.equal(hasInterior("home"), false);
  assert.equal(hasInterior("qinglanQinglou"), false);
});

for (const id of allIds) {
  test(`${id} 内景有主理与至少一名会走动的伙计，主理和固定人物不离开位置`, () => {
    const room = INTERIORS[id];
    const entry = INTERIOR_BUILDERS[id]();
    assert.ok(entry.scene.name.includes(room.name));
    assert.ok(entry.camera.isOrthographicCamera);
    assert.ok(entry.actors.length >= 2);
    const primaries = entry.actors.filter((actor) => actor.primary);
    const walkers = entry.actors.filter(
      (actor) => !actor.primary && !actor.fixed && actor.nodes.length > 1,
    );
    assert.equal(primaries.length, 1);
    assert.equal(primaries[0].name, room.keeper);
    assert.equal(primaries[0].role, room.role);
    assert.ok(walkers.length >= 1);
    assert.equal(
      new Set(entry.actors.map((actor) => actor.name)).size,
      entry.actors.length,
    );
    const primary = primaries[0];
    const start = entry.actors.map((actor) => actor.model.position.clone());
    for (const actor of entry.actors) {
      assert.equal(actor.model.children.length, 6);
      assert.ok(Math.abs(actor.model.position.x) < 7.4);
      assert.ok(actor.model.position.z > -4.6 && actor.model.position.z < 4.7);
    }
    let helperWalked = false;
    let helperWorked = false;
    let maxTravel = 0;
    for (let i = 0; i < 1000; i++) {
      entry.update(i * 0.05, false);
      walkers.forEach((actor) => {
        if (actor.walking) helperWalked = true;
        else helperWorked = true;
        maxTravel = Math.max(
          maxTravel,
          actor.model.position.distanceTo(start[entry.actors.indexOf(actor)]),
        );
      });
    }
    assert.ok(helperWalked, "helper should walk inside");
    assert.ok(helperWorked, "helper should stop and do tasks");
    assert.ok(maxTravel > 1.5, `helper should roam, moved ${maxTravel}`);
    assert.ok(
      primary.model.position.distanceTo(start[entry.actors.indexOf(primary)]) <
        0.001,
    );
    assert.ok(Number.isFinite(primary.model.rotation.y));
    entry.actors.forEach((actor, j) => {
      if ((actor.primary || actor.fixed) && actor !== primary)
        assert.ok(
          actor.model.position.distanceTo(start[j]) < 0.001,
          actor.name,
        );
    });
    let finite = true;
    entry.scene.traverse((object) => {
      if (object.isMesh && !Number.isFinite(object.position.x)) finite = false;
    });
    assert.ok(finite);
  });
}
