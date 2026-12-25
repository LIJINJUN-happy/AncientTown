import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Scene } from "three";
import { landscape } from "./land.js";
import { qinglanLandscape, linjiangLandscape } from "./townpages.js";
import { shiguLandscape } from "./shigu-scene.js";

// 这些是地面、山石、植被或田间设施，不是可穿模的建筑/屋顶。
const TERRAIN_DECOR = new Set([
  "shigu-dune",
  "shigu-cactus",
  "shigu-cactus-ball",
  "shigu-dead-tree",
  "shigu-lizard",
  "shigu-camel",
  "shigu-salt-pans",
  "shigu-salt-well",
  "shigu-crescent-spring",
  "qinglanTerraces",
]);

test("云溪、青岚、临江、石鼓的每座建筑（含四邻屋檐）不再明显重叠", () => {
  for (const [name, build] of [
    ["yunxi", landscape],
    ["qinglan", qinglanLandscape],
    ["linjiang", linjiangLandscape],
    ["shigu", shiguLandscape],
  ]) {
    const scene = new Scene();
    build(scene);
    scene.updateMatrixWorld(true);
    const buildings = [];
    for (const object of scene.children) {
      if (!object.isMesh) continue;
      const style = object.userData.style;
      if (
        TERRAIN_DECOR.has(style) ||
        (style && /surface|plot|boundary/.test(style))
      )
        continue;
      if (
        !style &&
        !object.userData.place &&
        !object.userData.house &&
        !object.userData.houseHull
      )
        continue;
      const box = new Box3().setFromObject(object);
      if (Number.isFinite(box.min.x)) buildings.push({ object, box });
    }
    assert.ok(buildings.length >= 29, name + " 建筑数量不足");
    for (let i = 0; i < buildings.length; i++)
      for (let j = i + 1; j < buildings.length; j++) {
        const a = buildings[i],
          b = buildings[j];
        const overlap = a.box.clone().intersect(b.box);
        if (overlap.isEmpty()) continue;
        const size = overlap.getSize(overlap.max.clone().sub(overlap.min));
        // 屋檐仅数厘米的贴边不算穿插；真正交叠必须在三个轴向上都有厚度。
        assert.ok(
          Math.min(size.x, size.y, size.z) < 0.05,
          `${name} 的建筑屋檐重叠：${JSON.stringify(a.object.userData.house)} / ${JSON.stringify(b.object.userData.house)}，重叠 ${size.x.toFixed(2)}×${size.z.toFixed(2)}×${size.y.toFixed(2)}`,
        );
      }
  }
});
