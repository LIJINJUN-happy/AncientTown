// 用客户端规则生成“黄金存档”，供 Server/src/game/parity_test.go 做逐字段对照。
// 运行（在 Server 目录下）： node test/game/parity_client.mjs
// 它只引用 Client 的纯规则模块，不需要浏览器或 three.js 渲染。
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { start, advance, act, restore, income, cap, cost } from "../../../Client/town.js";
import { complete, readNote, eat, solved, canals, rotate, objective, rank, inventory } from "../../../Client/journey.js";
import { grant, trade, gather, claim, exchange, use, slots, room, yieldAt, nearby } from "../../../Client/inventory/economy.js";
import { locations, sources } from "../../../Client/inventory/catalog.js";
import {
  buyOutfit,
  craftOutfit,
  equip,
  unequip,
  outfitStats,
  combatStats,
  powerOf,
  outfitList,
  outfitSlots,
  initialCloset,
  baseCombat,
  outfitSets,
} from "../../../Client/inventory/wardrobe.js";
import { places, steps, letters, recipes, chapters, roles } from "../../../Client/story.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "..", "..", "src", "game", "testdata", "client_parity.json");

const canalAnswer = [...canals];
for (const label of [4, 1, 1, 2, 8, 9, 9, 6]) canalAnswer[label - 1] = rotate(canalAnswer[label - 1]);
const answers = { join: [1, 2, 0], herb: [2, 1], rubbing: [2, 3, 0, 1], canal: canalAnswer };

const at = (s, key) => {
  const p = s.hero;
  const coords = locations[key]?.at ?? [places[key][1], places[key][2]];
  [p.x, p.z] = coords;
  return p;
};
const clone = (s) => JSON.parse(JSON.stringify(s));
const settled = (s) => restore(clone(s));

function playStory(route) {
  let s = start();
  const go = (key, answer = [], choice) => {
    at(s, key);
    const msg = complete(s, key, answer, choice);
    if (!msg) throw new Error("client complete failed: " + key + " / " + route);
    s = settled(s);
    return msg;
  };
  go("lu");
  go("gu");
  go("oak");
  go("beam");
  go("pine");
  go("bridge", answers.join);
  go("shen");
  go("sluice", answers.canal);
  go("tang");
  go("garden", answers.herb);
  go("tang");
  go("su");
  go("stone", answers.rubbing);
  go("su");
  go("du", [], route);
  go(route === "kitchen" ? "grain" : "pot");
  go("stall");
  go("lu");
  go("home");
  go("lights");
  // 开市后的日常：请客、采集、买卖、三封家书、跨日、再请客。
  at(s, "stall");
  eat(s);
  at(s, "mine");
  use(s, 20001);
  gather(s, "mine");
  at(s, "general");
  trade(s.hero, "general", "buy", 20001, 2);
  trade(s.hero, "general", "sell", 30003, 1);
  for (const id of ["page1", "page2", "page3"]) {
    at(s, id);
    readNote(s.hero, id);
  }
  advance(s, 24);
  at(s, "stall");
  eat(s);
  return settled(s);
}

function bagOverflow() {
  const s = start(), p = s.hero, b = p.bag;
  b.goods = { 20001: 98, 30001: 999, 50002: 38 };
  b.unread = [];
  grant(p, "测试", [[20001, 4], [30001, 1]]);
  at(s, "general");
  trade(p, "general", "buy", 20001, 1);
  trade(p, "general", "sell", 50002, 1);
  claim(p);
  trade(p, "general", "sell", 50002, 1);
  claim(p);
  trade(p, "general", "sell", 50002, 10);
  grant(p, "测试", [[50006, 7]]);
  for (let i = 0; i < 7; i++) use(s, 50006);
  return settled(s);
}

function gatherScenario() {
  const s = start(), p = s.hero;
  at(s, "mine");
  grant(p, "测试", [[50003, 1], [50005, 1]]);
  use(s, 20001);
  gather(s, "mine");
  gather(s, "mine");
  use(s, 30003);
  advance(s, 24);
  gather(s, "mine");
  for (const key of Object.keys(sources)) {
    at(s, key);
    gather(s, key);
  }
  return settled(s);
}

function exchangeScenario() {
  const s = start(), p = s.hero;
  p.coins = 2003;
  p.bag.merit = 5;
  at(s, "bank");
  exchange(p, 0, 2);
  exchange(p, 1, 1);
  exchange(p, 2, 1);
  exchange(p, 2, 1);
  exchange(p, 3, 1);
  exchange(p, 4, 1);
  exchange(p, 5, 1);
  return settled(s);
}

function townScenario() {
  const s = start();
  act(s, "accept");
  act(s, "deliver", 2);
  for (const id of [9, 6, 10, 7, 11, 12]) act(s, "work", id);
  act(s, "work", 8);
  act(s, "build", 0);
  act(s, "build", 1);
  advance(s, 24 * 7);
  act(s, "accept");
  act(s, "deliver", 2);
  act(s, "feast");
  act(s, "sell");
  act(s, "buy");
  return settled(s);
}

