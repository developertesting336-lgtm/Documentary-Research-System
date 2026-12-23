const fs = require("node:fs");
const path = require("node:path");
const config = require("../config/env");
const jobService = require("../services/job.service");
const { enqueueJob, markJobCancelled } = require("../workers/render.worker");
const { createJobSchema, validateJobId } = require("../utils/validators");

function streamMp4WithRange(req, res, filePath, download = false) {
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, error: "Video file not found." });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (download) {
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${path.basename(path.dirname(filePath))}.mp4"`
    );
  }

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": "video/mp4",
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Accept-Ranges": "bytes",
      "Content-Type": "video/mp4",
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

async function healthHandler(_req, res) {
  res.status(200).json({
    ok: true,
    service: "framewrite-video-renderer",
    port: config.PORT,
    ffmpeg_available: fs.existsSync(config.ffmpegPath) || config.ffmpegPath === "ffmpeg",
    ffprobe_available: fs.existsSync(config.ffprobePath) || config.ffprobePath === "ffprobe",
    db_connected: Boolean(config.DATABASE_URL),
    pixabay_configured: Boolean(config.PIXABAY_API_KEY),
    pexels_configured: Boolean(config.PEXELS_API_KEY),
    timestamp: new Date().toISOString(),
  });
}

async function createJobHandler(req, res, next) {
  try {
    const parsed = createJobSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid video job payload.",
        details: parsed.error.flatten(),
      });
    }

    const job = await jobService.createJob(parsed.data);
    enqueueJob(job.job_id);

    return res.status(202).json({
      success: true,
      job_id: job.job_id,
      status: job.status,
      progress: job.progress,
    });
  } catch (err) {
    return next(err);
  }
}

async function listJobsHandler(req, res, next) {
  try {
    const jobs = await jobService.listJobs(req.query.owner_id || null);
    res.status(200).json({
      success: true,
      jobs: jobs.map(({ payload: _p, ...rest }) => rest),
    });
  } catch (err) {
    next(err);
  }
}

async function getJobHandler(req, res, next) {
  try {
    if (!validateJobId(req.params.job_id)) {
      return res.status(400).json({ success: false, error: "Invalid job_id." });
    }
    const job = await jobService.getJob(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: "Job not found." });
    }
    const { payload: _p, ...safe } = job;
    return res.status(200).json({ success: true, job: safe });
  } catch (err) {
    return next(err);
  }
}

async function getProgressHandler(req, res, next) {
  try {
    if (!validateJobId(req.params.job_id)) {
      return res.status(400).json({ success: false, error: "Invalid job_id." });
    }
    const job = await jobService.getJob(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: "Job not found." });
    }
    return res.status(200).json({
      success: true,
      job_id: job.job_id,
      status: job.status,
      stage: job.stage,
      progress: job.progress,
      completed_scenes: job.completed_scenes,
      total_scenes: job.total_scenes,
      audio_duration_sec: job.audio_duration_sec,
      render_duration_sec: job.render_duration_sec,
      error_message: job.error_message,
      preview_url: job.status === "completed" ? `/api/video/jobs/${job.job_id}/preview` : null,
      download_url: job.status === "completed" ? `/api/video/jobs/${job.job_id}/download` : null,
      thumbnail_url: job.status === "completed" ? `/api/video/jobs/${job.job_id}/thumbnail` : null,
      subtitles_url: job.status === "completed" ? `/api/video/jobs/${job.job_id}/subtitles` : null,
    });
  } catch (err) {
    return next(err);
  }
}

async function previewHandler(req, res) {
  if (!validateJobId(req.params.job_id)) {
    return res.status(400).json({ success: false, error: "Invalid job_id." });
  }
  const mp4 = path.join(config.dirs.output, req.params.job_id, "final.mp4");
  return streamMp4WithRange(req, res, mp4, false);
}

async function downloadHandler(req, res) {
  if (!validateJobId(req.params.job_id)) {
    return res.status(400).json({ success: false, error: "Invalid job_id." });
  }
  const mp4 = path.join(config.dirs.output, req.params.job_id, "final.mp4");
  return streamMp4WithRange(req, res, mp4, true);
}

async function thumbnailHandler(req, res) {
  if (!validateJobId(req.params.job_id)) {
    return res.status(400).json({ success: false, error: "Invalid job_id." });
  }
  const thumb = path.join(config.dirs.output, req.params.job_id, "thumbnail.jpg");
  if (!fs.existsSync(thumb)) {
    return res.status(404).json({ success: false, error: "Thumbnail not found." });
  }
  res.setHeader("Content-Type", "image/jpeg");
  return res.sendFile(thumb);
}

async function subtitlesHandler(req, res) {
  if (!validateJobId(req.params.job_id)) {
    return res.status(400).json({ success: false, error: "Invalid job_id." });
  }
  const srt = path.join(config.dirs.output, req.params.job_id, "subtitles.srt");
  if (!fs.existsSync(srt)) {
    return res.status(404).json({ success: false, error: "Subtitles file not found." });
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${req.params.job_id}.srt"`);
  return res.sendFile(srt);
}

async function retryJobHandler(req, res, next) {
  try {
    if (!validateJobId(req.params.job_id)) {
      return res.status(400).json({ success: false, error: "Invalid job_id." });
    }
    const job = await jobService.getJob(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: "Job not found." });
    }
    await jobService.updateJob(job.job_id, {
      status: "queued",
      stage: "Re-queued for retry",
      progress: 0,
      error_message: null,
    });
    enqueueJob(job.job_id);
    return res.status(202).json({
      success: true,
      job_id: job.job_id,
      status: "queued",
      progress: 0,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelJobHandler(req, res, next) {
  try {
    if (!validateJobId(req.params.job_id)) {
      return res.status(400).json({ success: false, error: "Invalid job_id." });
    }
    const job = await jobService.getJob(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: "Job not found." });
    }
    markJobCancelled(job.job_id);
    await jobService.updateJob(job.job_id, {
      status: "cancelled",
      stage: "Cancelled by user",
    });
    return res.status(200).json({
      success: true,
      job_id: job.job_id,
      status: "cancelled",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  healthHandler,
  createJobHandler,
  listJobsHandler,
  getJobHandler,
  getProgressHandler,
  previewHandler,
  downloadHandler,
  thumbnailHandler,
  subtitlesHandler,
  retryJobHandler,
  cancelJobHandler,
};
