// 夜间访客：萤火虫、谷口蝙蝠与树上猫头鹰各有独立的偶发等待（现实秒），
// 只在夜间游戏时钟 18:00–06:00 推进；每次触发后重新抽，没有固定周期。
export const NIGHT_WILDLIFE_MEANS = Object.freeze({
  fireflies: 70,
  bats: 130,
  owl: 95,
});

export function isNightHour(hour) {
  if (!Number.isFinite(hour)) return false;
  const h = ((hour % 24) + 24) % 24;
  return h < 6 || h >= 18;
}

function exponentialWait(mean, random) {
  const u = Math.min(1 - Number.EPSILON, Math.max(Number.EPSILON, random()));
  return -Math.log(1 - u) * mean;
}

export function createNightSchedule(
  random = Math.random,
  means = NIGHT_WILDLIFE_MEANS,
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
      if (!(dt > 0) || !isNightHour(hour)) return [];
      const events = [];
      for (const name of names) {
        if (busy?.[name]) continue;
        waits[name] -= dt;
        if (waits[name] <= 0) {
          events.push(name);
          waits[name] = exponentialWait(means[name], random);
        }
      }
      return events;
    },
  };
}
