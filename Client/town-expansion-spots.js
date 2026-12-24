import { QINGLAN_EXTERIOR } from "./qinglan-expansion.js";
import { LINJIANG_EXTERIOR } from "./linjiang-expansion.js";
import { QINGLAN_INTERIORS, LINJIANG_INTERIORS } from "./town-interiors.js";

// 露天农牧与梯田等仍没有室内页的风物，以及被室内页接走前的占位页文。
// pagesFor 会优先取 room；道教堂、米酒铺、佛寺现已入屋，下面三段仅作兜底。
const FACILITY_PAGES = {
  qinglanDaoist: [
    "道教堂｜青岚南岸的石阶尽头，一道青灰院墙围出小小的道院。檐下挂着八卦木牌，殿前铜炉里一线艾烟笔直升起。",
    "守殿道长｜“山静，水活，人便容易听见自己的心。客官不必求签，先在廊下坐一坐，听檐铃响过三声再走。”",
    "诗落凝｜青岚人向山讨生活，也向山问道。这座小小的道教堂，就立在山路与市声之间。",
  ],
  qinglanCattleShed: [
    "牛棚｜南岸西头的敞棚盖着山青瓦，木槽里添着新铡的草。两头黄牛在檐下慢慢反刍，鼻子喷出一小团白气。",
    "看守牛棚的汉子｜“春耕时它们比人还金贵。草要铡成寸段，水要清，夜里还得来看两回，牛才肯替你下地。”",
    "诗落凝｜棚边料香混着青草气，是山脚人家最踏实的一种味道。",
  ],
  qinglanSheepPen: [
    "羊圈｜木栅绕着石砌小圈，几头绵羊挨在一起，耳朵时不时抖一下。檐角挂着一串铃铛，羊走一步便清脆一响。",
    "照看羊群的老人｜“山上露水重，羊群清早出去，傍晚自会认得回圈的路。只要没有狼嚎，听见铃响就能安心。”",
    "诗落凝｜青岚的羊吃的是山坡上的百草，难怪连毛尖都带着山风。",
  ],
  qinglanTerraces: [
    "梯田｜五级石坎由北向南层叠抬高，最下一级引着清浅的山泉。新秧一行行插在水光里，风一过便齐齐弯下腰。",
    "巡田老农｜“这是我们照着旧坡一锄一石砌出来的。水从上头流下来，每块田都能分到一口；到秋天，整片坡都是金的。”",
    "诗落凝｜山把地让给了人，人又把山砌成了能长庄稼的阶。",
  ],
  linjiangBuddhistTemple: [
    "佛教寺庙｜殿宇立在西津坊南侧，白墙青瓦，两盏长明灯守在石阶旁。香炉里檀香细细，殿门半掩，钟声偶从深处传来。",
    "知客僧｜“本寺不设签筒，也不劝人布施。客官若累了，进殿歇歇脚，听一段钟声；心里静下来，就是最好的香火。”",
    "诗落凝｜江上的船来船往，庙里的灯却始终亮着，像替所有远行人留了一盏归灯。",
  ],
  linjiangRiceWineShop: [
    "米酒铺｜小铺当街摆着几口赭陶酒坛，坛口以红布木塞封着。白米酿的甜酒香气不烈，只在风里幽幽地招人。",
    "酒铺老板｜“这酒用湖田的新糯米，酒曲是自家留的老曲头。甜而不腻，后劲都在第二碗里，客官浅尝便知。”",
    "诗落凝｜江米、湖水与船歌，都被酿进了这一口清甜里。",
  ],
};

function pagesFor(id, room) {
  if (room)
    return [
      `${room.name}｜${room.greeting}`,
      `${room.keeper}｜${room.workReply}`,
      `${room.keeper}｜${room.shopReply}`,
    ];
  return FACILITY_PAGES[id];
}

function frontZ(entry, streetZ) {
  return entry.z < streetZ
    ? entry.z + entry.d / 2 + 0.78
    : entry.z - entry.d / 2 - 0.78;
}

export function extraTownSpots(townId) {
  // 石鼓镇（卷四）有自己的一套盐埠风物，不挂青岚 / 临江的扩建门面。
  if (townId !== "qinglan" && townId !== "linjiang") return [];
  const qinglan = townId === "qinglan";
  const list = qinglan ? QINGLAN_EXTERIOR : LINJIANG_EXTERIOR;
  const rooms = qinglan ? QINGLAN_INTERIORS : LINJIANG_INTERIORS;
  return list.map((entry) => {
    const room = rooms[entry.id];
    if (entry.gate)
      return {
        id: entry.id,
        name: entry.name,
        x: entry.x,
        z: entry.z,
        height: 3.2,
        pages: pagesFor(entry.id, room),
      };
    return {
      id: entry.id,
      name: entry.name,
      x: entry.x,
      z: frontZ(entry, qinglan ? 15.2 : 16),
      height: Math.max(1.15, (entry.floors ?? 1) * 1.65),
      pages: pagesFor(entry.id, room),
    };
  });
}
