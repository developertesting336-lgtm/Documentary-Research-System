import axios from "axios";
import {
  classifyDocumentaryInput,
  generateJobId,
} from "../utils/inputClassifier";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const GENERATION_DEADLINE_MS = 600000;
const INITIAL_POLL_DELAY_MS = 3000;
const MAX_POLL_INTERVAL_MS = 12000;
const MAX_CONSECUTIVE_POLL_ERRORS = 3;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

const workflowClient = axios.create({
  baseURL: "/workflow",
  timeout: GENERATION_DEADLINE_MS,
  headers: {
    "Content-Type": "application/json",
  },
});

// Format seconds into MM:SS
function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Convert timestamps into seconds
function parseTimestamp(value) {
  if (typeof value === "number") return value;
  if (!value) return 0;

  const parts = String(value).trim().split(":").map(Number);
  if (parts.some((part) => !Number.isFinite(part))) return 0;

  return parts.reduce((total, part) => total * 60 + part, 0);
}

function isAbortError(error) {
  return (
    error?.name === "CanceledError" ||
    error?.name === "AbortError" ||
    error?.code === "ERR_CANCELED" ||
    axios.isCancel(error)
  );
}

function sleepWithAbort(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error("Generation cancelled."), { name: "AbortError" }));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(Object.assign(new Error("Generation cancelled."), { name: "AbortError" }));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function normalizeHttpError(error, context = "workflow") {
  if (isAbortError(error)) {
    return Object.assign(new Error("Generation cancelled."), {
      name: "AbortError",
      isCancelled: true,
    });
  }

  const status = error?.response?.status;
  const serverMessage =
    typeof error?.response?.data === "object"
      ? error.response.data?.message || error.response.data?.error || ""
      : "";

  if (error?.code === "ECONNABORTED") {
    return new Error(
      `The ${context} request timed out. Please retry.`
    );
  }

  if (error?.code === "ERR_NETWORK" || !error?.response && error?.request) {
    return new Error(
      "Cannot connect to the workflow server. Check your internet connection and verify the server is running."
    );
  }

  if (status === 400) {
    return new Error(
      serverMessage || "Invalid input. Enter a valid topic or public website URL."
    );
  }

  if (status === 401 || status === 403) {
    return new Error(
      serverMessage || "Workflow authentication failed. Check server API credentials."
    );
  }

  if (status === 402) {
    return new Error(
      serverMessage ||
        "Hosting or billing restriction (HTTP 402). Resolve your account limit before generating again."
    );
  }

  if (status === 404) {
    return new Error(
      serverMessage ||
        "Workflow endpoint not found (404). Verify the n8n job-start and job-status webhooks are active."
    );
  }

  if (status === 429) {
    return new Error(
      serverMessage || "Rate limit reached (HTTP 429). Please wait a moment and try again."
    );
  }

  if (status === 500) {
    return new Error(
      serverMessage || "The workflow encountered an internal error (HTTP 500). Check n8n Executions."
    );
  }

  if (status === 502) {
    return new Error(
      serverMessage || "Bad Gateway (HTTP 502): The proxy could not reach the upstream workflow."
    );
  }

  if (status === 503) {
    return new Error(
      serverMessage || "Service Unavailable (HTTP 503): The workflow or AI service is temporarily unavailable."
    );
  }

  if (status === 504) {
    return new Error(
      serverMessage || "Gateway Timeout (HTTP 504): The workflow took too long to respond."
    );
  }

  return new Error(
    serverMessage || error?.message || "Documentary generation failed."
  );
}

function formatWorkflowFailureMessage(rawMessage) {
  const msg = String(rawMessage || "").trim();
  if (!msg) return "Documentary generation failed.";
  if (/insufficient|not enough|no readable text|no sources|no evidence/i.test(msg)) {
    return `Insufficient research evidence: ${msg}`;
  }
  return msg;
}

