import * as T from "three";

// 临江镇湖田旁的新农事片区：两片菜畦与几条被水车、脚步踩得发亮的泥路。
// 只修饰临江独立页的田野；不改云溪存档、任务和人物。

export const LINJIANG_VEGETABLE_PLOTS = Object.freeze([
  { x: 52.3, z: 47.6, w: 6, d: 3.5, seed: 53 },
  { x: 44.4, z: 46.5, w: 7.4, d: 3.6, seed: 61 },
]);

export const LINJIANG_MUD_PATHS = Object.freeze([
  {
    id: "hutian-main",
    width: 1.08,
    seed: 915,
    puddles: [0.18, 0.3, 0.42, 0.55, 0.66, 0.77, 0.88],
    points: [
      [73.1, 29.05],
      [71.2, 29.1],
      [68.2, 29.4],
      [65.2, 30.05],
      [62.8, 30.55],
      [62.1, 31.8],
      [62.05, 34.2],
      [62.05, 37.45],
      [62, 40],
      [61.95, 42.8],
    ],
  },
  {
    id: "hutian-west",
    width: 0.94,
    seed: 624,
    ruts: true,
    puddles: [0.14, 0.3, 0.46, 0.62, 0.78, 0.91],
    points: [
      [68.2, 29.4],
      [65.2, 30.05],
      [60.5, 30.5],
      [56.5, 30.5],
      [52.5, 30.75],
      [49.7, 31.1],
      [48.8, 32],
      [48.8, 34.5],
      [48.8, 36.3],
      [48.8, 38.5],
      [48.9, 41],
      [49, 43.4],
      [49.1, 45],
    ],
  },
  {
    id: "hutian-south",
    width: 0.96,
    seed: 486,
    puddles: [0.18, 0.43, 0.68, 0.9],
    points: [
      [49, 43.8],
      [52.4, 43.85],
      [55.6, 43.95],
      [58.4, 43.8],
      [60, 43.82],
    ],
  },
]);

