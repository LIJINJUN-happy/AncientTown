import * as T from "three";

// 云溪南界 · 望川瀑：一座独立于城镇页的高山悬瀑场景。
// 画面由三层山脊、被水切开的巨岩、悬空长瀑、深潭、水雾与飞沫组成。
// 全部对象只依赖经过的秒数来动，静态导入时不需要 DOM；测试可在 Node 里建 Scene。

export const WATERFALL_VIEWS = Object.freeze({
  terrace: {
    label: "观瀑台",
    hint: "隔潭远望，整面悬瀑与群峰尽收眼底",
    position: [11.4, 11.6, 42.5],
    target: [0.2, 9.35, 0.8],
    fov: 36.5,
  },
  pool: {
    label: "潭边",
    hint: "水风扑面，白练自头顶坠入深潭",
    position: [-5.4, 1.9, 15.5],
    target: [0.3, 5.0, 1.0],
    fov: 50,
  },
  summit: {
    label: "仰望瀑顶",
    hint: "抬头看水从崖口跌下，飞流直下",
    position: [3.8, 1.1, 16.8],
    target: [0.2, 14.6, -0.1],
    fov: 57,
  },
});

const TAU = Math.PI * 2;
const FALL_TOP = 18.15;
const FALL_BASE_Y = 0.12;
const FALL_Z = 0.42;
const POOL_Y = 0.045;
const POOL_Z = 5.15;

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function rockMaterial(color, roughness = 0.97) {
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.015,
    flatShading: true,
  });
}

export function crystalTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // 用十几团相互叠加的软边水气代替一颗发光圆点，放大会有云雾的层次。
  const r = rng(718);
  for (let i = 0; i < 18; i++) {
    const cx = 26 + r() * 76,
      cy = 26 + r() * 76,
      radius = 12 + r() * 28;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, `rgba(255,255,255,${0.22 + r() * 0.2})`);
    g.addColorStop(0.44, "rgba(241,251,248,0.11)");
    g.addColorStop(1, "rgba(231,245,240,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function poolTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(512, 512, 26, 512, 512, 512);
  g.addColorStop(0, "#0d3a46");
  g.addColorStop(0.23, "#135363");
  g.addColorStop(0.47, "#26717d");
  g.addColorStop(0.7, "#4f9696");
  g.addColorStop(0.9, "#8fbcae");
  g.addColorStop(1, "#b5cdb6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);
  const r = rng(19);
  ctx.lineCap = "round";
  for (let i = 0; i < 230; i++) {
    const y = r() * 1024;
    const x = r() * 1024;
    const w = 40 + r() * 190;
    ctx.strokeStyle = `rgba(224,249,238,${0.025 + r() * 0.075})`;
    ctx.lineWidth = 1 + r() * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + w * 0.45,
      y + (r() - 0.5) * 22,
      x + w,
      y + (r() - 0.5) * 8,
    );
    ctx.stroke();
  }
  for (let i = 0; i < 380; i++) {
    ctx.fillStyle = `rgba(6,35,40,${0.02 + r() * 0.05})`;
    ctx.beginPath();
    ctx.ellipse(
      r() * 1024,
      r() * 1024,
      2 + r() * 8,
      1 + r() * 3,
      r() * 3,
      0,
      TAU,
    );
    ctx.fill();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function addRidge(scene, points, z, color, opacity = 1) {
  const shape = new T.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.lineTo(points[points.length - 1][0], -10);
  shape.lineTo(points[0][0], -10);
  shape.closePath();
  const mesh = new T.Mesh(
    new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: false,
      fog: true,
    }),
  );
  mesh.position.z = z;
  scene.add(mesh);
  return mesh;
}

