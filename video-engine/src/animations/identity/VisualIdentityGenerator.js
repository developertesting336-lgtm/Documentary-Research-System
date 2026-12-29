const { SeededRandom, generateVideoSeed } = require("../background/SeededRandom");
const { VISUAL_STYLES } = require("./VisualStyleRegistry");
const { COLOR_PALETTES, generateHarmonicPalette } = require("./ColorThemeEngine");
const { buildVisualFingerprint } = require("./VisualFingerprint");
const { validateAgainstHistory } = require("./SimilarityValidator");
const { VisualHistoryManager } = require("./VisualHistoryManager");
const { chooseUniqueIntro } = require("./UniqueIntroGenerator");

const HSL_SCHEMES = [
  "complementary",
  "analogous",
  "triadic",
  "split-complementary",
  "monochromatic",
];

/**
 * Generates a measurably unique VisualIdentity for every new documentary,
 * validating against at least the last 20 generated videos in persistent
 * storage (VisualHistoryManager).
 */
function generateUniqueVisualIdentity({
  topic = "general",
  title = "Documentary",
  videoId = null,
  seed = null,
  recordHistory = true,
  historyManager = null,
} = {}) {
  const actualSeed = seed !== null && seed !== undefined ? seed : generateVideoSeed();
  const actualVideoId = videoId || `vid-${actualSeed}`;
  const history = historyManager || new VisualHistoryManager();
  const recent = history.getRecent(20);

  const recentStyleIds = new Set(recent.slice(-5).map((e) => e.styleId));
  const recentPaletteIds = new Set(recent.slice(-6).map((e) => e.paletteId));
  const recentIntros = new Set(recent.slice(-4).map((e) => e.introStyle));

  let bestCandidate = null;
  let bestCheck = null;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const rng = new SeededRandom(`identity:${actualSeed}:${attempt}`);

    // Prefer fresh visual style not used in last 5 videos
    const freshStyles = VISUAL_STYLES.filter((s) => !recentStyleIds.has(s.id));
    const stylePool = freshStyles.length > 0 ? freshStyles : VISUAL_STYLES;
    const visualStyle = rng.pick(stylePool);

    // Prefer topic-compatible curated palette not used recently; fall back to HSL generator
    let palette;
    if (attempt < 20) {
      const topicPalettes = COLOR_PALETTES.filter((p) => p.topics.includes(topic));
      const basePool = topicPalettes.length >= 8 ? topicPalettes : COLOR_PALETTES;
      const freshPalettes = basePool.filter((p) => !recentPaletteIds.has(p.id));
      const pool = freshPalettes.length > 0 ? freshPalettes : COLOR_PALETTES;
      palette = rng.pick(pool);
    } else {
      const scheme = rng.pick(HSL_SCHEMES);
      palette = generateHarmonicPalette(`${actualSeed}:${attempt}`, scheme);
    }

    const introStyle = chooseUniqueIntro(rng, visualStyle.introBias, recentIntros);

    const candidate = {
      videoId: actualVideoId,
      topic,
      title,
      seed: actualSeed,
      visualStyle,
      palette,
      introStyle,
      fontFamily: visualStyle.fontFamily,
      fontWeight: visualStyle.fontWeight,
      tracking: visualStyle.tracking,
      alignment: visualStyle.alignment,
      bgFamily: visualStyle.bgFamily,
      cameraBias: visualStyle.cameraBias,
      motionIntensity: visualStyle.motionIntensity,
      shapeStyle: visualStyle.shapeStyle,
    };

    const fingerprint = buildVisualFingerprint(candidate);
    candidate.fingerprint = fingerprint;

    const check = validateAgainstHistory(fingerprint, recent, 0.42);
    if (!bestCheck || check.maxSimilarity < bestCheck.maxSimilarity) {
      bestCandidate = candidate;
      bestCheck = check;
    }

    if (check.accepted) {
      break;
    }
  }

  bestCandidate.similarityCheck = bestCheck;

  if (recordHistory) {
    history.record({
      videoId: actualVideoId,
      topic,
      title,
      seed: actualSeed,
      styleId: bestCandidate.visualStyle.id,
      paletteId: bestCandidate.palette.id,
      introStyle: bestCandidate.introStyle,
      fingerprint: bestCandidate.fingerprint,
      maxSimilarity: bestCheck.maxSimilarity,
    });
  }

  return bestCandidate;
}

module.exports = {
  generateUniqueVisualIdentity,
};
