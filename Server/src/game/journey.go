package game

import (
	"math"
)

// Step 是一个主线节点。ID 一经发布不可修改（存档只记录当前节点 ID）。
type Step struct {
	ID      string
	Chapter int
	Title   string
	Goal    string
	At      []string
	Pages   []string
	Action  string
	Fame    int
	Reward  string
	Puzzle  string
	Choices []Choice
}

// Choice 是剧情分支选项。
type Choice struct {
	Key   string
	Label string
	Desc  string
}

// Steps 对应客户端 story.js 的 18 节主线，顺序即进度。
var Steps = []Step{
	{
		ID: "letter", Chapter: 0, Title: "柳溪渡口", Goal: "和船夫陆舟说话", At: []string{"lu"},
		Pages: []string{
			"诗落凝｜爹在外乡做了十年木工。临终前只托付我一件事：把这盏旧船灯带回云溪，挂上归雁桥。我是工匠的女儿，这盏灯，我来挂。",
			"陆舟｜诗师傅的女儿？……闺女，不是我泼冷水。修桥要下梁、铺板、打楔，云溪还没有哪个女子碰过这样的活计。你爹的半幅桥图，本也该交给个能扛事的后生。",
			"诗落凝｜我七岁那年，爹拿筷子教我认燕尾榫。他留下的图，我认得；他答应过的灯，我来挂。",
			"陆舟｜……口气倒硬。当年发大水，你爹拆了自家的船补桥，送走最后一户人。上月又一场水，桥心塌了。你要试，便试。我还欠他一碗面，这张半幅图你先拿去——南岸桥头的顾青，等它等了十年。",
		},
		Action: "收好半幅桥图", Fame: 5, Reward: "半幅桥图",
	},
	{
		ID: "plan", Chapter: 0, Title: "认一认榫眼", Goal: "去南桥头找木匠顾青", At: []string{"gu"},
		Pages: []string{
			"顾青｜你是诗师傅的闺女？……凝儿，不是我刁难。你爹的燕尾榫，我学了十年才敢落凿；女子做木匠，云溪没有这个先例。这半幅图，你还是拿回去收着吧。",
			"诗落凝｜顾师傅，你看这道缺口。爹在家时，拿筷子教过我。图纸上这一笔收得急，是因为他当日赶着去渡口扎船。",
			"顾青｜……这道榫眼，除了师父，也只有你画得出来。好，算我眼拙。巧了，我手里正是另一半图。沿南岸往西，我给三处木料结了红绳。你若真能把它们带回来，咱们就合桥。",
			"顾青｜丑话说在前头：桥上错半寸，我顾青不替你担。这活计认的是手上功夫，不认男女。",
		},
		Action: "接下修桥的活", Fame: 5, Reward: "归雁桥图",
	},
	{
		ID: "timber", Chapter: 1, Title: "三捆红绳", Goal: "沿南岸拾齐三份木料", At: []string{"beam", "pine", "oak"},
		Pages: []string{
			"诗落凝｜红绳还在。水把木头冲得发白，刨去外头这一层，里面的年轮倒像新的一样。爹挑的料，十年也朽不了。",
			"诗落凝｜旧船梁沉，松木料长，橡木楔硬。一路过来，没人肯搭把手。他们都说：姑娘家拾什么木头，回去绣花罢了。",
			"诗落凝｜可爹的图纸上，梁、板、楔，一处也离不开。我偏要把这三捆料，一根不少地带回桥头。",
		},
		Action: "解绳收料", Fame: 5, Reward: "三份桥料",
	},
	{
		ID: "repair", Chapter: 1, Title: "归雁合龙", Goal: "回南桥头拼合桥面", At: []string{"bridge"}, Puzzle: "join",
		Pages: []string{
			"顾青｜料齐了。先搭梁，再铺松木板，最后打进橡木楔。听见咔嗒一声，就再也拔不出来了。",
			"诗落凝｜爹的灯先借你照一照。最后一榫，我来。",
			"顾青｜……桥上人多眼杂，你只管下手。若有人问，就说是顾青盯着你打的——等等，你刚才那一锤，落得比我还稳。",
			"诗落凝｜顾师傅，这桥是爹修的，也是我修的。往后旁人再提“工匠之女”，我想让他们先想起这座桥。",
		},
		Action: "落下最后一锤", Fame: 20, Reward: "归雁桥通行 · 镇库每日多收 3 文",
	},
	{
		ID: "farmer", Chapter: 1, Title: "等水的秧苗", Goal: "过桥去稻香田找沈禾", At: []string{"shen"},
		Pages: []string{
			"沈禾｜我方才第一个跑过桥，半路又折了回来。往北一看，秧苗都黄了，跑这么急做什么呢？",
			"沈禾｜河水比田还高，可三道水渠让淤泥堵死了。你去西边的闸口，把水从河里引到田里。我来撒种。",
			"沈禾｜……你莫怪我方才迟疑。姑娘家来修水闸，我活到这把年纪还是头回见。可这秧苗等不起，我宁可信你一回。",
			"诗落凝｜信我一回便好。这渠水通到田头，女子能不能成事，自有分晓。",
		},
		Action: "借一把清淤锄", Fame: 5, Reward: "清淤锄",
	},
	{
		ID: "water", Chapter: 1, Title: "春水到田", Goal: "转动水渠，引水入田", At: []string{"sluice"}, Puzzle: "canal",
		Pages: []string{
			"诗落凝｜水从左边的河口进，往右边的田埂去。只要扳正渠里的竹节，水就能流到秧苗根下。",
			"诗落凝｜爹说过，水不看出身，也不认男女。引对了路，它自会往田里走。",
			"沈禾｜若这水真通了，我头一个替你把“女子不能成事”的闲话驳回去。",
		},
		Action: "提闸放水", Fame: 15, Reward: "稻田复耕 · 每日多收 6 石粮",
	},
	{
		ID: "doctor", Chapter: 2, Title: "一双受伤的手", Goal: "去西市回春药铺找顾棠", At: []string{"tang"},
		Pages: []string{
			"顾棠｜哥哥又把带血的手藏在袖子里了吧？他今日肯定还说，做木匠的手上哪有不长刺的。",
			"顾棠｜你既接了修桥的活，我便不拿你当娇客。可你也要想清楚：镇上人嘴上说“姑娘家学医是积德”，轮到请医议事，却只肯听男子的。",
			"顾棠｜跟我认两味药。先采紫叶的紫苏，再摘开白花的白芷。百草园在北岭，留着根，来年还会长。你我多学一味本事，往后便少看一回脸色。",
			"诗落凝｜我记下了。顾医师，这药笺上的字，比镇上的闲话有用得多。",
		},
		Action: "记下药笺", Fame: 5, Reward: "顾棠的药笺",
	},
	{
		ID: "pick", Chapter: 2, Title: "留根待来春", Goal: "去北岭辨认两味药", At: []string{"garden"}, Puzzle: "herb",
		Pages: []string{
			"诗落凝｜竹篱上系着好多小布条。有人谢她治好了咳嗽，有人说，等船再过桥，就带孩子回来。",
			"诗落凝｜布条间还夹着几句闲话：“女子行医，能有什么真本事？”可顾医师的药方，救的偏偏是镇上的人。",
			"诗落凝｜药要认叶色、辨花色，还要留着根。做人做事也当如此——不看旁人怎么说，只看手里做得如何。",
		},
		Action: "包好药草", Fame: 5, Reward: "紫苏、白芷",
	},
	{
		ID: "medicine", Chapter: 2, Title: "桥边义诊", Goal: "把药交给回春药铺的顾棠", At: []string{"tang"},
		Pages: []string{
			"顾棠｜连根都留好了。哥哥不爱上药，倒舍得把师父留下的东西全给你。这张残纸是从旧桥梁里取出来的。",
			"顾棠｜义诊棚一摆出来，排队的乡邻比往年都多。还有人说：“头一回让姑娘家看诊，倒比从前仔细。”",
			"顾棠｜这张残纸像是名册，末尾按了十几个手印。望江塔旁的苏先生很会认旧字，你去问他。他若推辞，你就说，这纸上也有女子出的力。",
			"诗落凝｜我这就去。这纸上的名字，一个也不该被忘记。",
		},
		Action: "帮顾棠摆好义诊桌", Fame: 10, Reward: "民心 +8 · 水浸的名册",
	},
	{
		ID: "scholar", Chapter: 3, Title: "纸背有字", Goal: "向望江塔旁的苏砚求教", At: []string{"su"},
		Pages: []string{
			"苏砚｜渡簿？……你一个姑娘家，也来问这些旧纸。念你父亲的名字在这上头：“陆舟，船一艘。杜芸，面两担。诗师傅……”后面洇了。这是十年前的渡簿，记的是每家拿什么出来救人。",
			"诗落凝｜先生，这上头既有杜掌柜的两担面，为何就不能有诗家女儿的名字？",
			"苏砚｜……口舌倒利。当年镇民在北岭刻了一块碑，出钱出力的人都在上头，碑上刻的却多是男丁的名字。你若真想知道先人许了什么，带上纸墨，拓下那四个大字给我看看。",
			"诗落凝｜我这就去。拓回来，还想请先生把碑上漏掉的名字也补上。",
		},
		Action: "借纸墨一副", Fame: 5, Reward: "拓碑纸墨",
	},
	{
		ID: "inscription", Chapter: 3, Title: "碑上的约定", Goal: "去北岭旧碑拓下四字", At: []string{"stone"}, Puzzle: "rubbing",
		Pages: []string{
			"诗落凝｜青苔下有四幅小画，画旁刻着一行细字：“待桥再通，凭此约，请还乡人吃一碗热面。”落款是杜芸。",
			"诗落凝｜碑上捐料的乡民里，有的只写了“某氏”，连名字都没留下。可这碗面的约，偏偏是一个女子落下的款。",
			"诗落凝｜苏先生说得对，这碑上漏了许多名字。等拓回去，我要请他一个不漏地补上。",
		},
		Action: "揭下拓片", Fame: 5, Reward: "「同渡归家」拓片",
	},
	{
		ID: "promise", Chapter: 3, Title: "一笔旧账", Goal: "带拓片回望江塔", At: []string{"su"},
		Pages: []string{
			"苏砚｜原来是“同渡归家”。那天你父亲走在最后。陆舟记着的那碗面，整条船的人都没吃上。",
			"苏砚｜……你拓得很清楚。我先头说女子经不得这些事，是我教了半辈子书，也教出了偏见。碑上漏掉的名字，我来补；这四个字，也该让女子看见。",
			"苏砚｜我给你写一块招牌。去临水坊寻杜芸，她把炉子留了十年，连柴火都没舍得撤。往后这牌子挂起来，不单是还一碗面，也是叫镇上人看看：女子能把一件事做到底。",
			"诗落凝｜先生，这招牌上的字，我替云溪的女子收下了。",
		},
		Action: "接过手书招牌", Fame: 5, Reward: "同渡面摊招牌",
	},
	{
		ID: "choose", Chapter: 4, Title: "第一锅面", Goal: "和掌柜杜芸商量开张", At: []string{"du"},
		Pages: []string{
			"杜芸｜十年了，咱们今天就把这笔账还了。可炉子只有一座，第一锅该煮给谁？",
			"杜芸｜西市愿赊面粉，咱们给回乡人开粥棚。东市铁匠愿给大锅，成天跑船的客商都能来吃。你来定。",
			"杜芸｜你莫听旁人说“女子守好灶台便是”。灶台前站了十年的是我，如今要拿主意的也该是你。女人家把事做成了，他们自然闭嘴。",
		},
		Action: "选定面摊的经营方向", Fame: 5, Reward: "选定面摊的经营方向",
		Choices: []Choice{
			{Key: "kitchen", Label: "请乡亲吃面", Desc: "民心 +12，每日多收 3 石粮"},
			{Key: "trade", Label: "开商旅面馆", Desc: "镇库每日多收 9 文"},
		},
	},
	{
		ID: "order", Chapter: 4, Title: "东市西市", Goal: "取回开张的物件", At: []string{"grain", "pot"},
		Pages: []string{
			"诗落凝｜单子上没写价钱，只有一句“等开张那日，给我留个靠桥的座儿”。",
			"诗落凝｜赊账的掌柜和打锅的铁匠都说：“姑娘家开铺子，怕不是三天就关门。”字据我按了手印。开张那日，连本带利还他们。",
			"诗落凝｜靠桥的座位空着，等那些愿意回来的人。",
		},
		Action: "签收货物", Fame: 5, Reward: "开张物资",
	},
	{
		ID: "open", Chapter: 4, Title: "面香过桥", Goal: "在临水坊桥头挂起招牌", At: []string{"stall"},
		Pages: []string{
			"杜芸｜劳驾，把招牌再往左挪一寸。好了！隔着河也看得见。船上的客人，面来啦！",
			"诗落凝｜一个挑担的汉子领着妻儿，循着香气上了桥。小孩仰头问他，爹，咱们往后就住在这里了么？",
			"杜芸｜杏花里空着三间屋，正好留给他们。还有一碗，替我捎给陆舟，别让他又等上十年。",
			"杜芸｜你瞧，方才还说“女掌柜撑不起门面”的几位，这会儿都端着碗排在桥头了。凝儿，今日这锅面，是你替咱们煮开的。",
			"诗落凝｜面香不认男女，桥也不认。往后谁再说女子掌不了事，我只请他来尝尝这一碗。",
		},
		Action: "揭匾开市", Fame: 15, Reward: "摊市重开 · 一家三口迁入 · 住处 +3",
	},
	{
		ID: "bowl", Chapter: 5, Title: "欠了十年的面", Goal: "把热面送到柳溪渡", At: []string{"lu"},
		Pages: []string{
			"陆舟｜面坨了。你爹要在，还得跟我抢里头那颗荷包蛋。",
			"陆舟｜当年他给每个上船的人点了盏灯。说是怕大家找不到回来的水路。你这盏，是最后一盏。",
			"陆舟｜……丫头，我头一个说你办不成。修桥、引水、开铺，我一件件看在眼里。你爹若瞧见，怕是连面都忘了吃。",
			"诗落凝｜面要趁热吃。爹的灯，我会挂上；云溪往后的事，我也接得住。",
			"陆舟｜好。顾青收拾好了杏花里那间旧屋。拿着钥匙，去看看那扇窗吧。",
		},
		Action: "收下杏花小院的钥匙", Fame: 5, Reward: "小院铜钥",
	},
	{
		ID: "house", Chapter: 5, Title: "窗下的刻痕", Goal: "打开杏花小院的家门", At: []string{"home"},
		Pages: []string{
			"诗落凝｜窗棂上从矮到高刻着一道道横线。最后一道写着“凝儿七岁”。我竟还记得，刻这道时，我偷偷踮了脚。",
			"顾青｜房契上一直是你的名字。你爹当年说，这院子留给凝儿，不论男女。那时我还笑他多虑——如今才知，他比我们看得远。",
			"诗落凝｜今夜全镇的人都到桥头来。爹把灯留给了我，我也该把灯点起来了。",
			"顾青｜旧灯我添好了油。去吧，别让桥头的人等久了。",
		},
		Action: "推窗点灯", Fame: 5, Reward: "获得杏花小院 · 可安寝至次日",
	},
	{
		ID: "festival", Chapter: 5, Title: "归雁灯会", Goal: "走到归雁桥心点灯", At: []string{"lights"},
		Pages: []string{
			"陆舟｜从前每家出一块木头，才铺成了这座桥。今夜也一样，每户人家都带了一盏灯。",
			"诗落凝｜我把爹那盏挂在桥心。水面上跳出好多细碎的光，一直往远处去。这回，轮到我留在岸上接人了。",
			"杜芸｜凝儿，明儿来吃面！记得早点来，听说上游有一队船，要来咱们镇上做买卖。",
			"苏砚｜诗落凝，镇上的父老方才都在议事堂里点了头：桥是你合的，水是你引的，铺子也是你撑起来的。从今夜起，云溪镇的管事，由你来当。",
			"诗落凝｜从前他们说我一个工匠的女儿成不了事，说女子不该抛头露面。今日我接了这枚印，不是为了叫谁服气，是要让后来的人知道——女子也能把事做成。",
			"苏砚｜好。云溪开镇以来，第一位女管事，今日便立在这里。日后女子亦可任事、入仕，这先例，是你亲手开的。",
		},
		Action: "为归家人点灯", Fame: 10, Reward: "桥灯长明 · 受举为云溪第一位女管事 · 第一章完",
	},
}

