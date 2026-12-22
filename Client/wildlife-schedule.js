// 天空偶现：等待时间抽取自指数分布，没有固定周期。
// mean 的单位是“白天活跃的现实秒”，只在 06:00–18:00 的游戏时钟内推进。
export const WILDLIFE_MEANS = Object.freeze({
  birds: 36,
  geese: 150,
  eagle: 300,
});

export function exponentialWait(mean, random = Math.random) {
  const u = Math.min(1 - Number.EPSILON, Math.max(Number.EPSILON, random()));
  return -Math.log(1 - u) * mean;
}

export function isDaylightHour(hour) {
  return Number.isFinite(hour) && hour >= 6 && hour < 18;
}

/**
 * 三类天空访客各有独立的偶发等待。等待值到点才触发，之后重新抽一个随机等待；
 * 某类正在飞时跳过它（busy），所以不会连发，也没有“第几秒固定刷新”。
 */
export function createWildlifeSchedule(
  random = Math.random,
  means = WILDLIFE_MEANS,
) {
  const names = Object.keys(means);
  const waits = Object.fromEntries(
    names.map((name) => [name, exponentialWait(means[name], random)]),
  );
  return {
    pending() {
      return { ...waits };
    },
    update(dt, hour, busy = null) {
      if (!(dt > 0) || !isDaylightHour(hour)) return [];
      const events = [];
      for (const name of names) {
        if (busy?.[name]) continue;
        waits[name] -= dt;
        if (waits[name] <= 0) {
          events.push(name);
          // 重新抽取：可能是几秒，也可能很久，间隔不是常数。
          waits[name] = exponentialWait(means[name], random);
        }
      }
      return events;
    },
  };
}
