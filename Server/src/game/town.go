package game

// FolkInfo 是镇民名册中的六位主事（与 town.js folk 一致）。
type FolkInfo struct {
	Name string
	Job  string
	Note string
}

// Folk 是六位固定主事。
var Folk = []FolkInfo{
	{"沈禾", "农人", "与陆舟约好，秋收后一起运新米。"},
	{"杜芸", "掌柜", "常向苏砚求字，挂在铺前。"},
	{"顾青", "木匠", "正为妹妹顾棠做一架花车。"},
	{"苏砚", "塾师", "每逢初一，来塔下教孩子认字。"},
	{"陆舟", "船夫", "替沈禾捎来上游的稻种。"},
	{"顾棠", "医师", "常与哥哥顾青上山采药。"},
}

// Effects 是前六处原有地标每次修缮的收益描述。
var Effects = []string{
	"每日多收 6 石粮",
	"每日多得 5 文钱",
	"每日多采 3 捆木",
	"每日多得 1 点民心",
	"每日多得 4 文钱",
	"可再安置 6 人",
}

// JobInfo 是乡里委托定义。
type JobInfo struct {
	Title  string
	Story  string
	Target int
	Unit   string
	N      int
	Reward string
}

// Jobs 是三天一循环的乡里委托。job 下标同时决定完成奖励物品和重复奖励。
var Jobs = []JobInfo{
	{"春水修渠", "沈禾请木匠引溪水入田，想赶在插秧前把水渠修好。", 2, "wood", 12, "稻田永久增产 4 石／日"},
	{"江上书船", "苏砚想把旧书送去对岸，船夫只求备足沿途的口粮。", 4, "rice", 24, "渡口每日多得 4 文钱"},
	{"杏林义诊", "顾棠愿为过路行人施药，请镇上帮忙置办药材。", 5, "cash", 35, "民心增加 12 点，迁入 2 人（受住所限制）"},
}

// Units 是镇务资源的中文单位。
var Units = map[string]string{
	"herbs": "药材",
	"ore":   "铁矿",
	"tea":   "茶叶",
	"mood":  "民心",
	"wood":  "木材",
	"rice":  "粮食",
	"cash":  "铜钱",
}

// Amount 是一个“资源 key → 数量”的二元组，用切片以保持与客户端对象键的固定顺序。
type Amount struct {
	Key string
	N   int
}

// District 是后期新增的 12 处可办理地点。
type District struct {
	Name        string
	Area        string
	At          [3]float64 // x, y(高度), z
	Description string
	Action      string
	Cost        []Amount
	Gain        Amount
	Bonus       int
	Link        int
}

// Sites 是全部 18 处地标：前 6 处沿用旧档顺序，新增地点只能追加在末尾。
var Sites = []string{
	"稻香田", "临水坊", "听松院", "望江塔", "柳溪渡", "杏花里",
	"回春药铺", "铁匠铺", "丰年米铺", "百草园", "青石矿场", "云雾茶园",
	"听雨茶楼", "松风林场", "芦湾渔场", "桃源果庄", "赤陶窑", "锦绣坊",
}