// stepIndex 是主线 ID 到顺序下标的映射。
var stepIndex = func() map[string]int {
	m := make(map[string]int, len(Steps))
	for i := range Steps {
		m[Steps[i].ID] = i
	}
	return m
}()

// ChapterNames 与 story.js 的 chapters 一致。
var ChapterNames = []string{"一纸归信", "桥上春水", "药香入巷", "旧碑新字", "一碗热面", "万家灯火"}

// StepByID 按稳定 ID 查询主线节点。
func StepByID(id string) (*Step, bool) {
	i, ok := stepIndex[id]
	if !ok {
		return nil, false
	}
	return &Steps[i], true
}

// Place 是一个交互点/地标。Person 为 -1 表示没有可交谈的人物。
type Place struct {
	Key    string
	Name   string
	X      float64
	Z      float64
	Person int
}

// placesOrder 与 story.js 中 places 对象的键顺序一致：
// 先是客户端 locations（店铺、采集点），再是 21 个主线/家书交互点。
var placesOrder = []string{
	"general", "bank", "pharmacy", "smith", "grainShop", "teahouse", "silkShop",
	"herbs", "mine", "grove", "lake", "peach", "tea", "rice",
	"lu", "gu", "beam", "pine", "oak", "bridge", "shen", "sluice", "tang", "garden",
	"su", "stone", "du", "grain", "pot", "stall", "home", "lights", "page1", "page2", "page3",
}

