import test from "node:test";
import assert from "node:assert/strict";
import { otherTownById } from "./othertowns.js";
import {
  interiorsForTown,
  TOWN_INTERIORS,
  TOWN_INTERIOR_BUILDERS,
} from "./town-interiors.js";
import { INTERIORS } from "./interior.js";

const oldRooms = {
  qinglan: ["qinglanInn", "qinglanMill", "qinglanStoneShop"],
  linjiang: ["tingchao", "hudongXiu", "yuhang"],
  shigu: [],
};
const expected = {
  qinglan: [
    ...oldRooms.qinglan,
    "qinglanAcademy",
    "qinglanQinglou",
    "qinglanOpera",
    "qinglanCasino",
    "qinglanFlowerShop",
    "qinglanPaintingShop",
    "qinglanWeavingShop",
    "qinglanPrison",
    "qinglanRestaurant",
    "qinglanMountainShrine",
    "qinglanInkWorkshop",
    "qinglanQinglou2",
    "qinglanQinglou3",
    "qinglanDaoist",
  ],
  linjiang: [
    ...oldRooms.linjiang,
    "linjiangGate",
    "linjiangFishMarket",
    "linjiangRiceSale",
    "linjiangGranary",
    "linjiangRuinedTemple",
    "linjiangWinery",
    "linjiangLanternShop",
    "linjiangRiceWineShop",
    "linjiangBuddhistTemple",
  ],
  shigu: ["shiguSaltStore", "shiguTea", "shiguDrumTower"],
};

test("青岚 15 处、临江 12 处、石鼓 3 处可入屋；老路牌与新增名册齐全，不与云溪内景撞名", () => {
  assert.deepEqual(Object.keys(TOWN_INTERIORS), [
    ...expected.qinglan,
    ...expected.linjiang,
    ...expected.shigu,
  ]);
  assert.deepEqual(
    Object.keys(TOWN_INTERIOR_BUILDERS).sort(),
    Object.keys(TOWN_INTERIORS).sort(),
  );
  for (const [townId, ids] of Object.entries(expected)) {
    assert.deepEqual(Object.keys(interiorsForTown(townId)), ids);
    const town = otherTownById[townId];
    for (const id of ids) {
      const room = TOWN_INTERIORS[id];
      assert.equal(room.id, id);
      assert.equal(room.townId, townId);
      if (room.spotId)
        assert.ok(
          town.spots.some((spot) => spot.id === room.spotId),
          `${id} spotId`,
        );
      assert.equal(Object.hasOwn(INTERIORS, id), false);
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
        "workLabel",
        "footKicker",
        "footNote",
        "workReply",
        "shopReply",
        "accent",
      ])
        assert.ok(room[key], `${id}.${key}`);
      assert.ok(room.greeting.length > 10, `${id}.greeting`);
      if (!oldRooms[townId].includes(id)) {
        assert.ok(room.chatter.length >= 2, `${id}.chatter`);
        assert.ok(Array.isArray(room.helper?.lines), `${id}.helper.lines`);
      }
    }
  }
  for (const old of [...oldRooms.qinglan, ...oldRooms.linjiang])
    assert.ok(TOWN_INTERIORS[old].spotId);
  assert.deepEqual(interiorsForTown("unknown"), {});
  assert.equal(TOWN_INTERIORS.qinglanInn.keeper, "柳伯");
  assert.equal(TOWN_INTERIORS.tingchao.keeper, "潮生");
  assert.equal(TOWN_INTERIORS.qinglanAcademy.keeper, "裴清远");
  assert.equal(TOWN_INTERIORS.linjiangGate.keeper, "程渡");
  assert.equal(TOWN_INTERIORS.qinglanQinglou.helper.name, "阿棠");
  assert.ok(TOWN_INTERIORS.qinglanQinglou.women.length >= 6);
  // 倚翠楼三层用楼层字段串起来；二层、三层不出现在镇页的入屋列表里。
  assert.equal(TOWN_INTERIORS.qinglanQinglou.nextFloor, "qinglanQinglou2");
  assert.equal(TOWN_INTERIORS.qinglanQinglou2.floorParent, "qinglanQinglou");
  assert.equal(TOWN_INTERIORS.qinglanQinglou2.prevFloor, "qinglanQinglou");
  assert.equal(TOWN_INTERIORS.qinglanQinglou2.nextFloor, "qinglanQinglou3");
  assert.equal(TOWN_INTERIORS.qinglanQinglou3.floorParent, "qinglanQinglou");
  assert.equal(TOWN_INTERIORS.qinglanQinglou3.prevFloor, "qinglanQinglou2");
  assert.equal(TOWN_INTERIORS.qinglanQinglou3.keeper, "云舒");
  assert.match(TOWN_INTERIORS.qinglanQinglou3.role, /头牌/);
  assert.equal(TOWN_INTERIORS.qinglanDaoist.keeper, "玄微");
  assert.equal(TOWN_INTERIORS.linjiangRiceWineShop.keeper, "陶春娘");
  assert.equal(TOWN_INTERIORS.linjiangBuddhistTemple.keeper, "慧明");
  assert.equal(TOWN_INTERIORS.qinglanDaoist.spotId, "qinglanDaoist");
  assert.equal(
    TOWN_INTERIORS.linjiangBuddhistTemple.spotId,
    "linjiangBuddhistTemple",
  );
});

