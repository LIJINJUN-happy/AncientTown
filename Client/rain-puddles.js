import * as T from "three";
import { PAVED_AREAS } from "./surfaces.js";
import { ground } from "./roads.js";

// 街道路面的积水：只铺在 surfaces.js 的 PAVED_AREAS 上，雨越大、下得越久，
// 出现的积水越多、每片越大，颜色也越实。全程只是透明贴片，不碰碰撞/存档。
const TAU = Math.PI * 2;

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 当前雨势与雨龄下的「积水湿度」0–0.9：大雨涨得快、细雨涨得慢。 */
export function puddleStrength(rain, hours) {
  if (!rain || !(rain.amount > 0) || !(hours > 0)) return 0;
  const tau = rain.kind === "heavy" ? 2.2 : rain.kind === "light" ? 5.5 : 8;
  return rain.amount * (1 - Math.exp(-hours / tau));
}

function puddleTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const x = canvas.getContext("2d");
  if (!x) return null;
  // 几个错开的椭圆叠成不规则的浅水洼；中心是水的深蓝灰，外沿带一点亮水线。
  for (const [cx, cy, rx, ry, rot] of [
    [63, 64, 51, 38, 0],
    [43, 54, 31, 26, 0.22],
    [86, 77, 30, 23, -0.16],
    [61, 86, 24, 18, 0.48],
  ]) {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    x.scale(rx, ry);
    const g = x.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    g.addColorStop(0, "rgba(32,68,93,.95)");
    g.addColorStop(0.55, "rgba(48,92,120,.9)");
    g.addColorStop(0.86, "rgba(130,177,200,.7)");
    g.addColorStop(0.97, "rgba(198,227,237,.3)");
    g.addColorStop(1, "rgba(178,210,220,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 1, 0, TAU);
    x.fill();
    x.restore();
  }
  // 水面上的细亮纹，避免只是几块均匀的圆斑。
  x.globalCompositeOperation = "source-atop";
  x.lineCap = "round";
  for (const [ax, ay, bx, by, width, alpha] of [
    [40, 59, 83, 52, 2, 0.46],
    [53, 78, 94, 68, 1.4, 0.36],
    [66, 45, 88, 49, 1, 0.3],
  ]) {
    x.strokeStyle = `rgba(232,246,250,${alpha})`;
    x.lineWidth = width;
    x.beginPath();
    x.moveTo(ax, ay);
    x.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 4, bx, by);
    x.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/**
 * 返回 { update(rainState, rainAgeHours), items }。
 * pass(x,z,pad) 使用 walker.pass：路中被摊棚/建筑挡住的位置不会长出水洼。
 */
export function rainPuddles(scene, pass = () => true) {
  const random = generator(0x0badd1e5);
  const geometry = new T.PlaneGeometry(2, 2);
  geometry.rotateX(-Math.PI / 2);
  const material = new T.MeshStandardMaterial({
    map: puddleTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    roughness: 0.14,
    metalness: 0.05,
    alphaTest: 0.012,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const items = [];
  function addPuddle(x, z, rx, rz, threshold, angle) {
    if (!pass(x, z, 0.2)) return false;
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, ground(x, z) + 0.011, z);
    mesh.rotation.y = angle;
    mesh.scale.set(rx, 1, rz);
    mesh.visible = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    items.push({ mesh, rx, rz, threshold });
    return true;
  }
  for (const area of PAVED_AREAS) {
    const count = Math.max(1, Math.floor(area.along / 4.2));
    const cos = Math.cos(area.rotation);
    const sin = Math.sin(area.rotation);
    const halfAcross = area.across / 2 - 0.12;
    for (let i = 0; i < count; i++) {
      const along =
        -area.along / 2 +
        ((i + 0.5) * area.along) / count +
        (random() - 0.5) * Math.min(1.2, area.along / count - 0.4);
      const rx = 0.42 + random() * 0.52;
      const rz = halfAcross * (0.42 + random() * 0.38);
      const shift = (random() * 2 - 1) * Math.max(0, halfAcross - rz);
      const x = area.x + cos * along - sin * shift;
      const z = area.z + sin * along + cos * shift;
      const threshold = 0.012 + random() * 0.34;
      const angle = area.rotation + (random() - 0.5) * 0.24;
      addPuddle(x, z, rx, rz, threshold, angle);
    }
  }
  // 码头旁的云溪主街是开场就会看到的街段，额外留几片低阈值的浅水；
  // 它们同样只落在铺石路面上、同样按雨势与雨龄长大，其余街段仍由随机布局铺开。
  for (const [x, z, rx, rz, threshold, angle] of [
    [1.45, 7.9, 0.68, 0.32, 0.03, 0.04],
    [3.25, 8.05, 0.5, 0.26, 0.05, -0.08],
    [6.65, 7.94, 0.78, 0.34, 0.025, 0.07],
    [8.35, 8.15, 0.55, 0.27, 0.045, -0.05],
    [-0.75, 8.02, 0.45, 0.25, 0.06, 0.03],
  ]) {
    const close = items.some(
      (item) =>
        Math.hypot(item.mesh.position.x - x, item.mesh.position.z - z) < 0.62,
    );
    if (!close) addPuddle(x, z, rx, rz, threshold, angle);
  }

  return {
    items,
    update(rain, hours) {
      const strength = puddleStrength(rain, hours);
      if (strength <= 0.001) {
        material.opacity = 0;
        for (const item of items) item.mesh.visible = false;
        return 0;
      }
      material.opacity = 0.42 + 0.48 * Math.min(1, strength / 0.72);
      let visible = 0;
      for (const item of items) {
        const grow = (strength - item.threshold) / 0.38;
        if (grow <= 0) {
          item.mesh.visible = false;
          continue;
        }
        const scale = 0.24 + 0.76 * Math.min(1, grow);
        item.mesh.visible = true;
        item.mesh.scale.set(item.rx * scale, 1, item.rz * scale);
        visible++;
      }
      return visible;
    },
  };
}
