const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeNarration } = require("../services/voiceover");
const { supported } = require("../src/animations/identity/StatisticsValidator");
const { completeLine } = require("../src/animations/storyPlanner");
const { planSceneVisuals } = require("../services/sceneVisuals");

test("spoken English decades stay distinct from single years", () => {
  const scene = { narration: "In the 1950s, computers changed." };
  assert.equal(supported("1950s", scene), true);
  assert.equal(supported("1950", scene), false);
  assert.equal(
    normalizeNarration(scene.narration),
    "In the nineteen fifties, computers changed.",
  );
  assert.equal(normalizeNarration("In 1950."), "In 1950.");
  assert.equal(normalizeNarration("1950s में"), "1950s में");
});

test("supporting text never ends at an arbitrary word count", () => {
  const long =
    "Scientists like Alan Turing studied the possibility of machines learning from experience.";
  assert.equal(completeLine(long, 40), "");
  assert.equal(
    completeLine(long + " A short sentence.", 40),
    "A short sentence.",
  );
});

test("match artwork to the current script and remember the actual illustrations", () => {
  const make = () => ({
    title: "Artificial Intelligence",
    scenes: [
      {
        section_title: "A brief history",
        duration_seconds: 14,
        narration:
          "Turing wrote about intelligence. Neural networks learn from data.",
      },
    ],
  });
  const script = make();
  const first = planSceneVisuals(script, [], "a");
  assert.deepEqual(first.objectIds, ["story:machine", "story:layers"]);
  assert.deepEqual(
    script.scenes[0].storyShots.map((s) => s.at),
    [0, 7],
  );
  const next = planSceneVisuals(make(), [{ fingerprint: first }], "b");
  assert.ok(next.objectIds.every((id) => !first.objectIds.includes(id)));
  const other = make();
  other.title = "Railway history";
  planSceneVisuals(other, [], "a");
  assert.deepEqual(other.scenes[0].storyShots, []);
});
