import { gsap } from "gsap";

/**
 * Deterministic GSAP animation helper for Remotion.
 * Uses paused GSAP timelines scrubbed with `.time(seconds)` so every
 * headless-rendered frame is 100% frame-accurate, zero-jitter, and synced
 * to voiceover duration.
 */

export function sampleCameraRig(
  timeSec,
  durationSec,
  cameraMovement = "",
  sceneIndex = 0
) {
  const dur = Math.max(1, durationSec);
  const t = Math.max(0, Math.min(dur, timeSec));
  const mode = String(cameraMovement || "").toLowerCase();

  const state = {
    camZ: 880,
    camX: 0,
    camY: 0,
    roll: 0,
    glow: 0.22,
  };

  const tl = gsap.timeline({ paused: true });

  if (mode.includes("zoom out") || mode.includes("pull back")) {
    state.camZ = 580;
    tl.to(state, { camZ: 920, duration: dur, ease: "power2.inOut" }, 0);
  } else if (mode.includes("pan left")) {
    state.camX = 75;
    tl.to(state, { camX: -75, camZ: 680, duration: dur, ease: "sine.inOut" }, 0);
  } else if (mode.includes("pan right")) {
    state.camX = -75;
    tl.to(state, { camX: 75, camZ: 680, duration: dur, ease: "sine.inOut" }, 0);
  } else if (mode.includes("tilt up") || mode.includes("rise")) {
    state.camY = 48;
    tl.to(state, { camY: -48, camZ: 670, duration: dur, ease: "power2.inOut" }, 0);
  } else if (mode.includes("tilt down")) {
    state.camY = -48;
    tl.to(state, { camY: 48, camZ: 670, duration: dur, ease: "power2.inOut" }, 0);
  } else {
    const dir = sceneIndex % 2 === 0 ? 1 : -1;
    state.camZ = 910;
    state.camX = -26 * dir;
    tl.to(
      state,
      {
        camZ: 610,
        camX: 26 * dir,
        roll: 0.04 * dir,
        duration: dur,
        ease: "power2.inOut",
      },
      0
    );
  }

  // Smooth lighting / core glow intensity swell
  tl.to(state, { glow: 0.42, duration: dur * 0.45, ease: "sine.out" }, 0);
  tl.to(state, { glow: 0.24, duration: dur * 0.55, ease: "sine.inOut" }, dur * 0.45);

  tl.time(t);
  tl.kill();
  return state;
}

export function sampleSceneTransition(timeSec, durationSec, mode = "fade", fadeSec = 0.4) {
  const dur = Math.max(0.5, durationSec);
  const f = Math.min(fadeSec, dur * 0.3);
  const t = Math.max(0, Math.min(dur, timeSec));

  const state = {
    opacity: 0,
    x: mode.includes("slide") ? 88 : 0,
    scale: mode.includes("zoom") ? 1.08 : 1,
    wipeInset: mode.includes("wipe") ? 100 : 0,
  };

  const tl = gsap.timeline({ paused: true });

  tl.to(
    state,
    {
      opacity: 1,
      x: 0,
      scale: 1,
      wipeInset: 0,
      duration: f,
      ease: "power3.out",
    },
    0
  );

  tl.to(
    state,
    {
      opacity: 0,
      x: mode.includes("slide") ? -54 : 0,
      scale: mode.includes("zoom") ? 0.96 : 1,
      duration: f,
      ease: "power2.in",
    },
    Math.max(f, dur - f)
  );

  tl.time(t);
  tl.kill();
  return state;
}

export function sampleGsapEase(timeSec, startSec, durationSec, ease = "power3.out") {
  const state = { value: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(
    state,
    {
      value: 1,
      duration: Math.max(0.05, durationSec),
      ease,
    },
    Math.max(0, startSec)
  );
  tl.time(Math.max(0, timeSec));
  tl.kill();
  return state.value;
}
