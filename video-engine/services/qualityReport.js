// Real, evidence-based quality report generator (zero fake scores).
const fs = require("node:fs");
const chroma = require("chroma-js");

function textSimilarity(a = "", b = "") {
  const tok = (s) => new Set(String(s).toLowerCase().replace(/[^\w\u0900-\u097f\s]/g, "").split(/\s+/).filter((w) => w.length > 2));
  const A = tok(a);
  const B = tok(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared += 1;
  return Number((shared / Math.max(A.size, B.size)).toFixed(3));
}

function buildQualityReport({ script, outputPath, renderDurationMs = 0, warnings = [], errors = [] }) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  const totalScenes = scenes.length;
  const scenesWithVisualPlan = scenes.filter((s) => s?.visual_plan && s.visual_plan.source !== "typography_fallback").length;
  const totalShots = scenes.reduce((sum, s) => sum + (s.topicShots?.length || s.shots?.length || 0), 0);
  const scenesWithWordTimings = scenes.filter((s) => Array.isArray(s?.word_timings) && s.word_timings.length > 0).length;
  // Measure assignments independently from plan availability and WebGL playback.
  const directed = scenes.flatMap(s => s.topicShots || []);
  const assigned = directed.filter(shot => shot.illustration || shot.model).length;
  const fallbackScenes = scenes.filter((s) => !s.visual_plan || s.visual_plan.source === "typography_fallback").length;

  const assetIds = scenes.flatMap((s) => (s.topicShots || []).map(shot=>shot.model || shot.illustration)).filter(Boolean);
  const uniqueAssets = new Set(assetIds);
  const repeatedAssetCount = Math.max(0, assetIds.length - uniqueAssets.size);

  const introOutroSim =
    scenes.length >= 2 ? textSimilarity(scenes[0]?.narration, scenes[scenes.length - 1]?.narration) : 0;
  if (introOutroSim >= 0.65) {
    warnings.push(`Duplicate opening/closing narration detected (similarity=${introOutroSim}).`);
  }

  let textContrastRatio = null;
  try {
    const pal = script?.custom_palette || {};
    if (pal.bgA && pal.text) {
      textContrastRatio = Number(chroma.contrast(pal.text, pal.bgA).toFixed(2));
    } else if (pal.bgA) {
      textContrastRatio = Number(chroma.contrast("#f8fafc", pal.bgA).toFixed(2));
    }
  } catch {
    textContrastRatio = null;
  }

  const report = {
    generated_at: new Date().toISOString(),
    job_id: script?.job_id || null,
    title: script?.title || "Documentary",
    render_mode: script?.render_mode || "standard",
    video_seed: script?.video_seed || null,
    total_scenes: totalScenes,
    ai_visual_plan_coverage: totalScenes ? Number(((scenesWithVisualPlan / totalScenes) * 100).toFixed(1)) : 0,
    total_shots: totalShots,
    directed_shots: directed.length,
    subject_assigned_shots: assigned,
    subject_unassigned_shots: directed.length - assigned,
    subject_assignment_percentage: directed.length ? Number((100 * assigned / directed.length).toFixed(1)) : null,
    avg_shots_per_scene: totalScenes ? Number((totalShots / totalScenes).toFixed(2)) : 0,
    repeated_asset_count: repeatedAssetCount,
    fallback_percentage: totalScenes ? Number(((fallbackScenes / totalScenes) * 100).toFixed(1)) : 0,
    narration_sync_coverage: totalScenes ? Number(((scenesWithWordTimings / totalScenes) * 100).toFixed(1)) : 0,
    intro_outro_similarity: introOutroSim,
    text_contrast_ratio: textContrastRatio,
    text_readable: textContrastRatio === null ? null : textContrastRatio >= 4.5,
    render_duration_ms: Math.round(renderDurationMs),
    warnings,
    errors,
  };

  if (outputPath) {
    const reportPath = outputPath.replace(/\.mp4$/i, ".quality-report.json");
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");
    return { report, reportPath };
  }
  return { report, reportPath: null };
}

module.exports = {
  buildQualityReport,
  textSimilarity,
};
