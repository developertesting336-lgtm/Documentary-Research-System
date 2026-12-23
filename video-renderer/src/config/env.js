const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "..", "..", ".env") });

const SERVICE_ROOT = path.resolve(__dirname, "..", "..");

function resolveBinary(envValue, npmInstaller) {
  if (envValue && envValue !== "ffmpeg" && envValue !== "ffprobe") {
    if (fs.existsSync(envValue)) return envValue;
  }
  try {
    const installed = npmInstaller();
    if (installed && fs.existsSync(installed)) return installed;
  } catch {
    // fallback to PATH command
  }
  return envValue;
}

const storageRoot = path.resolve(
  SERVICE_ROOT,
  process.env.VIDEO_STORAGE_PATH || "./storage"
);

const dirs = {
  root: storageRoot,
  audio: path.join(storageRoot, "audio"),
  images: path.join(storageRoot, "images"),
  videos: path.join(storageRoot, "videos"),
  temporary: path.join(storageRoot, "temporary"),
  output: path.join(storageRoot, "output"),
};

for (const dir of Object.values(dirs)) {
  fs.mkdirSync(dir, { recursive: true });
}

const ffmpegPath = resolveBinary(process.env.FFMPEG_PATH || "ffmpeg", () =>
  require("ffmpeg-static")
);
const ffprobePath = resolveBinary(
  process.env.FFPROBE_PATH || "ffprobe",
  () => require("@ffprobe-installer/ffprobe").path
);

const SUPPORTED_VOICES = {
  "hi-IN-SwaraNeural": { language: "Hindi", gender: "Female" },
  "hi-IN-MadhurNeural": { language: "Hindi", gender: "Male" },
  "en-IN-NeerjaNeural": { language: "English", gender: "Female" },
  "en-IN-PrabhatNeural": { language: "English", gender: "Male" },
};

const ASPECT_RATIO_DIMENSIONS = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  preview: { width: 1280, height: 720 },
};

module.exports = {
  SERVICE_ROOT,
  PORT: Number(process.env.PORT) || 5001,
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL || "",
  PIXABAY_API_KEY: process.env.PIXABAY_API_KEY || "",
  PEXELS_API_KEY: process.env.PEXELS_API_KEY || "",
  VIDEO_API_SECRET: process.env.VIDEO_API_SECRET || "",
  N8N_WEBHOOK_SECRET: process.env.N8N_WEBHOOK_SECRET || "",
  N8N_WEBHOOK_HEADER_NAME: process.env.N8N_WEBHOOK_HEADER_NAME || "x-api-key",
  N8N_VIDEO_WEBHOOK_URL: process.env.N8N_VIDEO_WEBHOOK_URL || "",
  N8N_VIDEO_TEST_WEBHOOK_URL: process.env.N8N_VIDEO_TEST_WEBHOOK_URL || "",
  RENDER_CONCURRENCY: Math.max(1, Number(process.env.RENDER_CONCURRENCY) || 1),
  PYTHON_PATH: process.env.PYTHON_PATH || "python",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  ffmpegPath,
  ffprobePath,
  dirs,
  SUPPORTED_VOICES,
  ASPECT_RATIO_DIMENSIONS,
};
