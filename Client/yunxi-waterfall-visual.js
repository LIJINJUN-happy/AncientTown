import * as T from "three";
import {
  addPine,
  crystalTexture,
  fallMaterial,
  makeCrag,
  makeFallGeometry,
  poolTexture,
} from "./waterfall-scene.js";

// 主地图望川瀑。局部坐标以主瀑崖口下方为原点，+Z 朝向潭岸。
const POOL_Y = 0.065;
const TAU = Math.PI * 2;
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function buildYunxiWaterfallVisual(scene) {
  const root = new T.Group();
  root.name = "观景台右侧望川瀑";
  root.position.set(54, 0, 64);
  root.rotation.y = Math.PI;
  scene.add(root);
  const random = rng(9507),
    crags = [],
    falls = [],
    foam = [],
    ripples = [],
    mist = [];
  const rock = new T.DodecahedronGeometry(1),
    stoneMat = new T.MeshStandardMaterial({ flatShading: true, roughness: 1 });
  const stones = [];
  function stone(x, y, z, w, h, d, color) {
    const transform = new T.Object3D();
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(
      0.08 * random(),
      random() * 0.48,
      0.17 * random() - 0.085,
    );
    transform.updateMatrix();
    stones.push([transform.matrix, new T.Color(color)]);
  }
  // 西侧低出让出小楼视线，东侧高峰回抱，峰线在主瀑上方留鞍口。
  for (const [x, z, height, radius, topScale, lean, color] of [
    [-9, -1.2, 4.3, 2, 0.44, 0.3, 0x718373],
    [-7, -1.8, 8.6, 2.48, 0.29, 0.7, 0x48685e],
    [-5.7, -2.65, 14.8, 2.5, 0.23, -0.55, 0x547469],
    [-3.15, -2, 19.6, 2.65, 0.38, 0.1, 0x426558],
    [-1, -3.74, 21.3, 2.29, 0.24, 0.25, 0x60847b],
    [2.8, -2.36, 20.1, 2.42, 0.34, -0.42, 0x48675f],
    [4.8, -3.2, 23.6, 2.94, 0.19, 0.81, 0x56756e],
    [7, -2.45, 17.3, 2.82, 0.26, 0.48, 0x36574f],
    [9, -1.27, 12.65, 2.77, 0.32, 0.32, 0x5b7967],
    [10.5, 0.6, 6.4, 2.1, 0.41, -0.3, 0x708475],
    [-4.3, 0.45, 5.5, 1.35, 0.31, 0.17, 0x415e57],
    [3.25, 0.42, 8.4, 1.47, 0.34, -0.28, 0x435e55],
  ]) {
    const crag = makeCrag({
      x,
      z,
      height,
      radius,
      topScale,
      lean,
      color,
      seed: 121 + crags.length * 13,
    });
    crag.scale.z = 0.68;
    root.add(crag);
    crags.push(crag);
  }
  // 整块岩壁按不同高度的断面放样，避免从侧面看见悬空的水帘。
  function ledge(x, z, w, d, h, color) {
    const mesh = makeCrag({
      x,
      z,
      height: h + 0.45,
      radius: 1,
      color,
      topScale: 0.86,
      segments: 18,
      seed: 74 + crags.length,
    });
    mesh.rotation.y = 0;
    mesh.scale.set(w, 1, d);
    root.add(mesh);
    crags.push(mesh);
  }
  ledge(0, -1.94, 3.95, 1.94, 18.1, 0x263f40);
  ledge(-5.55, -1.07, 2.1, 1.55, 11.3, 0x364f46);
  ledge(-5.84, 0.35, 2.13, 1.49, 4.74, 0x526956);
  ledge(6.2, -0.84, 2.45, 1.7, 14.17, 0x385653);
  ledge(5.93, 0.32, 2.71, 1.85, 6.12, 0x415e51);
  for (const [x, y, z, w, d] of [
    [0, 17.62, -0.66, 2.72, 1.36],
    [-5.6, 10.93, -0.4, 1.84, 1.05],
    [-5.84, 4.35, 0.93, 2.15, 1.23],
    [6, 13.74, -0.05, 1.98, 1.08],
    [5.9, 5.72, 1.12, 2.49, 1.29],
  ]) {
    stone(x, y, z - 0.2, w, 0.56, d * 0.71, 0x455d52);
    for (const side of [-1, 1]) {
      const spread = 0.79 + random() * 0.18;
      stone(
        x + side * w * spread,
        y + 0.3,
        z,
        w * 0.35,
        0.63,
        d * 0.9,
        0x637669,
      );
      stone(
        x + side * w * spread,
        y + 0.81,
        z,
        w * (0.16 + 0.16 * random()),
        0.2,
        d * 0.72,
        random() < 0.5 ? 0x57704a : 0x82985f,
      );
    }
  }
  for (const [x, y, z, h] of [
    [-8.9, 3.72, -1.15, 2.9],
    [-6.98, 8.04, -1.8, 2.25],
    [-3.14, 19, -2, 1.66],
    [8.98, 12, -1.27, 2.55],
    [10.4, 5.83, 0.6, 3.24],
    [-7.42, 4.86, 0.94, 1.94],
    [7.93, 6.21, 1.1, 1.92],
  ]) {
    addPine(root, x, y, z, h, crags.length + x);
  }
  const texture = poolTexture(),
    haze = crystalTexture();
  function basin(x, y, z, w, d, warp) {
    const geo = new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 1; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i)),
        r =
          1 +
          warp *
            (0.6 * Math.sin(3 * a) +
              0.36 * Math.cos(5 * a) +
              0.2 * Math.sin(11 * a));
      pos.setXYZ(i, r * Math.cos(a), 0, r * Math.sin(a));
    }
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        map: texture,
        color: texture ? 0xffffff : 0x398a88,
        side: T.DoubleSide,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(w, 1, d);
    root.add(mesh);
    return mesh;
  }

  const pool = basin(-0.15, POOL_Y, 2.58, 9.86, 4.13, 0.115);
  basin(-5.86, 4.99, 1.08, 1.88, 1.01, 0.07);
  basin(5.89, 6.36, 1.24, 2.22, 1.14, 0.06);
  for (let i = 1; i < 39; i++) {
    const a = (i * Math.PI) / 40,
      r =
        1 +
        0.115 *
          (0.6 * Math.sin(3 * a) +
            0.36 * Math.cos(5 * a) +
            0.2 * Math.sin(11 * a));
    const x = -0.15 + 9.86 * r * Math.cos(a),
      z = 2.58 + 4.13 * r * Math.sin(a);
    const h = 0.14 + random() ** 2 * 0.82;
    stone(
      x,
      0.06,
      z,
      0.48 + random() * 0.62,
      h,
      0.48 + random() * 0.57,
      i % 3 ? 0x597469 : 0x879587,
    );
    if (h > 0.59) stone(x, h * 0.8, z, 0.52, 0.17, 0.41, 0x829854);
  }

  // 岩隙横生的石脊由西向东渐高，短松和苔沿裂缝聚集。
  for (const [x, y, z, w] of [
    [-8.3, 2.1, 0.43, 1.82],
    [-4.05, 8.1, -0.03, 1.23],
    [-3.18, 13.82, -0.47, 1.51],
    [3.08, 4.68, 1.13, 1.15],
    [3.57, 10.68, -0.24, 1.77],
    [7.98, 8.34, 0.07, 1.3],
    [9.34, 3.12, 1.05, 1.66],
  ]) {
    stone(x, y, z, w, 0.59, 1.08, 0x495e56);
    stone(x - 0.16, y + 0.39, z + 0.18, w * 0.84, 0.26, 0.88, 0x647e4b);
    for (let i = 0; i < 5; i++)
      stone(
        x + (random() - 0.5) * w,
        y + 0.55,
        z + 0.38,
        random() * 0.4 + 0.15,
        0.18 + random() * 0.3,
        0.37,
        i % 2 ? 0x466d4c : 0x729253,
      );
  }
  const rocks = new T.InstancedMesh(rock, stoneMat, stones.length);
  stones.forEach(([m, c], i) => {
    rocks.setMatrixAt(i, m);
    rocks.setColorAt(i, c);
  });
  rocks.castShadow = rocks.receiveShadow = true;
  root.add(rocks);
  // 以落差的平方根计算离崖距离；主练直落，西溪折返，东潭绕石分成双股。
  const bubbles = new T.IcosahedronGeometry(1, 0),
    white = new T.MeshBasicMaterial({
      color: 0xe8fcfa,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    });
  function cascade(name, x, y, z, dx, end, run, top, bottom) {
    const geometry = makeFallGeometry(top, bottom, y - end, 0);
    const { position: p, uv } = geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const t = 1 - uv.getY(i),
        u = uv.getX(i);
      p.setX(i, p.getX(i) + dx * Math.sqrt(t) + 0.07 * Math.sin(t * 8 + u * 5));
      p.setZ(
        i,
        run * Math.sqrt(t) +
          0.13 * Math.sin(u * 9 + x) +
          0.09 * Math.cos(t * 9 + u * 4),
      );
    }

    // 将最上两排顶点沿水平方向回折至崖后，形成越过岩唇的弧面。
    const source = end > 1 || y > 15;
    for (let i = 0; i < p.count; i++) {
      const v = uv.getY(i);
      if (v < 0.95) continue;
      const retreat = (v - 0.95) / 0.05;
      p.setY(i, y - end - 0.2 * (1 - retreat) ** 2);
      p.setZ(i, p.getZ(i) - retreat ** 2 * (source ? 2.25 : 0.66));
    }
    geometry.computeVertexNormals();
    const material = fallMaterial(1.38, 0.72);
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, end, z);
    mesh.renderOrder = 4;
    root.add(mesh);
    falls.push({ mesh, material });

    // 崖口碎浪标出溢水的位置，主流比支流更湍急。
    if (source) {
      const count = Math.ceil(top * 5);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const lip = new T.Mesh(bubbles, white);
        lip.position.set(
          x + (u - 0.5) * top * 0.88,
          y - 0.035,
          z + Math.sin(u * 9 + x) * 0.13,
        );
        lip.scale.set(
          0.13 + 0.14 * random(),
          0.042 + 0.095 * random(),
          0.25 + 0.17 * random(),
        );
        lip.renderOrder = 5;
        root.add(lip);
        foam.push({
          mesh: lip,
          phase: random() * TAU,
          y: lip.position.y,
          scale: lip.scale.clone(),
        });
      }
    }
    const at = x + dx,
      front = z + run;
    for (let i = 0; i < Math.ceil(bottom * 3); i++) {
      const m = new T.Mesh(bubbles, white),
        s = 0.19 + random() * 0.34;
      m.position.set(
        at + (random() - 0.5) * bottom * 0.89,
        end + 0.09 + random() * 0.12,
        front + random() * 0.42 - 0.14,
      );
      m.scale.set(s * 1.65, s * 0.69, s);
      m.renderOrder = 5;
      root.add(m);
      foam.push({
        mesh: m,
        phase: random() * TAU,
        y: m.position.y,
        scale: m.scale.clone(),
      });
    }
    for (let i = 0; i < 2; i++) {
      const mat = new T.MeshBasicMaterial({
        color: 0xd4f9eb,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const m = new T.Mesh(
        new T.RingGeometry(0.967, 1, 48).rotateX(-Math.PI / 2),
        mat,
      );
      m.position.set(at, end + 0.032, front + 0.14);
      root.add(m);
      ripples.push({
        mesh: m,
        material: mat,
        radius: Math.min(bottom * 0.67, end > 1 ? 0.69 : 3.6),
        phase: i / 2 + random() * 0.09,
      });
    }
    if (haze)
      for (let i = 0; i < 4; i++) {
        const puff = new T.Sprite(
          new T.SpriteMaterial({
            map: haze,
            color: 0xf2fffa,
            transparent: true,
            depthWrite: false,
          }),
        );
        puff.position.set(
          at + (random() - 0.5) * bottom,
          end + 0.34 + random() * 0.52,
          front + 0.26,
        );
        puff.scale.set(1.9 + bottom * 0.66, 1.35 + bottom * 0.35, 1);
        puff.renderOrder = 6;
        root.add(puff);
        mist.push({
          puff,
          x: puff.position.x,
          y: puff.position.y,
          opacity: 0.52,
          phase: random() * TAU,
        });
      }
  }
  cascade("天河", 0, 18.23, 0.52, -0.18, POOL_Y, 2.23, 3.45, 5.65);
  cascade("西涧", -5.4, 11.51, 0.61, -0.61, 4.99, 1.02, 1.18, 1.91);
  cascade("折玉", -6.24, 5.03, 2.02, 0.56, POOL_Y, 1.3, 1.85, 2.6);
  cascade("东泉", 6.17, 14.3, 0.95, -0.41, 6.36, 0.86, 1.82, 2.31);
  cascade("分珠", 5.33, 6.42, 2.23, -0.73, POOL_Y, 1.18, 1.17, 1.94);
  cascade("细雨", 6.65, 6.42, 2.24, 0.46, POOL_Y, 0.96, 0.55, 0.98);

  // 山体高过街巷，绕到山后时仅为行走中的角色让出局部视线。
  const center = { value: new T.Vector3(0, 0, 100) };
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.isMesh) materials.add(obj.material);
  });
  for (const mat of materials)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.heroView = center;
      shader.vertexShader =
        "varying vec3 cliffView;\n" +
        shader.vertexShader
          .replace(
            "#include <project_vertex>",
            "#include <project_vertex>\ncliffView=mvPosition.xyz;",
          )
          .replace(
            "vec4(p, 1.0);",
            "vec4(p, 1.0);cliffView=(modelViewMatrix*vec4(p,1.)).xyz;",
          );
      shader.fragmentShader =
        "varying vec3 cliffView;uniform vec3 heroView;\n" +
        shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          "void main(){vec3 gap=cliffView-heroView;if(gap.z>.35 && length(gap.xy*vec2(1.25,1.))<.84)discard;",
        );
    };
  function update(time, camera, player) {
    if (player && camera) {
      camera.updateMatrixWorld();
      center.value.copy(player.position);
      center.value.y += 0.52;
      center.value.applyMatrix4(camera.matrixWorldInverse);
    } else center.value.set(0, 0, 100);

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
      const scale = 0.05 + phase * r.radius;
      r.mesh.scale.set(scale, 1, scale * 0.46);
      r.material.opacity = (1 - phase) * 0.32;
    }
    for (const m of mist) {
      m.puff.position.x = m.x + Math.sin(time * 0.19 + m.phase) * 0.45;
      m.puff.position.y = m.y + Math.sin(time * 0.23 + m.phase * 1.4) * 0.23;
      m.puff.material.opacity =
        m.opacity * (0.86 + Math.sin(time * 0.28 + m.phase) * 0.14);
    }
  }
  update(0);
  return { update, root, crags, falls, pool, foam, ripples, mist };
}