// Places 汇总 story.js 的 places：店铺/采集点仅有名称与坐标，额外交互点带人物下标。
var Places = func() map[string]*Place {
	m := make(map[string]*Place, len(placesOrder))
	for _, key := range placesOrder {
		if sh, ok := Shops[key]; ok {
			m[key] = &Place{Key: key, Name: sh.Name, X: sh.At[0], Z: sh.At[1], Person: -1}
			continue
		}
		if src, ok := Sources[key]; ok {
			m[key] = &Place{Key: key, Name: src.Name, X: src.At[0], Z: src.At[1], Person: -1}
			continue
		}
		m[key] = &Place{Key: key, Person: -1}
	}
	special := []struct {
		key, name string
		x, z      float64
		person    int
	}{
		{"lu", "陆舟", 6.15, 7.55, 4},
		{"gu", "顾青", -1.44, 7.83, 2},
		{"beam", "旧船梁", -9, 8.48, -1},
		{"pine", "松木料", -17, 7.63, -1},
		{"oak", "橡木楔", -28.2, 8.56, -1},
		{"bridge", "归雁桥南", 0, 7.25, -1},
		{"shen", "沈禾", -8.65, 0.36, 0},
		{"sluice", "稻田水闸", -12.2, 0.29, -1},
		{"tang", "顾棠", -22.92, -3.65, 5},
		{"garden", "百草园南篱", -16, -19.66, -1},
		{"su", "苏砚", -1.92, -3.97, 3},
		{"stone", "北岭旧碑", 0.84, -19.23, -1},
		{"du", "杜芸", 4.46, -0.11, 1},
		{"grain", "米铺粮车", -34, -3.55, -1},
		{"pot", "铁铺大锅", 23, -3.38, -1},
		{"stall", "临水面摊", 2.46, 0.42, -1},
		{"home", "杏花小院", -5.91, 8.63, -1},
		{"lights", "归雁桥心", 0, 4, -1},
		{"page1", "渔篓里的信", -30.8, 8.34, -1},
		{"page2", "窑边的信", 29, 14.55, -1},
		{"page3", "茶楼的信", -10.96, 19.78, -1},
	}
	for _, sp := range special {
		m[sp.key] = &Place{Key: sp.key, Name: sp.name, X: sp.x, Z: sp.z, Person: sp.person}
	}
	return m
}()

