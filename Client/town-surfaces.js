import * as T from "three";
import { painted } from "./garden.js";
import { rand as r } from "./models.js";

// 先搭地形，浏览器再为同类地表共用一张纹理。这样寻路与烤图都不依赖 DOM。
function surface(scene, kind, geometry, x, y, z, angle = 0) {
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial());
  mesh.position.set(x, y, z);
  mesh.rotation.order = "YXZ";
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.y = angle;
  mesh.receiveShadow = true;
  mesh.userData.surface = kind;
  scene.add(mesh);
  return mesh;
}

export function townGround(scene, x, z) {
  const geo = new T.PlaneGeometry(4000, 4000);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * (4000 / 15), uv.getY(i) * (4000 / 15));
  surface(scene, "grass", geo, x, -0.038, z);
}

export function townRoad(scene, x1, z1, x2, z2, w) {
  const dx = x2 - x1,
    dz = z2 - z1,
    length = Math.hypot(dx, dz);
  const geo = new T.PlaneGeometry(length, w);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setX(i, (uv.getX(i) * length) / (4 * w));
  const y = w >= 2.2 ? 0.011 : w >= 1.6 ? 0.006 : 0.001;
  surface(
    scene,
    "pave",
    geo,
    (x1 + x2) / 2,
    y,
    (z1 + z2) / 2,
    -Math.atan2(dz, dx),
  );
}

export function townWater(scene, x, z, w, d, y, round = false) {
  const geo = round
    ? new T.CircleGeometry(1, 96).scale(w / 2, d / 2, 1)
    : new T.PlaneGeometry(w, d);
  surface(scene, round ? "lake" : "canal", geo, x, y, z);
}

function grass(mountain) {
  return painted(1024, 1024, (c) => {
    c.fillStyle = mountain ? "#aba679" : "#9fb679";
    c.fillRect(0, 0, 1024, 1024);
    const colors = mountain
      ? ["#736a4222", "#938c5e29", "#d9bd8c46", "#bfc68040"]
      : ["#607b4a35", "#71894420", "#dfd09643", "#c6ce8134"];
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024,
        y = r() * 1024,
        size = 25 + r() * 144;
      for (const u of [x, x < 512 ? x + 1024 : x - 1024]) {
        for (const v of [y, y < 512 ? y + 1024 : y - 1024]) {
          if (
            u + size < 0 ||
            u - size > 1024 ||
            v + size < 0 ||
            v - size > 1024
          )
            continue;
          const wash = c.createRadialGradient(u, v, 0, u, v, size);
          wash.addColorStop(0, colors[i % 4]);
          wash.addColorStop(1, "#00000000");
          c.fillStyle = wash;
          c.fillRect(u - size, v - size, size * 2, size * 2);
        }
      }
    }
    for (let i = 0; i < 16000; i++) {
      const x = r() * 1024,
        y = r() * 1024;
      c.fillStyle = i % 2 ? "#3e4d362c" : "#ffe9ae30";
      c.beginPath();
      c.ellipse(x, y, 1 + r() * 2, 0.8, r() * 3.14, 0, 7);
      c.fill();
      if (i % 29 === 0) {
        c.strokeStyle = "#57653285";
        c.lineWidth = 1.5;
        for (let j = -1; j < 2; j++) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + j * (2 + r() * 3), y - 4 - r() * 6);
          c.stroke();
        }
      }
    }
  });
}

