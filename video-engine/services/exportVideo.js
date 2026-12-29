const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");

function verifyVideo(file) {
  let probe = "ffprobe";
  try {
    const binary = require("@ffprobe-installer/ffprobe").path;
    fs.accessSync(binary, fs.constants.X_OK);
    probe = binary;
  } catch { /* use system binary */ }
  const result = JSON.parse(execFileSync(probe, [
    "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,duration",
    "-of", "json", file,
  ], { encoding: "utf8", timeout: 30000, stdio: "pipe" }));
  const stream = result.streams?.[0];
  if (stream?.codec_name !== "h264" || !(Number(stream.duration) > 0)) {
    throw new Error("Missing or empty H.264 video stream");
  }
}

async function exportVideo(output, history, identity, render) {
  if (!identity.similarityCheck?.accepted) throw new Error("Rejected visual identity");
  const tmp = output + "." + randomUUID() + ".mp4";
  const lock = output + ".lock";
  const fd = fs.openSync(lock, "wx");
  try {
    await render(tmp);
    verifyVideo(tmp);
    const backup = tmp + ".previous";
    const replace = fs.existsSync(output);
    if (replace) {
      if (!fs.lstatSync(output).isFile()) throw new Error("Expected a regular output file");
      fs.renameSync(output, backup);
    }
    try {
      fs.renameSync(tmp, output);
      await history.commit({
        videoId: identity.videoId,
        styleId: identity.visualStyle.id,
        paletteId: identity.palette.id,
        introStyle: identity.introStyle,
        fingerprint: identity.fingerprint,
        maxSimilarity: identity.similarityCheck.maxSimilarity,
      });
    } catch (error) {
      fs.rmSync(output, { force: true });
      if (replace) fs.renameSync(backup, output);
      throw error;
    }
    if (replace) fs.rmSync(backup);
  } finally {
    fs.closeSync(fd);
    fs.rmSync(lock, { force: true });
    fs.rmSync(tmp, { force: true });
  }
}

module.exports = { exportVideo };
