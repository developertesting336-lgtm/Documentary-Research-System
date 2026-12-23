const axios = require("axios");

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const PREVIEW_DURATION_SECONDS = 15;
const TTS_MODEL = process.env.GOOGLE_TTS_MODEL || "gemini-2.5-flash-preview-tts";
const IMAGE_MODEL = process.env.GOOGLE_IMAGE_MODEL || "gemini-2.5-flash-image";
const DEFAULT_VOICE = process.env.GOOGLE_TTS_VOICE || "Charon";

function getApiKey() {
  const key = (
    process.env.GOOGLE_VIDEO_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VIDEO_API_KEY ||
    ""
  ).trim();

  if (!key) {
    const err = new Error(
      "Missing GOOGLE_VIDEO_API_KEY in backend environment variables."
    );
    err.status = 503;
    throw err;
  }

  return key;
}

/**
 * Wraps raw 16-bit signed PCM audio into a standard WAV container so browsers play it natively.
 */
function pcm16ToWavBuffer(pcmBuffer, sampleRate = 24000, numChannels = 1) {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function trimNarrationForPreview(text, maxWords = 38) {
  const cleaned = String(text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  const words = cleaned.split(" ");
  if (words.length <= maxWords) return cleaned;
  return words.slice(0, maxWords).join(" ").replace(/[,;:\s]+$/, "") + ".";
}

const TTS_MODELS = [
  process.env.GOOGLE_TTS_MODEL || "gemini-2.5-flash-preview-tts",
  "gemini-3.1-flash-tts-preview",
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
  "gemini-2.5-pro-preview-tts",
].filter((model, index, arr) => Boolean(model) && arr.indexOf(model) === index);

async function generateVoiceoverWav(apiKey, narrationText) {
  let lastError = null;

  for (const modelName of TTS_MODELS) {
    const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelName)}:generateContent`;

    try {
      const response = await axios.post(
        endpoint,
        {
          contents: [
            {
              parts: [
                {
                  text: `Read this documentary opening narration in a calm, cinematic, authoritative narrator tone:\n\n${narrationText}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: DEFAULT_VOICE,
                },
              },
            },
          },
        },
        {
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          timeout: 45000,
        }
      );

      const parts = response.data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (!audioPart) {
        lastError = new Error(`${modelName} returned no audio data.`);
        continue;
      }

      const mime = audioPart.inlineData.mimeType || "audio/L16;rate=24000";
      const rateMatch = /rate=(\d+)/i.exec(mime);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;

      const pcmBuffer = Buffer.from(audioPart.inlineData.data, "base64");
      const wavBuffer = pcm16ToWavBuffer(pcmBuffer, sampleRate, 1);

      return {
        audioUrl: `data:audio/wav;base64,${wavBuffer.toString("base64")}`,
        ttsModel: modelName,
      };
    } catch (error) {
      lastError = error;
      const status = error.response?.status;
      // Try next TTS model on quota/rate-limit or model-not-found errors
      if (status === 429 || status === 404 || status === 503) {
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error("All Gemini TTS models are currently unavailable.");
}

async function tryGenerateSceneImage(apiKey, prompt) {
  const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(IMAGE_MODEL)}:generateContent`;

  const response = await axios.post(
    endpoint,
    {
      contents: [
        {
          parts: [
            {
              text: `Cinematic 16:9 documentary film still, moody volumetric lighting, ultra-detailed, photorealistic, NO text, NO logos: ${String(prompt).slice(0, 400)}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
      },
    },
    {
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      timeout: 25000,
    }
  );

  const parts = response.data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p?.inlineData?.data);
  if (!imagePart) return null;

  const mime = imagePart.inlineData.mimeType || "image/png";
  return `data:${mime};base64,${imagePart.inlineData.data}`;
}

/**
 * Generates a real 15-second cinematic documentary preview using Google Gemini API:
 * - Real AI voiceover narration via Gemini TTS (works on free tier)
 * - Optional AI scene image via Gemini Image (used automatically when quota allows)
 */