function wardrobeScenario() {
  let s = start(), p = s.hero;
  p.coins = 3000;
  // 锦绣坊：买春衫与木簪并换装；采一次矿验证“采集产量 +1”。
  at(s, "silkShop");
  buyOutfit(s, 60002);
  equip(p, 60002);
  buyOutfit(s, 60012);
  equip(p, 60012);
  at(s, "mine");
  gather(s, "mine");
  // 回锦绣坊买丝绸、裁工匠围裳。
  at(s, "silkShop");
  trade(p, "silkShop", "buy", 30011, 2);
  craftOutfit(s, 60003);
  equip(p, 60003);
  // 铁匠铺：买靴、买料，做藤甲猎装与归雁战甲，穿上战靴。
  at(s, "smith");
  trade(p, "smith", "buy", 30002, 4);
  trade(p, "smith", "buy", 30003, 8);
  trade(p, "smith", "buy", 30004, 2);
  buyOutfit(s, 60022);
  equip(p, 60022);
  buyOutfit(s, 60023);
  craftOutfit(s, 60004);
  equip(p, 60004);
  craftOutfit(s, 60005);
  equip(p, 60005);
  // 回锦绣坊买归雁金冠，配齐归雁三件套（2 件攻击 +2、3 件气血 +20）。
  at(s, "silkShop");
  buyOutfit(s, 60013);
  equip(p, 60013);
  unequip(p, "feet");
  equip(p, 60023);
  return settled(s);
}

const scenarios = {
  story_kitchen: playStory("kitchen"),
  story_trade: playStory("trade"),
  bag_overflow: bagOverflow(),
  gather: gatherScenario(),
  exchange: exchangeScenario(),
  town: townScenario(),
  wardrobe: wardrobeScenario(),
};

const checks = {};
for (const [name, s] of Object.entries(scenarios)) {
  const p = s.hero;
  checks[name] = {
    rank: rank(p),
    inventory: inventory(p).map(([n]) => n),
    slots: slots(p.bag),
    room_20001: p.bag.goods[20001] ? room(p.bag, 20001) : null,
    income: income(s),
    cap: cap(s),
    power: powerOf(p),
    combat: combatStats(p),
    cost: cost(s, 0),
    solved: {
      join: solved("join", answers.join),
      herb: solved("herb", answers.herb),
      rubbing: solved("rubbing", answers.rubbing),
      canal: solved("canal", answers.canal),
      initial_canal: solved("canal", canals),
    },
  };
}

mkdirSync(path.dirname(out), { recursive: true });
// 主线文本也做逐字段对照：防止客户端 story.js 与服务端 journey.go 的文案漂移。
const story = {
  chapters,
  roles,
  steps: steps.map((s) => {
    const row = {
      id: s.id,
      chapter: s.chapter,
      title: s.title,
      goal: s.goal,
      at: s.at,
      pages: s.pages,
      action: s.action,
      fame: s.fame,
      reward: s.reward,
    };
    if (s.puzzle) row.puzzle = s.puzzle;
    if (s.choices)
      row.choices = s.choices.map(([key, label, desc]) => ({ key, label, desc }));
    return row;
  }),
  letters,
  recipes: Object.fromEntries(
    Object.entries(recipes).map(([k, v]) => [
      k,
      { hint: v.hint, tiles: v.tiles, answer: v.answer, error: v.error },
    ]),
  ),
  canals,
};

// 衣着定义也逐字段对照，避免两端 ID / 数值 / 获取途径 / 套装漂移（look 只属于客户端外观）。
const wardrobe = {
  slots: outfitSlots,
  initial: initialCloset,
  base: baseCombat,
  outfits: outfitList.map((o) => ({
    id: o.id,
    name: o.name,
    slot: o.slot,
    icon: o.icon,
    grade: o.grade,
    desc: o.desc,
    attack: o.stats.attack,
    defense: o.stats.defense,
    hp: o.stats.hp,
    agility: o.stats.agility,
    gather: o.stats.gather,
    repair: o.stats.repair,
    commission: o.stats.commission,
    sourceKind: o.source.kind,
    sourceShop: o.source.shop || "",
    price: o.source.price || 0,
    craftCash: o.source.cash || 0,
    craftItems: (o.source.items || []).map(([ID, N]) => ({ ID, N })),
    sourceText: o.source.text || "",
  })),
  sets: outfitSets,
};

writeFileSync(out, JSON.stringify({ source: "Client rules via test/game/parity_client.mjs", story, wardrobe, scenarios, checks }, null, 1) + "\n", "utf8");
console.log("wrote", out, "scenarios:", Object.keys(scenarios).join(", "));
