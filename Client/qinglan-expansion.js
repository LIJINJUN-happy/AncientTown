import * as T from "three";
import { box, cone, flush, lantern, rock, roofAt } from "./models.js";
import { mountainHouse } from "./architecture.js";
import { townRoad } from "./town-surfaces.js";
import { addFrontBackPlaques, addPlaque } from "./exterior-kit.js";
import { createCowModel, createSheepModel } from "./livestock-models.js";

// 青岚镇南岸新街：过了水圳石桥，就是书院、曲楼、戏园、工坊与山坡田舍。
// 与北岸的旧屋一样用山石台基、木楼与山青瓦；这里的屋基都带 house 元数据，
// town-roam.js 会直接拿它当碰撞块。
export const QINGLAN_EXTERIOR = Object.freeze([
  {
    id: "qinglanAcademy",
    name: "青岚书院",
    x: -102.6,
    z: 11.4,
    w: 5.8,
    d: 2.2,
    floors: 1,
  },
  {
    id: "qinglanQinglou",
    name: "倚翠楼",
    x: -96,
    z: 11.25,
    w: 3.5,
    d: 2.35,
    floors: 3,
  },
  {
    id: "qinglanOpera",
    name: "青岚戏院",
    x: -78.5,
    z: 11.4,
    w: 4.6,
    d: 2.2,
    floors: 1,
  },
  {
    id: "qinglanCasino",
    name: "聚福赌坊",
    x: -72.2,
    z: 11.4,
    w: 4,
    d: 2.1,
    floors: 1,
  },
  {
    id: "qinglanFlowerShop",
    name: "青岚花坊",
    x: -66.4,
    z: 11.4,
    w: 3.1,
    d: 2,
    floors: 1,
  },
  {
    id: "qinglanPaintingShop",
    name: "青岚画坊",
    x: -60.8,
    z: 11.4,
    w: 3.2,
    d: 2,
    floors: 1,
  },
  {
    id: "qinglanWeavingShop",
    name: "青岚织坊",
    x: -55.2,
    z: 11.4,
    w: 3.5,
    d: 2,
    floors: 1,
  },
  {
    id: "qinglanDaoist",
    name: "道教堂",
    x: -102.4,
    z: 19.5,
    w: 6,
    d: 2.4,
    floors: 1,
  },
  {
    id: "qinglanMountainShrine",
    name: "青岚山神庙",
    x: -94.4,
    z: 19.5,
    w: 3.8,
    d: 2.1,
    floors: 1,
  },
  {
    id: "qinglanPrison",
    name: "青岚牢狱",
    x: -78.3,
    z: 19.4,
    w: 5,
    d: 2.3,
    floors: 1,
  },
  {
    id: "qinglanRestaurant",
    name: "青岚酒楼",
    x: -68.8,
    z: 19.4,
    w: 4.4,
    d: 2.4,
    floors: 2,
  },
  {
    id: "qinglanInkWorkshop",
    name: "松烟墨坊",
    x: -59.3,
    z: 19.4,
    w: 4.2,
    d: 2.2,
    floors: 1,
  },
  { id: "qinglanCattleShed", name: "牛棚", x: -102.2, z: 29.8, w: 4.2, d: 2.2 },
  { id: "qinglanSheepPen", name: "羊圈", x: -94.6, z: 30.1, w: 4.4, d: 2.8 },
  { id: "qinglanTerraces", name: "梯田", x: -68.5, z: 30.8, w: 28, d: 6.8 },
]);

export const QINGLAN_SOUTH_BRIDGES = Object.freeze([
  {
    x: -86,
    z: 4,
    span: 8.8,
    width: 2.5,
    rise: 0.3,
    rotate: false,
    lanterns: true,
  },
  {
    x: -58,
    z: 4,
    span: 8.8,
    width: 1.8,
    rise: 0.28,
    rotate: false,
    lanterns: true,
  },
]);