const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);
const MUD_EDGE = new T.Color(0xa08969);
const MUD_MID = new T.Color(0x846d51);
const MUD_DEEP = new T.Color(0x6d5b44);

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addVegetablePlot(scene, plot) {
  const random = randomGenerator(plot.seed);
  const group = new T.Group();
  group.position.set(plot.x, 0, plot.z);
  group.userData.feature = "linjiang-vegetable-plot";
  group.userData.plot = plot;
  scene.add(group);

  const soilMat = new T.MeshStandardMaterial({
    color: 0x6a573f,
    roughness: 1,
    flatShading: true,
  });
  const ridgeMat = new T.MeshStandardMaterial({
    color: 0x8d7655,
    roughness: 1,
    flatShading: true,
  });
  const borderMat = new T.MeshStandardMaterial({
    color: 0x8f7e60,
    roughness: 1,
    flatShading: true,
  });
  const soil = new T.Mesh(new T.BoxGeometry(plot.w, 0.085, plot.d), soilMat);
  soil.position.y = 0.04;
  soil.receiveShadow = true;
  group.add(soil);
  for (const [x, z, w, d] of [
    [0, plot.d / 2 + 0.11, plot.w + 0.36, 0.22],
    [0, -plot.d / 2 - 0.11, plot.w + 0.36, 0.22],
    [plot.w / 2 + 0.11, 0, 0.22, plot.d],
    [-plot.w / 2 - 0.11, 0, 0.22, plot.d],
  ]) {
    const border = new T.Mesh(new T.BoxGeometry(w, 0.16, d), borderMat);
    border.position.set(x, 0.06, z);
    border.receiveShadow = true;
    group.add(border);
  }

  const rows = Math.max(4, Math.round(plot.d / 0.58));
  const cabbages = [];
  const stalks = [];
  const greens = [
    new T.Color(0x567e4c),
    new T.Color(0x6d945b),
    new T.Color(0x809c58),
    new T.Color(0x497351),
  ];
  for (let row = 0; row < rows; row++) {
    const pz = -plot.d / 2 + 0.3 + (row / (rows - 1)) * (plot.d - 0.6);
    const ridge = new T.Mesh(
      new T.BoxGeometry(plot.w - 0.36, 0.035, 0.17),
      ridgeMat,
    );
    ridge.position.set(0, 0.09, pz);
    ridge.receiveShadow = true;
    group.add(ridge);
    const planting = (row + plot.seed) % 2 === 0;
    const cols = Math.floor((plot.w - 0.58) / (planting ? 0.48 : 0.39));
    for (let col = 0; col < cols; col++) {
      const px =
        -plot.w / 2 +
        0.36 +
        (col / Math.max(1, cols - 1)) * (plot.w - 0.72) +
        (planting ? 0 : (random() - 0.5) * 0.08);
      const pz2 = pz + (random() - 0.5) * 0.07;
      if (planting) {
        const r = 0.14 + random() * 0.055;
        const obj = new T.Object3D();
        obj.position.set(px, 0.15 + r * 0.55, pz2);
        obj.rotation.set(0, random() * TAU, 0);
        obj.scale.set(
          r,
          r * (0.74 + random() * 0.18),
          r * (0.86 + random() * 0.18),
        );
        obj.updateMatrix();
        cabbages.push({
          matrix: obj.matrix.clone(),
          color: greens[Math.floor(random() * greens.length)],
        });
      } else {
        for (let blade = 0; blade < 4; blade++) {
          const a = random() * TAU;
          const h = 0.25 + random() * 0.14;
          const obj = new T.Object3D();
          obj.position.set(
            px + Math.cos(a) * 0.045,
            0.116,
            pz2 + Math.sin(a) * 0.045,
          );
          obj.scale.set(0.72 + random() * 0.35, h, 0.72 + random() * 0.35);
          const dir = new T.Vector3(
            Math.cos(a) * 0.24,
            1,
            Math.sin(a) * 0.24,
          ).normalize();
          obj.quaternion.setFromUnitVectors(UP, dir);
          obj.updateMatrix();
          stalks.push({
            matrix: obj.matrix.clone(),
            color: greens[(blade + row + plot.seed) % greens.length],
          });
        }
      }
    }
  }
  if (cabbages.length) {
    const cabbagesMesh = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        flatShading: true,
      }),
      cabbages.length,
    );
    for (let i = 0; i < cabbages.length; i++) {
      cabbagesMesh.setMatrixAt(i, cabbages[i].matrix);
      cabbagesMesh.setColorAt(i, cabbages[i].color);
    }
    cabbagesMesh.castShadow = true;
    cabbagesMesh.receiveShadow = true;
    cabbagesMesh.instanceMatrix.needsUpdate = true;
    cabbagesMesh.instanceColor.needsUpdate = true;
    cabbagesMesh.userData.feature = "linjiang-cabbage";
    group.add(cabbagesMesh);
  }
  if (stalks.length) {
    const stalksMesh = new T.InstancedMesh(
      new T.ConeGeometry(0.031, 1, 4).translate(0, 0.5, 0),
      new T.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        flatShading: true,
      }),
      stalks.length,
    );
    for (let i = 0; i < stalks.length; i++) {
      stalksMesh.setMatrixAt(i, stalks[i].matrix);
      stalksMesh.setColorAt(i, stalks[i].color);
    }
    stalksMesh.castShadow = true;
    stalksMesh.receiveShadow = true;
    stalksMesh.instanceMatrix.needsUpdate = true;
    stalksMesh.instanceColor.needsUpdate = true;
    stalksMesh.userData.feature = "linjiang-scallion";
    group.add(stalksMesh);
  }
  return group;
}

