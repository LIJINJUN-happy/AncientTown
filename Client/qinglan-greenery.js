import * as T from "three";

// 青岚镇南岸新街的补充植被：低矮灌木、草丛与几处枯木。
// 全部在已有屋基、铺砖和步行碰撞之外找空草地落点；不改变任务、存活档或 NPC。

export const QINGLAN_DEADWOOD = Object.freeze([
  { x: -45.2, z: 29.2, kind: "hollow", yaw: 0.42, scale: 1.06 },
  { x: -92.7, z: 33.4, kind: "stump", yaw: -0.6, scale: 1 },
  { x: -104.9, z: 32.7, kind: "fallen", yaw: 1.16, scale: 0.92 },
  { x: -61.8, z: 23.5, kind: "snag", yaw: 0.28, scale: 1 },
  { x: -103.7, z: -31.8, kind: "snag", yaw: 1.05, scale: 0.92 },
  { x: -72.1, z: -34.8, kind: "stump", yaw: 0.3, scale: 0.9 },
]);

const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);
const SHRUB_COUNT = 32;
const GRASS_COUNT = 112;

const SHRUB_TONES = [
  [0x526843, 0x62774b, 0x728452, 0x465d3d],
  [0x807142, 0x927b43, 0x6d633a, 0xa08a50],
  [0x83532f, 0x98633a, 0x74482f, 0xa77342],
];
const GRASS_COLORS = [0x9c9665, 0x808756, 0xafa067, 0x6d7a4b, 0xbcab70];
const BLADE_DIR = new T.Vector3();

// 中溪改弯并收窄后，旧直河道的河床会露出可走的草岸；这片新岸交给溪石与芦苇，
// 不参加先前已经布置好的随机灌木/草丛采样，保持原有补植位置与草叶数量不变。
function wasStraightRiver(x, z, pad) {
  return x > -161 - pad && x < -11 + pad && z > 0.75 - pad && z < 7.25 + pad;
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createGrassSurfaceCheck(scene) {
  scene.updateMatrixWorld(true);
  const blockers = [];
  for (const obj of scene.children) {
    const kind = obj.userData?.surface;
    if (!kind || kind === "grass") continue;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    blockers.push(obj);
  }
  const point = new T.Vector3();
  return (x, z, pad = 0) => {
    for (const obj of blockers) {
      point.set(x, 0, z);
      obj.worldToLocal(point);
      const box = obj.geometry.boundingBox;
      if (
        point.x > box.min.x - pad &&
        point.x < box.max.x + pad &&
        point.y > box.min.y - pad &&
        point.y < box.max.y + pad
      )
        return false;
    }
    return true;
  };
}

function createRoofDistance(scene) {
  scene.updateMatrixWorld(true);
  const bounds = [];
  for (const mesh of scene.children) {
    if (mesh.userData.house || mesh.userData.style) {
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox;
      bounds.push([
        mesh,
        new T.Box2(new T.Vector2(min.x, min.z), new T.Vector2(max.x, max.z)),
      ]);
    } else {
      for (const { x, z, hw, hd } of mesh.userData.roofs || [])
        bounds.push([
          mesh,
          new T.Box2(
            new T.Vector2(x - hw, z - hd),
            new T.Vector2(x + hw, z + hd),
          ),
        ]);
    }
  }
  const point = new T.Vector3(),
    local = new T.Vector2();
  return (x, z) => {
    let nearest = Infinity;
    for (const [mesh, box] of bounds) {
      mesh.worldToLocal(point.set(x, 0, z));
      nearest = Math.min(
        nearest,
        box.distanceToPoint(local.set(point.x, point.z)),
      );
    }
    return nearest;
  };
}

function pickShrubSpots(map, isGrass, roofDistance) {
  const random = randomGenerator(93017);
  const spots = [];
  for (let tries = 0; tries < 50000 && spots.length < SHRUB_COUNT; tries++) {
    const x = -108 + random() * 67.5;
    const z = random() < 0.82 ? 5.7 + random() * 29.2 : -36 + random() * 41;
    const r = 0.62 + random() * 0.36;
    if (wasStraightRiver(x, z, r * 1.15 + 0.05)) continue;
    // 按整丛灌木的外沿避让，而不是只看丛心；别让叶子拱进墙脚或石路。
    if (!map.pass(x, z, r * 1.15 + 0.05) || !isGrass(x, z, r * 1.15 + 0.05))
      continue;
    if (roofDistance(x, z) < r * 1.15 + 0.08) continue;
    if (QINGLAN_DEADWOOD.some((d) => Math.hypot(d.x - x, d.z - z) < 1.15))
      continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 2.1)) continue;
    const pick = random();
    spots.push({
      x: +x.toFixed(2),
      z: +z.toFixed(2),
      r,
      tone: pick < 0.5 ? 0 : pick < 0.79 ? 1 : 2,
    });
  }
  if (spots.length < SHRUB_COUNT)
    throw new Error(`青岚灌木只找到 ${spots.length} 处合适草地`);
  return spots;
}

