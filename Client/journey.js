import { freshBag, restoreBag, grant, log } from "./inventory/economy.js";
import { locations } from "./inventory/catalog.js";
import {
  freshOutfit,
  initialCloset,
  restoreWardrobe,
  unlockOutfit,
} from "./inventory/wardrobe.js";
import { steps, places, letters, recipes } from "./story.js";
import { explorePlaces } from "./worldmap.js";

const index = Object.fromEntries(steps.map(({ id }, i) => [id, i]));
const timberTotal = steps[index.timber].at.length;
// 卷一《空头郡主》18 节的一次性云溪镇望来源。归雁灯会完成时合计 70。
const yunxiReputation = {
  letter: 5,
  plan: 3,
  timber: 5,
  repair: 5,
  farmer: 3,
  water: 5,
  doctor: 3,
  pick: 3,
  medicine: 5,
  scholar: 3,
  inscription: 3,
  promise: 5,
  choose: 2,
  order: 3,
  open: 5,
  bowl: 3,
  house: 3,
  festival: 6,
};
const emptyTownReputation = () => ({ yunxi: 0, qinglan: 0, linjiang: 0, shigu: 0 });
const clampReputation = (value) =>
  Number.isFinite(value) ? Math.max(0, Math.min(100, Math.floor(value))) : 0;
export const reputationTier = (value) =>
  value >= 90
    ? "同灯"
    : value >= 70
      ? "相托"
      : value >= 45
        ? "共事"
        : value >= 20
          ? "相识"
          : "初到";
export const finished = (p, id) => (index[p.quest] ?? steps.length) > index[id];
export function createJourney() {
  return {
    quest: steps[0].id,
    x: 5.15,
    z: 6.74,
    angle: 0.42,
    fame: 0,
    townReputation: emptyTownReputation(),
    route: null,
    found: [],
    notes: [],
    meal: -1,
    coins: 24,
    bag: freshBag(),
    bonds: [0, 0, 0, 0, 0, 0],
    closet: [...initialCloset],
    outfit: freshOutfit(),
  };
}
export function restoreJourney(data) {
  const base = createJourney();
  if (!data || !(Object.hasOwn(index, data.quest) || data.quest === "end"))
    return base;
  const p = { ...base, ...data };
  restoreBag(p);
  if (![p.x, p.z, p.angle].every(Number.isFinite))
    Object.assign(p, { x: base.x, z: base.z, angle: base.angle });
  if (!Number.isInteger(p.fame) || p.fame < 0) p.fame = 0;
  if (!Array.isArray(p.bonds) || p.bonds.length !== 6) p.bonds = base.bonds;
  const reps = data.townReputation || {};
  p.townReputation = {
    yunxi: clampReputation(reps.yunxi),
    qinglan: clampReputation(reps.qinglan),
    linjiang: clampReputation(reps.linjiang),
    shigu: clampReputation(reps.shigu),
  };
  // 没有镇望字段的旧档按已完成的一次性来源补齐，不凭空给满额。
  if (!data.townReputation) {
    p.townReputation.yunxi = Math.min(
      100,
      Object.entries(yunxiReputation).reduce(
        (sum, [id, points]) => sum + (finished(p, id) ? points : 0),
        0,
      ) +
        p.notes.length * 3,
    );
  }
  const unique = (arr, keys) => [
    ...new Set(Array.isArray(arr) ? arr.filter((id) => keys.includes(id)) : []),
  ];
  p.notes = unique(data.notes, Object.keys(letters));
  p.found = unique(data.found, steps[index.timber].at);
  if (p.found.length === timberTotal && p.quest === "timber") p.found = [];
  if (finished(p, "choose") && !["kitchen", "trade"].includes(p.route))
    p.route = "kitchen";
  restoreWardrobe(p);
  return p;
}
export const rank = (p) =>
  p.fame >= 150
    ? "昭宁郡主"
    : p.fame >= 100
      ? "贤名郡主"
      : p.fame >= 35
        ? "云溪郡主"
        : "初到郡主";
export const growth = (p) =>
  finished(p, "festival")
    ? "归雁实封"
    : finished(p, "open")
      ? "市声初起"
      : finished(p, "water")
        ? "稻香渐起"
        : finished(p, "repair")
          ? "两岸重连"
          : "水患初歇";
export function objective(p) {
  const step = steps[index[p.quest]];
  if (!step) return null;
  if (p.quest === "order")
    return {
      ...step,
      at: [p.route === "trade" ? "pot" : "grain"],
      goal: p.route === "trade" ? "去东市铁匠铺取锅" : "去西市丰年米铺取面粉",
    };
  return { ...step, at: step.at.filter((k) => !p.found.includes(k)) };
}
export function distance(p, id) {
  const [, x, z] = places[id];
  return Math.hypot(p.x - x, p.z - z);
}
export const closest = (p, ids) =>
  ids?.slice().sort((a, b) => distance(p, a) - distance(p, b))[0];
