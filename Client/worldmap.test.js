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
  limits,
  waters,
} from "./worldmap.js";

test("云溪舆图只保留本镇：县衙、南市两处新地标接入 places", () => {
  assert.deepEqual(
    exploreGroups.flatMap((g) => g.ids).sort(),
    Object.keys(explorePlaces).sort(),
  );
  for (const group of exploreGroups)
    for (const id of group.ids) {
      const spot = explorePlaces[id];
      assert.ok(spot && spot.pages.length >= 2, id);
      assert.ok(
        spot.x >= limits.west &&
          spot.x <= limits.east &&
          spot.z >= limits.north &&
          spot.z <= limits.south,
        id,
      );
      assert.deepEqual(places[id], [spot.name, spot.x, spot.z]);
    }
  assert.deepEqual(limits, { west: -62, east: 62, north: -58, south: 72 });
  assert.deepEqual(waters, []);
  assert.equal(inWater(98, 36), false); // 落星湖不在这张地图
  assert.equal(places.qinglan, undefined); // 青岚镇与临江镇改为独立页面
  assert.equal(places.linjiang, undefined);
});

test("县衙与南市可走到、能引路，邻镇旧坐标不再属于云溪世界", () => {
  const scene = new Scene();
  landscape(scene);
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);

  assert.equal(grid.pass(118.01, 16), false);
  assert.equal(grid.pass(0, -58.01), false);
  assert.equal(grid.pass(-75, -16), false); // 青岚镇留在了自己的页面
  assert.equal(grid.pass(84, 26.2), false); // 落星湖留在了临江镇页面
  assert.equal(grid.pass(86, 20), false);

  for (const [id, spot] of Object.entries(explorePlaces)) {
    assert.ok(grid.pass(spot.x, spot.z), id + " should be walkable");
    assert.ok(grid.route(spot.x, spot.z, 1), id + " should be reachable");
    hero.x = spot.x;
    hero.z = spot.z;
    assert.equal(
      interactions(hero),
      id,
      id + " should be the nearby interaction",
    );
  }
});

test("县衙院墙、牌坊柱仍挡住通行，正门与镇内主街保持可通行", () => {
  const scene = new Scene();
  landscape(scene);
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(scene, hero);
  assert.equal(grid.pass(-9.3, -42), false);
  assert.equal(grid.pass(0, -48.35), false);
  assert.equal(grid.pass(0, -34.2), true);
  assert.equal(grid.pass(0, -40.5), true);
  assert.equal(grid.pass(0, 35.95), true);
  assert.equal(grid.pass(2.6, 35.95), false);
  assert.equal(grid.pass(0, 16), true);
});