function frontLanterns(scene, xs, y, z) {
  for (const x of xs) lantern(x, y, z);
  flush(scene);
}

function buildCattleShed(scene, s) {
  const { x, z, w, d } = s;
  for (const sx of [-w / 2 + 0.15, 0, w / 2 - 0.15])
    for (const sz of [-d / 2 + 0.15, d / 2 - 0.15])
      box("#604332", sx, 1.0, sz, 0.15, 1.85, 0.15);
  for (const sz of [-d / 2 + 0.15, d / 2 - 0.15])
    box("#76553f", 0, 1.78, sz, w, 0.14, 0.15);
  for (let i = -2; i <= 2; i++)
    box("#8a765b", -w / 2 + 0.1, 0.55 + i * 0.23, 0, 0.07, 0.16, d - 0.55);
  roofAt(0, 0, 1.93, w + 1.1, d + 1.1, 0.5, {
    ink: "#60665f",
    edge: "#979b91",
    drip: "#3c4541",
  });
  const shed = flush(scene, x, 0, z);
  shed.userData.house = { x, z, w, d, angle: 0, floors: 1 };
  shed.userData.noAutoSign = true;
  shed.userData.place = s.id;
  box("#b5955b", x + 3.2, 0.3, z + 0.3, 0.86, 0.58, 0.72);
  box("#d0b171", x + 3.2, 0.66, z + 0.3, 0.93, 0.15, 0.8);
  box("#59483a", x - 0.55, 0.47, z + 0.86, 1.9, 0.12, 0.42);
  flush(scene);
  for (const [dx, dz, ry] of [
    [-1.15, 0.1, 0.4],
    [0.7, -0.05, 2.7],
  ]) {
    const cow = createCowModel();
    cow.position.set(x + dx, 0.024, z + dz);
    cow.rotation.y = ry;
    scene.add(cow);
  }
  addFrontBackPlaques(scene, s.name, x, z, w, d, 1.35, 0);
}

function buildSheepPen(scene, s) {
  const { x, z, w, d } = s;
  box("#a3977e", x, 0.06, z, w, 0.13, d);
  box("#b9a986", x - w * 0.24, 0.12, z - d * 0.18, w * 0.42, 0.05, d * 0.46);
  for (const sx of [-w / 2 + 0.12, w / 2 - 0.12]) {
    for (let i = 0; i < 5; i++)
      box(
        i % 2 ? "#75563e" : "#88694c",
        x + sx,
        0.4,
        z - d / 2 + 0.2 + i * ((d - 0.4) / 4),
        0.1,
        0.67,
        0.1,
      );
    for (const y of [0.27, 0.58])
      box("#9b7c59", x + sx, y, z, 0.08, 0.085, d - 0.25);
  }
  for (const dz of [-d / 2 + 0.12, d / 2 - 0.12]) {
    for (let i = 0; i < 5; i++)
      box(
        i % 2 ? "#75563e" : "#88694c",
        x - w / 2 + 0.2 + i * ((w - 0.4) / 4),
        0.4,
        z + dz,
        0.1,
        0.67,
        0.1,
      );
    for (const y of [0.27, 0.58])
      box("#9b7c59", x, y, z + dz, w - 0.25, 0.085, 0.08);
  }
  for (const sx of [-w / 2 + 0.18, w / 2 - 0.18])
    for (const sz of [-d / 2 + 0.18, d / 2 - 0.18])
      box("#6d513c", x + sx, 0.85, z + sz, 0.12, 1.6, 0.12);
  box("#6d513c", x, 1.6, z - d / 2 + 0.18, w - 0.3, 0.12, 0.14);
  roofAt(x, z - d / 2 + 0.4, 1.66, w + 0.4, 1.4, 0.38, {
    ink: "#5f665f",
    edge: "#999c92",
    drip: "#3b4440",
  });
  const pen = flush(scene);
  pen.userData.house = { x, z, w, d, angle: 0, floors: 1 };
  pen.userData.noAutoSign = true;
  pen.userData.place = s.id;
  box("#ba9862", x + w / 2 - 0.2, 0.32, z + 0.2, 0.62, 0.58, 0.58);
  flush(scene);
  for (const [dx, dz, ry, scale] of [
    [-0.75, -0.1, 0.5, 0.92],
    [0.2, -0.25, 2.4, 1],
    [1.15, 0.15, -0.7, 0.86],
  ]) {
    const sheep = createSheepModel();
    sheep.position.set(x + dx, 0.15, z + dz);
    sheep.rotation.y = ry;
    sheep.scale.multiplyScalar(scale);
    scene.add(sheep);
  }
  // 南岸的羊圈在近景山脊后：名牌抬到草棚脊上，远处的镜头才读得到整行字。
  addFrontBackPlaques(scene, s.name, x, z, w, d, 2.45, 0);
}