export function makeCrag({
  x,
  z,
  height,
  radius,
  color,
  seed = 1,
  topScale = 0.075,
  lean = 0,
  segments = 16,
  rings = 10,
}) {
  const geo = new T.CylinderGeometry(
    radius * topScale,
    radius,
    height,
    segments,
    rings,
    false,
  );
  const pos = geo.attributes.position;
  const phase = seed * 1.37;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i),
      vy = pos.getY(i),
      vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < 1e-5) continue;
    const a = Math.atan2(vz, vx);
    const h = (vy + height / 2) / height;
    const ridge =
      1 +
      0.155 * Math.sin(a * 3 + phase) +
      0.105 * Math.sin(a * 5 - phase * 1.6 + h * 2.1) +
      0.054 * Math.sin(a * 9 + phase + h * 7.3) +
      0.043 * Math.sin(h * 28 + phase * 3);
    pos.setX(i, vx * ridge + h * h * lean);
    pos.setZ(i, vz * ridge);
    pos.setY(i, vy + Math.sin(a * 4 + phase) * 0.23 * Math.sin(h * Math.PI));
  }
  geo.computeVertexNormals();
  const low = new T.Color(color).multiplyScalar(0.68);
  const high = new T.Color(color).lerp(new T.Color(0xa6bba9), 0.34);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const h = Math.min(1, Math.max(0, (pos.getY(i) + height / 2) / height));
    const tone = Math.min(
      1,
      Math.max(0, h * 0.86 + Math.sin(i * 1.71 + seed) * 0.055),
    );
    const c = low.clone().lerp(high, tone);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.97,
      metalness: 0.015,
      flatShading: true,
    }),
  );
  mesh.position.set(x, height / 2 - 0.45, z);
  mesh.rotation.y = seed * 0.73;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBoulder(parent, x, y, z, sx, sy, sz, color, seed = 1) {
  const material = rockMaterial(color);
  const mesh = new T.Mesh(new T.DodecahedronGeometry(1, 0), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(seed * 0.31, seed * 0.83 + 1.1, seed * 0.17);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addPine(parent, x, y, z, h, seed = 1) {
  const group = new T.Group();
  const trunkMat = rockMaterial(0x594534, 0.94);
  const darkMat = rockMaterial(0x345751, 0.96);
  const litMat = rockMaterial(0x52756a, 0.96);
  const trunk = new T.Mesh(
    new T.CylinderGeometry(h * 0.032, h * 0.066, h * 0.56, 6),
    trunkMat,
  );
  trunk.position.y = h * 0.28;
  trunk.rotation.z = Math.sin(seed) * 0.085;
  trunk.castShadow = true;
  group.add(trunk);
  for (let j = 0; j < 4; j++) {
    const tier = new T.Mesh(
      new T.ConeGeometry(h * (0.28 - j * 0.047), h * 0.25, 7),
      j % 2 ? darkMat : litMat,
    );
    tier.position.set(
      Math.sin(seed + j) * h * 0.025,
      h * 0.57 + j * h * 0.115,
      Math.cos(seed * 1.2 + j) * h * 0.025,
    );
    tier.rotation.y = j * 0.7 + seed;
    tier.castShadow = true;
    group.add(tier);
  }
  group.position.set(x, y, z);
  group.rotation.y = seed * 0.4;
  parent.add(group);
  return group;
}

export function makeFallGeometry(
  widthTop,
  widthBottom,
  height,
  zBase,
  bulge = 0.5,
) {
  const cols = 20,
    rows = 44;
  const positions = [],
    uvs = [],
    indices = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const w = widthTop + (widthBottom - widthTop) * Math.pow(1 - t, 1.42);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = (u - 0.5) * w;
      const z =
        zBase +
        (1 - t) * 0.9 +
        bulge * Math.sin(Math.PI * t) -
        0.1 * Math.sin(t * Math.PI * 2) +
        Math.sin(u * Math.PI) * 0.11;
      positions.push(x, t * height, z);
      uvs.push(u, t);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      indices.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const FALL_VERTEX = `
varying vec2 vUv;
uniform float uTime;
void main(){
  vUv = uv;
  vec3 p = position;
  p.z += sin(uv.y * 25.0 - uTime * 2.7 + uv.x * 7.0) * 0.11 * (0.35 + uv.y);
  p.x += sin(uv.y * 12.0 - uTime * 1.9 + uv.x * 3.0) * 0.07 * (1.0 - uv.y * 0.64);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FALL_FRAGMENT = `
uniform float uTime;
uniform float uOpacity;
uniform float uCool;
varying vec2 vUv;
float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main(){
  vec2 flow = vec2(vUv.x * (17.0 - uCool * 5.0), vUv.y * 8.0 + uTime * 2.3);
  float n = vnoise(flow);
  float fine = vnoise(vec2(flow.x * 2.8 + 1.9, flow.y * 2.35 + uTime * 1.35));
  float strand = vnoise(vec2(vUv.x * 44.0 + 7.0, vUv.y * 4.5 + uTime * 1.1));
  float water = smoothstep(0.27, 0.77, n * 0.62 + fine * 0.25 + strand * 0.13);
  float foam = smoothstep(0.69, 0.92, fine * 0.64 + strand * 0.36);
  float edge = smoothstep(0.0, 0.105, vUv.x) * (1.0 - smoothstep(0.895, 1.0, vUv.x));
  float ends = smoothstep(0.0, 0.028, vUv.y) * (1.0 - smoothstep(0.955, 1.0, vUv.y));
  vec3 dark = mix(vec3(0.16, 0.40, 0.48), vec3(0.34, 0.59, 0.63), uCool);
  vec3 light = vec3(0.92, 0.985, 0.965);
  vec3 color = mix(dark, light, clamp(0.22 + water * 0.69 + foam * 0.22, 0.0, 1.0));
  float alpha = ends * edge * uOpacity * (0.34 + water * 0.40 + foam * 0.24);
  gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95));
}`;

export function fallMaterial(opacity, cool = 0.5) {
  return new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uCool: { value: cool },
    },
    vertexShader: FALL_VERTEX,
    fragmentShader: FALL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
}

function makeFall(
  scene,
  widthTop,
  widthBottom,
  zOffset,
  opacity,
  cool,
  x = 0.15,
) {
  const material = fallMaterial(opacity, cool);
  const mesh = new T.Mesh(
    makeFallGeometry(widthTop, widthBottom, FALL_TOP, FALL_Z + zOffset),
    material,
  );
  mesh.position.x = x;
  mesh.position.y = FALL_BASE_Y;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5 + zOffset * 10;
  scene.add(mesh);
  return { mesh, material };
}

function makePointCloud(scene, count, seed, size, opacity, texture) {
  const positions = new Float32Array(count * 3);
  const material = new T.PointsMaterial({
    color: 0xf2fcf6,
    map: texture || null,
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity,
    depthWrite: false,
    alphaTest: texture ? 0.015 : 0,
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 8;
  scene.add(points);
  return { points, geometry, material, positions, seed };
}

export function buildWaterfallScene(scene, options = {}) {
  const mistTexture = options.mistTexture ?? crystalTexture();
  const liveMistTexture = poolTexture();
  const random = rng(1106);

  scene.fog = new T.FogExp2(0xbfd1ca, 0.011);

  // 极远到近的三重山影。它们让主崖有纵深，不从背景里孤零零长出来。
  addRidge(
    scene,
    [
      [-52, -6],
      [-45, 8],
      [-40, 13],
      [-35, 11],
      [-30, 17],
      [-24, 13],
      [-20, 20],
      [-15, 16],
      [-10, 22],
      [-5, 18],
      [0, 20],
      [6, 17],
      [11, 22],
      [17, 18],
      [22, 20],
      [28, 13],
      [35, 15],
      [42, 9],
      [51, -6],
    ],
    -56,
    0xa8c0bd,
    0.78,
  );
  addRidge(
    scene,
    [
      [-48, -5],
      [-40, 5],
      [-36, 10],
      [-30, 9],
      [-25, 13],
      [-19, 9],
      [-15, 12],
      [-10, 8],
      [-6, 10],
      [-1, 8],
      [4, 12],
      [9, 9],
      [14, 12],
      [20, 10],
      [25, 13],
      [31, 8],
      [37, 9],
      [46, 4],
      [50, -5],
    ],
    -39,
    0x789896,
    0.85,
  );
  addRidge(
    scene,
    [
      [-42, -3],
      [-36, 4],
      [-30, 7],
      [-26, 6],
      [-21, 9],
      [-17, 6],
      [-12, 8],
      [-8, 5],
      [-4, 7],
      [1, 5],
      [7, 8],
      [12, 6],
      [17, 8],
      [22, 7],
      [28, 10],
      [32, 5],
      [38, 4],
      [45, -3],
    ],
    -25,
    0x476765,
    0.95,
  );

  // 主峰群。中央留出一道深色水切崖槽，水帘从槽口落下。
  const crags = [
    {
      x: -15.5,
      z: -8.5,
      height: 17.5,
      radius: 7.8,
      color: 0x42615b,
      seed: 8,
      lean: 0.1,
    },
    {
      x: 16.0,
      z: -9.0,
      height: 18.5,
      radius: 7.6,
      color: 0x415d5a,
      seed: 13,
      lean: -0.05,
    },
    {
      x: -9.0,
      z: -3.3,
      height: 21.5,
      radius: 5.8,
      color: 0x4e6c64,
      seed: 22,
      topScale: 0.1,
    },
    {
      x: 9.1,
      z: -3.0,
      height: 22.8,
      radius: 6.2,
      color: 0x4c6861,
      seed: 31,
      topScale: 0.08,
    },
    {
      x: 0.0,
      z: -5.0,
      height: 24.8,
      radius: 5.5,
      color: 0x3b5558,
      seed: 17,
      topScale: 0.07,
    },
    {
      x: -4.75,
      z: 0.15,
      height: 22.0,
      radius: 4.1,
      color: 0x3d5b56,
      seed: 44,
      topScale: 0.29,
    },
    {
      x: 4.9,
      z: 0.08,
      height: 23.2,
      radius: 4.3,
      color: 0x45625d,
      seed: 52,
      topScale: 0.25,
    },
    {
      x: -11.8,
      z: 2.0,
      height: 8.8,
      radius: 4.3,
      color: 0x3e5e58,
      seed: 63,
      topScale: 0.24,
    },
    {
      x: 11.5,
      z: 2.2,
      height: 9.5,
      radius: 4.5,
      color: 0x46645d,
      seed: 71,
      topScale: 0.2,
    },
  ];
  for (const c of crags) scene.add(makeCrag(c));

  // 水帘背后的湿黑崖壁：拉出竖槽的明暗对比。
  const cleft = new T.Mesh(
    new T.CylinderGeometry(1.1, 2.4, 17.8, 9, 3),
    new T.MeshBasicMaterial({ color: 0x172c31, fog: true }),
  );
  cleft.position.set(0.15, 8.9, -1.55);
  cleft.scale.set(1.9, 1, 0.62);
  scene.add(cleft);

  // 崖顶与两侧的巨石、露出水面的山根。
  const boulders = new T.Group();
  scene.add(boulders);
  const stone = [0x43625b, 0x506e63, 0x587569, 0x3a5552, 0x4b665f];
  const stones = [
    [-2.35, 19.25, -0.45, 2.2, 1.1, 1.45],
    [2.45, 19.4, -0.4, 2.0, 1.15, 1.4],
    [0.15, 20.55, -0.65, 3.5, 1.0, 1.5],
    [-3.1, 18.7, 0.05, 1.1, 0.8, 1.1],
    [3.15, 18.8, 0.05, 1.05, 0.78, 1.05],
    [-11.0, 1.0, 2.8, 2.0, 1.25, 1.6],
    [-8.3, 0.65, 5.8, 1.5, 0.9, 1.2],
    [-12.5, 0.8, 5.4, 1.6, 1.0, 1.1],
    [10.8, 0.7, 3.8, 1.85, 1.05, 1.4],
    [9.0, 0.55, 7.3, 1.55, 0.8, 1.15],
    [12.4, 0.65, 6.1, 1.5, 1.1, 1.15],
    [-7.8, 3.9, 1.55, 1.1, 0.55, 0.8],
    [8.2, 5.2, 1.45, 1.0, 0.55, 0.8],
  ];
  stones.forEach(([x, y, z, sx, sy, sz], i) =>
    addBoulder(boulders, x, y, z, sx, sy, sz, stone[i % stone.length], i + 3),
  );

  // 苔色：几簇扁平的灌木长在崖肩和潭边石上。
  const moss = new T.Group();
  scene.add(moss);
  const mossMat = rockMaterial(0x59734e, 0.98);
  const mossLit = rockMaterial(0x758b58, 0.98);
  const mossPlacements = [
    [-7.8, 4.45, 1.4, 1.0, 0.42, 0.66],
    [8.3, 5.7, 1.4, 0.9, 0.35, 0.55],
    [-11.1, 1.85, 2.8, 1.45, 0.42, 0.85],
    [10.9, 1.55, 3.8, 1.2, 0.36, 0.72],
  ];
  mossPlacements.forEach(([x, y, z, sx, sy, sz], i) => {
    const m = new T.Mesh(
      new T.IcosahedronGeometry(1, 1),
      i % 2 ? mossMat : mossLit,
    );
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = i * 1.27;
    m.castShadow = true;
    m.receiveShadow = true;
    moss.add(m);
  });

  // 潭水：中心深、近岸浅，叠上水纹和倒映的冷冷白气。
  const pool = new T.Mesh(
    new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: liveMistTexture,
      color: liveMistTexture ? 0xffffff : 0x2f747c,
      transparent: true,
      opacity: 0.97,
    }),
  );
  pool.position.set(0, POOL_Y, POOL_Z);
  pool.scale.set(12.1, 1, 6.15);
  pool.receiveShadow = true;
  scene.add(pool);
  const poolRim = new T.Mesh(
    new T.RingGeometry(0.985, 1.035, 96).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x9abeb0,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  poolRim.position.set(0, POOL_Y + 0.004, POOL_Z);
  poolRim.scale.set(12.15, 1, 6.18);
  scene.add(poolRim);

  // 三重水帘：后层淡雾帘、主帘、贴身白芯。三张共用同一条流动噪声。
  const veil = makeFall(scene, 3.7, 6.45, -0.22, 0.31, 0.25, 0.22);
  const mainFall = makeFall(scene, 2.9, 5.65, 0, 0.86, 0.58);
  const core = makeFall(scene, 1.35, 2.65, 0.18, 0.5, 0.9);
  const falls = [veil, mainFall, core];

  // 崖顶溢水口：一小片亮水和白沫，给“悬瀑”一个明确的源头。
  // 潭底撞击处的白沫堆与向外荡开的涟漪。
  const foamMat = new T.MeshBasicMaterial({
    color: 0xe6f5ee,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const foamMatSoft = new T.MeshBasicMaterial({
    color: 0xb8ece5,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const foam = [];
  for (let i = 0; i < 30; i++) {
    const a = random() * TAU;
    const rr = 0.25 + random() * 2.3;
    const m = new T.Mesh(
      new T.IcosahedronGeometry(1, 1),
      i % 4 ? foamMat : foamMatSoft,
    );
    m.position.set(
      0.15 + Math.cos(a) * rr * 1.22,
      0.16 + random() * 0.36,
      FALL_Z + 0.7 + Math.sin(a) * rr * 0.39,
    );
    m.scale.set(
      0.42 + random() * 0.65,
      0.14 + random() * 0.29,
      0.25 + random() * 0.35,
    );
    m.rotation.y = random() * TAU;
    m.renderOrder = 7;
    scene.add(m);
    foam.push({
      mesh: m,
      phase: random() * TAU,
      baseY: m.position.y,
      baseScale: m.scale.clone(),
    });
  }
  const ripples = [];
  for (let i = 0; i < 7; i++) {
    const material = new T.MeshBasicMaterial({
      color: i < 4 ? 0xe6fbef : 0x9edbd5,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(
      new T.RingGeometry(0.78, 1, 54).rotateX(-Math.PI / 2),
      material,
    );
    mesh.position.set(0.18, POOL_Y + 0.035 + i * 0.001, 1.9);
    mesh.scale.set(0.01, 1, 0.01);
    mesh.renderOrder = 6;
    scene.add(mesh);
    ripples.push({ mesh, material, phase: i / 7 });
  }

  // 低处水雾与高处飞沫是两套粒子，避免一大团白点糊住水帘。
  const mist = makePointCloud(scene, 230, 41, 1.25, 0.24, mistTexture);
  const spray = makePointCloud(scene, 260, 52, 0.23, 0.82, mistTexture);
  const mistSeeds = new Float32Array(230 * 4);
  const spraySeeds = new Float32Array(260 * 5);
  for (let i = 0; i < 230; i++) {
    mistSeeds[i * 4] = random() * TAU;
    mistSeeds[i * 4 + 1] = 0.15 + random() * 5.7;
    mistSeeds[i * 4 + 2] = random();
    mistSeeds[i * 4 + 3] = 0.55 + random() * 1.5;
  }
  for (let i = 0; i < 260; i++) {
    spraySeeds[i * 5] = (random() - 0.5) * 4.8;
    spraySeeds[i * 5 + 1] = random() * 0.35;
    spraySeeds[i * 5 + 2] = (random() - 0.5) * 0.8;
    spraySeeds[i * 5 + 3] = 1.4 + random() * 1.9;
    spraySeeds[i * 5 + 4] = random() * 1.6;
  }

  // 松树只点在远处崖肩与潭边，不挡住瀑布的正面。
  const trees = new T.Group();
  scene.add(trees);
  addPine(trees, -13.6, 1.4, 1.0, 5.6, 2);
  addPine(trees, -12.1, 1.55, 2.45, 4.3, 5);
  addPine(trees, 12.5, 1.15, 2.3, 5.4, 3);
  addPine(trees, 14.4, 1.25, 1.1, 4.2, 7);
  addPine(trees, -7.5, 4.7, 1.7, 3.35, 1);

  // 前景：左低右高的山石和一方悬出的观瀑木台。它压住画面下缘，也交代“观景台”。
  const deck = new T.Group();
  scene.add(deck);
  const wood = rockMaterial(0x4b3328, 0.9);
  const woodLit = rockMaterial(0x76523a, 0.9);
  const deckBase = new T.Mesh(new T.BoxGeometry(4.8, 0.25, 2.3), wood);
  deckBase.position.set(-8.6, 0.72, 10.15);
  deckBase.rotation.y = 0.22;
  deck.add(deckBase);
  for (let i = 0; i < 6; i++) {
    const board = new T.Mesh(
      new T.BoxGeometry(0.78, 0.09, 2.36),
      i % 2 ? woodLit : wood,
    );
    board.position.set(-10.5 + i * 0.77, 0.89, 10.15);
    board.rotation.y = 0.22;
    deck.add(board);
  }
  for (const [dx, dz] of [
    [-2.15, -1],
    [2.15, -1],
    [-2.15, 1],
    [2.15, 1],
  ]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.085, 0.11, 2.7, 7), wood);
    post.position.set(-8.6 + dx, 1.42, 10.15 + dz);
    deck.add(post);
  }
  for (const dz of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(4.55, 0.09, 0.1), woodLit);
    rail.position.set(-8.6, 1.5, 10.15 + dz);
    deck.add(rail);
  }
  const roof = new T.Mesh(
    new T.ConeGeometry(2.5, 1.05, 4),
    rockMaterial(0x314c48, 0.94),
  );
  roof.position.set(-8.6, 3.48, 10.16);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.68;
  deck.add(roof);
  const eave = new T.Mesh(new T.BoxGeometry(4.3, 0.11, 2.6), wood);
  eave.position.set(-8.6, 2.9, 10.16);
  eave.rotation.y = 0.22;
  deck.add(eave);
  for (const [x, y, z, sx, sy, sz, c] of [
    [-13.4, 0.6, 10.2, 2.3, 1.4, 1.5, 0x405b54],
    [-11.9, 0.45, 11.7, 1.6, 0.85, 1.3, 0x4d6658],
    [-4.9, 0.4, 12.3, 1.25, 0.56, 1.05, 0x4b6055],
    [11.7, 0.35, 11.0, 2.1, 0.85, 1.5, 0x38534f],
    [13.8, 0.6, 8.9, 1.5, 1.15, 1.3, 0x425e56],
    [8.15, 0.35, 11.9, 1.15, 0.55, 0.9, 0x4e6859],
  ]) {
    addBoulder(deck, x, y, z, sx, sy, sz, c, x + z);
  }

  // 远空一抹淡日与崖顶雾带，在浏览器里用柔边贴图，Node 测试里自动跳过。
  const mistPuffs = [];
  if (mistTexture) {
    for (const [x, y, z, w, h, opacity] of [
      [-20, 22, -22, 29, 9, 0.13],
      [21, 20, -18, 27, 8, 0.12],
      [0, 11.5, -10.5, 22, 4, 0.18],
    ]) {
      const cloud = new T.Sprite(
        new T.SpriteMaterial({
          map: mistTexture,
          color: 0xf5f3e6,
          transparent: true,
          opacity,
          depthWrite: false,
        }),
      );
      cloud.position.set(x, y, z);
      cloud.scale.set(w, h, 1);
      scene.add(cloud);
    }
    for (const [x, y, z, w, h, opacity] of [
      [-2.4, 1.6, 2.4, 8.4, 3.4, 0.32],
      [2.1, 1.4, 2.0, 8.4, 3.1, 0.29],
      [-0.3, 2.1, 1.5, 9.8, 3.5, 0.24],
      [-1.2, 3.4, 1.0, 5.8, 2.7, 0.17],
      [1.3, 3.1, 0.8, 5.8, 2.6, 0.16],
      [-2.1, 4.2, 0.7, 5.2, 2.1, 0.11],
      [0.2, 0.9, 3.4, 10.5, 2.4, 0.28],
      [-3.2, 1.0, 2.2, 5.6, 2.2, 0.19],
      [3.0, 1.1, 1.8, 5.2, 2.1, 0.19],
    ]) {
      const material = new T.SpriteMaterial({
        map: mistTexture,
        color: 0xf4fbf3,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const puff = new T.Sprite(material);
      puff.position.set(x, y, z);
      puff.scale.set(w, h, 1);
      scene.add(puff);
      mistPuffs.push({
        puff,
        baseX: x,
        baseY: y,
        baseOpacity: opacity,
        phase: mistPuffs.length * 1.73,
      });
    }
  }

  const lights = {
    hemi: new T.HemisphereLight(0xddece8, 0x1e302d, 1.8),
    sun: new T.DirectionalLight(0xfff1d5, 2.65),
    fill: new T.DirectionalLight(0x9ad0d2, 0.75),
  };
  lights.sun.position.set(-12, 27, 14);
  lights.sun.target.position.set(0, 7, 0);
  lights.sun.castShadow = true;
  lights.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(lights.sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 28,
    bottom: -6,
    near: 2,
    far: 70,
  });
  lights.sun.shadow.bias = -0.0005;
  lights.sun.shadow.normalBias = 0.06;
  lights.fill.position.set(12, 12, 18);
  scene.add(lights.hemi, lights.sun, lights.sun.target, lights.fill);

  function update(elapsed) {
    for (const fall of falls) fall.material.uniforms.uTime.value = elapsed;
    for (const f of foam) {
      const pulse = 0.86 + Math.sin(elapsed * 2.7 + f.phase) * 0.14;
      f.mesh.scale.set(
        f.baseScale.x * pulse,
        f.baseScale.y * (1.7 - pulse),
        f.baseScale.z * pulse,
      );
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 3.6 + f.phase) * 0.07;
    }
    for (const r of ripples) {
      const phase = (elapsed * 0.16 + r.phase) % 1;
      const scale = 0.26 + phase * 4.9;
      r.mesh.scale.set(scale, 1, scale * 0.47);
      r.material.opacity = (1 - phase) * 0.32;
    }
    for (const { puff, baseX, baseY, baseOpacity, phase } of mistPuffs) {
      puff.position.x = baseX + Math.sin(elapsed * 0.17 + phase) * 0.65;
      puff.position.y = baseY + Math.sin(elapsed * 0.24 + phase * 1.3) * 0.28;
      puff.material.opacity =
        baseOpacity * (0.86 + Math.sin(elapsed * 0.31 + phase) * 0.14);
    }
    for (let i = 0; i < mistSeeds.length / 4; i++) {
      const a = mistSeeds[i * 4];
      const rise = mistSeeds[i * 4 + 1];
      const speed = mistSeeds[i * 4 + 2];
      const span = mistSeeds[i * 4 + 3];
      const k = (elapsed * speed * 0.075 + i * 0.031) % 1;
      const y = 0.18 + k * rise;
      const spread = 0.8 + k * span;
      mist.positions[i * 3] =
        0.15 + Math.cos(a + elapsed * 0.045) * spread * 1.55;
      mist.positions[i * 3 + 1] = y;
      mist.positions[i * 3 + 2] =
        FALL_Z + 0.9 + Math.sin(a + elapsed * 0.04) * spread * 0.55 + k * 1.1;
    }
    mist.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < spraySeeds.length / 5; i++) {
      const age = (elapsed * 0.62 + i * 0.137) % 1.6;
      const sx = spraySeeds[i * 5];
      const sy = spraySeeds[i * 5 + 1];
      const sz = spraySeeds[i * 5 + 2];
      const vy = spraySeeds[i * 5 + 3];
      spray.positions[i * 3] = 0.15 + sx + sx * age * 0.28;
      spray.positions[i * 3 + 1] = 0.16 + sy + vy * age - 1.7 * age * age;
      spray.positions[i * 3 + 2] =
        FALL_Z + 0.8 + sz + sz * age * 0.3 + age * 0.2;
    }
    spray.geometry.attributes.position.needsUpdate = true;
  }
  update(0);
  return {
    update,
    falls,
    pool,
    lights,
    foam,
    ripples,
    mistPuffs,
    mist,
    spray,
    crags,
  };
}
