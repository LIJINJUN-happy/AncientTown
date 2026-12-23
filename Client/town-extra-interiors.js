import { defineExtraRoom } from "./extra-room-kit.js";
import { QINGLOU_FLOORS } from "./qinglou-floor-rooms.js";

// 青岚镇新增十一间、临江镇新增七间可进入的特色屋子。
// 旧的三间/三间仍由 town-interiors.js 管；这张表只放本轮新加的地界。
const QINGLAN_BASE_INTERIORS = Object.freeze({
  qinglanAcademy: defineExtraRoom("qinglanAcademy", "qinglan", {
    name: "青岚书院",
    seal: "书",
    subtitle: "山院讲学",
    keeper: "裴清远",
    role: "山长",
    badgeTitle: "今日山长",
    badgeNote: "在讲席前批阅课业",
    greeting:
      "书院依山而建，窗外的松声就是晨读的铃声。想听经义、翻典籍，还是看看学子们新写的文章？坐下慢慢说。",
    shopLabel: "翻翻架上藏书",
    shopReply:
      "裴清远取下一卷《青岚山志》：“书里说，山是死的，人却是活的。讲学不是把字背熟，是学会把一件事看明白。”",
    workLabel: "请教一篇经义",
    workReply:
      "“知之为知之，不知为不知。”读书最怕不懂装懂。你肯问，便已走到第一重门前；剩下的，是一日一日把心静下来。",
    chatter: [
      "松风入窗，正宜读书。",
      "字要写正，心也要摆正。",
      "今日的课，可有人答得上来？",
    ],
    footNote: "裴清远在讲席前批阅课业，砚生在书架与学案间研墨添茶",
    accent: "#4d6452",
    helper: {
      name: "砚生",
      role: "书院书童",
      lines: [
        "墨已研好，山长请落笔。",
        "这排是经书，那排是县志，客官要哪一册？",
        "窗边风大，我替客官把书按住。",
      ],
    },
  }),
  qinglanQinglou: defineExtraRoom("qinglanQinglou", "qinglan", {
    name: "倚翠楼",
    seal: "楼",
    subtitle: "青岚歌舞",
    keeper: "苏婉",
    role: "楼主",
    badgeTitle: "今日楼主",
    badgeNote: "在厅中招呼客人",
    greeting:
      "客官请进。倚翠楼里不卖愁，只卖清歌与好茶。一层听曲，二层看舞，三层是花魁云舒的琴室——能不能见她，要看今夜的风与缘。",
    shopLabel: "听一曲 · 看一折舞",
    shopReply:
      "一层的琵琶先起了调，二层的长袖跟着灯影旋转。苏婉低声道：“楼里的每位姑娘，都有自己的曲子和故事。客官慢慢听，莫急。”",
    workLabel: "上二层 · 观舞阁",
    workReply:
      "苏婉指了指楼梯：“一层是清客们吃茶听曲的地方，二层的姐妹们正练舞，三层只住一个人——云舒。”",
    chatter: [
      "一层的茶要热，二层的灯要柔。",
      "姑娘们练了整日的曲子，该歇一歇了。",
      "今夜的月色好，云舒兴许会开窗。",
    ],
    footNote: "苏婉在厅中迎客，阿棠往来添茶，各层歌女舞姬琴师各守其席",
    accent: "#7b3f4d",
    helper: {
      name: "阿棠",
      role: "侍茶丫鬟",
      lines: [
        "一层刚沏好的雨前茶，我给客官斟上。",
        "云舒姑娘的琴，要等月上东山才响呢。",
        "姐妹们都在各自屋里候着，客官慢慢看。",
      ],
    },
    nextFloor: "qinglanQinglou2",
    floorSet: ["qinglanQinglou", "qinglanQinglou2", "qinglanQinglou3"],
    women: [
      {
        name: "小桃",
        role: "一层歌女",
        lines: [
          "我唱一段青岚小调，客官听听可入耳？",
          "一层的茶点是我亲手摆的，桂花糕最甜。",
        ],
      },
      {
        name: "芸娘",
        role: "一层琵琶女",
        lines: [
          "琵琶才调好弦，今夜的曲子还没定名呢。",
          "客官若爱听急雨，我弹《松涛》；若想家，就弹《归鸟》。",
        ],
      },
      {
        name: "柳烟",
        role: "二层舞姬",
        lines: [
          "水袖要借一点山风才好看。",
          "别只看舞，二层的栏杆外，满坡红叶都看得见。",
        ],
      },
      {
        name: "素素",
        role: "二层琴师",
        lines: [
          "琴音最会认人，客官心里藏着什么，它便应什么。",
          "楼里的姑娘各有各的故事，云舒姐姐的故事最长。",
        ],
      },
      {
        name: "云舒",
        role: "三层头牌花魁",
        lines: [
          "客官登了三层，想必不是只为寻常灯火。",
          "我今夜未开帘。若你真想听，就等月色上来，带一盏不灭的灯来。",
          "我的琴不是弹给所有人听的。你若听得懂，便坐下。",
        ],
      },
      {
        name: "青鸾",
        role: "三层侍女",
        lines: [
          "姑娘今日不见客，客官请勿催。",
          "三层的茶要淡一些，才不压琴声。",
        ],
      },
    ],
  }),
  qinglanOpera: defineExtraRoom("qinglanOpera", "qinglan", {
    name: "青岚戏院",
    seal: "戏",
    subtitle: "粉墨登台",
    keeper: "余韵",
    role: "班主",
    badgeTitle: "今日班主",
    badgeNote: "在戏箱旁勾画脸谱",
    greeting:
      "台上三两步，台下十年功。今日排的是《白猿献果》，锣鼓还没热场。客官想点一出戏，还是到后台看看这些行头？",
    shopLabel: "看看戏衣与脸谱",
    shopReply:
      "余韵抖开一件绣了云纹的蟒袍：“这是前年请云溪锦绣坊绣的。生旦净末丑，一套行头就是一段命；上了台，镜子里的脸就不能再是平日的自己。”",
    workLabel: "点一出戏",
    workReply:
      "爱看武戏，就点《白猿献果》；爱听文戏，就点《送灯》。锣鼓一响，台下的俗事都要等一等。",
    chatter: [
      "锣鼓点再紧一分，武生就要登场。",
      "脸谱的红要亮，黑要沉。",
      "台下有没有看客，戏都得唱完。",
    ],
    footNote: "余韵在戏箱旁勾脸，阿韶在台口练身段",
    accent: "#7a4536",
    helper: {
      name: "阿韶",
      role: "武生学徒",
      lines: [
        "这跟头我练了三十遍，班主还说不够稳。",
        "靠旗一扎紧，气就提上来了。",
        "等锣鼓一响，台子就是我的了。",
      ],
    },
  }),
  qinglanCasino: defineExtraRoom("qinglanCasino", "qinglan", {
    name: "聚福赌坊",
    seal: "赌",
    subtitle: "骰声灯影",
    keeper: "何通",
    role: "坊主",
    badgeTitle: "今日坊主",
    badgeNote: "在牌桌前看场",
    greeting:
      "骰子一响，几家欢喜几家愁。聚福坊不欺生，也不留人过夜；小赌怡情，大赌伤身。客官是来听个响，还是坐一坐？",
    shopLabel: "看一局牌九",
    shopReply:
      "牌桌上的骨牌翻出一对天牌，围看的茶客一阵喝彩。何通笑着按住骰盅：“输赢都在这一口气里。看看热闹就得，别把回家的路钱押上。”",
    workLabel: "听坊主说赌坊规矩",
    workReply:
      "三条规矩：不押活命钱，不喝过量酒，不许赊账出这个门。本坊只抽茶水钱，赢了多少，客官自己带走。",
    chatter: [
      "骰声轻些，莫惊了街坊。",
      "这一局手气，倒像山风转了个向。",
      "茶凉了，看牌的客官润润嗓子。",
    ],
    footNote: "何通在牌桌旁看场，阿九在骰桌与茶柜之间招呼",
    accent: "#6e5031",
    helper: {
      name: "阿九",
      role: "骰官",
      lines: [
        "买定离手，客官可瞧好了。",
        "茶在左手边，筹码在右手边，别拿混了。",
        "这一把骰子还没停稳呢。",
      ],
    },
  }),
  qinglanFlowerShop: defineExtraRoom("qinglanFlowerShop", "qinglan", {
    name: "青岚花坊",
    seal: "花",
    subtitle: "山花满架",
    keeper: "槿娘",
    role: "花匠",
    badgeTitle: "今日花匠",
    badgeNote: "在花架前换水剪枝",
    greeting:
      "山里的花开得野，进了屋却要人细心照看。客官想选一枝瓶插，还是带一盆回去养？今早刚剪了野菊和山茶，香得很。",
    shopLabel: "看看山花 · 野菊山茶",
    shopReply:
      "槿娘抽出一枝半开的野菊，又配了两片蕨叶，用麻绳轻轻扎好：“山花不娇气，清水养着，能开好几天。带回去，给屋里添一点山色。”",
    workLabel: "向花匠请教养花",
    workReply:
      "山茶喜湿不喜涝，土要松，水要透；野菊爱太阳，见干才浇。花若黄了叶，别急着施肥，先看看根有没有闷着。",
    chatter: [
      "这盆兰草，今早开了第一朵。",
      "山茶怕冷，夜里要往屋里挪。",
      "剪花要留三分旧枝，来年才发新芽。",
    ],
    footNote: "槿娘在花架前换水剪枝，阿兰给各色花盆洒水挂牌",
    accent: "#6c6150",
    helper: {
      name: "阿兰",
      role: "卖花女",
      lines: [
        "这盆野菊刚浇过水，叶子亮得很。",
        "瓶插的话，山茶配两片蕨叶最清雅。",
        "客官小心，花架上有刺。",
      ],
    },
  }),
  qinglanPaintingShop: defineExtraRoom("qinglanPaintingShop", "qinglan", {
    name: "青岚画坊",
    seal: "画",
    subtitle: "丹青留影",
    keeper: "墨白",
    role: "画师",
    badgeTitle: "今日画师",
    badgeNote: "在画案前调墨点染",
    greeting:
      "山在门外，也在纸上。客官来得巧，今晨的雾正浓，我趁兴画了半幅青岚。想求一张小像、一幅山水，还是先看看架上旧画？",
    shopLabel: "看看架上旧画",
    shopReply:
      "架上挂着春夏秋冬四幅立轴：春山浮翠，夏瀑飞白，秋林染赤，冬岭披雪。墨白道：“都是同一条山路，不过换了季节，换了心境。”",
    workLabel: "请画师说说丹青",
    workReply:
      "墨分五色，水有七情。落笔前先看山势，再听风声，最后才想哪里留白。留白不是空，是让看画的人走进去的地方。",
    chatter: [
      "这一笔皴法，还得再干透些。",
      "今晨山雾好，可惜留不住。",
      "画的是山，写的却是自己的心。",
    ],
    footNote: "墨白在画案前调墨点染，小砚在纸架与洗笔缸之间添水",
    accent: "#3f5561",
    helper: {
      name: "小砚",
      role: "画童",
      lines: [
        "洗笔水刚换过，画师请用。",
        "这卷宣纸是前日新到的，纸性正好。",
        "那幅雨后青山，画师画了三日呢。",
      ],
    },
  }),
  qinglanWeavingShop: defineExtraRoom("qinglanWeavingShop", "qinglan", {
    name: "青岚织坊",
    seal: "织",
    subtitle: "梭声成匹",
    keeper: "锦姑",
    role: "织娘",
    badgeTitle: "今日织娘",
    badgeNote: "在机杼前接线穿梭",
    greeting:
      "机杼声一响，山里的风也跟着织进来了。粗布细布、山纹水波、给谁家的被面，都能在这张机上做出来。客官想看料子，还是听梭声？",
    shopLabel: "挑件青岚衣饰 · 衣橱渠道",
    shopReply:
      "锦姑取下一匹青灰山纹布：“这是用乌桕染的，洗几回也不掉色。山里的日子耐磨，布也得经穿；讲究的，再添半匹月白提花。”",
    workLabel: "请教织布的经线",
    workReply:
      "经线要拉直，心也要静。一梭是日头，一梭是月色，急一针错一针。等一整匹出来，你才知道山风原来是这个颜色。",
    chatter: [
      "梭子快了，纬线会起毛。",
      "这匹青灰布，再过半日就能下机。",
      "线团够不够？不够我去里屋取。",
    ],
    footNote: "锦姑在机杼前接线穿梭，阿线在纱架与线篮间绕线",
    accent: "#52655a",
    helper: {
      name: "阿线",
      role: "织女",
      lines: [
        "青灰线快用完了，我去取新的。",
        "这绺纱线是晨露时绞的，柔得很。",
        "织机的声音像不像山雨？",
      ],
    },
  }),
  qinglanPrison: defineExtraRoom("qinglanPrison", "qinglan", {
    name: "青岚牢狱",
    seal: "牢",
    subtitle: "石牢戒律",
    keeper: "严平",
    role: "狱官",
    badgeTitle: "今日当值",
    badgeNote: "在牢门内核对囚簿",
    greeting:
      "牢里不是闲话的地方。石门一关，外头的山风就进不来。客官若来问律、问案，我答得；若来探人，先说来意，按规矩登记。",
    shopLabel: "看看囚簿与钥匙",
    shopReply:
      "严平翻开囚簿：每一笔都写着入狱缘由、刑期和每日饭食。他把钥匙轻轻放回木板：“钥匙两把，一把在我身上，一把由府衙收着；开一道门，要两个人在场。”",
    workLabel: "问牢狱的规矩",
    workReply:
      "不许私刑，不许断饭，不许带酒进来。认罪的罚劳役，待审的单独关着；亲人送来的衣裳和热饭，要查验过才递进去。",
    chatter: [
      "送饭的时辰到了。",
      "牢门落了闩，今夜莫再开。",
      "囚簿都写清楚了，少一个字都不成。",
    ],
    footNote: "严平在牢门内核对囚簿，阿锁在铁栅与石阶间巡看",
    accent: "#4e5554",
    helper: {
      name: "阿锁",
      role: "狱卒",
      lines: [
        "探监先登记，包裹放在竹篮里查验。",
        "石牢里潮，晚间多添一床草席。",
        "牢门不能久开，客官长话短说。",
      ],
    },
    guests: [
      {
        name: "老唐",
        role: "石牢囚犯",
        lines: [
          "我没偷牛，只是替人牵了一段路。",
          "等府衙复核，总要讲个明白。",
          "牢里的粥稀，可送饭的人从不迟到。",
        ],
      },
    ],
  }),
  qinglanRestaurant: defineExtraRoom("qinglanRestaurant", "qinglan", {
    name: "青岚酒楼",
    seal: "酒",
    subtitle: "山城酒香",
    keeper: "甘醇",
    role: "酒楼掌柜",
    badgeTitle: "今日掌柜",
    badgeNote: "在酒柜后温酒",
    greeting:
      "青岚的酒是用山泉酿的，入喉像山风一样清。客官楼上坐，今日有新到的笋干炖腊肉、松菌煨鸡汤，还有刚启封的桂花酿。",
    shopLabel: "要一壶桂花酿",
    shopReply:
      "甘醇从柜里取出一只泥封小坛，揭封时酒香漫过半间楼：“三年陈的桂花酿，不烈，回味甜。客官慢饮，还要一碟下酒的山栗吗？”",
    workLabel: "问问山里的下酒菜",
    workReply:
      "春天有笋，夏天有松菌，秋天有山栗，冬天有腊肉，配上豆腐和番薯粉，便是青岚人一桌好菜。酒要慢慢喝，话要慢慢说。",
    chatter: [
      "桂花酿还有最后一坛。",
      "这锅松菌鸡汤，再煨一会儿就好。",
      "靠窗的位子，看山最好。",
    ],
    footNote: "甘醇在酒柜后温酒，顺子端着山菜与酒壶在桌间穿梭",
    accent: "#745535",
    helper: {
      name: "顺子",
      role: "跑堂小二",
      lines: [
        "一壶桂花酿、一碟山栗，这就来。",
        "客官要坐到靠窗的位置吗？看得见整片山色。",
        "这碗鸡汤刚揭盖，当心烫。",
      ],
    },
  }),
  qinglanMountainShrine: defineExtraRoom("qinglanMountainShrine", "qinglan", {
    name: "青岚山神庙",
    seal: "神",
    subtitle: "香火祈安",
    keeper: "石伯",
    role: "庙祝",
    badgeTitle: "今日庙祝",
    badgeNote: "在香案前添灯扫尘",
    greeting:
      "山有山神，树有树魂。青岚人世世代代靠这山吃饭，也在这庙里求个平安。客官来上炷香，还是喝碗供过山神的清茶？",
    shopLabel: "上一炷平安香",
    shopReply:
      "石伯递来三炷细细的线香，香灰落在青铜香炉里，缓缓升起一线青烟。他合掌道：“山神不贪香火，只盼上山的人都能平平安安地回来。”",
    workLabel: "请石伯讲讲山神",
    workReply:
      "老辈人说，山神是位守林的老樵夫。山洪来时，他敲响古松，救了半镇的人。后来大家便每年开春办庙会，给他换一换门前的红绳。",
    chatter: [
      "香炉里的灰，该添一添了。",
      "上山的人，都记得在庙前歇个脚。",
      "山风起了，把庙里的灯拨亮些。",
    ],
    footNote: "石伯在香案前添灯扫尘，阿松在庙门与水池间换净水",
    accent: "#596144",
    helper: {
      name: "阿松",
      role: "守庙童子",
      lines: [
        "净水刚换过，石伯请净手。",
        "香案上有一盏长明灯，可别碰倒。",
        "山神庙的红绳，我每年春天都换。",
      ],
    },
  }),
  qinglanInkWorkshop: defineExtraRoom("qinglanInkWorkshop", "qinglan", {
    name: "松烟墨坊",
    seal: "墨",
    subtitle: "松烟成墨",
    keeper: "烟青",
    role: "制墨师傅",
    badgeTitle: "今日墨师",
    badgeNote: "在墨案前和胶捶墨",
    greeting:
      "一锭好墨，要把松烟、皮胶和冰片的性子都摸透。客官闻闻这屋子里的松烟香——今秋新烧的一窑，正晾在架上呢。",
    shopLabel: "看看新墨 · 松烟墨锭",
    shopReply:
      "烟青从架上取下一锭墨，轻轻一敲，声音清脆：“听声便知火候。写字不滞笔，着水不晕散，一锭能用好几年。客官挑一锭，字也会跟着精神起来。”",
    workLabel: "问墨是怎么烧成的",
    workReply:
      "选老松，取轻烟，和以皮胶、捣上万杵，再压模、晾干，要等上数月。急不得。墨如人，经得住慢慢磨，才见得到底色。",
    chatter: [
      "松烟要轻，胶要匀。",
      "今日新墨，晾到第五日了。",
      "字写得好不好，墨也有一半功劳。",
    ],
    footNote: "烟青在墨案前和胶捶墨，阿墨在晾架与储藏柜间翻晾墨锭",
    accent: "#3e4945",
    helper: {
      name: "阿墨",
      role: "墨坊学徒",
      lines: [
        "这一排墨锭才晾了两日，还软着。",
        "炉里的松烟刚收好，黑了半张脸呢。",
        "老师傅，今日要开哪一版墨模？",
      ],
    },
  }),
});