// Districts 与 districts.js 的 districts 数组逐项对应（下标 0 对应 site 6）。
var Districts = []District{
	{Name: "回春药铺", Area: "西市", At: [3]float64{-23, 4, -6}, Description: "顾棠在这里坐诊，药材可去北岭的百草园采摘。", Action: "开方施药", Cost: []Amount{{"herbs", 3}}, Gain: Amount{"mood", 7}, Bonus: 2, Link: 9},
	{Name: "铁匠铺", Area: "东市", At: [3]float64{23, 3, -6}, Description: "铁匠用木材生火冶铁，打成农具后交给商队。", Action: "锻造农具", Cost: []Amount{{"ore", 3}, {"wood", 2}}, Gain: Amount{"cash", 32}, Bonus: 6, Link: 10},
	{Name: "丰年米铺", Area: "西市", At: [3]float64{-34, 3, -6}, Description: "每日开仓一次，镇民可以低于市价买新米。", Action: "购入新米", Cost: []Amount{{"cash", 15}}, Gain: Amount{"rice", 20}, Bonus: 4},
	{Name: "百草园", Area: "北岭", At: [3]float64{-16, 2, -23}, Description: "药圃种有白芷与紫苏，采下后可以送往药铺。", Action: "采摘药材", Gain: Amount{"herbs", 4}, Bonus: 1, Link: 6},
	{Name: "青石矿场", Area: "北岭", At: [3]float64{18, 3, -24}, Description: "山口的矿洞出产铁矿石，东市的铁匠常来收货。", Action: "开采铁矿", Gain: Amount{"ore", 4}, Bonus: 1, Link: 7},
	{Name: "云雾茶园", Area: "北岭", At: [3]float64{0, 2, -26}, Description: "沿垄采下嫩芽，送到南岸茶楼烹茶。", Action: "采摘新茶", Gain: Amount{"tea", 5}, Bonus: 1, Link: 12},
	{Name: "听雨茶楼", Area: "南岸", At: [3]float64{-11, 5, 23}, Description: "凭栏看水，开席待客。茶楼收用云雾茶园的鲜叶。", Action: "烹茶待客", Cost: []Amount{{"tea", 4}}, Gain: Amount{"cash", 25}, Bonus: 5, Link: 11},
	{Name: "松风林场", Area: "东市", At: [3]float64{35, 2, -8}, Description: "伐木工轮换采伐，为修缮和锻造备料。", Action: "采伐松木", Gain: Amount{"wood", 8}, Bonus: 2},
	{Name: "芦湾渔场", Area: "西市", At: [3]float64{-29, 2, 9}, Description: "清晨下网，鲜鱼折入粮仓。", Action: "收网捕鱼", Gain: Amount{"rice", 9}, Bonus: 2},
	{Name: "桃源果庄", Area: "南岸", At: [3]float64{-30, 3, 24}, Description: "桃林的果子可制成果脯，补入镇上的粮仓。", Action: "采收鲜果", Gain: Amount{"rice", 7}, Bonus: 2},
	{Name: "赤陶窑", Area: "东市", At: [3]float64{29, 3, 12}, Description: "以松木烧制陶器，卖给过往船商。", Action: "开窑售陶", Cost: []Amount{{"wood", 5}}, Gain: Amount{"cash", 19}, Bonus: 4, Link: 13},
	{Name: "锦绣坊", Area: "南岸", At: [3]float64{16, 4, 24}, Description: "绣娘收粮代工，为城外的商行赶制锦缎。", Action: "织锦交货", Cost: []Amount{{"rice", 8}}, Gain: Amount{"cash", 18}, Bonus: 4},
}

// Limits 是舆图/镜头范围（客户端 navigation 使用，服务端用于 Move 的位置边界校验）。
var Limits = struct{ West, East, North, South float64 }{-39, 39, -30, 31}

// districtAt 返回站点下标对应的新增地点；不是新增地点时返回 nil。
func districtAt(i int) *District {
	j := i - 6
	if j < 0 || j >= len(Districts) {
		return nil
	}
	return &Districts[j]
}

// DistrictOutput 返回某新增地点按当前等级计算的单次产出。
func DistrictOutput(s *State, i int) (key string, amount int) {
	d := districtAt(i)
	if d == nil {
		return "", 0
	}
	level := 1
	if i >= 0 && i < len(s.Levels) && s.Levels[i] > 0 {
		level = s.Levels[i]
	}
	return d.Gain.Key, d.Gain.N + d.Bonus*(level-1)
}

// Start 对应客户端 town.js start() 的初始存档。
func Start() State {
	levels := make([]int, len(Sites))
	for i := range levels {
		levels[i] = 1
	}
	return State{
		Hero: CreateJourney(),
		Day:  0, Hour: 9, Pop: 28, Cash: 320, Rice: 186, Wood: 96, Mood: 86,
		Herbs: 0, Ore: 0, Tea: 0,
		Used: map[int]int{}, Levels: levels,
		Job: 0, Stage: 0, Due: 5, Done: 0,
		History: []string{"卯时 · 柳溪渡迎来第一艘客船", "辰时 · 沈禾捎来修渠的口信"},
	}
}

// DateParts 返回 [年, 季, 第几日, 时辰名]，对应 town.js date()。
func DateParts(s *State) (year int, season string, weekDay int, period string) {
	seasons := []rune("春夏秋冬")
	branches := []rune("子丑寅卯辰巳午未申酉戌亥")
	year = s.Day/28 + 1
	season = string(seasons[(s.Day/7%4+4)%4])
	weekDay = s.Day%7 + 1
	period = string(branches[(int((s.Hour+1)/2)%12+12)%12])
	return
}

// Cap 是当前人口容量：28 + 杏花里等级×6 + 开市后 +3。
func Cap(s *State) int {
	level := 1
	if len(s.Levels) > 5 && s.Levels[5] > 0 {
		level = s.Levels[5]
	}
	total := 28 + 6*level
	if s.Finished("open") {
		total += 3
	}
	return total
}

