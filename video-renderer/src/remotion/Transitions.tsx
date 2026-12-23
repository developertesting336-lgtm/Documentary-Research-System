import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

export const Transitions: React.FC<{
  children: React.ReactNode;
  durationInFrames: number;
  transition?: string;
}> = ({ children, durationInFrames, transition = "fade" }) => {
  const frame = useCurrentFrame();
  const mode = String(transition || "fade").toLowerCase();
  const fadeFrames = Math.min(12, Math.max(4, Math.floor(durationInFrames / 6)));

  const fadeIn = interpolate(frame, [0, fadeFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - fadeFrames), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  let transform = "none";
  let clipPath: string | undefined;

  if (mode.includes("slide")) {
    const x = interpolate(fadeIn, [0, 1], [70, 0]);
    transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
  } else if (mode.includes("zoom")) {
    const s = interpolate(fadeIn, [0, 1], [1.06, 1]);
    transform = `scale(${s.toFixed(4)})`;
  } else if (mode.includes("wipe")) {
    const right = interpolate(fadeIn, [0, 1], [100, 0]);
    clipPath = `inset(0 ${right.toFixed(1)}% 0 0)`;
  }

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        transform,
        clipPath,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
