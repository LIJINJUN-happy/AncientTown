import { backpack } from "./ui/backpack.js";
import "./ui/backpack.css";
import { createInteriorPage, hasInterior, INTERIORS } from "./interior.js";
import "./interior.css";
import { PROLOGUE, finishPrologue, needsPrologue } from "./prologue.js";
import "./prologue.css";
import "./barks.css";
import { districtAt, output } from "./districts.js";
import { world } from "./world.js";
import { traveller } from "./villagers.js";
import { adventure } from "./adventure.js";
import { growth } from "./journey.js";
import { places } from "./story.js";
import { exploreGroups, explorePlaces } from "./worldmap.js";
import { otherTowns, withSlot } from "./othertowns.js";
import { volumeCompleted } from "./volume-story.js";
import { levelName } from "./upgrades.js";
import { SECONDS_PER_GAME_HOUR } from "./seasons.js";
import {
  start,
  restore,
  date,
  advance,
  act,
  sites,
  folk,
  jobs,
  effects,
  units,
  cap,
  income,
  cost,
  prices,
} from "./town.js";
import {
  createIcons,
  Landmark,
  Users,
  Coins,
  Wheat,
  BookOpen,
  ScrollText,
  Store,
  Sun,
  Moon,
  Crosshair,
  Plus,
  Minus,
  Pause,
  Play,
  X,
  Eye,
  CircleHelp,
  HandHeart,
  ChevronRight,
  Mountain,
  Backpack,
  Footprints,
  Map,
} from "lucide";
const icons = {
  Backpack,
  Footprints,
  Map,
  Landmark,
  Users,
  Coins,
  Wheat,
  BookOpen,
  ScrollText,
  Store,
  Sun,
  Moon,
  Crosshair,
  Plus,
  Minus,
  Pause,
  Play,
  X,
  Eye,
  CircleHelp,
  HandHeart,
  ChevronRight,
  Mountain,
};
const query = new URLSearchParams(location.search);
const second = query.get("slot") === "2";
const previewDays = { spring: 2, summer: 10, autumn: 17, winter: 22 };
const seasonPreview = (() => {
  const name = query.get("preview");
  if (!Object.hasOwn(previewDays, name)) return null;
  const day = Number(query.get("day")),
    hour = Number(query.get("hour"));
  return {
    season: name,
    day: query.has("day") && Number.isFinite(day) ? day : previewDays[name],
    hour: query.has("hour") && Number.isFinite(hour) ? hour : 12,
  };
})();
const key = second ? "yunxi.save.v1.second" : "yunxi.save.v1",
  q = (x) => document.querySelector(x),
  panel = q("aside"),
  toast = q("output");
let watching = -1;
let insideId = null;
let playing = true,
  dirty = false,
  checkpoint = 0;
let s = start(),
  speed = 1,
  clockStarted = false,
  tab = "",
  idx = 0,
  timer,
  elapsed = 0,
  revision = "",
  storage = true;
try {
  const data = JSON.parse(localStorage.getItem(key));
  s = restore(data);
} catch {
  storage = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    dirty = false;
  } catch {
    storage = false;
  }
}
function notify(msg) {
  clearTimeout(timer);
  toast.textContent = msg;
  toast.classList.toggle("earned-items", msg.includes("旧札 "));
  toast.hidden = false;
  timer = setTimeout(
    () => (toast.hidden = true),
    toast.classList.contains("earned-items") ? 4300 : 2600,
  );
}
const icon = (name) => `<i data-lucide='${name}'></i>`;
const btn = (cmd, label, symbol = "", cls = "") =>
  `<button class='${cls}' data-action='${cmd}'>${symbol ? icon(symbol) : ""}${label}</button>`;
const tool = (cmd, label, symbol) =>
  `<button data-action='${cmd}' title='${label}' aria-label='${label}'>${icon(symbol)}</button>`;