// IncomeResult 是每日净收支预览。
type IncomeResult struct {
	Cash int
	Wood int
	Rice int
	Mood int
}

// Income 按当前状态计算每日净收支（rice 已扣除全部人口口粮）。
func Income(s *State) IncomeResult {
	lvl := func(i int) int {
		if i < len(s.Levels) && s.Levels[i] > 0 {
			return s.Levels[i]
		}
		return 1
	}
	field, shop, forest, tower, pier := lvl(0), lvl(1), lvl(2), lvl(3), lvl(4)
	market := ""
	if s.Finished("open") {
		market = s.Hero.Route
	}
	cash := 5*shop + 4*pier
	if s.Done&2 != 0 {
		cash += 4
	}
	if s.Finished("repair") {
		cash += 3
	}
	if market == "trade" {
		cash += 9
	}
	baseRice := []int{25, 30, 44, 9}[((s.Day/7)%4+4)%4]
	rice := baseRice + 6*(field-1)
	if s.Finished("water") {
		rice += 6
	}
	if market == "kitchen" {
		rice += 3
	}
	if s.Done&1 != 0 {
		rice += 4
	}
	rice -= s.Pop
	return IncomeResult{Cash: cash, Wood: 3 * forest, Rice: rice, Mood: tower - 1}
}

// Bill 是一项操作的资源账单。
type Bill struct {
	Cash int
	Wood int
}

// Cost 返回修缮第 i 处地标所需的铜钱与木材。威望 ≥35 后每级铜钱 50→45。
func Cost(s *State, i int) Bill {
	level := 1
	if i >= 0 && i < len(s.Levels) && s.Levels[i] > 0 {
		level = s.Levels[i]
	}
	cashUnit := 50
	if s.Hero.Fame >= 35 {
		cashUnit = 45
	}
	cash := level * cashUnit
	if discount := OutfitStatsFor(&s.Hero).Repair; discount != 0 {
		cash = cash * (100 - discount) / 100
	}
	if cash < 1 {
		cash = 1
	}
	return Bill{Cash: cash, Wood: level * 16}
}

// Prices 返回市集买米和百家宴的粮价。个人威望达到门槛后降价。
type Prices struct {
	Rice  int
	Feast int
}

// Prices 计算市集价格。
func PriceList(s *State) Prices {
	rice, feast := 24, 15
	if s.Hero.Fame >= 100 {
		rice = 20
	}
	if s.Hero.Fame >= 150 {
		feast = 9
	}
	return Prices{Rice: rice, Feast: feast}
}

// Record 向镇志追加一条带时辰前缀的记录，只保留最近 40 条。
func (s *State) Record(msg string) string {
	_, _, _, period := DateParts(s)
	line := period + "时 · " + msg
	s.History = append(s.History, line)
	s.History = trimLast(s.History, 40)
	return line
}

func moodChange(s *State, n int) {
	s.Mood = maxInt(0, minInt(100, s.Mood+n))
}

func nextJob(s *State) {
	s.Stage = 0
	s.Job = (s.Job + 1) % len(Jobs)
	s.Due = s.Day + 5
}

// fieldValue 读取镇务资源，用于账单校验。
func fieldValue(s *State, key string) int {
	switch key {
	case "cash":
		return s.Cash
	case "rice":
		return s.Rice
	case "wood":
		return s.Wood
	case "herbs":
		return s.Herbs
	case "ore":
		return s.Ore
	case "tea":
		return s.Tea
	case "mood":
		return s.Mood
	}
	return 0
}

func addField(s *State, key string, n int) {
	switch key {
	case "cash":
		s.Cash += n
	case "rice":
		s.Rice += n
	case "wood":
		s.Wood += n
	case "herbs":
		s.Herbs += n
	case "ore":
		s.Ore += n
	case "tea":
		s.Tea += n
	case "mood":
		moodChange(s, n)
	}
}

