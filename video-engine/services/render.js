const {planCinema}=require("./cinematicPlan");
const { randomUUID } = require("node:crypto");
const { openHistory } = require("./history");
const { planSceneVisuals } = require("./sceneVisuals");
const { exportVideo } = require("./exportVideo");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { renderMedia, selectComposition } = require("@remotion/renderer");
const { attachLocalAssets } = require("./assets");
const {

  generateLocalVoiceoverForScene,
} = require("./voiceover");
const { enrichScriptWithGoogleAI } = require("./aiElements");
const { BackgroundAnimationManager } = require("../src/animations/background/BackgroundAnimationManager");
const { generateVideoSeed } = require("../src/animations/background/SeededRandom");
const { normalizeTopic } = require("../src/animations/background/NarrationEffectMapper");
const { createIsolatedSceneContext } = require("../src/animations/identity/SceneContextManager");
const { generateUniqueVisualIdentity } = require("../src/animations/identity/VisualIdentityGenerator");
const { validateSceneStatistics } = require("../src/animations/identity/StatisticsValidator");
const { normalizeRenderMode } = require("../src/engine/qualityModes");
const { buildDynamicPalette } = require("../src/engine/dynamicPalette");
const { buildQualityReport } = require("./qualityReport");

const ENGINE_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {
    input: process.env.SCRIPT_INPUT_PATH || "input/script.json",
    output: process.env.VIDEO_OUTPUT_PATH || "output/test-documentary.mp4",
    composition: "Documentary",
    voiceover: process.env.ENABLE_LOCAL_VOICEOVER === "true",
    presenterMode: process.env.PRESENTER_MODE || "disabled",
    syncDurations: true,
    resolution: process.env.VIDEO_RESOLUTION || "720p",
    renderMode: process.env.RENDER_MODE ? normalizeRenderMode(process.env.RENDER_MODE) : null,
    fps: Number(process.env.VIDEO_FPS || 30),
    seed: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--input" && argv[i + 1]) {
      args.input = argv[i + 1];
      i += 1;
    } else if (token === "--output" && argv[i + 1]) {
      args.output = argv[i + 1];
      i += 1;
    } else if (token === "--composition" && argv[i + 1]) {
      args.composition = argv[i + 1];
      i += 1;
    } else if (token === "--voiceover") {
      args.voiceover = true;
    } else if (token === "--no-sync") {
      args.syncDurations = false;
    } else if (token === "--no-images") {
      // Images are permanently disabled in fully procedural 3D mode
    } else if (token === "--presenter") {
      args.presenterMode = "enabled";
    } else if (token === "--no-presenter") {
      args.presenterMode = "disabled";
    } else if (token === "--fps") {
      args.fps = Number(argv[++i]);
    } else if (token === "--1080p") {
      args.resolution = "1080p";
    } else if (token === "--seed" && argv[i + 1]) {
      args.seed = argv[i + 1];
      i += 1;
    } else if (token === "--720p") {
      args.resolution = "720p";
    } else if (token === "--540p") {
      args.resolution = "540p";
    } else if (token === "--resolution" && argv[i + 1]) {
      args.resolution = String(argv[i + 1]).toLowerCase();
      i += 1;
    } else if (token === "--mode" && argv[i + 1]) {
      args.renderMode = normalizeRenderMode(argv[i + 1]);
      i += 1;
    }
  }

  if (![30, 60].includes(args.fps)) throw new Error("Choose --fps 30 or --fps 60");
  return args;
}

