import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

/**
 * Dynamic scene transition wrapper driven by each scene's `transition` JSON field.
 * Supports: fade, dissolve, slide, wipe, zoom, cut.
 */
export function SceneTransition({
  children,
  durationInFrames,
  transition = "fade",
  fadeFrames = 14,
}) {
  const frame = useCurrentFrame();
  const mode = String(transition || "fade").toLowerCase();

  if (mode.includes("cut")) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const inProgress = interpolate(frame, [0, fadeFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const outProgress = interpolate(
    frame,
    [Math.max(0, durationInFrames - fadeFrames), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  const opacity = Math.min(inProgress, outProgress);
  let transform = "none";
  let clipPath = undefined;

  if (mode.includes("slide")) {
    const xIn = interpolate(inProgress, [0, 1], [90, 0]);
    const xOut = interpolate(outProgress, [0, 1], [-60, 0]);
    transform = `translate3d(${(xIn + xOut).toFixed(1)}px, 0, 0)`;
  } else if (mode.includes("zoom")) {
    const scaleIn = interpolate(inProgress, [0, 1], [1.08, 1]);
    const scaleOut = interpolate(outProgress, [0, 1], [0.97, 1]);
    transform = `scale(${(scaleIn * scaleOut).toFixed(4)})`;
  } else if (mode.includes("wipe")) {
    const rightInset = interpolate(inProgress, [0, 1], [100, 0]);
    clipPath = `inset(0 ${rightInset.toFixed(2)}% 0 0)`;
  }

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform,
        clipPath,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
