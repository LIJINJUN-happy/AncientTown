// 邻镇天色由同册存档的当前游戏时刻决定；每个游戏日再按镇名稳定掷一次雾天。
// 不再提供手动切换：玩家看到的是这一日、这一时辰该有的天色。

export const DAY_START = 6;
export const NIGHT_START = 18;
export const FOG_CHANCE = 30; // 每个游戏日约三成；镇名和日期决定，刷新页面不跳。

export function isNightHour(hour) {
  const h = ((Number(hour) % 24) + 24) % 24;
  return h < DAY_START || h >= NIGHT_START;
}

export function fogRoll(townId, day) {
  const text = `${townId}:${Math.floor(Number(day) || 0)}`;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 100;
}

export function chooseTownWeather(townId, hour, day = 0) {
  const night = isNightHour(hour);
  const foggy = fogRoll(townId, day) < FOG_CHANCE;
  if (townId === "qinglan") {
    if (night) return foggy ? "nightMist" : "night";
    return foggy ? "mist" : "clear";
  }
  if (townId === "linjiang") {
    if (night) return foggy ? "nightMist" : "night";
    return foggy ? "mist" : "day";
  }
  if (townId === "shigu") {
    // 盐埠的雾从河面起：白日是盐霜色的薄雾，入夜后雾里只剩风灯。
    if (night) return foggy ? "nightMist" : "night";
    return foggy ? "mist" : "day";
  }
  return night ? "night" : "day";
}

export function isNightWeather(id) {
  return id === "night" || id === "nightMist";
}

export function readTownClock(storage, slot, fallback = new Date()) {
  try {
    const key = slot === 2 ? "yunxi.save.v1.second" : "yunxi.save.v1";
    const data = JSON.parse(storage.getItem(key) || "null");
    if (Number.isFinite(data?.hour)) {
      return {
        hour: ((data.hour % 24) + 24) % 24,
        day: Number.isFinite(data.day) ? data.day : 0,
      };
    }
  } catch {
    // 无法读档时退回本机时间，只影响天色，不影响玩法。
  }
  return {
    hour: fallback.getHours() + fallback.getMinutes() / 60,
    day: Math.floor(fallback.getTime() / 86400000),
  };
}
