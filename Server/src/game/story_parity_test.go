package game

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

// 本测试对照 Client/story.js 的完整文案（由 test/game/parity_client.mjs 写入
// testdata/client_parity.json 的 story 字段），确保客户端与服务端的主线文本、
// 选项、谜题与家书完全同步，并锁定“工匠之女 → 女管事”的叙事改动。
type storyFixture struct {
	Chapters []string          `json:"chapters"`
	Roles    []string          `json:"roles"`
	Steps    []Step            `json:"steps"`
	Letters  map[string]string `json:"letters"`
	Recipes  map[string]Recipe `json:"recipes"`
	Canals   []int             `json:"canals"`
}

func TestStoryTextParityWithClient(t *testing.T) {
	data, err := os.ReadFile(filepath.Join("testdata", "client_parity.json"))
	if err != nil {
		t.Fatalf("read parity fixture: %v", err)
	}
	var envelope struct {
		Story storyFixture `json:"story"`
	}
	if err := json.Unmarshal(data, &envelope); err != nil {
		t.Fatalf("decode story fixture: %v", err)
	}
	fx := envelope.Story
	if len(fx.Steps) != len(Steps) {
		t.Fatalf("story steps count: fixture=%d server=%d", len(fx.Steps), len(Steps))
	}
	for i := range Steps {
		if !reflect.DeepEqual(fx.Steps[i], Steps[i]) {
			t.Fatalf("step %q differs between Client/story.js and Server journey.go\nclient=%+v\nserver=%+v", Steps[i].ID, fx.Steps[i], Steps[i])
		}
	}
	if !reflect.DeepEqual(fx.Chapters, ChapterNames) {
		t.Fatalf("chapters differ: %v vs %v", fx.Chapters, ChapterNames)
	}
	if !reflect.DeepEqual(fx.Letters, Letters) {
		t.Fatalf("letters differ: %v vs %v", fx.Letters, Letters)
	}
	if !reflect.DeepEqual(fx.Recipes, Recipes) {
		t.Fatalf("recipes differ: %v vs %v", fx.Recipes, Recipes)
	}
	if !reflect.DeepEqual(fx.Canals, Canals) {
		t.Fatalf("canals differ: %v vs %v", fx.Canals, Canals)
	}
	wantRoles := []string{"农人", "掌柜", "木匠", "塾师", "船夫", "医师", "工匠之女"}
	if !reflect.DeepEqual(fx.Roles, wantRoles) {
		t.Fatalf("story roles = %v want %v", fx.Roles, wantRoles)
	}

	// 叙事不变量：主角为工匠之女；全篇由质疑走向信任，并在结尾受举为女管事。
	all := strings.Builder{}
	for _, step := range Steps {
		for _, page := range step.Pages {
			all.WriteString(page)
			all.WriteString("\n")
		}
		all.WriteString(step.Reward)
		all.WriteString("\n")
	}
	text := all.String()
	for _, want := range []string{"我是工匠的女儿", "女子做木匠，云溪没有这个先例", "第一位女管事", "女子亦可任事、入仕", "这先例，是你亲手开的", "诗落凝", "凝儿七岁"} {
		if !strings.Contains(text, want) {
			t.Fatalf("new narrative phrase missing from story: %q", want)
		}
	}
	for _, old := range []string{"木匠之子", "诗师傅的孩子", "小诗师傅", "我还欠他一碗面呢。你带上", "等凝儿回来还他", "茶也给他留着", "林川", "林师傅", "川儿"} {
		if strings.Contains(text, old) {
			t.Fatalf("old narrative wording still present: %q", old)
		}
	}
	festival := Steps[len(Steps)-1]
	if festival.ID != "festival" || !strings.Contains(festival.Reward, "第一位女管事") {
		t.Fatalf("festival reward should announce the female steward: %q", festival.Reward)
	}
}
