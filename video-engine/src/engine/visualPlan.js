// Validates and normalizes Gemini-generated visual_plan and multi-shot arrays.
// Never executes arbitrary AI-generated JS, shaders, HTML, or unsafe URLs.

const SAFE_TEXT = (value, max = 160) =>
  String(value || "")
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/data:text\/html/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const SAFE_ARRAY = (value, maxItems = 8, maxLen = 48) =>
  Array.isArray(value)
    ? value.map((item) => SAFE_TEXT(item, maxLen)).filter(Boolean).slice(0, maxItems)
    : [];

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function normalizeShot(raw = {}, fallbackStart = 0, fallbackEnd = 4) {
  raw = raw || {};
  const start = Number.isFinite(Number(raw.start_seconds ?? raw.start ?? raw.startSec))
    ? Math.max(0, Number(raw.start_seconds ?? raw.start ?? raw.startSec))
    : fallbackStart;
  const endRaw = Number(raw.end_seconds ?? raw.end ?? raw.endSec);
  const end = Number.isFinite(endRaw) && endRaw > start ? endRaw : Math.max(start + 1.5, fallbackEnd);

  return {
    start: Number(start.toFixed(2)),
    end: Number(end.toFixed(2)),
    narration_segment: SAFE_TEXT(raw.cue || raw.narration_segment || raw.narration || "", 260),
    visual_description: SAFE_TEXT(raw.visual_description || raw.description || "", 220),
    visual_type: SAFE_TEXT(raw.visual_type || raw.type || "motion", 32).toLowerCase(),
    search_query: SAFE_TEXT(raw.search_query || raw.query || "", 90),
    objects: SAFE_ARRAY(raw.objects, 6, 40),
    animation: SAFE_TEXT(raw.action || raw.animation || "", 48),
    camera_movement: SAFE_TEXT(raw.camera_movement || raw.camera || "", 40),
    transition: SAFE_TEXT(raw.transition || "", 28).toLowerCase(),
    effects: SAFE_ARRAY(raw.effects, 5, 32),
  };
}

function normalizeVisualPlan(raw, sceneDuration = 10) {
  if (!raw || typeof raw !== "object") return null;
  const colorPalette = Array.isArray(raw.color_palette)
    ? raw.color_palette.map((c) => String(c || "").trim()).filter((c) => HEX_COLOR.test(c)).slice(0, 6)
    : [];

  const rawShots = Array.isArray(raw.shots) ? raw.shots : [];
  const step = rawShots.length > 0 ? Math.max(2, Number(sceneDuration) / rawShots.length) : 4;
  const shots = rawShots.slice(0, 12).map((s, i) => normalizeShot(s, i * step, (i + 1) * step));

  const plan = {
    environment: SAFE_TEXT(raw.environment || "", 60),
    primary_subject: SAFE_TEXT(raw.subject || raw.primary_subject || "", 80),
    visual_style: SAFE_TEXT(raw.visual_style || "", 48),
    color_palette: colorPalette,
    lighting: SAFE_TEXT(raw.lighting || "", 48),
    camera: SAFE_TEXT(raw.camera || "", 48),
    objects: SAFE_ARRAY(raw.objects, 10, 40),
    source: SAFE_TEXT(raw.source, 32),
    action: SAFE_TEXT(raw.action || raw.animation, 128),
    transition: SAFE_TEXT(raw.transition, 32),
    effects: SAFE_ARRAY(raw.effects),
    actions: SAFE_ARRAY(raw.actions, 8, 48),
    emotion: SAFE_TEXT(raw.emotion || "", 32).toLowerCase(),
    shots,
  };

  const hasContent = Boolean(
    plan.environment ||
      plan.primary_subject ||
      plan.visual_style ||
      plan.objects.length ||
      plan.shots.length
  );
  return hasContent ? plan : null;
}

function extractRawScenes(scriptPayload = {}) {
  const plans = scriptPayload.video_plan?.scenes;
  const scenes = [scriptPayload.scenes, scriptPayload.script?.scenes, plans]
    .find(rows => Array.isArray(rows) && rows.length) || [];
  if (!Array.isArray(plans) || scenes === plans) return scenes;
  return scenes.map((scene,i) => {
    const id = scene.scene_number ?? scene.sceneNumber ?? scene.id ?? i+1;
    const plan = plans.find((p,j) => String(p?.scene_number ?? p?.id ?? j+1) === String(id));
    if (!plan || (plan.narration && scene.narration && String(plan.narration).trim() !== String(scene.narration).trim())) return scene;
    return {...scene, visual_plan:scene.visual_plan ?? plan.visual_plan, shots:scene.shots ?? plan.shots};
  });
}

module.exports = {
  normalizeShot,
  normalizeVisualPlan,
  extractRawScenes,
};
