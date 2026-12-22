import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildPharmacyInterior, hasInterior, INTERIORS } from "./interior.js";

test("回春药铺室内配置：掌柜顾棠、西市药铺与返回门口", () => {
  assert.equal(hasInterior("pharmacy"), true);
  assert.equal(hasInterior("general"), true);
  assert.equal(hasInterior("bank"), false);
  assert.equal(hasInterior("toString"), false);
  const pharmacy = INTERIORS.pharmacy;
  assert.equal(pharmacy.name, "回春药铺");
  assert.equal(pharmacy.area, "西市");
  assert.equal(pharmacy.keeper, "顾棠");
  assert.equal(pharmacy.role, "掌柜");
  assert.equal(pharmacy.seal, "药");
  assert.match(pharmacy.greeting, /客官里边请/);
  assert.equal(pharmacy.exitLabel, "回到西市街口");
});

test("回春药铺室内有收银台、百子柜、算盘账本钱箱与柜台后的顾棠", () => {
  const { scene, camera, keeper, update } = buildPharmacyInterior();
  assert.equal(scene.name, "回春药铺 · 内堂");
  assert.ok(camera.isOrthographicCamera);
  assert.equal(keeper.name, "顾棠");
  assert.equal(keeper.userData.kind, "keeper");
  assert.equal(keeper.userData.role, "掌柜");
  assert.equal(keeper.visible, true);

  const counter = scene.getObjectByName("收银台");
  const cabinet = scene.getObjectByName("百子柜");
  const abacus = scene.getObjectByName("算盘");
  const ledger = scene.getObjectByName("账本");
  const cash = scene.getObjectByName("钱箱");
  assert.ok(counter && cabinet && abacus && ledger && cash);
  assert.equal(counter.userData.kind, "counter");
  assert.equal(cabinet.userData.kind, "medicine-cabinet");
  assert.ok(scene.getObjectByName("药抽屉 1"));
  assert.equal(drawerCount(cabinet), 40);

  const counterBox = new T.Box3().setFromObject(counter);
  const center = counterBox.getCenter(new T.Vector3());
  assert.ok(center.z > keeper.position.z, "顾棠应站在柜台后");
  assert.ok(center.y > 0.6 && center.y < 1.4);
  const roomSize = new T.Box3().setFromObject(scene).getSize(new T.Vector3());
  assert.ok(roomSize.x > 12 && roomSize.z > 9 && roomSize.y > 4);

  update(1.2);
  update(2.4, true);
  assert.ok(Number.isFinite(keeper.rotation.y));
  assert.ok(Number.isFinite(keeper.children[0].rotation.x));
  assert.ok(keeper.children[0].position.y > 1);
});

function drawerCount(parent) {
  let count = 0;
  parent?.traverse?.((obj) => {
    if (obj.name?.startsWith("药抽屉 ")) count++;
  });
  return count;
}
