import test from "node:test";
import assert from "node:assert/strict";
import {
  PROLOGUE,
  finishPrologue,
  needsPrologue,
} from "./prologue.js";
import { restore, start } from "./town.js";
import { objective } from "./journey.js";

test("新档序章在靖王府开场：傅安讲明朝中北河旧事，诗落凝立志后启程", () => {
  assert.equal(PROLOGUE.entrance, "yunxiWangfu");
  assert.equal(PROLOGUE.title, "序章 · 靖王府");
  assert.match(PROLOGUE.action, /启程/);
  assert.ok(PROLOGUE.pages.length >= 10);
  const speakers = [];
  for (const page of PROLOGUE.pages) {
    const parts = page.split("｜");
    assert.equal(parts.length, 2, page);
    assert.ok(parts[0] && parts[1], page);
    speakers.push(parts[0]);
  }
  assert.ok(speakers.filter((who) => who === "傅安").length >= 5);
  assert.ok(speakers.filter((who) => who === "诗落凝").length >= 4);
  assert.equal(PROLOGUE.cast.傅安, "王府老管家");
  const words = PROLOGUE.pages.join("");
  for (const key of [
    "北河",
    "七户",
    "开闸",
    "皇庄",
    "督河实权",
    "王号",
    "朝会",
    "陛下",
    "云溪",
    "空头郡主",
    "编户二十八",
    "父王",
    "实绩",
    "辞过府门",
  ])
    assert.ok(words.includes(key), `序章缺少关键信息：${key}`);
  assert.match(speakers.at(-1), /旁白/);
  assert.ok(words.includes("车马南下"));
});

test("序章只在真正的新档播放；旧档自动视为已看过，完成后接回主线第一步", () => {
  const fresh = start();
  assert.equal(fresh.prologueSeen, false);
  assert.equal(needsPrologue(fresh), true);
  assert.equal(restore(structuredClone(fresh)).prologueSeen, false);

  const legacy = structuredClone(fresh);
  delete legacy.prologueSeen;
  const migrated = restore(legacy);
  assert.equal(migrated.prologueSeen, true, "没有序章字段的旧档不应被迫重播");
  assert.equal(needsPrologue(migrated), false);

  const done = finishPrologue(structuredClone(fresh));
  assert.equal(done.prologueSeen, true);
  assert.equal(needsPrologue(done), false);
  assert.equal(done.hero.quest, "letter");
  assert.equal(objective(done.hero).id, "letter");
  assert.equal(objective(done.hero).goal, "和船夫陆舟说话");
  assert.equal(restore(structuredClone(done)).prologueSeen, true);
});
