import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chooseTownWeather,
  fogRoll,
  isNightHour,
  isNightWeather,
  readTownClock,
  FOG_CHANCE,
} from "./town-atmosphere.js";

test("邻镇天色由游戏时刻决定：早晚为夜，白天为昼；移除手动切换控件", () => {
  assert.equal(isNightHour(5.5), true);
  assert.equal(isNightHour(6), false);
  assert.equal(isNightHour(17.9), false);
  assert.equal(isNightHour(18), true);
  assert.equal(isNightHour(23), true);
  assert.equal(isNightWeather("night"), true);
  assert.equal(isNightWeather("nightMist"), true);
  assert.equal(isNightWeather("mist"), false);
  const foggy = [...Array(30).keys()].find((day) => fogRoll("qinglan", day) < FOG_CHANCE);
  const clear = [...Array(30).keys()].find((day) => fogRoll("linjiang", day) >= FOG_CHANCE);
  assert.equal(chooseTownWeather("qinglan", 12, foggy), "mist");
  assert.equal(chooseTownWeather("qinglan", 21, foggy), "nightMist");
  assert.equal(chooseTownWeather("linjiang", 12, clear), "day");
  assert.equal(chooseTownWeather("linjiang", 21, clear), "night");
  const hud = readFileSync(new URL("./town-hud.js", import.meta.url), "utf8");
  assert.doesNotMatch(hud, /weather-switch|data-weather=/);
});

test("雾天按镇名与游戏日稳定随机，刷新不会改变；读同册存档时辰，无档时用本机时间", () => {
  assert.equal(fogRoll("qinglan", 7), fogRoll("qinglan", 7));
  assert.notEqual(fogRoll("qinglan", 7), fogRoll("linjiang", 7));
  const store = {
    getItem: (key) =>
      key === "yunxi.save.v1.second"
        ? JSON.stringify({ hour: 21, day: 8 })
        : JSON.stringify({ hour: 10, day: 3 }),
  };
  assert.deepEqual(readTownClock(store, 1), { hour: 10, day: 3 });
  assert.deepEqual(readTownClock(store, 2), { hour: 21, day: 8 });
  const fallback = new Date(2026, 11, 23, 15, 30);
  assert.ok(Math.abs(readTownClock({ getItem: () => null }, 1, fallback).hour - 15.5) < 1e-9);
});
