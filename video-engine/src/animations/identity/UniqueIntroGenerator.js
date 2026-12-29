/**
 * 20 distinct non-circular documentary intro styles.
 */
const UNIQUE_INTRO_STYLES = [
  "horizontal-panels",
  "vertical-panels",
  "diagonal-reveal",
  "typography-mask",
  "full-kinetic",
  "layered-blocks",
  "env-reveal",
  "object-construct",
  "camera-flythrough",
  "split-screen",
  "magazine-layout",
  "color-sweep",
  "architectural-reveal",
  "perspective-entrance",
  "particle-title",
  "blueprint-build",
  "light-shadow",
  "depth-parallax",
  "type-fragment",
  "geo-transform",
];

function chooseUniqueIntro(rng, styleBias = "", recentIntros = new Set()) {
  if (styleBias && UNIQUE_INTRO_STYLES.includes(styleBias) && !recentIntros.has(styleBias)) {
    return styleBias;
  }
  const fresh = UNIQUE_INTRO_STYLES.filter((id) => !recentIntros.has(id));
  const pool = fresh.length > 0 ? fresh : UNIQUE_INTRO_STYLES;
  return rng.pick(pool);
}

module.exports = {
  UNIQUE_INTRO_STYLES,
  chooseUniqueIntro,
};
