const fs = require("node:fs");
const path = require("node:path");
const config = require("../config/env");
const logger = require("../utils/logger");
const jobService = require("../services/job.service");
const { generateSceneVoiceover } = require("../services/tts.service");
const { resolveMediaForScene } = require("../services/media.service");
const { renderDocumentaryJob } = require("../services/render.service");

const queue = [];
const cancelledJobs = new Set();
let activeCount = 0;

function markJobCancelled(jobId) {
  cancelledJobs.add(jobId);
}

function enqueueJob(jobId) {
  if (!queue.includes(jobId)) {
    queue.push(jobId);
  }
  processNext();
}

async function processJob(jobId) {
  const job = await jobService.getJob(jobId);
  if (!job || job.status === "cancelled" || cancelledJobs.has(jobId)) {
    cancelledJobs.delete(jobId);
    return;
  }

  const checkCancelled = async () => {
    if (cancelledJobs.has(jobId)) return true;
    const latest = await jobService.getJob(jobId);
    return !latest || latest.status === "cancelled";
  };

  try {
    await jobService.updateJob(jobId, {
      status: "processing",
      stage: "Preparing documentary pipeline...",
      progress: 4,
      error_message: null,
    });
    await jobService.appendLog(jobId, "info", "Started video job processing");

    const scenes = job.payload?.scenes || [];
    const totalScenes = scenes.length;
    const usedMediaIds = new Set();
    const preparedScenes = [];
    const credits = [];
    let totalAudioDuration = 0;

    // 1. Voice Generation (5% -> 30%)
    for (let i = 0; i < totalScenes; i += 1) {
      if (await checkCancelled()) throw new Error("Job cancelled by user.");

      const scene = scenes[i];
      await jobService.updateJob(jobId, {
        status: "generating_audio",
        stage: `Generating voiceover for scene ${i + 1}/${totalScenes}...`,
        progress: 5 + Math.round((i / totalScenes) * 25),
      });

      const vo = await generateSceneVoiceover({
        jobId,
        sceneNumber: scene.id || i + 1,
        narration: scene.narration,
        voice: scene.voice || "en-IN-NeerjaNeural",
        rate: scene.speed || "+0%",
        provider: job.tts || "edge-tts",
      });

      totalAudioDuration += vo.audioDuration;
      preparedScenes.push({
        ...scene,
        audioPath: vo.audioPath,
        audioDuration: vo.audioDuration,
        voiceUsed: vo.voice,
        ttsProvider: vo.provider,
        wordTimings: vo.wordTimings,
      });
    }

    // 2. Stock Media Collection & Three.js Selection (30% -> 50%)
    for (let i = 0; i < totalScenes; i += 1) {
      if (await checkCancelled()) throw new Error("Job cancelled by user.");

      const scene = preparedScenes[i];
      await jobService.updateJob(jobId, {
        status: "fetching_media",
        stage: `Resolving visuals for scene ${i + 1}/${totalScenes}...`,
        progress: 30 + Math.round((i / totalScenes) * 18),
        completed_scenes: i,
        audio_duration_sec: Number(totalAudioDuration.toFixed(2)),
      });

      const media = await resolveMediaForScene({
        jobId,
        scene,
        sceneIndex: i,
        mediaConfig: job.payload?.media,
        usedIds: usedMediaIds,
      });

      scene.media = media;
      credits.push({
        scene_number: scene.id || i + 1,
        provider: media.provider,
        type: media.type,
        query: media.query,
        source_url: media.sourceUrl,
        attribution: media.attribution,
      });
    }

    await jobService.updateJob(jobId, {
      status: "generating_animations",
      stage: "Preparing Three.js & Remotion timeline...",
      progress: 50,
      completed_scenes: totalScenes,
      audio_duration_sec: Number(totalAudioDuration.toFixed(2)),
    });

    // 3. Remotion Render + FFmpeg Faststart + Thumbnail + SRT (50% -> 100%)
    const rendered = await renderDocumentaryJob({
      job,
      preparedScenes,
      credits,
      isCancelled: () => cancelledJobs.has(jobId),
      onProgress: async (status, stage, progress) => {
        if (cancelledJobs.has(jobId)) return;
        await jobService.updateJob(jobId, { status, stage, progress });
      },
    });

    // Cleanup per-job downloaded temp assets
    for (const dir of [
      path.join(config.dirs.audio, jobId),
      path.join(config.dirs.images, jobId),
      path.join(config.dirs.videos, jobId),
    ]) {
      if (fs.existsSync(dir)) {
        try {
          fs.rmSync(dir, { recursive: true, force: true });
        } catch {
          // non-fatal cleanup error
        }
      }
    }

    await jobService.updateJob(jobId, {
      status: "completed",
      stage: "Video ready for preview and download!",
      progress: 100,
      completed_scenes: totalScenes,
      output_dir: rendered.outputDir,
      render_duration_sec: rendered.metadata.render_duration_sec,
      audio_duration_sec: rendered.metadata.audio_duration_sec,
      error_message: null,
    });
    await jobService.appendLog(jobId, "info", "Video render completed", {
      outputDir: rendered.outputDir,
    });
  } catch (err) {
    const isCancel = cancelledJobs.has(jobId) || /cancelled/i.test(err.message);
    cancelledJobs.delete(jobId);

    await jobService.updateJob(jobId, {
      status: isCancel ? "cancelled" : "failed",
      stage: isCancel ? "Cancelled by user" : "Render failed",
      error_message: isCancel ? "Job cancelled by user." : err.message,
    });
    await jobService.appendLog(jobId, isCancel ? "warn" : "error", err.message);
  }
}

async function processNext() {
  if (activeCount >= config.RENDER_CONCURRENCY || queue.length === 0) return;

  const jobId = queue.shift();
  activeCount += 1;

  try {
    await processJob(jobId);
  } finally {
    activeCount -= 1;
    if (queue.length > 0) {
      setImmediate(processNext);
    }
  }
}

async function bootWorker() {
  await jobService.recoverStuckJobs();
  const jobs = await jobService.listJobs();
  for (const job of jobs.reverse()) {
    if (job.status === "queued") {
      enqueueJob(job.job_id);
    }
  }
  logger.info("Background render worker ready", {
    concurrency: config.RENDER_CONCURRENCY,
    queued: queue.length,
  });
}

if (require.main === module) {
  bootWorker().catch((err) => {
    logger.error("Worker failed to start", { error: err.message });
    process.exit(1);
  });
}

module.exports = {
  enqueueJob,
  markJobCancelled,
  bootWorker,
};