function flagstones(mountain) {
  return painted(1024, 256, (c) => {
    c.fillStyle = mountain ? "#807360" : "#797965";
    c.fillRect(0, 0, 1024, 256);
    const palette = mountain
      ? ["#c7b79f", "#cabda3", "#daceb6", "#b8ad9a", "#c4b69e"]
      : ["#cbccbb", "#c5bdab", "#dad3bc", "#b7b6a8", "#d4cab3"];
    for (let row = 0; row < 7; row++) {
      const edge = row === 0 || row === 6,
        h = edge ? 18 : 44,
        y = row === 0 ? 0 : row === 6 ? 238 : 18 + (row - 1) * 44;
      const w = edge ? 64 : 128;
      for (let i = 0; i < 1024 / w; i++) {
        const stone = palette[Math.floor(r() * palette.length)];
        const x = i * w - ((row % 2) * w) / 2;
        for (const left of x < 0 ? [x, x + 1024] : [x]) {
          c.beginPath();
          c.roundRect(left + 1, y + 1, w - 2, h - 2, 3);
          c.fillStyle = stone;
          c.fill();
          c.fillStyle = edge ? "#625a4533" : "#fff8dfb0";
          c.fillRect(left + 3, y + 2, w - 7, 2);
          c.fillStyle = "#63533b4d";
          c.fillRect(left + 3, y + h - 4, w - 6, 2);
          c.fillRect(left + w - 4, y + 3, 2, h - 6);
        }
      }
    }
    for (let i = 0; i < 7900; i++) {
      c.fillStyle = i % 3 ? "#72655032" : "#fff9da69";
      c.fillRect(r() * 1024, r() * 256, r() * 5, 1 + r() * 2);
    }
  });
}

// 湖面和窄水巷用世界坐标取水纹，缩放或换方向时，波纹仍保持相同的疏密。
function waterMaterial(round, time, night) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.72 });
  mat.defines = { USE_UV: "", ...(round ? { ROUND_LAKE: "" } : {}) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.tide = time;
    shader.uniforms.lanterns = night;
    shader.vertexShader =
      "varying vec2 bank; varying vec2 stream;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    bank=uv * 2. - 1.;
    stream=(modelMatrix * vec4(position,1.)).xz;`,
      );
    shader.fragmentShader =
      `varying vec2 stream;
    varying vec2 bank;
    uniform float tide;
    uniform float lanterns;
    float ripple(vec2 p) {
      return sin(p.x*2.1+sin(p.y*1.6+tide))*sin(p.y*8.3+tide*1.4+sin(p.x));
    }
    ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #ifdef ROUND_LAKE
      float shore=length(bank);
    #else
      float shore=max(abs(bank.x),abs(bank.y));
    #endif
    vec2 p=stream;
    float swell=ripple(p*.19)+.45*ripple(p*1.31);
    float fleck=ripple(p*2.9+vec2(tide*.5,0.))+ripple(p*5.1);
    vec3 deep=vec3(.042,.224,.248), shallow=vec3(.159,.465,.395);
    vec3 water=mix(deep,shallow,smoothstep(.12,.98,shore+.072*swell));
    water*=1.+.085*swell+.065*fleck-.46*smoothstep(.85,1.,shore);
    float gloss=smoothstep(1.22,1.82,fleck)*(1.-smoothstep(.02,.45,fwidth(p.y)));
    diffuseColor.rgb=water+gloss*vec3(.37,.46,.40);
    `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
    #include <emissivemap_fragment>
    float rippledX=p.x+.11*swell+.12*fleck;
    float glow=exp(-2.*abs(rippledX-95.8)-.44*abs(p.y-23.))+
      exp(-2.*abs(rippledX-100.44)-.62*abs(p.y-23.))+
      exp(-1.4*abs(rippledX-100.)-.55*abs(p.y-35.8))+
      exp(-1.5*abs(rippledX-86.)-.51*abs(p.y-24.));
    totalEmissiveRadiance+=lanterns*(vec3(.008,.045,.062)+glow*vec3(.85,.33,.065)*(.45+.36*fleck));
    `,
        );
  };
  return mat;
}

