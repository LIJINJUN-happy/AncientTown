// 卷二至卷五的卷内小游戏。每个活动只改变当前页面的临时状态，不直接读写存档；
// 全部做对后，volume-story.js 才允许这一步“落笔收束”。旧档不需要补任何字段。
export const volumeActivities = Object.freeze({
  "v2-02": {
    type: "sort",
    title: "两本船号",
    prompt:
      "水关只有一道闸。把船号分别送到该靠的岸：粮船要卸在南岸，客渡要在北岸接人。",
    bins: [
      { id: "south", label: "南岸货埠" },
      { id: "north", label: "北岸客埠" },
    ],
    items: [
      { id: "grain-boat", label: "粮船 · 临江仓", bin: "south" },
      { id: "passenger-boat", label: "客渡 · 柳溪渡", bin: "north" },
    ],
    success:
      "粮船归南岸，客渡归北岸。水关按船号放行，卖鱼老汉也不必再猜谁先走。",
    wrong: "船号和岸口对不上：粮船靠南岸卸粮，客渡在北岸接人。",
  },
  "v2-07": {
    type: "turn",
    title: "灯位三移",
    prompt:
      "点击灯罩，把灯口转到该照的方向：水关灯照南桥洞，南水巷灯照东桥洞，湖心灯照北岸渡口。",
    directions: ["北", "东", "南", "西"],
    dials: [
      {
        id: "gate-lamp",
        label: "水关灯",
        goal: "要照南桥洞",
        answer: 2,
        start: 1,
      },
      {
        id: "lane-lamp",
        label: "南水巷灯",
        goal: "要照东桥洞",
        answer: 1,
        start: 3,
      },
      {
        id: "island-lamp",
        label: "湖心灯",
        goal: "要照北岸渡口",
        answer: 0,
        start: 2,
      },
    ],
    success: "三处灯都照对了。桥洞、南水巷和北岸渡口，在夜雾里终于各有一盏灯。",
  },
  "v2-11": {
    type: "order",
    title: "三声旧约",
    prompt: "钟声有先有后。按一年三月的旧约，把三声钟依次敲出来。",
    options: [
      { id: "watch", label: "守夜" },
      { id: "safe", label: "安渡" },
      { id: "return", label: "归舟" },
    ],
    order: ["safe", "return", "watch"],
    success: "一声安渡，二声归舟，三声守夜。钟虽补过裂，声还是没忘。",
    wrong: "钟声敲乱了。先报安渡，再报归舟，最后一声留给守夜的人。",
  },
  "v2-15": {
    type: "select",
    title: "写下同舟约",
    prompt: "《同舟约》里真正要写、也要做得到的有三条。把三条挑出来，再落印。",
    options: [
      { id: "lamp-slots", label: "水关三处灯位定下来，夜航灯班轮值" },
      { id: "grain-house", label: "义仓每旬公开，湿谷当众验、当众记" },
      { id: "gates", label: "雨前三道闸先保什么，当众写明" },
      { id: "one-vote", label: "五席议事时，由郡主一人替大家举手表决" },
      { id: "salt-monopoly", label: "灯捐交给一家盐号包办，省得每逢灯节再核" },
      { id: "nameless", label: "长明灯下的无名册，不必再补名字" },
    ],
    answers: ["lamp-slots", "grain-house", "gates"],
    success:
      "灯位、灯班、义仓旬账与三道闸的顺序都入了约。临江的事，往后要在灯下说清楚。",
    wrong:
      "同舟约不是一家之约：五席要自己表决，灯捐要公开，无名册也要补上名字。再挑一次。",
  },
  "v3-04": {
    type: "order",
    title: "被撕掉的一页",
    prompt:
      "砚生只背下半页残字。按灯谱那一页的次序拼回去：先记人，再记欠，最后记怎么抵。",
    options: [
      { id: "names", label: "一列矿工的名字" },
      { id: "wages", label: "欠工钱三月" },
      { id: "oil", label: "以灯油抵" },
      { id: "seal", label: "县里书办盖过朱砂印" },
    ],
    order: ["names", "wages", "oil"],
    success: "矿工的名字、三月欠薪、灯油抵账。被藏起来的一页，终于重新见了光。",
    wrong:
      "这不是那一页的顺序。先写矿工的名字，再写三月欠薪，最后才是灯油抵账。",
  },
  "v3-07": {
    type: "sort",
    title: "印泥里的砂",
    prompt:
      "把四条线索分别放进「县衙真印」和「矿洞假印」两边。真印用朱砂，假印沾着湿矿泥与矿砂。",
    bins: [
      { id: "real", label: "县衙真印" },
      { id: "fake", label: "矿洞假印" },
    ],
    items: [
      { id: "cinnabar", label: "朱砂印泥，印面清楚", bin: "real" },
      { id: "sand", label: "印泥里混着矿砂", bin: "fake" },
      { id: "damp", label: "印色潮软，像刚从矿洞边按下去", bin: "fake" },
      { id: "rule", label: "县里的封山令本该盖朱砂印", bin: "real" },
    ],
    success:
      "朱砂真印、矿泥假令，一对就分清了。老唐认出的那粒砂，正是封山令盖不住的破绽。",
    wrong:
      "还有线索归错了边：县衙县印用朱砂；带矿砂、沾潮泥的才是矿洞边按下的假印。",
  },
  "v3-13": {
    type: "turn",
    title: "在望楼试风",
    prompt:
      "灯口要迎着风：望楼灯迎东风，矿道口灯迎北风，水磨灯迎南风。点击灯罩旋转。",
    directions: ["北", "东", "南", "西"],
    dials: [
      {
        id: "tower-lamp",
        label: "望楼风灯",
        goal: "迎东风",
        answer: 1,
        start: 0,
      },
      {
        id: "mine-lamp",
        label: "矿道口灯",
        goal: "迎北风",
        answer: 0,
        start: 3,
      },
      {
        id: "mill-lamp",
        label: "水磨灯",
        goal: "迎南风",
        answer: 2,
        start: 1,
      },
    ],
    success: "三盏风灯都迎上了风。望楼那只照见山道，也照见矿口回来的人。",
  },
  "v3-17": {
    type: "select",
    title: "按同灯约调粮",
    prompt: "雨要来了。按《同灯约》的老规矩，选出三条正确的调度办法。",
    options: [
      { id: "q-tower", label: "青岚先亮望楼风灯，替粮路照山道" },
      { id: "l-gate", label: "临江先开水关，让粮船先过" },
      { id: "y-grain", label: "云溪最后腾出粮仓三成，补缺口" },
      { id: "wait-yunxi", label: "三镇都等云溪一家发令再动" },
      { id: "seal-road", label: "先把青岚山道全封住，谁也不许走" },
      { id: "big-boat", label: "谁的船大，就先给谁放行" },
    ],
    answers: ["q-tower", "l-gate", "y-grain"],
    success: "风灯、水关、粮仓，一处接一处。三镇把雨前的路接了起来。",
    wrong:
      "同灯约不是让三镇等一家发令，也不是让大船先走。照路、开闸、补仓，缺一不可。",
  },
  "v4-07": {
    type: "balance",
    title: "盐仓校秤",
    prompt:
      "一斤标准盐是十六两。盘里放着一斤盐，右边只能取两枚秤砣。选哪两枚，才能把秤杆校平？",
    unit: "两",
    target: 16,
    pickCount: 2,
    weights: [
      { id: "nine", label: "九两", value: 9 },
      { id: "seven", label: "七两", value: 7 },
      { id: "six", label: "六两", value: 6 },
      { id: "five", label: "五两", value: 5 },
      { id: "four", label: "四两", value: 4 },
    ],
    answer: ["nine", "seven"],
    success:
      "九两加七两，正是一斤十六两。秤杆平了，十年里那半指的偏差再也藏不住。",
    wrong: "这两枚合起来不是十六两。再校一遍：一斤为十六两，只取两枚秤砣。",
  },
  "v4-11": {
    type: "sort",
    title: "三道风线",
    prompt: "北沙盐道的沙脊上留着三道旧痕，老把式凭它们认路。把每一道痕同它的名字对上。",
    bins: [
      { id: "ebb", label: "旱风线" },
      { id: "eddy", label: "回风线" },
      { id: "home", label: "归队线" },
    ],
    items: [
      { id: "low-line", label: "最靠里那道：被最长的旱风磨得发白", bin: "ebb" },
      { id: "curl-line", label: "沙窝里拐了弯那道：风卷沙回旋留下的", bin: "eddy" },
      { id: "night-line", label: "最外一道：夜归盐队望见望沙亭风灯前要认的", bin: "home" },
    ],
    success:
      "旱风线记年岁，回风线记风向，最外一道留给夜归的盐队。北沙盐道的旧风口就在脚下。",
    wrong: "三道旧痕各有名字：旱风磨出的线、在沙窝回旋的线、夜归盐队认的线。再对一遍。",
  },
  "v4-14": {
    type: "order",
    title: "三声鼓语",
    prompt: "旧茶客把鼓语刻在碗底。按先后把三声鼓点排好。",
    options: [
      { id: "return", label: "报归" },
      { id: "tide", label: "报盐" },
      { id: "boat", label: "报队" },
    ],
    order: ["tide", "boat", "return"],
    success: "一声报盐，二声报队，三声报归。鼓声传过沙脊，北沙盐道上的人就听得见。",
    wrong: "顺序不对：第一声报盐，第二声报队，最后才是报归。",
  },
  "v4-16": {
    type: "select",
    title: "盐秤公议的规矩",
    prompt:
      "《回声约》里关于盐秤、车队和夜归的规矩，哪些该当众立下？选出四条。",
    options: [
      { id: "three-checks", label: "盐秤每年三校，校秤时盐工可在旁看" },
      { id: "public-loss", label: "盐罐里的损耗要当众记" },
      {
        id: "boat-rotation",
        label: "夜队、客队、运盐车队要排班，不能年年都让盐号先走",
      },
      { id: "old-lamps", label: "北沙盐道旧风口的灯位，留给夜归的人" },
      { id: "private-scale", label: "秤星由盐号自己刻，旁人不得过问" },
      { id: "quiet-loss", label: "盐罐的损耗只记在账房心里" },
    ],
    answers: ["three-checks", "public-loss", "boat-rotation", "old-lamps"],
    success:
      "盐秤、盐罐、车队班次、旧风口的灯位，一条条写进《回声约》。秤杆从此不只称盐，也称规矩。",
    wrong:
      "盐秤公议要把秤、损耗、车队班次和归路都摆在明处；不能交回盐号一家自己管。",
  },
  "v5-04": {
    type: "select",
    title: "说书人的大话",
    prompt:
      "茶楼把郡主说成了会呼风唤雨的人。挑出三件四镇真正做过的事，让传说落回名字。",
    options: [
      { id: "lu-boat", label: "陆舟撑渡船，载过归乡的人" },
      { id: "gu-bridge", label: "顾青合上归雁桥的榫" },
      { id: "zhu-drum", label: "祝九敲响石鼓，把盐队唤回镇" },
      { id: "one-wave", label: "昭宁郡主一挥手，四镇灯齐亮" },
      { id: "drum-self", label: "石鼓无风自响，听郡主号令" },
      { id: "move-river", label: "郡主一口气把一江水搬进田里" },
    ],
    answers: ["lu-boat", "gu-bridge", "zhu-drum"],
    success:
      "桥、船、鼓，都是有人亲手做的。传说轻飘飘，名字和手上的活才落地有声。",
    wrong:
      "桥是顾青合的，船是陆舟撑的，鼓是祝九敲的。再挑一次，只留人手做成的事。",
  },
  "v5-07": {
    type: "order",
    title: "补回缺页",
    prompt:
      "把北河闸簿缺掉的时间顺序补回来：先有水情，后有当值人的动作，最后才有秋粮报损。",
    options: [
      { id: "flood", label: "北河水位过线三寸，仍在上涨" },
      { id: "evacuate", label: "靖王下令先叫走闸下七户" },
      { id: "open", label: "再开北河减水闸" },
      { id: "report", label: "北岸皇庄秋粮报损的折子送进京" },
    ],
    order: ["flood", "evacuate", "open", "report"],
    success: "水位、七户、开闸、报损——旧档按时间重新落了笔。",
    wrong: "顺序还不对：先看水位，再撤人，再开闸；皇庄的报损是之后的事。",
  },
  "v5-13": {
    type: "sort",
    title: "殿上名册",
    prompt: "把八件凭据归回各自的乡镇（每镇两件）。",
    bins: [
      { id: "yunxi", label: "云溪" },
      { id: "linjiang", label: "临江" },
      { id: "qinglan", label: "青岚" },
      { id: "shigu", label: "石鼓" },
    ],
    items: [
      { id: "bridge-mark", label: "归雁桥桩上的水位线", bin: "yunxi" },
      { id: "ferry-book", label: "记着「同渡归家」的渡簿", bin: "yunxi" },
      { id: "same-boat", label: "《同舟约》五席签押", bin: "linjiang" },
      { id: "night-lamps", label: "水关三处夜航灯位", bin: "linjiang" },
      { id: "old-lamp-book", label: "书院旧灯谱的「骨」字页", bin: "qinglan" },
      { id: "hundred-trades", label: "百工碑廊的矿工名字拓片", bin: "qinglan" },
      { id: "echo-book", label: "《回声约》与盐秤公议的签押", bin: "shigu" },
      { id: "sailbook", label: "望沙亭的夜行名册", bin: "shigu" },
    ],
    success:
      "四镇各两册，八件凭据分别归卷。殿上的名册，终于翻出了每座镇自己的笔迹。",
    wrong: "有凭据放错镇了。看每件东西上的地名、人名，再归一次。",
  },
  "v5-14": {
    type: "select",
    title: "陈情的四条",
    prompt: "谢执中问：乡约能不能越过官府？请挑出诗落凝答法里的四条。",
    options: [
      { id: "archive", label: "有司收档" },
      { id: "legal", label: "县衙依法受理" },
      { id: "objection", label: "异议留名可查" },
      { id: "trial", label: "试办一年，年终容四镇再开公议" },
      { id: "bypass", label: "乡约可以不受县衙管" },
      { id: "ignore-court", label: "朝廷从此不再过问四镇" },
      { id: "no-ledger", label: "百姓按了手印，便不必再入官档" },
    ],
    answers: ["archive", "legal", "objection", "trial"],
    success:
      "收档、依法受理、异议留名、年终公议——王法和四镇的章程，终于有了可以同案保存的一页。",
    wrong:
      "郡主要的不是让乡约越过王法，而是让四镇的公议能备案、能查、能被复核。再挑一次。",
  },
});

