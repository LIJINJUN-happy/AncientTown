import test from "node:test";
import assert from "node:assert/strict";
import { volumes } from "./volume-story.js";
import {
  volumeActivities,
  activityForStep,
  activityInitialState,
  activitySolutionState,
  activitySolved,
  advanceVolumeActivity,
} from "./volume-activities.js";

test("卷二至卷五每卷都有四个可动手的卷内小游戏，覆盖五种操作", () => {
  assert.equal(Object.keys(volumeActivities).length, 16);
  for (const volume of volumes) {
    const steps = volume.steps.filter((step) => activityForStep(step.id));
    assert.equal(steps.length, 4, volume.id);
    assert.ok(
      steps.every((step) => !step.choices),
      `${volume.id} 的小游戏不占关键二选一的位置`,
    );
  }
  const ids = Object.keys(volumeActivities);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    const volume = volumes.find((item) =>
      item.steps.some((step) => step.id === id),
    );
    assert.ok(volume, id);
    const activity = volumeActivities[id];
    assert.ok(activity.title && activity.prompt && activity.success, id);
    assert.equal(
      activitySolved(activity, activityInitialState(activity)),
      false,
      id,
    );
    assert.equal(
      activitySolved(activity, activitySolutionState(activity)),
      true,
      id,
    );
  }
  assert.equal(
    Object.values(volumeActivities).filter(
      (activity) => activity.type === "turn",
    ).length,
    2,
  );
  assert.equal(
    Object.values(volumeActivities).filter(
      (activity) => activity.type === "balance",
    ).length,
    1,
  );
});

test("排次序点错会清空，按对后立刻通过", () => {
  const activity = activityForStep("v2-11");
  let state = activityInitialState(activity);
  let result = advanceVolumeActivity(activity, state, { id: "watch" });
  assert.deepEqual(result.state.picked, []);
  assert.equal(result.message, activity.wrong);
  state = result.state;
  for (const id of activity.order) {
    result = advanceVolumeActivity(activity, state, { id });
    state = result.state;
  }
  assert.deepEqual(state.picked, activity.order);
  assert.equal(activitySolved(activity, state), true);
  assert.equal(result.message, activity.success);
  const done = advanceVolumeActivity(activity, state, { id: "watch" });
  assert.equal(done.state, state);
  assert.equal(activitySolved(activity, done.state), true);
});

test("选要点可以来回改，凑满但选错会提示", () => {
  const activity = activityForStep("v2-15");
  let state = activityInitialState(activity);
  let result;
  for (const id of ["one-vote", "salt-monopoly", "nameless"]) {
    result = advanceVolumeActivity(activity, state, { id });
    state = result.state;
  }
  assert.equal(activitySolved(activity, result.state), false);
  assert.equal(result.message, activity.wrong);
  for (const id of state.picked) {
    result = advanceVolumeActivity(activity, result.state, { id });
  }
  for (const id of activity.answers) {
    result = advanceVolumeActivity(activity, result.state, { id });
  }
  assert.equal(activitySolved(activity, result.state), true);
  assert.equal(result.message, activity.success);
});

test("归类可以逐件改，全部归对才通过", () => {
  const activity = activityForStep("v2-02");
  let state = activityInitialState(activity);
  let result = advanceVolumeActivity(activity, state, {
    item: "grain-boat",
    bin: "north",
  });
  state = result.state;
  assert.equal(state.placed["grain-boat"], "north");
  result = advanceVolumeActivity(activity, state, {
    item: "passenger-boat",
    bin: "north",
  });
  state = result.state;
  assert.equal(activitySolved(activity, state), false);
  assert.equal(result.message, activity.wrong);
  state = advanceVolumeActivity(activity, state, {
    item: "grain-boat",
    bin: "south",
  }).state;
  assert.equal(activitySolved(activity, state), true);
  const long = activityForStep("v5-13");
  const solved = activitySolutionState(long);
  assert.equal(activitySolved(long, solved), true);
  const broken = structuredClone(solved);
  broken.placed.sailbook = "yunxi";
  assert.equal(activitySolved(long, broken), false);
});

test("转灯位每点一次转九十度，三盏各自对上才亮", () => {
  const activity = activityForStep("v2-07");
  let state = activityInitialState(activity);
  assert.deepEqual(state.turns, [1, 3, 2]);
  const first = activity.dials[0];
  state = advanceVolumeActivity(activity, state, { id: first.id }).state;
  assert.deepEqual(state.turns, [2, 3, 2]);
  for (let index = 0; index < activity.dials.length; index++) {
    const dial = activity.dials[index];
    while (state.turns[index] !== dial.answer)
      state = advanceVolumeActivity(activity, state, { id: dial.id }).state;
  }
  assert.equal(activitySolved(activity, state), true);
});

test("校秤只能取两枚，合计十六两才平", () => {
  const activity = activityForStep("v4-07");
  let state = activityInitialState(activity);
  state = advanceVolumeActivity(activity, state, { id: "nine" }).state;
  let result = advanceVolumeActivity(activity, state, { id: "six" });
  assert.equal(activitySolved(activity, result.state), false);
  assert.equal(result.message, activity.wrong);
  result = advanceVolumeActivity(activity, result.state, { id: "six" });
  assert.deepEqual(result.state.picked, ["nine"]);
  result = advanceVolumeActivity(activity, result.state, { id: "seven" });
  assert.equal(activitySolved(activity, result.state), true);
  assert.equal(result.message, activity.success);
  assert.equal(
    activitySolved(activity, { picked: ["nine", "seven", "six"] }),
    false,
  );
});
