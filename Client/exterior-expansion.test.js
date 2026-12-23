import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape } from "./land.js";
import { roads } from "./roads.js";
import { createJourney } from "./journey.js";
import { explorePlaces, limits } from "./worldmap.js";
import { INTERIORS } from "./interior.js";
import { YUNXI_EXTERIOR } from "./yunxi-expansion.js";
import {
  QINGLAN_EXTERIOR,
  QINGLAN_SOUTH_BRIDGES,
} from "./qinglan-expansion.js";
import { LINJIANG_EXTERIOR } from "./linjiang-expansion.js";
import { qinglanLandscape, linjiangLandscape } from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import { otherTownById } from "./othertowns.js";
import { extraTownSpots } from "./town-expansion-spots.js";

const NEW_FACILITIES = [
  "道教堂",
  "佛教寺庙",
  "兵器库",
  "米酒铺",
  "馒头铺",
  "马棚",
  "牛棚",
  "羊圈",
  "梯田",
];

test("三镇外景补齐：云溪 13 处、青岚 15 处、临江 9 处，九类新设施全部有实体外景", () => {
  assert.equal(YUNXI_EXTERIOR.length, 13);
  assert.equal(QINGLAN_EXTERIOR.length, 15);
  assert.equal(LINJIANG_EXTERIOR.length, 9);
  assert.deepEqual(
    [...YUNXI_EXTERIOR, ...QINGLAN_EXTERIOR, ...LINJIANG_EXTERIOR]
      .map((entry) => entry.name)
      .filter((name) => NEW_FACILITIES.includes(name))
      .sort(),
    [...NEW_FACILITIES].sort(),
  );
  for (const id of [
    "yunxiHotSpring",
    "yunxiWaterfall",
    "yunxiPrefect",
    "yunxiOutpost",
    "yunxiNoodle",
    "yunxiHuaman",
    "yunxiExecutionGround",
    "yunxiShadowPuppet",
    "yunxiPawnshop",
    "yunxiWangfu",
  ]) {
    assert.ok(INTERIORS[id], id);
    assert.ok(
      YUNXI_EXTERIOR.some((entry) => entry.id === id),
      id + "外景",
    );
  }
  for (const townId of ["qinglan", "linjiang"]) {
    const exteriors =
      townId === "qinglan" ? QINGLAN_EXTERIOR : LINJIANG_EXTERIOR;
    const spots = extraTownSpots(townId);
    assert.equal(spots.length, exteriors.length);
    for (const entry of exteriors)
      assert.ok(
        otherTownById[townId].spots.some((spot) => spot.id === entry.id),
        `${townId}.${entry.id} 风物牌`,
      );
  }
  assert.equal(otherTownById.qinglan.spots.length, 22);
  assert.equal(otherTownById.linjiang.spots.length, 20);
});

test("云溪南市与北衙西巷：13 栋新外景全可走到，新增室内门额可从地图风物步入", () => {
  const scene = new Scene();
  landscape(scene);
  const places = scene.children
    .filter((object) => object.userData.place)
    .map((object) => object.userData.place);
  assert.deepEqual(
    [...new Set(places)].sort(),
    YUNXI_EXTERIOR.map((entry) => entry.id).sort(),
  );
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);
  for (const entry of YUNXI_EXTERIOR) {
    const spot = explorePlaces[entry.id];
    assert.ok(spot, entry.id + " 应有风物牌");
    assert.equal(grid.pass(entry.x, entry.z, 0), false, entry.id + " 屋基");
    assert.equal(grid.pass(spot.x, spot.z, 0.03), true, entry.id + " 门前落脚");
    assert.ok(
      grid.route(spot.x, spot.z, 1) !== null,
      entry.id + " 应有可达路线",
    );
    assert.ok(
      scene.children.some((obj) => obj.name === `牌匾 · ${entry.name}`),
      entry.name + " 完整木匾",
    );
  }
  assert.equal(limits.south, 72);
  assert.equal(QINGLAN_SOUTH_BRIDGES.length, 2);
});

test("青岚南岸与临江西津坊：新屋盖得住人，门前和全部风物都能走到", () => {
  for (const [id, build, exteriors] of [
    ["qinglan", qinglanLandscape, QINGLAN_EXTERIOR],
    ["linjiang", linjiangLandscape, LINJIANG_EXTERIOR],
  ]) {
    const scene = new Scene();
    build(scene);
    const roam = createTownRoam(id, scene);
    const visitor = otherTownById[id].visitor;
    const surfaces = scene.children
      .filter((object) => object.userData.place)
      .map((object) => object.userData.place);
    const builtIds = exteriors
      .filter((entry) => !entry.gate)
      .map((entry) => entry.id)
      .sort();
    assert.deepEqual([...new Set(surfaces)].sort(), builtIds);
    for (const spot of extraTownSpots(id)) {
      assert.ok(
        roam.route(visitor[0], visitor[1], spot.x, spot.z) !== null,
        spot.id,
      );
      assert.equal(roam.pass(spot.x, spot.z, 0.03), true, spot.id + " 门前");
    }
    for (const entry of exteriors) {
      if (entry.gate) continue;
      assert.equal(
        roam.pass(entry.x, entry.z, 0),
        false,
        `${id}.${entry.id} 屋基`,
      );
      assert.ok(
        scene.children.some((obj) => obj.name === `牌匾 · ${entry.name}`),
        `${id}.${entry.name} 完整木匾`,
      );
    }
  }
});

test("云溪西北角靖王府：28×20 重门深院，朱墙重檐，正门、银安殿与室内都可到", () => {
  const mansion = YUNXI_EXTERIOR.find((entry) => entry.id === "yunxiWangfu");
  assert.ok(mansion);
  assert.equal(mansion.name, "靖王府");
  assert.deepEqual(
    [mansion.x, mansion.z, mansion.w, mansion.d],
    [-47.2, -45.6, 28, 20],
  );
  assert.ok(mansion.w * mansion.d >= 560, "府邸建筑面积应远超普通民房");
  assert.ok(mansion.x - mansion.w / 2 < limits.west + 1, "应靠西侧镇界");
  assert.equal(explorePlaces.yunxiWangfu.area, "北衙西巷");

  const scene = new Scene();
  landscape(scene);
  const mesh = scene.children.find(
    (object) => object.userData.place === "yunxiWangfu",
  );
  assert.ok(mesh);
  assert.equal(mesh.userData.house.w, 28);
  assert.equal(mesh.userData.house.d, 20);
  assert.ok(mesh.userData.mansion.courtyard);
  assert.ok(
    mesh.userData.roofs.length >= 7,
    "门屋、东西厢房、重檐正殿与后罩楼都有屋顶",
  );
  assert.ok(mesh.userData.lanterns.length >= 8);
  assert.ok(scene.children.some((o) => o.name === "牌匾 · 靖王府"));
  assert.ok(scene.children.some((o) => o.name === "牌匾 · 银安殿"));
  assert.match(explorePlaces.yunxiWangfu.pages.join(" "), /石狮/);

  assert.equal(INTERIORS.yunxiWangfu.name, "靖王府");
  assert.equal(INTERIORS.yunxiWangfu.keeper, "傅安");
  assert.equal(INTERIORS.yunxiWangfu.helper.name, "青梧");

  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);
  const spot = explorePlaces.yunxiWangfu;
  assert.equal(grid.pass(mansion.x, mansion.z, 0), false);
  assert.equal(grid.pass(spot.x, spot.z, 0.03), true);
  assert.ok(grid.routeFrom(hero.x, hero.z, spot.x, spot.z, 1));
});
