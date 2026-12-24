import { courtPages } from "./volume-jingcheng.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createJourney } from "./journey.js";
import {
  volumes,
  volumeById,
  volumeEchoes,
  volumeUnlocked,
  volumeCompleted,
  completeVolumeStep,
  currentVolumeStep,
  nextVolume,
  reputationTier,
  ensureVolumeStory,
} from "./volume-story.js";
import { activityForStep, activitySolutionState } from "./volume-activities.js";

const solvedActivityFor = (step) => {
  const activity = step && activityForStep(step.id);
  return activity ? activitySolutionState(activity) : null;
};

test("卷二至卷五各 18 节，完成度合计 70，且有属于各镇的取舍", () => {
  assert.deepEqual(
    volumes.map((v) => v.id),
    ["linjiang", "qinglan", "shigu", "jingcheng"],
  );
  for (const volume of volumes) {
    assert.equal(volume.steps.length, 18, volume.id);
    assert.equal(
      volume.steps.reduce((sum, step) => sum + step.rep, 0),
      70,
      volume.id,
    );
    assert.equal(
      new Set(volume.steps.map((step) => step.id)).size,
      18,
      volume.id,
    );
    assert.ok(
      volume.steps.some((step) => step.choices?.length >= 2),
      volume.id,
    );
    for (const step of volume.steps) {
      assert.ok(step.pages.length >= 3, step.id);
      assert.ok(
        step.pages.every(
          (page) =>
            page.includes("｜") && page.split("｜")[1].trim().length > 0,
        ),
        step.id,
      );
    }
  }
  assert.match(volumeById.linjiang.steps[8].title, /先放粮船还是客渡/);
  assert.match(volumeById.qinglan.steps[8].title, /矿灯重亮/);
  assert.match(volumeById.shigu.steps[2].title, /不响的石鼓/);
});

test("临江→青岚→石鼓依次解锁，完整走完每卷后镇望到相托 70", () => {
  const hero = createJourney();
  hero.quest = "end";
  ensureVolumeStory(hero);
  assert.equal(volumeUnlocked(hero, "linjiang"), true);
  assert.equal(volumeUnlocked(hero, "qinglan"), false);
  assert.equal(volumeUnlocked(hero, "shigu"), false);
  for (const volume of volumes.filter((v) => !v.echoes)) {
    assert.equal(volumeUnlocked(hero, volume.id), true, volume.id);
    while (!volumeCompleted(hero, volume.id)) {
      const step = currentVolumeStep(hero, volume.id);
      const choice = step.choices?.[0].id;
      const result = completeVolumeStep(
        hero,
        volume.id,
        choice,
        solvedActivityFor(step),
      );
      assert.ok(result, step.id);
      assert.equal(hero.townReputation[volume.townId] <= 70, true);
    }
    assert.equal(hero.townReputation[volume.townId], 70, volume.id);
    assert.equal(reputationTier(hero.townReputation[volume.townId]), "相托");
  }
  assert.equal(nextVolume("linjiang").id, "qinglan");
  assert.equal(nextVolume("qinglan").id, "shigu");
  assert.equal(nextVolume("shigu").id, "jingcheng");
  assert.equal(nextVolume("jingcheng"), null);
});

test("抉择步骤不选不能提交，选择会被保存且不能重复领镇望", () => {
  const hero = createJourney();
  hero.quest = "end";
  ensureVolumeStory(hero);
  while (currentVolumeStep(hero, "linjiang").id !== "v2-09") {
    const step = currentVolumeStep(hero, "linjiang");
    completeVolumeStep(hero, "linjiang", undefined, solvedActivityFor(step));
  }
  const before = hero.townReputation.linjiang;
  assert.equal(completeVolumeStep(hero, "linjiang"), null);
  assert.equal(hero.townReputation.linjiang, before);
  const result = completeVolumeStep(hero, "linjiang", "passenger");
  assert.equal(result.choice.id, "passenger");
  assert.equal(hero.volumeStory.linjiang.choices["v2-09"], "passenger");
  assert.equal(completeVolumeStep(hero, "linjiang").step.id, "v2-10");
});

test("旧存档解锁终卷，两个抉择均完成且不增加四镇镇望", () => {
  for (const choice of ["father", "fourTowns"]) {
    const hero = createJourney();
    assert.equal(completeVolumeStep(hero, "jingcheng"), null);
    hero.volumeStory = {
      shigu: { step: 18, choices: { "v4-09": "report" } },
      linjiang: { step: 18, choices: { "v2-09": "grain" } },
      qinglan: { step: 18, choices: { "v3-09": "miners" } },
    };
    ensureVolumeStory(hero);
    assert.ok(volumeUnlocked(hero, "jingcheng"));
    const original = { ...hero.townReputation };
    for (const step of volumeById.jingcheng.steps) {
      if (step.choices)
        assert.equal(completeVolumeStep(hero, "jingcheng"), null);
      assert.equal(
        completeVolumeStep(hero, "jingcheng", choice, solvedActivityFor(step))
          .step,
        step,
      );
    }
    assert.ok(volumeCompleted(hero, "jingcheng"));
    assert.equal(volumeEchoes(hero, "jingcheng"), 70);
    assert.deepEqual(hero.townReputation, original);
    const pages = courtPages(volumeById.jingcheng.steps[11], hero).join(" ");
    assert.match(pages, /杜衡|候渡/);
    assert.match(pages, /矿工/);
    assert.match(pages, /桑青/);
    assert.ok(pages.includes(choice === "father" ? "先查北河" : "先听四镇"));
  }
});

test("卷内小游戏没做对不能推进，做对后才继续下一节", () => {
  const hero = createJourney();
  hero.quest = "end";
  ensureVolumeStory(hero);
  assert.equal(completeVolumeStep(hero, "linjiang").step.id, "v2-01");
  const step = currentVolumeStep(hero, "linjiang");
  assert.equal(step.id, "v2-02");
  assert.equal(completeVolumeStep(hero, "linjiang"), null);
  assert.equal(
    completeVolumeStep(hero, "linjiang", null, { picked: [] }),
    null,
  );
  assert.equal(hero.volumeStory.linjiang.step, 1);
  const activity = activityForStep(step.id);
  const before = hero.townReputation.linjiang;
  const result = completeVolumeStep(
    hero,
    "linjiang",
    undefined,
    activitySolutionState(activity),
  );
  assert.equal(result.step.id, "v2-02");
  assert.equal(hero.volumeStory.linjiang.step, 2);
  assert.equal(hero.townReputation.linjiang, before + step.rep);
});
