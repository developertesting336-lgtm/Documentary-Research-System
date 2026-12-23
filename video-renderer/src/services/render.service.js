const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bundle } = require("@remotion/bundler");
const { renderMedia, selectComposition } = require("@remotion/renderer");
const config = require("../config/env");
const { buildSrtFromScenes } = require("../utils/subtitles");
const {
  generateThumbnail,
  optimizeMp4FastStart,
  validateFinalVideo,
} = require("./ffmpeg.service");

// Keep Remotion temporary files on D:\ outside publicDir to prevent recursive bundling loops
const REMOTION_TEMP_DIR = path.join(config.SERVICE_ROOT, ".tmp");
fs.mkdirSync(REMOTION_TEMP_DIR, { recursive: true });
process.env.TEMP = REMOTION_TEMP_DIR;
process.env.TMP = REMOTION_TEMP_DIR;
process.env.TMPDIR = REMOTION_TEMP_DIR;

async function getBundleUrl() {
  const entryPoint = path.join(config.SERVICE_ROOT, "src", "remotion", "index.tsx");
  return bundle({
    entryPoint,
    publicDir: config.dirs.root,
    webpackOverride: (cfg) => cfg,
  });
}

function toPublicRelative(absPath) {
  if (!absPath) return null;
  const rel = path.relative(config.dirs.root, absPath).replace(/\\/g, "/");
  return rel.startsWith("..") ? null : rel;
}

/**
 * Renders the complete documentary MP4 via Remotion + FFmpeg faststart + thumbnail + SRT + JSON artifacts.
 */
async function renderDocumentaryJob({
  job,
  preparedScenes,
  credits,
  onProgress,
  isCancelled,
}) {
  const startTime = Date.now();
  const jobOutputDir = path.join(config.dirs.output, job.job_id);
  fs.mkdirSync(jobOutputDir, { recursive: true });

  const aspect = job.aspect_ratio || "16:9";
  const baseDims =
    config.ASPECT_RATIO_DIMENSIONS[aspect] || config.ASPECT_RATIO_DIMENSIONS["16:9"];
  const fps = job.payload?.render?.fps || 30;
  const isFullHd = job.payload?.render?.resolution === "1080p";
  const scale = isFullHd ? 1 : 2 / 3;

  const remotionScenes = preparedScenes.map((scene) => ({
    ...scene,
    audioRelPath: toPublicRelative(scene.audioPath),
    mediaRelPath: toPublicRelative(scene.media?.localPath),
  }));

  const inputProps = {
    title: job.title,
    aspectRatio: aspect,
    width: baseDims.width,
    height: baseDims.height,
    fps,
    captions: job.payload?.render?.captions !== false,
    music: Boolean(job.payload?.render?.music),
    scenes: remotionScenes,
  };

  if (onProgress) await onProgress("rendering", "Bundling Remotion composition...", 52);
  const serveUrl = await getBundleUrl();

  const composition = await selectComposition({
    serveUrl,
    id: "Documentary",
    inputProps,
  });

  const rawMp4 = path.join(config.dirs.temporary, `${job.job_id}-raw.mp4`);
  const finalMp4 = path.join(jobOutputDir, "final.mp4");
  const thumbnailJpg = path.join(jobOutputDir, "thumbnail.jpg");
  const subtitlesSrt = path.join(jobOutputDir, "subtitles.srt");
  const metadataJson = path.join(jobOutputDir, "metadata.json");
  const creditsJson = path.join(jobOutputDir, "credits.json");

  const concurrency = Math.max(1, Math.min(os.cpus().length - 1, 4));
  let lastReported = 52;

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    pixelFormat: "yuv420p",
    jpegQuality: 84,
    x264Preset: "veryfast",
    scale,
    concurrency,
    outputLocation: rawMp4,
    inputProps,
    chromiumOptions: {
      gl: "angle",
    },
    onProgress: ({ progress }) => {
      if (isCancelled?.()) return;
      const overall = 55 + Math.round(progress * 37); // 55% -> 92%
      if (overall >= lastReported + 2) {
        lastReported = overall;
        onProgress?.("rendering", "Rendering documentary video...", overall);
      }
    },
  });

  if (isCancelled?.()) {
    if (fs.existsSync(rawMp4)) fs.unlinkSync(rawMp4);
    throw new Error("Job cancelled by user.");
  }

  // Encoding / faststart optimization
  if (onProgress) await onProgress("encoding", "Optimizing MP4 for web playback...", 94);
  try {
    await optimizeMp4FastStart(rawMp4, finalMp4);
    if (fs.existsSync(rawMp4)) fs.unlinkSync(rawMp4);
  } catch {
    fs.copyFileSync(rawMp4, finalMp4);
    if (fs.existsSync(rawMp4)) fs.unlinkSync(rawMp4);
  }

  // Thumbnail + SRT subtitles
  try {
    await generateThumbnail(finalMp4, thumbnailJpg, 1.5);
  } catch {
    // non-fatal thumbnail error
  }

  const srtContent = buildSrtFromScenes(preparedScenes);
  fs.writeFileSync(subtitlesSrt, srtContent, "utf8");

  // Validate final output streams with FFprobe
  const validation = await validateFinalVideo(finalMp4);
  const renderDurationSec = Number(((Date.now() - startTime) / 1000).toFixed(2));
  const totalAudioDuration = preparedScenes.reduce(
    (sum, s) => sum + (Number(s.audioDuration) || 0),
    0
  );

  const metadata = {
    job_id: job.job_id,
    title: job.title,
    aspect_ratio: aspect,
    fps,
    total_scenes: preparedScenes.length,
    audio_duration_sec: Number(totalAudioDuration.toFixed(2)),
    render_duration_sec: renderDurationSec,
    validation,
    generated_at: new Date().toISOString(),
  };

  fs.writeFileSync(metadataJson, JSON.stringify(metadata, null, 2), "utf8");
  fs.writeFileSync(creditsJson, JSON.stringify(credits, null, 2), "utf8");

  return {
    outputDir: jobOutputDir,
    finalMp4,
    thumbnailJpg,
    subtitlesSrt,
    metadata,
  };
}

module.exports = {
  renderDocumentaryJob,
};
