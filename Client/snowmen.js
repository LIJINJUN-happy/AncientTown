import * as T from "three";
import { ground } from "./roads.js";
import { snowmanPlan } from "./snowman-schedule.js";

// 雪人候选点：都在初始状态下通过 walker.pass 的可行走空地/路旁，贯穿全镇不同街段，
// 不压住河面、房屋或树桩。每个点位只用固定坐标，雪人不参与碰撞、不可交互。
export const SNOWMAN_SITES = [
  { x: -35, z: -1.8 }, // 丰年米铺外
  { x: 35, z: -4.8 }, // 铁匠铺外
  { x: 24, z: -2 }, // 东街口
  { x: -38, z: -5 }, // 西市外
  { x: 0.5, z: 8.3 }, // 柳溪渡口主街东段
  { x: 3.5, z: 8.2 }, // 云溪杂货铺前街
  { x: 24, z: 18 }, // 锦绣坊外
  { x: -24, z: 18 }, // 南街西段
  { x: 0, z: -18.5 }, // 云雾茶园外
  { x: 26, z: -10 }, // 松风林场口
  { x: -10, z: -30 }, // 百草园北口
  { x: 6.5, z: 8.2 }, // 渡口街西段
  { x: 10, z: -30 }, // 云溪县街
  { x: 0, z: -32 }, // 县衙前街
  { x: 20, z: -32 }, // 县衙东街
  { x: -22, z: -30 }, // 县衙西街
  { x: 8, z: 8 }, // 渡口西街
  { x: 0, z: 19 }, // 南市新街
  { x: 8, z: 18 }, // 南市东街
  { x: -9, z: 18 }, // 南市西街
  { x: 10, z: 24 }, // 锦绣坊前
  { x: 30, z: 28 }, // 南郊东口
  { x: -30, z: 28 }, // 桃源果庄外
  { x: 40, z: -2 }, // 东郊林边
];

const sphere = new T.SphereGeometry(1, 12, 8);
const carrotGeometry = new T.ConeGeometry(0.038, 0.19, 7);
const armGeometry = new T.CylinderGeometry(0.018, 0.026, 0.55, 5);
const forkGeometry = new T.CylinderGeometry(0.011, 0.018, 0.25, 5);
const scarfGeometry = new T.TorusGeometry(0.19, 0.046, 6, 14);
const scarfTailGeometry = new T.BoxGeometry(0.075, 0.29, 0.045);
const bucketGeometry = new T.CylinderGeometry(0.145, 0.19, 0.22, 10);
const brimGeometry = new T.CylinderGeometry(0.205, 0.215, 0.035, 10);

const snowMaterial = new T.MeshStandardMaterial({
  color: 0xf1f7f7,
  roughness: 0.96,
  flatShading: true,
});
const coalMaterial = new T.MeshStandardMaterial({
  color: 0x343a43,
  roughness: 0.82,
});
const carrotMaterial = new T.MeshStandardMaterial({
  color: 0xd98a38,
  roughness: 0.84,
  flatShading: true,
});
const woodMaterial = new T.MeshStandardMaterial({
  color: 0x6a4b35,
  roughness: 0.92,
  flatShading: true,
});
const hatMaterial = new T.MeshStandardMaterial({
  color: 0x4d6170,
  roughness: 0.78,
  metalness: 0.06,
  flatShading: true,
});
const scarfMaterials = ["#ad4939", "#4f7b83", "#b28a47"].map(
  (color) => new T.MeshStandardMaterial({ color, roughness: 0.86 }),
);