function pickGrassSpots(map, isGrass, roofDistance, shrubs) {
  const random = randomGenerator(83041);
  const spots = [];
  for (let tries = 0; tries < 60000 && spots.length < GRASS_COUNT; tries++) {
    const x = -108 + random() * 67.5;
    const z = random() < 0.76 ? 5.7 + random() * 29.2 : -36 + random() * 41;
    if (wasStraightRiver(x, z, 0.46)) continue;
    if (!map.pass(x, z, 0.46) || !isGrass(x, z, 0.4)) continue;
    if (roofDistance(x, z) < 0.26) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 0.8)) continue;
    if (shrubs.some((s) => Math.hypot(s.x - x, s.z - z) < 0.52)) continue;
    spots.push({
      x: +x.toFixed(2),
      z: +z.toFixed(2),
      h: 0.23 + random() * 0.33,
      blades: 5 + Math.floor(random() * 4),
    });
  }
  if (spots.length < GRASS_COUNT)
    throw new Error(`青岚草丛只找到 ${spots.length} 处合适草地`);
  return spots;
}

function addShrubs(scene, spots) {
  const random = randomGenerator(49211);
  const items = [];
  const add = (x, y, z, w, h, d, angle, color) => {
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.rotation.set(0, angle, 0);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    items.push({ matrix: obj.matrix.clone(), color });
  };
  for (const spot of spots) {
    const palette = SHRUB_TONES[spot.tone];
    const lobes = 4 + Math.floor(random() * 3);
    for (let i = 0; i < lobes; i++) {
      const central = i === 0;
      const a = random() * TAU;
      const r = central ? 0 : spot.r * (0.16 + random() * 0.5);
      const w = spot.r * (central ? 0.66 : 0.25 + random() * 0.27);
      const h = w * (0.58 + random() * 0.24);
      add(
        spot.x + Math.cos(a) * r,
        h * 0.78,
        spot.z + Math.sin(a) * r,
        w,
        h,
        w * (0.8 + random() * 0.22),
        random() * TAU,
        palette[(i + spot.tone) % palette.length],
      );
    }
    // 顶部两簇浅色新梢，让灌木不是圆滚滚的一团。
    for (let i = 0; i < 2; i++) {
      const a = random() * TAU;
      const r = spot.r * (0.12 + random() * 0.18);
      const w = spot.r * (0.17 + random() * 0.1);
      add(
        spot.x + Math.cos(a) * r,
        spot.r * (0.68 + random() * 0.12),
        spot.z + Math.sin(a) * r,
        w,
        w * 0.9,
        w,
        random() * TAU,
        palette[2],
      );
    }
  }
  const leaves = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      flatShading: true,
    }),
    items.length,
  );
  for (let i = 0; i < items.length; i++) {
    leaves.setMatrixAt(i, items[i].matrix);
    leaves.setColorAt(i, new T.Color(items[i].color));
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.instanceColor.needsUpdate = true;
  leaves.castShadow = leaves.receiveShadow = true;
  leaves.userData.feature = "qinglan-shrubs";
  leaves.userData.count = spots.length;
  scene.add(leaves);

  const stems = new T.InstancedMesh(
    new T.CylinderGeometry(0.02, 0.042, 0.6, 4).translate(0, 0.3, 0),
    new T.MeshStandardMaterial({
      color: 0x554332,
      roughness: 1,
      flatShading: true,
    }),
    spots.length * 2,
  );
  let index = 0;
  for (const spot of spots) {
    for (let i = 0; i < 2; i++) {
      const obj = new T.Object3D();
      const a = random() * TAU;
      const r = spot.r * (0.15 + random() * 0.28);
      obj.position.set(
        spot.x + Math.cos(a) * r,
        0.02,
        spot.z + Math.sin(a) * r,
      );
      obj.rotation.set(
        (random() - 0.5) * 0.42,
        random() * TAU,
        (random() - 0.5) * 0.42,
      );
      obj.scale.setScalar(0.7 + random() * 0.5);
      obj.updateMatrix();
      stems.setMatrixAt(index++, obj.matrix);
    }
  }
  stems.instanceMatrix.needsUpdate = true;
  stems.castShadow = true;
  stems.userData.feature = "qinglan-shrub-stems";
  scene.add(stems);
  return leaves;
}

