import { box, cone, flush, lantern, rock, roofAt } from "./models.js";
import { waterHouse } from "./architecture.js";
import { townRoad } from "./town-surfaces.js";
import { addFrontBackPlaques, addPlaque } from "./exterior-kit.js";

// 临江西门外的新埠：出西门、过石桥，江西岸是一排新铺、粮仓、酒坊和两座庙。
// 西门楼沿用 boundaryGates 里的那座，不再重复造一座同名城门。
export const LINJIANG_EXTERIOR = Object.freeze([
  {
    id: "linjiangGate",
    name: "临江城门",
    gate: true,
    x: 39.4,
    z: 16,
    w: 0,
    d: 0,
  },
  {
    id: "linjiangFishMarket",
    name: "临江鱼集市",
    x: 24.5,
    z: 12.1,
    w: 4.4,
    d: 2,
    floors: 1,
  },
  {
    id: "linjiangLanternShop",
    name: "临江船灯坊",
    x: 15.6,
    z: 12.1,
    w: 4,
    d: 2,
    floors: 1,
  },
  {
    id: "linjiangWinery",
    name: "临江酒坊",
    x: 6.3,
    z: 12.1,
    w: 3.7,
    d: 2,
    floors: 1,
  },
  {
    id: "linjiangRiceWineShop",
    name: "米酒铺",
    x: -3.1,
    z: 12.1,
    w: 3.8,
    d: 2,
    floors: 1,
  },
  {
    id: "linjiangRiceSale",
    name: "湖田售米处",
    x: 24.2,
    z: 20.2,
    w: 4,
    d: 2.1,
    floors: 1,
  },
  {
    id: "linjiangGranary",
    name: "临江粮饷仓",
    x: 15.1,
    z: 20.2,
    w: 4.2,
    d: 2.2,
    floors: 1,
  },
  {
    id: "linjiangBuddhistTemple",
    name: "佛教寺庙",
    x: 2.8,
    z: 20.2,
    w: 6.4,
    d: 2.4,
    floors: 2,
  },
  {
    id: "linjiangRuinedTemple",
    name: "落星古庙",
    x: -3.2,
    z: 29.1,
    w: 4.2,
    d: 2.1,
    floors: 1,
  },
]);

function frontLanterns(scene, xs, y, z) {
  for (const x of xs) lantern(x, y, z);
  flush(scene);
}

function jars(scene, x, z, count) {
  for (let i = 0; i < count; i++) {
    const u = x - (count - 1) * 0.23 + i * 0.46;
    cone("#a85e39", u, 0.34, z, 0.2, 0.44, 0.16);
    cone("#d18a52", u, 0.58, z, 0.17, 0.1, 0.15);
    cone("#613a28", u, 0.66, z, 0.11, 0.055, 0.11);
  }
}

