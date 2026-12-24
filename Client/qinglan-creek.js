import * as T from "three";

// 青岚旧镇与南岸之间的中溪：由原来笔直的水带改成一条会拐弯的浅溪。
// 河道、岸带与走位碰撞共用同一条中心线，桥中心仍落在 z=4 的旧桥面上。

export const QINGLAN_CREEK = Object.freeze({
  xMin: -161,
  xMax: -11,
  halfWidth: 2.15,
  bank: 0.48,
  points: Object.freeze([
    [-161, 4],
    [-153, 2.95],
    [-143, 4.9],
    [-133, 3.05],
    [-123, 4.9],
    [-112, 3.05],
    [-102, 4.8],
    [-94, 3.05],
    [-86, 4],
    [-80, 5],
    [-72, 3.1],
    [-64, 4.85],
    [-58, 4],
    [-52, 3.05],
    // 水磨的引水渠口在北岸 z≈0.6；溪心往北收一点，让渠口仍落在新溪岸上。
    [-46.2, 2.92],
    [-40, 4.95],
    [-33, 3.1],
    [-26, 4.85],
    [-19, 3.05],
    [-11, 4],
  ]),
});

const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function qinglanCreekZ(x) {
  const points = QINGLAN_CREEK.points;
  const clamped = Math.min(QINGLAN_CREEK.xMax, Math.max(QINGLAN_CREEK.xMin, x));
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i],
      [x1, z1] = points[i + 1];
    if (clamped > x1 && i < points.length - 2) continue;
    const t = Math.min(1, Math.max(0, (clamped - x0) / (x1 - x0)));
    const s = t * t * (3 - 2 * t);
    return z0 + (z1 - z0) * s;
  }
  return points[points.length - 1][1];
}

export function qinglanCreekInWater(x, z, pad = 0) {
  if (x < QINGLAN_CREEK.xMin - pad || x > QINGLAN_CREEK.xMax + pad)
    return false;
  return Math.abs(z - qinglanCreekZ(x)) < QINGLAN_CREEK.halfWidth + pad;
}

function creekFrame(x) {
  const z = qinglanCreekZ(x);
  const dx = 0.15;
  const slope =
    (qinglanCreekZ(Math.min(QINGLAN_CREEK.xMax, x + dx)) -
      qinglanCreekZ(Math.max(QINGLAN_CREEK.xMin, x - dx))) /
    (Math.min(QINGLAN_CREEK.xMax, x + dx) -
      Math.max(QINGLAN_CREEK.xMin, x - dx));
  const norm = Math.hypot(1, slope);
  return { x, z, nx: -slope / norm, nz: 1 / norm };
}