export function activityForStep(stepId) {
  return volumeActivities[stepId] || null;
}

const cloneState = (state) => JSON.parse(JSON.stringify(state));
const sameSet = (a, b) =>
  a.length === b.length &&
  new Set(a).size === a.length &&
  a.every((value) => b.includes(value));

export function activityInitialState(activity) {
  switch (activity?.type) {
    case "order":
    case "select":
    case "balance":
      return { picked: [] };
    case "sort":
      return { placed: {} };
    case "turn":
      return { turns: activity.dials.map((dial) => dial.start ?? 0) };
    default:
      return {};
  }
}

// 给回归测试和攻略提示用的“做对了的状态”；不参与正常存档。
export function activitySolutionState(activity) {
  switch (activity?.type) {
    case "order":
      return { picked: [...activity.order] };
    case "select":
      return { picked: [...activity.answers] };
    case "sort":
      return {
        placed: Object.fromEntries(
          activity.items.map((item) => [item.id, item.bin]),
        ),
      };
    case "turn":
      return { turns: activity.dials.map((dial) => dial.answer) };
    case "balance":
      return { picked: [...activity.answer] };
    default:
      return {};
  }
}

export function activitySolved(activity, state) {
  if (!activity || !state) return false;
  switch (activity.type) {
    case "order":
      return (
        Array.isArray(state.picked) &&
        state.picked.length === activity.order.length &&
        state.picked.every((id, index) => id === activity.order[index])
      );
    case "select":
      return (
        Array.isArray(state.picked) && sameSet(state.picked, activity.answers)
      );
    case "sort":
      return activity.items.every(
        (item) => state.placed?.[item.id] === item.bin,
      );
    case "turn":
      return activity.dials.every(
        (dial, index) =>
          (((state.turns?.[index] ?? 0) % 4) + 4) % 4 === dial.answer,
      );
    case "balance":
      return (
        Array.isArray(state.picked) &&
        state.picked.length === activity.pickCount &&
        activity.weights
          .filter((weight) => state.picked.includes(weight.id))
          .reduce((sum, weight) => sum + weight.value, 0) === activity.target
      );
    default:
      return false;
  }
}

