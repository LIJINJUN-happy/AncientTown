import test from "node:test";
import assert from "node:assert/strict";
import { volumes, volumeById } from "./volume-story.js";
import { activityForStep } from "./volume-activities.js";

const storyText = (volume) =>
  [
    volume.intro,
    ...volume.steps.flatMap((step) => [
      step.title,
      step.where,
      step.cast,
      step.action,
      ...step.pages,
      ...(step.choices?.flatMap((choice) => [choice.label, choice.outcome]) ??
        []),
    ]),
  ].join("\n");

test("卷四任务随沙丘盐盆美术改写成盐道、盐队、盐车与风线，不再让船走旧水路", () => {
  const text = storyText(volumeById.shigu);
  for (const old of [
    "石鼓渡",
    "归帆亭",
    "归帆之约",
    "夜盐船",
    "夜航名册",
    "报潮",
    "报船",
    "旧水路",
    "上游盐道",
    "潮水",
    "船户",
    "船夫",
    "船班",
    "水大之前",
    "鼓面的潮痕",
    "地下的水声",
    "空船不空",
    "逆水灯帖",
  ])
    assert.ok(!text.includes(old), `卷四仍重复旧水运设定：${old}`);
  for (const current of [
    "北沙盐道",
    "石鼓盐井",
    "望沙亭",
    "盐队",
    "盐车",
    "三道风线",
    "报盐",
    "报队",
    "报归",
    "风沙",
  ])
    assert.ok(text.includes(current), `卷四缺少沙丘盐盆设定：${current}`);

  for (const volume of volumes)
    assert.ok(!storyText(volume).includes("归帆亭"), `${volume.id}仍提归帆亭`);

  const capitalOpening = volumes.at(-1).steps[0];
  assert.equal(capitalOpening.title, "北河官舫的京诏");
  assert.equal(capitalOpening.where, "北河官舫");
  assert.equal(capitalOpening.scene, "dock");
  assert.match(storyText(volumes.at(-1)), /望沙亭的夜行名册/);
  assert.match(capitalOpening.pages.join(""), /北沙盐道/);
});

test("石鼓的三个小游戏与卷五凭据也换成新美术里的风线、盐队、望沙亭名册", () => {
  const lines = activityForStep("v4-11");
  assert.equal(lines.title, "三道风线");
  assert.deepEqual(
    lines.bins.map((bin) => bin.label),
    ["旱风线", "回风线", "归队线"],
  );
  const drum = activityForStep("v4-14");
  assert.deepEqual(
    drum.options.map((option) => option.label),
    ["报归", "报盐", "报队"],
  );
  assert.deepEqual(
    drum.order.map(
      (id) => drum.options.find((option) => option.id === id).label,
    ),
    ["报盐", "报队", "报归"],
  );
  const compact = activityForStep("v4-16");
  assert.ok(
    compact.options.some((option) =>
      option.label.includes("北沙盐道旧风口的灯位"),
    ),
  );
  assert.equal(
    activityForStep("v5-13").items.find((item) => item.id === "sailbook").label,
    "望沙亭的夜行名册",
  );
  const oldV4 = ["v4-11", "v4-14", "v4-16"]
    .map((id) => JSON.stringify(activityForStep(id)))
    .join("\n");
  assert.doesNotMatch(oldV4, /潮|船|水线|水路/);
});