function ribbonGeometry(width, y, waterPlane = false) {
  const steps = Math.ceil((QINGLAN_CREEK.xMax - QINGLAN_CREEK.xMin) / 0.62);
  const positions = new Float32Array((steps + 1) * 6);
  const normals = new Float32Array((steps + 1) * 6);
  const uvs = waterPlane ? new Float32Array((steps + 1) * 4) : null;
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const x =
      QINGLAN_CREEK.xMin +
      ((QINGLAN_CREEK.xMax - QINGLAN_CREEK.xMin) * i) / steps;
    const frame = creekFrame(x);
    for (let j = 0; j < 2; j++) {
      const s = (j === 0 ? -0.5 : 0.5) * width;
      const k = (i * 2 + j) * 3;
      const px = frame.x + frame.nx * s;
      const pz = frame.z + frame.nz * s;
      if (waterPlane) {
        // 整张河面旋转 -90° 铺到地面；局部 XY 留给 townWater 同款水纹水面。
        positions[k] = px;
        positions[k + 1] = -pz;
        positions[k + 2] = 0;
        normals[k + 2] = 1;
      } else {
        positions[k] = px;
        positions[k + 1] = y;
        positions[k + 2] = pz;
        normals[k + 1] = 1;
      }
      if (uvs) uvs.set([j, 0.5], i * 4 + j * 2);
    }
    if (i < steps) {
      const a = i * 2,
        b = (i + 1) * 2;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
  if (uvs) geometry.setAttribute("uv", new T.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function nearBridge(x) {
  return (
    Math.abs(x + 86) < 2.3 ||
    Math.abs(x + 58) < 2.3 ||
    Math.abs(x + 46.2) < 1.25
  );
}

function addShoreDetails(scene) {
  const random = randomGenerator(82731);
  const stones = [],
    reeds = [];
  const stoneColors = [0x777568, 0x918d7d, 0xa29b88, 0x686b60];
  const reedColors = [0x758352, 0x8d9555, 0x9c9b5b, 0x6b7c4e];
  for (let x = -157; x <= -15; x += 6.2) {
    for (const side of [-1, 1]) {
      const px = x + (random() - 0.5) * 3.4;
      if (nearBridge(px)) continue;
      const frame = creekFrame(px);
      const off =
        side *
        (QINGLAN_CREEK.halfWidth +
          QINGLAN_CREEK.bank * (0.28 + random() * 0.58));
      const r = 0.1 + random() * 0.16;
      const obj = new T.Object3D();
      obj.position.set(
        frame.x + frame.nx * off,
        r * 0.44,
        frame.z + frame.nz * off,
      );
      obj.rotation.set(random() * 0.7, random() * TAU, random() * 0.5);
      obj.scale.set(r, r * (0.55 + random() * 0.3), r * (0.8 + random() * 0.4));
      obj.updateMatrix();
      stones.push({
        matrix: obj.matrix.clone(),
        color: stoneColors[Math.floor(random() * stoneColors.length)],
      });
      if (random() < 0.72) {
        const rx = px + (random() - 0.5) * 2.4;
        if (!nearBridge(rx)) {
          const rframe = creekFrame(rx);
          const roff = side * (QINGLAN_CREEK.halfWidth + 0.08 + random() * 0.3);
          const blades = 2 + Math.floor(random() * 3);
          for (let i = 0; i < blades; i++) {
            const a = random() * TAU;
            const h = 0.42 + random() * 0.4;
            const o = new T.Object3D();
            o.position.set(
              rframe.x + rframe.nx * roff + Math.cos(a) * 0.11,
              0.015,
              rframe.z + rframe.nz * roff + Math.sin(a) * 0.11,
            );
            o.scale.set(0.65 + random() * 0.5, h, 0.65 + random() * 0.5);
            const dir = new T.Vector3(
              Math.cos(a) * 0.22 + rframe.nx * side * 0.18,
              1,
              Math.sin(a) * 0.22 + rframe.nz * side * 0.18,
            ).normalize();
            o.quaternion.setFromUnitVectors(UP, dir);
            o.updateMatrix();
            reeds.push({
              matrix: o.matrix.clone(),
              color: reedColors[Math.floor(random() * reedColors.length)],
            });
          }
        }
      }
    }
  }
  const stonesMesh = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      flatShading: true,
    }),
    stones.length,
  );
  for (let i = 0; i < stones.length; i++) {
    stonesMesh.setMatrixAt(i, stones[i].matrix);
    stonesMesh.setColorAt(i, new T.Color(stones[i].color));
  }
  stonesMesh.instanceMatrix.needsUpdate = true;
  stonesMesh.instanceColor.needsUpdate = true;
  stonesMesh.castShadow = stonesMesh.receiveShadow = true;
  stonesMesh.userData.feature = "qinglan-creek-stones";
  scene.add(stonesMesh);
  const reedsMesh = new T.InstancedMesh(
    new T.ConeGeometry(0.032, 1, 4).translate(0, 0.5, 0),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      flatShading: true,
    }),
    reeds.length,
  );
  for (let i = 0; i < reeds.length; i++) {
    reedsMesh.setMatrixAt(i, reeds[i].matrix);
    reedsMesh.setColorAt(i, new T.Color(reeds[i].color));
  }
  reedsMesh.instanceMatrix.needsUpdate = true;
  reedsMesh.instanceColor.needsUpdate = true;
  reedsMesh.castShadow = true;
  reedsMesh.userData.feature = "qinglan-creek-reeds";
  scene.add(reedsMesh);
}

export function buildQinglanCreek(scene) {
  const bank = new T.Mesh(
    ribbonGeometry((QINGLAN_CREEK.halfWidth + QINGLAN_CREEK.bank) * 2, -0.026),
    new T.MeshStandardMaterial({
      color: 0xbcb19b,
      roughness: 1,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
  bank.receiveShadow = true;
  bank.userData.feature = "qinglan-creek-bank";
  scene.add(bank);
  const water = new T.Mesh(
    ribbonGeometry(QINGLAN_CREEK.halfWidth * 2, 0, true),
    new T.MeshStandardMaterial(),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.014;
  water.receiveShadow = true;
  water.userData.surface = "canal";
  water.userData.feature = "qinglan-creek-water";
  scene.add(water);
  addShoreDetails(scene);
  scene.userData.qinglanCreek = {
    halfWidth: QINGLAN_CREEK.halfWidth,
    bank: QINGLAN_CREEK.bank,
    centerAt: qinglanCreekZ,
  };
}
