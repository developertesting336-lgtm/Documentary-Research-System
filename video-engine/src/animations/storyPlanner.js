// Select illustrations by the current script. Copy comes from the current
// scene only. The example documentary is never used as fallback narration.
const rules = [
  [
    /turing|minsky|1950s|early computers?|history of ai/i,
    1,
    ["machine", "face"],
  ],
  [/healthcare|medical|diagnos|patient/i, 5, ["scan", "compute"]],
  [/chess|strategy games/i, 4, ["game"]],
  [/autonomous vehicle|self.driving|traffic/i, 4, ["city"]],
  [/virtual assistant|voice assistant/i, 4, ["phone", "sound"]],
  [/narrow ai|general intelligence|\bagi\b/i, 3, ["range", "brain"]],
  [/generative|creativ|artwork|image generation/i, 6, ["art", "photo"]],
  [/\bsearch|recommendation/i, 4, ["results", "phone"]],
  [/speech recognition|audio|sound/i, 2, ["sound", "layers"]],
  [/neural|network/i, 2, ["layers", "brain"]],
  [/data|machine learning|training/i, 2, ["data", "learn", "compute"]],
  [/future|decisions/i, 7, ["city", "face"]],
];
function completeLine(raw, limit = 70) {
  return (
    String(raw || "")
      .trim()
      .split(/(?<=[.!?।])\s+/)
      .find((s) => s.length <= limit && s.length > 0) || ""
  );
}
function wrap(s, width) {
  const rows = [];
  for (const w of s.trim().split(/\s+/)) {
    if (!rows.length || rows.at(-1).length + w.length + 1 > width) rows.push(w);
    else rows[rows.length - 1] += " " + w;
  }
  return rows.join("|");
}
function planStory(script, scene, index, blocked, rng) {
  if (
    !/artificial intelligence|\bai\b|machine learning/i.test(
      script.title || "",
    ) ||
    /[\u0900-\u097f]/.test(scene.narration + scene.section_title) ||
    scene.ai_elements?.chart_data?.length >= 2
  )
    return [];
  const heading = scene.section_title || "";
  const title = wrap(heading, 19);
  if (!heading || title.split("|").length > 3) return [];
  const narration = scene.narration || "";
  const sentences = narration.split(/(?<=[.!?])\s+/).filter(Boolean);
  const fallback = rules.find(([re]) => re.test(heading)) || [
    null,
    0,
    ["brain", "learn", "layers"],
  ];
  const count = Math.min(
    5,
    Math.max(1, Math.round(scene.duration_seconds / 7)),
  );
  const shots = [];
  for (let i = 0; i < count; i++) {
    const sentence =
      sentences[Math.floor((i * sentences.length) / count)] || "";
    const [, chapter, options] =
      rules.find(([re]) => re.test(sentence)) || fallback;
    const fresh = options.filter(
      (id) => !blocked.has("story:" + id) && !shots.some((s) => s.art === id),
    );
    if (!fresh.length) continue;
    const art = fresh[0];
    const detail =
      completeLine(sentence, 64) ||
      completeLine(scene.on_screen_text, 64) ||
      (scene.ai_elements.primary_stat && scene.ai_elements.stat_label
        ? scene.ai_elements.stat_label + " " + scene.ai_elements.primary_stat
        : "");
    const cue =
      scene.word_timings?.[Math.floor((i * scene.word_timings.length) / count)]
        ?.offset_ms;
    const point = Number.isFinite(cue)
      ? cue / 1000
      : (i * scene.duration_seconds) / count;
    if (
      shots.length &&
      (point - shots.at(-1).at < 1.5 || scene.duration_seconds - point < 1.5)
    )
      continue;
    shots.push({
      chapter,
      art,
      label: script.title,
      number: index + 1,
      tag: "Chapter",
      headline: title,
      detail: wrap(detail, 34),
      reverse:
        scene.ai_elements.layout_mode === "split-right"
          ? i % 2 === 0
          : i % 2 === 1,
      at: shots.length ? point : 0,
      variant: rng.range(0, 6.28),
    });
  }
  return shots;
}
module.exports = { completeLine, planStory };
