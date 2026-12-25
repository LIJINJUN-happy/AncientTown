import * as T from "three";
import { exploreGroups, explorePlaces, extraBlocks } from "./worldmap.js";
import { places } from "./story.js";
import { TREE_CROWN_PIVOT } from "./garden.js";

// 靖王府北侧草坡上的归雁圣树：一株大到压过屋脊的常青古树，树冠下密密挂着
// 云溪人写的许愿牌。它是一处主世界静景，不占镇务等级、任务或存档字段。

export const SACRED_TREE = Object.freeze({
  // 移到靖王府北侧空草坡，离王府正门约 9 米；与茶园分开，也给整株树冠留足屋顶净空。
  x: -47.2,
  z: -24,
  name: "归雁圣树",
  height: 12.3,
  viewingSpot: { x: -44, z: -18.5 },
});

const WISHES = [
  "平安顺遂",
  "阖家安康",
  "岁岁丰收",
  "远行平安",
  "早得良缘",
  "金榜题名",
  "百病不侵",
  "归人有信",
  "风调雨顺",
  "福寿绵长",
  "所愿皆成",
  "柿柿如意",
  "年年有余",
  "岁岁平安",
  "生意兴隆",
  "平安归来",
  "亲友安康",
  "良缘永结",
  "读书明理",
  "善缘常伴",
  "一愿灯明",
  "归雁有期",
  "无病无灾",
  "家和业兴",
];

// 让主世界的步行碰撞也认识粗壮的树干；roads() 会在造路网时读到这一块。
const trunkBlock = [SACRED_TREE.x, SACRED_TREE.z, 1.32, 1.32];
if (
  !extraBlocks.some(
    ([x, z, w, d]) =>
      x === trunkBlock[0] &&
      z === trunkBlock[1] &&
      w === trunkBlock[2] &&
      d === trunkBlock[3],
  )
)
  extraBlocks.push(trunkBlock);

