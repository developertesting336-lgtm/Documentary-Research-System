const fs = require("node:fs");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const config = require("../config/env");

const execFileAsync = promisify(execFile);

/**
 * Probes a media file using FFprobe and returns parsed JSON streams & format info.
 */
async function probeMedia(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Media file not found: ${filePath}`);
  }
  const { stdout } = await execFileAsync(
    config.ffprobePath,
    [
      "-v",
      "error",
      "-print_format",
      "json",
      "-show_format",
      "-show_streams",
      filePath,
    ],
    { timeout: 30000 }
  );
  return JSON.parse(stdout);
}

/**
 * Returns exact media duration in seconds using FFprobe.
 */
async function getAudioDuration(filePath) {
  const info = await probeMedia(filePath);
  const raw = Number(info?.format?.duration);
  if (!Number.isFinite(raw) || raw <= 0) {
    throw new Error(`Invalid audio duration for ${filePath}`);
  }
  return raw;
}

/**
 * Validates that the exported MP4 contains valid video & audio streams.
 */
async function validateFinalVideo(mp4Path) {
  const info = await probeMedia(mp4Path);
  const streams = Array.isArray(info?.streams) ? info.streams : [];
  const videoStream = streams.find((s) => s.codec_type === "video");
  const audioStream = streams.find((s) => s.codec_type === "audio");

  return {
    valid: Boolean(videoStream),
    hasVideo: Boolean(videoStream),
    hasAudio: Boolean(audioStream),
    codecVideo: videoStream?.codec_name || null,
    codecAudio: audioStream?.codec_name || null,
    width: videoStream?.width || 0,
    height: videoStream?.height || 0,
    fps: videoStream?.r_frame_rate || null,
    durationSeconds: Number(info?.format?.duration) || 0,
    sizeBytes: Number(info?.format?.size) || 0,
    bitRate: Number(info?.format?.bit_rate) || 0,
  };
}

/**
 * Applies web-optimized MP4 faststart flag and optional audio loudness normalization.
 */
async function optimizeMp4FastStart(inputPath, outputPath) {
  await execFileAsync(
    config.ffmpegPath,
    [
      "-y",
      "-i",
      inputPath,
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      outputPath,
    ],
    { timeout: 120000 }
  );
  return outputPath;
}

/**
 * Generates a clean JPEG thumbnail from the MP4 video.
 */
async function generateThumbnail(mp4Path, outputJpgPath, atSeconds = 2) {
  await execFileAsync(
    config.ffmpegPath,
    [
      "-y",
      "-ss",
      String(atSeconds),
      "-i",
      mp4Path,
      "-frames:v",
      "1",
      "-q:v",
      "2",
      outputJpgPath,
    ],
    { timeout: 30000 }
  );
  return outputJpgPath;
}

module.exports = {
  probeMedia,
  getAudioDuration,
  validateFinalVideo,
  optimizeMp4FastStart,
  generateThumbnail,
};