// 返回新状态与一句给界面用的反馈；不修改传入的状态。
export function advanceVolumeActivity(activity, state, action) {
  if (!activity || !state) return { state, message: "" };
  if (activitySolved(activity, state))
    return { state, message: activity.success || "" };
  const next = cloneState(state);
  let message = "";
  switch (activity.type) {
    case "order": {
      const expected = activity.order[next.picked.length];
      if (action.id === expected) next.picked.push(action.id);
      else {
        next.picked = [];
        message = activity.wrong || "次序不对，重新排一次。";
      }
      break;
    }
    case "select": {
      const at = next.picked.indexOf(action.id);
      if (at >= 0) next.picked.splice(at, 1);
      else next.picked.push(action.id);
      if (
        !activitySolved(activity, next) &&
        next.picked.length === activity.answers.length
      )
        message = activity.wrong || "再对照一遍，有些条目不该选。";
      break;
    }
    case "sort":
      next.placed[action.item] = action.bin;
      if (
        !activitySolved(activity, next) &&
        activity.items.every((item) => next.placed[item.id])
      )
        message = activity.wrong || "还有凭据放错了地方。";
      break;
    case "turn": {
      const index = activity.dials.findIndex((dial) => dial.id === action.id);
      if (index >= 0) next.turns[index] = ((next.turns[index] ?? 0) + 1) % 4;
      break;
    }
    case "balance": {
      const at = next.picked.indexOf(action.id);
      if (at >= 0) next.picked.splice(at, 1);
      else if (next.picked.length < activity.pickCount)
        next.picked.push(action.id);
      else message = activity.wrong || "只能取规定枚数的秤砣。";
      if (
        !activitySolved(activity, next) &&
        next.picked.length === activity.pickCount
      )
        message = activity.wrong || "秤杆还没平。";
      break;
    }
  }
  const solved = activitySolved(activity, next);
  return { state: next, message: solved ? activity.success || "" : message };
}