// 也接进舆图的「查看风物」：玩家按 M 便能看到靖王府北侧的归雁圣树，点一下前往，
// 在树前按 E 可读三页祈愿旧事。它不算入屋，也没有店务或任务状态。
if (!explorePlaces.sacredTree) {
  explorePlaces.sacredTree = {
    name: SACRED_TREE.name,
    area: "靖王府北侧",
    x: SACRED_TREE.viewingSpot.x,
    z: SACRED_TREE.viewingSpot.z,
    pages: [
      "归雁圣树｜靖王府北侧的草坡上立着一株常青古树，树身比府墙更高。枝上密密垂着红绳木牌：有祈家中平安的，有盼远行人早归的，也有写给自己的一点心愿。风穿过树冠，百十块木牌轻碰，像一树很小很小的铃。",
      "守树阿婆｜“这树比镇上的石碑还老。早年归雁桥没修好的那些年，出船的人家都来系一块牌。后来日子顺了，大家还是来——不全是求什么，是把盼头挂高一点，心里就踏实了。”",
      "诗落凝｜我踮脚看一块新挂的浅色牌子，上面歪歪写着“平安归来”。桥断了能修，水浅了能引；这满树的心愿，倒比封邑册上的字更真。",
    ],
  };
  places.sacredTree = [
    SACRED_TREE.name,
    SACRED_TREE.viewingSpot.x,
    SACRED_TREE.viewingSpot.z,
  ];
  if (!exploreGroups.some((group) => group.ids.includes("sacredTree")))
    exploreGroups.push({ area: "靖王府北侧", ids: ["sacredTree"] });
}

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function canvasTexture(width, height, draw) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wishTexture(index) {
  const word = WISHES[index % WISHES.length];
  const board = [
    { fill: "#e7c989", ink: "#473529", edge: "#875b3c", inner: "#f7e3ad" },
    { fill: "#a84a37", ink: "#ffe9ad", edge: "#682b23", inner: "#c2684b" },
    { fill: "#d0a06a", ink: "#3e2c23", edge: "#75472f", inner: "#e8c590" },
    { fill: "#658567", ink: "#f8efce", edge: "#365346", inner: "#82a688" },
  ][index % 4];
  return canvasTexture(128, 208, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // 红绳和结
    ctx.strokeStyle = "#9d3f34";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w / 2, 1);
    ctx.quadraticCurveTo(w / 2 - 3, 20, w / 2, 42);
    ctx.stroke();
    ctx.fillStyle = "#b64b3f";
    ctx.beginPath();
    ctx.arc(w / 2, 36, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#87342c";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 7, 41);
    ctx.lineTo(w / 2 - 13, 55);
    ctx.lineTo(w / 2 - 3, 45);
    ctx.lineTo(w / 2 + 7, 55);
    ctx.lineTo(w / 2 + 5, 41);
    ctx.closePath();
    ctx.fill();
    // 木牌
    ctx.fillStyle = "rgba(30,22,16,.26)";
    ctx.beginPath();
    ctx.roundRect(18, 51, 100, 140, 7);
    ctx.fill();
    ctx.fillStyle = board.fill;
    ctx.beginPath();
    ctx.roundRect(15, 47, 98, 137, 7);
    ctx.fill();
    ctx.strokeStyle = board.edge;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = board.inner;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(22, 54, 84, 123, 4);
    ctx.stroke();
    // 木纹与小钉
    ctx.strokeStyle = "rgba(96,61,36,.22)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(29, 64 + i * 17);
      ctx.quadraticCurveTo(63, 62 + i * 17, 99, 66 + i * 17);
      ctx.stroke();
    }
    ctx.fillStyle = "#6a4230";
    for (const [x, y] of [
      [22, 56],
      [106, 56],
      [22, 175],
      [106, 175],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 竖排祈愿
    ctx.fillStyle = board.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${word.length > 4 ? 26 : 29}px KaiTi, STKaiti, "Noto Serif SC", serif`;
    [...word].forEach((char, i) => {
      const step = word.length > 4 ? 23 : 27;
      ctx.fillText(char, w / 2, 76 + i * step);
    });
    // 红穗
    ctx.strokeStyle = "#aa4638";
    ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 2.5, 181);
      ctx.lineTo(w / 2 + i * 4.5, 199);
      ctx.stroke();
    }
  });
}

function haloTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,246,182,0.76)");
    g.addColorStop(0.4, "rgba(255,235,158,0.36)");
    g.addColorStop(1, "rgba(255,227,142,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function signTexture() {
  return canvasTexture(320, 104, (ctx, w, h) => {
    ctx.fillStyle = "#2e2a22";
    ctx.beginPath();
    ctx.roundRect(3, 4, w - 6, h - 8, 8);
    ctx.fill();
    ctx.strokeStyle = "#c89d56";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffdc8f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 50px KaiTi, STKaiti, "Noto Serif SC", serif';
    ctx.fillText("归 雁 圣 树", w / 2, h / 2 + 3);
  });
}

function meshFrom(geometry, material) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addAltar(root) {
  const stone = new T.MeshStandardMaterial({
    color: 0x777e70,
    roughness: 0.95,
    flatShading: true,
  });
  const stoneLight = new T.MeshStandardMaterial({
    color: 0xa1a18c,
    roughness: 0.93,
    flatShading: true,
  });
  const bronze = new T.MeshStandardMaterial({
    color: 0x796044,
    roughness: 0.74,
    metalness: 0.22,
  });
  const plinth = meshFrom(new T.CylinderGeometry(1.72, 1.9, 0.16, 22), stone);
  plinth.position.y = 0.08;
  root.add(plinth);
  const innerPlinth = meshFrom(
    new T.CylinderGeometry(1.36, 1.42, 0.09, 20),
    stoneLight,
  );
  innerPlinth.position.y = 0.19;
  root.add(innerPlinth);

  const table = new T.Group();
  const top = meshFrom(new T.BoxGeometry(1.42, 0.13, 0.55), stoneLight);
  top.position.y = 0.67;
  const legL = meshFrom(new T.BoxGeometry(0.18, 0.4, 0.42), stone);
  legL.position.set(-0.49, 0.42, 0);
  const legR = meshFrom(new T.BoxGeometry(0.18, 0.4, 0.42), stone);
  legR.position.set(0.49, 0.42, 0);
  table.add(top, legL, legR);
  table.position.z = 1.55;
  root.add(table);

  const burner = meshFrom(new T.CylinderGeometry(0.18, 0.23, 0.21, 14), bronze);
  burner.position.set(0, 0.84, 1.55);
  root.add(burner);
  const ashes = new T.Mesh(
    new T.CircleGeometry(0.15, 14).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xb0a58a }),
  );
  ashes.position.set(0, 0.95, 1.55);
  root.add(ashes);
  for (const dx of [-0.065, 0, 0.065]) {
    const stick = meshFrom(
      new T.CylinderGeometry(0.012, 0.016, 0.42, 5),
      new T.MeshStandardMaterial({
        color: 0x703b2e,
        roughness: 0.9,
      }),
    );
    stick.position.set(dx, 1.14, 1.55 + dx * 0.3);
    stick.rotation.z = dx * 1.8;
    root.add(stick);
    const ember = new T.Mesh(
      new T.SphereGeometry(0.018, 6, 4),
      new T.MeshBasicMaterial({ color: 0xffad5d }),
    );
    ember.position.set(dx - dx * 0.15, 1.35, 1.55 + dx * 0.3);
    root.add(ember);
  }
  for (const side of [-1, 1]) {
    const fruit = new T.Mesh(
      new T.SphereGeometry(0.085, 8, 6),
      new T.MeshStandardMaterial({
        color: 0xe5a34d,
        roughness: 0.82,
        flatShading: true,
      }),
    );
    fruit.position.set(side * 0.46, 0.79, 1.62);
    fruit.scale.y = 0.86;
    root.add(fruit);
    const leaf = new T.Mesh(
      new T.ConeGeometry(0.055, 0.15, 5),
      new T.MeshStandardMaterial({
        color: 0x4a7950,
        roughness: 0.9,
        flatShading: true,
      }),
    );
    leaf.position.set(side * 0.46 + 0.03, 0.91, 1.62);
    leaf.rotation.z = -side * 0.45;
    root.add(leaf);
  }

  // 一块写着树名的木牌，让第一次到北岭的人知道这不是普通大树。
  const sign = new T.Group();
  const post = meshFrom(new T.CylinderGeometry(0.065, 0.085, 1.75, 6), bronze);
  post.position.y = 0.875;
  sign.add(post);
  const board = new T.Mesh(
    new T.PlaneGeometry(1.64, 0.53),
    new T.MeshBasicMaterial({
      map: signTexture(),
      transparent: true,
      alphaTest: 0.25,
      side: T.DoubleSide,
    }),
  );
  board.position.set(0, 1.68, 0.085);
  sign.add(board);
  sign.position.set(-1.65, 0, 1.3);
  sign.rotation.y = 0.1;
  root.add(sign);
}

function addRedRibbons(root, w, h, random) {
  const material = new T.MeshBasicMaterial({
    color: 0xa74135,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const geometry = new T.PlaneGeometry(0.075, 0.56, 1, 3);
  const ribbons = [];
  for (let i = 0; i < 46; i++) {
    const mesh = new T.Mesh(geometry, material);
    const a = random() * Math.PI * 2;
    mesh.position.set(
      Math.cos(a) * w * (0.16 + random() * 0.34),
      h * (0.3 + random() * 0.3) - 0.2,
      Math.sin(a) * w * 0.22 + 0.1,
    );
    mesh.rotation.y = random() * 0.7 - 0.35;
    mesh.rotation.z = random() * 0.32 - 0.16;
    mesh.renderOrder = 9;
    root.add(mesh);
    ribbons.push({
      mesh,
      phase: random() * 6.28,
      swing: 0.16 + random() * 0.24,
    });
  }
  return ribbons;
}

export function buildYunxiSacredTree(scene, foliage) {
  const random = rng(62017);
  const { x, z, height: wantHeight } = SACRED_TREE;
  const root = new T.Group();
  root.name = SACRED_TREE.name;
  root.position.set(x, 0.022, z);
  scene.add(root);

  // 先把圣树脚下原有的普通树移开，留出一圈能站人、能看牌子的草坪。
  const cleared = [];
  if (foliage?.trees) {
    for (let i = foliage.trees.length - 1; i >= 0; i--) {
      const tree = foliage.trees[i];
      const dx = tree.m.position.x - x;
      const dz = tree.m.position.z - z;
      if (Math.hypot(dx, dz) < 5.0) {
        cleared.push([tree.m.position.x, tree.m.position.z]);
        tree.m.visible = false;
        foliage.trees.splice(i, 1);
      }
    }
    for (const obj of scene.children) {
      if (obj.userData?.tree || !obj.isMesh) continue;
      if (
        cleared.some(
          ([tx, tz]) =>
            Math.abs(obj.position.x - tx) < 0.001 &&
            Math.abs(obj.position.z - tz) < 0.001,
        )
      )
        obj.visible = false;
    }
  }

  // 用同一套手绘树冠种一棵超大的常青树，和镇上其他树共享四季明暗与摆动。
  let bigTree = null;
  if (foliage?.plant) {
    bigTree = foliage.plant(x, z, wantHeight, 0);
  }
  const w = bigTree?.scale.x || 7.2;
  const h = bigTree?.scale.y || wantHeight;

  // 一圈浅浅的石台与香案，给“许愿”一个落脚的礼敬处。
  addAltar(root);

  // 树冠是一块随镜头转向的立面，挂饰必须围着同一根树干转。石台、石碑
  // 留在 root 上，许愿牌、红绸、树晕与祈愿光点统一挂在 ornaments 上。
  const ornaments = new T.Group();
  ornaments.name = "圣树挂饰";
  root.add(ornaments);

  // 许愿牌：上百块，沿树冠的弧面分三层挂下，红绳系在看不见的枝上。
  const plaqueTextures = WISHES.map((_, i) => wishTexture(i));
  const plaqueWidth = 0.42;
  const plaqueHeight = 0.6825;
  const plaques = [];
  const COUNT = 112;
  for (let i = 0; i < COUNT; i++) {
    // 黄金角让牌子的方位分布均匀但不成行；高度分层，下层稍长。
    const a = i * 2.399963229728653 + (random() - 0.5) * 0.35;
    const layer = i % 3;
    const radiusScale = [0.7, 0.9, 1.04][layer] * (0.72 + random() * 0.26);
    const rx = w * 0.43 * radiusScale;
    const rz = w * 0.235 * radiusScale;
    const group = new T.Group();
    group.position.set(
      Math.cos(a) * rx,
      h * [0.365, 0.48, 0.58][layer] + (random() - 0.5) * 0.45,
      Math.sin(a) * rz + 0.12,
    );
    const texture = plaqueTextures[i % plaqueTextures.length];
    const material = new T.MeshBasicMaterial({
      map: texture,
      color: 0xffffff,
      transparent: true,
      alphaTest: texture ? 0.3 : 0,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    });
    const mesh = new T.Mesh(
      new T.PlaneGeometry(plaqueWidth, plaqueHeight),
      material,
    );
    mesh.position.y = -plaqueHeight / 2;
    mesh.renderOrder = 20;
    group.add(mesh);
    group.rotation.y = random() * 1.0 - 0.5;
    ornaments.add(group);
    plaques.push({
      group,
      phase: random() * Math.PI * 2,
      speed: 0.32 + random() * 0.16,
      twist: 0.06 + random() * 0.15,
      tilt: (random() - 0.5) * 0.1,
    });
  }

  const ribbons = addRedRibbons(ornaments, w, h, random);

  // 淡淡的金色树晕与绕树的祈愿光点，只添一层“圣”的气息。
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: haloTexture(),
      color: 0xfff0ae,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      depthTest: true,
      blending: T.AdditiveBlending,
    }),
  );
  // 光晕也控制在屋顶净空以内，免得“圣气”从别人家瓦当里穿过去。
  halo.position.set(0, h * 0.67, -0.18);
  halo.scale.set(w * 1.2, h * 0.78, 1);
  halo.renderOrder = 1;
  ornaments.add(halo);

  const glows = [];
  const glowTexture = haloTexture();
  for (let i = 0; i < 26; i++) {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTexture,
        color: i % 3 ? 0xffe6a0 : 0xd8ffc7,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        depthTest: false,
        blending: T.AdditiveBlending,
      }),
    );
    const a = random() * Math.PI * 2;
    const r = w * (0.2 + random() * 0.31);
    glow.position.set(
      Math.cos(a) * r,
      h * (0.32 + random() * 0.4),
      Math.sin(a) * r * 0.6 + 0.15,
    );
    const size = 0.1 + random() * 0.13;
    glow.scale.set(size, size, 1);
    glow.renderOrder = 22;
    ornaments.add(glow);
    glows.push({
      glow,
      phase: random() * Math.PI * 2,
      baseY: glow.position.y,
      x: glow.position.x,
      z: glow.position.z,
    });
  }

  const direction = new T.Vector3(0, 0, -1);
  const crownPivot = new T.Vector3(0, TREE_CROWN_PIVOT * h - root.position.y, 0);
  const yaw = new T.Quaternion();
  const pitch = new T.Quaternion();
  const up = new T.Vector3(0, 1, 0);
  const right = new T.Vector3(1, 0, 0);
  function update(time, camera) {
    if (camera) camera.getWorldDirection(direction);
    const horizontal = Math.hypot(direction.x, direction.z);
    // garden.treeShape() 把树冠绕树身中段朝向镜头：先随镜头俯仰绕本地 X
    // 轴转，再绕竖轴转到 (-dz, dx) 的朝向。挂饰绕同一个支点做同样的
    // 转动，所以左右环视或上下调整俯仰角时都不会留在原地。
    const yawAngle =
      horizontal > 1e-6 ? Math.atan2(-direction.x, -direction.z) : 0;
    yaw.setFromAxisAngle(up, yawAngle);
    pitch.setFromAxisAngle(right, Math.atan2(direction.y, horizontal));
    ornaments.quaternion.copy(yaw).multiply(pitch);
    ornaments.position
      .copy(crownPivot)
      .sub(crownPivot.clone().applyQuaternion(ornaments.quaternion));
    for (const p of plaques) {
      const sway = Math.sin(time * p.speed + p.phase);
      p.group.rotation.z = p.tilt + sway * p.twist;
      p.group.rotation.x = Math.cos(time * p.speed * 0.77 + p.phase) * 0.045;
    }
    for (const r of ribbons) {
      r.mesh.rotation.z = Math.sin(time * 0.8 + r.phase) * r.swing;
      r.mesh.rotation.x = Math.cos(time * 0.62 + r.phase) * 0.15;
    }
    for (const g of glows) {
      g.glow.position.y = g.baseY + Math.sin(time * 0.65 + g.phase) * 0.2;
      g.glow.position.x = g.x + Math.sin(time * 0.22 + g.phase) * 0.12;
      g.glow.material.opacity = 0.38 + 0.24 * Math.sin(time * 0.8 + g.phase);
    }
  }
  update(0);
  return { update, root, ornaments, plaques, ribbons, glows, tree: bigTree, cleared };
}
