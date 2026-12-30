const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const { openHistory } = require("../services/history");
const { exportVideo } = require("../services/exportVideo");
const { planSceneVisuals } = require("../services/sceneVisuals");
const { attachLocalAssets } = require("../services/assets");
const { createIsolatedSceneContext } = require("../src/animations/identity/SceneContextManager");
const { validateSceneStatistics, supported } = require("../src/animations/identity/StatisticsValidator");
const { generateUniqueVisualIdentity } = require("../src/animations/identity/VisualIdentityGenerator");
const { BackgroundAnimationManager } = require("../src/animations/background/BackgroundAnimationManager");
const { VisualHistoryManager } = require("../src/animations/identity/VisualHistoryManager");

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "framewrite-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, "test.mp4");
}
const generate = (seed, rows = [], visuals = {}) => generateUniqueVisualIdentity({
  seed, visuals, historyManager: { getRecent: () => rows },
});

test("script reuse drops stale generated values and media", () => {
  const { script } = createIsolatedSceneContext({
    video_seed: 1, visual_identity: {}, scenes: [{ audio_file: "scene-1.mp3", ai_elements: { primary_stat: "42" } }],
  });
  assert.equal(script.video_seed, undefined);
  assert.equal(script.scenes[0].ai_elements, null);
  assert.equal(attachLocalAssets(script).scenes[0].audio_file, null);
});

test("exact values, units, Hindi digits, labels and chart rows", () => {
  const scene = { narration: "2025 recorded 2.5% growth. Delhi ४२.", on_screen_text: "99%",
    ai_elements: { primary_stat: "25", keywords: ["900", "Delhi"],
      chart_data: [{ label: "Delhi", value: 42 }, { label: "Delhi", value: 25 }] } };
  assert.equal(supported("25", scene), false);
  assert.equal(supported("2.5%", scene), true);
  assert.equal(supported("2.5", scene), false);
  validateSceneStatistics({ scenes: [scene] });
  assert.equal(scene.on_screen_text, "");
  assert.equal(scene.ai_elements.primary_stat, null);
  assert.deepEqual(scene.ai_elements.keywords, ["Delhi"]);
  assert.equal(scene.ai_elements.chart_data.length, 1);
});

test("consecutive productions exclude previous artwork, layouts and renderers", () => {
  const rows = [];
  for (let seed = 1; seed <= 40; seed++) {
    const script = { environment_type: "space", scenes: Array.from({length: 8}, () => ({ narration: "orbit" })) };
    const visuals = planSceneVisuals(script, rows, seed);
    const plan = new BackgroundAnimationManager({ seed, excludeIds: visuals.excludeIds }).planDocumentary(script);
    visuals.objectIds.push(...plan.scenes.map(s => s.behaviour.renderer));
    const previous = rows.at(-1)?.fingerprint;
    assert.ok(visuals.objectIds.every(id => !previous?.objectIds.includes(id)));
    assert.ok(visuals.layoutIds.every((id, i) => id !== previous?.layoutIds[i]));
    const identity = generate(seed, rows, visuals);
    assert.ok(identity.similarityCheck.maxSimilarity < 0.42);
    rows.push({ ...identity, styleId: identity.visualStyle.id, paletteId: identity.palette.id });
  }
  assert.throws(() => planSceneVisuals({ scenes: [{ asset_id: "photo" }] },
    [{ fingerprint: { assetIds: ["photo"] } }], 1), /Repeated/);
});

test("bad history cannot silently reset the comparison", t => {
  const file = temporary(t);
  const store = new VisualHistoryManager(file);
  store.record({ videoId: "one" }, []);
  assert.throws(() => store.record({ videoId: "two" }, []), /changed/);
  fs.writeFileSync(file, "{");
  assert.throws(() => store.getRecent());
});

test("Neon rejects unexpected hosts and stale revision writes", async t => {
  await assert.rejects(openHistory("postgres://secret@example.com/db"), /endpoint/);
  t.mock.method(globalThis, "fetch", async (endpoint, opts) => {
    assert.equal(endpoint, "https://api.us-east-2.aws.neon.tech/sql");
    const {query, params} = JSON.parse(opts.body);
    if (query.startsWith("UPDATE")) assert.equal(params[1], "7");
    return Response.json({rows: query.startsWith("SELECT") ? [{ entries: "[]", revision: "7" }] : []});
  });
  const history = await openHistory("postgres://test@ep-test.us-east-2.aws.neon.tech/db");
  await assert.rejects(history.commit({}), /Concurrent/);
});

test("only publish verified MP4s and restore earlier output on history failure", async t => {
  const file = temporary(t);
  fs.writeFileSync(file, "previous");
  const identity = generate(10);
  const history = { commit: t.mock.fn(() => assert.ok(fs.statSync(file).size > 100)) };
  await assert.rejects(exportVideo(file, history, {similarityCheck:{accepted:false}}, () => {}), /Rejected/);
  await assert.rejects(exportVideo(file, history, identity, () => { throw Error("failed"); }), /failed/);
  await assert.rejects(exportVideo(file, history, identity, p => fs.writeFileSync(p, "broken")));
  assert.equal(history.commit.mock.callCount(), 0);
  // A single black H.264 frame keeps real FFprobe validation without a global encoder.
  const fixture = path.join(__dirname, "fixtures", "black-frame.mp4.b64");
  const mp4 = Buffer.from(fs.readFileSync(fixture, "ascii"), "base64");
  const render = p => fs.writeFileSync(p, mp4);
  await assert.rejects(exportVideo(file, {commit: () => {throw Error("offline");}}, identity, render), /offline/);
  assert.equal(fs.readFileSync(file, "utf8"), "previous");
  await exportVideo(file, history, identity, render);
  assert.equal(history.commit.mock.callCount(), 1);
  assert.deepEqual(fs.readFileSync(file), mp4);
});

test("intro selection maps legacy presets and excludes the last four actual designs", () => {
  const { resolveIntroStyle, chooseUniqueIntro, UNIQUE_INTRO_STYLES } = require("../src/animations/identity/UniqueIntroGenerator");
  const { VISUAL_STYLES } = require("../src/animations/identity/VisualStyleRegistry");
  const { SeededRandom } = require("../src/animations/background/SeededRandom");
  const rng = new SeededRandom("intro");
  const history = [];
  assert.equal(UNIQUE_INTRO_STYLES.length, 12);
  for (const style of VISUAL_STYLES) {
    assert.ok(resolveIntroStyle(style.introBias));
    const recent = new Set(history.slice(-4));
    const chosen = chooseUniqueIntro(rng, style.introBias, recent);
    assert.ok(UNIQUE_INTRO_STYLES.includes(chosen));
    assert.ok(!recent.has(chosen));
    history.push(chosen);
  }
  assert.notEqual(chooseUniqueIntro(rng, "sliding-panels", new Set(["horizontal-panels"])), "sliding-panels");
});

test("statistics cannot swap chart values or combine unrelated numbers", () => {
  const scene = { narration: "Delhi 42, Mumbai 15.", ai_elements: {
    primary_stat: "42 / 15",
    chart_data: [{label: "Delhi", value: 15}, {label: "Mumbai", value: 15}],
  }};
  const result = validateSceneStatistics({scenes: [scene]});
  assert.equal(result.rejected.length, 2);
  assert.deepEqual(scene.ai_elements.chart_data, [{label: "Mumbai", value: 15}]);
  assert.equal(scene.ai_elements.primary_stat, null);
});
