const test = require("node:test");
const assert = require("node:assert/strict");
const { captionPlan } = require("../src/animations/captionPlan");

test("the chapter heading and repeated narration appear only once", () => {
  const scene = {
    section_title: "A new beginning.",
    narration: "A new beginning. Doors open. Doors open. Visitors arrive.",
  };
  const plan = captionPlan(scene, "Doors   open.", 10, false);
  assert.deepEqual(plan.lines, ["Doors open.", "Visitors arrive."]);
  assert.ok(plan.titleEnd < plan.change && plan.change < 10);
});

test("preserve complete Hindi sentences and reserve reading time for data", () => {
  const scene = { narration: "नई शुरुआत हुई। लोग वापस आए।" };
  assert.deepEqual(captionPlan(scene, "", 10, false).lines, ["नई शुरुआत हुई।", "लोग वापस आए।"]);
  assert.deepEqual(captionPlan(scene, "", 10, true).lines, ["नई शुरुआत हुई।"]);
  assert.deepEqual(captionPlan(scene, "Read this first.", 2, false).lines, ["Read this first."]);
});

test("a heading remains visible when no distinct caption exists", () => {
  const scene = { section_title: "Opening" };
  assert.equal(captionPlan(scene, "Opening", 6, false).titleEnd, 6);
});