function extractResearchSources(data, script) {
  const candidates = [
    data.research_sources,
    data.sources,
    data.references,
    data.source_links,
    data.research?.sources,
    data.research_data?.sources,
    data.scraped_data?.links,
    script?.sources,
    script?.references,
  ];

  const collected = [];
  const seen = new Set();

  for (const list of candidates) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === "string" && item.trim()) {
        const val = item.trim();
        if (seen.has(val)) continue;
        seen.add(val);
        collected.push({ title: val, url: /^https?:\/\//i.test(val) ? val : "" });
      } else if (item && typeof item === "object") {
        const href = String(item.url || item.href || item.link || "").trim();
        const title = String(item.title || item.name || item.text || href).trim();
        const key = href || title;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        collected.push({ title, url: href });
      }
    }
  }

  // Also include unique scene-level source references that look like URLs or titles
  if (Array.isArray(script?.scenes)) {
    for (const scene of script.scenes) {
      if (!Array.isArray(scene?.source_references)) continue;
      for (const ref of scene.source_references) {
        if (typeof ref === "string" && ref.trim()) {
          const val = ref.trim();
          if (/^https?:\/\//i.test(val) && !seen.has(val)) {
            seen.add(val);
            collected.push({ title: val, url: val });
          }
        } else if (ref && typeof ref === "object") {
          const href = String(ref.url || ref.href || "").trim();
          const title = String(ref.title || ref.text || href).trim();
          if (href && !seen.has(href)) {
            seen.add(href);
            collected.push({ title, url: href });
          }
        }
      }
    }
  }

  return collected;
}

