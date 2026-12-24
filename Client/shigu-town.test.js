import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Scene } from "three";
import { otherTowns, otherTownById } from "./othertowns.js";
import { shiguTown } from "./shigu-town.js";
import { shiguLandscape } from "./shigu-scene.js";
import { createTownRoam } from "./town-roam.js";
import { chooseTownWeather } from "./town-atmosphere.js";
import { townBarkLines, TOWN_BARKS } from "./bark-lines.js";
import { interiorsForTown } from "./town-interiors.js";

test("石鼓镇并列为第四张独立镇页：十四处风物、十二位镇民、导览与入屋名册齐全", () => {
  assert.equal(otherTownById.shigu, shiguTown);
  assert.equal(otherTowns[2], shiguTown);
  assert.equal(shiguTown.file, "shigu.html");
  assert.equal(shiguTown.seal, "鼓");
  assert.equal(shiguTown.spots.length, 14);
  assert.equal(shiguTown.npcs.length, 12);
  assert.ok(shiguTown.intro.length > 60);
  assert.equal(shiguTown.highlights.length, 5);
  const ids = [...shiguTown.spots, ...shiguTown.npcs].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const spot of shiguTown.spots) {
    assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.z), spot.id);
    assert.ok(spot.pages.length >= 3 && spot.pages.every((p) => p.includes("｜")), spot.id);
    assert.ok(spot.height > 0, spot.id);
  }
  for (const npc of shiguTown.npcs) {
    assert.ok(Number.isFinite(npc.x) && Number.isFinite(npc.z), npc.id);
    assert.ok(npc.pages.length >= 2 && npc.pages.every((p) => p.includes("｜")), npc.id);
    assert.ok(npc.name.includes("·"), npc.id);
  }
  assert.ok(shiguTown.spots.some((s) => s.name === "石鼓台"));
  assert.ok(shiguTown.npcs.some((n) => n.name.includes("祝九")));
  assert.deepEqual(Object.keys(interiorsForTown("shigu")), ["shiguSaltStore", "shiguTea", "shiguDrumTower"]);
  for (const room of Object.values(interiorsForTown("shigu")))
    assert.ok(shiguTown.spots.some((s) => s.id === room.spotId), room.id);
});

test("石鼓镇外景：沙丘围盆、盐井、盐仓、晒盐坡、石鼓台、石鼓楼与茶摊都落进场景", () => {
  const scene = new Scene();
  shiguLandscape(scene);
  const styles = scene.children.map((o) => o.userData.style).filter(Boolean);
  const count = (name) => styles.filter((s) => s === name).length;
  assert.equal(count("shigu-salt-house"), 34);
  assert.equal(count("shigu-salt-warehouse"), 1);
  assert.equal(count("shigu-old-store"), 1);
  assert.equal(count("shigu-drum-terrace"), 1);
  assert.equal(count("shigu-drum-tower"), 1);
  assert.equal(count("shigu-tea-stall"), 1);
  assert.equal(count("shigu-council-shed"), 1);
  assert.equal(count("shigu-salt-pans"), 1);
  assert.equal(count("shigu-town-gate"), 1);
  assert.equal(count("shigu-salt-well"), 1);
  assert.equal(count("shigu-crescent-spring"), 1);
  assert.equal(count("shigu-camel"), 3);
  assert.equal(count("shigu-cactus"), 41);
  assert.equal(count("shigu-cactus-ball"), 26);
  assert.equal(count("shigu-dead-tree"), 2);
  assert.equal(count("shigu-lizard"), 2);
  assert.equal(count("shigu-harbor"), 0);
  assert.ok(count("shigu-dune") >= 70);
  // 月牙泉：一弯 animated lake + 遮出月牙的沙舌（townGround 同类旱土贴图）。
  assert.ok(scene.userData.shiguSpring && scene.userData.shiguSpring.rx > 8);
  assert.equal(scene.children.find((o) => o.name === "月牙泉水面").userData.surface, "lake");
  assert.equal(scene.children.find((o) => o.name === "月牙泉沙舌").userData.surface, "grass");
  // 34 栋盐埠民居都是错缝红砖房 + 草棚顶，不是青岚那种石基灰瓦楼。
  const brickHouses = scene.children.filter(
    (o) => o.userData.style === "shigu-salt-house",
  );
  assert.ok(brickHouses.every((o) => o.userData.masonry === "red-brick"));
  assert.ok(brickHouses.every((o) => o.userData.roofStyle === "thatch"));
  assert.ok(
    scene.children.some((o) => o.userData.style === "shigu-salt-warehouse"),
    "盐仓也改用红砖砌墙、草棚顶",
  );
  const warehouse = scene.children.find(
    (o) => o.userData.style === "shigu-salt-warehouse",
  );
  assert.equal(warehouse.userData.roofStyle, "thatch");
  assert.equal(scene.children.find((o) => o.userData.style === "shigu-old-store").userData.masonry, "red-brick");
  // 河道、栈桥与泊船都撤掉了；石鼓是四围沙丘的一只盐盆。
  assert.equal(scene.userData.shiguBoats, undefined);
  assert.equal(scene.userData.shiguRoam.river, undefined);
  assert.ok(scene.userData.shiguGlows.length > 80);
  assert.ok(scene.getObjectByName("石鼓面"));
  // 所有几何都是有限数（node 下无贴图也能正常合批）。
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < Math.min(pos.count, 120); i++)
      assert.ok(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)), obj.name || "mesh");
  });
  const html = readFileSync(new URL("./shigu.html", import.meta.url), "utf8");
  assert.match(html, /data-town="shigu"/);
  assert.match(html, /\/town-page\.js/);
  assert.doesNotMatch(html, /<svg\b/);
});

