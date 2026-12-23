import { grades } from "./inventory/catalog.js";
import {
  buyRegionalOutfit,
  dailyText,
  outfitChannelName,
  outfitList,
  outfitName,
  outfitRegion,
  outfitRegionLabels,
  regionalOutfitChannels,
  slotNames,
} from "./inventory/wardrobe.js";
import { picture } from "./ui/art.js";

// 青岚织坊 / 湖东绣坊的衣饰柜台。它只改同一册存档里的私钱、衣橱收藏与账簿；
// 绝不写 hero.outfit，也不重建邻镇页面上的主角模型。
export function createRegionalOutfitShop({ region, slot = 1 }) {
  const channel = regionalOutfitChannels[region];
  if (!channel) throw new Error("unknown outfit region: " + region);
  const key = slot === 2 ? "yunxi.save.v1.second" : "yunxi.save.v1";
  const regionName = outfitRegionLabels[region];
  const dialog = document.createElement("dialog");
  dialog.id = "regional-outfit-shop";
  dialog.setAttribute("aria-label", `${channel.name} · ${regionName}衣饰`);
  document.body.append(dialog);
  let message = "";

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "null");
      return data?.hero ? data : null;
    } catch {
      return null;
    }
  }

  function write(data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      message = "这个浏览器不能写入存档，衣饰没有买成。";
      return false;
    }
  }

  function render() {
    const saved = read();
    const hero = saved?.hero;
    const owned = new Set(hero?.closet || []);
    const goods = outfitList.filter(
      (o) => o.source.kind === "shop" && outfitRegion(o) === region,
    );
    const worn = ["robe", "head", "feet"]
      .map((slot) => outfitName(hero?.outfit?.[slot]))
      .filter(Boolean)
      .join("、");
    dialog.innerHTML = `<div class="regional-shop-rim">
      <header class="regional-shop-head">
        <div>
          <small>${regionName} · 本坊衣饰 · 仅在本镇出售</small>
          <h2>${channel.name}</h2>
          <p>${outfitChannelName(goods[0])}的成衣与簪履只摆在自家柜台。买下后会收进云溪衣橱，不会换掉身上正穿的衣服。</p>
        </div>
        <button type="button" class="regional-shop-quit" data-regional-close aria-label="关闭衣饰柜台">×</button>
      </header>
      <div class="regional-shop-purse"><span>私钱 <b>${hero ? hero.coins : "—"}</b> 文</span><span>衣橱藏品 <b>${hero ? hero.closet.length : "—"}</b> / ${outfitList.length}</span></div>
      <div class="regional-shop-goods">${goods
        .map((o) => {
          const have = owned.has(o.id);
          const label = have
            ? "已入衣橱"
            : !hero
              ? "尚无云溪存档"
              : hero.coins < o.source.price
                ? "私钱不足 · " + o.source.price + " 文"
                : "购入 · " + o.source.price + " 文";
          return `<article class="regional-wear">
            <div class="regional-wear-art quality${o.grade}">${picture(o)}</div>
            <div class="regional-wear-copy"><h3>${o.name}<small>${grades[o.grade]} · ${slotNames[o.slot]}</small></h3><p>${o.desc}</p><small>${dailyText(o.stats) || "日常收藏，无额外加成"}</small></div>
            <button type="button" data-regional-buy="${o.id}" ${have || !hero || hero.coins < o.source.price ? "disabled" : ""}>${label}</button>
          </article>`;
        })
        .join("")}</div>
      <p class="regional-shop-note" role="status" aria-live="polite">${message || "只收入衣橱、不自动穿戴；要换装请回云溪，在行囊的衣橱里穿。"}</p>
      <footer class="regional-shop-foot"><span>当前穿着：<b>${worn || "尚未穿戴"}</b></span><button type="button" data-regional-close>收好，继续逛</button></footer>
    </div>`;
  }

  dialog.addEventListener("click", (e) => {
    if (e.target.closest("[data-regional-close]")) {
      dialog.close();
      return;
    }
    const buy = e.target.closest("[data-regional-buy]");
    if (!buy) return;
    const saved = read();
    if (!saved?.hero) {
      message = "还没有找到云溪的存档；请先回云溪建立一册存档再来置衣。";
      render();
      return;
    }
    const before = saved.hero.closet?.length || 0;
    message = buyRegionalOutfit(saved, +buy.dataset.regionalBuy, region);
    if ((saved.hero.closet?.length || 0) > before && !write(saved)) {
      render();
      return;
    }
    render();
  });

  function open() {
    message = "";
    render();
    if (!dialog.open) dialog.showModal();
  }

  return { open, close: () => dialog.close() };
}
