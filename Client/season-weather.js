import * as T from "three";
import { snowUniform } from "./season-material.js";

// 所有粒子都用局部确定性随机数初始化，不调用 models.rand，因此它们的加入
// 不会改变树木/建筑的布局，也不会影响服务器烘焙的碰撞地图。
function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function softDisc() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const c = canvas.getContext("2d");
  const g = c.createRadialGradient(24, 24, 1, 24, 24, 23);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,.92)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 48, 48);
  return new T.CanvasTexture(canvas);
}

function leafShape() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const c = canvas.getContext("2d");
  c.translate(24, 24);
  c.rotate(-0.55);
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(-15, 0);
  c.quadraticCurveTo(-2, -15, 15, 0);
  c.quadraticCurveTo(-1, 14, -15, 0);
  c.fill();
  c.strokeStyle = "rgba(100,74,44,.38)";
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-14, 0);
  c.lineTo(14, 0);
  c.stroke();
  return new T.CanvasTexture(canvas);
}

function petalShape() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const c = canvas.getContext("2d");
  c.translate(20, 20);
  c.rotate(0.5);
  c.fillStyle = "#fff";
  c.beginPath();
  c.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
  c.fill();
  return new T.CanvasTexture(canvas);
}

/**
 * 场景级四季天气：稀疏秋叶、春花细瓣、由密转疏的冬雪，以及覆雪材质强度。
 * 它只读 seasons.js 输出的阶段值；不存档，也不改变任何碰撞或角色状态。
 */
