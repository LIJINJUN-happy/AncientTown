import * as T from "three";

// 雨天的油纸伞挂件：只加在人的 body 组（根节点前六个 children 保持原样），
// 不改变 resident() 模板、detailLevel、走路/牵绳/骑行动作以及任何碰撞。
// update(amount) 在下雨的每一帧于 pose() 之后调用：显示伞并抬起持伞手；
// amount 为 0 时只隐藏伞，手臂姿态立刻交回原来的动画，不干扰非雨天。
export const UMBRELLA_COLOURS = [
  "#b5523b",
  "#d5ac6d",
  "#4f7f88",
  "#e8dcc1",
  "#7c5e7e",
  "#6e7f99",
];

const canopyGeometry = new T.ConeGeometry(0.54, 0.215, 12, 1, true);
const rimGeometry = new T.TorusGeometry(0.54, 0.02, 4, 16);
const shaftGeometry = new T.CylinderGeometry(0.026, 0.03, 1.3, 6);
const handleGeometry = new T.CylinderGeometry(0.032, 0.032, 0.12, 6);
const shaftMaterial = new T.MeshStandardMaterial({
  color: "#694a33",
  roughness: 0.9,
  flatShading: true,
});
const handleMaterial = new T.MeshStandardMaterial({
  color: "#493226",
  roughness: 0.9,
  flatShading: true,
});
const canopies = new Map();
function canopyMaterial(colour) {
  if (!canopies.has(colour))
    canopies.set(
      colour,
      new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.86,
        flatShading: true,
        side: T.DoubleSide,
      }),
    );
  return canopies.get(colour);
}

function nameHash(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeUmbrella(model, index, side) {
  const group = new T.Group();
  const colour =
    model.name === "诗落凝"
      ? UMBRELLA_COLOURS[0]
      : UMBRELLA_COLOURS[
          (nameHash(model.name || "乡民") + index) % UMBRELLA_COLOURS.length
        ];
  const canopy = new T.Mesh(canopyGeometry, canopyMaterial(colour));
  canopy.position.y = 1.19;
  canopy.castShadow = false;
  const rim = new T.Mesh(rimGeometry, shaftMaterial);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.085;
  const shaft = new T.Mesh(shaftGeometry, shaftMaterial);
  shaft.position.y = 0.65;
  const handle = new T.Mesh(handleGeometry, handleMaterial);
  handle.position.y = 0.02;
  group.add(shaft, handle, canopy, rim);
  group.position.set(side * 0.255, 0.81, 0.3);
  group.rotation.set(0.05, 0, -side * 0.17);
  group.visible = false;
  return group;
}

function bodyOf(model) {
  return model?.children?.[1] ?? null;
}

/**
 * 从各地的人物列表里挑出雨天会撑伞的人。
 * village 里只有 stroller 组的老人孩子入列，herder（牵牲畜的人）和 rider（骑手）
 * 连同他们的牲畜都不在名单里；nightShift 的提灯更夫与夜归人也撑伞。
 */
export function selectUmbrellaModels({
  hero,
  people = [],
  locals = [],
  village = [],
  nightShift = [],
}) {
  const models = [hero, ...people];
  for (const state of locals) if (state?.m) models.push(state.m);
  for (const actor of village)
    if (actor?.type === "stroller")
      for (const member of actor.members ?? [])
        if (member?.model) models.push(member.model);
  for (const actor of nightShift) if (actor?.root) models.push(actor.root);
  return models;
}

/**
 * models: 允许在雨天撑伞的人物模型（主角、普通镇民、新漫游者、老人和孩子）。
 * 牵牲畜的人、骑手以及动物不放进这个名单。
 */
export function createUmbrellas(models) {
  const items = [];
  const seen = new Set();
  for (const [index, model] of models.entries()) {
    if (!model || seen.has(model)) continue;
    seen.add(model);
    const body = bodyOf(model);
    if (!body) continue;
    const side = model.userData?.parts?.cane ? -1 : 1;
    const group = makeUmbrella(model, index, side);
    body.add(group);
    const arm = model.children[side === 1 ? 4 : 2];
    items.push({ model, body, group, arm, side });
  }

  function setArm(item) {
    if (!item.arm) return;
    item.arm.rotation.x = -0.78;
    item.arm.rotation.z = item.side * 0.075;
  }

  return {
    items,
    update(amount) {
      const wet = amount > 0.01;
      for (const item of items) {
        item.group.visible = wet;
        if (wet) setArm(item);
      }
    },
  };
}
