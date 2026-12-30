const { hashSeed } = require("../animations/background/SeededRandom");
const { matchSubject } = require("../animations/topicShots");
const { buildDynamicPalette } = require("./dynamicPalette");

function cleanDirection(raw = {}) {
  const text = (value) => (typeof value === "string" ? value.trim().slice(0, 96) : "");
  const color = (value) => (/^#[a-f0-9]{6}$/i.test(value) ? value : undefined);
  const vec = (input, defaultValue, min, max) =>
    [0, 1, 2].map((i) =>
      Number.isFinite(input?.[i]) ? Math.max(min, Math.min(max, input[i])) : defaultValue,
    );
  const parts = Array.isArray(raw.parts)
    ? raw.parts
        .slice(0, 12)
        .filter((p) => ["sphere", "box", "cone", "cylinder", "ring"].includes(p?.shape))
        .map((p) => ({
          shape: p.shape,
          size: vec(p.size, 1, 0.015, 4),
          position: vec(p.position, 0, -3, 3),
          rotation: vec(p.rotation, 0, -6.29, 6.29),
          color: color(p.color),
        }))
    : [];
  return {
    parts,
    objects: Array.isArray(raw.objects) ? raw.objects.map(text).filter(Boolean).slice(0, 5) : [],
    environment: text(raw.environment),
    action: text(raw.action),
    focus: text(raw.focus),
    colors: { accent: color(raw.colors?.accent), secondary: color(raw.colors?.secondary) },
  };
}

// Studio can open a raw script without the server-side planning pass.
function directionFor(scene, index, seed, recent = []) {
  const ai = scene.ai_elements || {};
  const d = cleanDirection(ai);
  const copy = [scene.narration, scene.section_title].join(" ");
  const hash = hashSeed(seed + "/" + index + "/" + copy);
  const blocked = new Set(recent.slice(-4).flatMap((r) => r.fingerprint?.objectIds || []));
  const options = ["orbit", "crane", "dolly-in", "truck", "pull-back"];
  const camera = String(ai.camera_style || scene.camera_movement || "").toLowerCase();
  const candidates = [camera, ...options.map((_, i) => options[(hash + i) % options.length])].filter(
    Boolean,
  );
  const selected = candidates.find((c) => !blocked.has("lens:" + index + ":" + c)) || candidates[0];
  const environment =
    d.environment ||
    [ai.environment_type, scene.environment_type].find((v) => v && v !== "general") ||
    copy.slice(0, 96);
  const subject = [...d.objects, copy].join(" ");
  const model = /manga|comic|publishe[dr]|publication|लेखक|प्रकाशन/i.test(subject)
    ? "books"
    : /satellite|उपग्रह/i.test(subject)
      ? "satellite"
      : matchSubject(subject);
  const focus = [d.focus, ...(scene.highlight_words || []), ...(ai.keywords || [])].find(
    (w) => w && copy.toLowerCase().includes(w.toLowerCase()),
  );
  const lighting = ai.lighting || (hash % 2 ? "cold rim" : "golden side");
  const key = seed + ":" + environment + ":" + lighting + ":" + index;
  let palette = buildDynamicPalette(d.colors, key);
  for (let i = 0; i < 6 && blocked.has("scene-palette:" + index + ":" + palette.accent); i++) {
    palette = buildDynamicPalette({}, key + ":" + i);
  }
  return {
    ...d,
    focus,
    model,
    environment,
    palette,
    camera: selected,
    lighting,
    typography: ai.typography || (hash % 2 ? "editorial" : "bold"),
    effects: ai.effects || [],
    transition: ai.transition || scene.transition || "fade",
    hash,
    side:
      ai.layout_mode === "split-right"
        ? "left"
        : ai.layout_mode === "split-left"
          ? "right"
          : hash % 2
            ? "left"
            : "right",
    identity: "lens:" + index + ":" + selected,
  };
}

function syncPhrases(beats, timings, seconds) {
  if (!Array.isArray(timings) || !timings.length) return beats;
  const normalize = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]/gu, "");
  const words = beats.flatMap((b) => b.text.split(/\s+/));
  if (
    words.length !== timings.length ||
    words.some((w, i) => normalize(w) !== normalize(timings[i]?.text))
  )
    return beats;
  let cursor = 0;
  const starts = beats.map((b, i) => {
    const start = i ? Number(timings[cursor].offset_ms) / 1000 : 0;
    cursor += b.text.split(/\s+/).length;
    return start;
  });
  starts.push(seconds);
  if (starts.some((s, i) => !Number.isFinite(s) || (i && s - starts[i - 1] < 0.25))) return beats;
  return beats.map((b, i) => ({ ...b, from: starts[i], to: starts[i + 1] }));
}
module.exports = { directionFor, cleanDirection, syncPhrases };
