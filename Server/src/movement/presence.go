package movement

import (
	"errors"
	"sync"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"mixture/src/database"
)

// PresenceCollection 是跨 interactive_server 实例共享的权威位置集合。
// _id = "<player_id>:<slot>"，与 actor_server 的 game_saves 一一对应。
const PresenceCollection = "player_presence"

// ErrPresenceDuplicate 表示创建位置记录时主键已存在，调用方应重新读取后走接管分支。
var ErrPresenceDuplicate = errors.New("movement: presence already exists")

// Presence 是唯一权威的位置记录。actor_server 只能读；只有拿到了当前 epoch 的
// interactive_server 实例能写。Revision 每次写入 +1，用于 Mongo CAS 栅栏。
type Presence struct {
	ID           string  `bson:"_id" json:"id"`
	PlayerID     string  `bson:"player_id" json:"player_id"`
	Slot         uint32  `bson:"slot" json:"slot"`
	MapID        string  `bson:"map_id" json:"map_id"`
	MapVersion   uint32  `bson:"map_version" json:"map_version"`
	X            float64 `bson:"x" json:"x"`
	Z            float64 `bson:"z" json:"z"`
	Angle        float64 `bson:"angle" json:"angle"`
	LastSeq      uint64  `bson:"last_seq" json:"last_seq"`
	Revision     uint64  `bson:"revision" json:"revision"`
	Epoch        uint64  `bson:"epoch" json:"epoch"`
	OwnerID      string  `bson:"owner_id" json:"owner_id"`
	LastTickMs   int64   `bson:"last_tick_ms" json:"last_tick_ms"`
	LeaseUntilMs int64   `bson:"lease_until_ms" json:"lease_until_ms"`
	UpdatedAtMs  int64   `bson:"updated_at_ms" json:"updated_at_ms"`
}

func (p Presence) clone() *Presence {
	out := p
	return &out
}

// PresenceStore 是权威位置的最小存储接口。
// UpdatePresence 是条件写：仅当现有记录的 epoch 与 revision 都等于期望值时覆盖。
type PresenceStore interface {
	LoadPresence(id string) (*Presence, error)
	CreatePresence(doc *Presence) error
	UpdatePresence(doc *Presence, expectedEpoch, expectedRevision uint64) (bool, error)
}

// MongoPresenceStore 复用框架的 Mongo 读写客户端。位置必须始终从写库最新值读取
// 后再做 CAS，不能走读库的陈旧副本。
type MongoPresenceStore struct{}

func (MongoPresenceStore) LoadPresence(id string) (*Presence, error) {
	var doc Presence
	found, err := database.MongoFindOneDecode(GameDBName, PresenceCollection, bson.M{"_id": id}, &doc)
	if err != nil || !found {
		return nil, err
	}
	return &doc, nil
}

func (MongoPresenceStore) CreatePresence(doc *Presence) error {
	if err := database.MongoInsert(GameDBName, PresenceCollection, doc); err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return ErrPresenceDuplicate
		}
		return err
	}
	return nil
}

func (MongoPresenceStore) UpdatePresence(doc *Presence, expectedEpoch, expectedRevision uint64) (bool, error) {
	filter := bson.M{"_id": doc.ID, "epoch": expectedEpoch, "revision": expectedRevision}
	update := bson.M{"$set": bson.M{
		"map_id":         doc.MapID,
		"map_version":    doc.MapVersion,
		"x":              doc.X,
		"z":              doc.Z,
		"angle":          doc.Angle,
		"last_seq":       doc.LastSeq,
		"revision":       doc.Revision,
		"epoch":          doc.Epoch,
		"owner_id":       doc.OwnerID,
		"last_tick_ms":   doc.LastTickMs,
		"lease_until_ms": doc.LeaseUntilMs,
		"updated_at_ms":  doc.UpdatedAtMs,
	}}
	matched, _, err := database.MongoUpdateOneMatch(GameDBName, PresenceCollection, filter, update)
	if err != nil {
		return false, err
	}
	return matched == 1, nil
}

// MemoryPresenceStore 是线程安全的内存实现，供无数据库测试和两个 Service
// 共用同一存储来模拟多个 interactive_server 实例。
type MemoryPresenceStore struct {
	mu   sync.Mutex
	docs map[string]Presence
}

// NewMemoryPresenceStore 创建一个空的位置存储。
func NewMemoryPresenceStore() *MemoryPresenceStore {
	return &MemoryPresenceStore{docs: make(map[string]Presence)}
}

func (m *MemoryPresenceStore) LoadPresence(id string) (*Presence, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	doc, ok := m.docs[id]
	if !ok {
		return nil, nil
	}
	return doc.clone(), nil
}

func (m *MemoryPresenceStore) CreatePresence(doc *Presence) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, exists := m.docs[doc.ID]; exists {
		return ErrPresenceDuplicate
	}
	m.docs[doc.ID] = *doc.clone()
	return nil
}

func (m *MemoryPresenceStore) UpdatePresence(doc *Presence, expectedEpoch, expectedRevision uint64) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	old, ok := m.docs[doc.ID]
	if !ok || old.Epoch != expectedEpoch || old.Revision != expectedRevision {
		return false, nil
	}
	m.docs[doc.ID] = *doc.clone()
	return true, nil
}

// Snapshot 返回所有记录的副本，仅用于测试/诊断。不要在生产热路径使用。
func (m *MemoryPresenceStore) Snapshot() []Presence {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]Presence, 0, len(m.docs))
	for _, d := range m.docs {
		out = append(out, *d.clone())
	}
	return out
}
