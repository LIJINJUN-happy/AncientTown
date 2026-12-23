import test from "node:test";
import assert from "node:assert/strict";
import { createBarkDirector } from "./ambient-barks.js";

const speakers = [
  { id: "a", lines: ["甲一", "甲二"] },
  { id: "b", lines: ["乙一", "乙二"] },
];
const options = {
  speakers,
  random: () => 0.5,
  nearRadius: 3,
  nearCooldown: [20, 20],
  farRange: [6, 20],
  farCooldown: [30, 30],
  farGap: [8, 8],
  firstDelay: [4, 4],
  duration: [3, 3],
};

test("环境气泡：走近先说一次，说完保持到时长结束，随后按冷却和离开/再靠近再触发", () => {
  const director = createBarkDirector(options);
  const near = new Map([["a", 1]]);
  const first = director.update(10, near);
  assert.equal(first.id, "a");
  assert.equal(first.kind, "near");
  assert.ok(["甲一", "甲二"].includes(first.text));
  assert.equal(first.until, 13);
  assert.equal(director.update(11.5, near).id, "a");
  // 时长结束；人还站在原地，不能一直刷同一句。
  assert.equal(director.update(13.01, near), null);
  assert.equal(director.update(20, near), null);
  // 离开一下，过了冷却后再走近，才重新开口。
  director.update(34, new Map());
  const again = director.update(34.2, near);
  assert.equal(again?.id, "a");
  assert.equal(again?.kind, "near");
});

test("环境气泡：远处偶发只选画面内合适距离的人，一次只存在一个气泡，并避开刚说过的人", () => {
  const director = createBarkDirector(options);
  assert.equal(director.update(10, new Map([["a", 1]])).id, "a");
  director.update(13.01, new Map());
  assert.equal(director.update(20.9, new Map([["b", 12]])), null); // 还差一点到下一次偶发
  const far = director.update(21.01, new Map([["b", 12]]));
  assert.equal(far?.id, "b");
  assert.equal(far?.kind, "far");
  assert.ok(["乙一", "乙二"].includes(far.text));
  // 在播时重复 update 不会换成另一个人；结束后也要等 farGap。
  assert.equal(
    director.update(
      22,
      new Map([
        ["a", 8],
        ["b", 12],
      ]),
    ).id,
    "b",
  );
  assert.equal(director.update(24.02, new Map([["a", 8]])), null);
  assert.equal(director.update(31, new Map([["a", 1]])), null);
  // 距离不合范围的人不参与偶发。
  assert.equal(director.update(34, new Map([["a", 1]])), null);
});

test("环境气泡：菜单/对话打开时暂停并收起；看不到人时不说话；重启后重新等一小段", () => {
  const director = createBarkDirector(options);
  assert.equal(director.update(0, new Map([["a", 1]]))?.kind, "near");
  assert.equal(
    director.update(1, new Map([["a", 1]]), { enabled: false }),
    null,
  );
  assert.equal(director.active, null);
  assert.equal(director.update(5, new Map(), { enabled: true }), null);
  assert.equal(
    director.update(8.9, new Map([["b", 12]]), { enabled: true }),
    null,
  );
  assert.equal(
    director.update(9.01, new Map([["b", 12]]), { enabled: true })?.id,
    "b",
  );
  assert.equal(director.update(12.02, new Map(), { enabled: true }), null);
  assert.equal(director.update(20.02, new Map(), { enabled: true }), null);
});

test("环境气泡：没有台词的人不会被选中，clear 会把当前气泡与近身状态清零", () => {
  const director = createBarkDirector({
    ...options,
    speakers: [
      { id: "silent", lines: [] },
      { id: "a", lines: ["甲一"] },
    ],
  });
  assert.equal(director.update(0, new Map([["silent", 0.5]])), null);
  assert.equal(director.update(0, new Map([["a", 0.5]]))?.id, "a");
  director.clear();
  assert.equal(director.active, null);
  assert.equal(director.update(1, new Map([["a", 0.5]])), null);
  assert.equal(director.update(2, new Map()), null);
  assert.equal(director.update(24.01, new Map([["a", 0.5]]))?.kind, "near");
});

test("连说两轮，每轮五句不重样，换轮不复读", () => {
  const director = createBarkDirector({
    ...options,
    speakers: [{ id: "a", lines: ["一", "二", "三", "四", "五"] }],
  });
  const heard = [];
  for (let i = 0; i < 10; i++) {
    director.clear();
    heard.push(director.update(i * 50, new Map([["a", 1]])).text);
  }
  assert.equal(new Set(heard.slice(0, 5)).size, 5);
  assert.equal(new Set(heard.slice(5)).size, 5);
  assert.notEqual(heard[4], heard[5]);
});
