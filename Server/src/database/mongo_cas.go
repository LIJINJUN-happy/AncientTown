package database

import (
	"context"
	"errors"
	"fmt"
	"go.mongodb.org/mongo-driver/mongo"
	"mixture/src/common/printer"
)

// MongoFindOneDecode 用读客户端查询单条文档并解码到 dest。
// found=false 且 err=nil 表示没有匹配文档（不是错误）。
func MongoFindOneDecode(fileDBName, collectionName string, filter interface{}, dest interface{}) (found bool, err error) {
	m := readMongoClient.Load()
	if m == nil {
		return false, errors.New("MongoFindOneDecode: read client is nil")
	}
	ctx, cancel := context.WithTimeout(context.Background(), mongoOpTimeout)
	defer cancel()
	err = m.Database(fileDBName).Collection(collectionName).FindOne(ctx, filter).Decode(dest)
	if err == nil {
		return true, nil
	}
	if errors.Is(err, mongo.ErrNoDocuments) {
		return false, nil
	}
	printer.TextError("MongoFindOneDecode Error", "err", err.Error(), "db", fileDBName, "collection", collectionName)
	return false, fmt.Errorf("MongoFindOneDecode %s.%s: %w", fileDBName, collectionName, err)
}

// MongoUpdateOneMatch 用写客户端执行 UpdateOne 并返回匹配数/修改数。
// 业务层用它把 expected version 放进 filter 做乐观锁（CAS）：
// matched=0 表示版本已被其他请求/进程推进，需要重新读取最新文档。
func MongoUpdateOneMatch(fileDBName, collectionName string, filter, update interface{}) (matched int64, modified int64, err error) {
	m := writeMongoClient.Load()
	if m == nil {
		return 0, 0, errors.New("MongoUpdateOneMatch: write client is nil")
	}
	ctx, cancel := context.WithTimeout(context.Background(), mongoOpTimeout)
	defer cancel()
	result, err := m.Database(fileDBName).Collection(collectionName).UpdateOne(ctx, filter, update)
	if err != nil {
		return 0, 0, fmt.Errorf("MongoUpdateOneMatch %s.%s: %w", fileDBName, collectionName, err)
	}
	return result.MatchedCount, result.ModifiedCount, nil
}
