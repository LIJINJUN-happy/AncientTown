import { box, cone, house, flush, lantern, rock, roofAt } from "./models.js";
import { road } from "./scenery.js";
import { addFrontBackPlaques } from "./exterior-kit.js";
import { createHorseModel } from "./livestock-models.js";

// 南市之外新增的百业坊。北排是铺面与官署，南排留给马棚、刑场、灯影阁与
// 瀑布观景台；中间一条东西向的大街由南市原有的两条竖街接出来。
export const YUNXI_EXTERIOR = Object.freeze([
  {
    id: "yunxiHotSpring",
    name: "云溪汤泉",
    x: -46,
    z: 54.5,
    w: 5,
    d: 2.5,
    floors: 2,
  },
  { id: "yunxiNoodle", name: "柳溪面馆", x: -37.2, z: 54.5, w: 3.5, d: 2.1 },
  { id: "yunxiBunShop", name: "馒头铺", x: -30.8, z: 54.5, w: 3.1, d: 2 },
  { id: "yunxiPawnshop", name: "恒通当铺", x: -17, z: 54.5, w: 3.8, d: 2.1 },
  {
    id: "yunxiHuaman",
    name: "花满楼",
    x: -8,
    z: 54.5,
    w: 4.2,
    d: 2.3,
    floors: 2,
  },
  {
    id: "yunxiPrefect",
    name: "云溪府衙",
    x: 12.4,
    z: 54.5,
    w: 5.4,
    d: 2.6,
    floors: 2,
  },
  { id: "yunxiArmory", name: "兵器库", x: 37, z: 54.5, w: 4.3, d: 2.1 },
  { id: "yunxiOutpost", name: "云溪边哨", x: 46, z: 54.5, w: 3.4, d: 2 },
  { id: "yunxiStable", name: "马棚", x: -45, z: 62.4, w: 5.4, d: 2.4 },
  {
    id: "yunxiExecutionGround",
    name: "云溪刑场",
    x: -31,
    z: 62.4,
    w: 6.2,
    d: 2.2,
  },
  {
    id: "yunxiShadowPuppet",
    name: "灯影阁",
    x: -10,
    z: 62.4,
    w: 4.2,
    d: 2.2,
    floors: 2,
  },
  { id: "yunxiWaterfall", name: "瀑布观景台", x: 39, z: 62.4, w: 5, d: 2.5 },
]);

function frontLanterns(scene, xs, y, z) {
  for (const x of xs) lantern(x, y, z);
  flush(scene);
}

function buildStable(scene, s) {
  const { x, z, w, d } = s;
  for (const sx of [-w / 2 + 0.18, 0, w / 2 - 0.18])
    for (const sz of [-d / 2 + 0.18, d / 2 - 0.18])
      box("#6d482e", sx, 1.04, sz, 0.15, 1.95, 0.15);
  for (const sz of [-d / 2 + 0.18, d / 2 - 0.18])
    box("#805537", 0, 1.87, sz, w, 0.13, 0.15);
  for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) {
    for (let i = -2; i <= 2; i++)
      box("#966f47", sx, 0.55 + i * 0.22, 0, 0.07, 0.15, d - 0.55);
    box("#7d593f", sx, 0.17, 0, 0.1, 1.4, 0.12);
  }
  roofAt(0, 0, 2.08, w + 1.25, d + 1.25, 0.58, {
    ink: "#8e613e",
    edge: "#b58854",
    drip: "#68472f",
  });
  const shelter = flush(scene, x, 0, z);
  shelter.userData.house = { x, z, w, d, angle: 0, floors: 1 };
  shelter.userData.noAutoSign = true;
  shelter.userData.place = s.id;

  // 草料、木槽和两匹歇脚的马，让马棚远看也不只是一间空屋。
  box("#b99558", x + 3.05, 0.35, z - 0.25, 0.95, 0.68, 0.8);
  box("#d6b36e", x + 3.05, 0.75, z - 0.25, 1.02, 0.15, 0.87);
  box("#5e422f", x - 0.6, 0.46, z + 0.82, 2.1, 0.12, 0.44);
  box("#4b3324", x - 0.6, 0.1, z + 0.82, 2.0, 0.24, 0.32);
  flush(scene);
  for (const [dx, dz, ry] of [
    [-1.3, 0.15, 0.55],
    [0.45, -0.1, 2.4],
  ]) {
    const horse = createHorseModel();
    horse.position.set(x + dx, groundAt(x + dx, z + dz), z + dz);
    horse.rotation.y = ry;
    scene.add(horse);
  }
  addFrontBackPlaques(scene, s.name, x, z, w, d, 1.73, 0);
}