export const reach = 1.32;
export function interactions(p) {
  const targets = objective(p)?.at ?? [];
  const others = Object.keys(places).filter(
    (id) =>
      explorePlaces[id] ||
      places[id][3] !== undefined ||
      (letters[id] && !p.notes.includes(id)) ||
      (id === "home" && finished(p, "house")) ||
      (id === "stall" && finished(p, "open")),
  );
  const focus = closest(p, targets);
  if (focus && distance(p, focus) <= reach) return focus;
  const near = closest(p, [...others, ...Object.keys(locations)]);
  if (near && distance(p, near) <= reach) return near;
}
export function inventory(p) {
  const bag = [
    [
      "旧船灯",
      finished(p, "festival") ? "已挂在归雁桥心" : "父王留下的最后一盏河工灯",
    ],
  ];
  const item = (from, until, name, note) => {
    if (finished(p, from) && (!until || !finished(p, until)))
      bag.push([name, note]);
  };
  item("letter", "plan", "半幅桥图", "南岸的顾青有另一半");
  item("plan", "repair", "归雁桥图", "梁在下，板居中，楔收尾");
  if (!finished(p, "repair"))
    for (const id of p.found) bag.push([places[id][0], "归雁桥修缮用料"]);
  item("farmer", "water", "清淤锄", "沈禾借出的旧农具");
  item("doctor", "pick", "顾棠的药笺", "先采紫叶，再摘白花");
  item("pick", "medicine", "紫苏与白芷", "带回药铺，留给义诊");
  item("medicine", "scholar", "水浸的名册", "仿佛能看见父王的名字");
  item("scholar", "inscription", "拓碑纸墨", "北岭旧碑上有四幅小画");
  item("inscription", null, "同渡归家", "十年前的约定");
  item("promise", "open", "面摊招牌", "苏先生亲笔");
  item(
    "order",
    "open",
    p.route === "trade" ? "铁锅" : "面粉",
    "杜芸等着你开张",
  );
  item("open", "bowl", "一碗热面", "给柳溪渡的陆舟");
  item("bowl", null, "小院铜钥", "杏花里，窗下有父王旧刻");
  if (p.notes.length === 3) bag.push(["木雁", "三封河工旧札拼出的木雁图样"]);
  return bag;
}

// Rotations use ↑ → ↓ ← as bit positions. Flood fill starts at the river inlet.
export const canals = [9, 6, 5, 12, 5, 3, 5, 9, 6];
export function irrigate(tiles) {
  const wet = new Set();
  if (tiles[3] & 8) wet.add(3);
  for (const i of wet) {
    for (const [dir, offset, back] of [
      [1, -3, 4],
      [2, 1, 8],
      [4, 3, 1],
      [8, -1, 2],
    ]) {
      if ((dir === 2 && i % 3 === 2) || (dir === 8 && i % 3 === 0)) continue;
      if (tiles[i] & dir && tiles[i + offset] & back) wet.add(i + offset);
    }
  }
  return wet;
}
export const rotate = (mask) => (mask >> 3) | ((mask << 1) & 15);
export function solved(type, tiles) {
  if (!type) return true;
  if (type === "canal") {
    if (
      tiles.length !== 9 ||
      !tiles.every((m, i) =>
        [0, 1, 2, 3].some(
          (n) => (((canals[i] << n) | (canals[i] >> (4 - n))) & 15) === m,
        ),
      )
    )
      return false;
    return irrigate(tiles).has(5) && !!(tiles[5] & 2);
  }
  const answer = recipes[type].answer;
  return (
    tiles.length === answer.length && tiles.every((n, i) => n === answer[i])
  );
}

export function complete(s, at, answer = [], choice) {
  const p = s.hero,
    step = objective(p);
  if (
    !step ||
    !step.at.includes(at) ||
    distance(p, at) > reach ||
    !solved(step.puzzle, answer)
  )
    return;
  if (step.choices && !step.choices.some(([key]) => key === choice)) return;
  if (step.id === "timber") {
    p.found.push(at);
    if (p.found.length < timberTotal)
      return (
        "拾得" + places[at][0] + " · " + p.found.length + " / " + timberTotal
      );
  }
  if (step.id === "choose") p.route = choice;
  p.quest = steps[index[step.id] + 1]?.id ?? "end";
  p.townReputation = p.townReputation ?? emptyTownReputation();
  p.townReputation.yunxi = clampReputation(
    (p.townReputation.yunxi ?? 0) + (yunxiReputation[step.id] ?? 0),
  );
  const person = places[at][3];
  if (person !== undefined) p.bonds[person] += 10;
  if (step.id === "medicine") s.mood = Math.min(100, s.mood + 8);
  if (step.id === "open") {
    s.pop += 3;
    if (p.route === "kitchen") s.mood = Math.min(100, s.mood + 12);
  }
  const prize = {
    letter: 20001,
    repair: 50002,
    water: 20004,
    medicine: 20010,
    open: 20003,
    festival: 50005,
  }[step.id];
  // 旧时的「功勋」并入威望：主线每步除原有威望外，带奖品的章节多 3 点、其余多 1 点。
  const extra = grant(
    p,
    step.title,
    prize ? [[prize, 1]] : [],
    step.fame + (prize ? 3 : 1),
  );
  const message = step.reward + " · " + extra.slice(step.title.length + 3);
  if (step.id === "festival" && unlockOutfit(p, 60006))
    return message + " · 获得衣着「归雁郡主袍」";
  return message;
}
export function readNote(p, id) {
  if (!letters[id] || p.notes.includes(id) || distance(p, id) > reach) return;
  p.notes.push(id);
  p.fame += 5;
  p.townReputation = p.townReputation ?? emptyTownReputation();
  p.townReputation.yunxi = clampReputation((p.townReputation.yunxi ?? 0) + 3);
  grant(p, "河工旧札", [], 0, 6);
  return (
    "旧札 " +
    p.notes.length +
    "/3 · 铜钱 +6 · 威望 +5" +
    (p.notes.length === 3 ? " · 获得木雁" : "")
  );
}
export function eat(s) {
  const p = s.hero;
  if (
    !finished(p, "open") ||
    distance(p, "stall") > reach ||
    p.meal === s.day ||
    p.coins < 2
  )
    return;
  p.meal = s.day;
  p.coins -= 2;
  log(p, "请邻里吃面 · 私钱 -2 文");
  p.bonds[1] += 2;
  s.mood = Math.min(100, s.mood + 2);
  return "请邻里吃面 · 杜芸情谊 +2 · 民心 +2";
}