export function seasonWeather(scene) {
  snowUniform.value = 0;
  const random = generator(0x0a11ce);
  const layers = [];
  const fallers = [];

  function makeSnow(count, size, opacity, top, speedMin, speedMax) {
    const positions = new Float32Array(count * 3);
    const rx = new Float32Array(count),
      rz = new Float32Array(count),
      y = new Float32Array(count),
      speed = new Float32Array(count),
      phase = new Float32Array(count),
      drift = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      rx[i] = random() * 2 - 1;
      rz[i] = random() * 2 - 1;
      y[i] = 0.2 + random() * (top - 0.2);
      speed[i] = speedMin + random() * (speedMax - speedMin);
      phase[i] = random() * Math.PI * 2;
      drift[i] = 0.45 + random() * 0.7;
    }
    const geometry = new T.BufferGeometry();
    const attribute = new T.BufferAttribute(positions, 3);
    geometry.setAttribute("position", attribute);
    const material = new T.PointsMaterial({
      color: 0xf4f8ff,
      map: softDisc(),
      size,
      sizeAttenuation: false,
      transparent: true,
      opacity,
      depthWrite: false,
      alphaTest: 0.02,
    });
    const points = new T.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 30;
    points.visible = false;
    scene.add(points);
    layers.push({
      points,
      geometry,
      attribute,
      positions,
      material,
      rx,
      rz,
      y,
      speed,
      phase,
      drift,
      count,
      top,
      falling: true,
      baseOpacity: opacity,
    });
  }

  function makeFalling(
    count,
    size,
    colors,
    texture,
    top,
    speedMin,
    speedMax,
    sway,
  ) {
    const rx = new Float32Array(count),
      rz = new Float32Array(count),
      y = new Float32Array(count),
      speed = new Float32Array(count),
      phase = new Float32Array(count),
      drift = new Float32Array(count);
    const sprites = [];
    for (let i = 0; i < count; i++) {
      rx[i] = random() * 2 - 1;
      rz[i] = random() * 2 - 1;
      y[i] = 0.2 + random() * (top - 0.2);
      speed[i] = speedMin + random() * (speedMax - speedMin);
      phase[i] = random() * Math.PI * 2;
      drift[i] = 0.55 + random() * 0.6;
      // 小 Sprite 的轮廓清楚、可以各自翻转；Points 对小叶片纹理的透明边缘
      // 在低分辨率下会几乎不可见，所以落叶/花瓣不用 Points。
      const material = new T.SpriteMaterial({
        map: texture,
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        alphaTest: 0.04,
      });
      const sprite = new T.Sprite(material);
      sprite.center.set(0.5, 0.5);
      sprite.renderOrder = 28;
      sprite.visible = false;
      scene.add(sprite);
      sprites.push(sprite);
    }
    fallers.push({
      size,
      count,
      sprites,
      rx,
      rz,
      y,
      speed,
      phase,
      drift,
      top,
      sway,
    });
  }

  makeSnow(760, 4.2, 0.82, 12, 2.2, 4.4);
  makeSnow(120, 8.2, 0.6, 12, 1.7, 3.3);
  // 秋天只放一点点：最多三十来片，且不是每片都同时出现。
  makeFalling(
    26,
    16,
    ["#a85420", "#bd7a2c", "#984322", "#c99a47", "#8f3e25"],
    leafShape(),
    8.5,
    0.55,
    1.25,
    1.15,
  );
  makeFalling(
    16,
    11,
    ["#ffe4e0", "#f7c7c4", "#fff1df", "#efb3b4"],
    petalShape(),
    8,
    0.32,
    0.72,
    0.85,
  );

  return {
    update(look, dt, time, target, camera, quality = 1) {
      const safeDt = Math.max(0, Math.min(0.1, dt));
      const zoom = Math.max(0.2, camera.zoom);
      const halfWidth = (camera.right - camera.left) / (2 * zoom);
      const halfHeight = (camera.top - camera.bottom) / (2 * zoom);
      // 粒子只铺在当前镜头附近：拉近时更密，拉远时范围更大，不会把粒子浪费在屏幕外。
      const radius = Math.min(
        42,
        Math.max(9, Math.max(halfWidth, halfHeight) * 0.88),
      );
      // 大雪/小雪由降雪强度同时控制数量与不透明度，屋面积雪由 separate uniform 控制。
      const counts = [
        Math.round(760 * look.snowfall * quality),
        Math.round(120 * look.snowfall * quality),
      ];
      snowUniform.value = look.snow;
      for (let li = 0; li < layers.length; li++) {
        const l = layers[li];
        const active = Math.min(l.count, counts[li]);
        l.points.visible = active > 0;
        l.geometry.setDrawRange(0, active);
        l.material.opacity =
          l.baseOpacity * (0.55 + 0.45 * Math.max(0, look.snowfall));
        if (active === 0) continue;
        for (let i = 0; i < l.count; i++) {
          let y = l.y[i] - l.speed[i] * safeDt;
          if (y < 0.18) y += l.top;
          l.y[i] = y;
          const sway = Math.sin(time * l.drift[i] + l.phase[i]) * 0.36;
          const index = i * 3;
          l.positions[index] = target.x + l.rx[i] * radius + sway;
          l.positions[index + 1] = y + Math.cos(time * 0.5 + l.phase[i]) * 0.12;
          l.positions[index + 2] = target.z + l.rz[i] * radius + sway * 0.43;
        }
        l.attribute.needsUpdate = true;
      }
      // 叶片/花瓣用世界尺寸 Sprite，按镜头换算成约 size 个屏幕像素，缩远也看得见。
      const pixelsPerUnit =
        (((typeof window !== "undefined" && window.innerHeight) || 900) *
          zoom) /
        (camera.top - camera.bottom);
      for (let fi = 0; fi < fallers.length; fi++) {
        const f = fallers[fi];
        const weight = fi === 0 ? look.leaves : look.petals;
        const active = Math.min(
          f.count,
          Math.round(f.count * weight * quality),
        );
        if (active === 0) {
          for (const sprite of f.sprites) sprite.visible = false;
          continue;
        }
        const opacity = Math.min(0.95, 0.4 + weight * 0.65);
        for (let i = 0; i < f.count; i++) {
          const sprite = f.sprites[i];
          sprite.visible = i < active;
          if (!sprite.visible) continue;
          let y = f.y[i] - f.speed[i] * safeDt;
          if (y < 0.18) y += f.top;
          f.y[i] = y;
          const sway = Math.sin(time * f.drift[i] + f.phase[i]) * f.sway;
          sprite.position.set(
            target.x + f.rx[i] * radius + sway,
            y + Math.cos(time * 0.5 + f.phase[i]) * 0.25,
            target.z + f.rz[i] * radius + sway * 0.43,
          );
          const size = f.size / pixelsPerUnit;
          sprite.scale.set(size, size, 1);
          sprite.material.rotation =
            Math.sin(time * f.drift[i] + f.phase[i]) * 0.8;
          sprite.material.opacity = opacity;
        }
      }
    },
  };
}
