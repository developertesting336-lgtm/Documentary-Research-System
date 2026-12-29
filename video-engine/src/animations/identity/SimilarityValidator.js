function hueDistance(h1, h2) {
  const diff = Math.abs((Number(h1) || 0) - (Number(h2) || 0)) % 360;
  return Math.min(diff, 360 - diff);
}

/**
 * Computes a measurable visual similarity score (0.0 = completely distinct,
 * 1.0 = identical) between a candidate fingerprint and a previous video's
 * fingerprint.
 */
function computeSimilarity(fpA, fpB) {
  if (!fpA || !fpB) return 0;
  let score = 0;

  if (fpA.styleId === fpB.styleId) score += 0.24;
  if (fpA.paletteId === fpB.paletteId) score += 0.22;
  if (fpA.introStyle === fpB.introStyle) score += 0.16;
  if (fpA.bgFamily === fpB.bgFamily) score += 0.1;
  if (fpA.cameraBias === fpB.cameraBias) score += 0.1;
  if (fpA.alignment === fpB.alignment) score += 0.06;

  // Hue proximity check (close hues feel visually similar even with diff IDs)
  const hDist = hueDistance(fpA.accentHue, fpB.accentHue);
  if (hDist < 22) score += 0.12;
  else if (hDist < 42) score += 0.06;

  return Number(Math.min(1, score).toFixed(3));
}

function validateAgainstHistory(candidateFingerprint, recentEntries = [], threshold = 0.42) {
  let maxSimilarity = 0;
  let closestVideoId = null;

  for (const entry of recentEntries.slice(-20)) {
    const prevFp = entry?.fingerprint;
    if (!prevFp) continue;
    const sim = computeSimilarity(candidateFingerprint, prevFp);
    if (sim > maxSimilarity) {
      maxSimilarity = sim;
      closestVideoId = entry.videoId || entry.topic || "previous";
    }
  }

  return {
    accepted: maxSimilarity < threshold,
    maxSimilarity,
    threshold,
    closestVideoId,
  };
}

module.exports = {
  computeSimilarity,
  validateAgainstHistory,
  hueDistance,
};