function groundAt(x, z) {
  return 0.021;
}

function buildWaterfallScenery(scene, s) {
  const { x, z } = s;
  // 瀑布在观景楼东南侧的假山石壁，观景楼的窗正对它；水潭连着半圈汀步。
  const px = x + 8.5,
    pz = z + 3.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rock(
      i % 2 ? "#7f8982" : "#9b9f93",
      px + Math.cos(a) * 2.15,
      0.34 + (i % 3) * 0.12,
      pz - 1.0 + Math.sin(a) * 1.1,
      0.73 + (i % 2) * 0.2,
      0.75 + (i % 3) * 0.32,
      0.65,
    );
  }
  for (let i = 0; i < 7; i++) {
    const y = 0.65 + i * 0.38;
    box(
      i % 2 ? "#95cfd5" : "#bde7e8",
      px,
      y,
      pz - 0.95,
      1.1 - i * 0.045,
      0.46,
      0.12,
    );
    box("#d5edf0", px - 0.28, y + 0.08, pz - 0.82, 0.35, 0.42, 0.08);
    box("#d5edf0", px + 0.27, y - 0.02, pz - 0.82, 0.28, 0.38, 0.08);
  }
  box("#8bb9bd", px, 0.08, pz + 0.75, 4.2, 0.1, 1.8);
  box("#b1d9da", px - 0.6, 0.14, pz + 0.3, 2.0, 0.04, 0.36);
  box("#d2e8df", px, 0.25, pz - 0.55, 1.25, 0.32, 0.38);
  flush(scene);
}

