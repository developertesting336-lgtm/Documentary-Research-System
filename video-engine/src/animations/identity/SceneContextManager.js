const crypto = require("node:crypto");

/**
 * Creates a completely isolated scene context per video job so zero
 * previous objects, statistics, topic names, or assets can leak across videos.
 */
function createIsolatedSceneContext(rawScript = {}, jobId = null) {
  const safeJobId = String(
    jobId || rawScript.job_id || crypto.randomBytes(6).toString("hex")
  ).trim();

  // Deep-clone script so nothing mutates shared references across jobs
  const isolated = JSON.parse(JSON.stringify(rawScript || {}));
  isolated.job_id = safeJobId;
  for (const field of ["video_seed", "visual_identity", "custom_palette", "theme_id", "_assetsSummary"]) {
    delete isolated[field];
  }
  isolated.scenes = Array.isArray(isolated.scenes)
    ? isolated.scenes.map((scene, index) => ({
        scene_number: scene.scene_number || index + 1,
        section_title: String(scene.section_title || `Scene ${index + 1}`).trim(),
        duration_seconds: Number(scene.duration_seconds) || 10,
        narration: String(scene.narration || "").trim(),
        on_screen_text: String(scene.on_screen_text || "").trim(),
        visual_suggestion: String(scene.visual_suggestion || "").trim(),
        highlight_words: Array.isArray(scene.highlight_words) ? scene.highlight_words.filter(w=>typeof w==="string"&&w.length<=40).slice(0,4):[],
        visual_data: Array.isArray(scene.visual_data) ? scene.visual_data.slice(0,4)
          .filter(d=>typeof d?.label==="string" && d.label.length<=36 && Number.isFinite(d.value))
          .map(({label,value})=>({label,value})):[],
        camera_movement: String(scene.camera_movement || "").trim(),
        background_music: String(scene.background_music || "").trim(),
        sound_effects: String(scene.sound_effects || "").trim(),
        transition: String(scene.transition || "fade").trim(),
        source_references: Array.isArray(scene.source_references)
          ? scene.source_references.slice()
          : [],
        // Explicitly clear any stale media/cache fields from prior jobs
        image_file: null,
        video_file: null,
        audio_file: null,
        word_timings: [],
        ai_elements: null,
        bg_plan: null,
      }))
    : [];

  return {
    jobId: safeJobId,
    script: isolated,
  };
}

module.exports = {
  createIsolatedSceneContext,
};
