import * as T from "three";
import {
  crystalTexture,
  fallMaterial,
  makeCrag,
  makeFallGeometry,
  poolTexture,
} from "./waterfall-scene.js";

// 云溪南界观景台右侧的“望川瀑远望模型”。
// 主世界一屏只容得下十余个世界单位，所以这里做成一小组真实尺度的青石山：
// 两道高崖夹着三叠水帘，脚下接深青小潭；和 waterfall.html 的独立观景页互为呼应。
// 它只是主世界的布景，不进入碰撞、寻路和存档；细看可入内景页。
//
// 位置贴近南界、在瀑布观景台右手边：从这里站在观景台门前，不用进任何页面，
// 抬头就能看见水帘挂在山石之间。

const CX = 44.55;
const FALL_Z = 63.55;
const FALL_TOP = 3.62;
const POOL_Y = 0.061;
const POOL_Z = 64.12;
const TAU = Math.PI * 2;

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function boulder(parent, x, y, z, sx, sy, sz, color, seed = 1) {
  const mesh = new T.Mesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({
      color,
      roughness: 0.97,
      metalness: 0.01,
      flatShading: true,
    }),
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(0.16 + seed * 0.04, 0.3 + seed * 0.07, 0.06);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildYunxiWaterfallVisual(scene) {
  const root = new T.Group();
  root.name = "观景台右侧望川瀑";
  scene.add(root);
  const random = rng(9507);

  // 山体：左右高崖夹缝，后山做峰，脚边再压两块小石。
  // 参考世界尺寸：先按三倍于屋宇的“山”来造，再用正常尺度摆在这个空场里。
  const crags = [
    {
      x: CX - 1.32,
      z: 62.95,
      height: 3.9,
      radius: 0.82,
      color: 0x507568,
      seed: 121,
      topScale: 0.32,
      depthScale: 0.62,
    },
    {
      x: CX + 1.32,
      z: 62.96,
      height: 4.0,
      radius: 0.82,
      color: 0x4d7065,
      seed: 132,
      topScale: 0.3,
      depthScale: 0.62,
    },
    {
      x: CX - 1.7,
      z: 62.6,
      height: 2.85,
      radius: 0.74,
      color: 0x587b6d,
      seed: 143,
      topScale: 0.28,
      depthScale: 0.64,
    },
    {
      x: CX + 1.68,
      z: 62.65,
      height: 3.0,
      radius: 0.72,
      color: 0x55786b,
      seed: 154,
      topScale: 0.26,
      depthScale: 0.64,
    },
    {
      x: CX,
      z: 62.25,
      height: 4.65,
      radius: 1.12,
      color: 0x466860,
      seed: 165,
      topScale: 0.16,
      depthScale: 0.62,
    },
    {
      x: CX - 1.43,
      z: 63.75,
      height: 1.05,
      radius: 0.43,
      color: 0x46685b,
      seed: 174,
      topScale: 0.3,
      depthScale: 0.72,
    },
    {
      x: CX + 1.46,
      z: 63.78,
      height: 1.12,
      radius: 0.43,
      color: 0x4d6f61,
      seed: 185,
      topScale: 0.3,
      depthScale: 0.72,
    },
  ].map((spec) => {
    const crag = makeCrag(spec);
    crag.scale.z = spec.depthScale;
    root.add(crag);
    return crag;
  });

  // 深色崖槽在瀑布后面，衬出白练。
  const cleft = new T.Mesh(
    new T.PlaneGeometry(1.28, FALL_TOP - 0.08),
    new T.MeshBasicMaterial({ color: 0x173337, side: T.DoubleSide, fog: true }),
  );
  cleft.position.set(CX, FALL_TOP / 2, FALL_Z - 0.12);
  root.add(cleft);

  // 崖口三块压石。没有它们，水帘顶会像一块剪平的布。
  boulder(
    root,
    CX - 0.45,
    FALL_TOP + 0.07,
    FALL_Z + 0.06,
    0.52,
    0.25,
    0.31,
    0x39584e,
    3,
  );
  boulder(
    root,
    CX + 0.45,
    FALL_TOP + 0.09,
    FALL_Z + 0.05,
    0.5,
    0.24,
    0.3,
    0x3c5b50,
    5,
  );
  boulder(
    root,
    CX,
    FALL_TOP + 0.42,
    FALL_Z + 0.01,
    0.85,
    0.28,
    0.38,
    0x36564e,
    7,
  );

  // 山肩的草苔与几片小蕨叶，让山石不只有单一灰绿。
  const moss = new T.MeshStandardMaterial({
    color: 0x6c8756,
    roughness: 0.98,
    flatShading: true,
  });
  for (const [dx, y, dz, sx, sy, sz] of [
    [-1.35, 1.37, -0.48, 0.34, 0.15, 0.26],
    [1.46, 1.6, -0.48, 0.36, 0.15, 0.27],
    [-1.6, 2.66, -0.47, 0.32, 0.13, 0.22],
    [1.64, 2.83, -0.45, 0.31, 0.13, 0.22],
  ]) {
    const leaf = new T.Mesh(new T.IcosahedronGeometry(1, 1), moss);
    leaf.position.set(CX + dx, y, FALL_Z + dz);
    leaf.scale.set(sx, sy, sz);
    leaf.rotation.y = dx * 2.1;
    leaf.castShadow = true;
    root.add(leaf);
  }

  // 潭水：深青到浅碧的一小汪，刚好接住落水。
  const texture = poolTexture();
  const pool = new T.Mesh(
    new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: texture,
      color: texture ? 0xffffff : 0x2d7880,
      transparent: true,
      opacity: 0.95,
    }),
  );
  pool.position.set(CX, POOL_Y, POOL_Z);
  pool.scale.set(1.78, 1, 0.7);
  root.add(pool);
  const rim = new T.Mesh(
    new T.RingGeometry(0.985, 1.04, 56).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xa1c2ad,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  rim.position.set(CX, POOL_Y + 0.004, POOL_Z);
  rim.scale.set(1.8, 1, 0.72);
  root.add(rim);

  // 三叠水帘：淡雾帘、主帘、亮芯。几何也照主世界尺度重新缩过“腰边”。
  const falls = [
    {
      wTop: 0.62,
      wBottom: 1.12,
      z: FALL_Z - 0.025,
      opacity: 0.3,
      cool: 0.2,
      bulge: 0.1,
    },
    {
      wTop: 0.55,
      wBottom: 1.0,
      z: FALL_Z,
      opacity: 0.88,
      cool: 0.58,
      bulge: 0.095,
    },
    {
      wTop: 0.25,
      wBottom: 0.46,
      z: FALL_Z + 0.032,
      opacity: 0.5,
      cool: 0.93,
      bulge: 0.08,
    },
  ].map((spec) => {
    const material = fallMaterial(spec.opacity, spec.cool);
    const geometry = makeFallGeometry(
      spec.wTop,
      spec.wBottom,
      FALL_TOP,
      0,
      spec.bulge,
    );
    geometry.scale(1, 1, 0.22);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(CX, POOL_Y, spec.z);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    root.add(mesh);
    return { mesh, material };
  });

  // 水落脚处的白沫。
  const foamMat = new T.MeshBasicMaterial({
    color: 0xeaf7ef,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const foam = [];
  for (let i = 0; i < 14; i++) {
    const a = random() * TAU;
    const rr = 0.18 + random() * 0.56;
    const mesh = new T.Mesh(new T.IcosahedronGeometry(1, 1), foamMat);
    mesh.position.set(
      CX + Math.cos(a) * rr * 1.05,
      0.085 + random() * 0.12,
      FALL_Z + 0.28 + Math.sin(a) * rr * 0.27,
    );
    mesh.scale.set(
      0.12 + random() * 0.18,
      0.04 + random() * 0.07,
      0.075 + random() * 0.11,
    );
    mesh.renderOrder = 5;
    root.add(mesh);
    foam.push({
      mesh,
      phase: random() * TAU,
      y: mesh.position.y,
      scale: mesh.scale.clone(),
    });
  }

  const ripples = [];
  for (let i = 0; i < 4; i++) {
    const material = new T.MeshBasicMaterial({
      color: i < 2 ? 0xe3f9f0 : 0x9dd9d1,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(
      new T.RingGeometry(0.78, 1, 42).rotateX(-Math.PI / 2),
      material,
    );
    mesh.position.set(CX, POOL_Y + 0.028 + i * 0.001, FALL_Z + 0.42);
    mesh.scale.set(0.001, 1, 0.001);
    root.add(mesh);
    ripples.push({ mesh, material, phase: i / 4 });
  }

  // 白气：点成几团，不弄成一圈规则的白球。
  const mist = [];
  if (typeof document !== "undefined") {
    const tex = crystalTexture();
    if (tex) {
      for (const [dx, y, dz, w, h, opacity] of [
        [-0.46, 0.39, FALL_Z + 0.25, 1.65, 0.68, 0.26],
        [0.52, 0.45, FALL_Z + 0.28, 1.75, 0.78, 0.23],
        [0.02, 0.31, FALL_Z + 0.42, 2.2, 0.66, 0.23],
        [-0.12, 0.86, FALL_Z + 0.24, 1.25, 0.65, 0.14],
      ]) {
        const mat = new T.SpriteMaterial({
          map: tex,
          color: 0xf2fbf3,
          transparent: true,
          opacity,
          depthWrite: false,
        });
        const puff = new T.Sprite(mat);
        puff.position.set(CX + dx, y, dz);
        puff.scale.set(w, h, 1);
        root.add(puff);
        mist.push({ puff, x: CX + dx, y, opacity, phase: mist.length * 1.67 });
      }
    }
  }

  // 一块低矮的拜瀑石和几丛坡草，掩一掩池脚的边缘。
  boulder(root, CX - 1.62, 0.145, 63.86, 0.46, 0.2, 0.32, 0x5e7764, 21);
  boulder(root, CX + 1.62, 0.16, 63.9, 0.43, 0.22, 0.3, 0x587461, 23);
  for (const [dx, dz, r] of [
    [-1.65, 63.5, 0.22],
    [1.64, 63.55, 0.2],
  ]) {
    const tuft = new T.Mesh(new T.ConeGeometry(r * 0.45, r * 2.0, 5), moss);
    tuft.position.set(CX + dx, 0.17, dz);
    root.add(tuft);
  }

  function update(time) {
    for (const fall of falls) fall.material.uniforms.uTime.value = time;
    for (const f of foam) {
      const pulse = 0.86 + Math.sin(time * 2.6 + f.phase) * 0.14;
      f.mesh.scale.set(
        f.scale.x * pulse,
        f.scale.y * (1.7 - pulse),
        f.scale.z * pulse,
      );
      f.mesh.position.y = f.y + Math.sin(time * 3.2 + f.phase) * 0.018;
    }
    for (const r of ripples) {
      const phase = (time * 0.18 + r.phase) % 1;
      const scale = 0.05 + phase * 0.98;
      r.mesh.scale.set(scale, 1, scale * 0.46);
      r.material.opacity = (1 - phase) * 0.32;
    }
    for (const m of mist) {
      m.puff.position.x = m.x + Math.sin(time * 0.19 + m.phase) * 0.17;
      m.puff.position.y = m.y + Math.sin(time * 0.23 + m.phase * 1.4) * 0.06;
      m.puff.material.opacity =
        m.opacity * (0.86 + Math.sin(time * 0.28 + m.phase) * 0.14);
    }
  }
  update(0);
  return { update, root, crags, falls, pool, foam, ripples, mist };
}