test("石鼓镇入镇漫步：出生点可走，盐仓 / 盐池 / 盐井 / 月牙泉挡人，望沙亭台基可上，四围沙丘内是盆地", () => {
  const scene = new Scene();
  shiguLandscape(scene);
  const map = createTownRoam("shigu", scene);
  const [vx, vz] = shiguTown.visitor;
  assert.equal(map.pass(vx, vz, 0), true);
  assert.ok(map.route(vx, vz, vx, vz) !== null);
  for (const spot of shiguTown.spots) {
    const path = map.route(vx, vz, spot.x, spot.z);
    assert.ok(path !== null, `走不到 ${spot.id}`);
    for (const [x, z] of path) assert.equal(map.pass(x, z, 0), true, `${spot.id} 的路线`);
  }
  for (const npc of shiguTown.npcs)
    assert.ok(map.route(vx, vz, npc.x, npc.z) !== null, `走不到 ${npc.id}`);
  assert.equal(map.pass(-20, 0, 0), true); // 主街
  assert.equal(map.pass(-20, -7, 0), false); // 盐仓屋基
  assert.equal(map.pass(-52, -9, 0), false); // 晒盐坡盐池
  assert.equal(map.pass(-10, 28, 0), true); // 河道已撤，原河心的东段是盆地里的盐霜旱地
  assert.equal(map.pass(1.2, 25.0, 0), false); // 石鼓盐井的井台
  assert.equal(map.pass(-1.2, 21.3, 0), true); // 盐井风物点
  assert.equal(map.pass(-29, 27.2, 0), false); // 月牙泉水心
  assert.equal(map.pass(-30, 22.1, 0), true); // 月牙泉北岸的风物点
  assert.equal(map.pass(-25.8, -30.1, 0), false); // 北面空地上的骆驼
  assert.equal(map.pass(-45, -30, 0), false); // 北面沙丘脚下的仙人掌
  assert.equal(map.pass(-41.8, -29.4, 0), false); // 较靠沙丘的一株柱状仙人掌
  assert.equal(map.pass(-38, -33, 0), false); // 仙人掌球
  assert.equal(map.pass(-44.6, -33, 0), false); // 枯树
  assert.equal(map.pass(10.2, -34.8, 0), false); // 蜥蜴
  assert.ok(map.groundAt(41, 16.5) > 0.2); // 望沙亭台基
  assert.equal(map.pass(41, 16.5, 0), true);
});

test("石鼓镇天色与短话：昼晴 / 盐雾 / 夜 / 夜雾四套天色，十二人逐人五句短话", () => {
  const mistDay = [0, 1, 2, 3, 4, 5, 6].find((d) => chooseTownWeather("shigu", 15, d) === "mist");
  const clearDay = [0, 1, 2, 3, 4, 5, 6].find((d) => chooseTownWeather("shigu", 15, d) === "day");
  assert.ok(mistDay !== undefined && clearDay !== undefined);
  assert.equal(chooseTownWeather("shigu", 21, mistDay), "nightMist");
  assert.equal(chooseTownWeather("shigu", 21, clearDay), "night");
  assert.equal(Object.keys(TOWN_BARKS.shigu).length, 12);
  for (const npc of shiguTown.npcs) {
    const lines = townBarkLines("shigu", npc.id);
    assert.equal(lines.length, 5, npc.id);
    assert.equal(new Set(lines).size, 5, npc.id);
    assert.ok(lines.every((l) => Array.from(l).length <= 48), npc.id);
  }
});
