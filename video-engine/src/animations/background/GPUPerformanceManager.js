/**
 * Adaptive GPU/CPU performance profile tuned for Intel HD Graphics 4600
 * and headless Remotion rendering. Avoids expensive allocations and caps
 * particle counts cleanly by quality tier.
 */
const PROFILES = {
  low: {
    tier: "low",
    particleScale: 0.45,
    maxParticles: 70,
    maxConnections: 60,
    gridResolution: 10,
    enableForegroundStreaks: false,
    enableSecondaryGlow: false,
    layerBudget: 3,
  },
  balanced: {
    tier: "balanced",
    particleScale: 0.65,
    maxParticles: 78,
    maxConnections: 85,
    gridResolution: 12,
    enableForegroundStreaks: true,
    enableSecondaryGlow: true,
    layerBudget: 5,
  },
  high: {
    tier: "high",
    particleScale: 1.0,
    maxParticles: 165,
    maxConnections: 165,
    gridResolution: 18,
    enableForegroundStreaks: true,
    enableSecondaryGlow: true,
    layerBudget: 5,
  },
};

function getPerformanceProfile(requestedTier = "balanced") {
  const key = String(requestedTier || "balanced").toLowerCase();
  return PROFILES[key] || PROFILES.balanced;
}

function scaleParticleCount(baseCount, profile = PROFILES.balanced) {
  return Math.max(
    18,
    Math.min(profile.maxParticles, Math.round(baseCount * profile.particleScale))
  );
}

function estimateFrameCost(behaviour, profile = PROFILES.balanced) {
  const familyWeights = {
    linear: 0.25,
    physics: 0.42,
    geometric: 0.55,
    environment: 0.5,
    shader: 0.48,
  };
  const base = familyWeights[behaviour?.family] || 0.4;
  return Number((base * profile.particleScale).toFixed(3));
}

function disposeThreeResources(resources = []) {
  for (const res of resources) {
    if (res && typeof res.dispose === "function") {
      try {
        res.dispose();
      } catch {
        // ignore double dispose
      }
    }
  }
}

module.exports = {
  PROFILES,
  getPerformanceProfile,
  scaleParticleCount,
  estimateFrameCost,
  disposeThreeResources,
};
