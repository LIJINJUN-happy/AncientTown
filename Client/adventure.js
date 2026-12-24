import { locations } from "./inventory/catalog.js";
import {
  steps,
  places,
  faces,
  roles,
  letters,
  recipes,
  chapters,
} from "./story.js";
import {
  closest,
  distance,
  finished,
  growth,
  rank,
  objective,
  interactions,
  reach,
  complete,
  readNote,
  eat,
  rotate,
  canals,
  irrigate,
  solved,
  reputationTier,
} from "./journey.js";
import { advance, record } from "./town.js";
import { explorePlaces } from "./worldmap.js";

const q = (sel) => document.querySelector(sel);
const prompt = q("#interact"),
  dialog = q("#conversation");
const command = (id, text, cls = "") =>
  `<button class="${cls}" data-action="${id}">${text}</button>`;
const smallTalk = [
  [
    "西边水闸冻得紧，太阳一出来就好扳了。",
    "你听，稻子喝水也有声儿。等打了新米，我留第一袋给郡主府——往后谁还敢说这位郡主只会坐着，我沈禾头一个不答应。",
  ],
  [
    "灶膛里还有一把干柴，等着过桥的客人呢。",
    "如今桥上的人都晓得，同渡面摊的女掌柜，煮得出一锅好面。明早来，靠桥的桌子给你留着。",
  ],
  [
    "别看桥心缺了这么大一段，南北两头的榫眼还好好的。",
    "最后那一锤，我在桥这头听得真切。跟师父当年一个响儿。谁再说贵人手嫩，让他来走走这座桥。",
  ],
  [
    "望江塔的影子落在水里，正好够孩子们练一笔竖。",
    "这回我想把镇志写在街上。桥上一块匾，铺前一副联——还要添上一句：女子亦可任事。",
  ],
  [
    "靖王殿下说过，船头的灯不能灭。要给迟归的人留个方向。",
    "现在两岸的灯都亮了，夜里撑船，我连星宿也不用看了。我撑了半辈子船，到今日才晓得：肯为旁人点灯的人，不分男女。",
  ],
  [
    "上山采药别拔根，咱们还要等明年的春天。",
    "伤了手的人肯乖乖上药，我这做妹妹的才好睡个安稳觉。往后这药铺，也要让姑娘们堂堂正正地坐诊。",
  ],
];
const bondFlags = [
  "water",
  "open",
  "repair",
  "promise",
  "festival",
  "medicine",
];
const names = ["壹", "贰", "叁", "肆", "伍", "陆"];

function waterBoard(tiles) {
  const wet = irrigate(tiles);
  return `<div class="channel"><span>河口 →</span><div>${tiles.map((mask, i) => command("tile:" + i, `<svg viewBox="0 0 60 60" aria-label="转动第${i + 1}块渠板"><path d="${["M30 30V0", "M30 30H60", "M30 30V60", "M30 30H0"].filter((d, j) => mask & (1 << j)).join(" ")}"/></svg>`, wet.has(i) ? "wet" : "")).join("")}</div><span>→ 稻田</span></div>`;
}

