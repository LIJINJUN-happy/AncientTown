import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { landscape } from "./land.js";
import { roads } from "./roads.js";
import { createJourney, interactions } from "./journey.js";
import { places } from "./story.js";
import {
  exploreGroups,
  explorePlaces,
  inWater,
  lake,
  limits,
} from "./worldmap.js";

test("三镇山川舆图：八个探索点都在界内、不在湖中，并接入 places", () => {
  assert.deepEqual(
    exploreGroups.flatMap((g) => g.ids).sort(),
    Object.keys(explorePlaces).sort(),
  );
  for (const group of exploreGroups)
    for (const id of group.ids) {
      const spot = explorePlaces[id];
      assert.ok(spot && spot.pages.length >= 2, id);
      assert.ok(group.area === spot.area || group.area === "山川江湖", id);
      assert.ok(
        spot.x >= limits.west &&
          spot.x <= limits.east &&
          spot.z >= limits.north &&
          spot.z <= limits.south,
        id,
      );
      assert.equal(inWater(spot.x, spot.z), false, id);
      assert.deepEqual(places[id], [spot.name, spot.x, spot.z]);
    }
  assert.equal(limits.west, -116);
  assert.equal(limits.east, 118);
  assert.equal(limits.north, -58);
  assert.equal(limits.south, 52);
  assert.deepEqual(lake, { x: 98, z: 36, rx: 18.5, rz: 11.5 });
});

test("新地标都能走到、能引路，落星湖不可穿行且仍在边界内", () => {
  const scene = new Scene();
  landscape(scene);
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);

  assert.equal(grid.pass(98, 36), false); // 湖心
  assert.equal(grid.pass(98, 25), false); // 湖北岸浅水
  assert.equal(grid.pass(86, 20), true); // 镇内可达
  assert.equal(grid.pass(118.01, 16), false); // 新东界
  assert.equal(grid.pass(0, -58.01), false); // 新北界

  for (const [id, spot] of Object.entries(explorePlaces)) {
    assert.ok(grid.pass(spot.x, spot.z), id + " should be walkable");
    const path = grid.route(spot.x, spot.z, 1);
    assert.ok(path, id + " should be reachable");
    // 依次抵达，下一段从上一处继续验证三镇彼此连通。
    hero.x = spot.x;
    hero.z = spot.z;
    assert.equal(
      interactions(hero),
      id,
      id + " should be the nearby interaction",
    );
  }

  // 青岚镇与临江镇是独立建筑做法，不再复用云溪镇的粉墙黛瓦屋：
  // 12 栋山居石木楼、9 栋临湖商埠屋、1 座听潮楼、1 座湖畔亭。
  const built = scene.children.filter((o) => o.userData.style);
  const count = (style) =>
    built.filter((o) => o.userData.style === style).length;
  assert.equal(count("qinglan-mountain"), 12);
  assert.equal(count("linjiang-water"), 9);
  assert.equal(count("linjiang-tower"), 1);
  assert.equal(count("linjiang-pavilion"), 1);
  for (const o of built)
    if (o.userData.house)
      assert.ok(o.userData.house.w > 0 && o.userData.house.d > 0);
});

test("县衙与牌坊的院墙、门柱挡路，但正门与各镇主街保持可通行", () => {
  const scene = new Scene();
  landscape(scene);
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);
  // 县衙院墙挡住两侧与后院；正门前广场、仪门内院可通行。
  assert.equal(grid.pass(-9.3, -42), false);
  assert.equal(grid.pass(0, -48.35), false);
  assert.equal(grid.pass(0, -34.2), true);
  assert.equal(grid.pass(0, -40.5), true);
  // 南市牌坊中孔可通过，柱脚挡住。
  assert.equal(grid.pass(0, 35.95), true);
  assert.equal(grid.pass(2.6, 35.95), false);
  // 青岚 / 临江主街的中孔。
  assert.equal(grid.pass(-66.8, -16), true);
  assert.equal(grid.pass(69.8, 16), true);
  assert.equal(grid.pass(69.8 - 2.7, 16), false);
});