// Advance 推进游戏内小时数并结算跨过的每个整日，返回本次新写入镇志的行。
// 它与 town.js advance 逐项一致：先按当日状态算收支，再 ++day、发资源、调民心、
// 可能迁入/离开，最后处理限时委托的逾期轮换。
func (s *State) Advance(hours float64) []string {
	if !finite(hours) || hours <= 0 {
		return nil
	}
	var lines []string
	s.Hour += hours
	for s.Hour >= 24 {
		s.Hour -= 24
		inc := Income(s)
		s.Day++
		s.Cash += inc.Cash
		s.Wood += inc.Wood
		s.Rice += inc.Rice
		hungry := s.Rice < 0
		if s.Rice < 0 {
			s.Rice = 0
		}
		if hungry {
			moodChange(s, -10)
		} else {
			moodChange(s, inc.Mood+1)
		}
		msg := "入账 " + itoa(inc.Cash) + " 文，粮食净变动 " + itoa(inc.Rice) + " 石"
		if hungry {
			msg = "余粮不足，民心下降 10 点"
			if s.Mood < 50 {
				s.Pop = maxInt(6, s.Pop-1)
			}
		} else if s.Mood >= 80 && s.Day%3 == 0 && s.Pop < Cap(s) {
			s.Pop++
			msg += "，新迁入 1 人"
		}
		lines = append(lines, s.Record(msg))
		if s.Day >= s.Due {
			lines = append(lines, s.Record(Jobs[s.Job].Title+" 逾期，乡民另寻他法"))
			nextJob(s)
		}
	}
	return lines
}

// Act 执行镇务操作，对应 town.js act(s, action, i)。
// action ∈ work/build/buy/sell/feast/accept/deliver；i 是地标下标（deliver 时为目标地标）。
func (s *State) Act(action string, i int) (string, error) {
	job := Jobs[s.Job]
	msg := ""
	var bill []Amount
	var apply func()
	applyDone := false

	if action == "work" && districtAt(i) != nil {
		d := districtAt(i)
		if day, used := s.Used[i]; used && day == s.Day {
			return "", ruleErr("今日已办理，明日再来")
		}
		key, gain := DistrictOutput(s, i)
		if key == "mood" && s.Mood == 100 {
			return "", ruleErr("民心已满")
		}
		bill = d.Cost
		shown := gain
		if key == "mood" {
			shown = minInt(100-s.Mood, gain)
		}
		msg = d.Action + "，" + Units[key] + " +" + itoa(shown)
		apply = func() {
			if key == "mood" {
				moodChange(s, gain)
			} else {
				addField(s, key, gain)
			}
			s.Used[i] = s.Day
		}
		applyDone = true
	} else if action == "build" && i >= 0 && i < len(Sites) && i < len(s.Levels) && s.Levels[i] < 4 {
		c := Cost(s, i)
		bill = []Amount{{"cash", c.Cash}, {"wood", c.Wood}}
		apply = func() { s.Levels[i]++ }
		msg = Sites[i] + " 修缮完工"
		applyDone = true
	} else if action == "buy" {
		bill = []Amount{{"cash", PriceList(s).Rice}}
		apply = func() { s.Rice += 20 }
		msg = "购入 20 石米"
		applyDone = true
	} else if action == "sell" {
		bill = []Amount{{"rice", 20}}
		apply = func() { s.Cash += 16 }
		msg = "售米得 16 文"
		applyDone = true
	} else if action == "feast" && s.Mood < 100 {
		bill = []Amount{{"rice", PriceList(s).Feast}}
		apply = func() { moodChange(s, 8) }
		msg = "摆下百家宴，民心回暖"
		applyDone = true
	} else if action == "accept" && s.Stage == 0 {
		apply = func() { s.Stage = 1 }
		msg = "接下委托「" + job.Title + "」"
		applyDone = true
	} else if action == "deliver" && s.Stage != 0 && i == job.Target {
		bill = []Amount{{job.Unit, job.N}}
		apply = func() {
			if s.Job == 2 {
				moodChange(s, 12)
				s.Pop = minInt(Cap(s), s.Pop+2)
			} else if s.Done&(1<<s.Job) != 0 {
				s.Cash += 40
			}
			s.Done |= 1 << s.Job
			s.Hero.Fame += 3
			prize := []int{30001, 20006, 20008}[s.Job]
			msg = Grant(&s.Hero, msg, []Drop{{prize, 2}}, 2, 8+OutfitStatsFor(&s.Hero).Commission) + " · 威望 +3"
			nextJob(s)
		}
		msg = "办成「" + job.Title + "」"
		applyDone = true
	}
	if !applyDone {
		return "", ruleErr("当前无法办理")
	}
	for _, b := range bill {
		if fieldValue(s, b.Key) < b.N {
			return "", ruleErr(Units[b.Key] + "不足")
		}
	}
	for _, b := range bill {
		addField(s, b.Key, -b.N)
	}
	apply()
	s.Record(msg)
	return msg, nil
}
