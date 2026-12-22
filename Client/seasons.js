// 云溪镇的日历与季节表现参数。
//
// 规则只用服务器/存档里的 day 与 hour，不读取现实世界的日期：
// 7 天一个季节，28 天一年，春 → 夏 → 秋 → 冬。
// 这里只输出无量纲的数值，场景与粒子由渲染层按这些数值绘制；
// 玩法结算仍由 town.income 的按日季节规则处理。
export const SECONDS_PER_GAME_HOUR = 75;
export const SECONDS_PER_GAME_DAY = SECONDS_PER_GAME_HOUR * 24;
export const DAYS_PER_SEASON = 7;
export const SEASONS = ["春", "夏", "秋", "冬"];
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;

const mod = (n, m) => ((n % m) + m) % m;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => t * t * (3 - 2 * t);

export function calendarAt(day, hour = 0) {
  const fixedDay = Number.isFinite(day) ? Math.floor(day) : 0;
  const fixedHour = Number.isFinite(hour) ? clamp(hour, 0, 23.999999) : 0;
  const dayOfYear = mod(fixedDay, DAYS_PER_YEAR);
  const seasonIndex = Math.floor(dayOfYear / DAYS_PER_SEASON);
  const phase = (dayOfYear + fixedHour / 24) / DAYS_PER_SEASON;
  return {
    year: Math.floor(fixedDay / DAYS_PER_YEAR) + 1,
    dayOfYear,
    seasonIndex,
    season: SEASONS[seasonIndex],
    dayOfSeason: mod(fixedDay, DAYS_PER_SEASON) + 1,
    seasonProgress: phase - seasonIndex,
    phase,
  };
}

// 一年内连续变化的场景强度，x 轴单位是“季”（0 春初，1 夏初，2 秋初，3 冬初，4 又回到春初）。
// 每个表首尾的值相近，保证跨年时不会跳变；区间内用 smoothstep 过渡。
const CANOPY = [
  [0, 0.82],
  [0.35, 0.91],
  [0.9, 1],
  [1.9, 1],
  [2.45, 0.93],
  [2.9, 0.82],
  [3.25, 0.8],
  [3.65, 0.86],
  [4, 0.82],
];
const SPRING = [
  [0, 0.72],
  [0.24, 1],
  [0.65, 0.64],
  [1.05, 0.12],
  [1.25, 0],
  [3.15, 0],
  [3.85, 0.3],
  [4, 0.72],
];
const AUTUMN = [
  [0, 0],
  [1.9, 0],
  [2.12, 0.2],
  [2.5, 0.72],
  [2.82, 1],
  [3.05, 0.45],
  [3.25, 0],
  [4, 0],
];
const LEAF_FALL = [
  [0, 0],
  [1.95, 0],
  [2.12, 0.15],
  [2.4, 0.52],
  [2.62, 0.8],
  [2.82, 0.95],
  [3.02, 0.52],
  [3.18, 0.15],
  [3.28, 0],
  [4, 0],
];
const SNOW_COVER = [
  [0, 0.22],
  [0.03, 0.17],
  [0.08, 0.06],
  [0.18, 0],
  [0.3, 0],
  [2.8, 0],
  [3.02, 0.42],
  [3.22, 0.86],
  [3.55, 0.96],
  [3.72, 1],
  [3.86, 0.95],
  [3.96, 0.86],
  [4, 0.22],
];
const SNOWFALL = [
  [0, 0.07],
  [0.035, 0.025],
  [0.065, 0],
  [2.9, 0],
  [3.02, 0.96],
  [3.18, 1],
  [3.48, 0.72],
  [3.72, 0.4],
  [3.88, 0.2],
  [3.97, 0.12],
  [4, 0.07],
];
const PETALS = [
  [0, 0],
  [0.16, 0.28],
  [0.38, 0.72],
  [0.68, 0.55],
  [0.94, 0.12],
  [1.1, 0],
  [4, 0],
];

