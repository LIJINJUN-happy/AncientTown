import "./volume-story.css";
import { courtPages } from "./volume-jingcheng.js";
import {
  volumeByTown,
  volumes,
  volumeEchoes,
  volumeUnlocked,
  volumeProgress,
  completeVolumeStep,
  currentVolumeStep,
  ensureVolumeStory,
  nextVolume,
  reputationTier,
} from "./volume-story.js";

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export const volumeSaveKey = (slot) =>
  slot === 2 ? "yunxi.save.v1.second" : "yunxi.save.v1";

function splitPage(page) {
  const at = page.indexOf("｜");
  return at < 0 ? ["", page] : [page.slice(0, at), page.slice(at + 1)];
}

function readSave(slot) {
  try {
    const save = JSON.parse(
      localStorage.getItem(volumeSaveKey(slot)) || "null",
    );
    return save && typeof save === "object" ? save : null;
  } catch {
    return null;
  }
}

function writeSave(slot, save) {
  localStorage.setItem(volumeSaveKey(slot), JSON.stringify(save));
}

const withSlot = (href, slot) => {
  const url = new URL(href, location.href);
  if (slot === 2) url.searchParams.set("slot", "2");
  return url.pathname.split("/").pop() + url.search;
};

const entryHref = (href, slot) => {
  const url = new URL(withSlot(href, slot), location.href);
  url.searchParams.set("story", "1");
  return url.pathname.split("/").pop() + url.search;
};