export const LINJIANG_EXTRA_INTERIORS = Object.freeze({
  linjiangGate: defineExtraRoom("linjiangGate", "linjiang", {
    name: "临江城门",
    seal: "门",
    subtitle: "守城将士",
    keeper: "程渡",
    role: "守城校尉",
    badgeTitle: "今日守将",
    badgeNote: "在城楼口查看关防",
    greeting:
      "城门辰时开、酉时关，往来船客车马都要验看路引。客官若出城，早些回；入夜落闸，谁叫门都得等明日。",
    shopLabel: "看看关防与弩机",
    shopReply:
      "程渡拍了拍城楼上的木架：“门上三道木闸，以铁索绞起；弩机架在垛口，平日不轻易上弦。临江是靠水吃水的地方，城门这门闩，要守得紧。”",
    workLabel: "问守城的事",
    workReply:
      "城楼上一日三班，夜里添两班。水关、渡口与陆门连成一线，一有灯火讯号，守城的、巡河的、听潮楼的更鼓都会应起来。",
    chatter: [
      "水码头那边可有夜船？",
      "戌时落闸，莫误了时辰。",
      "城楼上的风灯，夜夜都要添油。",
    ],
    footNote: "程渡在城楼口查看关防，阿戌在门闩与城楼阶梯间值守",
    accent: "#385b61",
    helper: {
      name: "阿戌",
      role: "守门兵",
      lines: [
        "路引拿出来瞧瞧。",
        "门闸绞盘刚上了油，拉起来稳当。",
        "天黑前入城，记得来城楼说一声。",
      ],
    },
  }),
  linjiangFishMarket: defineExtraRoom("linjiangFishMarket", "linjiang", {
    name: "临江鱼集市",
    seal: "市",
    subtitle: "鱼鲜满筐",
    keeper: "金大娘",
    role: "鱼市主事",
    badgeTitle: "今日主事",
    badgeNote: "在秤台前看秤记账",
    greeting:
      "天还没大亮，船就靠岸了。你瞧，这边是刚起水的鲫鱼，那边是菱角、湖藕和虾。要哪个摊子的，我替你喊一声，秤都准得很。",
    shopLabel: "逛一圈鱼摊",
    shopReply:
      "金大娘领你看过一排竹筐：银鳞的鲫鱼还在蹦，青壳的虾堆成一小座山，莲藕带着湿泥。每个摊前都木牌写着价，童叟无欺，短一两就赔一筐。",
    workLabel: "问鱼市什么时候最热闹",
    workReply:
      "五更下网，天一亮就开秤，辰时前最鲜。等到日头高了，船娘们收摊晒网，这里就只剩鱼鳞亮闪闪地沾在石板上。",
    chatter: [
      "今早的鲫鱼，鳞亮得很。",
      "藕是西岸刚挖的，还带着泥香。",
      "秤杆抬平些，客官看着也舒心。",
    ],
    footNote: "金大娘在秤台前看秤，小螺给各个鱼摊添水递筐",
    accent: "#386b72",
    helper: {
      name: "小螺",
      role: "鱼市伙计",
      lines: [
        "这筐是刚上岸的白鱼，客官来看。",
        "水要勤换，鱼才精神。",
        "金大娘，东边摊子的秤再验一遍吧？",
      ],
    },
  }),
  linjiangRiceSale: defineExtraRoom("linjiangRiceSale", "linjiang", {
    name: "湖田售米处",
    seal: "米",
    subtitle: "新米开秤",
    keeper: "春禾",
    role: "稻田主事",
    badgeTitle: "今日主事",
    badgeNote: "在米台前量新米",
    greeting:
      "湖边新垦的水田，头一季稻子粒粒饱满。你看这米多亮，煮出来满屋香。今早刚碾的，还带着日头的暖呢。",
    shopLabel: "看今日的新米",
    shopReply:
      "春禾用木斗量了满满一斗：“湖水养出来的米，黏而不腻，最宜熬粥。头季收成不多，镇上和湖东里的街坊都来这儿买，剩下的还要留种。”",
    workLabel: "问问湖田的收成",
    workReply:
      "湖田吃的是活水。春上插秧，夏天薅草，秋天放水晒田。风调雨顺时一亩能收好几石；遇着涝天，就得连夜加固田埂。",
    chatter: [
      "新米要趁天晴多晒两个时辰。",
      "这斗米给临江酒楼送去。",
      "湖田的水凉，赤脚下去还打颤。",
    ],
    footNote: "春禾在米台前量新米，田伯在谷袋与簸箕间分秧记账",
    accent: "#6d633b",
    helper: {
      name: "田伯",
      role: "分秧老农",
      lines: [
        "这袋是今早新碾的，我替你扎紧袋口。",
        "种田如绣花，一株也不能少。",
        "湖田的水是活的，米才这样甜。",
      ],
    },
  }),
  linjiangGranary: defineExtraRoom("linjiangGranary", "linjiang", {
    name: "临江粮饷仓",
    seal: "粮",
    subtitle: "军需民食",
    keeper: "杜衡",
    role: "粮仓大使",
    badgeTitle: "今日仓大使",
    badgeNote: "在仓簿前核数点数",
    greeting:
      "仓里一粒米都登记在册：临江湖田的新米、各处送来的粮饷、还有备荒的陈粮。客官是来问粮价，还是看看这仓如何防潮防鼠？",
    shopLabel: "看看仓簿与存粮",
    shopReply:
      "杜衡翻开厚厚的仓簿：几号仓、几百石、几时入、几时出，一笔笔都清楚。他指着墙边木牌道：“有出有入，账实相符，才不怕灾年。”",
    workLabel: "问粮饷如何保管",
    workReply:
      "仓底垫石灰，四角留风洞，每隔三日翻晾一次。春防潮，夏防虫，秋收新粮，冬天封仓。遇着荒年或急用，先开官仓，再劝大户平粜。",
    chatter: [
      "今日又要翻晾这一仓。",
      "新粮陈粮要分开，不能混。",
      "这份粮饷单子，还差府衙的印。",
    ],
    footNote: "杜衡在仓簿前核数，阿斛在粮袋间翻晾点收",
    accent: "#725d39",
    helper: {
      name: "阿斛",
      role: "库丁",
      lines: [
        "这仓的粮袋，我刚点数过。",
        "仓底石灰还得再铺薄薄一层。",
        "出入库都要留个手印，不能只凭口说。",
      ],
    },
  }),
  linjiangRuinedTemple: defineExtraRoom("linjiangRuinedTemple", "linjiang", {
    name: "落星古庙",
    seal: "庙",
    subtitle: "破败庙宇",
    keeper: "空山",
    role: "守庙人",
    badgeTitle: "今日守庙",
    badgeNote: "在破殿前扫去落叶",
    greeting:
      "庙是旧了，梁也朽了，可这尊落星娘娘的像还立着。风从破瓦缝里灌进来，香灰却从来不曾冷透。客官是来避雨，还是听一听老庙的来历？",
    shopLabel: "看看残碑与旧香炉",
    shopReply:
      "空山拨开阶边的青苔，露出一块残缺的石碑：上面写着“星落成湖，湖生万家”。香炉缺了一只耳朵，炉里却插着几根新点的香。",
    workLabel: "问古庙的故事",
    workReply:
      "听老辈人说，这庙原叫“落星祠”，香火旺过听潮楼。后来湖水改道，镇子东移，人也渐渐少了。可每逢初一十五，还是有人来给娘娘添一炷香。",
    chatter: [
      "檐角又漏雨了，改日得补一块瓦。",
      "这香炉的灰，该是今早谁添过的。",
      "破庙也是庙，心诚则灵。",
    ],
    footNote: "空山在破殿前扫去落叶，阿尘在檐下修补漏风的窗纸",
    accent: "#53685d",
    helper: {
      name: "阿尘",
      role: "庙中童子",
      lines: [
        "这块碑上的字，是我用湿布一点点擦出来的。",
        "屋瓦又掉了一角，雨大的话得拿盆接。",
        "娘娘像前的灯油，要省着添。",
      ],
    },
  }),
  linjiangWinery: defineExtraRoom("linjiangWinery", "linjiang", {
    name: "临江酒坊",
    seal: "酿",
    subtitle: "水巷酒香",
    keeper: "葛师傅",
    role: "酿酒师傅",
    badgeTitle: "今日酿酒师",
    badgeNote: "在酒甑前看火候",
    greeting:
      "好水出好酒。落星湖的水甜，新米糯，酿出来的米酒入口软，后劲却长。客官来得巧，这一甑刚出酒，快闻闻这香气。",
    shopLabel: "看看酒窖 · 新酿米酒",
    shopReply:
      "葛师傅舀起一勺新酒，酒液像一条细线滑入碗中：“先闻香，再小口抿。这酒还没入坛陈，烈劲儿在，过一个月就温润了。”",
    workLabel: "问酿酒的火候",
    workReply:
      "泡米、蒸饭、摊凉、下曲、封缸，一道都省不得。头三日最要紧，缸里温度要稳；酒香太冲，便开缸放一放。酿酒的人，得比酒还沉得住气。",
    chatter: [
      "这一甑的火候正到好处。",
      "酒缸封好了，下旬才能启。",
      "今年的新米，出酒比往年甜。",
    ],
    footNote: "葛师傅在酒甑前看火候，阿曲在酒缸与酒窖间翻曲封坛",
    accent: "#795f3e",
    helper: {
      name: "阿曲",
      role: "酒坊学徒",
      lines: [
        "酒曲刚拌进米里，还散着热气。",
        "这缸封了七日，葛师傅交代不能动。",
        "新酒要沉得住气，人也一样。",
      ],
    },
  }),
  linjiangLanternShop: defineExtraRoom("linjiangLanternShop", "linjiang", {
    name: "临江船灯坊",
    seal: "灯",
    subtitle: "船灯传意",
    keeper: "鲁灯",
    role: "船灯匠",
    badgeTitle: "今日灯匠",
    badgeNote: "在灯架前扎竹篾",
    greeting:
      "夜里的落星湖，靠一盏盏船灯才看得清回家的路。客官想要一盏湖灯、一盏河灯，还是那种挂在船头照风浪的长命灯？",
    shopLabel: "看看船灯 · 湖灯",
    shopReply:
      "鲁灯提起一盏小小的湖灯，灯罩上画着一尾红鲤：“船灯要防潮，竹篾要烤干，灯油得用耐风的。湖上讨生活的人，把命交给自己手里的灯，也交给我们这双手。”",
    workLabel: "问船灯怎么扎",
    workReply:
      "选竹、破篾、烤直、扎骨、裱纸、上桐油，一样都急不得。灯骨匀了，风再大，灯也不偏心；纸裱得紧，雨落上去只打一声响就滚走了。",
    chatter: [
      "这根竹篾还差一道火。",
      "灯火要亮，纸要糊得薄而紧。",
      "今晚湖上又要放灯，画尾鲤鱼吧。",
    ],
    footNote: "鲁灯在灯架前扎竹篾，阿萤借着窗光给灯面描花",
    accent: "#5f5b42",
    helper: {
      name: "阿萤",
      role: "灯坊学徒",
      lines: [
        "我这盏是给小船做的，画了一尾红鲤。",
        "桐油得刷匀，灯罩才透亮。",
        "等天黑，湖上放灯肯定很好看。",
      ],
    },
  }),
});

export const QINGLAN_EXTRA_INTERIORS = Object.freeze({
  ...QINGLAN_BASE_INTERIORS,
  ...QINGLOU_FLOORS,
});
