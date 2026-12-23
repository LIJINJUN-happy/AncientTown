import * as T from "three";
import {
  addBox,
  addCandleStand,
  addCurio,
  addExtraFixed,
  addExtraKeeper,
  addExtraWalker,
  addHangingLamp,
  addPottedPlant,
  addRoundTeaTable,
  addShopCounter,
  addSign,
  addSphere,
  addSquareTable,
  addStools,
  addTeaPot,
  addTextileRoll,
  addViewWindow,
  addPlane,
  buildExtraRoom,
  canvasTexture,
  defineExtraRoom,
  linjiangPalette,
  makeExtraActors,
  mat,
  signTexture,
  viewTexture,
} from "./extra-room-kit.js";

// 云溪镇新增的九处可进入之所。它们不改变原有十八处镇务地标与主线坐标；
// 由主页面底部「入屋」面板和 ?interior=<id> 直达。每间都有主理与走动的伙计。
export const YUNXI_EXTRA_INTERIORS = Object.freeze({
  yunxiHotSpring: defineExtraRoom("yunxiHotSpring", "yunxi", {
    name: "云溪汤泉",
    seal: "泉",
    subtitle: "温汤沐浴",
    keeper: "白露",
    role: "汤泉掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在柜台后添药汤",
    greeting:
      "客官一路辛苦，先喝口姜茶暖暖胃。后头汤池刚换了山泉，艾草、陈皮和松针都备好了，泡一泡，肩头的寒气就散了。",
    shopLabel: "泡泡温泉 · 药浴方",
    shopReply:
      "白露把一包热乎乎的艾草药浴递到你手边：“泡足一刻钟，起来再喝碗姜汤。木牌押在柜上，别着凉。”",
    workLabel: "问问汤泉的讲究",
    workReply:
      "山泉要烧到微微烫手，再兑一瓢凉水。艾草祛寒，陈皮理气，松针清神；头回来，先泡脚再下池最稳妥。",
    chatter: [
      "汤要温着才好，水凉了可不成。",
      "今日的艾草是后山新割的。",
      "客官，歇脚牌可别弄丢了。",
    ],
    footKicker: "云溪汤泉 · 温汤沐浴",
    footNote: "白露在柜台后添药汤，阿萍在汤池与屏风间添巾",
    accent: "#416867",
    helper: {
      name: "阿萍",
      role: "汤泉侍女",
      lines: [
        "地巾刚烘过，我这就给客官铺在池边。",
        "汤池的水温正好，再添一瓢山泉。",
        "艾草包要浮着，药香才散得开。",
      ],
    },
  }),
  yunxiWaterfall: defineExtraRoom("yunxiWaterfall", "yunxi", {
    name: "瀑布观景台",
    seal: "瀑",
    subtitle: "飞瀑千尺",
    keeper: "陶然",
    role: "守台人",
    badgeTitle: "今日守台人",
    badgeNote: "在茶柜后烹山泉",
    greeting:
      "来得巧，这会儿山风把水帘吹薄了，正见着潭底的青石。站到窗前看，瀑声像千军万马；坐下喝盏茶，又只剩一片清凉。",
    shopLabel: "临风看瀑 · 品山茶",
    shopReply:
      "陶然斟了一盏清亮的山茶：“这是瀑布下的泉水煮的。你先听一听水声，再看那水帘，像不像一匹没织完的白绫？”",
    workLabel: "问瀑布的来历",
    workReply:
      "这瀑布叫望川瀑，自苍梧山坳跌下来，旱天不歇，雨后更壮。潭水往东一拐，便流进青岚溪。",
    chatter: [
      "今日水气足，瀑布声格外清亮。",
      "山茶新沏，客官坐下慢慢看。",
      "雾散了些，正好看飞瀑。",
    ],
    footKicker: "瀑布观景台 · 观瀑茶柜",
    footNote: "陶然在茶柜后烹泉，阿岫在茶座与观瀑栏之间添水",
    accent: "#386974",
    helper: {
      name: "阿岫",
      role: "观景茶童",
      lines: [
        "栏杆边风大，客官看瀑别探得太远。",
        "这杯山茶刚滚，小心烫手。",
        "水雾飘上来了，像一层薄纱。",
      ],
    },
  }),
  yunxiPrefect: defineExtraRoom("yunxiPrefect", "yunxi", {
    name: "云溪府衙",
    seal: "府",
    subtitle: "知府处",
    keeper: "周明远",
    role: "知府",
    badgeTitle: "今日知府",
    badgeNote: "在公案后批阅公文",
    greeting:
      "堂下何事？云溪虽是小邑，也讲王法、讲公道。若有委屈，慢慢说；若来问政，先坐下喝口茶，再听本府细细道来。",
    shopLabel: "看看公案卷宗",
    shopReply:
      "这叠是云溪的田契，那叠是临江送来的鱼税。周明远道：“三镇往来，每一笔都记着百姓的辛苦，马虎不得。”",
    workLabel: "问问三镇近况",
    workReply:
      "今春雨水匀，稻作有指望；只是青岚山道不宁、临江湖田刚开，三镇还要互相守望。本府已发帖，请两镇主事共议联防。",
    chatter: [
      "明镜高悬，不可负了百姓。",
      "三镇同气连枝，须得守望相助。",
      "师爷，把今日的水利册子取来。",
    ],
    footKicker: "云溪府衙 · 知府处",
    footNote: "周明远在公案后批阅，陆文在卷宗架前录事",
    accent: "#6b3a34",
    helper: {
      name: "陆文",
      role: "府衙师爷",
      lines: [
        "卷宗都已归档，大人请过目。",
        "堂外鸣冤鼓一响，小的就去传话。",
        "印泥新调过，朱砂味还留着呢。",
      ],
    },
  }),
  yunxiOutpost: defineExtraRoom("yunxiOutpost", "yunxi", {
    name: "云溪边哨",
    seal: "哨",
    subtitle: "城镇边界哨岗",
    keeper: "霍青",
    role: "哨长",
    badgeTitle: "今日当值",
    badgeNote: "在望楼口校看巡签",
    greeting:
      "站住——原来是镇里的客人。边哨虽小，却是云溪的门闩：外头来的山货、船客都要在这里验过路引。夜里风紧，进来烤烤火吧。",
    shopLabel: "看看巡哨兵器和路引",
    shopReply:
      "霍青取下一盏灯笼照了照木牌：“各路商旅都在这儿记名。你若夜里出镇，记得在哨簿上留一笔，回来才好销号。”",
    workLabel: "问边哨守什么",
    workReply:
      "守的是镇界的三条路：北通山道，西接临江，东边是回云溪的旧驿路。白天看路引，入夜看火把，刮风下雨也不能离岗。",
    chatter: [
      "火盆里添两块炭，莫让新来的弟兄受寒。",
      "北边山道没动静吧？",
      "天擦黑就点界灯。",
    ],
    footKicker: "云溪边哨 · 巡守值房",
    footNote: "霍青在望楼口校看巡签，阿朔在兵器架与火盆间巡守",
    accent: "#4c5a57",
    helper: {
      name: "阿朔",
      role: "戍卒",
      lines: [
        "哨长说了，路引和货单要逐一核对。",
        "外头霜重，客官喝口热汤再走。",
        "火把添上油了，能烧到后半夜。",
      ],
    },
  }),
  yunxiNoodle: defineExtraRoom("yunxiNoodle", "yunxi", {
    name: "柳溪面馆",
    seal: "面",
    subtitle: "一碗热汤面",
    keeper: "秦三娘",
    role: "面馆掌柜",
    badgeTitle: "今日掌勺",
    badgeNote: "在汤锅前下面",
    greeting:
      "来啦？先坐。柳溪水磨的面，今早才送来的；骨汤在锅里滚了一上午，葱花、笋片、煎蛋，要加什么尽管说。",
    shopLabel: "来一碗招牌汤面",
    shopReply:
      "秦三娘手腕一抖，面在滚汤里翻了个身，捞进粗瓷碗里，又浇上一勺骨汤：“趁热吃。汤要见底，才算给我面子。”",
    workLabel: "问问面馆的招牌",
    workReply:
      "招牌是雪菜笋片面，醒胃；要好生补力气，就来碗大排面。面和汤都是现做的，过午就卖完，明日请早。",
    chatter: [
      "骨汤再煨一会儿就出味了。",
      "面下锅三滚便起，久煮就坨。",
      "客官，葱花要不要多放？",
    ],
    footKicker: "柳溪面馆 · 灶台汤锅",
    footNote: "秦三娘在汤锅前下面，小葱在灶台和面桌间端面收碗",
    accent: "#7c5a35",
    helper: {
      name: "小葱",
      role: "面馆跑堂",
      lines: [
        "两碗雪菜面，这就来——",
        "客官小心烫，面碗边烫手。",
        "煎蛋还要一个不？",
      ],
    },
  }),
  yunxiHuaman: defineExtraRoom("yunxiHuaman", "yunxi", {
    name: "花满楼",
    seal: "花",
    subtitle: "隐士雅集",
    keeper: "陶隐",
    role: "花满楼主人",
    badgeTitle: "今日主人",
    badgeNote: "在花架前剪枝烹茶",
    greeting:
      "花满楼不卖酒，也不谈俗务。志趣相投的人来，赏花、听琴、下棋、写字，坐到日落便算有缘。客官今日想听琴，还是看画？",
    shopLabel: "赏一局残棋 · 听半曲琴",
    shopReply:
      "琴叟指下流出一串清音，棋叟把一枚白子轻轻落在星位。陶隐笑着添茶：“胜负还在未定之天，你来的正是好时候。”",
    workLabel: "问问花满楼的规矩",
    workReply:
      "楼里只有三样规矩：不高声，不攀比，不追问来处。琴、棋、书、画、花，谁爱哪一样便坐哪一席。听得懂风声，也算入了门。",
    chatter: [
      "花开到七分最好，留三分给明日。",
      "茶淡些，才能听见琴里的山水。",
      "今日山气清，宜看远山。",
    ],
    footKicker: "花满楼 · 隐士雅集",
    footNote: "陶隐在花架前剪枝烹茶，阿鹤抱琴添水，琴叟棋叟坐在窗边",
    accent: "#56654d",
    helper: {
      name: "阿鹤",
      role: "琴童",
      lines: [
        "琴叟的弦刚调过，今日音色最清。",
        "水仙开了新朵，我给搬到窗前。",
        "棋炉上的水恰好，我给两位添茶。",
      ],
    },
    guests: [
      {
        name: "琴叟",
        role: "隐士琴叟",
        lines: [
          "听山泉，要听它转弯的那一下。",
          "这一曲《流水》，今日才理出三分意思。",
          "世事太满，弦要留一分空。",
        ],
      },
      {
        name: "棋叟",
        role: "隐士棋叟",
        lines: [
          "棋到中盘，急不得。",
          "你来落一子？输了也只管喝我的茶。",
          "花满楼这局棋，已经下了十二年喽。",
        ],
      },
      {
        name: "画翁",
        role: "隐士画翁",
        lines: [
          "花影在纸上留不住，得趁它正好的时候落笔。",
          "你看这一笔远山，藏着暮云。",
          "画完这张，我要去看夕阳。",
        ],
      },
    ],
  }),
  yunxiExecutionGround: defineExtraRoom("yunxiExecutionGround", "yunxi", {
    name: "云溪刑场",
    seal: "刑",
    subtitle: "监刑台",
    keeper: "严澄",
    role: "监刑官",
    badgeTitle: "今日监刑官",
    badgeNote: "在监刑台后核阅告示",
    greeting:
      "刑场不是看热闹的地方。法有明文，罪有实据，才走到这方土台。你若要瞧告示便瞧；若只为猎奇，还是请回吧。",
    shopLabel: "看今日监刑告示",
    shopReply:
      "告示牌上贴得整整齐齐：盗劫、斗殴、赖账各有处置。严澄道：“判词要经府衙复核，午时三刻才动刑。如今这台上，倒是清净得很。”",
    workLabel: "问法度与刑名",
    workReply:
      "笞、杖、徒、流，各有尺度；能教化的，不轻用刑。只愿这方土台空着，镇上人把日子过好，比什么都要紧。",
    chatter: [
      "告示须贴足三日，不可少了日期。",
      "衙役守好四角，闲人莫近土台。",
      "但愿这台前，年年无犯。",
    ],
    footKicker: "云溪刑场 · 监刑台",
    footNote: "严澄在监刑台后核阅告示，石敢在土台四角值守",
    accent: "#5f5149",
    helper: {
      name: "石敢",
      role: "守台衙役",
      lines: [
        "告示刚换过，墨还没干透。",
        "午时未到，台前不得聚众。",
        "客官看完了请从侧阶下去。",
      ],
    },
  }),
  yunxiShadowPuppet: defineExtraRoom("yunxiShadowPuppet", "yunxi", {
    name: "灯影阁",
    seal: "影",
    subtitle: "皮影戏楼",
    keeper: "柳三弦",
    role: "灯影班主",
    badgeTitle: "今日班主",
    badgeNote: "在影幕后操灯弄影",
    greeting:
      "灯一亮，幕布就活了。今日本子演的是《雁归渡》，锣鼓点还没响，客官先寻个座位；要不要到幕后瞧瞧这一个个影人儿？",
    shopLabel: "看一折《雁归渡》",
    shopReply:
      "灯花一爆，白布上便走出个提灯的女子。她过了桥，回头望，纸马与纸船跟着走。柳三弦道：“灯影无声，全靠这一口气提着。”",
    workLabel: "到幕后看皮影",
    workReply:
      "这些影人是驴皮刻的，上色得一层层晾干。你看，这盏灯离幕布近一分，影子就实一分；远一分，又像隔着一层雾。",
    chatter: [
      "灯芯挑亮些，影子的颜色才正。",
      "锣鼓点到了，影人儿该上场。",
      "这出《雁归渡》，今晚教你落泪。",
    ],
    footKicker: "灯影阁 · 皮影戏台",
    footNote: "柳三弦在影幕后操灯弄影，阿稚在灯架与影人箱之间忙碌",
    accent: "#6c3f35",
    helper: {
      name: "阿稚",
      role: "皮影学徒",
      lines: [
        "影人的线我理好啦，师傅。",
        "这盏灯要再往幕前挪一点吗？",
        "《雁归渡》的灯船，我画了三回。",
      ],
    },
  }),
  yunxiPawnshop: defineExtraRoom("yunxiPawnshop", "yunxi", {
    name: "恒通当铺",
    seal: "当",
    subtitle: "旧物有价",
    keeper: "钱守一",
    role: "朝奉",
    badgeTitle: "今日朝奉",
    badgeNote: "在柜台后验看成色",
    greeting:
      "当东西，还是赎当？恒通开的价未必最高，可件件明白：几分新，几成足，写在票上，白纸黑字。客官拿什么来瞧？",
    shopLabel: "看看架上旧物",
    shopReply:
      "架上从玉簪、古琴到旧皮箱，都封着当票。钱守一拿起一只小铜镜照了照：“东西有来处，也有归处。哪天主家凑够了钱，它们还是要回家的。”",
    workLabel: "听朝奉讲当行规矩",
    workReply:
      "当头、当价、当期，缺一不可。旧物不压价到底，给人留条赎回的路；若过了期，成了死当，才另说。你看，本铺的算盘从不打两遍。",
    chatter: [
      "一纸当票，要留三分余地。",
      "这件旧琴是前朝的好木头。",
      "灯下看成色，错不了。",
    ],
    footKicker: "恒通当铺 · 朝奉柜台",
    footNote: "钱守一在柜台后验看成色，阿典在高架与库房之间理当票",
    accent: "#4e4e48",
    helper: {
      name: "阿典",
      role: "当铺伙计",
      lines: [
        "当票都誊清了，掌柜请过目。",
        "这口旧箱子，锁头还是铜的呢。",
        "柜上算盘我拨了一遍，数目不差。",
      ],
    },
  }),
  yunxiWangfu: defineExtraRoom("yunxiWangfu", "yunxi", {
    name: "靖王府",
    seal: "靖",
    subtitle: "昭宁郡主府邸",
    keeper: "傅安",
    role: "王府老管家",
    badgeTitle: "今日管家",
    badgeNote: "在银安殿里照看旧灯与账册",
    greeting:
      "郡主回来了。前院的灯已经添过油，银安殿的案上也备好了茶。王爷留下的河工图、旧灯谱都在架上，您先坐下歇一歇？",
    shopLabel: "看看王府旧藏",
    shopReply:
      "傅安把一只旧木匣捧到案上：「王爷当年督北河工用的铜尺、半卷水位图，还有府里旧年的灯谱。旧物不值几个钱，却都记着这个家走过的路。」",
    workLabel: "听傅安讲王府旧事",
    workReply:
      "「这正堂的匾是『银安殿』。王爷离京多年，府里中门也多年没大开。如今郡主回来住，堂上的灯又亮到后半夜——老奴看着，比什么都踏实。」",
    chatter: [
      "郡主，前院的灯已经添过油了。",
      "东厢的窗纸新糊过，夜里不透风。",
      "王爷的旧河工图，老奴每日都拂一遍灰。",
      "后罩楼的窗关好了，夜里不会进风。",
      "厨房温着粥，郡主回来就能用。",
    ],
    footKicker: "靖王府 · 银安殿",
    footNote: "傅安在银安殿里照看旧灯，青梧在案侧理着四镇账册",
    accent: "#7b3028",
    helper: {
      name: "青梧",
      role: "王府女史",
      lines: [
        "郡主，四镇的账册都按年月理好了。",
        "这盏灯添过油，照旧河图最清楚。",
        "库里还有几匹青绸，给您裁件家常衣裳？",
        "堂上名册都收好了，郡主放心。",
        "院里那几盆青松，我晨起浇过水了。",
      ],
    },
  }),
});