// Letters 是三封支线家书的正文（key 与 places 中的 page1..page3 对应）。
var Letters = map[string]string{
	"page1": "“诗师傅，渔网捞上来一只小木马。我把轮子补了，等凝儿回来还她。”　——芦湾渔翁",
	"page2": "“烧坏了七只碗，第八只才像样。碗底画着两只雁，一只大，一只小。”　——窑工阿陶",
	"page3": "“船离岸时，凝儿把茶钱压在了壶底。铜钱还在，茶也给她留着。”　——茶娘阿柳",
}

// Recipe 是拼图题的定义。
type Recipe struct {
	Hint   string
	Tiles  []string
	Answer []int
	Error  string
}

// Recipes 与 story.js 的 recipes 一致。
var Recipes = map[string]Recipe{
	"join": {
		Hint:  "顾青的图纸写着「梁在下，板居中，楔收尾」。依次选材，把桥面合拢。",
		Tiles: []string{"橡木楔", "旧船梁", "松木料"}, Answer: []int{1, 2, 0},
		Error: "楔子得锁住桥板。按从下到上的顺序再试一次。",
	},
	"herb": {
		Hint:  "照顾棠的药笺，先寻紫叶，再取白花。别伤了还没开花的幼苗。",
		Tiles: []string{"黄花 · 蒲公英", "白花 · 白芷", "紫叶 · 紫苏", "嫩芽 · 青蒿"}, Answer: []int{2, 1},
		Error: "这株与药笺对不上。松开手，再看看叶色和花色。",
	},
	"rubbing": {
		Hint:  "按碑上的小图拓字。第一幅是两个人，第二幅是篙，第三幅是小舟，最后是炊烟下的屋檐。",
		Tiles: []string{"归", "家", "同", "渡"}, Answer: []int{2, 3, 0, 1},
		Error: "墨色太重了。两人同心，撑篙渡水，乘舟归家。",
	},
}

