import test from "node:test";
import assert from "node:assert/strict";
import { createJourney, restoreJourney, reputationTier } from "./journey.js";

test("郡主篇：三镇镇望独立记录，五档为初到／相识／共事／相托／同灯", () => {
  const p = createJourney();
  assert.deepEqual(p.townReputation, { yunxi: 0, qinglan: 0, linjiang: 0, shigu: 0 });
  assert.equal(reputationTier(0), "初到");
  assert.equal(reputationTier(19), "初到");
  assert.equal(reputationTier(20), "相识");
  assert.equal(reputationTier(45), "共事");
  assert.equal(reputationTier(70), "相托");
  assert.equal(reputationTier(90), "同灯");
});

test("旧存档没有镇望字段时，按已完成的一次性节点和旧札补到合法值", () => {
  const atStart = restoreJourney({ quest: "letter" });
  assert.equal(atStart.townReputation.yunxi, 0);
  const late = restoreJourney({ quest: "festival", notes: ["page1"] });
  assert.equal(late.townReputation.yunxi, 67);
  const done = restoreJourney({ quest: "end" });
  assert.equal(done.townReputation.yunxi, 70);
  const clamped = restoreJourney({
    quest: "letter",
    townReputation: { yunxi: 999, qinglan: -3 },
  });
  assert.deepEqual(clamped.townReputation, {
    yunxi: 100,
    qinglan: 0,
    linjiang: 0,
    shigu: 0,
  });
});
