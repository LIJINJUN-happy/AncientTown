import { test } from "node:test";
import assert from "node:assert/strict";
import { start, advance, act, income, date, cap } from "./town.js";
test("结算跨季跨年，分步和连续推进的资源一致", () => {
  const a = start(),
    b = start();
  advance(a, 28 * 24);
  for (let i = 0; i < 28 * 24; i++) advance(b, 1);
  assert.deepEqual(date(a), [2, "春", 1, "巳"]);
  assert.deepEqual(income(a), income(b));
  assert.equal(a.rice, b.rice);
  assert.ok(a.pop <= cap(a));
});
test("修渠需先接取再去指定地点交付，完成后增产", () => {
  const s = start();
  act(s, "deliver", 2);
  assert.equal(s.wood, 96);
  act(s, "accept");
  act(s, "deliver", 0);
  assert.equal(s.stage, 1);
  act(s, "deliver", 2);
  assert.equal(s.wood, 84);
  assert.equal(income(s).rice, 1);
  act(s, "deliver", 2);
  assert.equal(s.wood, 84);
});
test("逾期轮换并撤销交付资格", () => {
  const s = start();
  act(s, "accept");
  advance(s, 5 * 24);
  assert.equal(s.stage, 0);
  assert.equal(s.job, 1);
  assert.equal(s.done, 0);
});
test("库存不足不扣款，修缮即时增产", () => {
  const s = start();
  s.wood = 15;
  act(s, "build", 0);
  assert.equal(s.cash, 320);
  s.wood++;
  act(s, "build", 0);
  assert.equal(s.cash, 270);
  assert.equal(income(s).rice, 3);
});
test("缺粮民心下降，可交易补粮", () => {
  const s = start();
  s.day = 21;
  s.rice = 0;
  advance(s, 24);
  assert.equal(s.mood, 76);
  assert.equal(s.rice, 0);
  act(s, "buy");
  assert.equal(s.rice, 20);
  act(s, "sell");
  assert.equal(s.cash, 321);
});