const LEGACY_SHOP_IDS = [
  "pharmacy",
  "smith",
  "grainShop",
  "teahouse",
  "silkShop",
  "general",
];
const YUNXI_NEW_INTERIORS = Object.values(INTERIORS).filter(
  (room) => !LEGACY_SHOP_IDS.includes(room.id),
);
const signed = (x) => (x > 0 ? "+" + x : x);
function render() {
  document.body.classList.toggle("playing", playing);
  q("#interact").hidden = true;
  const clockDay = seasonPreview?.day ?? s.day;
  const clockHour = seasonPreview?.hour ?? s.hour;
  const [year, season, day, period] = date({ day: clockDay, hour: clockHour });
  const night = clockHour < 6 || clockHour >= 18;
  const [, , where] = jobs[s.job];
  q("#hud").innerHTML =
    watching >= 0
      ? portraitHud()
      : `<header><button class='paper brand' data-action='town'><span class='seal'>${icon("Mountain")}</span><span><b>云溪镇</b><small>${year} 年 · ${season}月初${"一二三四五六七"[day - 1]}</small></span></button>
<div class='paper tools'>${tool("eye", "显示或隐藏地标", "Eye")}${tool("help", "玩法说明", "CircleHelp")}</div></header>
${book.hud(playing)}
<div class='paper zoom'>${tool("in", "放大", "Plus")}${tool("reset", "回到全景", "Crosshair")}${tool("out", "缩小", "Minus")}</div>
<footer><div class='paper time'>${icon(night ? "Moon" : "Sun")}<b>${period}时</b>${tool("pause", speed ? "暂停" : "继续", speed ? "Pause" : "Play")}${[1, 2, 5].map((v) => btn("speed:" + v, v + "×", "", speed === v ? "active" : "")).join("")}</div>
<nav class='paper'>${[
          ["town", "镇务", "Landmark"],
          ["folk", "百姓", "Users"],
          ["market", "市集", "Store"],
          ["houses", "入屋", "Store"],
          ["job", "委托", "ScrollText"],
          ["log", "镇志", "BookOpen"],
        ]
          .map(([cmd, label, symbol]) =>
            btn(cmd, label, symbol, tab === cmd ? "active" : ""),
          )
          .join("")}</nav></footer>`;
  renderPanel();
  createIcons({ icons });
  document
    .querySelectorAll(".place")
    .forEach((el, i) =>
      el.classList.toggle("target", !!s.stage && i === where),
    );
}
function renderPanel() {
  panel.hidden = !tab || tab === "bag";
  if (!tab || tab === "bag") return;
  let content = "",
    heading = "";
  const [title, story, where, k, n, reward] = jobs[s.job],
    inc = income(s);
  const link = (i, text) =>
    btn("site:" + i, text + icon("ChevronRight"), "", "row");
  const stock = Object.keys(units)
    .map((k) => units[k] + " " + s[k] + (k === "mood" ? "%" : ""))
    .join("　");
  const describe = (obj) =>
    Object.entries(obj)
      .map(([k, n]) => n + " " + units[k])
      .join("、");
  if (tab === "friends" || tab === "story")
    [heading, content] = book.section(tab);
  if (tab === "atlas") {
    heading = "云溪舆图";
    content =
      "<p>点选地标切换到全景查看镇务，诗落凝会在原处等你。按 Tab 回到人物。</p>" +
      ["西市", "东市", "北岭", "南岸", "镇中"]
        .map(
          (area) =>
            "<h3>" +
            area +
            '</h3><div class="places">' +
            sites
              .map((name, i) =>
                (districtAt(i)?.area ?? "镇中") === area
                  ? btn(
                      "site:" + i,
                      name,
                      "",
                      s.used[i] === s.day ? "visited" : "",
                    )
                  : "",
              )
              .join("") +
            "</div>",
        )
        .join("") +
      "<h3>翻页远行 · 邻镇</h3><p>青岚、临江与石鼓各自是一张独立的页面与场景，不和云溪拼在同一张地图里。点开下面的镇名即加载新页面；也可用页面左上角直接回云溪或换去另一镇。</p><div class='town-gateways'>" +
      otherTowns
        // 石鼓有自己的卷四解锁入口（带 lock 文案），下面单独渲染。
        .filter((t) => t.id !== "shigu")
        .map(
          (t) =>
            `<a class="town-link" href="${withSlot("./" + t.file, second ? 2 : 1)}"><span class="town-seal">${t.seal}</span><span><b>${t.name}</b><small>${t.subtitle}</small></span><i>${t.highlights[0]} · 换页前往 →</i></a>`,
        )
        .join("") +
      `<a class="town-link town-link-shigu${volumeCompleted(s.hero, "qinglan") ? "" : " is-locked"}" href="${withSlot("./shigu.html?story=1", second ? 2 : 1)}"><span class="town-seal">鼓</span><span><b>石鼓镇</b><small>卷四 · 石鼓回声</small></span><i>${volumeCompleted(s.hero, "qinglan") ? "沙丘盐盆 · 前往卷四 →" : "完成卷三《青岚山骨》后开启 · 先看盐盆 →"}</i></a>` +
      `<a class="town-link${volumeCompleted(s.hero, "shigu") ? "" : " is-locked"}" href="${withSlot("./jingcheng.html", second ? 2 : 1)}"><span class="town-seal">灯</span><span><b>京城</b><small>卷五 · 金殿灯书</small></span><i>${volumeCompleted(s.hero, "shigu") ? "奉诏入京 →" : "先逛京城 · 石鼓完卷后开启卷五"}</i></a>` +
      "</div>" +
      exploreGroups
        .map(
          (group) =>
            "<h3>" +
            group.area +
            '</h3><div class="places">' +
            group.ids
              .map((id) => btn("approach:" + id, explorePlaces[id].name))
              .join("") +
            "</div>",
        )
        .join("");
  }
  if (tab === "town") {
    heading = "镇务总览";
    content = `<h3>${growth(s.hero)}</h3><p>${book.benefits(s.hero)}</p><p>已安居 ${s.pop} 人，尚可容纳 ${cap(s) - s.pop} 人。选择一处地点查看修缮收益。</p><p>${stock}</p>${sites.map((a, i) => link(i, a + "　" + s.levels[i] + " 级")).join("")}`;
  }
  if (tab === "folk") {
    heading = "乡民名册";
    content =
      "<p>镇上共有 " +
      s.pop +
      " 人。点选主事近看人物，也可直接点击街上的行人。</p>" +
      folk
        .map(
          ([a, b, c], i) =>
            btn(
              "visit:" + i,
              a + " · " + b + "　近看" + icon("ChevronRight"),
              "",
              "row",
            ) +
            "<p>" +
            c +
            "</p>",
        )
        .join("");
  }
  if (tab === "market") {
    heading = "市集账房";
    content = `<h3>仓储</h3><p>${stock}</p><h3>每日净收支</h3><p>铜钱 ${signed(inc.cash)}　木材 ${signed(inc.wood)}　粮食 ${signed(inc.rice)}</p><p>每日收粮 ${inc.rice + s.pop} 石，每人吃 1 石。冬季减产，宜趁秋收备粮。${s.rice + inc.rice < 0 ? "明日将缺粮！" : ""}</p>${btn("buy", `买米 20 石 · 付 ${prices(s).rice} 文`, "Wheat", "primary")}${btn("sell", "卖米 20 石 · 得 16 文", "Coins", "row")}${btn("feast", `百家宴 · 耗粮 ${prices(s).feast} 石，民心 +8`, "HandHeart", "row")}`;
  }
  if (tab === "site") {
    heading = sites[idx];
    const bill = cost(s, idx);
    const d = districtAt(idx);
    const intro = d
      ? `<h3>${d.area} · 每日一次</h3><p>${d.description}</p><p>${stock}</p><p>${d.cost ? "耗费 " + describe(d.cost) + "，" : ""}获得 ${describe(output(s, idx))}</p>${s.used[idx] === s.day ? '<p class="done">今日已办 · 明日再来</p>' : btn("work", d.action, "HandHeart", "primary")}${d.link ? link(d.link, "前往" + sites[d.link]) : ""}`
      : `<h3>${folk[idx][0]} · ${folk[idx][1]}</h3><p>${folk[idx][2]}</p>`;
    const effect = d
      ? "每次多得 " + d.bonus + " " + units[Object.keys(d.gain)[0]]
      : effects[idx];
    content = `${intro}${s.stage && where === idx ? btn("deliver", "交付 " + n + " " + units[k] + " · " + title, "ScrollText", "primary") : ""}<h3>当前 ${s.levels[idx]} 级 · ${levelName(idx, s.levels[idx])}</h3>${s.levels[idx] < 4 ? `<p>升一级，${effect}。</p>${btn("build", `修缮 · ${bill.cash} 文钱、${bill.wood} 木材`, "Landmark", "primary")}` : "已修至最高级"}${btn("town", "查看其他地点", "", "row")}`;
  }
  if (tab === "job") {
    heading = "乡里委托";
    content = `<h3>${title} · 余 ${s.due - s.day} 日</h3><p>${story}</p><p>送至${sites[where]}　${units[k]} ${s[k]} / ${n}</p><p>回报 · ${s.job !== 2 && s.done & (1 << s.job) ? "铜钱 40 文" : reward}</p><p>另得 8 文私钱、5 点威望和两件物品。</p>${s.stage ? btn("site:" + where, "前往" + sites[where], "ChevronRight", "primary") : btn("accept", "接下委托", "ScrollText", "primary")}`;
  }
  if (tab === "log") {
    heading = "云溪镇志";
    content = s.history
      .slice()
      .reverse()
      .map(
        (x) =>
          "<p>" + x.replaceAll("&", "&amp;").replaceAll("<", "&lt;") + "</p>",
      )
      .join("");
  }
  if (tab === "houses") {
    heading = "云溪新去处";
    content =
      `<a class="waterfall-banner" href="${withSlot("./waterfall.html", second ? 2 : 1)}"><span class="waterfall-stamp">瀑</span><span><small>云溪南界 · 独立观景</small><b>望川瀑 · 临潭观瀑 →</b><em>高山悬瀑　飞流直下　深潭水雾</em></span></a>` +
      "<p>点选去处，诗落凝会先走到门口；到了门前再按 E 或点「入屋」进入。点人物名牌交谈。</p>" +
      YUNXI_NEW_INTERIORS.map((room) =>
        btn(
          "enter-house:" + room.id,
          `<span class="seal" style="background:${room.accent || "var(--green)"}">${room.seal}</span>
         <span><b>${room.name}</b><small>${room.keeper} · ${room.subtitle}</small></span>${icon("ChevronRight")}`,
          "",
          "row room-entry",
        ),
      ).join("");
  }
  if (tab === "help") {
    heading = "游镇指南";
    content = `<h3>扮演昭宁郡主诗落凝</h3><p>WASD 或方向键移动，Shift 奔跑。单击地面行走，双击同一位置奔跑，点引路或人名自动走近，按 E 或点击下方提示交互。拖动旋转，滚轮缩放。</p><p>J 主线手记　B 行囊、商铺与采集　M 舆图　Tab 切换全景　Esc 退出对话或面板。主线不限时，阅读时暂停结算。</p><h3>全景经营</h3><p>全景下方向键移动镜头，点击行人可近看。点地标采集、修缮或交付限时委托。主线材料随身携带，与镇库分开。</p><h3>时序</h3><p>接下首个任务或操作时间按钮后开始计时，常速三十分钟一日，七日一季。缺粮损民心，低于 50 会有人离开。民心达到 80 且有空房时，每三日可迎新客。</p><p>${storage ? "进度自动保存在本浏览器，关闭后时间停止。" : "本地存储不可用，关闭后进度将丢失。"}</p>`;
  }
  if (tab === "help")
    content += `<h3>独立存档 · 第${second ? "二" : "一"}册</h3><p>可以用另一本存档体验另一条经营路线，两册分开保存。</p><a class="save-switch" href="${second ? "./" : "?slot=2"}">切换到第${second ? "一" : "二"}册</a>`;
  const scroll = panel.scrollTop;
  panel.innerHTML = `<div class='heading'><strong>${heading}</strong>${tool("close", "关闭", "X")}</div>${content}`;
  panel.scrollTop = scroll;
}