function buildTerraces(scene, s) {
  const { x, z, w, d } = s;
  // 五级石坎梯田由北向南逐级抬高，每级一层水光与两行青秧。
  for (let k = 0; k < 5; k++) {
    const ww = w - k * 1.5,
      zz = z - d / 2 + 0.74 + k * ((d - 1.2) / 5),
      y = 0.04 + k * 0.31;
    box("#8d897d", x, y + 0.11, zz + 0.43, ww + 0.2, 0.31, 0.24);
    box("#b2aa96", x, y + 0.28, zz + 0.43, ww + 0.26, 0.055, 0.2);
    box("#8e8c62", x, y + 0.07, zz, ww, 0.16, 0.9);
    box("#72a68e", x, y + 0.165, zz, ww - 0.35, 0.04, 0.66);
    for (let i = 0; i < Math.floor(ww / 0.7); i++) {
      const fx = x - ww / 2 + 0.38 + i * 0.7;
      for (const dz of [-0.19, 0.18]) {
        const fz = zz + dz;
        cone(
          i % 3 ? "#8eaf5f" : "#b5a958",
          fx,
          y + 0.44,
          fz,
          0.105,
          0.38,
          0.02,
        );
        cone("#a3bc6e", fx + 0.08, y + 0.51, fz + 0.03, 0.06, 0.26, 0.015);
      }
    }
  }
  // 田头一块小石堰与一处木栅，让梯田与山居连成一体。
  box("#7e7d74", x - w / 2 + 0.5, 0.42, z + d / 2 - 0.24, 0.72, 0.83, 0.68);
  box("#9e998a", x - w / 2 + 0.5, 0.86, z + d / 2 - 0.24, 0.82, 0.08, 0.76);
  const terraces = flush(scene);
  terraces.userData.house = { x, z, w, d, angle: 0, floors: 1 };
  terraces.userData.noAutoSign = true;
  terraces.userData.feature = "qinglan-terraces";
  terraces.userData.place = s.id;
  // 一块双面田牌立在临路的低田外沿，两根木桩从牌背一直插进土里。
  const signX = x + w / 2 - 2, signZ = z - d / 2 - 0.32;
  for (const side of [-1, 1])
    box("#735139", signX + side * 0.73, 0.57, signZ, 0.12, 1.28, 0.13);
  flush(scene);
  for (const side of [-1, 1])
    addPlaque(scene, s.name, signX, 1.22, signZ + side * 0.11,
      side > 0 ? 0 : Math.PI, 2.05);
}

