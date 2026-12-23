const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const AUDIO_DIR = path.resolve(__dirname, "..", "public", "audio");

function getFfprobePath() {
  try {
    return require("@ffprobe-installer/ffprobe").path;
  } catch {
    return null;
  }
}

function getWavDurationSeconds(wavPath) {
  const ffprobePath = getFfprobePath();
  if (ffprobePath && fs.existsSync(ffprobePath)) {
    try {
      const out = execFileSync(
        ffprobePath,
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "default=noprint_wrappers=1:nokey=1",
          wavPath,
        ],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      ).trim();
      const parsed = Number(out);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } catch {
      // Fallback to header estimate below
    }
  }

  // Fallback: estimate duration from PCM byte rate inside WAV header
  try {
    const buf = fs.readFileSync(wavPath);
    if (buf.length > 44) {
      const byteRate = buf.readUInt32LE(28);
      if (byteRate > 0) return (buf.length - 44) / byteRate;
    }
  } catch {
    // ignore
  }
  return 0;
}

/**
 * Generates a free local WAV voiceover for a scene using Windows built-in
 * System.Speech synthesizer (zero API keys, zero quota limits).
 */
function generateLocalVoiceoverForScene(scene, index) {
  const narration = String(scene?.narration || "").replace(/\s+/g, " ").trim();
  if (!narration) return null;

  if (!fs.existsSync(AUDIO_DIR)) {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
  }

  const num = scene.scene_number || index + 1;
  const filename = `scene-${num}.wav`;
  const outputPath = path.join(AUDIO_DIR, filename);

  // Escape single quotes for PowerShell single-quoted literals
  const safeText = narration.replace(/'/g, "''");
  const safeOut = outputPath.replace(/'/g, "''");

  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = -1
$synth.Volume = 100
$synth.SetOutputToWaveFile('${safeOut}')
$synth.Speak('${safeText}')
$synth.Dispose()
`;

  execFileSync("powershell.exe", ["-NoProfile", "-Command", psScript], {
    stdio: "pipe",
  });

  const durationSeconds = getWavDurationSeconds(outputPath);

  return {
    filename,
    outputPath,
    durationSeconds,
  };
}

/**
 * Removes previously generated scene-*.wav files so old narration never leaks
 * into a newly rendered documentary.
 */
function clearGeneratedVoiceovers() {
  if (!fs.existsSync(AUDIO_DIR)) return;
  for (const file of fs.readdirSync(AUDIO_DIR)) {
    if (/^scene-\d+\.wav$/i.test(file)) {
      try {
        fs.unlinkSync(path.join(AUDIO_DIR, file));
      } catch {
        // ignore locked file
      }
    }
  }
}

module.exports = {
  generateLocalVoiceoverForScene,
  clearGeneratedVoiceovers,
  getWavDurationSeconds,
};