// Convert n8n response into frontend format (supports both URL and topic)
export function transformWorkflowResponse(payload, inputInfo) {
  let data = Array.isArray(payload) ? payload[0] : payload;

  if (!data || typeof data !== "object") {
    throw new Error("Empty response received from the workflow.");
  }

  if (data.success === false) {
    throw new Error(formatWorkflowFailureMessage(data.message || data.error));
  }

  if (data.data?.script && !data.script) {
    data = data.data;
  }

  let script = data.script;

  if (typeof script === "string") {
    try {
      script = JSON.parse(script);
    } catch {
      throw new Error("Invalid script JSON received from the workflow.");
    }
  }

  if (!script && Array.isArray(data.scenes)) {
    script = data;
  }

  if (!script || !Array.isArray(script.scenes) || script.scenes.length === 0) {
    throw new Error(
      "Empty script received: no documentary scenes were returned by the workflow."
    );
  }

  const normalizedInput =
    typeof inputInfo === "string"
      ? classifyDocumentaryInput(inputInfo)
      : inputInfo || { kind: "topic", value: "", domain: "" };

  const isTopic =
    normalizedInput.kind === "topic" ||
    Boolean(!normalizedInput.value && data.topic);

  const topic =
    String(
      data.topic ||
        script.topic ||
        (isTopic ? normalizedInput.value : "")
    ).trim();

  const sourceUrl =
    String(
      data.website_url ||
        script.website_url ||
        (normalizedInput.kind === "url" ? normalizedInput.value : "")
    ).trim();

  let domain = "";
  if (sourceUrl) {
    try {
      domain = new URL(sourceUrl).hostname.replace(/^www\./i, "");
    } catch {
      domain = sourceUrl;
    }
  }

  const planned = data.video_plan?.scenes ?? script.video_plan?.scenes;
  const scenes = script.scenes.map((scene, index) => {
    const startSeconds = parseTimestamp(scene.start_time);
    const endSeconds = parseTimestamp(scene.end_time);

    const durationSeconds =
      Number(scene.duration_seconds) ||
      Math.max(0, endSeconds - startSeconds);

    const narration =
      scene.narration || scene.voiceover || scene.voice_over || "";

    if (typeof narration !== "string" || !narration.trim()) {
      throw new Error(`Narration missing in scene ${index + 1}.`);
    }

    const sceneNumber = scene.scene_number ?? scene.id ?? index + 1;
    const paired = Array.isArray(planned) && planned.find((row, i) =>
      String(row?.scene_number ?? row?.id ?? i+1) === String(sceneNumber));
    const extra = paired && (!paired.narration || String(paired.narration).trim() === narration.trim())
      ? paired : {};
    return {
      sceneNumber,
      visual_plan: scene.visual_plan ?? extra.visual_plan,
      shots: scene.shots ?? extra.shots,
      highlight_words: scene.highlight_words ?? scene.visual_plan?.highlight_words ?? extra.visual_plan?.highlight_words,
      visual_data: scene.visual_data,
      title: scene.section_title || scene.title || `Scene ${index + 1}`,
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
      cameraMovement: scene.camera_movement || "",
      audioCue: [scene.background_music || scene.bgm, scene.sound_effects || scene.sfx]
        .filter(Boolean)
        .join(" • "),
      backgroundMusic: scene.background_music || scene.bgm || "",
      soundEffects: scene.sound_effects || scene.sfx || "",
      onScreenText: scene.on_screen_text || "",
      transition: scene.transition || "",
      wordCount:
        Number(scene.word_count) || narration.trim().split(/\s+/).length,
      sourceReferences: scene.source_references || [],
    };
  });

  const totalSeconds =
    Number(data.duration_seconds) ||
    Number(script.duration_seconds) ||
    scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0);

  const totalWords =
    Number(data.total_words) ||
    Number(script.total_words) ||
    scenes.reduce((sum, scene) => sum + scene.wordCount, 0);

  const researchSources = extractResearchSources(data, script);
  const warnings = Array.isArray(data.warnings)
    ? data.warnings
    : Array.isArray(script.warnings)
      ? script.warnings
      : [];

  return {
    id: data.research_id || data.scraping_id || data.jobId || generateJobId(),
    inputType: sourceUrl && normalizedInput.kind === "url" ? "url" : "topic",
    topic,
    title: script.title || data.website_title || topic || domain || "Documentary",
    sourceUrl,
    domain,
    researchSources,
    summary: script.logline || script.summary || "",
    hook: script.hook || "",
    outro: script.outro || "",
    language: script.language || data.language || "English",
    generatedAt: data.generated_at || new Date().toISOString(),
    estimatedDuration: formatDuration(totalSeconds),
    durationSeconds: totalSeconds,
    wordCount: totalWords,
    totalScenes: scenes.length,
    method: sourceUrl && normalizedInput.kind === "url" ? "URL Research + Gemini" : "Topic Research + Gemini",
    status: data.status || data.script_status || "needs_review",
    validationPassed: data.validation_passed === true,
    needsRevision: data.needs_revision === true,
    fallbackUsed: data.fallback_used === true,
    publicationAllowed: data.publication_allowed === true,
    warnings,
    fullScript: data.output || "",
    narrationOnly:
      data.narration_only || scenes.map((scene) => scene.narration).join("\n\n"),
    scenes,
    rawResponse: data,
  };
}

function getStageFromResponse(payload) {
  if (!payload || typeof payload !== "object") return "";
  const raw =
    payload.stage ||
    payload.current_stage ||
    payload.message ||
    payload.progress_message ||
    "";
  return typeof raw === "string" && raw.trim() && raw.trim().toLowerCase() !== "pending"
    ? raw.trim()
    : "";
}

function isTransientPollError(error) {
  if (isAbortError(error)) return false;
  const status = error?.response?.status;
  if (!status) {
    return error?.code === "ERR_NETWORK" || error?.code === "ECONNABORTED";
  }
  return status === 429 || status === 502 || status === 503 || status === 504;
}

// Check scraping backend health
export async function checkBackendHealth() {
  const response = await apiClient.get("/health");
  return response.data;
}

/**
 * Generates a documentary script asynchronously using:
 *   1. POST /workflow/job-start  (never retried automatically)
 *   2. POST /workflow/job-status (polled with backoff: 3s -> 12s, deadline 600s)
 */
