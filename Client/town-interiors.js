import {
  buildHudongEmbroideryInterior,
  buildLinjiangFishHouseInterior,
  buildQinglanInnInterior,
  buildQinglanMillInterior,
  buildQinglanStoneShopInterior,
  buildTingchaoInterior,
} from "./town-interior-rooms.js";
import {
  LINJIANG_EXTRA_INTERIORS,
  QINGLAN_EXTRA_INTERIORS,
} from "./town-extra-interiors.js";
import { TOWN_EXTRA_BUILDERS } from "./town-extra-builders.js";
import {
  LINJIANG_CIVIC_INTERIORS,
  QINGLAN_CIVIC_INTERIORS,
} from "./civic-interiors.js";
import { CIVIC_INTERIOR_BUILDERS } from "./civic-builders.js";
import { SHIGU_INTERIORS } from "./shigu-interiors.js";
import { SHIGU_INTERIOR_BUILDERS } from "./shigu-interior-builders.js";

// 青岚、临江两镇各三间可进入的特色屋子。
// 这里的 id 与云溪的 INTERIORS 分开，只挂到各自 town-page.js 的室内页上；
// spotId 对应 othertowns.js 里已有的风物路牌，点开那块路牌即可「进入」。
const QINGLAN_BASE_INTERIORS = Object.freeze({
  qinglanInn: Object.freeze({
    id: "qinglanInn",
    townId: "qinglan",
    spotId: "qinglanInn",
    name: "青岚驿",
    seal: "驿",
    area: "青岚镇",
    subtitle: "望楼风灯",
    keeper: "柳伯",
    role: "驿掌柜",
    badgeTitle: "今日驿掌柜",
    badgeNote: "在柜台后给猎叉上油",
    greeting:
      "外头山风凉，快进来暖暖手。青岚驿前堂兼着山货栈，歇脚、问路、挑山货都在这儿。望楼上的灯一亮，再晚的山路也有个盼头。",
    exitLabel: "回到青岚驿门口",
    shopLabel: "看看山货 · 松脂菌干",
    workLabel: "问问山道近况",
    footKicker: "青岚驿 · 前堂山货栈",
    footNote: "柳伯在柜台后上油，阿竹在货架间理山货",
    accent: "#6d513b",
    workReply:
      "山道近来不安静，过了松林坳就别独行。真要去，火把、干粮和厚衣裳都得备齐；驿里新上了油的猎叉，也能借你瞧瞧。",
    shopReply:
      "这排是今秋新采的松脂，那篮是晒干的菌子。山楂糕给小孩子解馋，带一包回去，路上也有个甜头。",
  }),
  qinglanMill: Object.freeze({
    id: "qinglanMill",
    townId: "qinglan",
    spotId: "shuimo",
    name: "青岚水磨",
    seal: "磨",
    area: "青岚镇",
    subtitle: "水轮吱呀",
    keeper: "甘泉",
    role: "磨坊主",
    badgeTitle: "今日磨坊主",
    badgeNote: "在柜台后称量荞麦面",
    greeting:
      "听这水声，就晓得今日的磨转得稳。溪水推着大木轮，新荞麦刚磨出来，面细得很。客官是来称面，还是坐坐喝碗热汤？",
    exitLabel: "回到青岚水磨门口",
    shopLabel: "买一袋现磨荞麦面",
    workLabel: "问问今日磨了什么",
    footKicker: "青岚水磨 · 荞麦柜",
    footNote: "甘泉在柜后称面，阿荞在石磨与水轮间添粮",
    accent: "#46694f",
    workReply:
      "今早磨的是新收的荞麦，面细不粘牙。溪水足，石磨转得稳，午前还能再出一盘。",
    shopReply:
      "甘泉替你装了一袋刚磨的荞麦面，又添了半包炒青豆：“拿回去擀面也好，煮糊糊也好，山里的吃食就图个实在。”",
  }),
  qinglanStoneShop: Object.freeze({
    id: "qinglanStoneShop",
    townId: "qinglan",
    spotId: "caishichang",
    name: "青岚石作",
    seal: "石",
    area: "青岚镇",
    subtitle: "凿石成器",
    keeper: "石凿",
    role: "石作匠师",
    badgeTitle: "今日匠师",
    badgeNote: "在石坯前下錾",
    greeting:
      "叮叮当当的，别嫌吵。你瞧这块青石的纹路，顺纹下錾才不吃力。石臼、石磨、刻字的碑面，咱们青岚人用的石器多半从这儿出去。",
    exitLabel: "回到青岚采石场门口",
    shopLabel: "看看石器 · 石臼石磨",
    workLabel: "请石凿看看料子",
    footKicker: "青岚石作 · 石器订做",
    footNote: "石凿在石坯后下錾，阿砾在工房里清点石料",
    accent: "#736957",
    workReply:
      "这块青石纹路顺，够打一方茶台。若要刻字，先挑好碑面，再顺纹下錾，急不得。",
    shopReply:
      "墙边石臼、门旁石磨都是镇上人家订下的。你瞧这方小石狮，耳朵还没刻完呢。",
  }),
});

