const { gsap } = require("gsap");

/**
 * 20 distinct GSAP-powered cinematic scene transitions.
 */
const TRANSITION_STYLES = [
  "fade",
  "zoom-in",
  "zoom-out",
  "slide-left",
  "slide-right",
  "slide-up",
  "slide-down",
  "wipe-left",
  "wipe-right",
  "wipe-up",
  "curtain-h",
  "curtain-v",
  "iris-circle",
  "diamond-reveal",
  "diagonal-wipe",
  "whip-pan",
  "depth-push",
  "light-sweep",
  "spatial-drift",
  "glitch-shift",
];

function chooseTransitionStyle(sceneIndex = 0, requested = "", seed = "framewrite") {
  const raw = String(requested || "").toLowerCase().trim();
  if (raw === "fade" || raw === "dissolve") return "fade";
  if (TRANSITION_STYLES.includes(raw)) {
    return raw;
  }
  let h = 0;
  const s = `${seed}:tr:${sceneIndex}`;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 33 + s.charCodeAt(i)) >>> 0;
  }
  const gentle = ["fade", "zoom-in", "slide-left", "slide-right", "depth-push"];
  return gentle[(h + sceneIndex) % gentle.length];
}

function sampleTransition(mode, timeSec, durationSec, fadeSec = 0.42) {
  const dur = Math.max(0.5, durationSec);
  const f = Math.min(fadeSec, dur * 0.28);
  const t = Math.max(0, Math.min(dur, timeSec));

  const state = {
    opacity: 0,
    x: 0,
    y: 0,
    scale: 1,
    clipPath: "none",
    progress: 0,
  };

  if (mode === "slide-left") state.x = 96;
  else if (mode === "slide-right") state.x = -96;
  else if (mode === "slide-up") state.y = 70;
  else if (mode === "slide-down") state.y = -70;
  else if (mode === "whip-pan") state.x = 180;
  else if (mode === "zoom-in" || mode === "depth-push") state.scale = 1.1;
  else if (mode === "zoom-out") state.scale = 0.92;
  else if (mode === "spatial-drift") {
    state.x = -54;
    state.scale = 1.05;
  }

  const tl = gsap.timeline({ paused: true });
  tl.to(
    state,
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      progress: 1,
      duration: f,
      ease: mode === "whip-pan" ? "expo.out" : "power3.out",
    },
    0
  );
  tl.to(
    state,
    {
      opacity: 0,
      x: mode === "slide-left" ? -48 : mode === "slide-right" ? 48 : 0,
      scale: mode === "zoom-in" ? 0.97 : 1,
      duration: f,
      ease: "power2.in",
    },
    Math.max(f, dur - f)
  );
  tl.time(t);
  tl.kill();

  const p = Math.max(0, Math.min(1, state.progress));
  if (p < 0.999) {
    if (mode === "wipe-left") state.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    else if (mode === "wipe-right") state.clipPath = `inset(0 0 0 ${((1 - p) * 100).toFixed(2)}%)`;
    else if (mode === "wipe-up") state.clipPath = `inset(${((1 - p) * 100).toFixed(2)}% 0 0 0)`;
    else if (mode === "curtain-h") {
      const gap = ((1 - p) * 50).toFixed(2);
      state.clipPath = `inset(0 ${gap}% 0 ${gap}%)`;
    } else if (mode === "curtain-v") {
      const gap = ((1 - p) * 50).toFixed(2);
      state.clipPath = `inset(${gap}% 0 ${gap}% 0)`;
    } else if (mode === "iris-circle") {
      state.clipPath = `circle(${(p * 120).toFixed(1)}% at 50% 50%)`;
    } else if (mode === "diamond-reveal") {
      const d = (p * 100).toFixed(1);
      state.clipPath = `polygon(50% ${Math.max(0, 50 - p * 80).toFixed(1)}%, ${Math.min(100, 50 + p * 80).toFixed(1)}% 50%, 50% ${Math.min(100, 50 + p * 80).toFixed(1)}%, ${Math.max(0, 50 - p * 80).toFixed(1)}% 50%)`;
      if (Number(d) > 95) state.clipPath = "none";
    } else if (mode === "diagonal-wipe") {
      state.clipPath = `polygon(0 0, ${(p * 145).toFixed(1)}% 0, ${(p * 115).toFixed(1)}% 100%, 0 100%)`;
    } else if (mode === "glitch-shift") {
      state.x = (1 - p) * Math.sin(timeSec * 62) * 28;
    }
  }

  return state;
}

module.exports = {
  TRANSITION_STYLES,
  chooseTransitionStyle,
  sampleTransition,
};
