const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const AUDIO_DIR = path.resolve(__dirname, "..", "public", "audio");
const EDGE_TTS_SCRIPT = path.resolve(
  __dirname,
  "..",
  "..",
  "video-renderer",
  "python",
  "generate_voice.py"
);

// Smooth natural neural female voices (auto-picks Hindi if Devanagari text is detected)
const ENGLISH_FEMALE_VOICE =
  process.env.EDGE_TTS_VOICE || "en-IN-NeerjaNeural";
const HINDI_FEMALE_VOICE =
  process.env.EDGE_TTS_HINDI_VOICE || "hi-IN-SwaraNeural";
const SPEECH_RATE = process.env.EDGE_TTS_RATE || "-2%";

function isHindiText(text) {
  return /[\u0900-\u097F]/.test(String(text || ""));
}

function normalizeNarration(text) {
  if (!isHindiText(text)) {
    const decades = ["", "tens", "twenties", "thirties", "forties", "fifties", "sixties", "seventies", "eighties", "nineties"];
    text = String(text || "").replace(/\b(18|19|20)([1-9])0s\b/gi, (_, century, decade) =>
      ({18: "eighteen", 19: "nineteen", 20: "twenty"})[century] + " " + decades[decade]);
  }
  return String(text || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/([,;:!?])\s*[,;:!?]+/g, "$1")
    .trim();
}

function getFfprobePath() {
  try {
    return require("@ffprobe-installer/ffprobe").path;
  } catch {
    return null;
  }
}

function getFfmpegPath() {
  try {
    return require("ffmpeg-static");
  } catch {
    // Try sibling video-renderer's ffmpeg-static if present
    try {
      return require(path.resolve(
        __dirname,
        "..",
        "..",
        "video-renderer",
        "node_modules",
        "ffmpeg-static"
      ));
    } catch {
      return null;
    }
  }
}

/**
 * Normalizes audio loudness to broadcast documentary standard (-16 LUFS,
 * -1.5 dBTP) using FFmpeg EBU R128 loudnorm filter. Graceful no-op if ffmpeg
 * is unavailable.
 */
function normalizeAudioLoudness(filePath) {
  const ffmpegPath = getFfmpegPath();
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) return false;
  const tmpPath = `${filePath}.norm.mp3`;
  try {
    execFileSync(
      ffmpegPath,
      [
        "-y",
        "-i",
        filePath,
        "-af",
        "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar",
        "44100",
        "-b:a",
        "128k",
        tmpPath,
      ],
      { stdio: "ignore", timeout: 30000 }
    );
    if (fs.existsSync(tmpPath) && fs.statSync(tmpPath).size > 500) {
      fs.renameSync(tmpPath, filePath);
      return true;
    }
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
  }
  return false;
}

function getAudioDurationSeconds(filePath) {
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
          filePath,
        ],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      ).trim();
      const parsed = Number(out);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } catch {
      // Fallback below
    }
  }

  // Fallback: estimate duration from PCM byte rate inside WAV header
  try {
    const buf = fs.readFileSync(filePath);
    if (buf.length > 44 && filePath.toLowerCase().endsWith(".wav")) {
      const byteRate = buf.readUInt32LE(28);
      if (byteRate > 0) return (buf.length - 44) / byteRate;
    }
  } catch {
    // ignore
  }
  return 0;
}

/**
 * Generates a smooth neural female voiceover via Python Edge TTS (MP3),
 * falling back to Windows System.Speech Female voice (WAV) if offline.
 */
function generateLocalVoiceoverForScene(scene, index, runId) {
  const narration = normalizeNarration(scene?.narration);
  if (!narration) return null;

  if (!fs.existsSync(AUDIO_DIR)) {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
  }

  const num = runId ? runId + "-" + (index + 1) : index + 1;
  const voice =
    scene.voice ||
    (isHindiText(narration) ? HINDI_FEMALE_VOICE : ENGLISH_FEMALE_VOICE);

  // 1. Primary: Smooth neural female Edge TTS (MP3) + exact WordBoundary timings
  if (fs.existsSync(EDGE_TTS_SCRIPT)) {
    const mp3Name = `scene-${num}.mp3`;
    const mp3Path = path.join(AUDIO_DIR, mp3Name);
    const subPath = path.join(AUDIO_DIR, `scene-${num}.words.json`);

    try {
      execFileSync(
        "python",
        [
          EDGE_TTS_SCRIPT,
          "--text",
          narration,
          "--voice",
          voice,
          "--rate",
          SPEECH_RATE,
          "--output",
          mp3Path,
          "--subtitles",
          subPath,
        ],
        {
          stdio: "pipe",
          timeout: 60000,
          env: {
            ...process.env,
            PYTHONIOENCODING: "utf-8",
          },
        }
      );

      if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 500) {
        const normalized = normalizeAudioLoudness(mp3Path);
        let wordTimings = [];
        try {
          if (fs.existsSync(subPath)) {
            const parsed = JSON.parse(fs.readFileSync(subPath, "utf8"));
            if (Array.isArray(parsed)) wordTimings = parsed;
            fs.unlinkSync(subPath);
          }
        } catch {
          // ignore subtitle parse error
        }

        return {
          filename: mp3Name,
          outputPath: mp3Path,
          durationSeconds: getAudioDurationSeconds(mp3Path),
          wordTimings,
          loudnessNormalized: normalized,
          engine: "edge-tts",
          voice,
        };
      }
    } catch (err) {
      console.warn(
        `[voiceover] Edge TTS failed for scene ${num} (${err.message}). Falling back to Windows female voice.`
      );
    }
  }

  // 2. Fallback: Windows built-in System.Speech Female voice (WAV)
  const wavName = `scene-${num}.wav`;
  const wavPath = path.join(AUDIO_DIR, wavName);
  const safeText = narration.replace(/'/g, "''");
  const safeOut = wavPath.replace(/'/g, "''");

  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try { $synth.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female) } catch {}
$synth.Rate = -1
$synth.Volume = 100
$synth.SetOutputToWaveFile('${safeOut}')
$synth.Speak('${safeText}')
$synth.Dispose()
`;

  execFileSync("powershell.exe", ["-NoProfile", "-Command", psScript], {
    stdio: "pipe",
  });

  return {
    filename: wavName,
    outputPath: wavPath,
    durationSeconds: getAudioDurationSeconds(wavPath),
    engine: "system-speech",
    voice: "female",
  };
}

/**
 * Removes previously generated scene-*.mp3 / scene-*.wav files so old
 * narration never leaks into a newly rendered documentary.
 */
function clearGeneratedVoiceovers() {
  if (!fs.existsSync(AUDIO_DIR)) return;
  for (const file of fs.readdirSync(AUDIO_DIR)) {
    if (/^scene-\d+\.(wav|mp3|words\.json)$/i.test(file)) {
      try {
        fs.unlinkSync(path.join(AUDIO_DIR, file));
      } catch {
        // ignore locked file
      }
    }
  }
}

module.exports = {
  normalizeNarration,
  generateLocalVoiceoverForScene,
  clearGeneratedVoiceovers,
  getAudioDurationSeconds,
  getWavDurationSeconds: getAudioDurationSeconds,
};
