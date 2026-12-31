const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");

const VIDEO_ENGINE_DIR = path.resolve(__dirname, "..", "..", "..", "video-engine");
const INPUT_DIR = path.join(VIDEO_ENGINE_DIR, "input");
const OUTPUT_DIR = path.join(VIDEO_ENGINE_DIR, "output");
const TEMP_DIR = path.join(VIDEO_ENGINE_DIR, ".tmp");

const jobs = new Map();

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function normalizeScriptPayload(payload = {}) {
  // Support both script.scenes and video_plan.scenes
  const scenes =
    Array.isArray(payload.scenes) && payload.scenes.length > 0
      ? payload.scenes
      : Array.isArray(payload.video_plan?.scenes) && payload.video_plan.scenes.length > 0
        ? payload.video_plan.scenes
        : Array.isArray(payload.script?.scenes) && payload.script.scenes.length > 0
          ? payload.script.scenes
          : [];
  if (scenes.length === 0) {
    const err = new Error("Script must include at least one scene to render a video.");
    err.status = 400;
    throw err;
  }

  const normalizedScenes = scenes.map((scene, index) => ({
    scene_number: scene.scene_number || scene.sceneNumber || index + 1,
    section_title:
      scene.section_title || scene.title || `Scene ${index + 1}`,
    duration_seconds:
      Number(scene.duration_seconds || scene.durationSeconds) || 10,
    narration: String(scene.narration || "").trim(),
    visual_suggestion:
      scene.visual_suggestion || scene.visualDirection || "",
    camera_movement: scene.camera_movement || scene.cameraMovement || "zoom in",
    background_music:
      scene.background_music || scene.backgroundMusic || scene.audioCue || "",
    sound_effects: scene.sound_effects || scene.soundEffects || "",
    on_screen_text: scene.on_screen_text || scene.onScreenText || "",
    transition: scene.transition || "fade",
    // Preserve Gemini / n8n visual direction & structured shots
    ...(scene.visual_plan && typeof scene.visual_plan === "object" ? { visual_plan: scene.visual_plan } : {}),
    ...(Array.isArray(scene.shots) ? { shots: scene.shots } : {}),
    ...(scene.ai_elements && typeof scene.ai_elements === "object" ? { ai_elements: scene.ai_elements } : {}),
    ...(Array.isArray(scene.highlight_words) ? { highlight_words: scene.highlight_words } : {}),
    ...(Array.isArray(scene.visual_data) ? { visual_data: scene.visual_data } : {}),
    ...(Array.isArray(scene.source_references) ? { source_references: scene.source_references } : {}),
    ...(scene.environment_type ? { environment_type: String(scene.environment_type) } : {}),
    ...(scene.mood ? { mood: String(scene.mood) } : {}),
  }));

  return {
    title: String(payload.title || payload.script?.title || "Documentary").trim(),
    duration_seconds:
      Number(payload.duration_seconds || payload.durationSeconds) || 0,
    ...(payload.video_seed ? { video_seed: String(payload.video_seed) } : {}),
    ...(payload.environment_type ? { environment_type: String(payload.environment_type) } : {}),
    ...(payload.mood ? { mood: String(payload.mood) } : {}),
    ...(payload.render_mode ? { render_mode: String(payload.render_mode) } : {}),
    ...(payload.theme_id ? { theme_id: String(payload.theme_id) } : {}),
    ...(payload.custom_palette && typeof payload.custom_palette === "object"
      ? { custom_palette: payload.custom_palette }
      : {}),
    scenes: normalizedScenes,
  };
}

