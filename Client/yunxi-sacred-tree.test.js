import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Scene,
  Vector3,
} from "three";
import { landscape } from "./land.js";
import { roads } from "./roads.js";
import { createJourney } from "./journey.js";
import { roofClearance, TREE_CROWN_PIVOT } from "./garden.js";
import { exploreGroups, explorePlaces, extraBlocks } from "./worldmap.js";
import { places } from "./story.js";
import { buildYunxiSacredTree, SACRED_TREE } from "./yunxi-sacred-tree.js";

test("归雁圣树是舆图可达的靖王府旁静景，带了一块树干碰撞", () => {
  assert.deepEqual(places.sacredTree, [
    "归雁圣树",
    SACRED_TREE.viewingSpot.x,
    SACRED_TREE.viewingSpot.z,
  ]);
  assert.equal(explorePlaces.sacredTree.name, "归雁圣树");
  assert.ok(explorePlaces.sacredTree.pages.length >= 3);
  assert.ok(exploreGroups.some((group) => group.ids.includes("sacredTree")));
  assert.ok(
    extraBlocks.some(
      ([x, z, w, d]) =>
        x === SACRED_TREE.x && z === SACRED_TREE.z && w >= 1 && d >= 1,
    ),
  );
  const world = readFileSync(new URL("./world.js", import.meta.url), "utf8");
  assert.match(world, /buildYunxiSacredTree\(scene, foliage\)/);
  assert.match(world, /sacredTree\.update\(ambientTime, camera\)/);

  const map = new Scene();
  landscape(map);
  const clearance = roofClearance(map, false)(SACRED_TREE.x, SACRED_TREE.z);
  const crownRadius = Math.hypot(0.5, (1 - 0.24) / 2);
  const safeWidth = (clearance - 0.09) / crownRadius;
  const grownHeight = Math.min(SACRED_TREE.height, safeWidth / 0.54);
  const before = { width: 4.610685306740126, height: 8.538306123592825 };
  const volumeRatio =
    (safeWidth * safeWidth * grownHeight) /
    (before.width * before.width * before.height);
  assert.ok(SACRED_TREE.height === 12.3);
  assert.ok(volumeRatio >= 2.98, `树体应约为原来的三倍，当前 ${volumeRatio}`);
  assert.ok(
    safeWidth / 2 < clearance - 0.35,
    "即使把冠幅放到最大，树冠边缘离最近屋顶也应有余量（不存在穿模）",
  );
  const hero = createJourney();
  hero.quest = "end";
  const grid = roads(map, hero);
  assert.equal(grid.pass(SACRED_TREE.x, SACRED_TREE.z, 0), false);
  assert.equal(
    grid.pass(SACRED_TREE.viewingSpot.x, SACRED_TREE.viewingSpot.z, 0),
    true,
  );
  assert.ok(
    grid.routeFrom(
      0,
      2,
      SACRED_TREE.viewingSpot.x,
      SACRED_TREE.viewingSpot.z,
      0.5,
    ),
  );
});

test("圣树把附近普通树清走，树冠下挂满会随风轻摆的许愿牌", () => {
  const scene = new Scene();
  const near = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  near.position.set(SACRED_TREE.x + 1, 0, SACRED_TREE.z - 1);
  const far = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  far.position.set(SACRED_TREE.x + 9, 0, SACRED_TREE.z + 9);
  const farBox = new BoxGeometry(5, 12.3, 1);
  const fakeTree = new Mesh(farBox, new MeshBasicMaterial());
  fakeTree.position.set(SACRED_TREE.x, 0, SACRED_TREE.z);
  fakeTree.scale.set(6.65, 12.3, 1);
  const foliage = {
    trees: [
      { m: near, width: 1, height: 1, bucket: 0 },
      { m: far, width: 1, height: 1, bucket: 0 },
    ],
    plant() {
      scene.add(fakeTree);
      return fakeTree;
    },
  };
  const result = buildYunxiSacredTree(scene, foliage);
  assert.equal(result.plaques.length, 112);
  assert.ok(result.plaques.length >= 100);
  assert.equal(result.ribbons.length, 46);
  assert.equal(result.glows.length, 26);
  assert.equal(result.cleared.length, 1);
  assert.equal(near.visible, false);
  assert.equal(far.visible, true);
  assert.equal(foliage.trees.length, 1);
  const start = result.plaques[0].group.rotation.z;
  const glowStart = result.glows[0].glow.position.y;
  result.update(1.7);
  assert.notEqual(result.plaques[0].group.rotation.z, start);
  assert.notEqual(result.glows[0].glow.position.y, glowStart);
  assert.ok(
    [...result.root.children].every((o) =>
      Number.isFinite(o.position.x + o.position.y + o.position.z),
    ),
  );
  // 树冠的立面随镜头转向；许愿牌、红绸和祈愿光点必须绕同一树根转。
  const before = result.plaques[0].group.getWorldPosition(new Vector3());
  const camera = {
    getWorldDirection(target) {
      return target.set(1, 0, 0);
    },
  };
  result.update(2.1, camera);
  assert.ok(Math.abs(result.ornaments.rotation.y + Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(result.ornaments.rotation.x) < 1e-9);
  assert.ok(Math.abs(result.ornaments.rotation.z) < 1e-9);
  const after = result.plaques[0].group.getWorldPosition(new Vector3());
  assert.ok(before.distanceTo(after) > 0.2, "许愿牌世界坐标应随镜头转向");
  assert.ok(
    Math.abs(
      before.clone().sub(result.root.position).length() -
        after.clone().sub(result.root.position).length(),
    ) < 1e-9,
    "挂饰不离开树冠",
  );
  // 上下调俯仰角也会转树冠：挂饰须绕同一支点翻过去，不能只跟左右环视。
  const tilted = {
    getWorldDirection(target) {
      return target.set(0, -0.6, -0.8);
    },
  };
  result.update(2.1, tilted);
  const expected = new Quaternion()
    .setFromAxisAngle(new Vector3(0, 1, 0), 0)
    .multiply(
      new Quaternion().setFromAxisAngle(
        new Vector3(1, 0, 0),
        Math.atan2(-0.6, Math.hypot(0, 0.8)),
      ),
    );
  assert.ok(result.ornaments.quaternion.angleTo(expected) < 1e-6);
  const pivot = new Vector3(
    0,
    TREE_CROWN_PIVOT * SACRED_TREE.height - result.root.position.y,
    0,
  );
  const expectedPosition = pivot
    .clone()
    .sub(pivot.clone().applyQuaternion(expected));
  assert.ok(result.ornaments.position.distanceTo(expectedPosition) < 1e-9);
  const tiltedPosition = result.plaques[0].group.getWorldPosition(new Vector3());
  assert.ok(after.distanceTo(tiltedPosition) > 0.2, "许愿牌应随俯仰角翻动");
  const pivotWorld = result.root.position.clone().add(pivot);
  assert.ok(
    Math.abs(
      after.distanceTo(pivotWorld) - tiltedPosition.distanceTo(pivotWorld),
    ) < 1e-9,
    "俯仰后挂饰仍绕树冠中心等距旋转",
  );
});
