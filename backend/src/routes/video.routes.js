const express = require("express");
const {
  generateVideoHandler,
  videoStatusHandler,
  downloadVideoHandler,
  startLocalRenderHandler,
  getLocalRenderStatusHandler,
  streamRenderedVideoHandler,
} = require("../controllers/video.controller");

const router = express.Router();

// Gemini 15s preview endpoint (kept intact)
router.post("/generate", generateVideoHandler);
router.get("/status", videoStatusHandler);
router.get("/download", downloadVideoHandler);

// Local Remotion full MP4 render endpoints
router.post("/render", startLocalRenderHandler);
router.get("/render/:jobId", getLocalRenderStatusHandler);
router.get("/output/:filename", streamRenderedVideoHandler);

module.exports = router;