export async function generateDocumentary({ input, signal, onStatus } = {}) {
  const classified = classifyDocumentaryInput(input);
  const jobId = generateJobId();
  const startPayload =
    classified.kind === "url"
      ? { url: classified.value, jobId }
      : { topic: classified.value, jobId };

  onStatus?.({
    phase: "starting",
    jobId,
    inputType: classified.kind,
    stage: "",
  });

  // 1. Try async job-start first (falls back to /generate-script if local n8n only exposes the sync route)
  let startResponse;
  try {
    startResponse = await workflowClient.post("/job-start", startPayload, {
      signal,
      timeout: 60000,
    });
  } catch (error) {
    if (error?.response?.status === 404) {
      onStatus?.({
        phase: "starting",
        jobId,
        inputType: classified.kind,
        stage: "Running local documentary workflow (generate-script)...",
      });
      try {
        const syncResponse = await workflowClient.post(
          "/generate-script",
          startPayload,
          { signal, timeout: GENERATION_DEADLINE_MS }
        );
        return transformWorkflowResponse(syncResponse.data, classified);
      } catch (syncError) {
        throw normalizeHttpError(syncError, "generate-script");
      }
    }
    throw normalizeHttpError(error, "job-start");
  }

  const startData = Array.isArray(startResponse?.data)
    ? startResponse.data[0]
    : startResponse?.data;

  if (!startData || typeof startData !== "object") {
    throw new Error("Invalid JSON response received from job-start.");
  }

  if (startData.success === false) {
    throw new Error(
      formatWorkflowFailureMessage(startData.message || startData.error)
    );
  }

  // Handle rare immediate synchronous completion from job-start
  if (startData.status === "complete" && startData.result) {
    return transformWorkflowResponse(startData.result, classified);
  }
  if (startData.script && Array.isArray(startData.script?.scenes)) {
    return transformWorkflowResponse(startData, classified);
  }

  // 2. Poll job-status until complete, failed, cancelled, or 600s deadline
  const deadline = Date.now() + GENERATION_DEADLINE_MS;
  let pollIntervalMs = INITIAL_POLL_DELAY_MS;
  let consecutiveTransientErrors = 0;

  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();
    const waitMs = Math.min(pollIntervalMs, Math.max(0, remaining));
    if (waitMs > 0) {
      await sleepWithAbort(waitMs, signal);
    }

    if (signal?.aborted) {
      throw Object.assign(new Error("Generation cancelled."), {
        name: "AbortError",
        isCancelled: true,
      });
    }

    onStatus?.({
      phase: "polling",
      jobId,
      inputType: classified.kind,
      stage: "",
    });

    let statusResponse;
    try {
      statusResponse = await workflowClient.post(
        "/job-status",
        { jobId },
        { signal }
      );
      consecutiveTransientErrors = 0;
    } catch (error) {
      if (isAbortError(error)) {
        throw Object.assign(new Error("Generation cancelled."), {
          name: "AbortError",
          isCancelled: true,
        });
      }

      if (isTransientPollError(error)) {
        consecutiveTransientErrors += 1;
        if (consecutiveTransientErrors >= MAX_CONSECUTIVE_POLL_ERRORS) {
          throw normalizeHttpError(error, "job-status");
        }
        pollIntervalMs = Math.min(MAX_POLL_INTERVAL_MS, Math.round(pollIntervalMs * 1.4));
        continue;
      }

      throw normalizeHttpError(error, "job-status");
    }

    const statusData = Array.isArray(statusResponse?.data)
      ? statusResponse.data[0]
      : statusResponse?.data;

    if (!statusData || typeof statusData !== "object") {
      throw new Error("Invalid JSON response received while checking job status.");
    }

    const stage = getStageFromResponse(statusData);
    if (stage) {
      onStatus?.({
        phase: "polling",
        jobId,
        inputType: classified.kind,
        stage,
      });
    }

    if (statusData.status === "failed" || statusData.status === "error") {
      throw new Error(
        formatWorkflowFailureMessage(
          statusData.result?.message ||
            statusData.result?.error ||
            statusData.message ||
            statusData.error
        )
      );
    }

    if (statusData.success === false) {
      throw new Error(
        formatWorkflowFailureMessage(statusData.message || statusData.error)
      );
    }

    if (statusData.result && statusData.result.success === false) {
      throw new Error(
        formatWorkflowFailureMessage(
          statusData.result.message || statusData.result.error
        )
      );
    }

    if (statusData.status === "complete") {
      const resultPayload = statusData.result ?? statusData;
      return transformWorkflowResponse(resultPayload, classified);
    }

    // Gradually increase polling interval up to 12s
    pollIntervalMs = Math.min(
      MAX_POLL_INTERVAL_MS,
      Math.round(pollIntervalMs * 1.35)
    );
  }

  throw new Error(
    "Documentary generation timed out after 10 minutes. Check n8n Executions before retrying."
  );
}

