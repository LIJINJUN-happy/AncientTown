import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("入屋列表与风物卡的进入按钮先走到门口，到了门前方可入屋", () => {
  const main = read("./main.js");
  const adventure = read("./adventure.js");
  const town = read("./town-page.js");
  assert.match(main, /book\.approachEntrance\(arg\)/);
  assert.match(adventure, /function approachEntrance\(id\)/);
  assert.match(adventure, /approachEntrance,/);
  assert.match(town, /const INTERIOR_DOOR_REACH = 3\.35/);
  assert.match(town, /if \(!force && !atInteriorDoor\(id\)\) return approachTownInterior\(id\)/);
  assert.match(town, /enterTownInterior\(requestedInterior, true\)/);
  assert.doesNotMatch(main, /if \(cmd === "enter-house"\)[\s\S]{0,80}enterInterior\(arg\)/);
});
