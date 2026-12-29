/**
 * Generates topic-specific procedural environment specs & layout variations
 * for sports, technology, history, business, science/space, nature, and general.
 */
const TOPIC_ENVIRONMENTS = {
  sports: {
    envType: "cricket",
    props: ["floodlights", "pitch-arcs", "ball-trajectory", "crowd-embers"],
    mood: "stadium-night",
  },
  space: {
    envType: "space",
    props: ["starfield", "planet-limb", "ringed-planet", "orbital-arc"],
    mood: "deep-cosmos",
  },
  science: {
    envType: "space",
    props: ["molecular-grid", "orbital-arc", "light-refraction", "starfield"],
    mood: "lab-cosmos",
  },
  history: {
    envType: "history",
    props: ["colonnade", "grand-arch", "dust-motes", "timeline-rail"],
    mood: "warm-heritage",
  },
  business: {
    envType: "business",
    props: ["skyline-bars", "trend-curve", "dashboard-planes"],
    mood: "executive-minimal",
  },
  technology: {
    envType: "technology",
    props: ["cyber-grid", "data-towers", "circuit-beams"],
    mood: "digital-horizon",
  },
  nature: {
    envType: "nature",
    props: ["aurora-ribbons", "mountain-ridges", "wind-particles"],
    mood: "atmospheric-wild",
  },
  general: {
    envType: "general",
    props: ["depth-dust", "horizon-glow"],
    mood: "cinema-neutral",
  },
};

function generateProceduralEnvironment(topic = "general", rng, overrideEnv = null) {
  const base = TOPIC_ENVIRONMENTS[topic] || TOPIC_ENVIRONMENTS.general;
  const resolvedEnv = overrideEnv && overrideEnv !== "general" ? overrideEnv : base.envType;
  const mirrorX = rng.next() > 0.5 ? 1 : -1;

  return {
    environmentType: resolvedEnv,
    mood: base.mood,
    props: base.props,
    mirrorX,
    horizonOffsetY: Number(rng.range(-36, 36).toFixed(1)),
    depthScale: Number(rng.range(0.88, 1.18).toFixed(2)),
    fogDensity: Number(rng.range(0.25, 0.55).toFixed(2)),
  };
}

module.exports = {
  TOPIC_ENVIRONMENTS,
  generateProceduralEnvironment,
};
