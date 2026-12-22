import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { puddleStrength, rainPuddles } from "./rain-puddles.js";

const drizzle = { kind: "drizzle", amount: 0.42 };
const light = { kind: "light", amount: 0.55 };
const heavy = { kind: "heavy", amount: 0.9 };
const dry = { kind: "dry", amount: 0 };

function visibleCount(view) {
  return view.items.filter((item) => item.mesh.visible).length;
}
function averageLongSize(view) {
  const shown = view.items.filter((item) => item.mesh.visible);
  return shown.reduce((sum, item) => sum + item.mesh.scale.x, 0) / shown.length;
}

test("积水湿度随雨势与雨龄单调增加，大雨涨得更快", () => {
  assert.equal(puddleStrength(drizzle, 0), 0);
  assert.equal(puddleStrength(dry, 20), 0);
  const d1 = puddleStrength(drizzle, 1);
  const l1 = puddleStrength(light, 1);
  const h1 = puddleStrength(heavy, 1);
  assert.ok(h1 > l1 && l1 > d1 && d1 > 0);
  assert.ok(puddleStrength(heavy, 12) > puddleStrength(heavy, 1));
  assert.ok(puddleStrength(light, 12) > puddleStrength(light, 1));
  assert.ok(puddleStrength(drizzle, 24) > puddleStrength(drizzle, 8));
  assert.ok(puddleStrength(heavy, 5) > puddleStrength(drizzle, 24));
});

test("街上的水洼：雨久会变多变大，大雨比细雨更快铺开；晴天全部隐去", () => {
  const scene = new T.Scene();
  const view = rainPuddles(scene);
  assert.ok(view.items.length >= 60, "应沿铺石街道铺设数十片水洼");
  for (const item of view.items) assert.equal(item.mesh.visible, false);

  assert.equal(view.update(dry, 20), 0);
  const early = view.update(drizzle, 1);
  assert.ok(early > 0, "刚下细雨时应已有少量小水洼");
  const earlySize = averageLongSize(view);
  const later = view.update(drizzle, 24);
  assert.ok(later > early, "细雨下得越久水洼越多");
  const laterSize = averageLongSize(view);
  assert.ok(laterSize > earlySize, "细雨下得越久水洼越大");
  const flooded = view.update(heavy, 5);
  assert.ok(flooded >= later, "大雨积水覆盖不少于细雨");
  assert.ok(averageLongSize(view) > laterSize, "大雨的水洼更大");

  assert.equal(view.update(dry, 20), 0);
  for (const item of view.items) assert.equal(item.mesh.visible, false);
});
