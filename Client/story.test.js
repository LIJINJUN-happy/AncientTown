import test from "node:test";
import assert from "node:assert/strict";
import { steps, roles, faces, letters, recipes, chapters } from "./story.js";

test("主线主角为工匠之女，从被质疑走到受举为第一位女管事", () => {
  assert.equal(faces[6], "诗落凝");
  assert.equal(roles[6], "工匠之女");
  const all = steps.flatMap((step) => step.pages).join("\n");
  assert.match(all, /我是工匠的女儿/);
  assert.match(all, /女子做木匠，云溪没有这个先例/);
  assert.match(all, /女子也能把事做成/);
  assert.match(all, /第一位女管事/);
  assert.match(all, /女子亦可任事、入仕/);
  assert.match(steps.at(-1).reward, /受举为云溪第一位女管事/);
  assert.match(all, /诗落凝/);
  assert.match(all, /凝儿七岁/);
  assert.doesNotMatch(all, /木匠之子|诗师傅的孩子|小诗师傅|林川|林师傅|川儿/);
  for (const step of steps)
    for (const page of step.pages) {
      const [who, line] = page.split("｜");
      assert.ok(faces.includes(who), who);
      assert.ok(line && line.length > 0, step.id);
    }
  assert.equal(steps.length, 18);
  assert.equal(chapters.length, 6);
  assert.equal(Object.keys(letters).length, 3);
  assert.ok(recipes.join && recipes.herb && recipes.rubbing);
});
