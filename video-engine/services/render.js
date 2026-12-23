const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { renderMedia, selectComposition } = require("@remotion/renderer");
const { attachLocalAssets } = require("./assets");
const {
  clearGeneratedVoiceovers,
  generateLocalVoiceoverForScene,
} = require("./voiceover");

const ENGINE_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {
    input: process.env.SCRIPT_INPUT_PATH || "input/script.json",
    output: process.env.VIDEO_OUTPUT_PATH || "output/test-documentary.mp4",
    composition: "Documentary",
    voiceover: process.env.ENABLE_LOCAL_VOICEOVER === "true",
    syncDurations: true,
    fullHd: false,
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
    } else if (token === "--1080p") {
      args.fullHd = true;
    }
  }

  return args;
}

async function main() {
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

  const rawScript = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const scenes = Array.isArray(rawScript.scenes) ? rawScript.scenes : [];

  // Optional free local Windows TTS voiceover + auto-synced scene durations
  if (args.voiceover && scenes.length > 0) {
    console.log("Stage: Generating local voiceover narration...");
    clearGeneratedVoiceovers();

    let totalSyncedDuration = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const scene = scenes[i];
      const vo = generateLocalVoiceoverForScene(scene, i);
      if (vo) {
        scene.audio_file = vo.filename;
        if (args.syncDurations && vo.durationSeconds > 0) {
          // Add 0.8s breathing pause after each scene's spoken narration
          const padded = Math.ceil((vo.durationSeconds + 0.8) * 10) / 10;
          scene.duration_seconds = Math.max(4, padded);
        }
        console.log(
          `Voiceover progress: ${Math.round(((i + 1) / scenes.length) * 100)}% (Scene ${scene.scene_number || i + 1}: ${vo.durationSeconds.toFixed(1)}s)`
        );
      }
      totalSyncedDuration += Number(scene.duration_seconds) || 10;
    }

    if (args.syncDurations) {
      // Clear fixed override so scenes play at their exact audio-synced durations
      rawScript.duration_seconds = Math.round(totalSyncedDuration);
    }
  }

  const script = attachLocalAssets(rawScript);

  console.log(`Loaded script: "${script.title}" (${script.scenes.length} scenes)`);
  console.log(
    `Local assets: ${script._assetsSummary.imagesFound} images, ${script._assetsSummary.videosFound} videos, ${script._assetsSummary.audiosFound} audio files`
  );

  const entryPoint = path.join(ENGINE_ROOT, "src", "index.jsx");
  console.log("Stage: Bundling Remotion composition...");
  const serveUrl = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const inputProps = { script };

  console.log(`Selecting composition "${args.composition}"...`);
  const composition = await selectComposition({
    serveUrl,
    id: args.composition,
    inputProps,
  });

  console.log(
    `Stage: Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames / ${(
      composition.durationInFrames / composition.fps
    ).toFixed(1)}s)...`
  );

  const concurrency = Math.max(2, Math.min(os.cpus().length - 1, 6));
  const scale = args.fullHd ? 1 : 2 / 3; // Fast crisp 720p HD by default (1080p via --1080p)
  let lastLoggedPct = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    pixelFormat: "yuv420p",
    jpegQuality: 84,
    x264Preset: "veryfast",
    scale,
    concurrency,
    outputLocation: outputPath,
    inputProps,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLoggedPct + 2 || pct === 100) {
        lastLoggedPct = pct;
        console.log(`Render progress: ${pct}%`);
      }
    },
  });

  const stats = fs.statSync(outputPath);
  console.log(
    `Done! Rendered MP4: ${outputPath} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`
  );
}

main().catch((error) => {
  console.error("Render failed:", error);
  process.exit(1);
});
