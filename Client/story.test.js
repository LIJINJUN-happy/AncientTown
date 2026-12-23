import test from "node:test";
import assert from "node:assert/strict";
import { steps, roles, faces, letters, recipes, chapters } from "./story.js";

test("卷一《空头郡主》：诗落凝以昭宁郡主身份经营封地，归雁灯会实封", () => {
  assert.equal(faces[6], "诗落凝");
  assert.equal(roles[6], "昭宁郡主");
  const all = steps.flatMap((step) => step.pages).join("\n");
  assert.match(all, /靖王之女诗落凝/);
  assert.match(all, /封地云溪/);
  assert.match(all, /开府银向乡邻买料/);
  assert.match(all, /云溪实封于昭宁郡主/);
  assert.match(all, /咱们郡主/);
  assert.match(steps.at(-1).reward, /归雁灯会·实封/);
  assert.match(all, /诗落凝/);
  assert.match(all, /凝儿七岁/);
  assert.doesNotMatch(
    all,
    /工匠之女|工匠的女儿|女管事|受举|诗师傅|归乡|林川|林师傅|川儿/,
  );
  assert.deepEqual(chapters, [
    "一纸封邑",
    "断桥合龙",
    "水到田头",
    "药香与旧名",
    "面香开市",
    "归雁实封",
  ]);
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
