import linjiang from "./volume-linjiang.js";
import qinglan from "./volume-qinglan.js";
import jingcheng from "./volume-jingcheng.js";
import shigu from "./volume-shigu.js";
import { activityForStep, activitySolved } from "./volume-activities.js";

// 卷一《空头郡主》完结后按临江→青岚→石鼓的顺序解锁。
export const volumes = [linjiang, qinglan, shigu, jingcheng];
export const volumeById = Object.fromEntries(
  volumes.map((volume) => [volume.id, volume]),
);
export const volumeByTown = Object.fromEntries(
  volumes.map((volume) => [volume.townId, volume]),
);

export const reputationTier = (value) =>
  value >= 90
    ? "同灯"
    : value >= 70
      ? "相托"
      : value >= 45
        ? "共事"
        : value >= 20
          ? "相识"
          : "初到";

export function ensureVolumeStory(hero) {
  if (!hero.volumeStory || typeof hero.volumeStory !== "object")
    hero.volumeStory = {};
  for (const volume of volumes) {
    const p = hero.volumeStory[volume.id];
    if (!p || typeof p !== "object") {
      hero.volumeStory[volume.id] = { step: 0, choices: {} };
      continue;
    }
    p.step = Number.isInteger(p.step)
      ? Math.max(0, Math.min(volume.steps.length, p.step))
      : 0;
    if (!p.choices || typeof p.choices !== "object") p.choices = {};
  }
  if (!hero.townReputation || typeof hero.townReputation !== "object")
    hero.townReputation = {};
  for (const volume of volumes)
    if (!volume.echoes && !Number.isFinite(hero.townReputation[volume.townId]))
      hero.townReputation[volume.townId] = 0;
  return hero.volumeStory;
}

export function volumeProgress(hero, id) {
  return hero?.volumeStory?.[id]?.step ?? 0;
}

export function volumeCompleted(hero, id) {
  const volume = volumeById[id];
  return !!volume && volumeProgress(hero, id) >= volume.steps.length;
}

export function volumeUnlocked(hero, id) {
  const index = volumes.findIndex((volume) => volume.id === id);
  if (index < 0) return false;
  if (index === 0) return hero?.quest === "end" || volumeProgress(hero, id) > 0;
  return volumeCompleted(hero, volumes[index - 1].id);
}

export function currentVolumeStep(hero, id) {
  const volume = volumeById[id];
  if (!volume) return null;
  return volume.steps[volumeProgress(hero, id)] ?? null;
}

export function nextVolume(id) {
  const index = volumes.findIndex((volume) => volume.id === id);
  return index >= 0 ? (volumes[index + 1] ?? null) : null;
}

export function completeVolumeStep(hero, id, choiceId, activityState = null) {
  const volume = volumeById[id];
  if (!volume) return null;
  if (volume.echoes && !volumeUnlocked(hero, id)) return null;
  ensureVolumeStory(hero);
  const state = hero.volumeStory[id];
  const step = volume.steps[state.step];
  if (!step) return null;
  const activity = activityForStep(step.id);
  if (activity && !activitySolved(activity, activityState)) return null;
  let choice = null;
  if (step.choices) {
    choice = step.choices.find((option) => option.id === choiceId);
    if (!choice) return null;
    state.choices[step.id] = choice.id;
  }
  state.step++;
  if (volume.echoes)
    return { step, choice, complete: state.step >= volume.steps.length };
  const before = hero.townReputation[volume.townId] ?? 0;
  hero.townReputation[volume.townId] = Math.min(100, before + step.rep);
  return {
    step,
    choice,
    complete: state.step >= volume.steps.length,
    reputation: hero.townReputation[volume.townId],
  };
}

export function volumeEchoes(hero, id) {
  return (
    volumeById[id]?.steps
      .slice(0, volumeProgress(hero, id))
      .reduce((total, step) => total + step.rep, 0) ?? 0
  );
}