function curve(points, x) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [right, b] = points[i];
    if (x <= right) {
      const [left, a] = points[i - 1];
      return a + (b - a) * smooth(clamp((x - left) / (right - left), 0, 1));
    }
  }
  return points[points.length - 1][1];
}

// 树木颜色的乘数（Three.js 工作在线性色域，所以高光允许大于 1）：
// 春嫩黄绿 → 夏浓绿 → 秋金橙暖色 → 冬冷青灰。乘到当前昼夜树色上。
const LEAF_TINT = [
  [0, [1.0, 1.06, 0.88]],
  [0.22, [1.09, 1.18, 0.78]],
  [0.65, [1.02, 1.12, 0.82]],
  [1.05, [0.78, 0.99, 0.7]],
  [1.5, [0.59, 0.88, 0.54]],
  [1.92, [0.7, 0.92, 0.58]],
  [2.22, [1.65, 0.97, 0.5]],
  [2.52, [2.45, 0.87, 0.29]],
  [2.8, [2.8, 0.76, 0.22]],
  [3.0, [1.4, 0.66, 0.35]],
  [3.14, [0.54, 0.65, 0.86]],
  [3.36, [0.48, 0.63, 0.88]],
  [3.8, [0.62, 0.79, 0.92]],
  [4, [1.0, 1.06, 0.88]],
];

function leafTint(x) {
  for (let i = 1; i < LEAF_TINT.length; i++) {
    const [right, b] = LEAF_TINT[i];
    if (x <= right) {
      const [left, a] = LEAF_TINT[i - 1];
      const t = smooth(clamp((x - left) / (right - left), 0, 1));
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
    }
  }
  return LEAF_TINT[LEAF_TINT.length - 1][1];
}

// 原场景里的粉色花树是单独的一类：它们不跟着绿叶变深绿，而是春盛、夏淡、
// 秋转暖橙、冬成雪中淡梅。否则“粉 × 绿”只会变成浑浊的棕色。
const BLOSSOM_TINT = [
  [0, [1.0, 1.0, 1.0]],
  [0.3, [1.12, 1.04, 1.03]],
  [0.8, [1.05, 0.98, 0.97]],
  [1.05, [1.0, 0.94, 0.92]],
  [1.5, [0.95, 0.88, 0.86]],
  [1.92, [0.96, 0.9, 0.85]],
  [2.22, [1.35, 0.95, 0.62]],
  [2.55, [1.8, 0.9, 0.45]],
  [2.8, [2.0, 0.82, 0.38]],
  [3.0, [1.15, 0.75, 0.55]],
  [3.14, [0.58, 0.63, 0.84]],
  [3.36, [0.6, 0.67, 0.9]],
  [3.85, [0.8, 0.88, 0.96]],
  [4, [1.0, 1.0, 1.0]],
];

function blossomTint(x) {
  for (let i = 1; i < BLOSSOM_TINT.length; i++) {
    const [right, b] = BLOSSOM_TINT[i];
    if (x <= right) {
      const [left, a] = BLOSSOM_TINT[i - 1];
      const t = smooth(clamp((x - left) / (right - left), 0, 1));
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
    }
  }
  return BLOSSOM_TINT[BLOSSOM_TINT.length - 1][1];
}

// 当前帧的场景参数，全部在 0..1（LEAF_TINT 是线性颜色乘数）：
// canopy 树冠舒展程度；spring 春意；autumn 秋色；leaves 落叶密度；
// snow 地面积雪/冷色气氛；snowfall 降雪强度；petals 春花飘落密度。
export function seasonLook(day, hour = 0) {
  const calendar = calendarAt(day, hour);
  const x = calendar.phase;
  return {
    ...calendar,
    canopy: curve(CANOPY, x),
    spring: curve(SPRING, x),
    autumn: curve(AUTUMN, x),
    leaves: curve(LEAF_FALL, x),
    snow: curve(SNOW_COVER, x),
    snowfall: curve(SNOWFALL, x),
    petals: curve(PETALS, x),
    tint: leafTint(x),
    blossomTint: blossomTint(x),
  };
}
