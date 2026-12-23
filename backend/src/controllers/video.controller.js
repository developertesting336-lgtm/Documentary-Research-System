const videoService = require("../services/video.service");
const localRenderService = require("../services/localRender.service");

/**
 * Handles POST /api/video/generate using Google Gemini API (TTS + optional Image).
 */
async function generateVideoHandler(req, res, next) {
  try {
    const { prompt, title, narration, scenes } = req.body || {};
    const result = await videoService.startVideoGeneration({
      prompt,
      title,
      narration,
      scenes,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/video/status?operationName=...
 */
async function videoStatusHandler(req, res, next) {
  try {
    const result = await videoService.getVideoOperationStatus(
      req.query.operationName
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/video/download?uri=...
 */
async function downloadVideoHandler(req, res, next) {
  try {
    await videoService.proxyVideoDownload(req.query.uri, res);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/video/render to start a full local Remotion MP4 render job.
 */
async function startLocalRenderHandler(req, res, next) {
  try {
    const job = localRenderService.startLocalRenderJob(req.body || {});
    res.status(202).json({
      ok: true,
      ...job,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/video/render/:jobId to poll local MP4 render progress.
 */
async function getLocalRenderStatusHandler(req, res, next) {
  try {
    const job = localRenderService.getLocalRenderJob(req.params.jobId);
    res.status(200).json({
      ok: true,
      ...job,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/video/output/:filename to stream the rendered MP4 file.
 */
async function streamRenderedVideoHandler(req, res, next) {
  try {
    const filePath = localRenderService.resolveRenderedVideoPath(
      req.params.filename
    );
    res.setHeader("Content-Type", "video/mp4");
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  generateVideoHandler,
  videoStatusHandler,
  downloadVideoHandler,
  startLocalRenderHandler,
  getLocalRenderStatusHandler,
  streamRenderedVideoHandler,
};
