const express = require("express");
const { requireVideoAuth } = require("../middleware/auth");
const {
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
} = require("../controllers/video.controller");

const router = express.Router();

router.post("/jobs", requireVideoAuth, createJobHandler);
router.get("/jobs", requireVideoAuth, listJobsHandler);
router.get("/jobs/:job_id", requireVideoAuth, getJobHandler);
router.get("/jobs/:job_id/progress", getProgressHandler);
router.get("/jobs/:job_id/preview", previewHandler);
router.get("/jobs/:job_id/download", downloadHandler);
router.get("/jobs/:job_id/thumbnail", thumbnailHandler);
router.get("/jobs/:job_id/subtitles", subtitlesHandler);
router.post("/jobs/:job_id/retry", requireVideoAuth, retryJobHandler);
router.post("/jobs/:job_id/cancel", requireVideoAuth, cancelJobHandler);

module.exports = router;
