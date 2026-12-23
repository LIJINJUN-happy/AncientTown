import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Vector3 } from "three";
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

test("柳翁与老谭的鱼竿朝水面伸出，竿尖在浮子一侧而不是从背后穿头拉线", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  const life = linjiangActivities(scene, linjiang.npcs);
  for (const name of ["柳翁", "老谭"]) {
    const model = life.models.find((m) => m.name.includes(name));
    assert.ok(model, name);
    const rod = model.children.find((c) => c.type === "Group");
    const float = model.children.find(
      (c) => c.isMesh && c.geometry?.type === "SphereGeometry",
    );
    assert.ok(rod && float, name);
    rod.updateMatrix();
    const tip = new Vector3(0, 3.27, 0).applyMatrix4(rod.matrix);
    // 模型面向 +Z，浮子也在 +Z 的水面；竿尖在身后会拉出一条穿过帽子和身体的线。
    assert.ok(tip.z > 0, `${name} 的竿尖应朝前`);
    assert.ok(tip.z < float.position.z, `${name} 的竿尖应在浮子内侧`);
    assert.ok(tip.distanceTo(float.position) < 5, `${name} 鱼竿应伸向浮子`);
  }
});

test("临江鸭子朝航线前方游，不是横着漂移", () => {
  const scene = new Scene();
  linjiangLandscape(scene);
  const life = linjiangActivities(scene, linjiang.npcs);
  for (const time of [0, 4.2, 11.7]) {
    life.update(time);
    const before = life.ducks.map((duck) => ({
      x: duck.group.position.x,
      z: duck.group.position.z,
      yaw: duck.group.rotation.y,
    }));
    life.update(time + 0.05);
    for (let i = 0; i < life.ducks.length; i++) {
      const duck = life.ducks[i].group;
      const dx = duck.position.x - before[i].x;
      const dz = duck.position.z - before[i].z;
      const length = Math.hypot(dx, dz);
      assert.ok(length > 1e-5, "鸭子应正在游动");
      const facing =
        (Math.sin(before[i].yaw) * dx + Math.cos(before[i].yaw) * dz) / length;
      assert.ok(facing > 0.94, `第 ${i + 1} 只鸭子应面朝前进方向，dot=${facing}`);
    }
  }
});