function ribbonGeometry(
  curve,
  width,
  colorA,
  colorB,
  seed,
  lateral = 0,
  edge = 1,
) {
  const random = randomGenerator(seed);
  const steps = Math.max(18, Math.ceil(curve.getLength() * 5.2));
  const positions = new Float32Array((steps + 1) * 9);
  const colors = new Float32Array((steps + 1) * 9);
  const normals = new Float32Array((steps + 1) * 9);
  const indices = [];
  const p = new T.Vector3(),
    tangent = new T.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tangent);
    const nx = -tangent.z,
      nz = tangent.x;
    const half =
      (width / 2) *
      (0.88 + 0.12 * Math.sin(t * 19 + seed * 0.01) + (random() - 0.5) * 0.14) *
      edge;
    for (let j = 0; j < 3; j++) {
      const offset = lateral + (j - 1) * half;
      const k = (i * 3 + j) * 3;
      positions[k] = p.x + nx * offset;
      positions[k + 1] = 0.021 + j * 0.0006;
      positions[k + 2] = p.z + nz * offset;
      const c = j === 1 ? colorB : colorA;
      colors[k] = c.r;
      colors[k + 1] = c.g;
      colors[k + 2] = c.b;
      normals[k + 1] = 1;
    }
    if (i < steps) {
      const a = i * 3,
        b = (i + 1) * 3;
      indices.push(
        a,
        b,
        a + 1,
        a + 1,
        b,
        b + 1,
        a + 1,
        b + 1,
        a + 2,
        a + 2,
        b + 1,
        b + 2,
      );
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function buildMudPath(scene, path) {
  const curve = new T.CatmullRomCurve3(
    path.points.map(([x, z]) => new T.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const group = new T.Group();
  group.userData.feature = "linjiang-mud-path";
  group.userData.pathId = path.id;
  group.userData.puddles = path.puddles.length;
  scene.add(group);
  const ribbon = new T.Mesh(
    ribbonGeometry(curve, path.width, MUD_EDGE, MUD_MID, path.seed),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
      metalness: 0,
      side: T.DoubleSide,
    }),
  );
  ribbon.receiveShadow = true;
  ribbon.userData.feature = "linjiang-mud-ribbon";
  group.add(ribbon);
  if (path.ruts) {
    const rutMat = new T.MeshStandardMaterial({
      color: 0x554637,
      roughness: 0.8,
      side: T.DoubleSide,
    });
    for (const side of [-1, 1]) {
      const rut = new T.Mesh(
        ribbonGeometry(
          curve,
          path.width * 0.14,
          MUD_DEEP,
          MUD_DEEP,
          path.seed + side,
          side * path.width * 0.25,
        ),
        rutMat,
      );
      rut.position.y = 0.004;
      rut.receiveShadow = true;
      group.add(rut);
    }
  }

  const random = randomGenerator(path.seed + 701);
  const puddleGeo = new T.CircleGeometry(1, 24);
  const puddleMat = new T.MeshStandardMaterial({
    color: 0x678783,
    roughness: 0.2,
    metalness: 0.04,
    transparent: true,
    opacity: 0.9,
  });
  const glintMat = new T.MeshBasicMaterial({
    color: 0xc5ddd0,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
  const p = new T.Vector3(),
    tangent = new T.Vector3();
  for (const t of path.puddles) {
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tangent);
    const nx = -tangent.z,
      nz = tangent.x;
    const offset = (random() - 0.5) * path.width * 0.4;
    const rx = path.width * (0.24 + random() * 0.16);
    const rz = rx * (0.48 + random() * 0.2);
    const px = p.x + nx * offset;
    const pz = p.z + nz * offset;
    const angle = Math.atan2(-tangent.z, tangent.x);
    const puddle = new T.Mesh(puddleGeo, puddleMat);
    puddle.position.set(px, 0.026, pz);
    puddle.rotation.order = "YXZ";
    puddle.rotation.y = angle;
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(rx, rz, 1);
    puddle.receiveShadow = true;
    puddle.userData.feature = "linjiang-mud-puddle";
    group.add(puddle);
    const glint = new T.Mesh(puddleGeo, glintMat);
    glint.position.set(px + (random() - 0.5) * rx * 0.4, 0.028, pz - rz * 0.16);
    glint.rotation.order = "YXZ";
    glint.rotation.y = angle;
    glint.rotation.x = -Math.PI / 2;
    glint.scale.set(rx * 0.42, rz * 0.13, 1);
    glint.renderOrder = 3;
    group.add(glint);
  }

  const printGeometry = new T.CircleGeometry(1, 8).rotateX(-Math.PI / 2);
  const prints = [];
  const printCount = Math.max(8, Math.floor(curve.getLength() / 0.48));
  for (let i = 0; i < printCount; i++) {
    const t = (i + 0.35) / printCount;
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tangent);
    const nx = -tangent.z,
      nz = tangent.x;
    const side = i % 2 ? 1 : -1;
    const obj = new T.Object3D();
    obj.position.set(
      p.x + nx * side * path.width * 0.17,
      0.029,
      p.z + nz * side * path.width * 0.17,
    );
    obj.rotation.y =
      Math.atan2(-tangent.z, tangent.x) + (random() - 0.5) * 0.35;
    obj.scale.set(0.155 + random() * 0.035, 1, 0.062 + random() * 0.015);
    obj.updateMatrix();
    prints.push(obj.matrix.clone());
  }
  const footprints = new T.InstancedMesh(
    printGeometry,
    new T.MeshBasicMaterial({
      color: 0x45372c,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    prints.length,
  );
  for (let i = 0; i < prints.length; i++) footprints.setMatrixAt(i, prints[i]);
  footprints.instanceMatrix.needsUpdate = true;
  footprints.renderOrder = 2;
  footprints.userData.feature = "linjiang-mud-footprints";
  footprints.userData.count = prints.length;
  group.add(footprints);
  return group;
}

export function buildLinjiangFarmland(scene) {
  for (const plot of LINJIANG_VEGETABLE_PLOTS) addVegetablePlot(scene, plot);
  for (const path of LINJIANG_MUD_PATHS) buildMudPath(scene, path);
}
