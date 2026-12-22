import { defineExtraRoom } from "./extra-room-kit.js";

// 倚翠楼二层、三层。一层在 QINGLAN_EXTRA_INTERIORS.qinglanQinglou；
// 三层之间用工作/操作按钮上下，列表只显示一层入口。
export const QINGLOU_FLOORS = Object.freeze({
  qinglanQinglou2: defineExtraRoom("qinglanQinglou2", "qinglan", {
    floorParent: "qinglanQinglou",
    prevFloor: "qinglanQinglou",
    nextFloor: "qinglanQinglou3",
    name: "倚翠楼 · 二层观舞",
    seal: "舞",
    subtitle: "轻袖回风",
    keeper: "柳烟",
    role: "二层领舞",
    badgeTitle: "二层观舞",
    badgeNote: "在舞镜前理袖",
    greeting:
      "二层的灯更柔，地板上留着一圈月白的光。客官来得巧，姐妹们正练新排的《落星照影》，水袖一展，像湖上的风吹过。",
    shopLabel: "下一层 · 回听曲厅",
    shopReply: "柳烟笑着替你撩开珠帘：“楼下琵琶正热，客官慢些走。”",
    workLabel: "上三层 · 听云舒琴",
    workReply:
      "柳烟抬眼望了望楼上：“云舒姐姐今日在。客官上去时脚步轻些，她的琴最怕惊。”",
    chatter: [
      "水袖要甩得圆，像一轮月。",
      "素素，琴声再慢些。",
      "这一折舞，还差最后一转。",
    ],
    footKicker: "倚翠楼 · 二层观舞",
    footNote: "柳烟领着舞姬们理袖，素素在窗下抚琴",
    accent: "#7b3f4d",
    helper: {
      name: "素素",
      role: "二层琴师",
      lines: [
        "这一折要慢些，舞袖才落得好看。",
        "琴弦刚调过，柳烟姐姐只管跳。",
        "二楼的窗开着，能听见落星湖的水声呢。",
      ],
    },
  }),
  qinglanQinglou3: defineExtraRoom("qinglanQinglou3", "qinglan", {
    floorParent: "qinglanQinglou",
    prevFloor: "qinglanQinglou2",
    name: "倚翠楼 · 三层琴室",
    seal: "琴",
    subtitle: "月照花魁",
    keeper: "云舒",
    role: "三层头牌花魁",
    badgeTitle: "三层头牌",
    badgeNote: "在帘后抚琴",
    greeting:
      "能登到三层的人不多。这里没有外头的曲谱，只有我自己写的几首。客官若想听，就先坐下——今夜，你想听山，还是听湖？",
    shopLabel: "下一层 · 观舞阁",
    shopReply:
      "云舒轻轻抬手，青鸾替你打起帘子：“楼下舞正酣，客官慢行。若还想听琴，改日再来。”",
    workLabel: "请云舒弹一曲",
    workReply:
      "云舒指尖轻落，琴声像月色漫过湖面：“这一曲叫《归舟》。有人等船，有人等信，也有人等一个肯为自己停一停的人。”",
    chatter: [
      "琴要慢，灯要暗，人才听得见自己。",
      "青鸾，把窗外的月色留一半。",
      "今日的琴音，和往日不太一样。",
    ],
    footKicker: "倚翠楼 · 三层琴室",
    footNote: "云舒在帘后抚琴，青鸾在香炉与茶案间轻手轻脚地侍候",
    accent: "#7b3f4d",
    helper: {
      name: "青鸾",
      role: "三层侍女",
      lines: [
        "姑娘的琴要配淡茶，浓了就夺味。",
        "三层的帘子，只在客官来时才卷。",
        "这炉香是今晨新添的，味正好。",
      ],
    },
  }),
});
