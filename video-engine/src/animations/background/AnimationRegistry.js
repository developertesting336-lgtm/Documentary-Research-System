/**
 * Registry of 50 genuinely distinct Three.js + GSAP background animation behaviours.
 * Grouped into 5 non-rotational motion families. Every entry defines its motion
 * family, rotation dominance flag, preferred topics/emotions, and renderer mode.
 */
const ANIMATION_BEHAVIOURS = [
  // === 1. LINEAR AND DIRECTIONAL MOVEMENTS (10) ===
  { id: "lin-ltr-flow", name: "Left-to-right particle flow", family: "linear", renderer: "linear-flow", direction: "ltr", topics: ["technology", "business", "general"], emotions: ["momentum", "calm"], rotationDominant: false },
  { id: "lin-rtl-stream", name: "Right-to-left object movement", family: "linear", renderer: "linear-objects", direction: "rtl", topics: ["history", "sports", "general"], emotions: ["dramatic", "focus"], rotationDominant: false },
  { id: "lin-btt-float", name: "Bottom-to-top floating particles", family: "linear", renderer: "rising-embers", direction: "btt", topics: ["success", "history", "nature", "sports"], emotions: ["inspiring", "hopeful"], rotationDominant: false },
  { id: "lin-ttb-rain", name: "Top-to-bottom digital rain", family: "linear", renderer: "digital-rain", direction: "ttb", topics: ["technology", "science"], emotions: ["analytical", "mysterious"], rotationDominant: false },
  { id: "lin-diag-drift", name: "Diagonal object movement", family: "linear", renderer: "diagonal-lanes", direction: "diag", topics: ["sports", "business", "general"], emotions: ["dynamic", "energetic"], rotationDominant: false },
  { id: "lin-fwd-depth", name: "Forward depth movement", family: "linear", renderer: "depth-forward", direction: "fwd", topics: ["space", "technology", "journey"], emotions: ["epic", "fast"], rotationDominant: false },
  { id: "lin-bwd-depth", name: "Backward depth movement", family: "linear", renderer: "depth-backward", direction: "bwd", topics: ["history", "space", "general"], emotions: ["reflective", "calm"], rotationDominant: false },
  { id: "lin-multi-stream", name: "Multi-directional particle streams", family: "linear", renderer: "cross-streams", direction: "multi", topics: ["technology", "business", "science"], emotions: ["energetic", "complex"], rotationDominant: false },
  { id: "lin-h-scan", name: "Horizontal scanning light beams", family: "linear", renderer: "scan-beams-h", direction: "ltr", topics: ["technology", "science", "security"], emotions: ["precision", "focused"], rotationDominant: false },
  { id: "lin-v-energy", name: "Vertical energy waves", family: "linear", renderer: "vertical-waves", direction: "btt", topics: ["nature", "technology", "sports"], emotions: ["powerful", "energetic"], rotationDominant: false },

  // === 2. PHYSICS-INSPIRED ANIMATIONS (10) ===
  { id: "phy-gravity-fall", name: "Gravity-based falling objects", family: "physics", renderer: "gravity-drop", topics: ["history", "destruction", "general"], emotions: ["somber", "dramatic"], rotationDominant: false },
  { id: "phy-levitate", name: "Floating and levitating objects", family: "physics", renderer: "levitate-field", topics: ["space", "science", "general"], emotions: ["calm", "mysterious"], rotationDominant: false },
  { id: "phy-magnetic", name: "Magnetic attraction and repulsion", family: "physics", renderer: "magnetic-field", topics: ["science", "technology", "business"], emotions: ["dynamic", "tense"], rotationDominant: false },
  { id: "phy-explode-rebuild", name: "Particle explosion and reconstruction", family: "physics", renderer: "burst-rebuild", topics: ["sports", "science", "destruction", "discovery"], emotions: ["epic", "energetic"], rotationDominant: false },
  { id: "phy-elastic-stretch", name: "Elastic stretching and compression", family: "physics", renderer: "elastic-bars", topics: ["business", "sports", "technology"], emotions: ["energetic", "analytical"], rotationDominant: false },
  { id: "phy-spring-drift", name: "Spring-based smooth movements", family: "physics", renderer: "spring-grid", topics: ["technology", "business", "general"], emotions: ["calm", "precision"], rotationDominant: false },
  { id: "phy-wind-particles", name: "Wind-driven particle movement", family: "physics", renderer: "wind-field", topics: ["nature", "history", "sports"], emotions: ["atmospheric", "reflective"], rotationDominant: false },
  { id: "phy-bounce-collide", name: "Object collision and bouncing", family: "physics", renderer: "bounce-orbs", topics: ["sports", "science", "general"], emotions: ["energetic", "playful"], rotationDominant: false },
  { id: "phy-ripple-prop", name: "Ripple propagation", family: "physics", renderer: "ripple-rings", topics: ["nature", "science", "discovery", "general"], emotions: ["calm", "inspiring"], rotationDominant: false },
  { id: "phy-fluid-motion", name: "Fluid-inspired motion", family: "physics", renderer: "fluid-ribbons", topics: ["nature", "science", "general"], emotions: ["calm", "elegant"], rotationDominant: false },

  // === 3. GEOMETRIC TRANSFORMATIONS (10) ===
  { id: "geo-cube-unfold", name: "Cube unfolding", family: "geometric", renderer: "cube-unfold", topics: ["technology", "business", "architecture"], emotions: ["analytical", "precision"], rotationDominant: false },
  { id: "geo-morph", name: "Geometry morphing", family: "geometric", renderer: "shape-morph", topics: ["science", "technology", "general"], emotions: ["transformative", "mysterious"], rotationDominant: false },
  { id: "geo-fragment", name: "Shape fragmentation", family: "geometric", renderer: "shape-shatter", topics: ["destruction", "history", "sports"], emotions: ["dramatic", "intense"], rotationDominant: false },
  { id: "geo-p2o-assemble", name: "Particle-to-object transformation", family: "geometric", renderer: "particle-assemble", topics: ["discovery", "development", "technology", "sports"], emotions: ["inspiring", "epic"], rotationDominant: false },
  { id: "geo-o2p-dissolve", name: "Object-to-particle dissolution", family: "geometric", renderer: "particle-dissolve", topics: ["history", "decline", "general"], emotions: ["reflective", "somber"], rotationDominant: false },
  { id: "geo-wire-solid", name: "Wireframe-to-solid transformation", family: "geometric", renderer: "wire-panels", topics: ["technology", "business", "development"], emotions: ["precision", "analytical"], rotationDominant: false },
  { id: "geo-construct", name: "Procedural geometry construction", family: "geometric", renderer: "beam-construct", topics: ["history", "business", "development", "technology"], emotions: ["inspiring", "focused"], rotationDominant: false },
  { id: "geo-expand-contract", name: "Expanding and contracting structures", family: "geometric", renderer: "breathing-lattice", topics: ["science", "space", "general"], emotions: ["calm", "hypnotic"], rotationDominant: false },
  { id: "geo-node-links", name: "Connecting and disconnecting nodes", family: "geometric", renderer: "dynamic-network", topics: ["technology", "business", "science"], emotions: ["analytical", "connected"], rotationDominant: false },
  { id: "geo-tessellate", name: "Dynamic tessellation patterns", family: "geometric", renderer: "tessellation-wave", topics: ["technology", "history", "general"], emotions: ["elegant", "precision"], rotationDominant: false },

  // === 4. CINEMATIC ENVIRONMENT ANIMATIONS (10) ===
  { id: "env-city-travel", name: "Camera travelling through a 3D city", family: "environment", renderer: "city-corridor", topics: ["business", "technology", "development"], emotions: ["epic", "momentum"], rotationDominant: false },
  { id: "env-digital-tunnel", name: "Flying through digital tunnels", family: "environment", renderer: "tunnel-fly", topics: ["technology", "space", "journey"], emotions: ["fast", "energetic"], rotationDominant: false },
  { id: "env-cloud-glide", name: "Moving through clouds", family: "environment", renderer: "cloud-strata", topics: ["nature", "space", "journey"], emotions: ["calm", "inspiring"], rotationDominant: false },
  { id: "env-mountain-pass", name: "Travelling across mountains", family: "environment", renderer: "ridge-flyover", topics: ["nature", "history", "journey"], emotions: ["epic", "reflective"], rotationDominant: false },
  { id: "env-ocean-waves", name: "Cinematic ocean waves", family: "environment", renderer: "ocean-mesh", topics: ["nature", "general", "journey"], emotions: ["calm", "dramatic"], rotationDominant: false },
  { id: "env-fog-dust", name: "Moving fog and atmospheric dust", family: "environment", renderer: "fog-layers", topics: ["history", "mystery", "general"], emotions: ["atmospheric", "somber"], rotationDominant: false },
  { id: "env-horizon-reveal", name: "Dynamic horizon reveal", family: "environment", renderer: "horizon-rise", topics: ["space", "sports", "achievement", "success"], emotions: ["inspiring", "epic"], rotationDominant: false },
  { id: "env-info-panels", name: "Floating 3D information panels", family: "environment", renderer: "floating-slabs", topics: ["business", "technology", "comparison"], emotions: ["analytical", "modern"], rotationDominant: false },
  { id: "env-progressive-build", name: "Progressive environment construction", family: "environment", renderer: "progressive-city", topics: ["development", "history", "business"], emotions: ["inspiring", "hopeful"], rotationDominant: false },
  { id: "env-depth-parallax", name: "Multi-layer depth parallax", family: "environment", renderer: "parallax-planes", topics: ["general", "history", "sports", "nature"], emotions: ["cinematic", "balanced"], rotationDominant: false },

  // === 5. ADVANCED SHADER / FIELD ANIMATIONS (10) ===
  { id: "shd-noise-field", name: "Flowing noise fields", family: "shader", renderer: "flow-field", topics: ["nature", "science", "general"], emotions: ["calm", "organic"], rotationDominant: false },
  { id: "shd-liquid-distort", name: "Liquid distortion", family: "shader", renderer: "liquid-contours", topics: ["nature", "science", "general"], emotions: ["elegant", "hypnotic"], rotationDominant: false },
  { id: "shd-energy-displace", name: "Energy displacement", family: "shader", renderer: "energy-field", topics: ["sports", "technology", "science"], emotions: ["powerful", "energetic"], rotationDominant: false },
  { id: "shd-gradient-waves", name: "Animated gradient waves", family: "shader", renderer: "silk-waves", topics: ["general", "business", "history"], emotions: ["calm", "refined"], rotationDominant: false },
  { id: "shd-electric-streams", name: "Electric energy streams", family: "shader", renderer: "electric-arcs", topics: ["technology", "sports", "science"], emotions: ["intense", "energetic"], rotationDominant: false },
  { id: "shd-light-refract", name: "Dynamic light refraction", family: "shader", renderer: "prism-rays", topics: ["science", "discovery", "space"], emotions: ["inspiring", "luminous"], rotationDominant: false },
  { id: "shd-holo-scan", name: "Holographic scanning", family: "shader", renderer: "holo-sweep", topics: ["technology", "science", "space"], emotions: ["futuristic", "precision"], rotationDominant: false },
  { id: "shd-terrain-deform", name: "Animated terrain deformation", family: "shader", renderer: "contour-deform", topics: ["nature", "space", "science"], emotions: ["epic", "analytical"], rotationDominant: false },
  { id: "shd-light-patterns", name: "Procedural light patterns", family: "shader", renderer: "caustic-mesh", topics: ["history", "success", "general"], emotions: ["warm", "cinematic"], rotationDominant: false },
  { id: "shd-surface-rebuild", name: "Dissolving and rebuilding surfaces", family: "shader", renderer: "tile-rebuild", topics: ["technology", "development", "destruction"], emotions: ["transformative", "dramatic"], rotationDominant: false },
];

const MOTION_FAMILIES = ["linear", "physics", "geometric", "environment", "shader"];

function getAllBehaviours() {
  return ANIMATION_BEHAVIOURS;
}

function getBehaviourById(id) {
  return ANIMATION_BEHAVIOURS.find((b) => b.id === id) || null;
}

function getBehavioursByFamily(family) {
  return ANIMATION_BEHAVIOURS.filter((b) => b.family === family);
}

module.exports = {
  ANIMATION_BEHAVIOURS,
  MOTION_FAMILIES,
  getAllBehaviours,
  getBehaviourById,
  getBehavioursByFamily,
};
