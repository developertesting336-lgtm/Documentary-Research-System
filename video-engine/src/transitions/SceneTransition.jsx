import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  chooseTransitionStyle,
  sampleTransition,
} from "../animations/background/TransitionManager";

/**
 * GSAP-powered scene transition wrapper supporting 20 distinct cinematic transitions.
 */
export function SceneTransition({
  children,
  durationInFrames,
  transition = "fade",
  sceneIndex = 0,
  videoSeed = "framewrite",
  fadeFrames = 12,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rawMode = String(transition || "").toLowerCase().trim();
  if (rawMode.includes("cut")) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const mode = chooseTransitionStyle(sceneIndex, rawMode, videoSeed);
  const timeSec = frame / Math.max(1, fps);
  const durSec = durationInFrames / Math.max(1, fps);
  const fadeSec = fadeFrames / Math.max(1, fps);

  const tr = sampleTransition(mode, timeSec, durSec, fadeSec);
  const transform =
    tr.x || tr.y || tr.scale !== 1
      ? `translate3d(${tr.x.toFixed(1)}px, ${tr.y.toFixed(1)}px, 0) scale(${tr.scale.toFixed(4)})`
      : "none";

  return (
    <AbsoluteFill
      style={{
        opacity: tr.opacity,
        transform,
        clipPath: tr.clipPath !== "none" ? tr.clipPath : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
