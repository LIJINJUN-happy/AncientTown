import test from "node:test";
import assert from "node:assert/strict";
import { createJourney } from "./journey.js";
import {
  volumes,
  volumeById,
  volumeUnlocked,
  volumeCompleted,
  completeVolumeStep,
  currentVolumeStep,
  nextVolume,
  reputationTier,
  ensureVolumeStory,
} from "./volume-story.js";

test("卷二至卷四各 18 节，镇望合计 70，且有属于各镇的取舍", () => {
  assert.deepEqual(volumes.map((v) => v.id), ["linjiang", "qinglan", "shigu"]);
  for (const volume of volumes) {
    assert.equal(volume.steps.length, 18, volume.id);
    assert.equal(volume.steps.reduce((sum, step) => sum + step.rep, 0), 70, volume.id);
    assert.equal(new Set(volume.steps.map((step) => step.id)).size, 18, volume.id);
    assert.ok(volume.steps.some((step) => step.choices?.length >= 2), volume.id);
    for (const step of volume.steps) {
      assert.ok(step.pages.length >= 3, step.id);
      assert.ok(step.pages.every((page) => page.includes("｜") && page.length > 12), step.id);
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
  for (const volume of volumes) {
    assert.equal(volumeUnlocked(hero, volume.id), true, volume.id);
    while (!volumeCompleted(hero, volume.id)) {
      const step = currentVolumeStep(hero, volume.id);
      const choice = step.choices?.[0].id;
      const result = completeVolumeStep(hero, volume.id, choice);
      assert.ok(result, step.id);
      assert.equal(hero.townReputation[volume.townId] <= 70, true);
    }
    assert.equal(hero.townReputation[volume.townId], 70, volume.id);
    assert.equal(reputationTier(hero.townReputation[volume.townId]), "相托");
  }
  assert.equal(nextVolume("linjiang").id, "qinglan");
  assert.equal(nextVolume("qinglan").id, "shigu");
  assert.equal(nextVolume("shigu"), null);
});

test("抉择步骤不选不能提交，选择会被保存且不能重复领镇望", () => {
  const hero = createJourney();
  hero.quest = "end";
  ensureVolumeStory(hero);
  while (currentVolumeStep(hero, "linjiang").id !== "v2-09")
    completeVolumeStep(hero, "linjiang");
  const before = hero.townReputation.linjiang;
  assert.equal(completeVolumeStep(hero, "linjiang"), null);
  assert.equal(hero.townReputation.linjiang, before);
  const result = completeVolumeStep(hero, "linjiang", "passenger");
  assert.equal(result.choice.id, "passenger");
  assert.equal(hero.volumeStory.linjiang.choices["v2-09"], "passenger");
  assert.equal(completeVolumeStep(hero, "linjiang").step.id, "v2-10");
});