function startLocalRenderJob(scriptPayload) {
  if (!fs.existsSync(VIDEO_ENGINE_DIR)) {
    const err = new Error(
      "Local video-engine folder not found. Run video rendering on your local Windows machine."
    );
    err.status = 503;
    throw err;
  }

  ensureDir(INPUT_DIR);
  ensureDir(OUTPUT_DIR);
  ensureDir(TEMP_DIR);

  const script = normalizeScriptPayload(scriptPayload);
  const jobId = crypto.randomBytes(6).toString("hex");
  const inputFilename = `job-${jobId}.json`;
  const outputFilename = `documentary-${jobId}.mp4`;
  const inputPath = path.join(INPUT_DIR, inputFilename);

  fs.writeFileSync(inputPath, JSON.stringify(script, null, 2), "utf8");

  const job = {
    jobId,
    title: script.title,
    sceneCount: script.scenes.length,
    status: "queued",
    stage: "Preparing render job...",
    progress: 1,
    outputFilename,
    videoUrl: null,
    error: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };

  jobs.set(jobId, job);

  const child = spawn(
    process.execPath,
    [
      "services/render.js",
      "--input",
      `input/${inputFilename}`,
      "--output",
      `output/${outputFilename}`,
      "--voiceover",
    ],
    {
      cwd: VIDEO_ENGINE_DIR,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        TEMP: TEMP_DIR,
        TMP: TEMP_DIR,
        TMPDIR: TEMP_DIR,
      },
    }
  );

  job.status = "processing";

  let stderrBuffer = "";

  child.stdout.on("data", (chunk) => {
    const lines = chunk.toString("utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith("Stage:")) {
        job.stage = trimmed.replace(/^Stage:\s*/i, "");
        if (/bundling/i.test(job.stage)) job.progress = Math.max(job.progress, 22);
        if (/rendering/i.test(job.stage)) job.progress = Math.max(job.progress, 26);
      } else {
        const voMatch = /Voiceover progress:\s*(\d+)%/i.exec(trimmed);
        if (voMatch) {
          const voPct = Number(voMatch[1]);
          job.progress = Math.max(job.progress, Math.round(voPct * 0.2));
          job.stage = "Generating local voiceover narration...";
        }

        const renderMatch = /Render progress:\s*(\d+)%/i.exec(trimmed);
        if (renderMatch) {
          const rPct = Number(renderMatch[1]);
          job.progress = Math.max(job.progress, 25 + Math.round(rPct * 0.74));
          job.stage = "Rendering Full HD documentary MP4...";
        }
      }
    }
  });

  child.stderr.on("data", (chunk) => {
    stderrBuffer += chunk.toString("utf8");
    if (stderrBuffer.length > 4000) {
      stderrBuffer = stderrBuffer.slice(-4000);
    }
  });

  child.on("error", (err) => {
    job.status = "failed";
    job.error = err.message || "Failed to start local render process.";
    job.stage = "Failed";
    job.completedAt = new Date().toISOString();
  });

  child.on("close", (code) => {
    try {
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
    } catch {
      // ignore cleanup error
    }

    if (code === 0) {
      job.status = "completed";
      job.progress = 100;
      job.stage = "Video ready!";
      job.videoUrl = `/api/video/output/${outputFilename}`;
      job.completedAt = new Date().toISOString();
    } else {
      job.status = "failed";
      job.stage = "Render failed";
      job.error =
        stderrBuffer.trim().split(/\r?\n/).slice(-3).join(" ") ||
        `Render process exited with code ${code}`;
      job.completedAt = new Date().toISOString();
    }
  });

  return job;
}

function getLocalRenderJob(jobId) {
  const job = jobs.get(String(jobId || "").trim());
  if (!job) {
    const err = new Error("Render job not found.");
    err.status = 404;
    throw err;
  }
  return job;
}

function resolveRenderedVideoPath(filename) {
  const safeName = String(filename || "").trim();
  if (!/^documentary-[a-f0-9]{12}\.mp4$/i.test(safeName)) {
    const err = new Error("Invalid video filename.");
    err.status = 400;
    throw err;
  }

  const fullPath = path.join(OUTPUT_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    const err = new Error("Rendered video file not found.");
    err.status = 404;
    throw err;
  }

  return fullPath;
}

module.exports = {
  startLocalRenderJob,
  getLocalRenderJob,
  resolveRenderedVideoPath,
};