export function adventure(s, ui) {
  const p = s.hero;
  let scene = null,
    page = 0,
    tiles = null,
    error = "",
    lastStatus = "",
    openingDone = null;
  const canEnter = (id) => !!ui.enterInterior && !!ui.hasInterior?.(id);
  const avatar = (n) =>
    `<img class="avatar" src="${ui.view().faces[n]}" alt="">`;
  function hud(playing) {
    const task = objective(p);
    return `<section id="storyHud">
    <button class="profile paper" data-action="bag" title="行囊 B">${avatar(6)}<span><b>诗落凝</b><small>${rank(p)} · 威望 ${p.fame}</small></span>${ui.icon("Backpack")}</button>
    <div class="quest paper">
      ${command("story", `<span><small>空头郡主　·　${task ? names[task.chapter] : "终"}</small><b>${task?.title ?? "归雁实封"}</b></span>${ui.icon("ChevronRight")}`, "summary")}
      <div>${task ? task.goal + (task.id === "timber" ? " " + p.found.length + "/4" : "") : "卷一已完成 · " + growth(p)}</div>
      ${task ? command("guide", ui.icon("Footprints") + '<span id="trail">前往目标</span>', "route") : command("story", "翻阅手记　·　旧札 " + p.notes.length + "/3", "route")}
    </div>
    <div class="mode paper">${command("toggle", ui.icon(playing ? "Map" : "Footprints") + (playing ? "全景" : "人物") + "<kbd>Tab</kbd>")}${command("atlas", ui.icon("Mountain") + "舆图")}</div>
    ${p.quest === "letter" && playing ? '<div class="learn"><span><kbd>WASD</kbd> 移动</span><span><kbd>J</kbd> 手记</span><span><kbd>B</kbd> 行囊</span></div>' : ""}
    </section>`;
  }
  function status(near, target, dest, moving) {
    const goal = target && distance(p, target) <= reach;
    const label =
      near &&
      (places[near][3] !== undefined
        ? "交谈 · " + places[near][0]
        : letters[near]
          ? "拾取旧札"
          : near === "home" && finished(p, "house")
            ? "回家安寝"
            : near === "stall" && finished(p, "open")
              ? "请客吃面"
              : (canEnter(near)
                  ? locations[near]
                    ? "进入 · "
                    : "入屋 · "
                  : locations[near]
                    ? "进入 · "
                    : "查看 · ") + places[near][0]);
    prompt.hidden = ui.blocked() || !near;
    if (!prompt.hidden && lastStatus !== label) {
      prompt.innerHTML = "<kbd>E</kbd>" + label;
      lastStatus = label;
    }
    const trail = q("#trail");
    if (trail && target) {
      const msg = moving
        ? "停止引路"
        : goal
          ? "已到达 · 交互"
          : "引路　" + Math.ceil(distance(p, target)) + " 步";
      if (trail.textContent !== msg) trail.textContent = msg;
    }
  }
  function section(tab) {
    const task = objective(p);
    if (tab === "friends")
      return [
        "情谊与礼遇",
        `<div class="person">${avatar(6)}<span><b>诗落凝 · ${rank(p)}</b><small>个人威望 ${p.fame}　私钱 ${p.coins} 文</small></span></div>
      <p>镇库与私钱分开记。民心是全镇的底气，威望是诗落凝个人的声望；办成乡里委托可得 8 文私钱、5 点威望。</p>
      <h3>威望礼遇</h3>${[
        [35, "云溪郡主 · 修缮工钱九折"],
        [100, "贤名郡主 · 买米只付 20 文"],
        [150, "昭宁郡主 · 设宴只用 9 石粮"],
      ]
        .map(
          ([n, label]) =>
            `<small class="perk ${p.fame >= n ? "earned" : ""}">${p.fame >= n ? "✓" : "◇"} ${n}　${label}</small>`,
        )
        .join("")}
      <h3>乡里情谊</h3><div class="relations">${p.bonds.map((v, i) => command("approach:" + Object.keys(places).find((id) => places[id][3] === i), avatar(i) + faces[i] + " · " + v)).join("")}</div>
      ${finished(p, "house") ? command("approach:home", "回杏花小院", "primary") : ""}${finished(p, "open") ? command("approach:stall", "去同渡面摊", "row") : ""}`,
      ];
    if (tab === "story")
      return [
        "空头郡主",
        `<small>卷一　·　${steps.filter((t) => finished(p, t.id)).length} / ${steps.length}　·　主线不限时</small>
      <p><b>云溪镇望　${p.townReputation?.yunxi ?? 0} / 100　·　${reputationTier(p.townReputation?.yunxi ?? 0)}</b></p>
      ${finished(p, "festival") ? `<p><a href="./linjiang.html?story=1${new URLSearchParams(location.search).get("slot") === "2" ? "&slot=2" : ""}" style="display:inline-block;margin:2px 0 10px;padding:8px 15px;border-radius:5px;background:#2d5a4e;color:#fff7e1;text-decoration:none">继续卷二《临江水脉》 →</a></p>` : ""}
      ${task ? `<h3>${task.title}</h3><p>${task.goal}</p>${task.at.map((id) => command("approach:" + id, "前往" + places[id][0] + "　" + Math.ceil(distance(p, id)) + " 步", "primary")).join("")}<small>本节所得　${task.reward}</small>` : "<h3>卷一完 · 归雁灯会·实封</h3><p>云溪实封于昭宁郡主。百姓改口叫“咱们郡主”，明早来同渡面摊吃面，靠桥的座儿留着。</p>"}
      <h3>两岸近况 · ${growth(p)}</h3><p>${benefits(p)}</p>
      <h3>章回</h3>${chapters
        .map((name, i) => {
          const all = steps.filter((t) => t.chapter === i),
            done = all.filter((t) => finished(p, t.id));
          return `<details ${task?.chapter === i ? "open" : ""}><summary>${names[i]}　${name}　${done.length}/${all.length}</summary>${done.map((t) => command("review:" + t.id, t.title + "　回顾", "row")).join("") || "<p>尚无记录</p>"}</details>`;
        })
        .join("")}
      <h3>支线 · 河工旧札　${p.notes.length}/3</h3><p>三处旧物各藏了一封河工旧札。集齐可得木雁，单封奖励 6 文私钱、5 点威望。</p>
      ${Object.entries(letters)
        .map(([id, note]) =>
          p.notes.includes(id)
            ? "<p>" + note + "</p>"
            : command("approach:" + id, "寻访 · " + places[id][0], "row"),
        )
        .join("")}`,
      ];
  }
  function benefits(p) {
    const lines = [];
    if (finished(p, "repair")) lines.push("归雁桥通行，每日多收 3 文");
    if (finished(p, "water")) lines.push("稻田复耕，每日多收 6 石粮");
    if (finished(p, "open"))
      lines.push(
        p.route === "trade"
          ? "商旅面馆每日多收 9 文"
          : "乡邻粥棚每日多收 3 石粮",
        "杏花里多出 3 个住处",
      );
    if (finished(p, "house")) lines.push("小院可以安寝");
    return lines.length
      ? lines.join("。") + "。"
      : "洪水冲断归雁桥，东西两侧仍有木桥可走。";
  }
  function shut() {
    dialog.hidden = true;
    scene = null;
    dialog.innerHTML = "";
    document.body.classList.remove("talking");
    ui.refresh();
  }
  function begin(data) {
    ui.view().walker.stop();
    ui.show("");
    page = 0;
    scene = data;
    tiles = null;
    error = "";
    prompt.hidden = true;
    document.body.classList.add("talking");
    dialog.hidden = false;
    draw();
  }
  function beginPrologue(data, done) {
    openingDone = done ?? null;
    begin({ ...data, prologue: true, locked: true });
  }
  function draw() {
    const task = scene.task;
    const [who, line] = scene.pages[page].split("｜");
    const person = faces.indexOf(who);
    const last = page === scene.pages.length - 1;
    const puzzle = task?.puzzle;
    const roleLabel = person >= 0 ? roles[person] : (scene.cast?.[who] ?? "");
    let body = `<div class="speech">${person >= 0 ? avatar(person) : ""}<div><small>${scene.title}　·　${page + 1} / ${scene.pages.length}</small><b>${who}${roleLabel ? "<em>" + roleLabel + "</em>" : ""}</b><p>${line}</p></div></div>`;
    let actions = "";
    if (tiles) {
      const water = puzzle === "canal",
        recipe = recipes[puzzle];
      const done = solved(puzzle, tiles);
      body = `<div class="puzzle"><small>空头郡主　/　${task.title}</small><h3>${water ? "疏通水渠" : puzzle === "join" ? "拼合桥面" : puzzle === "herb" ? "照笺采药" : "拓下碑文"}</h3><p>${recipe?.hint ?? "点击竹节旋转渠板，接通两端。青色代表水已流过。"} </p>
        ${water ? waterBoard(tiles) : `<div class="tiles">${recipe.tiles.map((word, i) => command("tile:" + i, word + (tiles.includes(i) ? "　✓" : ""), tiles.includes(i) ? "picked" : "")).join("")}</div>`}
        <p class="answer">${done ? "已完成 · " + task.reward : error || (water ? "从左侧中间一格开始引水" : tiles.map((i) => recipe.tiles[i]).join(" → ") || "按顺序点选上方物件")}</p></div>`;
      actions =
        command("puzzle", "重新来过") +
        (done ? command("proceed", task.action + "　E", "confirm") : "");
    } else if (last && task?.choices) {
      actions = task.choices
        .map(([id, label, help]) =>
          command(
            "choose:" + id,
            label + "<small>" + help + "</small>",
            "option",
          ),
        )
        .join("");
    } else {
      if (page > 0) actions += command("previous", "上句");
      actions += command(
        "proceed",
        (!last ? "下句" : puzzle ? "动手试试" : (scene.action ?? "告辞")) +
          "　<kbd>E</kbd>",
        "confirm",
      );
    }
    const close = scene.locked ? "" : command("leave", "×", "leave");
    dialog.innerHTML = `<article role="dialog" aria-modal="true" aria-label="${scene.title}" class="paper ${tiles ? "board" : ""}${scene.prologue ? " prologue-sheet" : ""}">${close}${body}<div class="answers">${actions}</div></article>`;
    if (close) q(".leave").setAttribute("aria-label", "暂时离开");
  }
  function approach(id, sellId, tab) {
    ui.play();
    if (explorePlaces[id] && distance(p, id) > 22 && ui.travelTo)
      return ui.travelTo(id);
    const arrive = !locations[id]
      ? null
      : canEnter(id)
        ? () => ui.enterInterior(id, { shop: true, sellId, tab })
        : () => ui.show("bag", { key: id, sellId, tab });
    if (distance(p, id) <= reach) return arrive ? arrive() : interact(id);
    const [, x, z] = places[id];
    ui.view().walker.go(x, z, id, arrive);
  }
  function approachEntrance(id) {
    if (!places[id]) return;
    ui.play();
    if (distance(p, id) <= reach) return interact(id);
    const [, x, z] = places[id];
    ui.notify("前往" + places[id][0] + "门口 · 到了再按 E 或点「入屋」");
    ui.view().walker.go(x, z, id);
  }
  function interact(id = interactions(p)) {
    if (!id || !ui.playing() || distance(p, id) > reach) return;
    const spot = explorePlaces[id];
    if (spot) {
      // 有室内页的外景（九处新门面、县衙、兵器库、馒头铺等）走到门额前按 E 入屋；
      // 没有室内页的南市新街、马棚仍读风物页。门额提示会标「入屋」。
      if (canEnter(id)) return ui.enterInterior(id);
      return begin({ title: spot.name, pages: spot.pages });
    }
    if (locations[id]) {
      if (canEnter(id)) return ui.enterInterior(id);
      return ui.show("bag", { key: id });
    }
    const task = objective(p);
    if (task?.at.includes(id))
      return begin({
        id,
        task,
        title: task.title,
        pages: task.pages,
        action: task.action,
      });
    if (letters[id] && !p.notes.includes(id))
      return begin({
        id,
        title: "河工旧札",
        pages: ["故人旧札｜" + letters[id]],
        action: "收入行囊",
        effect: () => readNote(p, id),
      });
    if (id === "home" && finished(p, "house"))
      return begin({
        title: "杏花小院",
        pages: ["诗落凝｜灯油还够一晚。歇到明早辰时，镇上也会结算一天的收支。"],
        action: "安寝至明早",
        effect: () => {
          advance(s, 24 - s.hour + 7);
          return "一夜好眠，已是次日辰时";
        },
      });
    if (id === "stall" && finished(p, "open")) {
      const ready = p.meal !== s.day && p.coins >= 2;
      return begin({
        title: "同渡面摊",
        pages: [
          "杜芸｜" +
            (ready
              ? "花两文私钱，替下一位过桥的人留一碗面吧。今日可添 2 点民心和 2 点情谊。"
              : p.meal === s.day
                ? "今天已经有人替你留面了，明儿再来。"
                : "去做份委托挣些私钱，回来再请客吧。"),
        ],
        action: ready ? "付 2 文私钱" : "告辞",
        effect: ready ? () => eat(s) : null,
      });
    }
    const n = places[id][3];
    if (n !== undefined) {
      const greeting =
        p.fame >= 150
          ? "昭宁郡主，"
          : p.fame >= 100
            ? "贤名郡主，"
            : p.fame >= 35
              ? "云溪郡主，"
              : "京里来的小郡主，";
      begin({
        title: rank(p) + " · 闲话",
        pages: [
          faces[n] +
            "｜" +
            greeting +
            smallTalk[n][Number(finished(p, bondFlags[n]))],
        ],
      });
    }
  }
  function puzzle() {
    tiles = scene.task.puzzle === "canal" ? [...canals] : [];
    error = "";
    draw();
  }
  function proceed(choice) {
    if (!scene) return;
    if (page < scene.pages.length - 1) {
      page++;
      return draw();
    }
    const { task, id } = scene;
    if (task?.choices && !choice) return;
    if (task?.puzzle && !tiles) return puzzle();
    if (task && !solved(task.puzzle, tiles)) return;
    if (scene.prologue) {
      const done = openingDone;
      openingDone = null;
      shut();
      done?.();
      return;
    }
    const before = rank(p);
    let msg = task ? complete(s, id, tiles, choice) : scene.effect?.();
    if (msg) {
      if (rank(p) !== before) msg += " · 晋为" + rank(p);
      record(s, msg);
      ui.save();
      ui.notify(msg);
    }
    if (task?.id === "festival" && msg) {
      scene = {
        title: "卷一完 · 归雁灯会·实封",
        pages: [
          "归雁实封｜桥通了，田里有了水，临水坊又飘出面香。三口之家在此落户，云溪人开始把昭宁郡主叫作“咱们郡主”。",
          "苏砚｜从今夜起，云溪实封于昭宁郡主。她开的不只是一座桥、一片田、一间铺子，更把这块空头封地经营成了百姓愿意住下来的地方。",
          "诗落凝｜他们说京里来的空头郡主懂什么修桥治田。如今桥灯亮着，田里的水也亮着。明日仍可走访乡邻、寻找河工旧札、经营封地——这座城的事，我接住了。",
        ],
        action: "留在云溪",
      };
      scene.finale = true;
      page = 0;
      tiles = null;
      return draw();
    }
    const wasFinale = scene?.finale;
    shut();
    if (wasFinale) ui.notify("卷二《临江水脉》已开启：按 J 翻开手记，启程临江。");
  }
  function handle(cmd, arg) {
    if (!dialog.hidden) {
      switch (cmd) {
        case "leave":
          shut();
          break;
        case "previous":
          page--;
          draw();
          break;
        case "proceed":
          proceed();
          break;
        case "choose":
          proceed(arg);
          break;
        case "puzzle":
          puzzle();
          break;
        case "tile": {
          const type = scene.task.puzzle,
            i = Number(arg);
          error = "";
          if (type === "canal") tiles[i] = rotate(tiles[i]);
          else if (!solved(type, tiles)) {
            const recipe = recipes[type];
            if (recipe.answer[tiles.length] === i) tiles.push(i);
            else {
              tiles = [];
              error = recipe.error;
            }
          }
          draw();
          break;
        }
      }
      return true;
    }
    if (cmd === "guide") {
      if (ui.view().walker.moving) ui.view().walker.stop();
      else approach(closest(p, objective(p).at));
    } else if (cmd === "approach") approach(arg);
    else if (cmd === "review") {
      const step = steps.find((t) => t.id === arg);
      begin({
        title: "回顾 · " + step.title,
        pages: step.pages,
        action: "合上手记",
      });
    } else if (cmd === "toggle") ui.toggle();
    else if (cmd === "story" || cmd === "bag") ui.show(cmd);
    else return false;
    return true;
  }
  prompt.onclick = () => interact();
  return {
    hud,
    status,
    section,
    handle,
    interact,
    approach,
    approachEntrance,
    beginPrologue,
    shut,
    proceed,
    benefits,
    get active() {
      return !dialog.hidden;
    },
    get finale() {
      return scene?.finale;
    },
    get opening() {
      return !!scene?.prologue && !dialog.hidden;
    },
  };
}