// 石鼓镇：旱土与石头粒。地面是带砂砾、旧车辙和干草的黄土；路是碎石 / 卵石粒铺成的。
function shiguEarth() {
  return painted(1024, 1024, (c) => {
    const rr = (i, j = 0) => {
      const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    c.fillStyle = "#a38d6f";
    c.fillRect(0, 0, 1024, 1024);
    const washes = ["#8e795e66", "#b29b7a66", "#7f6e583d", "#c0ab8e4d", "#7668563d", "#b09a7f4d"];
    for (let i = 0; i < 95; i++) {
      const x = rr(i, 1) * 1024, y = rr(i, 2) * 1024, s = 40 + rr(i, 3) * 180;
      for (const ox of [-1024, 0, 1024])
        for (const oy of [-1024, 0, 1024]) {
          if (x + ox + s < 0 || x + ox - s > 1024 || y + oy + s < 0 || y + oy - s > 1024) continue;
          const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s);
          g.addColorStop(0, washes[i % washes.length]);
          g.addColorStop(1, "#00000000");
          c.fillStyle = g;
          c.fillRect(x + ox - s, y + oy - s, s * 2, s * 2);
        }
    }
    // 砂粒与尘土
    for (let i = 0; i < 17000; i++) {
      const x = rr(i, 11) * 1024, y = rr(i, 12) * 1024;
      c.fillStyle = i % 3 ? "#5e544633" : "#e5d3b333";
      c.fillRect(x, y, 0.7 + rr(i, 13) * 1.7, 0.6 + rr(i, 14) * 1.4);
    }
    // 散落的小石子与碎砾石
    const stones = ["#c2b39a", "#a99a82", "#8e8270", "#d2c3aa", "#786d5e", "#b6a489", "#988d7a", "#6f6657"];
    for (let i = 0; i < 1250; i++) {
      const x = rr(i, 21) * 1024, y = rr(i, 22) * 1024;
      const rx = 1.1 + rr(i, 23) * 4.2, ry = rx * (0.55 + rr(i, 24) * 0.5);
      const rot = rr(i, 25) * Math.PI;
      for (const ox of x < 16 || x > 1008 ? [-1024, 0, 1024] : [0])
        for (const oy of y < 16 || y > 1008 ? [-1024, 0, 1024] : [0]) {
          c.fillStyle = "#453b2e44";
          c.beginPath(); c.ellipse(x + ox + 1, y + oy + 1.5, rx, ry, rot, 0, 7); c.fill();
          c.fillStyle = stones[Math.abs(i * 7 + Math.round(x)) % stones.length];
          c.beginPath(); c.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); c.fill();
          if (rx > 2.6) {
            c.fillStyle = "#f1e3c855";
            c.beginPath(); c.ellipse(x + ox - rx * 0.25, y + oy - ry * 0.25, rx * 0.4, ry * 0.35, rot, 0, 7); c.fill();
          }
        }
    }
    // 干裂细纹
    c.lineWidth = 1.1;
    for (let k = 0; k < 28; k++) {
      let x = rr(k, 31) * 1024, y = rr(k, 32) * 1024;
      c.strokeStyle = "#594b3a55";
      c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (rr(k, 40 + j) - 0.5) * 46; y += (rr(k, 50 + j) - 0.3) * 24; c.lineTo(x, y); }
      c.stroke();
    }
    // 稀疏的干草与枯草根
    for (let i = 0; i < 115; i++) {
      const x = rr(i, 61) * 1024, y = rr(i, 62) * 1024;
      c.strokeStyle = i % 3 ? "#7d744455" : "#95834d55";
      c.lineWidth = 1;
      for (let j = -2; j <= 2; j++) {
        c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + j * 2.1, y - (4 + rr(i, 70 + j) * 5));
        c.stroke();
      }
    }
  });
}

