package game

import (
	"math"
	"strconv"
	"strings"
)

// RuleError 表示规则校验未通过。Error() 的文本就是可以直接展示给玩家的中文提示，
// 与客户端 economy.js / town.js / journey.js 的拒绝文案保持一致。
type RuleError struct {
	Msg string
}

func (e *RuleError) Error() string { return e.Msg }

func ruleErr(msg string) error { return &RuleError{Msg: msg} }

// parseInt 解析十进制整数。
func parseInt(s string) (int, bool) {
	n, err := strconv.Atoi(s)
	return n, err == nil
}

func itoa(n int) string { return strconv.Itoa(n) }

// validCount 对应客户端 valid(n)：必须是正的有限整数。
// Go 的 int 参数天然是整数且不会有 Infinity/NaN；这里只额外排除非正数。
func validCount(n int) bool { return n > 0 }

// trimLast 保留切片末尾最多 n 个元素（对应 JS 的 slice(-n)）。
func trimLast[T any](s []T, n int) []T {
	if len(s) <= n {
		return s
	}
	return append([]T(nil), s[len(s)-n:]...)
}

// containsInt 报告切片是否包含目标值。
func containsInt(s []int, v int) bool {
	for _, x := range s {
		if x == v {
			return true
		}
	}
	return false
}

// containsString 报告切片是否包含目标字符串。
func containsString(s []string, v string) bool {
	for _, x := range s {
		if x == v {
			return true
		}
	}
	return false
}

func finite(v float64) bool { return !math.IsNaN(v) && !math.IsInf(v, 0) }

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

// distanceBetween 是二维平面欧氏距离。
func distanceBetween(x1, z1, x2, z2 float64) float64 {
	dx, dz := x1-x2, z1-z2
	return math.Sqrt(dx*dx + dz*dz)
}

// hasPrefix 只是 strings.HasPrefix 的短别名，便于规则文案拼接时保持可读。
func trimSourceLine(line, source string) string {
	return strings.TrimPrefix(line, source+" · ")
}
