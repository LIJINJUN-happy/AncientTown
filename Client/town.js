import { grant } from "./inventory/economy.js";
import { outfitStats } from "./inventory/wardrobe.js";
import { districts, districtAt, output } from "./districts.js";
import { createJourney, restoreJourney, finished } from "./journey.js";
import { DAYS_PER_SEASON, DAYS_PER_YEAR, SEASONS } from "./seasons.js";
export const sites = [
  "稻香田",
  "临水坊",
  "听松院",
  "望江塔",
  "柳溪渡",
  "杏花里",
  ...districts.map((d) => d.name),
];
export const folk = [
  ["沈禾", "农人", "与陆舟约好，秋收后一起运新米。"],
  ["杜芸", "掌柜", "常向苏砚求字，挂在铺前。"],
  ["顾青", "木匠", "正为妹妹顾棠做一架花车。"],
  ["苏砚", "塾师", "每逢初一，来塔下教孩子认字。"],
  ["陆舟", "船夫", "替沈禾捎来上游的稻种。"],
  ["顾棠", "医师", "常与哥哥顾青上山采药。"],
];
export const effects = [
  "每日多收 6 石粮",
  "每日多得 5 文钱",
  "每日多采 3 捆木",
  "每日多得 1 点民心",
  "每日多得 4 文钱",
  "可再安置 6 人",
];
export const jobs = [
  [
    "春水修渠",
    "沈禾请木匠引溪水入田，想赶在插秧前把水渠修好。",
    2,
    "wood",
    12,
    "稻田永久增产 4 石／日",
  ],
  [
    "江上书船",
    "苏砚想把旧书送去对岸，船夫只求备足沿途的口粮。",
    4,
    "rice",
    24,
    "渡口每日多得 4 文钱",
  ],
  [
    "杏林义诊",
    "顾棠愿为过路人施药，请镇上帮忙置办药材。",
    5,
    "cash",
    35,
    "民心增加 12 点，迁入 2 人（受住所限制）",
  ],
];
export const units = {
  herbs: "药材",
  ore: "铁矿",
  tea: "茶叶",
  mood: "民心",
  wood: "木材",
  rice: "粮食",
  cash: "铜钱",
};
export function start() {
  return {
    hero: createJourney(),
    // 新档先在靖王府序章中开场；旧档没有这个字段，见 restore() 的迁移，
    // 不会把已经在云溪玩了很久的玩家重新送进序章。
    prologueSeen: false,
    day: 0,
    hour: 9,
    pop: 28,
    cash: 320,
    rice: 186,
    wood: 96,
    mood: 86,
    herbs: 0,
    ore: 0,
    tea: 0,
    used: {},
    levels: sites.map(() => 1),
    job: 0,
    stage: 0,
    due: 5,
    done: 0,
    history: ["卯时 · 柳溪渡迎来第一艘客船", "辰时 · 沈禾捎来修渠的口信"],
  };
}
export function restore(data) {
  if (
    !Array.isArray(data?.levels) ||
    data.levels.length < 6 ||
    !Array.isArray(data.history) ||
    !Number.isFinite(data.hour)
  )
    return start();
  const s = { ...start(), ...data };
  if (!Object.hasOwn(data, "prologueSeen")) s.prologueSeen = true;
  s.hero = restoreJourney(data.hero);
  s.levels = sites.map((_, i) => data.levels[i] ?? 1);
  return s;
}
export function date(s) {
  return [
    Math.floor(s.day / DAYS_PER_YEAR) + 1,
    SEASONS[Math.floor(s.day / DAYS_PER_SEASON) % SEASONS.length],
    (s.day % DAYS_PER_SEASON) + 1,
    "子丑寅卯辰巳午未申酉戌亥"[Math.floor((s.hour + 1) / 2) % 12],
  ];
}
export const cap = (s) =>
  28 + 6 * s.levels[5] + (finished(s.hero, "open") ? 3 : 0);
