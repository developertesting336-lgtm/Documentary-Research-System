// Store the ID actually drawn by DocumentaryIntro, even for older style presets.
const aliases = new Map(Object.entries({
  "horizontal-panels": "sliding-panels",
  "vertical-panels": "curtain-v",
  "diagonal-reveal": "diagonal-wipe",
  "typography-mask": "mask-reveal",
  "full-kinetic": "kinetic-type",
  "layered-blocks": "staggered-blocks",
  "env-reveal": "layered-parallax",
  "object-construct": "object-entrance",
  "split-screen": "split-screen-h",
  "magazine-layout": "minimal-editorial",
  "architectural-reveal": "sliding-panels",
  "perspective-entrance": "camera-flythrough",
  "particle-title": "kinetic-type",
  "blueprint-build": "staggered-blocks",
  "light-shadow": "color-sweep",
  "depth-parallax": "layered-parallax",
  "type-fragment": "mask-reveal",
  "geo-transform": "object-entrance",
}));

const UNIQUE_INTRO_STYLES = Object.freeze([...new Set(aliases.values())]);

function resolveIntroStyle(id) {
  return UNIQUE_INTRO_STYLES.includes(id) ? id : aliases.get(id);
}

function chooseUniqueIntro(rng, styleBias = "", recentIntros = new Set()) {
  const recent = new Set(Array.from(recentIntros, resolveIntroStyle));
  const preferred = resolveIntroStyle(styleBias);
  if (preferred && !recent.has(preferred)) return preferred;
  const fresh = UNIQUE_INTRO_STYLES.filter(id => !recent.has(id));
  if (!fresh.length) throw new Error("No fresh intro available");
  return rng.pick(fresh);
}

module.exports = { UNIQUE_INTRO_STYLES, chooseUniqueIntro, resolveIntroStyle };