function addGrass(scene, spots) {
  const random = randomGenerator(60271);
  const items = [];
  for (const spot of spots) {
    for (let i = 0; i < spot.blades; i++) {
      const a = random() * TAU;
      const rad = Math.sqrt(random()) * 0.17;
      const tilt = 0.18 + random() * 0.42;
      const height = spot.h * (0.6 + random() * 0.5);
      const obj = new T.Object3D();
      obj.position.set(
        spot.x + Math.cos(a) * rad,
        0.018,
        spot.z + Math.sin(a) * rad,
      );
      obj.scale.set(0.72 + random() * 0.55, height, 0.72 + random() * 0.55);
      BLADE_DIR.set(Math.cos(a) * tilt, 1, Math.sin(a) * tilt).normalize();
      obj.quaternion.setFromUnitVectors(UP, BLADE_DIR);
      obj.updateMatrix();
      items.push({
        matrix: obj.matrix.clone(),
        color: GRASS_COLORS[Math.floor(random() * GRASS_COLORS.length)],
      });
    }
  }
  const grass = new T.InstancedMesh(
    new T.ConeGeometry(0.036, 1, 3).translate(0, 0.5, 0),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      flatShading: true,
    }),
    items.length,
  );
  for (let i = 0; i < items.length; i++) {
    grass.setMatrixAt(i, items[i].matrix);
    grass.setColorAt(i, new T.Color(items[i].color));
  }
  grass.instanceMatrix.needsUpdate = true;
  grass.instanceColor.needsUpdate = true;
  grass.userData.feature = "qinglan-grass";
  grass.userData.count = spots.length;
  grass.receiveShadow = true;
  scene.add(grass);
  return grass;
}