for (const id of Object.keys(TOWN_INTERIORS)) {
  test(`${id} 内景：主理守位，至少一名伙计在青岚/临江的屋里巡走干活`, () => {
    const room = TOWN_INTERIORS[id];
    const entry = TOWN_INTERIOR_BUILDERS[id]();
    assert.ok(entry.scene.name.includes(room.name));
    assert.ok(entry.camera.isOrthographicCamera);
    const primaries = entry.actors.filter((actor) => actor.primary);
    const walkers = entry.actors.filter(
      (actor) => !actor.primary && !actor.fixed && actor.nodes.length > 1,
    );
    assert.equal(primaries.length, 1);
    assert.ok(walkers.length >= 1);
    assert.equal(primaries[0].name, room.keeper);
    assert.equal(primaries[0].role, room.role);
    assert.equal(
      new Set(entry.actors.map((actor) => actor.name)).size,
      entry.actors.length,
    );
    const start = entry.actors.map((actor) => actor.model.position.clone());
    let walked = false;
    let worked = false;
    let maxTravel = 0;
    for (let i = 0; i < 1000; i++) {
      entry.update(i * 0.05, false);
      walkers.forEach((actor) => {
        if (actor.walking) walked = true;
        else worked = true;
        maxTravel = Math.max(
          maxTravel,
          actor.model.position.distanceTo(start[entry.actors.indexOf(actor)]),
        );
      });
    }
    assert.ok(walked, "helper should walk");
    assert.ok(worked, "helper should stop and do tasks");
    assert.ok(maxTravel > 1.5, `helper should roam, moved ${maxTravel}`);
    entry.actors.forEach((actor, j) => {
      assert.equal(actor.model.children.length, 6);
      assert.ok(Math.abs(actor.model.position.x) < 7.4);
      assert.ok(actor.model.position.z > -4.6 && actor.model.position.z < 4.7);
      assert.ok(Number.isFinite(actor.model.position.x));
      if (actor.primary || actor.fixed) {
        assert.ok(
          actor.model.position.distanceTo(start[j]) < 0.001,
          `${actor.name} should hold a station`,
        );
      }
    });
    if (id === "tingchao") {
      assert.equal(entry.actors.length, 3);
      assert.ok(
        entry.actors.some((actor) => actor.fixed && actor.name === "闻声"),
      );
    }
    if (id === "qinglanQinglou") {
      assert.ok(entry.actors.length >= 4);
      assert.ok(
        entry.actors.every((actor) => actor.talkLines?.length || actor.primary),
      );
    }
  });
}

test("两镇内堂的错缝地板均在墙脚之内，首尾没有半块悬空", () => {
  for (const build of Object.values(TOWN_INTERIOR_BUILDERS)) {
    const { scene } = build();
    const tiles = scene.getObjectsByProperty("name", "内堂地面");
    assert.ok(tiles.length > 0, scene.name);
    for (const { scale, position } of tiles) {
      assert.ok(Math.abs(position.x) + scale.x / 2 <= 7.45, scene.name);
      assert.ok(Math.abs(position.z + 0.1) + scale.z / 2 <= 5.08, scene.name);
    }
  }
});
