const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const config = require("../config/env");
const logger = require("../utils/logger");
const { getAudioDuration } = require("./ffmpeg.service");

const execFileAsync = promisify(execFile);
const GENERATE_SCRIPT = path.join(config.SERVICE_ROOT, "python", "generate_voice.py");

function buildCacheKey(text, voice, rate) {
  return crypto
    .createHash("sha256")
    .update(`${voice}|${rate}|${text.trim()}`)
    .digest("hex")
    .slice(0, 16);
}

/**
 * Generates scene audio via Python edge-tts using safe subprocess args (no shell interpolation).
 */
async function runEdgeTts({ text, voice, rate, outputPath, subtitlePath }) {
  const args = [
    GENERATE_SCRIPT,
    "--text",
    text,
    "--voice",
    voice,
    "--rate",
    rate,
    "--output",
    outputPath,
    "--subtitles",
    subtitlePath,
  ];

  await execFileAsync(config.PYTHON_PATH, args, {
    timeout: 90000,
    maxBuffer: 1024 * 1024 * 4,
    env: {
      ...process.env,
      PYTHONIOENCODING: "utf-8",
    },
  });
}

/**
 * Optional local Windows System.Speech WAV fallback if Edge TTS is offline/rate-limited.
 */
async function runLocalWindowsTts({ text, outputWavPath }) {
  if (process.platform !== "win32") {
    throw new Error("Local System.Speech fallback is only available on Windows.");
  }

  const safeText = text.replace(/'/g, "''");
  const safeOut = outputWavPath.replace(/'/g, "''");
  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = -1
$synth.Volume = 100
$synth.SetOutputToWaveFile('${safeOut}')
$synth.Speak('${safeText}')
$synth.Dispose()
`;

  await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-Command", psScript],
    { timeout: 60000 }
  );
}

/**
 * Synthesizes narration MP3 for one scene with caching, retries, FFprobe validation,
 * and automatic local fallback. Never truncates narration.
 */
async function generateSceneVoiceover({
  jobId,
  sceneNumber,
  narration,
  voice = "en-IN-NeerjaNeural",
  rate = "+0%",
  provider = "edge-tts",
}) {
  const text = String(narration || "").replace(/\s+/g, " ").trim();
  if (!text) {
    throw new Error(`Scene ${sceneNumber} narration is empty.`);
  }

  const chosenVoice = config.SUPPORTED_VOICES[voice]
    ? voice
    : "en-IN-NeerjaNeural";

  const cacheKey = buildCacheKey(text, chosenVoice, rate);
  const jobAudioDir = path.join(config.dirs.audio, jobId);
  const cacheDir = path.join(config.dirs.audio, "_cache");
  fs.mkdirSync(jobAudioDir, { recursive: true });
  fs.mkdirSync(cacheDir, { recursive: true });

  const cachedMp3 = path.join(cacheDir, `${cacheKey}.mp3`);
  const cachedSub = path.join(cacheDir, `${cacheKey}.json`);
  const sceneMp3 = path.join(jobAudioDir, `scene-${sceneNumber}.mp3`);
  const sceneSub = path.join(jobAudioDir, `scene-${sceneNumber}.sub.json`);

  // Serve from cache if already generated and valid
  if (fs.existsSync(cachedMp3) && fs.statSync(cachedMp3).size > 1000) {
    fs.copyFileSync(cachedMp3, sceneMp3);
    if (fs.existsSync(cachedSub)) fs.copyFileSync(cachedSub, sceneSub);
    const duration = await getAudioDuration(sceneMp3);
    const wordTimings = fs.existsSync(sceneSub)
      ? JSON.parse(fs.readFileSync(sceneSub, "utf8"))
      : [];
    return {
      audioPath: sceneMp3,
      subtitlePath: sceneSub,
      audioDuration: duration,
      wordTimings,
      voice: chosenVoice,
      provider: "edge-tts-cache",
    };
  }

  // Try Edge TTS up to 2 attempts
  if (provider === "edge-tts") {
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        await runEdgeTts({
          text,
          voice: chosenVoice,
          rate,
          outputPath: sceneMp3,
          subtitlePath: sceneSub,
        });

        if (!fs.existsSync(sceneMp3) || fs.statSync(sceneMp3).size < 500) {
          throw new Error("Generated Edge TTS MP3 file is empty.");
        }

        const duration = await getAudioDuration(sceneMp3);
        fs.copyFileSync(sceneMp3, cachedMp3);
        if (fs.existsSync(sceneSub)) fs.copyFileSync(sceneSub, cachedSub);

        const wordTimings = fs.existsSync(sceneSub)
          ? JSON.parse(fs.readFileSync(sceneSub, "utf8"))
          : [];

        return {
          audioPath: sceneMp3,
          subtitlePath: sceneSub,
          audioDuration: duration,
          wordTimings,
          voice: chosenVoice,
          provider: "edge-tts",
        };
      } catch (err) {
        lastError = err;
        logger.warn("Edge TTS attempt failed", {
          jobId,
          sceneNumber,
          attempt,
          error: err.message,
        });
      }
    }

    logger.warn("Falling back to local Windows TTS after Edge TTS failures", {
      jobId,
      sceneNumber,
      error: lastError?.message,
    });
  }

  // Local Windows TTS fallback
  const sceneWav = path.join(jobAudioDir, `scene-${sceneNumber}.wav`);
  await runLocalWindowsTts({ text, outputWavPath: sceneWav });
  const duration = await getAudioDuration(sceneWav);

  return {
    audioPath: sceneWav,
    subtitlePath: null,
    audioDuration: duration,
    wordTimings: [],
    voice: "local-system-speech",
    provider: "local-tts",
  };
}

module.exports = {
  generateSceneVoiceover,
};