export function income(s) {
  const [field, shop, forest, tower, pier] = s.levels;
  const market = finished(s.hero, "open") && s.hero.route;
  return {
    cash:
      5 * shop +
      4 * pier +
      (s.done & 2 ? 4 : 0) +
      (finished(s.hero, "repair") ? 3 : 0) +
      (market === "trade" ? 9 : 0),
    wood: 3 * forest,
    rice:
      [25, 30, 44, 9][Math.floor(s.day / 7) % 4] +
      6 * (field - 1) +
      (finished(s.hero, "water") ? 6 : 0) +
      (market === "kitchen" ? 3 : 0) +
      (s.done & 1 ? 4 : 0) -
      s.pop,
    mood: tower - 1,
  };
}
export function cost(s, i) {
  const base = s.levels[i] * (s.hero.fame >= 35 ? 45 : 50);
  const discount = outfitStats(s.hero).repair;
  return {
    cash: Math.max(1, Math.floor((base * (100 - discount)) / 100)),
    wood: s.levels[i] * 16,
  };
}
export const prices = (s) => ({
  rice: s.hero.fame >= 100 ? 20 : 24,
  feast: s.hero.fame >= 150 ? 9 : 15,
});
export function record(s, msg) {
  s.history.push(date(s)[3] + "时 · " + msg);
  s.history = s.history.slice(-40);
}
function next(s) {
  s.stage = 0;
  s.job = (s.job + 1) % jobs.length;
  s.due = s.day + 5;
}
function mood(s, n) {
  s.mood = Math.max(0, Math.min(100, s.mood + n));
}
export function advance(s, hours) {
  s.hour += hours;
  while (s.hour >= 24) {
    s.hour -= 24;
    const inc = income(s);
    s.day++;
    s.cash += inc.cash;
    s.wood += inc.wood;
    s.rice += inc.rice;
    const hungry = s.rice < 0;
    s.rice = Math.max(0, s.rice);
    mood(s, hungry ? -10 : inc.mood + 1);
    let msg = "入账 " + inc.cash + " 文，粮食净变动 " + inc.rice + " 石";
    if (hungry) {
      msg = "余粮不足，民心下降 10 点";
      if (s.mood < 50) s.pop = Math.max(6, s.pop - 1);
    } else if (s.mood >= 80 && s.day % 3 === 0 && s.pop < cap(s)) {
      s.pop++;
      msg += "，新迁入 1 人";
    }
    record(s, msg);
    if (s.day >= s.due) {
      record(s, jobs[s.job][0] + " 逾期，乡民另寻他法");
      next(s);
    }
  }
}
export function act(s, action, i) {
  let msg;
  let bill = {};
  let apply;
  const [title, , target, key, n] = jobs[s.job];
  if (action === "work" && districtAt(i)) {
    const place = districtAt(i);
    if (s.used[i] === s.day) return "今日已办理，明日再来";
    const gain = output(s, i);
    if (gain.mood && s.mood === 100) return "民心已满";
    bill = place.cost || {};
    apply = () => {
      for (const [key, n] of Object.entries(gain)) {
        if (key === "mood") mood(s, n);
        else s[key] += n;
      }
      s.used[i] = s.day;
    };
    const [type] = Object.keys(gain);
    msg =
      place.action +
      "，" +
      units[type] +
      " +" +
      (type === "mood" ? Math.min(100 - s.mood, gain[type]) : gain[type]);
  } else if (action === "build" && sites[i] && s.levels[i] < 4) {
    bill = cost(s, i);
    apply = () => s.levels[i]++;
    msg = sites[i] + " 修缮完工";
  } else if (action === "buy") {
    bill.cash = prices(s).rice;
    apply = () => (s.rice += 20);
    msg = "购入 20 石米";
  } else if (action === "sell") {
    bill.rice = 20;
    apply = () => (s.cash += 16);
    msg = "售米得 16 文";
  } else if (action === "feast" && s.mood < 100) {
    bill.rice = prices(s).feast;
    apply = () => mood(s, 8);
    msg = "摆下百家宴，民心回暖";
  } else if (action === "accept" && !s.stage) {
    apply = () => (s.stage = 1);
    msg = "接下委托「" + title + "」";
  } else if (action === "deliver" && s.stage && i === target) {
    bill[key] = n;
    apply = () => {
      if (s.job === 2) {
        mood(s, 12);
        s.pop = Math.min(cap(s), s.pop + 2);
      } else if (s.done & (1 << s.job)) s.cash += 40;
      s.done |= 1 << s.job;
      msg = grant(
        s.hero,
        msg,
        [[[30001, 20006, 20008][s.job], 2]],
        5,
        8 + outfitStats(s.hero).commission,
      );
      next(s);
    };
    msg = "办成「" + title + "」";
  } else return "当前无法办理";
  for (const k in bill) if (s[k] < bill[k]) return units[k] + "不足";
  for (const k in bill) s[k] -= bill[k];
  apply();
  record(s, msg);
  return msg;
}
