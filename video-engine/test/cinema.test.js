const test = require("node:test");
const assert = require("node:assert/strict");
const { getQualityMode } = require("../src/engine/qualityModes");
const { directionFor, cleanDirection, syncPhrases } = require("../src/engine/direction");
const { settleTrack, planCinema } = require("../services/cinematicPlan");
const { enrichScriptWithGoogleAI } = require("../services/aiElements");
const { getMorphPath, sampleMotionPath } = require("../src/engine/morphLayer");
const { createIsolatedSceneContext } = require("../src/animations/identity/SceneContextManager");
const { phrases } = require("../src/animations/kinetic");
const { buildDynamicPalette } = require("../src/engine/dynamicPalette");

test("GPU tiers retain features and Remotion packages share an exact version", () => {
  const deps = require("../package.json").dependencies;
  for (const name of Object.keys(deps).filter((n) => n.startsWith("@remotion/")))
    assert.equal(deps[name], deps.remotion);
  assert.equal(getQualityMode("standard").useThreeLayer, false);
  assert.equal(getQualityMode("advanced").useThreeLayer, true);
  for (const name of ["ultra", "Ultra Cinematic", "ultra-cinematic"])
    assert.ok(getQualityMode(name).usePhysics);
});

test("captions follow actual offsets and reject partial or mismatched transcripts", () => {
  const line = "One two three four five six seven eight nine ten";
  const timings = line.split(" ").map((text, i) => ({ text, offset_ms: i * 230 }));
  const beats = phrases(line, 6);
  const synced = syncPhrases(beats, timings, 6);
  assert.equal(synced[1].from, 1.15);
  assert.equal(synced[0].to, synced[1].from);
  assert.equal(syncPhrases(beats, timings.slice(1), 6), beats);
  timings[4].text = "other";
  assert.equal(syncPhrases(beats, timings, 6), beats);
});

test("Gemini directions are bound by scene number, preserve named colors and restrict parts", async (t) => {
  const prior = process.env.GOOGLE_VIDEO_API_KEY;
  process.env.GOOGLE_VIDEO_API_KEY = "test-only";
  t.after(() => {
    if (prior === undefined) delete process.env.GOOGLE_VIDEO_API_KEY;
    else process.env.GOOGLE_VIDEO_API_KEY = prior;
  });
  const script = {
    scenes: [
      { scene_number: 1, narration: "A train departs." },
      { scene_number: 2, narration: "A tower." },
    ],
  };
  const data = {
    scenes: [
      {
        scene_number: 2,
        objects: ["tower"],
        environment: "urban",
        camera_style: "crane",
        colors: { accent: "#ffffff" },
        focus: "tower",
        parts: [{ shape: "box", position: [100, 0, 0] }, { shape: "script" }],
      },
    ],
  };
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }),
  }));
  const result = await enrichScriptWithGoogleAI(script);
  assert.equal(result.enriched, 1);
  assert.equal(script.scenes[0].ai_elements, undefined);
  const d = directionFor(script.scenes[1], 1, "x");
  assert.equal(d.camera, "crane");
  assert.equal(d.parts.length, 1);
  assert.equal(d.parts[0].position[0], 3);
  assert.equal(d.palette.accent, "#ffffff");
});

test("assembly transforms are bounded and repeatable after seeking", async () => {
  const { assemble } = await import("../src/engine/assembly.mjs");
  const parts = cleanDirection({
    parts: Array(25).fill({ shape: "cylinder", size: [-1, Infinity, 1] }),
  }).parts;
  assert.equal(parts.length, 12);
  const obj = assemble(parts, { accent: "#88ddff" });
  const snapshot = (p) => {
    obj.userData.pose(p);
    return obj.children.map((m) => m.position.toArray());
  };
  const a = snapshot(0.32);
  snapshot(0.98);
  assert.deepEqual(snapshot(0.32), a);
  assert.ok(a.flat().every(Number.isFinite));
});

test("physics is baked at fixed ticks and previous camera is excluded", async () => {
  const h = await settleTrack();
  assert.equal(h.length, 121);
  assert.ok(h[0] > 0.8 && h[30] < 0.2 && h[120] < 0.01);
  assert.ok(h.slice(30, 45).some((v) => v > 0.08));
  const s = { narration: "A book is published.", camera_movement: "orbit", duration_seconds: 5 };
  const first = directionFor(s, 0, "xyz");
  const script = { render_mode: "advanced", scenes: [s] };
  const visuals = { objectIds: [] };
  await planCinema(script, [{ fingerprint: { objectIds: [first.identity] } }], "xyz", visuals);
  assert.notEqual(s.direction.camera, first.camera);
  assert.ok(visuals.objectIds.includes(s.direction.identity));
  assert.equal(s.direction.model, "books");
});
test("morph paths and palette remain finite under scrubbing", () => {
  const a = getMorphPath(1, 2, 0.62);
  getMorphPath(1, 2, 0.2);
  assert.equal(a, getMorphPath(1, 2, 0.62));
  assert.ok(Number.isFinite(sampleMotionPath(1, 0.7).x));
  assert.notEqual(buildDynamicPalette({}, "first").accent, buildDynamicPalette({}, "second").accent);
});
test("fresh scripts retain approved visual facts without reusing generated direction", () => {
  const { script } = createIsolatedSceneContext({
    scenes: [
      {
        visual_data: [{ label: "A", value: 5 }],
        highlight_words: ["apple"],
        direction: { model: "bank" },
      },
    ],
  });
  assert.equal(script.scenes[0].direction, undefined);
  assert.equal(script.scenes[0].visual_data[0].value, 5);
});
