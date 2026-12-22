// Package game 是 actor_server 的“游戏”模块：把纯规则域（mixture/src/game）
// 包装成可校验、可持久化、可幂等重试的服务端业务。
package game

import (
	"errors"
	"strings"
	"sync"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"mixture/src/database"
)

const (
	// GameDBName 是云溪镇业务库名。
	GameDBName = "yunxi"
	// PlayersCollection 保存玩家账号：_id = sha256(token) 的十六进制，不落盘明文令牌。
	PlayersCollection = "players"
	// SavesCollection 保存存档：_id = "<player_id>:<slot>"，version 用于乐观锁。
	SavesCollection = "game_saves"
)

// ErrDuplicateKey 表示插入时主键已存在（并发创建账号/存档时出现，调用方可改为读取）。
var ErrDuplicateKey = errors.New("game: duplicate key")

// SaveClock 是持久化的服务端时钟元数据，不属于客户端业务快照。
type SaveClock struct {
	Running      bool   `bson:"running"`
	Speed        uint32 `bson:"speed"`          // 1 / 2 / 5
	AnchorMs     int64  `bson:"anchor_ms"`      // 最近一次结算后对应的服务端时间
	LastActiveMs int64  `bson:"last_active_ms"` // 最近一次收到该存档请求的时间
}

// Receipt 是 request_id 的幂等回执：保存第一次成功执行的完整响应（protobuf 二进制），
// 重复提交同一 request_id 时原样重放，不会再次结算资源。
type Receipt struct {
	RequestID   string `bson:"request_id"`
	Version     uint64 `bson:"version"`
	ResponsePB  []byte `bson:"response_pb"`
	CreatedAtMs int64  `bson:"created_at_ms"`
}

// SaveDocument 是 game_saves 集合的文档结构。StateJSON 保存与客户端 localStorage
// 同构的完整存档（便于导出/导入和排查）；version 只由成功动作递增。
type SaveDocument struct {
	ID          string    `bson:"_id"`
	PlayerID    string    `bson:"player_id"`
	Slot        uint32    `bson:"slot"`
	Version     uint64    `bson:"version"`
	StateJSON   string    `bson:"state_json"`
	Clock       SaveClock `bson:"clock"`
	Receipts    []Receipt `bson:"receipts"`
	CreatedAtMs int64     `bson:"created_at_ms"`
	UpdatedAtMs int64     `bson:"updated_at_ms"`
}

// PlayerDocument 是 players 集合的文档结构。
type PlayerDocument struct {
	ID          string `bson:"_id"` // sha256(token) 十六进制
	PlayerID    string `bson:"player_id"`
	CreatedAtMs int64  `bson:"created_at_ms"`
}

// Store 是业务层的存储抽象。MongoStore 用于线上，MemoryStore 用于单测。
type Store interface {
	LoadPlayer(tokenHash string) (*PlayerDocument, error)
	CreatePlayer(doc *PlayerDocument) error
	LoadSave(id string) (*SaveDocument, error)
	CreateSave(doc *SaveDocument) error
	// UpdateSave 仅当数据库中的 version 等于 expectedVersion 时写入 doc 的全部可变字段。
	// 返回 matched=false 表示发生了并发写，需要重新加载。
	UpdateSave(doc *SaveDocument, expectedVersion uint64) (matched bool, err error)
}

// MongoStore 是 Store 的 MongoDB 实现，沿用项目 database 包的读写分离客户端。
type MongoStore struct{}

// LoadPlayer 按令牌哈希读取玩家账号。
func (MongoStore) LoadPlayer(tokenHash string) (*PlayerDocument, error) {
	var doc PlayerDocument
	found, err := database.MongoFindOneDecode(GameDBName, PlayersCollection, bson.M{"_id": tokenHash}, &doc)
	if err != nil || !found {
		return nil, err
	}
	return &doc, nil
}

// CreatePlayer 新建玩家账号；主键冲突会返回 ErrDuplicateKey。
func (MongoStore) CreatePlayer(doc *PlayerDocument) error {
	if err := database.MongoInsert(GameDBName, PlayersCollection, doc); err != nil {
		if isMongoDuplicate(err) {
			return ErrDuplicateKey
		}
		return err
	}
	return nil
}