// 临街的一面敞开，供像、香鼎、拜席沿同一条轴线铺向街心。
function buildFallingStarShrine(scene, s) {
  const { x, z, w, d } = s;
  const stone = "#aaa58f", wood = "#833e31", bronze = "#756747";
  box("#817e6e", 0, 0.14, 0, w + 0.35, 0.28, d + 0.5);
  box("#b2ac95", 0, 0.32, 0, w + 0.22, 0.12, d + 0.38);
  for (const dx of [-1.86, 1.86]) {
    for (const dz of [-0.92, 0.92]) {
      cone(stone, dx, 0.49, dz, 0.21, 0.22, 0.17);
      cone(wood, dx, 1.49, dz, 0.13, 1.8, 0.115);
      box("#926542", dx, 2.41, dz, 0.49, 0.18, 0.28);
    }
    lantern(dx, 2.08, -1.08);
  }
  box("#653f31", 0, 2.56, -0.92, w, 0.23, 0.22);
  roofAt(0, 0, 2.69, w + 1.05, d + 0.85, 0.98, { ink: "#40564f", edge: "#aa9970" });
  for (const dx of [-0.79, 0.79])
    cone(bronze, dx, 3.79, 0, 0.12, 0.33, 0.025);

  // 与内殿的落星娘娘像呼应：青瓷旧袍、残臂与鎏金发冠。
  cone(stone, 0, 0.52, 0.3, 0.64, 0.28, 0.55);
  cone("#af965d", 0, 0.72, 0.3, 0.47, 0.15, 0.61);
  cone("#719487", 0, 1.19, 0.3, 0.5, 0.85, 0.28);
  rock("#c6b48b", 0, 1.85, 0.28, 0.246, 0.31, 0.23);
  cone("#a88e59", 0, 2.14, 0.3, 0.23, 0.2, 0.16);
  rock("#83a192", -0.29, 1.43, 0.18, 0.15, 0.25, 0.14);
  rock("#c6b48b", -0.29, 1.31, 0.03, 0.1, 0.1, 0.11);
  rock("#83a192", 0.28, 1.55, 0.26, 0.12, 0.13, 0.14);
  for (const side of [-1, 1]) {
    box("#694735", side * 0.59, 0.59, -0.58, 0.11, 0.42, 0.32);
    cone("#a64832", side * 0.57, 0.99, -0.58, 0.06, 0.28, 0.06);
    cone("#f8c576", side * 0.57, 1.16, -0.58, 0.043, 0.1, 0.004);
  }
  box("#92593a", 0, 0.81, -0.58, 1.56, 0.1, 0.45);
  box(stone, 0, 0.11, -1.43, 2.55, 0.22, 0.47);
  // 三足香鼎、红头线香与蒲团上的合掌香客。
  for (const [dx, dz] of [[-0.24, -0.12], [0.24, -0.12], [0, 0.22]])
    cone(bronze, dx, 0.21, -1.98 + dz, 0.075, 0.38, 0.06);
  cone(bronze, 0, 0.48, -1.98, 0.26, 0.33, 0.43);
  cone("#aa9365", 0, 0.66, -1.98, 0.45, 0.06, 0.45);
  cone("#b6afa1", 0, 0.696, -1.98, 0.37, 0.018, 0.37);
  for (const dx of [-0.13, 0, 0.13]) {
    const tip = 1.1 + dx * 0.4;
    box("#ad754d", dx, (0.7 + tip) / 2, -1.98, 0.025, tip - 0.7, 0.025);
    box("#cf4823", dx, tip, -1.98, 0.029, 0.04, 0.029);
  }
  for (const dx of [-0.86, 0.86]) {
    cone("#b3975f", dx, 0.08, -2.67, 0.39, 0.13, 0.37);
    cone("#ccaf75", dx, 0.153, -2.67, 0.29, 0.025, 0.29);
  }
  const pilgrim = "#536d72";
  rock(pilgrim, -0.86, 0.28, -2.67, 0.22, 0.14, 0.29);
  cone(pilgrim, -0.86, 0.48, -2.64, 0.22, 0.42, 0.16);
  rock("#c89f79", -0.86, 0.81, -2.57, 0.14, 0.16, 0.14);
  rock("#483e36", -0.86, 0.91, -2.61, 0.15, 0.11, 0.14);
  for (const side of [-1, 1]) {
    rock(pilgrim, -0.86 + side * 0.12, 0.58, -2.48, 0.1, 0.1, 0.14);
    rock("#c89f79", -0.86 + side * 0.04, 0.66, -2.39, 0.044, 0.096, 0.045);
  }
  const mesh = flush(scene, x, 0, z);
  mesh.userData.house = { x, z, w, d, angle: 0, floors: 1 };
  mesh.userData.style = "linjiang-shrine";
  mesh.userData.place = s.id;
  mesh.userData.noAutoSign = true;
  addFrontBackPlaques(scene, s.name, x, z, w, d, 2.57);
}