function shiguGravelPath() {
  return painted(1024, 256, (c) => {
    const rr = (i, j = 0) => {
      const v = Math.sin(i * 17.331 + j * 59.873) * 43758.5453;
      return v - Math.floor(v);
    };
    c.fillStyle = "#756a59";
    c.fillRect(0, 0, 1024, 256);
    // 细砂底
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? "#4f463833" : "#e1d1b033";
      c.fillRect(rr(i, 1) * 1024, rr(i, 2) * 256, 1 + rr(i, 3) * 2.2, 1 + rr(i, 4) * 1.6);
    }
    // 泥土斑块，让石子路有干有湿、有深有浅
    for (let i = 0; i < 26; i++) {
      const x = rr(i, 8) * 1024, y = rr(i, 9) * 256, s = 20 + rr(i, 10) * 65;
      for (const ox of [-1024, 0, 1024]) {
        const g = c.createRadialGradient(x + ox, y, 0, x + ox, y, s);
        g.addColorStop(0, i % 2 ? "#6c5b4544" : "#85735a55");
        g.addColorStop(1, "#00000000");
        c.fillStyle = g;
        c.fillRect(x + ox - s, y - s, s * 2, s * 2);
      }
    }
    const palette = ["#b8aa92", "#938875", "#c7b99e", "#8b8070", "#d0c2a7", "#a59983", "#7e7364", "#b0a187", "#cebda1"];
    // 石头粒：小碎石 + 稍大的卵石，交错挤铺
    for (let i = 0; i < 760; i++) {
      const x = rr(i, 21) * 1024, y = rr(i, 22) * 256;
      const rx = 3 + rr(i, 23) * 6.6, ry = rx * (0.58 + rr(i, 24) * 0.46);
      const rot = rr(i, 25) * Math.PI;
      const color = palette[Math.abs(i * 5 + Math.round(x)) % palette.length];
      for (const ox of x < 22 ? [-1024, 0, 1024] : x > 1002 ? [-1024, 0, 1024] : [0])
        for (const oy of y < 18 || y > 238 ? [-256, 0, 256] : [0]) {
          c.fillStyle = "#302a2155";
          c.beginPath(); c.ellipse(x + ox + 1.8, y + oy + 2.4, rx + 0.6, ry + 0.6, rot, 0, 7); c.fill();
          c.fillStyle = color;
          c.beginPath(); c.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); c.fill();
          c.fillStyle = "#f5e8cc66";
          c.beginPath(); c.ellipse(x + ox - rx * 0.25, y + oy - ry * 0.28, rx * 0.38, ry * 0.3, rot, 0, 7); c.fill();
          if (i % 7 === 0) {
            c.strokeStyle = "#3e342a55"; c.lineWidth = 1;
            c.beginPath(); c.moveTo(x + ox - rx * 0.7, y + oy + 0.5); c.lineTo(x + ox + rx * 0.45, y + oy - ry * 0.15); c.stroke();
          }
        }
    }
    // 夹在石子间的细碎砾石和砂
    for (let i = 0; i < 2600; i++) {
      const x = rr(i, 51) * 1024, y = rr(i, 52) * 256;
      const s = 0.8 + rr(i, 53) * 2.2;
      c.fillStyle = palette[(i * 3) % palette.length] + "aa";
      c.beginPath(); c.ellipse(x, y, s, s * 0.7, 0, 0, 7); c.fill();
    }
    // 偶尔露出的深色泥土和柴草屑
    for (let i = 0; i < 48; i++) {
      const x = rr(i, 61) * 1024, y = rr(i, 62) * 256;
      c.strokeStyle = "#4e4133aa"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 + rr(i, 63) * 9, y + (rr(i, 64) - 0.5) * 4); c.stroke();
    }
  });
}

export function paintTownSurfaces(scene, mountain, shigu = false) {
  const time = { value: 0 },
    night = { value: 0 };
  const maps = {
    grass: shigu ? shiguEarth() : grass(mountain),
    pave: shigu ? shiguGravelPath() : flagstones(mountain),
  };
  const materials = {
    canal: waterMaterial(false, time, night),
    lake: waterMaterial(true, time, night),
  };
  for (const [key, map] of Object.entries(maps)) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    materials[key] = new T.MeshStandardMaterial({ map });
  }
  for (const mesh of scene.children) {
    const key = mesh.userData.surface;
    if (key) mesh.material = materials[key];
  }
  return (seconds, dark) => {
    time.value = seconds;
    night.value = dark ? 1 : 0;
  };
}
