// 环境气泡（barks）：近处路过搭一句，远处偶尔有人自言自语。
// 调度器不依赖 DOM/Three，纯输入“当前可见的人 + 距离”就能测试；
// 视觉层只负责一个会淡入/跟随的 DOM 气泡。

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function createBarkDirector({
  speakers = [],
  random = Math.random,
  nearRadius = 3.4,
  nearCooldown = [22, 38],
  farRange = [5.5, 34],
  farCooldown = [40, 70],
  farGap = [9, 17],
  firstDelay = [2.4, 5],
  duration = [2.6, 3.8],
} = {}) {
  const linesById = new Map();
  for (const speaker of speakers) {
    const lines = (speaker.lines || []).filter(
      (line) => typeof line === "string" && line.trim(),
    );
    if (lines.length) linesById.set(speaker.id, lines);
  }
  const cooldownUntil = new Map();
  const lastLine = new Map(),
    remaining = new Map();
  const nearSeen = new Set();
  let active = null;
  let nextFarAt = null;
  let wasEnabled = false;
  let lastFarId = null;

  const between = ([lo, hi]) => lo + (hi - lo) * clamp01(random());

  function pickLine(id) {
    const lines = linesById.get(id);
    if (!lines || !lines.length) return null;
    if (lines.length === 1) return lines[0];

    let pool = remaining.get(id);
    if (!pool?.length) {
      pool = [...new Set(lines)];
      remaining.set(id, pool);
    }
    let i = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    if (pool[i] === lastLine.get(id)) i = (i + 1) % pool.length;
    const [line] = pool.splice(i, 1);
    lastLine.set(id, line);
    return line;
  }

  function speak(id, now, kind) {
    const text = pickLine(id);
    if (!text) return null;
    const length = between(duration);
    const cooldown =
      kind === "near" ? between(nearCooldown) : between(farCooldown);
    active = {
      id,
      text,
      kind,
      startedAt: now,
      until: now + length,
    };
    cooldownUntil.set(id, now + length + cooldown);
    if (kind === "far") lastFarId = id;
    return active;
  }

  function update(now, seen = new Map(), options = {}) {
    const {
      enabled = true,
      allowNear = true,
      allowFar = true,
      nearRadius: localNearRadius = nearRadius,
    } = options;
    if (!enabled) {
      // 打开菜单、人物卡或室内页时把手头气泡收起；回到街上再按新的一次来计时。
      active = null;
      wasEnabled = false;
      nearSeen.clear();
      return null;
    }
    if (!wasEnabled) {
      wasEnabled = true;
      nextFarAt = now + between(firstDelay);
    }

    const nearNow = new Set();
    for (const [id, distance] of seen) {
      if (
        linesById.has(id) &&
        Number.isFinite(distance) &&
        distance <= localNearRadius
      )
        nearNow.add(id);
    }
    const newlyNear = [];
    for (const id of nearNow) if (!nearSeen.has(id)) newlyNear.push(id);
    nearSeen.clear();
    for (const id of nearNow) nearSeen.add(id);

    if (active) {
      if (now < active.until) return active;
      active = null;
      nextFarAt = now + between(farGap);
    }

    // 先回应真正走近的人：刚进入近身范围、冷却已过、有台词的最近一位。
    if (allowNear && newlyNear.length) {
      newlyNear.sort((a, b) => seen.get(a) - seen.get(b));
      for (const id of newlyNear) {
        if ((cooldownUntil.get(id) ?? -Infinity) <= now) {
          const spoken = speak(id, now, "near");
          if (spoken) return spoken;
        }
      }
    }

    // 再等远处的偶发一句：只在当前画面内、距离合适的人里挑。
    if (allowFar && now >= nextFarAt) {
      const [lo, hi] = farRange;
      const candidates = [];
      for (const [id, distance] of seen) {
        if (!linesById.has(id) || !Number.isFinite(distance)) continue;
        if (distance < lo || distance > hi) continue;
        if (id === lastFarId) continue;
        if ((cooldownUntil.get(id) ?? -Infinity) > now) continue;
        candidates.push(id);
      }
      if (candidates.length) {
        const index = Math.min(
          candidates.length - 1,
          Math.floor(random() * candidates.length),
        );
        const spoken = speak(candidates[index], now, "far");
        if (spoken) return spoken;
      }
      // 人都被冷却/距离挡着时，稍后再看一眼，不把下一次推得很远。
      nextFarAt = now + 1.6;
    }
    return null;
  }

  return {
    update,
    get active() {
      return active;
    },
    /** 收起当前气泡，下次重新启用时按一轮新的停顿开始。 */
    clear() {
      active = null;
      wasEnabled = false;
      nearSeen.clear();
      nextFarAt = null;
    },
    /** 测试或重新进入房间时完全忘掉冷却。 */
    reset() {
      active = null;
      wasEnabled = false;
      nearSeen.clear();
      nextFarAt = null;
      lastFarId = null;
      cooldownUntil.clear();
      lastLine.clear();
      remaining.clear();
    },
  };
}

/**
 * 一个时刻只显示一个气泡的 DOM 图层。
 * 外层应放在场景容器内（town-page 的 #scene、室内 .house-interior、
 * 云溪的 #world），这样原有面板、菜单和室内页的层级/隐藏规则会自然接管它。
 */
export function createBarkLayer({ container } = {}) {
  if (typeof document === "undefined" || !container) {
    return {
      show() {},
      move() {},
      hide() {},
      get visible() {
        return false;
      },
    };
  }
  const host = document.createElement("div");
  host.className = "ambient-barks";
  host.setAttribute("aria-hidden", "true");
  host.dataset.ambientBarks = "";
  const bubble = document.createElement("div");
  bubble.className = "ambient-bark";
  bubble.hidden = true;
  host.append(bubble);
  container.append(host);

  let shownText = null;
  let shownSpeaker = null;
  let shownKind = null;

  function hide() {
    bubble.hidden = true;
    shownText = shownSpeaker = shownKind = null;
  }

  function show(text, { kind = "far", speaker = "" } = {}) {
    if (typeof text !== "string" || !text.trim()) {
      hide();
      return;
    }
    if (!bubble.hidden && shownText === text && shownSpeaker === speaker) {
      if (shownKind !== kind) {
        bubble.dataset.kind = kind;
        shownKind = kind;
      }
      return;
    }
    bubble.textContent = text;
    bubble.dataset.kind = kind;
    bubble.dataset.speaker = speaker;
    bubble.hidden = false;
    bubble.style.animation = "none";
    // 让同一气泡再次出现时从头淡入，但不动它的定位 transform。
    void bubble.offsetWidth;
    bubble.style.removeProperty("animation");
    shownText = text;
    shownSpeaker = speaker;
    shownKind = kind;
  }

  function move(x, y) {
    // 靠近屏幕边时把气泡整体拉回画面内，尾巴仍尽量指着人。
    const half = (bubble.offsetWidth || 0) / 2 + 10;
    const minX = Math.min(half, innerWidth / 2);
    const maxX = Math.max(minX, innerWidth - half);
    const cx = Math.max(minX, Math.min(maxX, x));
    bubble.style.transform = `translate(-50%, -100%) translate(${Math.round(cx)}px, ${Math.round(y)}px)`;
  }

  return {
    show,
    move,
    hide,
    get visible() {
      return !bubble.hidden;
    },
    get element() {
      return bubble;
    },
    get host() {
      return host;
    },
  };
}