function decorate(scene, s, mesh) {
  const { x, z, w, d, name } = s;
  if (s.id === "qinglanQinglou") {
    frontLanterns(scene, [x - 1.35, x + 1.35], 3.0, z + 1.18);
    box("#8c3829", x, 1.67, z + 1.0, w * 0.77, 0.13, 0.32);
    flush(scene);
  } else if (s.id === "qinglanOpera") {
    box("#953d2c", x - w * 0.3, 1.46, z + 1.16, 0.86, 1.68, 0.07);
    box("#953d2c", x + w * 0.3, 1.46, z + 1.16, 0.86, 1.68, 0.07);
    frontLanterns(scene, [x - 1.75, x + 1.75], 2.1, z + 1.23);
  } else if (s.id === "qinglanCasino") {
    box("#a88645", x, 1.7, z + 1.13, w * 0.58, 0.45, 0.08);
    box("#713b2d", x, 1.7, z + 1.18, w * 0.5, 0.1, 0.06);
    frontLanterns(scene, [x - 1.52, x + 1.52], 2.16, z + 1.19);
  } else if (s.id === "qinglanFlowerShop") {
    for (const dx of [-0.95, 0, 0.95]) {
      box("#785a3e", x + dx, 0.3, z + 1.15, 0.46, 0.38, 0.46);
      cone("#45754c", x + dx, 0.65, z + 1.15, 0.27, 0.39, 0.13);
      cone("#ecc16d", x + dx - 0.11, 0.85, z + 1.17, 0.115, 0.14, 0.055);
      cone("#e5a0a1", x + dx + 0.14, 0.8, z + 1.16, 0.105, 0.13, 0.045);
    }
    flush(scene);
  } else if (s.id === "qinglanPaintingShop") {
    for (const dx of [-0.82, 0, 0.82]) {
      box("#6e4b34", x + dx, 1.4, z + 1.15, 0.49, 0.86, 0.05);
      box("#e9d8b1", x + dx, 1.4, z + 1.18, 0.35, 0.68, 0.02);
    }
    flush(scene);
  } else if (s.id === "qinglanWeavingShop") {
    const colors = ["#a3493a", "#3f7280", "#c9964c", "#6d7e58", "#ece0bd"];
    for (let i = 0; i < 5; i++)
      box(colors[i], x - 1.1 + i * 0.55, 1.9, z + 1.22, 0.3, 0.92, 0.045);
    box("#5a402f", x, 2.39, z + 1.21, w * 0.78, 0.07, 0.07);
    for (const sx of [-w * 0.39, w * 0.39])
      box("#5e432f", x + sx, 1.2, z + 1.2, 0.065, 2.1, 0.065);
    flush(scene);
  } else if (s.id === "qinglanAcademy") {
    box("#7a6d5c", x - w / 2 + 0.5, 0.43, z + 1.0, 0.72, 0.8, 0.22);
    box("#a89a7e", x - w / 2 + 0.5, 0.88, z + 1.0, 0.82, 0.1, 0.32);
    for (const dx of [-1.4, 1.4]) {
      box("#7c5b40", x + dx, 0.33, z + 1.45, 0.76, 0.35, 0.52);
      box("#5a4030", x + dx, 0.54, z + 1.45, 0.88, 0.09, 0.63);
    }
    flush(scene);
  } else if (s.id === "qinglanDaoist") {
    // 道院前的石阶、香炉与太极金环。
    for (const dx of [-1.65, 1.65]) {
      box("#777266", x + dx, 0.3, z + 1.24, 0.55, 0.6, 0.55);
      box("#aaa18d", x + dx, 0.65, z + 1.24, 0.68, 0.1, 0.68);
      cone("#9b8b65", x + dx, 1.1, z + 1.24, 0.22, 0.77, 0.06);
    }
    box("#51453c", x, 0.37, z + 1.48, 0.9, 0.66, 0.62);
    box("#9d895f", x, 0.75, z + 1.48, 1.05, 0.09, 0.75);
    for (const dx of [-0.25, 0, 0.25])
      box("#e4c38a", x + dx, 0.92, z + 1.48, 0.035, 0.27, 0.035);
    const yinYang = new T.Mesh(
      new T.CircleGeometry(0.33, 24),
      new T.MeshBasicMaterial({ color: "#e9d6a7", side: T.DoubleSide }),
    );
    yinYang.position.set(x, 2.05, z + 1.17);
    scene.add(yinYang);
    const dot = new T.Mesh(
      new T.CircleGeometry(0.14, 20),
      new T.MeshBasicMaterial({ color: "#302822", side: T.DoubleSide }),
    );
    dot.position.set(x + 0.04, 2.08, z + 1.18);
    scene.add(dot);
    flush(scene);
  } else if (s.id === "qinglanMountainShrine") {
    for (const dx of [-0.85, -0.3, 0.3, 0.85])
      box(
        dx < 0 ? "#a04837" : "#d6aa52",
        x + dx,
        1.32,
        z + 1.15,
        0.075,
        0.41,
        0.035,
      );
    box("#54463a", x, 0.34, z + 1.35, 1.15, 0.6, 0.7);
    for (const dx of [-0.2, 0, 0.2])
      box("#e9c587", x + dx, 0.78, z + 1.35, 0.03, 0.24, 0.03);
    flush(scene);
  } else if (s.id === "qinglanPrison") {
    for (const dx of [-1.1, 0, 1.1]) {
      box("#2c2928", x + dx, 1.2, z + 1.17, 0.78, 0.51, 0.05);
      for (let i = -2; i <= 2; i++)
        box("#8a8780", x + dx + i * 0.13, 1.2, z + 1.205, 0.035, 0.5, 0.025);
    }
    flush(scene);
  } else if (s.id === "qinglanRestaurant") {
    frontLanterns(scene, [x - 1.7, x + 1.7], 2.84, z + 1.29);
    box("#34675e", x, 1.56, z + 1.18, w * 0.74, 0.12, 0.4);
    flush(scene);
  } else if (s.id === "qinglanInkWorkshop") {
    for (const dx of [-1.25, -0.35, 0.55, 1.35]) {
      cone("#484542", x + dx, 0.36, z + 1.24, 0.32, 0.52, 0.27);
      cone("#262421", x + dx, 0.63, z + 1.24, 0.255, 0.06, 0.255);
    }
    for (const dx of [-1.1, -0.4, 0.35, 1.1])
      box("#2f2a28", x + dx, 1.78, z + 1.18, 0.26, 0.63, 0.04);
    flush(scene);
  }
  addFrontBackPlaques(scene, name, x, z, w, d, 1.4, 0);
  mesh.userData.noAutoSign = true;
  mesh.userData.place = s.id;
}

