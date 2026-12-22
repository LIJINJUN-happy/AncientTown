// 春雨与夏雨的日期表：按「年份 + 季节」做确定性的伪随机抽取。
// 春季必有 1–2 个细雨日；夏季必有 1–2 个雨日，每个雨日随机为小雨或大雨。
// 不调用 Math.random，也不写存档：同年同季读档/刷新后雨日不变，下一年重新变化。
// 秋季、冬季永远无雨。

export const RAIN_KINDS = Object.freeze({
  drizzle: { kind: "drizzle", amount: 0.42, label: "细雨" },
  light: { kind: "light", amount: 0.55, label: "小雨" },
  heavy: { kind: "heavy", amount: 0.9, label: "大雨" },
});
export const DRY = Object.freeze({ kind: "dry", amount: 0, label: "无雨" });

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seasonSeed(year, seasonIndex) {
  let h =
    Math.imul((year | 0) + 0x9e37, 0x85ebca6b) ^
    Math.imul(seasonIndex + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 返回某个季节的雨日（dayOfSeason 为 1–7）：春=细雨，夏=小雨或大雨。 */
export function rainDaysForYear(year, seasonIndex) {
  if (seasonIndex !== 0 && seasonIndex !== 1) return [];
  const random = generator(seasonSeed(year, seasonIndex));
  const count = 1 + Math.floor(random() * 2); // 1 或 2 天
  const days = [1, 2, 3, 4, 5, 6, 7];
  for (let i = days.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [days[i], days[j]] = [days[j], days[i]];
  }
  return days
    .slice(0, count)
    .sort((a, b) => a - b)
    .map((dayOfSeason) => ({
      dayOfSeason,
      kind: seasonIndex === 0 ? "drizzle" : random() < 0.42 ? "heavy" : "light",
    }));
}

/**
 * 当前天气。look 需带 seasonLook() 的 year / seasonIndex / dayOfSeason。
 * override 只为验收（?rain=drizzle|light|heavy）；正常游玩传 null。
 */
export function rainAt(look, override = null) {
  if (override && Object.hasOwn(RAIN_KINDS, override))
    return { ...RAIN_KINDS[override] };
  if (
    !look ||
    !Number.isFinite(look.year) ||
    !Number.isFinite(look.dayOfSeason)
  )
    return { ...DRY };
  const hit = rainDaysForYear(look.year, look.seasonIndex).find(
    (d) => d.dayOfSeason === look.dayOfSeason,
  );
  return hit ? { ...RAIN_KINDS[hit.kind] } : { ...DRY };
}

/**
 * 这场雨已经下了多少游戏小时：雨日从 00:00 开始下；若前一天也在连续下雨，
 * 就连同前几天的 24 小时一起累计（久雨的水洼会更大，不会到午夜重置）。
 * 非雨日返回 0；强制雨量覆盖时按 `clockHour` 从午夜累计。
 */
export function rainAgeHours(look, clockHour, override = null) {
  const hour = Number.isFinite(clockHour)
    ? Math.max(0, Math.min(24, clockHour))
    : 0;
  if (override && Object.hasOwn(RAIN_KINDS, override)) return hour;
  if (!look || rainAt(look).kind === "dry") return 0;
  let year = look.year;
  let seasonIndex = look.seasonIndex;
  let day = look.dayOfSeason;
  let previous = 0;
  while (previous < 10) {
    day -= 1;
    if (day < 1) {
      seasonIndex -= 1;
      if (seasonIndex < 0) {
        seasonIndex = 3;
        year -= 1;
      }
      day = 7;
    }
    if (!rainDaysForYear(year, seasonIndex).some((d) => d.dayOfSeason === day))
      break;
    previous++;
  }
  return previous * 24 + hour;
}