function visit(id) {
  playing = false;
  view.walker.stop();
  watching = id;
  view.track(id);
  show("");
}
function portraitHud() {
  const [name, job] =
    watching < folk.length
      ? folk[watching]
      : ["乡民 " + (watching + 1), folk[watching % folk.length][1]];
  return `<div class="paper identity"><span class="seal">${job}</span><b>${name}</b>${tool("pause", speed ? "暂停" : "继续", speed ? "Pause" : "Play")}</div>
 <button class="paper back" data-action="reset">${icon("X")}回到全景</button>
 <div class="paper zoom">${tool("in", "放大", "Plus")}${tool("detail", "全身或特写", "Crosshair")}${tool("out", "缩小", "Minus")}</div>
 <div class="paper cast">${btn("prev", "上一位")}${btn("detail", "全身 / 特写", "Eye", "primary")}${btn("next", "下一位")}${watching < 6 ? btn("site:" + watching, sites[watching], "Landmark") : ""}</div>`;
}
function show(name, i) {
  if (name) view.walker.stop();
  if (name === "site") {
    watching = -1;
    playing = false;
    idx = i;
    view.focus(i);
  }
  document.body.classList.toggle("following", watching !== -1);
  tab = name;
  if (tab === "bag") pack.open(i);
  else pack.close();
  panel.scrollTop = 0;
  render();
}
function tick(dt) {
  const run = seasonPreview
    ? 0
    : insideId || book.active || tab || document.hidden
      ? 0
      : speed;
  elapsed += dt * (seasonPreview ? 1 : run);
  if (!seasonPreview && run && s.hero.bag.boost > 0)
    s.hero.bag.boost = Math.max(0, s.hero.bag.boost - dt);
  if (!seasonPreview && (clockStarted || s.hero.quest !== "letter"))
    advance(s, (dt * run) / SECONDS_PER_GAME_HOUR);
  checkpoint += dt;
  if (dirty && checkpoint >= 1) {
    save();
    checkpoint = 0;
  }
  const stamp = s.day + "-" + date(s)[3];
  if (revision !== stamp) {
    revision = stamp;
    save();
    render();
  }
  return {
    clock: seasonPreview ? seasonPreview.hour : book.finale ? 20 : s.hour,
    total: elapsed,
    pop: s.pop,
    day: seasonPreview ? seasonPreview.day : s.day,
    hour: seasonPreview ? seasonPreview.hour : s.hour,
  };
}
function play() {
  if (!playing) {
    playing = true;
    watching = -1;
    view.play();
  }
  show("");
}
function overview() {
  view.walker.stop();
  playing = false;
  watching = -1;
  view.focus();
  show("");
}
function travelTo(id) {
  const spot = places[id];
  if (!spot || !explorePlaces[id]) return;
  if (!playing) play();
  else show("");
  view.walker.stop();
  s.hero.x = spot[1];
  s.hero.z = spot[2];
  s.hero.angle = 0;
  save();
  render();
  notify("已远行至 " + spot[0] + " · 走近便可查看");
}
const book = adventure(s, {
  view: () => view,
  icon,
  playing: () => playing,
  blocked: () => !!tab || book.active,
  refresh: render,
  show,
  notify,
  save,
  play,
  toggle: () => (playing ? overview() : play()),
  travelTo,
  enterInterior,
  hasInterior,
});
const pack = backpack(s, {
  show,
  save,
  avatar: () => view.faces[6],
  approach: (id, sellId, tab) => book.approach(id, sellId, tab),
  refreshHero: () => view.refreshHero(),
});
const view = world((i) => show("site", i), tick, visit, {
  hero: s.hero,
  playing: () => playing,
  dialog: () => book.active || tab === "bag" || !!insideId,
  blocked: () => !!tab || book.active || !!insideId,
  quiet: () => document.body.classList.contains("quiet"),
  dirty: () => (dirty = true),
  status: book.status,
  notify,
  approach: (id) => book.approach(id),
  levels: () => s.levels,
  inside: () => !!insideId,
});
const interiorWorkSites = Object.fromEntries(
  Object.values(INTERIORS)
    .filter((room) => room.workSite)
    .map((room) => [room.id, sites.indexOf(room.workSite)]),
);
const interior = createInteriorPage({
  onExit: leaveInterior,
  onShop: openInteriorShop,
  onConsult: consultInterior,
  heroModel: () => traveller(s.hero.outfit),
});
function enterInterior(id, options = {}) {
  if (id === "yunxiWaterfall") {
    show("");
    location.assign(withSlot("./waterfall.html", second ? 2 : 1));
    return true;
  }
  if (insideId || !hasInterior(id)) return false;
  view.walker.stop();
  show("");
  if (!interior.enter(id, { talk: false })) return false;
  insideId = id;
  if (options.shop)
    show("bag", { key: id, sellId: options.sellId, tab: options.tab });
  return true;
}
function leaveInterior(quiet = false) {
  if (!insideId) return;
  const room = INTERIORS[insideId];
  interior.exit();
  insideId = null;
  if (tab === "bag") show("");
  view.walker.stop();
  render();
  save();
  if (!quiet) notify(`走出${room.name}，${room.exitLabel}`);
}
function showChapterArrival() {
  for (const old of document.querySelectorAll("#chapter-arrival"))
    old.remove();
  const card = document.createElement("div");
  card.id = "chapter-arrival";
  card.setAttribute("role", "status");
  card.innerHTML =
    "<small>序章终 · 靖王府</small><b>云溪 · 柳溪渡</b><span>卷一 · 空头郡主　｜　一纸封邑</span>";
  document.body.append(card);
  setTimeout(() => card.classList.add("out"), 2500);
  setTimeout(() => {
    card.remove();
    notify("已到柳溪渡 · 去与船夫陆舟交谈");
  }, 3200);
}
function beginPrologue() {
  if (insideId || book.active) return false;
  document.body.classList.add("opening");
  if (!enterInterior(PROLOGUE.entrance)) {
    document.body.classList.remove("opening");
    return false;
  }
  save();
  book.beginPrologue(PROLOGUE, () => {
    finishPrologue(s);
    document.body.classList.remove("opening");
    leaveInterior(true);
    showChapterArrival();
  });
  return true;
}
function openInteriorShop() {
  if (!insideId) return "";
  if (LEGACY_SHOP_IDS.includes(insideId)) {
    show("bag", { key: insideId });
    return "";
  }
  return INTERIORS[insideId].shopReply ?? "";
}
function consultInterior() {
  if (!insideId) return "店铺里还没开张。";
  const room = INTERIORS[insideId];
  const site = interiorWorkSites[insideId];
  if (site === undefined || site < 0)
    return room.workReply ?? "今日先看看货架吧。";
  const message = act(s, "work", site);
  dirty = true;
  save();
  render();
  return message;
}
q("#arrival").remove();
if (seasonPreview) {
  const tag = document.createElement("div");
  tag.id = "season-preview";
  const seasonName = date({
    day: seasonPreview.day,
    hour: seasonPreview.hour,
  })[1];
  tag.textContent = `验收预览 · ${seasonName} · 游戏时间已锁定（不会写入存档）`;
  document.body.append(tag);
}
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
  if (book.opening) {
    if (e.code === "KeyE" && !e.repeat) book.proceed();
    if (e.code === "KeyE" || e.key === "Escape" || e.key === "Tab")
      e.preventDefault();
    return;
  }
  if (tab === "bag") {
    if (e.code === "KeyB" && !e.repeat) show("");
    return;
  }
  if (insideId) {
    if (e.key === "Tab") e.preventDefault();
    if (e.repeat) {
      if (e.code.startsWith("Arrow")) e.preventDefault();
      return;
    }
    if (interior.keydown(e)) e.preventDefault();
    return;
  }
  if (e.key === "Tab" && !book.active) e.preventDefault();
  if (e.repeat) return;
  if (book.active) {
    if (e.key === "Escape") book.shut();
    if (e.code === "KeyE") book.proceed();
    return;
  }
  if (e.key === "Tab") return playing ? overview() : play();
  if (e.code === "KeyE" && playing && !tab) return book.interact();
  const shortcut = { KeyB: "bag", KeyM: "atlas", KeyJ: "story" }[e.code];
  if (shortcut && watching === -1)
    return show(shortcut === tab ? "" : shortcut);
  if (e.key === "Escape") {
    if (watching !== -1) return overview();
    if (!tab && !playing) return play();
    view.walker.stop();
    show("");
  }
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const [cmd, arg] = el.dataset.action.split(":");
  if (book.handle(cmd, arg)) return;
  if (cmd === "enter-house") {
    show("");
    book.approachEntrance(arg);
    return;
  }
  if (cmd === "visit") return visit(Number(arg));
  if (cmd === "next" || cmd === "prev")
    return visit((watching + (cmd === "next" ? 1 : 5)) % 6);
  if (cmd === "detail") return view.detail();
  if (cmd === "close") return show("");
  if (
    [
      "atlas",
      "town",
      "market",
      "log",
      "folk",
      "help",
      "job",
      "site",
      "houses",
    ].includes(cmd)
  )
    return show(cmd, Number(arg));
  if (cmd === "eye") document.body.classList.toggle("quiet");
  else if (cmd === "reset") return overview();
  else if (cmd === "in" || cmd === "out")
    view.zoom(cmd === "in" ? 1.22 : 1 / 1.22);
  else if (cmd === "speed") {
    clockStarted = true;
    speed = Number(arg);
  } else if (cmd === "pause") {
    clockStarted = true;
    speed = speed ? 0 : 1;
  } else {
    notify(act(s, cmd, idx));
    if (cmd === "deliver" && !s.stage) tab = "job";
  }
  save();
  render();
});
render();
const requestedInterior = query.get("interior");
if (hasInterior(requestedInterior)) {
  const at = places[requestedInterior];
  if (at && Math.hypot(s.hero.x - at[1], s.hero.z - at[2]) > 1.25) {
    s.hero.x = at[1];
    s.hero.z = at[2];
    s.hero.angle = 0;
    dirty = true;
  }
  enterInterior(requestedInterior);
} else if (!seasonPreview && needsPrologue(s)) {
  beginPrologue();
}
