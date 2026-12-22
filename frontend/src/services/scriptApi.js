import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

const workflowClient = axios.create({
  baseURL: "/workflow",
  timeout: 200000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Format seconds into MM:SS
function formatDuration(totalSeconds) {
  const seconds = Math.max(
    0,
    Math.round(Number(totalSeconds) || 0)
  );

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}`;
}

// Convert timestamps into seconds
function parseTimestamp(value) {
  if (typeof value === "number") return value;

  if (!value) return 0;

  const parts = String(value)
    .trim()
    .split(":")
    .map(Number);

  if (parts.some((part) => !Number.isFinite(part))) {
    return 0;
  }

  return parts.reduce(
    (total, part) => total * 60 + part,
    0
  );
}

// Convert n8n response into frontend format
function transformWorkflowResponse(payload, requestedUrl) {
  let data = Array.isArray(payload)
    ? payload[0]
    : payload;

  if (!data || typeof data !== "object") {
    throw new Error("Empty response received from n8n.");
  }

  if (data.success === false) {
    throw new Error(
      data.message || data.error || "Workflow failed."
    );
  }

  if (data.data?.script && !data.script) {
    data = data.data;
  }

  let script = data.script;

  if (typeof script === "string") {
    try {
      script = JSON.parse(script);
    } catch {
      throw new Error("Invalid script JSON received.");
    }
  }

  if (!script && Array.isArray(data.scenes)) {
    script = data;
  }

  if (
    !script ||
    !Array.isArray(script.scenes) ||
    script.scenes.length === 0
  ) {
    throw new Error(
      "No documentary scenes received. Check Final Documentary Output in n8n."
    );
  }

  const sourceUrl =
    data.website_url ||
    script.website_url ||
    requestedUrl;

  let domain = "";

  try {
    domain = new URL(sourceUrl)
      .hostname.replace(/^www\./, "");
  } catch {
    domain = sourceUrl;
  }

  const scenes = script.scenes.map((scene, index) => {
    const startSeconds = parseTimestamp(
      scene.start_time
    );

    const endSeconds = parseTimestamp(
      scene.end_time
    );

    const durationSeconds =
      Number(scene.duration_seconds) ||
      Math.max(0, endSeconds - startSeconds);

    const narration =
      scene.narration ||
      scene.voiceover ||
      scene.voice_over ||
      "";

    if (
      typeof narration !== "string" ||
      !narration.trim()
    ) {
      throw new Error(
        `Narration missing in scene ${index + 1}.`
      );
    }

    return {
      sceneNumber: scene.scene_number || index + 1,

      title:
        scene.section_title ||
        scene.title ||
        `Scene ${index + 1}`,

      duration: formatDuration(durationSeconds),

      durationSeconds,

      startTime: scene.start_time || "",

      endTime: scene.end_time || "",

      narration,

      visualDirection:
        scene.visual_suggestion ||
        scene.visual_description ||
        scene.visuals ||
        scene.visual_prompt ||
        "",

      cameraMovement:
        scene.camera_movement || "",

      audioCue: [
        scene.background_music || scene.bgm,
        scene.sound_effects || scene.sfx,
      ]
        .filter(Boolean)
        .join(" • "),

      backgroundMusic:
        scene.background_music || scene.bgm || "",

      soundEffects:
        scene.sound_effects || scene.sfx || "",

      onScreenText:
        scene.on_screen_text || "",

      transition:
        scene.transition || "",

      wordCount:
        Number(scene.word_count) ||
        narration.trim().split(/\s+/).length,

      sourceReferences:
        scene.source_references || [],
    };
  });

  const totalSeconds =
    Number(data.duration_seconds) ||
    Number(script.duration_seconds) ||
    scenes.reduce(
      (sum, scene) => sum + scene.durationSeconds,
      0
    );

  const totalWords =
    Number(data.total_words) ||
    Number(script.total_words) ||
    scenes.reduce(
      (sum, scene) => sum + scene.wordCount,
      0
    );

  return {
    id:
      data.research_id ||
      data.scraping_id ||
      null,

    title:
      script.title ||
      data.website_title ||
      domain,

    sourceUrl,

    domain,

    summary:
      script.logline ||
      script.summary ||
      "",

    hook: script.hook || "",

    outro: script.outro || "",

    language:
      script.language ||
      data.language ||
      "English",

    generatedAt:
      data.generated_at ||
      new Date().toISOString(),

    estimatedDuration:
      formatDuration(totalSeconds),

    durationSeconds: totalSeconds,

    wordCount: totalWords,

    totalScenes: scenes.length,

    method: "n8n + Gemini",

    status:
      data.status ||
      data.script_status ||
      "needs_review",

    validationPassed:
      data.validation_passed === true,

    needsRevision:
      data.needs_revision === true,

    fallbackUsed:
      data.fallback_used === true,

    publicationAllowed:
      data.publication_allowed === true,

    warnings: data.warnings || [],

    fullScript: data.output || "",

    narrationOnly:
      data.narration_only ||
      scenes
        .map((scene) => scene.narration)
        .join("\n\n"),

    scenes,

    rawResponse: data,
  };
}

// Check scraping backend health
export async function checkBackendHealth() {
  const response = await apiClient.get("/health");

  return response.data;
}

// Generate documentary through n8n
export async function generateScriptFromUrl(url) {
  if (!url || !url.trim()) {
    throw new Error("Website URL is required.");
  }

  let websiteUrl;

  try {
    const input = url.trim();

    websiteUrl = new URL(
      /^https?:\/\//i.test(input)
        ? input
        : `https://${input}`
    );

    if (
      websiteUrl.protocol !== "https:" ||
      !websiteUrl.hostname.includes(".") ||
      websiteUrl.username ||
      websiteUrl.password
    ) {
      throw new Error();
    }
  } catch {
    throw new Error("Enter a valid HTTPS website URL.");
  }

  try {
    const response = await workflowClient.post(
      "/generate-script",
      {
        url: websiteUrl.href,
      }
    );

    return transformWorkflowResponse(
      response.data,
      websiteUrl.href
    );
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      throw new Error(
        "Script generation timed out. Check n8n executions before retrying."
      );
    }

    if (error.response?.status === 401) {
      throw new Error(
        "Workflow API authentication failed."
      );
    }

    if (error.response?.status === 403) {
      throw new Error(
        "Access denied. Check workflow credentials."
      );
    }

    if (error.response?.status === 429) {
      throw new Error(
        "Request limit reached. Please try again later."
      );
    }

    if (error.response?.status === 503) {
      throw new Error(
        "AI service temporarily unavailable."
      );
    }

    if (error.code === "ERR_NETWORK") {
      throw new Error(
        "Cannot connect to the workflow server."
      );
    }

    throw new Error(
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Documentary generation failed."
    );
  }
}

// Fetch previously scraped records
export async function fetchScrapes(params = {}) {
  const response = await apiClient.get(
    "/api/scrape",
    { params }
  );

  return response.data;
}

// Start a 15-second Google Gemini AI documentary preview on the backend
export async function startVideoPreview({ title, prompt, narration, scenes }) {
  const endpoint = import.meta.env.DEV
    ? "/api/video/generate"
    : `${API_BASE_URL.replace(/\/$/, "")}/api/video/generate`;

  const response = await axios.post(
    endpoint,
    {
      title,
      prompt,
      narration,
      scenes,
    },
    {
      timeout: 90000,
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  return response.data;
}

// Poll Google Veo video generation status on the backend
export async function checkVideoPreviewStatus(operationName) {
  const response = await apiClient.get("/api/video/status", {
    params: { operationName },
  });
  return response.data;
}

export function resolveBackendMediaUrl(relativeUrl) {
  if (!relativeUrl) return "";
  if (/^https?:\/\//i.test(relativeUrl)) return relativeUrl;
  return `${API_BASE_URL.replace(/\/$/, "")}${relativeUrl}`;
}

export default apiClient;