async function startVideoGeneration({
  title = "Documentary Preview",
  prompt = "",
  narration = "",
  scenes = [],
}) {
  const apiKey = getApiKey();

  const rawNarration =
    narration ||
    (Array.isArray(scenes) ? scenes[0]?.narration : "") ||
    prompt ||
    title;

  const previewNarration = trimNarrationForPreview(rawNarration, 38);
  const visualPrompt =
    (Array.isArray(scenes) ? scenes[0]?.visualDirection : "") ||
    prompt ||
    title;

  const [audioResult, imageResult] = await Promise.allSettled([
    generateVoiceoverWav(apiKey, previewNarration),
    tryGenerateSceneImage(apiKey, `${title}. ${visualPrompt}`),
  ]);

  const audioResultValue =
    audioResult.status === "fulfilled" ? audioResult.value : null;
  const audioUrl = audioResultValue?.audioUrl || null;
  const usedTtsModel = audioResultValue?.ttsModel || TTS_MODEL;
  const generatedImage =
    imageResult.status === "fulfilled" ? imageResult.value : null;

  const isQuotaError = audioResult.reason?.response?.status === 429;

  // If Google TTS hit Free Tier daily quota across all models, return a graceful
  // browser-narrated cinematic preview instead of failing with a 429 error.
  if (!audioUrl && !generatedImage && !isQuotaError) {
    const errMessage =
      audioResult.reason?.response?.data?.error?.message ||
      audioResult.reason?.message ||
      "Google Gemini API failed to generate preview assets.";
    const err = new Error(errMessage);
    err.status = audioResult.reason?.response?.status || 502;
    throw err;
  }

  const previewScenes =
    Array.isArray(scenes) && scenes.length > 0
      ? [
          {
            sceneNumber: scenes[0].sceneNumber || 1,
            title: scenes[0].title || title,
            narration: previewNarration,
            visualDirection: scenes[0].visualDirection || visualPrompt,
          },
        ]
      : [
          {
            sceneNumber: 1,
            title,
            narration: previewNarration,
            visualDirection: visualPrompt,
          },
        ];

  return {
    ok: true,
    status: "completed",
    mode: "gemini-cinematic",
    model: {
      tts: audioUrl ? usedTtsModel : "browser-speech-fallback",
      image: generatedImage ? IMAGE_MODEL : null,
    },
    voiceName: audioUrl ? DEFAULT_VOICE : "Browser Voice",
    previewDurationSeconds: PREVIEW_DURATION_SECONDS,
    title,
    previewNarration,
    audioUrl,
    images: generatedImage ? [generatedImage] : [],
    scenes: previewScenes,
    imageNotice: generatedImage
      ? null
      : audioUrl
        ? "Generated with live AI voiceover + animated cinema visuals."
        : "Using instant voiceover preview while daily cloud quota resets.",
  };
}

/**
 * Legacy status endpoint retained for Veo operation compatibility.
 */
async function getVideoOperationStatus(operationName) {
  const apiKey = getApiKey();
  const cleanOp = String(operationName || "").trim();

  if (!cleanOp || !cleanOp.startsWith("models/")) {
    const err = new Error("Valid operationName is required.");
    err.status = 400;
    throw err;
  }

  const response = await axios.get(`${GEMINI_API_BASE}/${cleanOp}`, {
    headers: { "x-goog-api-key": apiKey },
    timeout: 30000,
  });

  const data = response.data || {};
  const done = data.done === true;
  const firstVideoUri =
    data.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri ||
    null;

  return {
    ok: true,
    done,
    status: data.error ? "failed" : done ? "completed" : "processing",
    previewDurationSeconds: PREVIEW_DURATION_SECONDS,
    videoUrl: firstVideoUri
      ? `/api/video/download?uri=${encodeURIComponent(firstVideoUri)}`
      : null,
    error: data.error?.message || null,
  };
}

async function proxyVideoDownload(uri, res) {
  const apiKey = getApiKey();
  const cleanUri = String(uri || "").trim();

  if (!cleanUri.startsWith(GEMINI_API_BASE)) {
    const err = new Error("Invalid video URI.");
    err.status = 400;
    throw err;
  }

  const response = await axios.get(cleanUri, {
    headers: { "x-goog-api-key": apiKey },
    responseType: "stream",
    timeout: 60000,
  });

  res.setHeader(
    "Content-Type",
    response.headers["content-type"] || "video/mp4"
  );
  res.setHeader("Cache-Control", "private, max-age=300");
  response.data.pipe(res);
}

module.exports = {
  startVideoGeneration,
  getVideoOperationStatus,
  proxyVideoDownload,
  PREVIEW_DURATION_SECONDS,
};
