/**
 * Ensures every displayed statistic belongs to the CURRENT script's narration.
 * Rejects leaked, unverified, or stale numbers from previous videos.
 */
function validateSceneStatistics(script = {}) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  const rejected = [];

  for (let i = 0; i < scenes.length; i += 1) {
    const s = scenes[i];
    const stat = s?.ai_elements?.primary_stat;
    if (!stat) continue;

    const digits = String(stat).replace(/[^\d]/g, "");
    const narrationText = `${s.narration || ""} ${s.on_screen_text || ""} ${s.section_title || ""}`;
    const narrationDigits = narrationText.replace(/[,.\s]/g, "");

    if (!digits || !narrationDigits.includes(digits)) {
      rejected.push({
        scene: s.scene_number || i + 1,
        stat,
        reason: "Not verified inside current scene narration.",
      });
      s.ai_elements.primary_stat = null;
      s.ai_elements.stat_label = "";
    } else {
      // Mark exact binding to current video & scene
      s.ai_elements.stat_bound_job = script.job_id || null;
      s.ai_elements.stat_bound_scene = s.scene_number || i + 1;
      s.ai_elements.is_year =
        s.ai_elements.is_year === true ||
        /^(1[0-9]{3}|20[0-9]{2}|2100)$/.test(String(stat).trim());
    }
  }

  return {
    valid: rejected.length === 0,
    rejected,
  };
}

module.exports = {
  validateSceneStatistics,
};
