const { gsap } = require("gsap");

/**
 * 20 genuinely distinct GSAP-driven image animation styles.
 * Uses paused GSAP timelines scrubbed with `.time(seconds)` for
 * frame-accurate, deterministic preview & MP4 export.
 */
const IMAGE_ANIMATION_STYLES = [
  { id: "slow-zoom-in", name: "Cinematic slow zoom in" },
  { id: "slow-zoom-out", name: "Cinematic slow zoom out" },
  { id: "pan-left", name: "Horizontal pan left" },
  { id: "pan-right", name: "Horizontal pan right" },
  { id: "pan-up", name: "Vertical pan up" },
  { id: "pan-down", name: "Vertical pan down" },
  { id: "diag-drift-ne", name: "Diagonal movement NE" },
  { id: "diag-drift-sw", name: "Diagonal movement SW" },
  { id: "perspective-tilt", name: "Perspective transformation" },
  { id: "floating-gallery", name: "Floating photo gallery" },
  { id: "curtain-reveal", name: "Geometric mask curtain reveal" },
  { id: "iris-reveal", name: "Circular iris reveal" },
  { id: "diamond-mask", name: "Diamond mask reveal" },
  { id: "slide-panel-left", name: "Sliding image panel left" },
  { id: "slide-panel-right", name: "Sliding image panel right" },
  { id: "light-sweep", name: "Cinematic light sweep" },
  { id: "depth-push", name: "Depth-based push" },
  { id: "shutter-vertical", name: "Vertical shutter reveal" },
  { id: "parallax-glide", name: "Multi-layer parallax glide" },
  { id: "collage-settle", name: "Animated photograph settle" },
];

function chooseImageAnimation(sceneIndex = 0, seed = "framewrite") {
  let h = 0;
  const s = `${seed}:${sceneIndex}`;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  const idx = (h + sceneIndex * 3) % IMAGE_ANIMATION_STYLES.length;
  return IMAGE_ANIMATION_STYLES[idx];
}

function sampleImageAnimation(styleId, timeSec, durationSec) {
  const dur = Math.max(0.8, durationSec);
  const t = Math.max(0, Math.min(dur, timeSec));
  const revealDur = Math.min(1.1, dur * 0.25);

  const state = {
    scale: 1.04,
    tx: 0,
    ty: 0,
    rotateDeg: 0,
    clipInsetRight: 0,
    clipInsetLeft: 0,
    clipInsetTop: 0,
    irisPct: 100,
    sweepPct: -40,
    opacity: 1,
  };

  const tl = gsap.timeline({ paused: true });

  switch (styleId) {
    case "slow-zoom-out":
      state.scale = 1.18;
      tl.to(state, { scale: 1.02, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "pan-left":
      state.scale = 1.14;
      state.tx = 24;
      tl.to(state, { tx: -24, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "pan-right":
      state.scale = 1.14;
      state.tx = -24;
      tl.to(state, { tx: 24, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "pan-up":
      state.scale = 1.14;
      state.ty = 18;
      tl.to(state, { ty: -18, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "pan-down":
      state.scale = 1.14;
      state.ty = -18;
      tl.to(state, { ty: 18, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "diag-drift-ne":
      state.scale = 1.15;
      state.tx = -18;
      state.ty = 14;
      tl.to(state, { tx: 18, ty: -14, duration: dur, ease: "power1.inOut" }, 0);
      break;
    case "diag-drift-sw":
      state.scale = 1.15;
      state.tx = 18;
      state.ty = -14;
      tl.to(state, { tx: -18, ty: 14, duration: dur, ease: "power1.inOut" }, 0);
      break;
    case "perspective-tilt":
      state.scale = 1.12;
      state.rotateDeg = -1.6;
      tl.to(state, { rotateDeg: 1.2, scale: 1.06, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "floating-gallery":
      state.scale = 1.04;
      state.ty = 10;
      tl.to(state, { ty: -10, scale: 1.09, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "curtain-reveal":
      state.clipInsetRight = 100;
      state.scale = 1.08;
      tl.to(state, { clipInsetRight: 0, duration: revealDur, ease: "power3.out" }, 0);
      tl.to(state, { scale: 1.02, duration: dur, ease: "sine.out" }, 0);
      break;
    case "iris-reveal":
      state.irisPct = 10;
      state.scale = 1.1;
      tl.to(state, { irisPct: 100, duration: revealDur, ease: "power3.out" }, 0);
      tl.to(state, { scale: 1.03, duration: dur, ease: "sine.out" }, 0);
      break;
    case "diamond-mask":
      state.clipInsetLeft = 40;
      state.clipInsetRight = 40;
      tl.to(state, { clipInsetLeft: 0, clipInsetRight: 0, duration: revealDur, ease: "power3.out" }, 0);
      break;
    case "slide-panel-left":
      state.tx = 56;
      state.opacity = 0;
      tl.to(state, { tx: 0, opacity: 1, duration: revealDur, ease: "power3.out" }, 0);
      tl.to(state, { scale: 1.1, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "slide-panel-right":
      state.tx = -56;
      state.opacity = 0;
      tl.to(state, { tx: 0, opacity: 1, duration: revealDur, ease: "power3.out" }, 0);
      tl.to(state, { scale: 1.1, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "light-sweep":
      state.scale = 1.05;
      tl.to(state, { sweepPct: 140, duration: Math.min(2.2, dur * 0.6), ease: "power2.inOut" }, 0.2);
      tl.to(state, { scale: 1.12, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "depth-push":
      state.scale = 1.0;
      tl.to(state, { scale: 1.16, ty: -8, duration: dur, ease: "power2.inOut" }, 0);
      break;
    case "shutter-vertical":
      state.clipInsetTop = 100;
      tl.to(state, { clipInsetTop: 0, duration: revealDur, ease: "power3.out" }, 0);
      tl.to(state, { scale: 1.09, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "parallax-glide":
      state.scale = 1.14;
      state.tx = -20;
      state.ty = 8;
      tl.to(state, { tx: 20, ty: -8, duration: dur, ease: "sine.inOut" }, 0);
      break;
    case "collage-settle":
      state.rotateDeg = 2.2;
      state.scale = 1.08;
      tl.to(state, { rotateDeg: 0, scale: 1.02, duration: revealDur * 1.2, ease: "back.out(1.2)" }, 0);
      break;
    default:
      // slow-zoom-in
      state.scale = 1.02;
      tl.to(state, { scale: 1.14, tx: 8, duration: dur, ease: "sine.inOut" }, 0);
      break;
  }

  tl.time(t);
  tl.kill();
  return state;
}

module.exports = {
  IMAGE_ANIMATION_STYLES,
  chooseImageAnimation,
  sampleImageAnimation,
};
