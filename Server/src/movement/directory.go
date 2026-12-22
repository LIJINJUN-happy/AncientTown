package movement

import (
	"encoding/json"
	"errors"
	"fmt"

	"go.mongodb.org/mongo-driver/bson"
	"mixture/src/database"
	rules "mixture/src/game"
)

// actor_server/game 的存档契约。这里用独立的只读视图读取，避免 interactive_server
// 变成第二个能修改背包/任务的地方；写权限仍然只有 actor_server 的 game 模块。
const (
	GameDBName        = "yunxi"
	PlayersCollection = "players"
	SavesCollection   = "game_saves"
)

// SaveSnapshot 是移动模块从游戏存档读取的最小快照：初始位置、任务节点与加速状态。
// 只有任务进度会影响地图（修桥/开市），所以不需要把整份存档搬进 interactive_server。
type SaveSnapshot struct {
	X     float64
	Z     float64
	Angle float64
	Quest string
	Boost float64
}

// Scene 返回该任务进度对应的动态地图机关。
func (s SaveSnapshot) Scene() SceneState { return SceneForQuest(s.Quest) }

// Directory 是移动模块所需的账号/存档只读门面。生产环境用 MongoDirectory，
// 测试用内存实现；它不允许调用者写入 actor_server 的业务存档。
type Directory interface {
	// LookupPlayerID 按 token 的 sha256 十六进制查找 actor_server 已创建的玩家。
	LookupPlayerID(tokenHash string) (playerID string, found bool, err error)
	// LoadSaveSnapshot 只读指定存档位的初始位置与任务进度；found=false 表示尚未建档。
	LoadSaveSnapshot(saveKey string) (snapshot *SaveSnapshot, found bool, err error)
}

// MongoDirectory 直接读取 actor_server 的 players / game_saves 集合。
type MongoDirectory struct{}

func (MongoDirectory) LookupPlayerID(tokenHash string) (string, bool, error) {
	var doc struct {
		PlayerID string `bson:"player_id"`
	}
	found, err := database.MongoFindOneDecode(GameDBName, PlayersCollection, bson.M{"_id": tokenHash}, &doc)
	if err != nil || !found {
		return "", false, err
	}
	if doc.PlayerID == "" {
		return "", false, errors.New("movement: player document missing player_id")
	}
	return doc.PlayerID, true, nil
}

func (MongoDirectory) LoadSaveSnapshot(saveKey string) (*SaveSnapshot, bool, error) {
	var doc struct {
		StateJSON string `bson:"state_json"`
	}
	found, err := database.MongoFindOneDecode(GameDBName, SavesCollection, bson.M{"_id": saveKey}, &doc)
	if err != nil || !found {
		return nil, false, err
	}
	var raw struct {
		Hero struct {
			X     float64 `json:"x"`
			Z     float64 `json:"z"`
			Angle float64 `json:"angle"`
			Quest string  `json:"quest"`
			Bag   struct {
				Boost float64 `json:"boost"`
			} `json:"bag"`
		} `json:"hero"`
	}
	if err := json.Unmarshal([]byte(doc.StateJSON), &raw); err != nil {
		return nil, false, fmt.Errorf("movement: decode state_json: %w", err)
	}
	if !knownQuest(raw.Hero.Quest) {
		return nil, false, fmt.Errorf("movement: save has unknown quest %q", raw.Hero.Quest)
	}
	return &SaveSnapshot{
		X: raw.Hero.X, Z: raw.Hero.Z, Angle: raw.Hero.Angle,
		Quest: raw.Hero.Quest, Boost: raw.Hero.Bag.Boost,
	}, true, nil
}

// knownQuest 防止损坏/不完整的存档被当成“全部完成”，从而打开不该开放的桥或摊位。
func knownQuest(quest string) bool {
	if quest == "end" {
		return true
	}
	for i := range rules.Steps {
		if rules.Steps[i].ID == quest {
			return true
		}
	}
	return false
}
