import * as THREE from "three";
import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { drawStory } from "../animations/aiStory";

export function StoryCanvas({ shots, durationInFrames }) {
  const ref = useRef(null);
  const { fps, width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const time = frame / fps;
    const index = Math.max(
      0,
      shots.findLastIndex((s) => s.at <= time),
    );
    const shot = shots[index];
    const end = shots[index + 1]?.at ?? durationInFrames / fps;
    drawStory(
      ref.current.getContext("2d"),
      { ...shot, last: index === shots.length - 1 },
      time - shot.at,
      Math.max(0.1, end - shot.at),
      shot.variant,
      THREE,
    );
  }, [frame, fps, durationInFrames, shots]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
