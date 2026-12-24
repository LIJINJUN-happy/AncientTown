// 石鼓镇三间可入屋的内景：盐仓、半盏茶摊、石鼓楼。
// 它们沿用青岚 / 临江那套 extra-room-kit 的平面定义与人物结构。
import { defineExtraRoom } from "./extra-room-kit.js";

export const SHIGU_INTERIORS = Object.freeze({
  shiguSaltStore: defineExtraRoom("shiguSaltStore", "shigu", {
    area: "石鼓镇",
    spotId: "shiguSaltStore",
    name: "石鼓盐仓",
    seal: "盐",
    subtitle: "秤平名实",
    keeper: "桑青",
    role: "盐仓管事",
    badgeTitle: "今日当值",
    badgeNote: "在案后核盐秤与盐册",
    greeting:
      "进仓来，小心脚下盐包。左边是今季收的粗盐，右边是盐号封过的官盐。秤在案子后头，校没校过，一称就知道。",
    exitLabel: "回到石鼓盐仓门口",
    shopLabel: "看看今季的盐 · 粗盐与盐包",
    workLabel: "问问盐秤与旧账",
    footKicker: "石鼓盐仓 · 秤与名册",
    footNote: "桑青在案后核秤，阿秤在盐包间理货",
    accent: "#98523b",
    workReply:
      "盐秤每季校一回，秤砣三只都得验。今年要请盐工站在旁边看，谁也不能再偷偷往秤星里掺沙子。",
    shopReply:
      "这一袋是晒盐坡新收的粗盐，粒大，腌菜最香；那一袋是过了大秤的官盐，细白，煮汤正好。郡主带一包回去尝尝？",
    chatter: [
      "秤平了，盐工的心才平。",
      "这一季的官盐成色真好。",
      "阿秤，把那三只秤砣摆出来。",
      "旧账上的损耗，又多了半页。",
      "别踩盐包，脚下留神。",
    ],
    helper: {
      name: "阿秤",
      role: "盐仓伙计",
      lines: [
        "盐包我来码，您慢些走。",
        "这包是粗盐，那包是官盐。",
        "阿姐，今天的秤校完了吗？",
        "这袋盐沉，我搬得动。",
        "盐仓里呀，最怕受潮。",
      ],
    },
  }),
  shiguTea: defineExtraRoom("shiguTea", "shigu", {
    area: "石鼓镇",
    spotId: "shiguTea",
    name: "半盏茶摊",
    seal: "茶",
    subtitle: "留半盏听话",
    keeper: "许半盏",
    role: "茶摊掌柜",
    badgeTitle: "今日茶掌柜",
    badgeNote: "在炉边温壶、抹桌",
    greeting:
      "快进来坐，外头沙风凉。铜壶刚滚，茶只倒半盏，剩下的半盏留着听话。碗底的旧灯号还在，认得的人却一年比一年少了。",
    exitLabel: "回到半盏茶摊",
    shopLabel: "要一碗盐埠热茶",
    workLabel: "问问旧灯号与北沙盐道",
    footKicker: "半盏茶摊 · 半盏听话",
    footNote: "许半盏在炉边温壶，阿沫在桌间收碗",
    accent: "#a3603a",
    workReply:
      "旧茶客的碗底刻着：一声报盐，二声报队，三声报归。鼓一响，走北沙盐道的人就知道是盐晒好了、车队来了，还是家里人在等。",
    shopReply:
      "来，先暖暖手。这茶是用盐井边汲上来的甜水沏的，入口微咸，回甘却长。夜里从北沙盐道回来的人，都要先在我这儿喝一碗。",
    chatter: [
      "水开了，铜壶咕嘟咕嘟地唱。",
      "来，茶只倒半盏，留半盏听话。",
      "阿沫，给客人添一只茶碗。",
      "今日盐井的风，有点硬。",
      "碗底的旧灯号，还看得清。",
    ],
    helper: {
      name: "阿沫",
      role: "茶童",
      lines: [
        "茶碗刚烫过，小心烫手。",
        "那边的桌子刚擦干净。",
        "掌柜的，茶罐快见底了。",
        "今天的炉火真旺。",
        "我再去提一壶井水来。",
      ],
    },
  }),
  shiguDrumTower: defineExtraRoom("shiguDrumTower", "shigu", {
    area: "石鼓镇",
    spotId: "shiguDrumTower",
    name: "石鼓楼",
    seal: "鼓",
    subtitle: "听风守鼓",
    keeper: "祝九",
    role: "守鼓老人",
    badgeTitle: "守鼓人",
    badgeNote: "在鼓旁听风、拭去盐霜",
    greeting:
      "上楼的脚步放轻些，这楼里听得见沙粒擦过屋檐的声音。你瞧这面鼓，红漆裂了纹，铜钉还亮，鼓面上一圈圈白痕全是卤气留下的盐霜。",
    exitLabel: "回到石鼓楼门口",
    shopLabel: "看看旧鼓钉与盐霜旧痕",
    workLabel: "请祝九讲三声鼓语",
    footKicker: "石鼓楼 · 听风",
    footNote: "祝九在鼓旁听风，豆子在楼里擦栏板",
    accent: "#8d4b35",
    workReply:
      "第一声要沉，第二声要短，第三声要长。敲快了是报险，敲慢了才是报归。三十年没响的鼓，不是没人敲，是风沙漫过了鼓台，敲到第二声就停了。",
    shopReply:
      "这木匣里供着三枚旧鼓钉，是桑青从旧盐仓的梁上取回来的。铜的，一枚有九钱重。你看它们被手心磨得发亮，那是守鼓的人一年年摸出来的。",
    chatter: [
      "听，地底下的卤水又在走了。",
      "这圈盐霜，正是三十年前的风沙线。",
      "鼓要干爽匀停，才响得沉。",
      "豆子，栏板再擦亮些。",
      "我眼睛不亮，耳朵还灵得很。",
    ],
    helper: {
      name: "豆子",
      role: "鼓楼小童",
      lines: [
        "这栏板我一天擦三回！",
        "祝爷爷，沙脊上是不是过盐队了？",
        "我认得这鼓上的十八枚钉。",
        "等鼓响了，我要站最近听。",
        "楼梯我扫干净了，您慢点。",
      ],
    },
  }),
});
