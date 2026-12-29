/**
 * Configures the 5 independent animated background layers per scene
 * respecting GPU quality budget:
 *   Layer 1: Environment (sky/stadium/city/landscape/digital horizon)
 *   Layer 2: Atmospheric effects (fog, dust, mist, ambient particles)
 *   Layer 3: Midground objects (behaviour-driven Three.js geometry/streams)
 *   Layer 4: Foreground effects (subtle depth particles & light streaks)
 *   Layer 5: Dynamic lighting (moving glow sources & intensity curve)
 */
function buildLayerPlan(rng, profile, emotion = "cinematic") {
  const calm = emotion === "calm" || emotion === "reflective" || emotion === "somber";
  const speedBase = calm ? 0.65 : 1.0;

  return {
    environment: {
      enabled: true,
      speed: Number((speedBase * rng.range(0.7, 1.15)).toFixed(2)),
      parallaxFactor: 0.35,
      opacity: Number(rng.range(0.55, 0.85).toFixed(2)),
    },
    atmosphere: {
      enabled: profile.layerBudget >= 3,
      speed: Number((speedBase * rng.range(0.5, 1.0)).toFixed(2)),
      parallaxFactor: 0.55,
      particleCount: Math.round(profile.maxParticles * 0.45),
      opacity: Number(rng.range(0.28, 0.52).toFixed(2)),
    },
    midground: {
      enabled: true,
      speed: Number((speedBase * rng.range(0.85, 1.35)).toFixed(2)),
      parallaxFactor: 1.0,
      particleCount: profile.maxParticles,
      opacity: Number(rng.range(0.72, 0.96).toFixed(2)),
    },
    foreground: {
      enabled: profile.enableForegroundStreaks && profile.layerBudget >= 4,
      speed: Number((speedBase * rng.range(1.2, 1.75)).toFixed(2)),
      parallaxFactor: 1.35,
      particleCount: Math.round(profile.maxParticles * 0.2),
      opacity: Number(rng.range(0.18, 0.34).toFixed(2)),
    },
    lighting: {
      enabled: true,
      sourceAngle: Number(rng.range(0, Math.PI * 2).toFixed(2)),
      minIntensity: Number(rng.range(0.16, 0.26).toFixed(2)),
      maxIntensity: Number(rng.range(0.32, 0.46).toFixed(2)),
      shiftSpeed: Number(rng.range(0.25, 0.55).toFixed(2)),
    },
  };
}

module.exports = {
  buildLayerPlan,
};