// Canals 是水渠九格竹节的初始朝向。位含义见 Irrigate 与 Rotate。
var Canals = []int{9, 6, 5, 12, 5, 3, 5, 9, 6}

// Reach 是客户端统一的交互半径。
const Reach = 1.32

// CreateJourney 对应客户端 journey.js 的 createJourney()。
func CreateJourney() Hero {
	bonds := make([]int, 6)
	return Hero{
		Quest: "letter",
		X:     5.15, Z: 6.74, Angle: 0.42,
		Fame: 0, Route: "",
		Found: []string{}, Notes: []string{},
		Meal: -1, Coins: 24,
		Bag:    FreshBag(),
		Bonds:  bonds,
		Closet: append([]int(nil), InitialOutfitIDs...),
		Outfit: FreshOutfit(),
	}
}

// Rank 是个人威望对应的称号。
func Rank(h *Hero) string {
	switch {
	case h.Fame >= 150:
		return "云溪义士"
	case h.Fame >= 100:
		return "乡里名人"
	case h.Fame >= 35:
		return "热心乡邻"
	default:
		return "异乡人"
	}
}

// Growth 是根据主线完成度显示的镇子气象。
func (s *State) Growth() string {
	switch {
	case s.Finished("festival"):
		return "万家灯火"
	case s.Finished("open"):
		return "百业初兴"
	case s.Finished("water"):
		return "稻香复归"
	case s.Finished("repair"):
		return "两岸重连"
	default:
		return "水患初歇"
	}
}

