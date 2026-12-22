import {
  createIcons,
  Mountain,
  Sailboat,
  ArrowLeft,
  ArrowRight,
  Map,
  Store,
  Users,
  Footprints,
  Eye,
  EyeOff,
  Sun,
  Moon,
  CloudFog,
  Plus,
  Minus,
  Crosshair,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide";
import { otherTowns, withSlot } from "./othertowns.js";

const icons = {
  Mountain,
  Sailboat,
  ArrowLeft,
  ArrowRight,
  Map,
  Store,
  Users,
  Footprints,
  Eye,
  EyeOff,
  Sun,
  Moon,
  CloudFog,
  Plus,
  Minus,
  Crosshair,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
};
const icon = (name) => `<i data-lucide="${name}"></i>`;
const $ = (q) => document.querySelector(q);

export function townHud(town, slot) {
  const next = otherTowns.find((t) => t.id !== town.id);
  const mountain = town.id === "qinglan";
  const sections = {
    spot: "风物导览",
    npc: "镇上的人",
    interior: "入屋坐坐",
    journal: town.name + "志",
  };
  const weather = { mist: "CloudFog", clear: "Sun", day: "Sun", night: "Moon" };
  $("#town-hud").innerHTML = `
    <div id="hotspots" aria-label="${town.name}风物地标"></div>
    <button type="button" class="town-brand paper" data-guide="journal" title="翻阅镇志">
      <span class="seal">${icon(mountain ? "Mountain" : "Sailboat")}</span>
      <span><strong>${town.name}</strong><small>${slot === 2 ? "第二册" : "第一册"} · ${mountain ? "苍梧山下" : "落星湖畔"}</small></span>
      ${icon("ChevronRight")}
    </button>
    <div class="town-top paper">
      <a class="back-link" href="${withSlot("./index.html", slot)}">${icon("ArrowLeft")}回云溪</a>
      <a class="next-link" href="${withSlot("./" + next.file, slot)}">${next.name}${icon("ArrowRight")}</a>
      <button id="labels" aria-label="显示地标和人物名牌" aria-pressed="true" title="显示或隐藏地标">${icon("Eye")}${icon("EyeOff")}</button>
    </div>
    <div class="weather-switch paper" id="weather-switch" role="group" aria-label="天色">
      ${town.weather.map((w) => `<button data-weather="${w.id}">${icon(weather[w.id])}${w.label}</button>`).join("")}
    </div>
    <div class="town-zoom paper">
      <button id="zoom-in" aria-label="放大">${icon("Plus")}</button>
      <button id="reset-view" aria-label="镜头复位" title="镜头复位">${icon("Crosshair")}</button>
      <button id="zoom-out" aria-label="缩小">${icon("Minus")}</button>
    </div>
    <nav class="town-tools paper" aria-label="游镇">
      <button id="roam-toggle" title="入镇漫步（Tab）">${icon("Footprints")}漫步</button>
      <button id="overview" title="回望全镇（Tab）">${icon("Map")}全景</button>
      <button data-guide="spot" title="风物导览（M）">${icon("BookOpen")}风物</button>
      <button data-guide="npc">${icon("Users")}镇民</button>
      <button data-guide="interior">${icon("Store")}入屋</button>
    </nav>
    <p class="town-foot"></p>
    <aside id="town-guide" class="town-panel paper" aria-labelledby="guide-heading" hidden>
      <div class="guide-header"><span class="seal">${town.seal}</span>
        <h2 id="guide-heading"></h2><small id="guide-count"></small>
        <button id="close-guide" aria-label="合上导览">${icon("X")}</button>
      </div>
      <section class="guide-list" id="journal-list"><h3>${town.subtitle}</h3><p>${town.intro}</p>
      <p class="town-instructions">拖动旋转，滚轮缩放。全景可右键平移，按 Tab 切换漫步。点击地面行走，按住 Shift 奔跑，按 E 交谈或查看风物，按 M 打开导览。</p></section>
      <div class="guide-list" id="spot-list"></div>
      <div class="guide-list" id="npc-list"></div>
      <div class="guide-list" id="interior-list"></div>
    </aside>
    <section id="spot-card" class="spot-card paper" role="dialog" aria-labelledby="spot-title" hidden>
      <button id="close-card" aria-label="合上风物志">${icon("X")}</button>
      <small id="spot-kicker"></small><h2 id="spot-title"></h2>
      <p id="spot-speaker"></p><p id="spot-text" aria-live="polite"></p>
      <button id="spot-enter" hidden></button>
      <div class="card-nav">
        <button id="prev-page">${icon("ChevronLeft")}上页</button>
        <span id="page-count"></span>
        <button id="next-page">下页${icon("ChevronRight")}</button>
      </div>
    </section>`;
  createIcons({ icons });
  const panel = $(".town-panel");
  const triggers = [...document.querySelectorAll("[data-guide]")];
  const close = () => {
    panel.hidden = true;
    for (const b of triggers) b.setAttribute("aria-expanded", "false");
  };
  const toggle = (kind) => {
    const wasOpen = !panel.hidden && panel.dataset.section === kind;
    close();
    if (wasOpen) return;
    panel.dataset.section = kind;
    for (const b of triggers)
      b.setAttribute("aria-expanded", String(b.dataset.guide === kind));
    for (const key of Object.keys(sections))
      $("#" + key + "-list").hidden = key !== kind;
    const list = $("#" + kind + "-list");
    $("#guide-heading").textContent = sections[kind];
    $("#guide-count").textContent =
      kind === "journal"
        ? ""
        : list.childElementCount +
          { spot: " 处", npc: " 位", interior: " 家" }[kind];
    panel.hidden = false;
    list.scrollTop = 0;
  };
  for (const b of triggers) {
    b.setAttribute("aria-controls", panel.id);
    b.addEventListener("click", () => toggle(b.dataset.guide));
  }
  $("#close-guide").onclick = close;
  $("#labels").onclick = () => {
    const hide = ($("#hotspots").hidden = !$("#hotspots").hidden);
    $("#labels").setAttribute("aria-pressed", String(!hide));
  };
  close();
  return { panel, close, toggle };
}
