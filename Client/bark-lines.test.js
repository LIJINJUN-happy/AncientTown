import test from "node:test";
import assert from "node:assert/strict";
import { folk } from "./town.js";
import { otherTowns } from "./othertowns.js";
import { INTERIORS } from "./interior.js";
import { TOWN_INTERIORS } from "./town-interiors.js";
import {
  INDOOR_BARKS,
  NIGHT_WATCH_BARKS,
  TOWN_BARKS,
  VILLAGE_BARKS,
  indoorBarkLines,
  nightWatchLines,
  townBarkLines,
  villageBarkLines,
  yunxiRoleLines,
} from "./bark-lines.js";

function checkLines(lines, minimum = 2) {
  assert.ok(lines.length >= minimum);
  for (const line of lines) {
    assert.ok(typeof line === "string" && line.trim().length > 0);
    assert.ok(Array.from(line).length <= 48, line);
  }
}

test("环境短句：云溪六种职业、村人与夜间行人都有口语池", () => {
  for (const [, role] of folk) checkLines(yunxiRoleLines(role), 4);
  for (const lines of Object.values(VILLAGE_BARKS)) checkLines(lines, 5);
  for (const lines of Object.values(NIGHT_WATCH_BARKS)) checkLines(lines, 5);
  assert.ok(yunxiRoleLines("没有这个职业").length >= 3);
  assert.deepEqual(villageBarkLines("不存在的人"), []);
  assert.deepEqual(nightWatchLines("不存在的人"), []);
});

test("环境短句：青岚 11 位与临江 14 位镇民逐人覆盖，短句不重复", () => {
  for (const town of otherTowns) {
    for (const npc of town.npcs) {
      const lines = townBarkLines(town.id, npc.id);
      checkLines(lines, 5);
      assert.equal(new Set(lines).size, lines.length, npc.id);
    }
  }
  assert.equal(Object.keys(TOWN_BARKS.qinglan).length, 11);
  assert.equal(Object.keys(TOWN_BARKS.linjiang).length, 14);
  assert.deepEqual(townBarkLines("qinglan", "nobody"), []);
});

test("环境短句：旧十二屋继续用 INDOOR_BARKS，新内景由 chatter 与人物 talkLines 供给", () => {
  const expected = {
    pharmacy: ["顾棠", "阿苓"],
    smith: ["铁山", "阿炭"],
    grainShop: ["田丰", "小穗"],
    teahouse: ["叶清", "阿茗"],
    silkShop: ["柳绣", "阿绢"],
    general: ["周有余", "阿福"],
    qinglanInn: ["柳伯", "阿竹"],
    qinglanMill: ["甘泉", "阿荞"],
    qinglanStoneShop: ["石凿", "阿砾"],
    tingchao: ["潮生", "阿涟", "闻声"],
    hudongXiu: ["秀英", "阿莲"],
    yuhang: ["老周", "荷娘"],
  };
  assert.deepEqual(
    Object.keys(INDOOR_BARKS).sort(),
    Object.keys(expected).sort(),
  );
  const allRooms = { ...INTERIORS, ...TOWN_INTERIORS };
  for (const [id, room] of Object.entries(allRooms)) {
    if (expected[id]) continue;
    // 本轮新增的云溪九处、青岚十一处和临江七处，由室内页直接取
    // room.chatter（主理）与 actor.talkLines（其余人物），不重复维护一份 INDOOR_BARKS。
    assert.ok(room.chatter?.length >= 2, `${id} chatter`);
    assert.ok(Array.isArray(room.helper?.lines), `${id} helper lines`);
  }
  for (const [roomId, names] of Object.entries(expected)) {
    assert.deepEqual(
      Object.keys(INDOOR_BARKS[roomId]).sort(),
      [...names].sort(),
    );
    for (const name of names) {
      checkLines(indoorBarkLines(roomId, name), 3);
      assert.ok(
        indoorBarkLines(roomId, name).every((line) => line.length <= 48),
      );
    }
  }
  checkLines(indoorBarkLines("pharmacy", "新来的帮工"), 3);
  checkLines(indoorBarkLines("no-such-room", "无名"), 3);
});

import { INTERIOR_BUILDERS } from "./interior.js";
import { TOWN_INTERIOR_BUILDERS } from "./town-interiors.js";
import { roomVoice, streetLines } from "./bark-lines.js";
test("三镇各屋逐人有五句不同的短句，主厅有分组铺装", () => {
  const finishes = new Set();
  for (const [id, build] of Object.entries({
    ...INTERIOR_BUILDERS,
    ...TOWN_INTERIOR_BUILDERS,
  })) {
    const { scene, actors } = build();
    finishes.add(scene.getObjectByName("内堂地面").userData.finish);
    for (const actor of actors)
      checkLines(
        [...new Set(roomVoice(id, INTERIORS[id] ?? TOWN_INTERIORS[id], actor))],
        5,
      );
  }
  assert.ok(finishes.size >= 9);
});

test("云溪街坊各有个人见闻和职业短句", () => {
  const first = new Set();
  for (let i = 0; i < 62; i++) {
    const lines = streetLines(folk[i % folk.length][1], i);
    checkLines([...new Set(lines)], 5);
    first.add(lines[0]);
  }
  assert.equal(first.size, 62);
});