// ObjectiveView 是当前主线目标的展示视图。
type ObjectiveView struct {
	Step    *Step
	At      []string
	Goal    string
	Chapter string
}

// Objective 返回当前主线目标；完成后返回 nil。
func (s *State) Objective() *ObjectiveView {
	step, ok := StepByID(s.Hero.Quest)
	if !ok {
		return nil
	}
	v := &ObjectiveView{Step: step, Goal: step.Goal}
	if step.Chapter >= 0 && step.Chapter < len(ChapterNames) {
		v.Chapter = ChapterNames[step.Chapter]
	}
	if s.Hero.Quest == "order" {
		if s.Hero.Route == "trade" {
			v.At = []string{"pot"}
			v.Goal = "去东市铁匠铺取锅"
		} else {
			v.At = []string{"grain"}
			v.Goal = "去西市丰年米铺取面粉"
		}
		return v
	}
	v.At = make([]string, 0, len(step.At))
	for _, k := range step.At {
		if !containsString(s.Hero.Found, k) {
			v.At = append(v.At, k)
		}
	}
	return v
}

// Distance 返回诗落凝当前位置到交互点的平面距离。
func Distance(h *Hero, id string) float64 {
	pl, ok := Places[id]
	if !ok {
		return math.Inf(1)
	}
	return distanceBetween(h.X, h.Z, pl.X, pl.Z)
}

// Closest 返回 ids 中距离诗落凝最近的交互点（空输入返回空串）。
func Closest(h *Hero, ids []string) string {
	best := ""
	bestD := math.Inf(1)
	for _, id := range ids {
		d := Distance(h, id)
		if d < bestD {
			bestD, best = d, id
		}
	}
	return best
}

// Interactions 返回诗落凝当前可交互的目标（与 journey.js interactions 一致）。
// 当前主线目标优先，其次才是人物、未读家书、已解锁小院/面摊和店铺采集点。
func (s *State) Interactions() string {
	h := &s.Hero
	targets := []string{}
	if obj := s.Objective(); obj != nil {
		targets = obj.At
	}
	focus := Closest(h, targets)
	if focus != "" && Distance(h, focus) <= Reach {
		return focus
	}
	others := make([]string, 0, len(Places)+len(Shops)+len(Sources))
	seen := map[string]bool{}
	add := func(id string) {
		if !seen[id] {
			seen[id] = true
			others = append(others, id)
		}
	}
	for _, id := range placesOrder {
		pl := Places[id]
		if pl.Person >= 0 ||
			(Letters[id] != "" && !containsString(h.Notes, id)) ||
			(id == "home" && s.Finished("house")) ||
			(id == "stall" && s.Finished("open")) {
			add(id)
		}
	}
	for _, key := range shopOrder {
		add(key)
	}
	for _, key := range sourceOrder {
		add(key)
	}
	near := Closest(h, others)
	if near != "" && Distance(h, near) <= Reach {
		return near
	}
	return ""
}

// InventoryEntry 是主线推导出的任务物品（只读，不占行囊格，也不能交易）。
type InventoryEntry struct {
	Name string
	Desc string
}