export function buildQinglanSouthBank(scene, stoneBridge) {
  for (const bridge of QINGLAN_SOUTH_BRIDGES)
    stoneBridge(scene, bridge.x, bridge.z, { ...bridge });
  townRoad(scene, -86, 8.4, -86, 31.8, 2.4);
  townRoad(scene, -107.5, 15.2, -49, 15.2, 2.2);
  townRoad(scene, -107.5, 25.4, -49, 25.4, 2.0);
  for (const s of QINGLAN_EXTERIOR) {
    if (s.id === "qinglanCattleShed") {
      buildCattleShed(scene, s);
      continue;
    }
    if (s.id === "qinglanSheepPen") {
      buildSheepPen(scene, s);
      continue;
    }
    if (s.id === "qinglanTerraces") {
      buildTerraces(scene, s);
      continue;
    }
    const mesh = mountainHouse(scene, s.x, s.z, s.w, s.d, s.floors, 0, {
      watch: false,
      balcony: s.floors > 1,
    });
    decorate(scene, s, mesh);
  }
  // 南岸街灯：沿主街与两条横巷处点起山石风灯。
  for (const [x, z] of [
    [-103, 14.55],
    [-88.5, 14.55],
    [-68, 14.55],
    [-54, 14.55],
    [-103, 26.1],
    [-88.5, 26.1],
    [-74, 26.1],
    [-52, 26.1],
  ]) {
    box("#7c786d", x, 0.26, z, 0.3, 0.52, 0.3);
    lantern(x, 0.87, z);
  }
  flush(scene);
  return QINGLAN_EXTERIOR;
}