function spherePart(group, material, x, y, z, sx, sy, sz, shadow = true) {
  const mesh = new T.Mesh(sphere, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = shadow;
  group.add(mesh);
  return mesh;
}

function createSnowman(index) {
  const group = new T.Group();
  group.name = "雪人 " + (index + 1);
  group.userData.snowman = true;
  group.visible = false;

  // 下、中、上三个雪球；脚底留 0.012 盖住地面。
  spherePart(group, snowMaterial, 0, 0.3 + 0.012, 0, 0.34, 0.3, 0.34);
  spherePart(group, snowMaterial, 0, 0.67 + 0.012, 0, 0.255, 0.24, 0.255);
  spherePart(group, snowMaterial, 0, 1.02 + 0.012, 0, 0.175, 0.17, 0.175);

  // 煤球眼睛、胡萝卜鼻子、三颗扣子。
  for (const side of [-1, 1])
    spherePart(
      group,
      coalMaterial,
      side * 0.066,
      1.065,
      0.157,
      0.028,
      0.033,
      0.024,
      false,
    );
  const carrot = new T.Mesh(carrotGeometry, carrotMaterial);
  carrot.position.set(0, 1.012, 0.255);
  carrot.rotation.x = Math.PI / 2;
  carrot.castShadow = true;
  group.add(carrot);
  for (const [y, z, size] of [
    [0.56, 0.235, 0.027],
    [0.68, 0.263, 0.03],
    [0.8, 0.225, 0.027],
  ])
    spherePart(group, coalMaterial, 0, y, z, size, size, size * 0.65, false);

  // 两条向上张开的树枝手臂，各带一小截岔枝。
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.23, 0.79, 0);
    arm.rotation.z = -side * 1.05;
    const stick = new T.Mesh(armGeometry, woodMaterial);
    stick.position.y = 0.275;
    stick.castShadow = true;
    arm.add(stick);
    const fork = new T.Mesh(forkGeometry, woodMaterial);
    fork.position.set(side * 0.055, 0.34, 0);
    fork.rotation.z = side * 0.68;
    fork.castShadow = true;
    arm.add(fork);
    group.add(arm);
  }

  // 围巾（按候选点轮换颜色）和歪着的小桶帽。
  const scarfMaterial = scarfMaterials[index % scarfMaterials.length];
  const scarf = new T.Mesh(scarfGeometry, scarfMaterial);
  scarf.position.y = 0.918;
  scarf.rotation.x = Math.PI / 2;
  scarf.castShadow = true;
  group.add(scarf);
  const tail = new T.Mesh(scarfTailGeometry, scarfMaterial);
  tail.position.set(0.12, 0.795, 0.172);
  tail.rotation.z = -0.12;
  tail.castShadow = true;
  group.add(tail);

  const hat = new T.Group();
  hat.position.set(0, 1.1, -0.005);
  hat.rotation.set(-0.05, 0, 0.1);
  const bucket = new T.Mesh(bucketGeometry, hatMaterial);
  bucket.position.y = 0.11;
  bucket.castShadow = true;
  hat.add(bucket);
  const brim = new T.Mesh(brimGeometry, hatMaterial);
  brim.position.y = 0.012;
  brim.castShadow = true;
  hat.add(brim);
  group.add(hat);

  return group;
}

/**
 * 返回 { update(look), groups }。每个冬天由 snowman-schedule.js 选 1–2 天，
 * 当天在 3–4 个随机候选点立起雪人；只有在冬季、积雪够厚且仍在飘雪时才显示。
 */
export function createSnowmen(scene) {
  const groups = SNOWMAN_SITES.map((site, index) => {
    const group = createSnowman(index);
    group.position.set(site.x, ground(site.x, site.z) + 0.002, site.z);
    group.scale.setScalar(0.84 + ((index * 7) % 5) * 0.035);
    group.rotation.y =
      Math.atan2(-site.x, 8 - site.z) + ((index % 5) - 2) * 0.12;
    scene.add(group);
    return group;
  });

  let lastKey = "";
  let shown = new Set();
  return {
    groups,
    update(look) {
      const plan = snowmanPlan(look, SNOWMAN_SITES.length);
      const key = plan ? `${look.year}:${look.dayOfSeason}` : "";
      if (key !== lastKey) {
        lastKey = key;
        shown = new Set(plan ? plan.sites : []);
      }
      for (let i = 0; i < groups.length; i++) groups[i].visible = shown.has(i);
    },
  };
}