function addDeadwood(scene) {
  const bark = new T.MeshStandardMaterial({
    color: 0x696357,
    roughness: 1,
    flatShading: true,
  });
  const barkLight = new T.MeshStandardMaterial({
    color: 0x817763,
    roughness: 1,
    flatShading: true,
  });
  const cutWood = new T.MeshStandardMaterial({
    color: 0xbfac83,
    roughness: 0.95,
    flatShading: true,
  });
  const hollow = new T.MeshStandardMaterial({
    color: 0x352f28,
    roughness: 1,
  });
  const moss = new T.MeshStandardMaterial({
    color: 0x566845,
    roughness: 1,
    flatShading: true,
  });
  const fungus = new T.MeshStandardMaterial({
    color: 0xbd8f51,
    roughness: 0.9,
    flatShading: true,
  });
  const darkFungus = new T.MeshStandardMaterial({
    color: 0x8a623b,
    roughness: 1,
    flatShading: true,
  });

  const limb = (parent, from, to, r0, r1, material = bark) => {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      length = a.distanceTo(b);
    const mesh = new T.Mesh(
      new T.CylinderGeometry(r1, r0, length, 6, 1),
      material,
    );
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const flat = (parent, geometry, material, x, y, z, rotation = 0) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(-Math.PI / 2, 0, rotation);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const roots = (parent) => {
    for (const [x, z] of [
      [0.42, 0.12],
      [-0.3, 0.32],
      [-0.12, -0.37],
    ])
      limb(parent, [0, 0.09, 0], [x, 0.025, z], 0.13, 0.035, bark);
  };
  const makeFallen = (d) => {
    const group = new T.Group();
    const length = 2.15;
    const log = new T.Mesh(
      new T.CylinderGeometry(0.24, 0.3, length, 8, 3),
      bark,
    );
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.275;
    log.castShadow = log.receiveShadow = true;
    group.add(log);
    // 两端断口与空心的黑圈：远看也能看出这是枯倒的老木，不是新木头。
    for (const sign of [-1, 1]) {
      const face = new T.Mesh(new T.CircleGeometry(0.235, 8), cutWood);
      face.rotation.y = sign * (Math.PI / 2);
      face.position.set(sign * (length / 2 + 0.004), 0.275, 0);
      group.add(face);
    }
    if (d.kind === "hollow") {
      const hole = new T.Mesh(new T.CircleGeometry(0.105, 8), hollow);
      hole.rotation.y = Math.PI / 2;
      hole.position.set(length / 2 + 0.011, 0.275, 0);
      group.add(hole);
    } else {
      const hole = new T.Mesh(new T.CircleGeometry(0.033, 7), hollow);
      hole.rotation.y = Math.PI / 2;
      hole.position.set(length / 2 + 0.011, 0.275, 0);
      group.add(hole);
    }
    limb(group, [0.16, 0.48, 0], [0.43, 0.79, 0.27], 0.065, 0.032, bark);
    limb(group, [-0.36, 0.46, 0.08], [-0.56, 0.66, 0.34], 0.052, 0.025, bark);
    const mossPatch = new T.Mesh(new T.SphereGeometry(1, 7, 4), moss);
    mossPatch.position.set(0.16, 0.535, -0.025);
    mossPatch.scale.set(0.33, 0.058, 0.19);
    mossPatch.receiveShadow = true;
    group.add(mossPatch);
    for (const [x, y, z, s] of [
      [-0.42, 0.37, 0.245, 0.1],
      [0.3, 0.4, 0.25, 0.075],
    ]) {
      const shelf = new T.Mesh(new T.SphereGeometry(1, 7, 4), fungus);
      shelf.position.set(x, y, z);
      shelf.scale.set(s * 1.35, s * 0.47, s * 0.65);
      shelf.castShadow = true;
      group.add(shelf);
    }
    return group;
  };
  const makeStump = (d) => {
    const group = new T.Group();
    roots(group);
    limb(group, [0, 0, 0], [0.02, 0.54, 0], 0.36, 0.31, bark);
    flat(group, new T.CircleGeometry(0.3, 8), cutWood, 0.02, 0.544, 0);
    flat(group, new T.CircleGeometry(0.09, 8), hollow, 0.02, 0.547, 0);
    limb(group, [0.08, 0.44, 0.03], [0.36, 0.86, 0.12], 0.075, 0.012, bark);
    limb(
      group,
      [-0.12, 0.3, 0.1],
      [-0.27, 0.58, 0.23],
      0.055,
      0.018,
      barkLight,
    );
    const shelf = new T.Mesh(new T.SphereGeometry(1, 7, 4), fungus);
    shelf.position.set(0.3, 0.33, 0.1);
    shelf.scale.set(0.14, 0.055, 0.12);
    group.add(shelf);
    if (d.scale === 1) {
      const spot = new T.Mesh(new T.SphereGeometry(1, 7, 4), darkFungus);
      spot.position.set(-0.01, 0.49, 0.25);
      spot.scale.set(0.09, 0.045, 0.09);
      group.add(spot);
    }
    return group;
  };
  const makeSnag = (d) => {
    const group = new T.Group();
    roots(group);
    limb(group, [0, 0, 0], [-0.03, 1.22, 0.02], 0.31, 0.22, bark);
    limb(group, [-0.03, 1.18, 0.02], [0.09, 2.35, -0.05], 0.22, 0.105, bark);
    limb(group, [0.05, 1.28, 0], [0.78, 1.94, 0.15], 0.13, 0.055, bark);
    limb(group, [0.76, 1.92, 0.15], [1.15, 2.22, 0.26], 0.055, 0.017, bark);
    limb(group, [0.52, 1.77, 0.08], [0.66, 2.15, -0.18], 0.05, 0.014, bark);
    limb(group, [0.04, 1.37, 0.01], [-0.62, 1.84, -0.18], 0.12, 0.05, bark);
    limb(group, [-0.6, 1.82, -0.18], [-0.95, 2.12, -0.3], 0.05, 0.014, bark);
    limb(group, [0.07, 2.22, -0.04], [0.35, 2.8, -0.16], 0.06, 0.016, bark);
    limb(
      group,
      [-0.06, 1.72, 0.01],
      [-0.06, 2.18, 0.32],
      0.065,
      0.02,
      barkLight,
    );
    const mossPatch = new T.Mesh(new T.SphereGeometry(1, 7, 4), moss);
    mossPatch.position.set(0.02, 0.09, 0.02);
    mossPatch.scale.set(0.26, 0.09, 0.24);
    group.add(mossPatch);
    if (d.scale > 0.95) {
      const shelf = new T.Mesh(new T.SphereGeometry(1, 7, 4), fungus);
      shelf.position.set(0.18, 0.72, 0.13);
      shelf.scale.set(0.1, 0.04, 0.09);
      group.add(shelf);
    }
    return group;
  };

  for (const d of QINGLAN_DEADWOOD) {
    const group =
      d.kind === "snag"
        ? makeSnag(d)
        : d.kind === "stump"
          ? makeStump(d)
          : makeFallen(d);
    group.position.set(d.x, 0, d.z);
    group.rotation.y = d.yaw;
    group.scale.setScalar(d.scale);
    group.traverse((mesh) => {
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    group.userData.feature = "qinglan-deadwood";
    group.userData.deadwoodKind = d.kind;
    scene.add(group);
  }
}

export function addQinglanGreenery(scene, map) {
  if (!map?.pass) throw new Error("青岚植被需要入镇漫步地图来避让屋基与道路");
  scene.updateMatrixWorld(true);
  const isGrass = createGrassSurfaceCheck(scene);
  const roofDistance = createRoofDistance(scene);
  const shrubs = pickShrubSpots(map, isGrass, roofDistance);
  const grass = pickGrassSpots(map, isGrass, roofDistance, shrubs);
  addDeadwood(scene);
  addShrubs(scene, shrubs);
  addGrass(scene, grass);
  const summary = {
    shrubs,
    grass,
    deadwood: QINGLAN_DEADWOOD,
    counts: {
      shrubs: shrubs.length,
      grassTufts: grass.length,
      blades: grass.reduce((sum, spot) => sum + spot.blades, 0),
      deadwood: QINGLAN_DEADWOOD.length,
    },
  };
  scene.userData.qinglanGreenery = summary;
  return summary;
}