export function mountVolumeStory({ townId, slot = 1, onScene }) {
  const volume = volumeByTown[townId];
  if (!volume) return null;
  document.body.dataset.volumeStory = volume.id;
  let save = readSave(slot);
  let view = "intro"; // intro | reader | done | finished | locked
  let page = 0;
  let chosen = null;
  let lastResult = null;

  const entry = document.createElement("button");
  entry.type = "button";
  entry.className = "volume-story-entry";
  entry.id = "volume-story-entry";
  document.body.append(entry);
  const scrim = document.createElement("div");
  scrim.className = "volume-story-scrim";
  scrim.hidden = true;
  const panel = document.createElement("section");
  panel.className = "volume-story";
  panel.dataset.volume = volume.id;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", volume.volumeLabel + " " + volume.title);
  panel.hidden = true;
  document.body.append(scrim, panel);

  const heroState = () => {
    save = readSave(slot);
    if (!save?.hero) return null;
    ensureVolumeStory(save.hero);
    return save.hero;
  };
  const rep = () => {
    const hero = heroState();
    return hero?.townReputation?.[volume.townId] ?? 0;
  };
  const previous = volumes[volumes.indexOf(volume) - 1];
  const meter = (hero) =>
    volume.echoes
      ? `回响 ${volumeEchoes(hero, volume.id)} / ${volume.echoes}`
      : `${volume.town}镇望 ${rep()} / 100 · ${reputationTier(rep())}`;
  function renderEntry() {
    const hero = heroState();
    const done = volumeProgress(hero, volume.id);
    const score = rep();
    const unlocked = hero && volumeUnlocked(hero, volume.id);
    entry.innerHTML = `<span class="vs-entry-seal">${esc(volume.seal)}</span><span><small>${esc(volume.volumeLabel)} · 主线</small><b>${esc(volume.title)}</b><em>${unlocked ? (done >= volume.steps.length ? "已完卷" : `第 ${done + 1} / ${volume.steps.length} 节`) : "尚未解锁"}${hero ? ` · ${volume.echoes ? meter(hero) : "镇望 " + score + " · " + reputationTier(score)}` : ""}</em></span>`;
    entry.classList.toggle("is-locked", !unlocked);
  }
  function show() {
    renderEntry();
    panel.hidden = false;
    scrim.hidden = false;
    render();
  }
  function close() {
    panel.hidden = true;
    scrim.hidden = true;
    renderEntry();
  }
  function open() {
    save = readSave(slot);
    const hero = heroState();
    if (!hero || !volumeUnlocked(hero, volume.id)) {
      view = "locked";
    } else {
      const done = volumeProgress(hero, volume.id);
      if (done >= volume.steps.length) view = "finished";
      else {
        view = "intro";
        page = 0;
        chosen = null;
        lastResult = null;
      }
    }
    show();
  }
  function lockedCopy() {
    if (!save?.hero)
      return "还没有云溪的存档。先打开云溪，完成卷一《空头郡主》后再来。";
    if (volume.id === "linjiang")
      return "临江的门只为云溪的实封郡主打开：先完成卷一《空头郡主》的归雁灯会。";
    return `这一卷要先走完${previous.volumeLabel}《${previous.title}》，再沿水路启程。`;
  }
  function readerHtml(hero, step) {
    const pages = volume.echoes ? courtPages(step, hero) : step.pages;
    const state = hero.volumeStory[volume.id];
    const total = volume.steps.length;
    const pct = Math.round((state.step / total) * 100);
    let body = "";
    let buttons = "";
    if (view === "intro") {
      body = `<p class="vs-kicker">${esc(volume.volumeLabel)} · ${esc(volume.acts[step.act])}</p>
        <h2>${esc(step.title)}</h2>
        <p class="vs-where">${esc(step.where)}　·　${esc(step.cast)}</p>
        <blockquote class="vs-epigraph">${esc(volume.epigraph)}</blockquote>
        <p class="vs-intro">${esc(volume.intro)}</p>`;
      buttons = `<button type="button" class="vs-primary" data-vs="start">翻开本节</button>`;
    } else if (view === "reader") {
      const isOutcome = chosen !== null;
      if (isOutcome) {
        const option = step.choices.find((item) => item.id === chosen);
        body = `<p class="vs-kicker">${esc(volume.volumeLabel)} · ${esc(volume.acts[step.act])}</p>
          <h2>${esc(step.title)}</h2><p class="vs-where">你的选择 · ${esc(option.label)}</p>
          <div class="vs-outcome">${esc(option.outcome)}</div>`;
        buttons = `<button type="button" class="vs-primary" data-vs="finish">落笔收束</button>`;
      } else {
        const [who, line] = splitPage(pages[page]);
        body = `<p class="vs-kicker">${esc(volume.volumeLabel)} · ${esc(volume.acts[step.act])}　·　${page + 1} / ${pages.length}</p>
          <h2>${esc(step.title)}</h2><p class="vs-where">${esc(step.where)}　·　${esc(step.cast)}</p>
          <div class="vs-page"><b class="vs-speaker">${esc(who)}</b><p class="vs-line">${esc(line)}</p></div>`;
        if (page < pages.length - 1)
          buttons = `<button type="button" class="vs-primary" data-vs="next-page">继续</button>`;
        else if (step.choices) {
          buttons = `<div class="vs-choices"><p class="vs-choice-label">此处要由你落笔：</p>${step.choices
            .map(
              (option, index) =>
                `<button type="button" class="vs-choice" data-vs="choose" data-choice="${esc(option.id)}"><span>${index + 1}</span>${esc(option.label)}</button>`,
            )
            .join("")}</div>`;
        } else
          buttons = `<button type="button" class="vs-primary" data-vs="finish">完成本节</button>`;
      }
    }
    return `<header class="vs-head">
        <span class="vs-seal">${esc(volume.seal)}</span>
        <span><small>${esc(volume.volumeLabel)}　${esc(volume.title)}</small><b>${esc(step ? step.title : "")}</b></span>
        <button type="button" class="vs-close" data-vs="close" aria-label="合上卷册">×</button>
      </header>
      <div class="vs-meter"><span style="width:${pct}%"></span></div>
      <p class="vs-meter-label">${esc(meter(hero))}　｜　本卷 ${Math.min(state.step + 1, total)} / ${total} 节</p>
      <div class="vs-body">${body}</div>
      <footer class="vs-foot">${buttons}<button type="button" class="vs-quiet" data-vs="close">暂合卷册</button></footer>`;
  }
  function doneHtml(hero, result) {
    const step = result.step;
    const nextStep = currentVolumeStep(hero, volume.id);
    return `<header class="vs-head">
        <span class="vs-seal">${esc(volume.seal)}</span>
        <span><small>${esc(volume.volumeLabel)}　${esc(volume.title)}</small><b>${result.complete ? "本卷完" : "本节已落笔"}</b></span>
        <button type="button" class="vs-close" data-vs="close" aria-label="合上卷册">×</button>
      </header>
      <div class="vs-body">
        <p class="vs-kicker">${esc(step.title)}　·　云溪的卷册已续</p>
        <h2>${result.complete ? `${esc(volume.volumeLabel)}《${esc(volume.title)}》已完` : "她的脚步，在这里留下了一行"}</h2>
        <div class="vs-outcome">${esc(step.pages[step.pages.length - 1].split("｜").slice(1).join("｜"))}</div>
        <p class="vs-reward">${volume.echoes ? "回响 +" + step.rep + " · " + esc(meter(hero)) : esc(volume.town) + "镇望 +" + step.rep + " → " + result.reputation + " / 100 · " + reputationTier(result.reputation)}</p>
        ${step.choices && result.choice ? `<p class="vs-choice-note">你选了「${esc(result.choice.label)}」：${esc(result.choice.outcome)}</p>` : ""}
      </div>
      <footer class="vs-foot">${
        result.complete
          ? nextVolume(volume.id)
            ? `<a class="vs-primary" href="${esc(entryHref(nextVolume(volume.id).entry, slot))}">继续${esc(nextVolume(volume.id).volumeLabel)}《${esc(nextVolume(volume.id).title)}》 →</a>`
            : `<a class="vs-primary" href="${esc(withSlot("./index.html", slot))}">回到云溪 · 五卷完</a>`
          : `<button type="button" class="vs-primary" data-vs="continue">进入下一节 · ${esc(nextStep.title)}</button>`
      }<button type="button" class="vs-quiet" data-vs="close">暂合卷册</button></footer>`;
  }
  function render() {
    const hero = heroState();
    if (!hero) {
      view = "locked";
    }
    if (view === "locked") {
      panel.innerHTML = `<header class="vs-head"><span class="vs-seal">${esc(volume.seal)}</span><span><small>${esc(volume.volumeLabel)}　${esc(volume.title)}</small><b>尚未启程</b></span><button type="button" class="vs-close" data-vs="close" aria-label="合上卷册">×</button></header>
        <div class="vs-body"><h2>这一页还没到翻开的时候</h2><p class="vs-intro">${esc(lockedCopy())}</p></div>
        <footer class="vs-foot"><a class="vs-primary" href="${esc(withSlot("./index.html", slot))}">回云溪</a>${volume.id !== "linjiang" ? `<a class="vs-quiet" href="${esc(entryHref(previous.entry, slot))}">去上一卷</a>` : ""}<button type="button" class="vs-quiet" data-vs="close">合上卷册</button></footer>`;
      return;
    }
    if (view === "finished") {
      if (volume.echoes) onScene?.("bridge");
      const next = nextVolume(volume.id);
      panel.innerHTML = `<header class="vs-head"><span class="vs-seal">${esc(volume.seal)}</span><span><small>${esc(volume.volumeLabel)}　${esc(volume.title)}</small><b>已完卷</b></span><button type="button" class="vs-close" data-vs="close" aria-label="合上卷册">×</button></header>
        <div class="vs-body"><p class="vs-kicker">${esc(volume.epigraph)}</p><h2>${esc(volume.volumeLabel)}《${esc(volume.title)}》已完卷</h2><p class="vs-intro">${esc(volume.intro)}</p><p class="vs-reward">${esc(meter(hero))} · ${volume.steps.length} / ${volume.steps.length} 节</p></div>
        <footer class="vs-foot">${next ? `<a class="vs-primary" href="${esc(entryHref(next.entry, slot))}">继续${esc(next.volumeLabel)}《${esc(next.title)}》 →</a>` : `<a class="vs-primary" href="${esc(withSlot("./index.html", slot))}">回到云溪</a>`}<button type="button" class="vs-quiet" data-vs="close">暂合卷册</button></footer>`;
      return;
    }
    if (view === "done" && lastResult) {
      if (lastResult.complete && volume.echoes) onScene?.("bridge");
      panel.innerHTML = doneHtml(hero, lastResult);
      return;
    }
    const step = currentVolumeStep(hero, volume.id);
    if (!step) {
      view = "finished";
      render();
      return;
    }
    if (step.scene) onScene?.(step.scene);
    panel.innerHTML = readerHtml(hero, step);
  }
  entry.addEventListener("click", open);
  scrim.addEventListener("click", close);
  panel.addEventListener("click", (event) => {
    const target = event.target.closest("[data-vs]");
    if (!target) return;
    const action = target.dataset.vs;
    if (action === "close") return close();
    if (action === "start") {
      view = "reader";
      page = 0;
      chosen = null;
      return render();
    }
    if (action === "next-page") {
      page++;
      return render();
    }
    if (action === "choose") {
      chosen = target.dataset.choice;
      return render();
    }
    if (action === "finish") {
      const hero = heroState();
      const result = completeVolumeStep(hero, volume.id, chosen);
      if (!result) return;
      save.hero = hero;
      writeSave(slot, save);
      lastResult = result;
      view = "done";
      return render();
    }
    if (action === "continue") {
      view = "intro";
      page = 0;
      chosen = null;
      lastResult = null;
      return render();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) close();
  });
  renderEntry();
  if (new URLSearchParams(location.search).get("story") === "1") open();
  return { open, close, renderEntry, isOpen: () => !panel.hidden };
}