// LoadSave 按 "<player_id>:<slot>" 读取存档。
func (MongoStore) LoadSave(id string) (*SaveDocument, error) {
	var doc SaveDocument
	found, err := database.MongoFindOneDecode(GameDBName, SavesCollection, bson.M{"_id": id}, &doc)
	if err != nil || !found {
		return nil, err
	}
	if doc.Receipts == nil {
		doc.Receipts = []Receipt{}
	}
	return &doc, nil
}

// CreateSave 新建存档；主键冲突会返回 ErrDuplicateKey。
func (MongoStore) CreateSave(doc *SaveDocument) error {
	if doc.Receipts == nil {
		doc.Receipts = []Receipt{}
	}
	if err := database.MongoInsert(GameDBName, SavesCollection, doc); err != nil {
		if isMongoDuplicate(err) {
			return ErrDuplicateKey
		}
		return err
	}
	return nil
}

// UpdateSave 用 {_id, version=expected} 作为过滤器执行 CAS 更新。
func (MongoStore) UpdateSave(doc *SaveDocument, expectedVersion uint64) (bool, error) {
	filter := bson.M{"_id": doc.ID, "version": expectedVersion}
	update := bson.M{"$set": bson.M{
		"version":       doc.Version,
		"state_json":    doc.StateJSON,
		"clock":         doc.Clock,
		"receipts":      doc.Receipts,
		"updated_at_ms": doc.UpdatedAtMs,
	}}
	matched, _, err := database.MongoUpdateOneMatch(GameDBName, SavesCollection, filter, update)
	if err != nil {
		return false, err
	}
	return matched == 1, nil
}

func isMongoDuplicate(err error) bool {
	if err == nil {
		return false
	}
	if mongo.IsDuplicateKeyError(err) {
		return true
	}
	// 兼容数据库层用 fmt.Errorf("%w") 包装后的 WriteException。
	msg := err.Error()
	return strings.Contains(msg, "E11000") || strings.Contains(strings.ToLower(msg), "duplicate key")
}

// MemoryStore 是线程安全的内存 Store，供单元测试与本地演示使用。
type MemoryStore struct {
	mu      sync.Mutex
	players map[string]PlayerDocument
	saves   map[string]SaveDocument
}

// NewMemoryStore 创建一个空的内存存储。
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{players: map[string]PlayerDocument{}, saves: map[string]SaveDocument{}}
}

func cloneSave(doc SaveDocument) SaveDocument {
	out := doc
	out.Receipts = make([]Receipt, len(doc.Receipts))
	for i, r := range doc.Receipts {
		out.Receipts[i] = r
		if r.ResponsePB != nil {
			out.Receipts[i].ResponsePB = append([]byte(nil), r.ResponsePB...)
		}
	}
	return out
}

// LoadPlayer 读取内存中的玩家账号副本。
func (m *MemoryStore) LoadPlayer(tokenHash string) (*PlayerDocument, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	doc, ok := m.players[tokenHash]
	if !ok {
		return nil, nil
	}
	copyDoc := doc
	return &copyDoc, nil
}

// CreatePlayer 新建内存账号；重复返回 ErrDuplicateKey。
func (m *MemoryStore) CreatePlayer(doc *PlayerDocument) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, exists := m.players[doc.ID]; exists {
		return ErrDuplicateKey
	}
	m.players[doc.ID] = *doc
	return nil
}

// LoadSave 读取内存存档副本。
func (m *MemoryStore) LoadSave(id string) (*SaveDocument, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	doc, ok := m.saves[id]
	if !ok {
		return nil, nil
	}
	copyDoc := cloneSave(doc)
	return &copyDoc, nil
}

// CreateSave 新建内存存档；重复返回 ErrDuplicateKey。
func (m *MemoryStore) CreateSave(doc *SaveDocument) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, exists := m.saves[doc.ID]; exists {
		return ErrDuplicateKey
	}
	m.saves[doc.ID] = cloneSave(*doc)
	return nil
}

// UpdateSave 执行内存版 CAS 更新。
func (m *MemoryStore) UpdateSave(doc *SaveDocument, expectedVersion uint64) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.saves[doc.ID]
	if !ok || existing.Version != expectedVersion {
		return false, nil
	}
	m.saves[doc.ID] = cloneSave(*doc)
	return true, nil
}