// Backward-compatible wrapper
export async function generateScriptFromUrl(input, options = {}) {
  return generateDocumentary({ input, ...options });
}

// Fetch previously scraped records
export async function fetchScrapes(params = {}) {
  const response = await apiClient.get("/api/scrape", { params });
  return response.data;
}

// Start a 15-second Google Gemini AI documentary preview on the backend
export async function startVideoPreview({ title, prompt, narration, scenes }) {
  const endpoint = import.meta.env.DEV
    ? "/api/video/generate"
    : `${API_BASE_URL.replace(/\/$/, "")}/api/video/generate`;

  const response = await axios.post(
    endpoint,
    { title, prompt, narration, scenes },
    {
      timeout: 90000,
      headers: { "Content-Type": "application/json" },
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

// Start a full local Remotion MP4 render job (with free local voiceover)
export async function startLocalVideoRender(script, options = {}) {
  const endpoint = import.meta.env.DEV
    ? "/api/video/render"
    : `${API_BASE_URL.replace(/\/$/, "")}/api/video/render`;

  const response = await axios.post(
    endpoint,
    {
      title: script?.title || "Documentary",
      duration_seconds: Number(script?.durationSeconds) || 0,
      ...(options.videoSeed ? { video_seed: String(options.videoSeed) } : {}),
      scenes: (script?.scenes || []).map((scene, index) => ({
        scene_number: scene.sceneNumber || index + 1,
        section_title: scene.title || `Scene ${index + 1}`,
        duration_seconds: Number(scene.durationSeconds) || 10,
        narration: scene.narration || "",
        visual_plan: scene.visual_plan,
        shots: scene.shots,
        highlight_words: scene.highlight_words,
        visual_data: scene.visual_data,
        visual_suggestion: scene.visualDirection || "",
        camera_movement: scene.cameraMovement || "zoom in",
        background_music: scene.backgroundMusic || scene.audioCue || "",
        sound_effects: scene.soundEffects || "",
        on_screen_text: scene.onScreenText || "",
        transition: scene.transition || "fade",
      })),
    },
    {
      timeout: 30000,
      headers: { "Content-Type": "application/json" },
    }
  );
  return response.data;
}

// Poll local Remotion MP4 render job status
export async function getLocalVideoRenderStatus(jobId) {
  const endpoint = import.meta.env.DEV
    ? `/api/video/render/${encodeURIComponent(jobId)}`
    : `${API_BASE_URL.replace(/\/$/, "")}/api/video/render/${encodeURIComponent(jobId)}`;

  const response = await axios.get(endpoint, { timeout: 20000 });
  return response.data;
}

export function resolveBackendMediaUrl(relativeUrl) {
  if (!relativeUrl) return "";
  if (/^https?:\/\//i.test(relativeUrl)) return relativeUrl;
  if (import.meta.env.DEV && relativeUrl.startsWith("/api/video/")) {
    return relativeUrl;
  }
  return `${API_BASE_URL.replace(/\/$/, "")}${relativeUrl}`;
}

export { classifyDocumentaryInput, generateJobId };
export default apiClient;
