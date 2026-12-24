import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { otherTownById } from "./othertowns.js";
import {
  islandWalk,
  linjiangLandscape,
  qinglanLandscape,
} from "./townpages.js";
import { createTownRoam } from "./town-roam.js";
import { shiguLandscape } from "./shigu-scene.js";

function setup(id) {
  const scene = new Scene();
  if (id === "qinglan") qinglanLandscape(scene);
  else if (id === "linjiang") linjiangLandscape(scene);
  else shiguLandscape(scene);
  return createTownRoam(id, scene);
}

test("入镇漫步地图：两镇出生点可行走，屋基/水面/山石挡住人，普通与桥面高度合理", () => {
  for (const id of ["qinglan", "linjiang", "shigu"]) {
    const town = otherTownById[id];
    const map = setup(id);
    const [vx, vz] = town.visitor;
    assert.equal(map.pass(vx, vz, 0), true, id + " spawn must be walkable");
    assert.ok(map.route(vx, vz, vx, vz) !== null, id + " spawn route");
    // 两镇各自的客栈/茶楼中心都被屋基挡住。
    for (const houseSpot of town.spots.filter(
      (spot) => spot.id.includes("Inn") || spot.id === "chaosheng",
    ))
      assert.equal(map.pass(houseSpot.x, houseSpot.z, 0), false, houseSpot.id);
  }
  const q = setup("qinglan");
  assert.equal(q.pass(-104, -20.2, 0), false); // 石木屋
  assert.equal(q.pass(-46.2, -7.3, 0), true); // 水磨石桥
  assert.equal(q.pass(-46.2, -5.2, 0), false); // 桥外溪水
  assert.ok(q.groundAt(-46.2, -7.3) > 0.3);
  assert.ok(q.groundAt(-43, -26) > 0.09); // 采石场院地

  const l = setup("linjiang");
  assert.equal(l.pass(73.6, 13.2, 0), false); // 商埠屋基
  assert.equal(l.pass(98, 36, 0), false); // 落星湖心
  assert.equal(l.pass(100.25, 33.5, 0), true); // 通往落星岛的木栈
  assert.equal(l.pass(86, 23.25, 0), true); // 南水巷桥
  assert.ok(l.groundAt(86, 23.25) > 0.3);
  assert.ok(l.groundAt(100.25, 33.5) > 0.1);
  assert.equal(l.pass(125, 33, 0), false); // 湖东石峰

  // 石鼓镇：镇心主街可走，盐仓、盐池与河面挡人，栈桥与归帆亭台基可上人。
  const s = setup("shigu");
  assert.equal(s.pass(-20, 0, 0), true); // 主街
  assert.equal(s.pass(-20, -7, 0), false); // 盐仓屋基
  assert.equal(s.pass(-52, -9, 0), false); // 晒盐坡盐池
  assert.equal(s.pass(-30, 28, 0), false); // 河心
  assert.equal(s.pass(2, 25.5, 0), true); // 石鼓渡栈桥
  assert.ok(s.groundAt(2, 25.5) > 0.07);
  assert.ok(s.groundAt(41, 16.5) > 0.2); // 归帆亭台基
});

test("入镇漫步寻路：出生点到所有风物点与岸上 NPC 都有折线路线", () => {
  for (const id of ["qinglan", "linjiang", "shigu"]) {
    const town = otherTownById[id];
    const map = setup(id);
    const [vx, vz] = town.visitor;
    for (const spot of town.spots) {
      const path = map.route(vx, vz, spot.x, spot.z);
      assert.ok(path !== null, `${id}.${spot.id} should be reachable`);
      for (const [x, z] of path)
        assert.equal(map.pass(x, z, 0), true, `${id}.${spot.id}`);
    }
    for (const npc of town.npcs) {
      // 三个划舟的人始终在落星湖里，陆地步行不追船；其余人物都应能走到。
      if (id === "linjiang" && ["ajie", "xiaoling", "sawang"].includes(npc.id))
        continue;
      assert.ok(
        map.route(vx, vz, npc.x, npc.z) !== null,
        `${id}.${npc.id} should be reachable`,
      );
    }
  }
});

test("入镇漫步寻路：穿过南水巷、湖岸和木栈可上落星岛，且不会在湖心取巧", () => {
  const town = otherTownById.linjiang;
  const map = setup("linjiang");
  const [vx, vz] = town.visitor;
  const surface = map.route(vx, vz, 100, 35.8);
  assert.ok(surface && surface.length >= 4);
  for (const [x, z] of surface) assert.equal(map.pass(x, z, 0), true);
  // 路线必须经过湖畔石岸 → 弧形木栈 → 岛南岸这一段，而不是横渡湖面。
  assert.ok(
    surface.some(([x, z]) => x >= 94 && x <= 100.4 && z >= 23.9 && z < 34),
  );
  // 石桥与岛岸连通，能到达岛的南岸落脚处；但岛亭中心本身是障碍。
  assert.equal(map.pass(100.25, 33.5, 0.15), true);
  assert.equal(map.pass(100, 35.8, 0), false);
});

test("落星岛每块栈板中心都能落脚，木栈模型与步行高度一致", () => {
  const map = setup("linjiang");
  for (let i = 0; i < 48; i++) {
    const { x, z, y } = islandWalk((i + 0.5) / 48);
    assert.ok(map.pass(x, z, 0.15), `第 ${i + 1} 块木板`);
    assert.ok(Math.abs(map.groundAt(x, z) - y) < 0.01);
  }
});
