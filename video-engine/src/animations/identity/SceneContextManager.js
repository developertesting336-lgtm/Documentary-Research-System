const crypto = require("node:crypto");
const { normalizeVisualPlan, extractRawScenes, normalizeShot } = require("../../engine/visualPlan");

/**
 * Creates a completely isolated scene context per video job so zero
 * previous objects, statistics, topic names, or assets can leak across videos,
 * while preserving Gemini/n8n visual_plan and shots for the CURRENT job.
 */
function createIsolatedSceneContext(rawScript = {}, jobId = null) {
  const safeJobId = String(
    jobId || rawScript.job_id || crypto.randomBytes(6).toString("hex")
  ).trim();

  // Deep-clone script so nothing mutates shared references across jobs
  const isolated = JSON.parse(JSON.stringify(rawScript || {}));
  isolated.job_id = safeJobId;
  for (const field of ["video_seed", "visual_identity", "_assetsSummary"]) {
    delete isolated[field];
  }

  const rawScenes = extractRawScenes(isolated);
  isolated.scenes = rawScenes.map((scene, index) => {
    const duration = Number(scene.duration_seconds || scene.durationSeconds) || 10;
    const visual_plan = normalizeVisualPlan(scene.visual_plan, duration);
    const topLevelShots = Array.isArray(scene.shots)
      ? scene.shots.slice(0, 12).map((s, i) => {
          const step = Math.max(2, duration / Math.max(1, scene.shots.length));
          return normalizeShot(s, i * step, (i + 1) * step);
        })
      : [];

    // If n8n sent shots at scene.shots instead of inside visual_plan.shots, attach them
    if (visual_plan && !visual_plan.shots.length && topLevelShots.length) {
      visual_plan.shots = topLevelShots;
    }

    return {
      scene_number: scene.scene_number || scene.sceneNumber || index + 1,
      section_title: String(scene.section_title || scene.title || `Scene ${index + 1}`).trim(),
      duration_seconds: duration,
      narration: String(scene.narration || "").trim(),
      on_screen_text: String(scene.on_screen_text || scene.onScreenText || "").trim(),
      visual_suggestion: String(scene.visual_suggestion || scene.visualDirection || "").trim(),
      highlight_words: Array.isArray(scene.highlight_words)
        ? scene.highlight_words.filter((w) => typeof w === "string" && w.length <= 40).slice(0, 4)
        : [],
      visual_data: Array.isArray(scene.visual_data)
        ? scene.visual_data
            .slice(0, 4)
            .filter((d) => typeof d?.label === "string" && d.label.length <= 36 && Number.isFinite(d.value))
            .map(({ label, value }) => ({ label, value }))
        : [],
      camera_movement: String(scene.camera_movement || scene.cameraMovement || "").trim(),
      background_music: String(scene.background_music || scene.backgroundMusic || "").trim(),
      sound_effects: String(scene.sound_effects || scene.soundEffects || "").trim(),
      transition: String(scene.transition || "fade").trim(),
      environment_type: scene.environment_type ? String(scene.environment_type).trim() : undefined,
      mood: scene.mood ? String(scene.mood).trim() : undefined,
      source_references: Array.isArray(scene.source_references)
        ? scene.source_references.slice()
        : [],
      // Preserve current-job AI visual direction (NEVER leak from prior jobs)
      visual_plan,
      shots: topLevelShots.length ? topLevelShots : visual_plan?.shots || [],
      // Explicitly clear any stale runtime media/cache fields from prior jobs
      image_file: null,
      video_file: null,
      audio_file: null,
      word_timings: [],
      ai_elements: scene.ai_elements && typeof scene.ai_elements === "object" ? scene.ai_elements : null,
      bg_plan: null,
    };
  });

  return {
    jobId: safeJobId,
    script: isolated,
  };
}

module.exports = {
  createIsolatedSceneContext,
};
