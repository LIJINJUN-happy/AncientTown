import {
  items,
  money,
  shops,
  sources,
  locations,
  grades,
  questArt,
  offers,
} from "../inventory/catalog.js";
import {
  slots,
  nearby,
  trade,
  claim,
  gather,
  yieldAt,
  exchange,
  use,
  room,
} from "../inventory/economy.js";
import {
  outfitList,
  slotNames,
  dailyText,
  outfitStats,
  equip,
  unequip,
  buyOutfit,
  craftOutfit,
  outfitRequirement,
  canAffordOutfit,
  outfitRegion,
  outfitRegionName,
  outfitChannelName,
  outfitRegionLabels,
  regionalOutfitChannels,
} from "../inventory/wardrobe.js";
import { inventory, distance, rank } from "../journey.js";
import { picture } from "./art.js";

const button = (cmd, label, cls = "", disabled = false) =>
  `<button data-pack="${cmd}" class="${cls}" ${disabled ? "disabled" : ""}>${label}</button>`;
const label = (k) => money.find((m) => m[0] === k)?.[1] || items.get(k).name;
const regionChoices = [["all", "全部"], ...Object.entries(outfitRegionLabels)];
export function backpack(s, ui) {
  const p = s.hero,
    b = p.bag,
    box = document.createElement("dialog");
  box.id = "pack";
  box.setAttribute("aria-label", "诗落凝的随身行囊");
  document.body.append(box);
  let tab,
    shop,
    selected,
    page,
    byGrade,
    qty,
    message,
    click,
    chosen,
    channelFilter;
  const balance = (k) => (k === "coins" ? p.coins : b[k]);
  function open({ key, sellId, tab: forcedTab } = {}) {
    shop = locations[key] && nearby(p, key) ? key : null;
    tab = shop
      ? shop === "bank"
        ? "兑换"
        : sources[shop]
          ? "采集"
          : "购买"
      : "全部";
    if (forcedTab && shop) tab = forcedTab;
    selected = null;
    page = 0;
    qty = 1;
    byGrade = false;
    message = "";
    click = null;
    channelFilter = "all";
    if (shop === "general" && sellId) {
      tab = "出售";
      const index = list().findIndex((i) => i.id === sellId);
      if (index >= 0) {
        page = Math.floor(index / 20);
        selected = index % 20;
      }
    }
    draw();
    if (!box.open) box.showModal();
    box.scrollTop = 0;
  }
  function list() {
    if (tab === "购买")
      return shops[shop].stock.map((id) => ({ ...items.get(id), count: 0 }));
    if (tab === "衣橱") {
      const rows = outfitList
        .filter(
          (o) => channelFilter === "all" || outfitRegion(o) === channelFilter,
        )
        .map((o) => ({
          ...o,
          category: "衣着",
          count: p.closet.includes(o.id) ? 1 : 0,
        }));
      if (byGrade) rows.sort((a, c) => c.grade - a.grade);
      return rows;
    }
    const rows = [];
    for (const [key, total] of Object.entries(b.goods)) {
      const item = items.get(+key);
      if (tab === "出售") {
        if (shops[shop].all || shops[shop].stock.includes(+key))
          rows.push({ ...item, count: total });
      } else if (tab === "全部" || tab === item.category) {
        for (let n = total; n > 0; n -= item.limit)
          rows.push({ ...item, count: Math.min(n, item.limit) });
      }
    }
    if (["全部", "任务道具"].includes(tab))
      inventory(p).forEach(([name, desc], i) =>
        rows.push({
          name,
          desc,
          id: 40001 + i,
          category: "任务道具",
          grade: 3,
          icon: questArt[name] || "scroll",
          count: 1,
        }),
      );
    if (["货币", "全部"].includes(tab))
      money.forEach(([key, name, icon, unit, desc], i) =>
        rows.push({
          id: 10001 + i,
          key,
          name,
          icon,
          unit,
          desc,
          category: "货币",
          count: balance(key),
          grade: i + 1,
        }),
      );
    if (byGrade) rows.sort((a, c) => c.grade - a.grade);
    return rows;
  }
  function picker(max) {
    qty = Math.min(qty, Math.max(1, max));
    return `<div class="stepper">${button("minus", "−", "", qty <= 1)}<b>${qty}</b>${button("plus", "＋", "", qty >= max)}${button("max", "最大", "", qty >= max)}</div>`;
  }
  function detail(item) {
    if (!item) return "<p>这里暂时没有物品</p>";
    const { name, id, desc, category, grade, price, effect } = item;
    if (category === "衣着") {
      const owned = p.closet.includes(id),
        worn = p.outfit[item.slot] === id,
        region = outfitRegion(item),
        channel = outfitChannelName(item);
      const daily = dailyText(item.stats);
      const origin =
        item.source.kind === "initial"
          ? "初始衣着"
          : item.source.kind === "story"
            ? "主线获得"
            : item.source.kind === "craft"
              ? channel + "裁制"
              : channel;
      const originText =
        outfitRegionName(item) + (origin ? " · " + origin : "");
      let footer;
      if (owned) {
        footer =
          (worn ? "当前穿着" : "已收入衣橱") +
          " " +
          (worn
            ? button("takeoff:" + item.slot, "卸下", "outline")
            : button("wear:" + id, "穿戴", "solid"));
      } else if (item.source.kind === "shop") {
        if (region !== "yunxi")
          footer = button(
            "outfitregion:" + region,
            "前往" + regionalOutfitChannels[region].name + " ›",
            "outline",
          );
        else
          footer = nearby(p, item.source.shop)
            ? button(
                "buyoutfit:" + id,
                "购入 · " + item.source.price + " 文",
                "solid",
                p.coins < item.source.price,
              )
            : button(
                "go:" + item.source.shop,
                "前往" + locations[item.source.shop].name + " ›",
                "outline",
              );
      } else if (item.source.kind === "craft") {
        footer = nearby(p, item.source.shop)
          ? button(
              "craftoutfit:" + id,
              "制作 · 私钱 " + item.source.cash + " 文",
              "solid",
              !canAffordOutfit(s, id),
            )
          : button(
              "go:" + item.source.shop,
              "前往" + locations[item.source.shop].name + " ›",
              "outline",
            );
      } else footer = "<small>" + (item.source.text || "尚未开放") + "</small>";
      return `<div class="exhibit quality${grade}">${picture(item)}</div><h2>${name}</h2><small>${grades[grade]}　·　衣着 · ${slotNames[item.slot]}</small><small class="outfit-origin">来源：${originText}</small><p>${desc}</p><p>${daily ? "<b>" + daily + "</b>" : "<small>日常收藏，无额外加成</small>"}</p>${owned ? "" : "<p><small>" + outfitRequirement(s, id) + "</small></p>"}${footer}`;
    }
    let footer = "",
      n = b.goods[id] || 0;
    if (category === "货币")
      footer = `<p>持有 ${item.count} ${item.unit}</p>${button("go:bank", "前往钱庄", "solid")}`;
    else if (category === "任务道具")
      footer = "任务专属 · 不可交易" + button("story", "查看任务手记", "solid");
    else if (shop) {
      const buy = tab === "购买",
        unit = buy ? price : Math.floor(price / 2);
      const max = buy ? Math.min(room(b, id), Math.floor(p.coins / unit)) : n;
      footer = `持有 ${n}　单价 ${unit} 文${picker(max)}${button("trade", max ? `确认${tab} · ${unit * qty} 文` : room(b, id) ? "私钱不足" : "行囊已满", "solid", !max)}`;
    } else {
      const donate = effect === "donate";
      footer = `持有 ${n}　可售 ${Math.floor(price / 2)} 文 / 件
 ${effect ? button("use", donate ? "捐赠 1 件 · 威望 +1" : effect === "bond" ? "赠送 1 件" : "使用 1 件", "solid") : ""}
 ${button("sellAt:general", "去杂货铺出售", "outline")}`;
    }
    return `<div class="exhibit quality${grade}">${picture(item)}</div><h2>${name}</h2><small>${grades[grade]}　·　${category}</small><p>${desc}</p>${footer}`;
  }
  function grid() {
    const rows = list(),
      size = 20;
    const pages = Math.max(1, Math.ceil(rows.length / size));
    page = Math.min(page, pages - 1);
    const entries = rows.slice(page * size, (page + 1) * size);
    if (!entries[selected]) selected = 0;
    chosen = entries[selected];
    const squares = Array.from({ length: size }, (_, i) => {
      const item = entries[i];
      if (!item) return '<span class="cell blank"></span>';
      const badge =
        tab === "购买"
          ? item.price + "文"
          : tab === "衣橱"
            ? p.outfit[item.slot] === item.id
              ? "穿着"
              : p.closet.includes(item.id)
                ? "已得"
                : "未得"
            : item.category === "任务道具"
              ? "锁"
              : item.count;
      return `<button class="cell quality${item.grade} ${i === selected ? "picked" : ""}" data-pack="select:${i}" title="${item.name} · ${item.desc}" aria-label="${item.name} ${badge}">${picture(item)}<span>${badge}</span>${b.unread.includes(item.id) ? "<i></i>" : ""}</button>`;
    }).join("");
    const origins =
      tab === "衣橱"
        ? `<div class="outfit-regions" role="group" aria-label="衣饰来源渠道">${regionChoices
            .map(([key, name]) => {
              const count =
                key === "all"
                  ? outfitList.length
                  : outfitList.filter((o) => outfitRegion(o) === key).length;
              return button(
                "channel:" + key,
                `${name} ${count}`,
                channelFilter === key ? "chosen" : "",
              );
            })
            .join("")}</div>`
        : "";
    return `<div class="bag-layout"><div>${origins}<div class="squares">${squares}</div><div class="organize">${shop ? "私钱结算" : tab === "衣橱" ? button("sort", byGrade ? "默认排序" : "品质排序") : button("tidy", "整理") + button("sort", byGrade ? "默认排序" : "品质排序")}<span>${button("prev", "‹", "", !page)} ${page + 1} / ${pages} ${button("next", "›", "", page + 1 >= pages)}</span></div></div><section class="detail">${detail(chosen)}</section></div>`;
  }
  function routes() {
    return `<div class="routes">${[shops, sources]
      .map(
        (group, i) =>
          `<section><h3>${i ? "野外采集 · 每日一次" : "商铺与钱庄"}</h3>${Object.entries(
            group,
          )
            .sort(([a], [c]) => distance(p, a) - distance(p, c))
            .map(([k, d]) =>
              button(
                "go:" + k,
                `<b>${d.name}</b><small>${b.harvest[k] === s.day ? "今日已采" : nearby(p, k) ? "进入" : Math.ceil(distance(p, k)) + " 步　›"}</small>`,
                "line",
              ),
            )
            .join("")}</section>`,
      )
      .join("")}</div>`;
  }
  function counter() {
    if (tab === "采集") {
      const drops = yieldAt(p, shop);
      return `<section class="counter"><h2>${locations[shop].name}</h2><p>每天可采集一次，收入诗落凝的行囊。</p><div>${drops.map(([id, n]) => `<span>${picture(items.get(id))}${label(id)} × ${n}</span>`).join("")}</div>${button("gather", b.harvest[shop] === s.day ? "今日已采 · 明日再来" : "采集入囊", "solid", b.harvest[shop] === s.day)}</section>`;
    }
    return `<div class="offers">${offers.map(([src, a, dst, n], i) => button("exchange:" + i, `${label(src)} × ${a}　兑　${label(dst)} × ${n}`, "line", balance(src) < a)).join("")}</div>`;
  }
  function draw() {
    const tabs = shop
      ? [
          ...(shop === "bank"
            ? ["兑换"]
            : sources[shop]
              ? ["采集"]
              : ["购买", "出售"]),
          "衣橱",
        ]
      : ["全部", "货币", "道具", "材料", "任务道具", "衣橱", "寻访", "账簿"];
    let body;
    if (tab === "寻访") body = routes();
    else if (tab === "账簿")
      body =
        "<h3>随身收支 · 最近四十笔</h3>" +
        ([...b.ledger]
          .reverse()
          .map(
            (v) =>
              "<p>" +
              v.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
              "</p>",
          )
          .join("") || "<p>尚无收支</p>");
    else if (["采集", "兑换"].includes(tab)) body = counter();
    else body = grid();
    const pending = Object.entries(b.waiting);
    box.innerHTML = `<div class="rim">
 <div class="bag-head"><img src="${ui.avatar()}" alt=""><div><strong>${shop ? locations[shop].name : tab === "衣橱" ? "诗落凝的衣橱" : "随身行囊"}</strong><small>诗落凝 · ${rank(p)}　威望 ${p.fame}</small></div>
 <div class="purse">${money.map(([key, name, icon, unit]) => `<span>${picture({ icon })}${name} <b>${balance(key)}</b>${unit}</span>`).join("")}</div>${button("close", "×", "quit")}</div>
 <div class="bag-tabs">${shop ? button("back", "‹ 行囊") : ""}${tabs.map((k) => button("tab:" + k, k, k === tab ? "chosen" : "")).join("")}<small>${slots(b)} / ${b.capacity} 格</small></div>
 <div class="bag-body">${body}</div>
  <div class="bag-foot">${button("friends", "情谊与礼遇")}${pending.length ? button("claim", "待领取 " + pending.reduce((sum, [, n]) => sum + n, 0), "outline") : ""}<span role="status">${message || (tab === "衣橱" ? dailyText(outfitStats(p)) || "衣橱收藏不占行囊格；少数衣着有采集、修缮或委托加成" : [b.extra ? "下次采集 +" + b.extra : "", b.boost ? "轻身 " + Math.ceil(b.boost) + " 秒" : ""].filter(Boolean).join(" · ") || "随身财物与镇库分开记账")}</span>${button("tab:寻访", "商铺与采集 ›")}</div></div>`;
  }
  box.oncancel = (e) => {
    e.preventDefault();
    ui.show("");
  };
  box.onclick = (e) => {
    const el = e.target.closest("[data-pack]");
    if (!el) return;
    const [cmd, arg] = el.dataset.pack.split(":");
    message = "";
    if (cmd === "close") return ui.show("");
    if (cmd === "back") return open();
    if (cmd === "friends" || cmd === "story") return ui.show(cmd);
    if (cmd === "outfitregion") {
      const channel = regionalOutfitChannels[arg];
      if (!channel) return;
      ui.save();
      const query = new URLSearchParams({ interior: channel.interior });
      if (new URLSearchParams(location.search).get("slot") === "2")
        query.set("slot", "2");
      location.href = channel.page + "?" + query.toString();
      return;
    }
    if (cmd === "go" || cmd === "sellAt") {
      const id = cmd === "sellAt" ? chosen?.id : null;
      ui.show("");
      ui.approach(arg, id, tab === "衣橱" ? "衣橱" : undefined);
      return;
    }
    if (cmd === "tab") {
      tab = arg;
      if (tab === "寻访") shop = null;
      selected = null;
      page = 0;
      qty = 1;
      channelFilter = "all";
    }
    if (cmd === "channel") {
      channelFilter = arg;
      selected = null;
      page = 0;
      qty = 1;
    }
    if (cmd === "sort" || cmd === "tidy") {
      byGrade = cmd === "sort" && !byGrade;
      selected = null;
      page = 0;
      message = byGrade ? "已按品质排序" : "已合并同类物品，按类别整理";
    }
    if (cmd === "prev" || cmd === "next") {
      page += cmd === "next" ? 1 : -1;
      selected = null;
      qty = 1;
    }
    if (cmd === "select") {
      selected = +arg;
      qty = 1;
      const item = list()[page * 20 + selected];
      b.unread = b.unread.filter((v) => v !== item.id);
      if (
        !shop &&
        item.effect &&
        item.effect !== "donate" &&
        click?.id === item.id &&
        e.timeStamp - click.time < 350
      ) {
        message = use(s, item.id);
        click = null;
      } else click = { id: item.id, time: e.timeStamp };
    } else click = null;
    if (cmd === "plus") qty++;
    if (cmd === "minus") qty = Math.max(1, qty - 1);
    if (cmd === "max") qty = Number.MAX_SAFE_INTEGER;
    if (cmd === "use") message = use(s, chosen.id);
    if (cmd === "claim") message = claim(p);
    if (cmd === "wear") message = equip(p, +arg);
    if (cmd === "takeoff") message = unequip(p, arg);
    if (cmd === "buyoutfit") message = buyOutfit(s, chosen.id);
    if (cmd === "craftoutfit") message = craftOutfit(s, chosen.id);
    if (cmd === "exchange") message = exchange(p, +arg, 1);
    if (cmd === "gather") message = gather(s, shop);
    if (cmd === "trade") {
      message = trade(p, shop, tab === "购买" ? "buy" : "sell", chosen.id, qty);
      qty = 1;
    }
    if (cmd === "wear" || cmd === "takeoff") ui.refreshHero?.();
    ui.save();
    draw();
  };
  return { open, close: () => box.close() };
}