async function main(runId) {
  const args = parseArgs(process.argv.slice(2));
  const inputPath = path.resolve(ENGINE_ROOT, args.input);
  const outputPath = path.resolve(ENGINE_ROOT, args.output);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input script JSON not found: ${inputPath}`);
  }

  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const loadedScript = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const { jobId, script: rawScript } = createIsolatedSceneContext(loadedScript);
  const scenes = Array.isArray(rawScript.scenes) ? rawScript.scenes : [];

  if (!scenes.length) throw new Error("No scenes present");

  // Design bespoke animated visual elements & color direction per scene using Google Gemini API
  rawScript.render_mode = args.renderMode || normalizeRenderMode(rawScript.render_mode || "advanced");
  console.log(`Render mode: ${rawScript.render_mode}`);
  console.log("Stage: Generating script-matched animated elements with Google API...");
  const aiResult = await enrichScriptWithGoogleAI(rawScript);
  if (aiResult.ok) {
    console.log(
      `AI elements ready: ${aiResult.enriched}/${scenes.length} scenes (model: ${aiResult.model}, biography theme: ${aiResult.themeName || rawScript.theme_id})`
    );
  } else {
    console.log(
      `AI elements fallback: using local script matcher (${aiResult.reason})`
    );
  }

  scenes.forEach((s) => {
    s.image_file = null;
    s.presenter_mode = s.presenter_mode || args.presenterMode;
  });
  console.log("Mode: 100% Procedural Three.js + GSAP (0 external images, presenter=" + args.presenterMode + ")");

  // Optional free local Windows TTS voiceover + auto-synced scene durations
  if (args.voiceover && scenes.length > 0) {
    console.log("Stage: Generating local voiceover narration...");


    let totalSyncedDuration = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const scene = scenes[i];
      const vo = generateLocalVoiceoverForScene(scene, i, runId);
      if (vo) {
        scene.audio_file = vo.filename;
        if (Array.isArray(vo.wordTimings) && vo.wordTimings.length > 0) {
          scene.word_timings = vo.wordTimings;
        }
        if (args.syncDurations && vo.durationSeconds > 0) {
          // Tight 0.25s breathing room so narration flows smoothly without awkward gaps
          const padded = Math.ceil((vo.durationSeconds + 0.25) * 100) / 100;
          scene.duration_seconds = Math.max(2.5, padded);
          scene.audio_duration_seconds = Number(vo.durationSeconds.toFixed(3));
        }
        const gap =
          scene.duration_seconds && vo.durationSeconds > 0
            ? scene.duration_seconds - vo.durationSeconds
            : 0;
        const gapNote =
          gap > 0.7 ? ` [WARNING: ${gap.toFixed(2)}s gap]` : ` [gap ${gap.toFixed(2)}s]`;
        const normNote = vo.loudnessNormalized ? " [loudnorm -16LUFS]" : "";
        const syncNote = vo.wordTimings?.length ? ` [${vo.wordTimings.length} words synced]` : "";
        console.log(
          `Voiceover progress: ${Math.round(((i + 1) / scenes.length) * 100)}% (Scene ${scene.scene_number || i + 1}: ${vo.durationSeconds.toFixed(2)}s via ${vo.engine || "tts"}${gapNote}${normNote}${syncNote})`
        );
      }
      totalSyncedDuration += Number(scene.duration_seconds) || 10;
    }

    if (args.syncDurations) {
      // Exact total duration so Remotion never stretches/compresses scenes
      rawScript.duration_seconds = Number(totalSyncedDuration.toFixed(2));
    }
  }

  const script = attachLocalAssets(rawScript);

  // Plan unique, non-repetitive, seeded background animations per scene
  for(const scene of script.scenes) {
    if(scene.visual_data?.length && !scene.ai_elements?.chart_data?.length) {
      scene.ai_elements ||= {};
      scene.ai_elements.chart_data=scene.visual_data;
    }
  }
  const statsCheck = validateSceneStatistics(script);
  if (!statsCheck.valid) {
    console.warn(
      `Statistics Validator: removed ${statsCheck.rejected.length} unverified stat(s) -> ${statsCheck.rejected.map((r) => `Scene ${r.scene}: ${r.stat}`).join(", ")}`
    );
  }

  // Generate a measurably unique VisualIdentity validated against last 20 videos
  const videoSeed = args.seed || generateVideoSeed();
  rawScript.video_seed = videoSeed;
  script.video_seed = videoSeed;

  const detectedTopic = normalizeTopic(
    `${rawScript.title || ""} ${rawScript.environment_type || ""} ${rawScript.scenes?.[0]?.section_title || ""}`
  );
  const history = await openHistory();
  const visuals = planSceneVisuals(script, history.recent, videoSeed);
  const bgManager = new BackgroundAnimationManager({
    seed: videoSeed,
    excludeIds: visuals.excludeIds,
    qualityTier: process.env.GPU_QUALITY_TIER || "balanced",
  });
  const bgPlan = bgManager.planDocumentary(script);
  for (const { behaviour, sceneIndex } of bgPlan.scenes) {
    if (!script.scenes[sceneIndex].storyShots?.length) visuals.objectIds.push(behaviour.renderer);
  }
  await planCinema(script,history.recent,videoSeed,visuals);
  delete visuals.excludeIds;
  const visualIdentity = generateUniqueVisualIdentity({
    topic: detectedTopic,
    title: rawScript.title || "Documentary",
    videoId: jobId,
    seed: videoSeed,
    visuals,
    historyManager: { getRecent: () => history.recent },
  });
  const resolvedPalette = rawScript.custom_palette?.accent
    ? buildDynamicPalette(rawScript.custom_palette, videoSeed)
    : buildDynamicPalette(visualIdentity.palette, videoSeed);
  rawScript.visual_identity = visualIdentity;
  rawScript.custom_palette = resolvedPalette;
  rawScript.theme_id = resolvedPalette.id;
  script.visual_identity = visualIdentity;
  script.custom_palette = resolvedPalette;
  script.theme_id = resolvedPalette.id;
  script.render_mode = rawScript.render_mode;
  console.log(
    `VisualIdentity: mode=${script.render_mode} | style=${visualIdentity.visualStyle.name} | palette=${resolvedPalette.name} (${resolvedPalette.accent}) | intro=${visualIdentity.introStyle} | maxSim=${visualIdentity.similarityCheck.maxSimilarity} (fp=${visualIdentity.fingerprint.hash})`
  );
  script.scenes.forEach((s, idx) => {
    s.bg_plan = bgPlan.scenes[idx];
    s.video_seed = videoSeed;
  });
  console.log(
    `Background plan: seed=${videoSeed} | unique=${bgPlan.validation.metrics.uniqueBehaviours}/${bgPlan.validation.metrics.totalScenes} | rotation=${bgPlan.validation.metrics.rotationSharePct}% | valid=${bgPlan.validation.valid}`
  );
  bgManager.buildReport(bgPlan).forEach((row) => {
    console.log(
      `  Scene ${row.scene} (${row.duration}): [${row.topic}/${row.intent}] ${row.behaviour} | cam=${row.camera} | beats=${row.beats} | ease=${row.easing}`
    );
  });

  console.log(`Loaded script: "${script.title}" (${script.scenes.length} scenes)`);
  console.log(
    `Local assets: ${script._assetsSummary.imagesFound} images, ${script._assetsSummary.videosFound} videos, ${script._assetsSummary.audiosFound} audio files`
  );

  // Automatic pre-export quality validation check
  const qcIssues = [];
  if (!script.scenes.length) qcIssues.push("No scenes present.");
  script.scenes.forEach((s, idx) => {
    const num = s.scene_number || idx + 1;
    if (!String(s.narration || "").trim()) qcIssues.push(`Scene ${num}: missing narration`);
    if (s.audio_duration_seconds && s.duration_seconds && s.duration_seconds < s.audio_duration_seconds) {
      qcIssues.push(`Scene ${num}: duration (${s.duration_seconds}s) shorter than audio (${s.audio_duration_seconds}s)`);
    }
  });
  console.log(
    qcIssues.length === 0
      ? `Quality Check: PASSED (env=${script.environment_type || "general"}, theme=${script.custom_palette?.name || script.theme_id}, scenes=${script.scenes.length})`
      : `Quality Check: ${qcIssues.length} warning(s) -> ${qcIssues.join(" | ")}`
  );

  const entryPoint = path.join(ENGINE_ROOT, "src", "index.jsx");
  console.log("Stage: Bundling Remotion composition...");
  const serveUrl = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const inputProps = { script, fps: args.fps };
  const gl = process.env.REMOTION_GL || (process.platform==="linux"?"swangle":"angle");

  console.log(`Selecting composition "${args.composition}"...`);
  const composition = await selectComposition({
    serveUrl,
    browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || undefined,
    chromiumOptions: {gl},
    id: args.composition,
    inputProps,
  });

  console.log(
    `Stage: Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames / ${(
      composition.durationInFrames / composition.fps
    ).toFixed(1)}s)...`
  );

  const ultra = script.render_mode === "ultra";
  const concurrency = Math.max(1, Math.min(os.cpus().length, 8,
    Math.floor(Number(process.env.VIDEO_CONCURRENCY) || (ultra ? 1 : script.render_mode==="advanced"?2:4))));
  const scale =
    args.resolution === "540p"
      ? 0.5
      : args.resolution === "1080p"
        ? 1
        : 2 / 3; // Fast crisp 720p HD default (1080p via --1080p, 540p via --540p)
  const renderStartedAt = Date.now();
  let lastLoggedPct = -1;
  await exportVideo(outputPath, history, visualIdentity, temporaryPath => renderMedia({
    composition,
    serveUrl,
    browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || undefined,
    codec: "h264",
    pixelFormat: "yuv420p",
    chromiumOptions: {gl},
    jpegQuality: ultra ? 96 : 90,
    crf: ultra ? 16 : 19,
    x264Preset: ultra ? "medium" : "veryfast",
    scale,
    concurrency,
    outputLocation: temporaryPath,
    inputProps,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLoggedPct + 2 || pct === 100) {
        lastLoggedPct = pct;
        console.log(`Render progress: ${pct}%`);
      }
    },
  }));

  const stats = fs.statSync(outputPath);
  const renderDurationMs = Date.now() - renderStartedAt;

  // Save structured JSON quality report next to the rendered MP4
  const reportPath = outputPath.replace(/\.mp4$/i, "") + ".quality-report.json";
  const { report: metrics } = buildQualityReport({
    script,
    outputPath: null,
    renderDurationMs,
    warnings: qcIssues,
  });
  const qualityReport = {
    jobId,
    title: script.title,
    seed: videoSeed,
    resolution: args.resolution,
    fps: composition.fps,
    renderMode: script.render_mode,
    directions: script.scenes.map(s=>s.direction),
    graphicsTier: process.env.GPU_QUALITY_TIER || "auto",
    concurrency,
    ai_visual_plan_coverage: metrics.ai_visual_plan_coverage,
    total_shots: metrics.total_shots,
    directed_shots: metrics.directed_shots,
    subject_assigned_shots: metrics.subject_assigned_shots,
    subject_unassigned_shots: metrics.subject_unassigned_shots,
    subject_assignment_percentage: metrics.subject_assignment_percentage,
    avg_shots_per_scene: metrics.avg_shots_per_scene,
    repeated_asset_count: metrics.repeated_asset_count,
    fallback_percentage: metrics.fallback_percentage,
    narration_sync_coverage: metrics.narration_sync_coverage,
    intro_outro_similarity: metrics.intro_outro_similarity,
    text_contrast_ratio: metrics.text_contrast_ratio,
    text_readable: metrics.text_readable,
    visualIdentity: {
      style: visualIdentity.visualStyle.id,
      palette: visualIdentity.palette.id,
      introStyle: visualIdentity.introStyle,
      fontFamily: visualIdentity.fontFamily,
      alignment: visualIdentity.alignment,
      fingerprint: visualIdentity.fingerprint.hash,
      similarity: visualIdentity.similarityCheck,
    },
    visuals,
    statisticsValidation: statsCheck,
    theme: script.custom_palette?.name || script.theme_id,
    environment_type: script.environment_type || "general",
    outputFile: path.basename(outputPath),
    fileSizeMB: Number((stats.size / (1024 * 1024)).toFixed(2)),
    renderDurationSeconds: Number((renderDurationMs / 1000).toFixed(1)),
    validation: bgPlan.validation,
    qualityCheckIssues: qcIssues,
    scenes: script.scenes.map((s, idx) => ({
      sceneNumber: s.scene_number || idx + 1,
      topicShots: s.topicShots || [],
      durationSeconds: s.duration_seconds,
      behaviour: s.bg_plan?.behaviour?.id || null,
      family: s.bg_plan?.behaviour?.family || null,
      cameraPath: s.bg_plan?.cameraPath?.id || null,
      imageFile: s.image_file || null,
      primaryStat: s.ai_elements?.primary_stat || null,
      isYear: Boolean(s.ai_elements?.is_year),
      wordTimingsCount: Array.isArray(s.word_timings) ? s.word_timings.length : 0,
    })),
  };
  fs.writeFileSync(reportPath, JSON.stringify(qualityReport, null, 2), "utf8");

  console.log(
    `Done! Rendered MP4: ${outputPath} (${(stats.size / (1024 * 1024)).toFixed(2)} MB) in ${(renderDurationMs / 1000).toFixed(1)}s`
  );
  console.log(`Quality report saved: ${reportPath}`);
}

const runId = randomUUID();
main(runId).finally(() => {
  const dir = path.join(ENGINE_ROOT, "public", "audio");
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith("scene-" + runId + "-")) fs.rmSync(path.join(dir, name), { force: true });
    }
  }
}).catch((error) => {
  console.error("Render failed:", error);
  process.exit(1);
});