function decorateYunxi(scene, s, mesh) {
  const { x, z, w, d, name } = s;
  if (s.id === "yunxiHotSpring") {
    frontLanterns(scene, [x - 2.3, x + 2.3], 2.78, z + 1.32);
    box("#a8a698", x + 3.4, 0.18, z + 0.5, 1.6, 0.3, 1.1);
    box("#7bbfc0", x + 3.4, 0.34, z + 0.5, 1.28, 0.06, 0.8);
    for (const dx of [-0.38, 0, 0.38])
      box("#d9ccb1", x + 3.4 + dx, 0.43, z + 0.5, 0.25, 0.16, 0.25);
    flush(scene);
  } else if (s.id === "yunxiHuaman") {
    frontLanterns(scene, [x - 1.9, x + 1.9], 2.82, z + 1.27);
    for (const dx of [-1.35, 1.35]) {
      box("#743c31", x + dx, 0.29, z + 1.15, 0.5, 0.42, 0.5);
      cone("#3d7750", x + dx, 0.66, z + 1.15, 0.3, 0.43, 0.16);
      cone("#f2bd6a", x + dx - 0.1, 0.87, z + 1.15, 0.1, 0.13, 0.06);
    }
    flush(scene);
  } else if (s.id === "yunxiNoodle") {
    box("#376b62", x, 1.73, z + 1.22, w * 0.78, 0.12, 0.54);
    for (const sx of [-1, 1])
      box("#5f402c", x + sx * w * 0.41, 0.89, z + 1.22, 0.065, 1.72, 0.065);
    flush(scene);
  } else if (s.id === "yunxiBunShop") {
    for (const dx of [-0.75, 0, 0.75]) {
      cone("#d0ad72", x + dx, 0.56, z + 1.2, 0.28, 0.11, 0.28);
      cone("#e7d19d", x + dx, 0.68, z + 1.2, 0.27, 0.16, 0.15);
      cone("#f6e8c7", x + dx, 0.82, z + 1.2, 0.2, 0.12, 0.1);
    }
    box("#7f5a3c", x, 0.42, z + 1.2, 2.25, 0.12, 0.55);
    flush(scene);
  } else if (s.id === "yunxiPawnshop") {
    box("#3b251c", x, 1.63, z + 1.15, w * 0.72, 0.76, 0.08);
    box("#c4954c", x, 1.63, z + 1.2, w * 0.36, 0.52, 0.035);
    frontLanterns(scene, [x - 1.72, x + 1.72], 2.18, z + 1.19);
  } else if (s.id === "yunxiPrefect") {
    frontLanterns(scene, [x - 2.5, x + 2.5], 2.08, z + 1.38);
    for (const sx of [-1, 1]) {
      box("#aaa593", x + sx * 1.72, 0.25, z + 1.6, 0.54, 0.28, 0.68);
      rock("#c2bca9", x + sx * 1.72, 0.59, z + 1.6, 0.22, 0.38, 0.29);
    }
    flush(scene);
  } else if (s.id === "yunxiArmory") {
    for (const sx of [-1.65, -1.25, 1.25, 1.65]) {
      cone("#5c4332", x + sx, 0.96, z + 1.18, 0.03, 1.92, 0.03);
      cone("#a7adb0", x + sx, 1.98, z + 1.18, 0.09, 0.36, 0.015);
    }
    box("#66594e", x, 0.82, z + 1.24, 1.2, 0.12, 0.18);
    flush(scene);
  } else if (s.id === "yunxiOutpost") {
    // 哨楼：在门厅后上方又接出一层望棚。
    for (const sx of [-1.15, 1.15])
      for (const sz of [-0.55, 0.55])
        box("#69452f", x + sx, 2.2, z + sz, 0.11, 2.1, 0.11);
    box("#8a5d3d", x, 3.27, z, 2.65, 0.14, 1.28);
    for (const sx of [-1.16, 1.16])
      box("#775038", x + sx, 2.96, z, 0.08, 0.6, 1.16);
    roofAt(x, z, 3.37, 3.1, 1.72, 0.45, {
      ink: "#454c45",
      edge: "#7d8171",
      drip: "#333b35",
    });
    flush(scene);
    lantern(x + 1.0, 2.62, z + 0.71);
    flush(scene);
  } else if (s.id === "yunxiExecutionGround") {
    for (const sx of [-1, 1]) {
      box("#753d2d", x + sx * 2.55, 1.54, z + 1.2, 0.09, 2.95, 0.09);
      box("#a43e28", x + sx * 2.55 + 0.19, 2.6, z + 1.2, 0.36, 0.79, 0.04);
    }
    box("#6a4d39", x, 0.34, z + 1.7, 2.2, 0.3, 1.03);
    for (const sx of [-0.92, 0, 0.92])
      box("#8c3e2b", x + sx, 0.69, z + 1.7, 0.07, 0.72, 0.07);
    flush(scene);
  } else if (s.id === "yunxiShadowPuppet") {
    box("#e6d3a3", x, 2.12, z + 1.26, w * 0.68, 0.72, 0.06);
    box("#7d4a30", x, 2.12, z + 1.22, w * 0.74, 0.1, 0.1);
    for (const dx of [-w * 0.34, w * 0.34])
      box("#66422e", x + dx, 2.12, z + 1.25, 0.08, 0.84, 0.09);
    box("#3e2b21", x - 0.45, 2.02, z + 1.305, 0.28, 0.46, 0.03);
    box("#a04937", x + 0.3, 1.94, z + 1.305, 0.3, 0.44, 0.03);
    frontLanterns(scene, [x - w * 0.45, x + w * 0.45], 2.02, z + 1.35);
  } else if (s.id === "yunxiWaterfall") {
    buildWaterfallScenery(scene, s);
    frontLanterns(scene, [x - 1.9, x + 1.9], 1.88, z + 1.38);
  }
  // 每间都在木牌上写全名；自动小招牌已由 noAutoSign 跳过。
  addFrontBackPlaques(scene, name, x, z, w, d, 1.44, 0);
  mesh.userData.noAutoSign = true;
  mesh.userData.place = s.id;
}

export function buildYunxiExpansion(scene) {
  road(scene, -53, 58.3, 53, 58.3, 3.0);
  road(scene, -26, 34.6, -26, 59.8, 2.2);
  road(scene, 28, 34.6, 28, 59.8, 2.0);
  road(scene, -52.5, 58.3, -52.5, 68, 1.8);
  road(scene, 52.5, 58.3, 52.5, 68, 1.8);
  flush(scene);
  for (const s of YUNXI_EXTERIOR) {
    if (s.id === "yunxiStable") {
      buildStable(scene, s);
      continue;
    }
    const mesh = house(scene, s.x, s.z, s.w, s.d, s.floors ?? 1, 0);
    mesh.userData.noAutoSign = true;
    decorateYunxi(scene, s, mesh);
  }
  // 街心石灯与路缘树台：新街晚上也有灯火，但不是功能入口。
  for (const x of [-50, -20, -4, 20, 32, 50]) {
    for (const z of [56.75, 59.9]) {
      box("#82786a", x, 0.28, z, 0.34, 0.56, 0.34);
      lantern(x, 0.91, z);
    }
  }
  flush(scene);
  return YUNXI_EXTERIOR;
}
