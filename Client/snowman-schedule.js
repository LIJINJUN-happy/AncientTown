// 冬天雪人的日期表：每个冬天抽 1–2 个「雪人日」，到那天在 3 或 4 个候选点
// 随机立起雪人。是否正在下雪/有没有积雪由 snowmanPlan(look, sites) 检查；
// 按年份 + 冬季 + 日做确定性伪随机，读档/刷新不重抽，也不写存档。
// 与 rain-schedule 一样不调用 Math.random、不调用 models.rand。

const DAYS = 7;

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mixSeed(year, dayOfSeason = 0, salt = 0) {
  let h =
    Math.imul((year | 0) + 0x5a17, 0x9e3779b1) ^
    Math.imul(dayOfSeason + 1, 0x85ebca6b) ^
    Math.imul(salt + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** 某个年份冬天的雪人日（1–7，每冬 1–2 天）及每次的雪人数（3 或 4）。 */
export function snowmanDaysForYear(year) {
  if (!Number.isFinite(year)) return [];
  const random = generator(mixSeed(year));
  const count = 1 + Math.floor(random() * 2);
  const days = shuffle(
    Array.from({ length: DAYS }, (_, i) => i + 1),
    random,
  );
  return days
    .slice(0, count)
    .sort((a, b) => a - b)
    .map((dayOfSeason) => ({
      dayOfSeason,
      count: 3 + Math.floor(random() * 2),
    }));
}

/**
 * 当前是否有雪人；有则返回 { count, sites }，sites 是 siteCount 个候选点的索引。
 * 只有冬季、有积雪（look.snow ≥ 0.45）且正在下雪（look.snowfall ≥ 0.08）才出现。
 */
export function snowmanPlan(look, siteCount = 0) {
  if (
    !look ||
    look.seasonIndex !== 3 ||
    !Number.isFinite(look.year) ||
    !Number.isFinite(look.dayOfSeason) ||
    !(look.snow >= 0.45) ||
    !(look.snowfall >= 0.08)
  )
    return null;
  const chosen = snowmanDaysForYear(look.year).find(
    (d) => d.dayOfSeason === look.dayOfSeason,
  );
  if (!chosen) return null;
  const available = Math.max(0, Math.floor(siteCount));
  const count = Math.min(chosen.count, available);
  if (count <= 0) return { count: 0, sites: [] };
  const random = generator(mixSeed(look.year, look.dayOfSeason, 1));
  const sites = shuffle(
    Array.from({ length: available }, (_, i) => i),
    random,
  ).slice(0, count);
  return { count, sites };
}