function decorate(scene, s, mesh) {
  const { x, z, w, d, name } = s;
  if (s.id === "linjiangFishMarket") {
    for (const dx of [-1.55, -0.52, 0.52, 1.55]) {
      box("#76553c", x + dx, 0.4, z + 1.18, 0.82, 0.14, 0.62);
      box("#8e6a48", x + dx - 0.4, 0.16, z + 1.18, 0.09, 0.35, 0.09);
      box("#8e6a48", x + dx + 0.4, 0.16, z + 1.18, 0.09, 0.35, 0.09);
      box("#7ba5a7", x + dx, 0.49, z + 1.18, 0.67, 0.05, 0.48);
      for (let i = 0; i < 3; i++)
        box(
          "#d4d1b5",
          x + dx - 0.22 + i * 0.22,
          0.53,
          z + 1.18 + (i % 2) * 0.1,
          0.16,
          0.055,
          0.08,
        );
    }
    frontLanterns(scene, [x - 1.82, x + 1.82], 2.0, z + 1.2);
  } else if (s.id === "linjiangLanternShop") {
    for (const dx of [-1.55, -0.55, 0.55, 1.55]) {
      box("#65442f", x + dx, 2.13, z + 1.15, 0.06, 0.54, 0.06);
      lantern(x + dx, 2.06, z + 1.15);
    }
    box("#4e3325", x, 2.41, z + 1.16, w * 0.83, 0.065, 0.075);
    flush(scene);
  } else if (s.id === "linjiangWinery") {
    jars(scene, x - 0.7, z + 1.17, 4);
    box("#764537", x + 1.15, 1.6, z + 1.12, 0.6, 1.43, 0.035);
    box("#e5c47c", x + 1.15, 1.66, z + 1.15, 0.36, 0.44, 0.025);
    flush(scene);
  } else if (s.id === "linjiangRiceWineShop") {
    jars(scene, x, z + 1.18, 4);
    frontLanterns(scene, [x - 1.55, x + 1.55], 2.0, z + 1.19);
  } else if (s.id === "linjiangRiceSale") {
    for (const dx of [-1.3, 0, 1.3]) {
      box("#d1b983", x + dx, 0.33, z + 1.15, 0.72, 0.5, 0.6);
      box("#ebd9a7", x + dx, 0.6, z + 1.15, 0.75, 0.12, 0.63);
      cone("#f4e9c8", x + dx - 0.14, 0.72, z + 1.1, 0.16, 0.12, 0.09);
      cone("#f4e9c8", x + dx + 0.15, 0.7, z + 1.19, 0.17, 0.13, 0.08);
    }
    flush(scene);
  } else if (s.id === "linjiangGranary") {
    for (const dx of [-1.35, 1.3]) {
      box("#a78955", x + dx, 0.5, z + 1.18, 0.76, 0.74, 0.68);
      cone("#c6a76e", x + dx, 0.91, z + 1.18, 0.31, 0.2, 0.17);
      for (const dy of [0.37, 0.58])
        box("#6d5339", x + dx, dy, z + 1.18, 0.79, 0.055, 0.71);
    }
    flush(scene);
  } else if (s.id === "linjiangBuddhistTemple") {
    // 佛寺：台阶、香炉、长明灯与殿顶金刹。
    for (let i = 0; i < 3; i++)
      box(
        "#bdb29a",
        x,
        0.2 + i * 0.18,
        z + 1.25 - i * 0.26,
        w * 0.68 - i * 0.4,
        0.18,
        0.28,
      );
    for (const dx of [-2.35, 2.35]) {
      box("#8d8575", x + dx, 0.28, z + 1.38, 0.5, 0.38, 0.5);
      cone("#d3ae5b", x + dx, 0.53, z + 1.38, 0.24, 0.62, 0.04);
      lantern(x + dx, 1.02, z + 1.38);
    }
    box("#655344", x, 0.36, z + 1.44, 0.87, 0.68, 0.62);
    box("#ac986d", x, 0.75, z + 1.44, 1.01, 0.085, 0.75);
    for (const dx of [-0.24, 0, 0.24])
      box("#e1c37e", x + dx, 0.94, z + 1.44, 0.032, 0.29, 0.032);
    // 一排赭红经幡从殿檐垂到两侧。
    for (let i = 0; i < 6; i++)
      box(
        i % 2 ? "#ad4a37" : "#d3a54e",
        x - 2.35 + i * 0.94,
        1.81,
        z + 1.21,
        0.19,
        0.38,
        0.035,
      );
    flush(scene);
  }
  // 鱼市、售米处的雨棚和酒坊、米酒铺的檐沿都会割到名牌边角，名牌随之前移，
  // 挂在各自檐口之外；没有外挑遮挡的铺面仍保持原来的位置。
  const plaqueOutset =
    s.id === "linjiangFishMarket" || s.id === "linjiangRiceSale"
      ? 0.82
      : s.id === "linjiangWinery" || s.id === "linjiangRiceWineShop"
        ? 0.15
        : 0;
  addFrontBackPlaques(
    scene,
    name,
    x,
    z,
    w,
    d,
    1.32,
    0,
    plaqueOutset,
  );
  mesh.userData.noAutoSign = true;
  mesh.userData.place = s.id;
}