// Inventory 根据当前进度推导任务物品栏，逻辑与 journey.js inventory 一致。
func (s *State) Inventory() []InventoryEntry {
	h := &s.Hero
	out := make([]InventoryEntry, 0, 8)
	out = append(out, InventoryEntry{"旧船灯", map[bool]string{true: "已挂在归雁桥心", false: "父亲亲手扎的最后一盏灯"}[s.Finished("festival")]})
	item := func(from, until, name, note string) {
		if s.Finished(from) && (until == "" || !s.Finished(until)) {
			out = append(out, InventoryEntry{name, note})
		}
	}
	item("letter", "plan", "半幅桥图", "南岸的顾青有另一半")
	item("plan", "repair", "归雁桥图", "梁在下，板居中，楔收尾")
	if !s.Finished("repair") {
		for _, id := range h.Found {
			if pl, ok := Places[id]; ok {
				out = append(out, InventoryEntry{pl.Name, "归雁桥修缮用料"})
			}
		}
	}
	item("farmer", "water", "清淤锄", "沈禾借出的旧农具")
	item("doctor", "pick", "顾棠的药笺", "先采紫叶，再摘白花")
	item("pick", "medicine", "紫苏与白芷", "带回药铺，留给义诊")
	item("medicine", "scholar", "水浸的名册", "仿佛能看见父亲的名字")
	item("scholar", "inscription", "拓碑纸墨", "北岭旧碑上有四幅小画")
	item("inscription", "", "同渡归家", "十年前的约定")
	item("promise", "open", "面摊招牌", "苏先生亲笔")
	orderName := "面粉"
	if h.Route == "trade" {
		orderName = "铁锅"
	}
	item("order", "open", orderName, "杜芸等着你开张")
	item("open", "bowl", "一碗热面", "给柳溪渡的陆舟")
	item("bowl", "", "小院铜钥", "杏花里，窗下有故人刻痕")
	if len(h.Notes) == 3 {
		out = append(out, InventoryEntry{"木雁", "三封旧信拼出的木雁图样"})
	}
	return out
}

// Rotate 把水渠竹节顺时针旋转一格。方向用 ↑=1 →=2 ↓=4 ←=8 的位表示。
func Rotate(mask int) int {
	return (mask >> 3) | ((mask << 1) & 15)
}

// Irrigate 从河口（第 4 格）出发做洪水填充，返回所有能通水的格子下标。
// 地图为 3×3，下标从左到右、从上到下。水流不可左右穿越换行。
func Irrigate(tiles []int) map[int]bool {
	wet := make(map[int]bool, 9)
	queue := make([]int, 0, 9)
	if len(tiles) > 3 && tiles[3]&8 != 0 {
		wet[3] = true
		queue = append(queue, 3)
	}
	type dirSpec struct{ dir, offset, back int }
	dirs := []dirSpec{{1, -3, 4}, {2, 1, 8}, {4, 3, 1}, {8, -1, 2}}
	for head := 0; head < len(queue); head++ {
		i := queue[head]
		for _, d := range dirs {
			if d.dir == 2 && i%3 == 2 {
				continue
			}
			if d.dir == 8 && i%3 == 0 {
				continue
			}
			j := i + d.offset
			if j < 0 || j >= len(tiles) {
				continue
			}
			if tiles[i]&d.dir != 0 && tiles[j]&d.back != 0 && !wet[j] {
				wet[j] = true
				queue = append(queue, j)
			}
		}
	}
	return wet
}

// Solved 判断谜题答案是否有效。type 为空视为没有谜题。
func Solved(puzzle string, tiles []int) bool {
	if puzzle == "" {
		return true
	}
	if puzzle == "canal" {
		if len(tiles) != 9 {
			return false
		}
		for i, m := range tiles {
			ok := false
			for n := 0; n < 4; n++ {
				r := Canals[i]
				for k := 0; k < n; k++ {
					r = Rotate(r)
				}
				if r == m {
					ok = true
					break
				}
			}
			if !ok {
				return false
			}
		}
		wet := Irrigate(tiles)
		return wet[5] && tiles[5]&2 != 0
	}
	recipe, ok := Recipes[puzzle]
	if !ok {
		return false
	}
	if len(tiles) != len(recipe.Answer) {
		return false
	}
	for i, n := range recipe.Answer {
		if tiles[i] != n {
			return false
		}
	}
	return true
}

