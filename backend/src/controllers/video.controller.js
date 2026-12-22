const videoService = require("../services/video.service");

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

module.exports = {
  generateVideoHandler,
  videoStatusHandler,
  downloadVideoHandler,
};