export function buildLinjiangWestBank(scene) {
  townRoad(scene, 29.2, 16, -8, 16, 2.4);
  townRoad(scene, 10.4, 10.5, 10.4, 34.3, 1.8);
  townRoad(scene, -8, 24.6, 29, 24.6, 2.0);
  const accents = ["#2e6a70", "#b44732", "#3c5878", "#ae7e3d"];
  let i = 0;
  for (const s of LINJIANG_EXTERIOR) {
    if (s.gate) continue;
    if (s.id === "linjiangRuinedTemple") {
      buildFallingStarShrine(scene, s);
      continue;
    }
    const temple = s.id === "linjiangBuddhistTemple";
    const mesh = waterHouse(scene, s.x, s.z, s.w, s.d, s.floors, 0, {
      accent: accents[i++ % accents.length],
      balcony: s.floors > 1,
      awning: !temple && s.id !== "linjiangGranary",
    });

    if (temple) {
      // 正殿重檐、朱柱与石台沿着原有屋基搭建。
      box(
        "#8f3d2b",
        s.x,
        s.floors > 1 ? 3.3 : 1.5,
        s.z + s.d / 2 + 0.04,
        s.w * 0.78,
        0.95,
        0.1,
      );
      for (const dx of [-0.42, -0.18, 0.18, 0.42])
        box(
          "#773a29",
          s.x + s.w * dx,
          1.2,
          s.z + s.d / 2 + 0.17,
          0.13,
          2.4,
          0.16,
        );
      roofAt(s.x, s.z, 2.65, s.w + 1.3, s.d + 1.2, 0.62, {
        ink: "#425c52",
        edge: "#a18a5e",
      });
      roofAt(s.x, s.z, 3.5, s.w * 0.78, s.d * 0.78, 0.55, {
        ink: "#4b6358",
        edge: "#a18a5e",
      });
      cone("#bca36a", s.x, 4.24, s.z, 0.22, 0.54, 0.02);
      for (let i = 0; i < 3; i++)
        box(
          "#aea68e",
          s.x,
          0.09 + i * 0.08,
          s.z + s.d / 2 + 0.7 - i * 0.22,
          s.w * 0.58,
          0.15,
          0.24,
        );
    } else if (s.id === "linjiangGranary") {
      for (const dx of [-0.35, 0, 0.35]) {
        box(
          "#6b4d34",
          s.x + s.w * dx,
          1.38,
          s.z + s.d / 2 + 0.06,
          0.16,
          2.4,
          0.16,
        );
        for (let j = 0; j < 4; j++)
          box(
            "#513c2e",
            s.x + s.w * dx,
            1.6 + j * 0.14,
            s.z + s.d / 2 + 0.16,
            0.61,
            0.055,
            0.08,
          );
      }
      roofAt(s.x, s.z, 2.7, s.w + 1.1, s.d + 0.9, 0.38, {
        ink: "#786954",
        edge: "#aa9062",
      });
    } else if (s.id === "linjiangFishMarket" || s.id === "linjiangRiceSale") {
      const color = s.id === "linjiangFishMarket" ? "#427e83" : "#b49758";
      box(color, s.x, 1.88, s.z + s.d / 2 + 0.55, s.w + 0.3, 0.13, 1.4);
      for (const dx of [-0.48, 0.48])
        box(
          "#765332",
          s.x + s.w * dx,
          0.93,
          s.z + s.d / 2 + 1.03,
          0.11,
          1.84,
          0.11,
        );
    } else if (s.id === "linjiangLanternShop") {
      roofAt(s.x, s.z, 2.8, s.w * 0.72, s.d * 0.8, 0.65, {
        ink: "#5a6571",
        edge: "#bc9c5f",
      });
      for (const dx of [-0.3, 0, 0.3])
        lantern(s.x + s.w * dx, 2.95, s.z + s.d / 2 + 0.1);
    } else {
      const roof = s.id === "linjiangWinery" ? "#755046" : "#8f794f";
      roofAt(s.x, s.z, 2.65, s.w + 0.65, s.d + 0.7, 0.45, {
        ink: roof,
        edge: "#bb9a68",
      });
      for (const dx of [-0.35, 0.35]) {
        cone(
          "#815038",
          s.x + s.w * dx,
          0.65,
          s.z + s.d / 2 + 0.4,
          0.42,
          0.95,
          0.28,
        );
      }
    }
    flush(scene);
    decorate(scene, s, mesh);
  }
  // 西桥落点的双面门额，给这座城门一个新名分。
  // 双面门额原来贴在门楼的窄檐里，被翘角剪掉大半；各自向外让开一点。
  addPlaque(scene, "临江城门", 39.65, 3.13, 16, Math.PI / 2, 2.35);
  addPlaque(scene, "临江城门", 39.15, 3.13, 16, -Math.PI / 2, 2.35);
  for (const [x, z] of [
    [27.4, 14.4],
    [27.4, 17.6],
    [10.4, 14.4],
    [10.4, 17.6],
    [-5.2, 14.3],
    [28.1, 24.6],
    [11.2, 24.6],
    [-6.3, 24.6],
  ]) {
    box("#8a8171", x, 0.26, z, 0.3, 0.52, 0.3);
    lantern(x, 0.87, z);
  }
  flush(scene);
  return LINJIANG_EXTERIOR;
}
