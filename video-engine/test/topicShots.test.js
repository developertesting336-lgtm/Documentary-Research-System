const test = require("node:test");
const assert = require("node:assert/strict");
const { topicShots, matchSubject } = require("../src/animations/topicShots");
const { captionPlan } = require("../src/animations/captionPlan");
const { planVisualBeats } = require("../src/animations/background/VisualBeatPlanner");
const { chooseTransitionStyle } = require("../src/animations/background/TransitionManager");
const { planSceneVisuals } = require("../services/sceneVisuals");

test("each Hindi and English subject constructs finite Three.js geometry", async () => {
  const { buildModel } = await import("../src/components/topicModels.mjs");
  const examples = { cup: "विश्व कप", wicket: "क्रिकेट", forest: "जंगल", books: "library",
    server: "Vercel", rocket: "रॉकेट", planet: "orbit", chip: "processor", city: "शहर",
    dna: "genetics", temple: "नालंदा", coins: "finance" };
  for (const [name, text] of Object.entries(examples)) {
    assert.equal(matchSubject(text), name);
    const model = buildModel(name, "#fefefe", "#77aaff");
    assert.ok(model.children.length, name);
    for (const mesh of model.children) {
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite), name);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});

test("match narration before the title, and align the caption with a nearby spoken word", () => {
  const scene = { duration_seconds: 8, narration: "A rocket leaves Earth. A planet appears.",
    word_timings: [{text:"rocket",offset_ms:400},{text:"planet",offset_ms:4120}] };
  scene.topicShots = topicShots(scene, "Business");
  assert.deepEqual(scene.topicShots.map(s => s.model), ["rocket", "planet"]);
  const plan = captionPlan(scene, "A rocket leaves Earth", 8, false);
  assert.equal(plan.change, 4.12);
  assert.equal(plan.lines[1], "A planet appears.");
});

test("avoid previously rendered models, reserve caption space and leave unknown subjects alone", () => {
  const scene = { narration: "A forest", ai_elements: {layout_mode:"center-hero"} };
  const visuals = planSceneVisuals({scenes:[scene]}, [], "demo");
  assert.ok(visuals.objectIds.includes("model:forest"));
  assert.match(scene.ai_elements.layout_mode, /^split-/);
  assert.deepEqual(topicShots(scene, "", new Set(visuals.objectIds)), []);
  assert.deepEqual(topicShots({narration:"An unfamiliar idea."}), []);
});

test("long scenes stay paced, and requested fades cannot randomly become glitches", () => {
  const shots = planVisualBeats(64);
  assert.equal(shots.length, 16);
  assert.equal(shots.at(-1).endSec, 64);
  for (let i=0; i<30; i++) assert.equal(chooseTransitionStyle(i,"fade","test"), "fade");
});
