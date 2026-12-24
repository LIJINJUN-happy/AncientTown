import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCapitalScene,
  CAPITAL_CITY_PLACES,
  CAPITAL_SCENE_KEYS,
  CAPITAL_SITES,
} from "./jingcheng-scenes.js";
import { createJourney } from "./journey.js";
import {
  completeVolumeStep,
  currentVolumeStep,
  ensureVolumeStory,
  volumeCompleted,
  volumeEchoes,
  volumeProgress,
  volumeUnlocked,
} from "./volume-story.js";
import { activityForStep, activitySolutionState } from "./volume-activities.js";

const solvedActivityFor = (step) => {
  const activity = step && activityForStep(step.id);
  return activity ? activitySolutionState(activity) : null;
};

test("京城总图不改写主线与河工旧札：十八节主线仍可按原顺序、原小游戏走完", () => {
  const hero = createJourney();
  hero.quest = "festival";
  hero.notes = ["page1", "page3"];
  hero.volumeStory = {
    linjiang: { step: 18, choices: { "v2-09": "grain" } },
    qinglan: { step: 18, choices: { "v3-09": "miners" } },
    shigu: { step: 18, choices: { "v4-09": "report" } },
  };
  ensureVolumeStory(hero);
  const sideBefore = {
    quest: hero.quest,
    notes: [...hero.notes],
    townReputation: { ...hero.townReputation },
    oldVolumes: JSON.stringify([
      hero.volumeStory.linjiang,
      hero.volumeStory.qinglan,
      hero.volumeStory.shigu,
    ]),
  };
  const heroBefore = JSON.stringify(hero);
  for (const key of CAPITAL_SCENE_KEYS) {
    const scene = buildCapitalScene(key);
    scene.update(1.2, 0.016);
    scene.update(2.8, 0.016);
  }
  assert.equal(
    JSON.stringify(hero),
    heroBefore,
    "只是打开或切换京城场景，不改任何进度",
  );
  assert.ok(volumeUnlocked(hero, "jingcheng"));

  const scenes = [];
  while (!volumeCompleted(hero, "jingcheng")) {
    const step = currentVolumeStep(hero, "jingcheng");
    scenes.push(step.scene);
    assert.ok(CAPITAL_SITES[step.scene], `${step.id} 的原场景仍在`);
    assert.ok(
      CAPITAL_CITY_PLACES.some((place) => place.key === step.scene),
      `${step.id} 的场景在京城总图有可入落点`,
    );
    const result = completeVolumeStep(
      hero,
      "jingcheng",
      step.choices?.[0].id,
      solvedActivityFor(step),
    );
    assert.ok(result, step.id);
  }
  assert.deepEqual(scenes, [
    "dock",
    "dock",
    "inn",
    "tea",
    "inn",
    "mansion",
    "archive",
    "sluice",
    "inn",
    "gate",
    "hall",
    "hall",
    "hall",
    "hall",
    "hall",
    "sluice",
    "hall",
    "street",
  ]);
  assert.equal(volumeProgress(hero, "jingcheng"), 18);
  assert.equal(volumeEchoes(hero, "jingcheng"), 70);
  assert.equal(hero.quest, sideBefore.quest);
  assert.deepEqual(hero.notes, sideBefore.notes);
  assert.deepEqual(hero.townReputation, sideBefore.townReputation);
  assert.equal(
    JSON.stringify([
      hero.volumeStory.linjiang,
      hero.volumeStory.qinglan,
      hero.volumeStory.shigu,
    ]),
    sideBefore.oldVolumes,
  );
  assert.equal(hero.volumeStory.jingcheng.step, 18);
});