// Complete 尝试完成当前主线的一步（对应 journey.js complete）。
//
// at 必须是本节允许的交互点、诗落凝必须在交互半径内、谜题答案正确且（若有）选项有效。
// 失败时状态保持不变。拾到第一、二份修桥木料时返回进度文案但不推进节点。
func (s *State) Complete(at string, answer []int, choice string) (string, error) {
	h := &s.Hero
	step, ok := StepByID(h.Quest)
	if !ok {
		return "", ruleErr("已没有待完成的主线")
	}
	if !containsString(step.At, at) {
		return "", ruleErr("这里不是本节的交互地点")
	}
	if Distance(h, at) > Reach {
		return "", ruleErr("距离太远，请走近一些")
	}
	if !Solved(step.Puzzle, answer) {
		if r, ok := Recipes[step.Puzzle]; ok {
			return "", ruleErr(r.Error)
		}
		return "", ruleErr("水还没有流到田里，再检查一下渠里的竹节。")
	}
	if len(step.Choices) > 0 {
		valid := false
		for _, c := range step.Choices {
			if c.Key == choice {
				valid = true
				break
			}
		}
		if !valid {
			return "", ruleErr("请选择面摊的经营方向")
		}
	}
	if step.ID == "timber" {
		if containsString(h.Found, at) {
			return "", ruleErr("这份材料已经收过了")
		}
		h.Found = append(h.Found, at)
		if len(h.Found) < 3 {
			return "拾得" + Places[at].Name + " · " + itoa(len(h.Found)) + " / 3", nil
		}
	}
	if step.ID == "choose" {
		h.Route = choice
	}
	if nxt, ok := stepIndex[step.ID]; ok && nxt+1 < len(Steps) {
		h.Quest = Steps[nxt+1].ID
	} else {
		h.Quest = "end"
	}
	h.Fame += step.Fame
	if pl, ok := Places[at]; ok && pl.Person >= 0 && pl.Person < len(h.Bonds) {
		h.Bonds[pl.Person] += 10
	}
	if step.ID == "medicine" {
		s.Mood = minInt(100, s.Mood+8)
	}
	if step.ID == "open" {
		s.Pop += 3
		if h.Route == "kitchen" {
			s.Mood = minInt(100, s.Mood+12)
		}
	}
	prize := map[string]int{
		"letter": 20001, "repair": 50002, "water": 20004,
		"medicine": 20010, "open": 20003, "festival": 50005,
	}[step.ID]
	var drops []Drop
	merit := 1
	if prize != 0 {
		drops = []Drop{{prize, 1}}
		merit = 3
	}
	extra := Grant(h, step.Title, drops, merit, 0)
	message := step.Reward + " · 威望 +" + itoa(step.Fame) + " · " + trimSourceLine(extra, step.Title)
	if step.ID == "festival" && UnlockOutfit(h, 60006) {
		message += " · 获得衣着「云溪管事袍」"
	}
	return message, nil
}

// ReadNote 读取一封散落的家书：加 5 威望、6 文私钱，三封集齐可在任务物品中看到木雁。
func (s *State) ReadNote(id string) (string, error) {
	h := &s.Hero
	if _, ok := Letters[id]; !ok {
		return "", ruleErr("这里没有旧信")
	}
	if containsString(h.Notes, id) {
		return "", ruleErr("这封信已经读过了")
	}
	if Distance(h, id) > Reach {
		return "", ruleErr("距离太远，请走近一些")
	}
	h.Notes = append(h.Notes, id)
	h.Fame += 5
	Grant(h, "散落的家书", nil, 0, 6)
	msg := "旧信 " + itoa(len(h.Notes)) + "/3 · 铜钱 +6 · 威望 +5"
	if len(h.Notes) == 3 {
		msg += " · 获得木雁"
	}
	return msg, nil
}

// Eat 在临水面摊请邻里吃面：每个游戏日一次，花 2 文私钱，杜芸情谊与民心各 +2。
func (s *State) Eat() (string, error) {
	h := &s.Hero
	if !s.Finished("open") {
		return "", ruleErr("面摊还没有开张")
	}
	if Distance(h, "stall") > Reach {
		return "", ruleErr("距离太远，请走近一些")
	}
	if h.Meal == s.Day {
		return "", ruleErr("今日已经请过邻里")
	}
	if h.Coins < 2 {
		return "", ruleErr("私钱不足")
	}
	h.Meal = s.Day
	h.Coins -= 2
	logBag(h, "请邻里吃面 · 私钱 -2 文")
	h.Bonds[1] += 2
	s.Mood = minInt(100, s.Mood+2)
	return "请邻里吃面 · 杜芸情谊 +2 · 民心 +2", nil
}
