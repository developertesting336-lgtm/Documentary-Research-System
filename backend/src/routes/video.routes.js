const express = require("express");
const {
  generateVideoHandler,
  videoStatusHandler,
  downloadVideoHandler,
} = require("../controllers/video.controller");

const router = express.Router();

router.post("/generate", generateVideoHandler);
router.get("/status", videoStatusHandler);
router.get("/download", downloadVideoHandler);

module.exports = router;