const LINJIANG_BASE_INTERIORS = Object.freeze({
  tingchao: Object.freeze({
    id: "tingchao",
    townId: "linjiang",
    spotId: "chaosheng",
    name: "听潮楼",
    seal: "潮",
    area: "临江镇",
    subtitle: "听潮书场",
    keeper: "潮生",
    role: "掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在茶酒柜后温壶",
    greeting:
      "客官来得正好，一楼书场刚开讲。临湖的窗子敞着，茶也滚了，酒也温了。先坐，听一段《落星湖记》再走。",
    exitLabel: "回到听潮楼门口",
    shopLabel: "听一段《落星湖记》",
    workLabel: "请潮生温一壶临江茶",
    footKicker: "听潮楼 · 一楼书场",
    footNote: "潮生在柜后温壶，阿涟在堂里上茶，闻声先生在台上说书",
    accent: "#2e5c65",
    workReply:
      "临湖的位子要等灯亮才最好。茶是新沏的，书也刚开场，客官坐下慢慢听。",
    shopReply:
      "醒木一拍，闻声先生正讲到那叶等了十年约的小舟。满堂茶客都静了，只听见窗外落星湖的水声。",
  }),
  hudongXiu: Object.freeze({
    id: "hudongXiu",
    townId: "linjiang",
    spotId: "hudong",
    name: "湖东绣坊",
    seal: "绣",
    area: "临江镇",
    subtitle: "针下生荷",
    keeper: "秀英",
    role: "绣娘",
    badgeTitle: "今日绣娘",
    badgeNote: "在绣架前走针",
    greeting:
      "快进来瞧瞧。湖东里的绣样，别的镇子可找不着：荷叶、浪花、并蒂莲，都从这一根针里生出来。你爱哪一色？",
    exitLabel: "回到湖东里巷口",
    shopLabel: "挑件临江衣饰 · 衣橱渠道",
    workLabel: "请秀英讲讲临江绣样",
    footKicker: "湖东绣坊 · 荷风绣样",
    footNote: "秀英在绣架前走针，阿莲在布架间理线",
    accent: "#386375",
    workReply:
      "你看这瓣荷花，要先用三色线打底，再一层层套针，才有水光。湖东里的女儿家，从小就学这个。",
    shopReply:
      "蓝印花布、荷风屏心、并蒂莲帕都在这儿。挑块料子，或坐下描个新花样也好。",
  }),
  yuhang: Object.freeze({
    id: "yuhang",
    townId: "linjiang",
    spotId: "yushi",
    name: "临江鱼行",
    seal: "鲜",
    area: "临江镇",
    subtitle: "今早到港",
    keeper: "老周",
    role: "鱼行掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在鱼柜后掌秤",
    greeting:
      "天还没亮，船就靠岸了，今日的鱼鲜着呢。你看哪尾活蹦乱跳，指给我，老周给你过秤。荷藕也是刚从西岸挖上来的。",
    exitLabel: "回到临江渔市门口",
    shopLabel: "挑一尾今早的鲜鱼",
    workLabel: "问问今早的鱼获",
    footKicker: "临江鱼行 · 今日鲜货",
    footNote: "老周在柜后掌秤，荷娘在鱼盆间添水",
    accent: "#2c5d69",
    workReply:
      "天没亮就下了网，鲫鱼、白鱼都还活蹦乱跳。若是熬汤，挑一尾两斤上下的最鲜。",
    shopReply:
      "老周从木盆里拎起一尾银鳞鱼：“看这鳃，红亮亮的，今早刚从落星湖里上来。要不要我替你收拾干净？”",
  }),
});

// 新补的外景每间都有同名风物路牌。给平面定义补上 spotId（楼层子场景除外），
// town-page.js 的 interiorBySpot 才能把外景门额上的路牌接到室内页。
const linkedExtras = (rooms) =>
  Object.fromEntries(
    Object.entries(rooms).map(([id, room]) => [
      id,
      room.floorParent ? room : { ...room, spotId: room.spotId ?? id },
    ]),
  );
export const QINGLAN_INTERIORS = Object.freeze({
  ...QINGLAN_BASE_INTERIORS,
  ...linkedExtras({
    ...QINGLAN_EXTRA_INTERIORS,
    ...QINGLAN_CIVIC_INTERIORS,
  }),
});
export const LINJIANG_INTERIORS = Object.freeze({
  ...LINJIANG_BASE_INTERIORS,
  ...linkedExtras({
    ...LINJIANG_EXTRA_INTERIORS,
    ...LINJIANG_CIVIC_INTERIORS,
  }),
});

export const TOWN_INTERIORS = Object.freeze({
  ...QINGLAN_INTERIORS,
  ...LINJIANG_INTERIORS,
  ...SHIGU_INTERIORS,
});

export const TOWN_INTERIOR_BUILDERS = Object.freeze({
  qinglanInn: buildQinglanInnInterior,
  qinglanMill: buildQinglanMillInterior,
  qinglanStoneShop: buildQinglanStoneShopInterior,
  tingchao: buildTingchaoInterior,
  hudongXiu: buildHudongEmbroideryInterior,
  yuhang: buildLinjiangFishHouseInterior,
  ...TOWN_EXTRA_BUILDERS,
  qinglanDaoist: CIVIC_INTERIOR_BUILDERS.qinglanDaoist,
  linjiangRiceWineShop: CIVIC_INTERIOR_BUILDERS.linjiangRiceWineShop,
  linjiangBuddhistTemple: CIVIC_INTERIOR_BUILDERS.linjiangBuddhistTemple,
  ...SHIGU_INTERIOR_BUILDERS,
});

export function interiorsForTown(townId) {
  return townId === "qinglan"
    ? QINGLAN_INTERIORS
    : townId === "linjiang"
      ? LINJIANG_INTERIORS
      : townId === "shigu"
        ? SHIGU_INTERIORS
      : {};
}
