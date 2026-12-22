import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { hasInterior, INTERIOR_BUILDERS, INTERIORS } from "./interior.js";

const ids = [
  "pharmacy",
  "smith",
  "grainShop",
  "teahouse",
  "silkShop",
  "general",
];

test("六家特色店铺可进入，且各有专属主理、招呼与操作文案", () => {
  assert.deepEqual(Object.keys(INTERIORS), ids);
  assert.deepEqual(Object.keys(INTERIOR_BUILDERS), ids);
  for (const id of ids) {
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
  }
  assert.equal(INTERIORS.general.workSite, undefined);
  assert.equal(INTERIORS.pharmacy.workSite, "回春药铺");
  assert.equal(INTERIORS.smith.keeper, "铁山");
  assert.equal(INTERIORS.general.keeper, "周有余");
  assert.equal(hasInterior("bank"), false);
  assert.equal(hasInterior("home"), false);
});

for (const id of ids) {
  test(`${id} 内景有主理与至少一名会走动的伙计，掌柜守台不动`, () => {
    const room = INTERIORS[id];
    const entry = INTERIOR_BUILDERS[id]();
    assert.ok(entry.scene.name.includes(room.name));
    assert.ok(entry.camera.isOrthographicCamera);
    assert.ok(entry.actors.length >= 2);
    const primaries = entry.actors.filter((actor) => actor.primary);
    const helpers = entry.actors.filter((actor) => !actor.primary);
    assert.equal(primaries.length, 1);
    assert.equal(primaries[0].name, room.keeper);
    assert.equal(primaries[0].role, room.role);
    assert.ok(helpers.length >= 1);
    assert.equal(
      new Set(entry.actors.map((actor) => actor.name)).size,
      entry.actors.length,
    );
    const primary = primaries[0];
    const start = primary.model.position.clone();
    for (const actor of entry.actors) {
      assert.equal(actor.model.children.length, 6);
      assert.ok(Math.abs(actor.model.position.x) < 7.4);
      assert.ok(actor.model.position.z > -4.6 && actor.model.position.z < 4.7);
    }
    let helperWalked = false;
    let helperWorked = false;
    let maxTravel = 0;
    const helperStart = helpers.map((actor) => actor.model.position.clone());
    for (let i = 0; i < 1000; i++) {
      entry.update(i * 0.05, false);
      helpers.forEach((actor, j) => {
        if (actor.walking) helperWalked = true;
        else helperWorked = true;
        maxTravel = Math.max(
          maxTravel,
          actor.model.position.distanceTo(helperStart[j]),
        );
      });
    }
    assert.ok(helperWalked, "helper should walk inside");
    assert.ok(helperWorked, "helper should stop and do tasks");
    assert.ok(maxTravel > 1.5, `helper should roam, moved ${maxTravel}`);
    assert.ok(primary.model.position.distanceTo(start) < 0.001);
    assert.ok(Number.isFinite(primary.model.rotation.y));
    let finite = true;
    entry.scene.traverse((object) => {
      if (object.isMesh && !Number.isFinite(object.position.x)) finite = false;
    });
    assert.ok(finite);
  });
}
