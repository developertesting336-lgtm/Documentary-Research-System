import React from "react";
import { Composition } from "remotion";
import { Documentary, computeSceneFrames, getIntroFrames } from "./Documentary";
import defaultScript from "../input/script.json";

const DEFAULT_FPS = 30;
const DEFAULT_WIDTH = 1920;
const DEFAULT_HEIGHT = 1080;

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="Documentary"
        component={Documentary}
        durationInFrames={900}
        fps={DEFAULT_FPS}
        width={DEFAULT_WIDTH}
        height={DEFAULT_HEIGHT}
        defaultProps={{
          script: defaultScript,
        }}
        calculateMetadata={({ props }) => {
          const script = props?.script || defaultScript;
          const timeline = computeSceneFrames(script, DEFAULT_FPS);
          const introFrames = getIntroFrames(script, DEFAULT_FPS);
          const totalFrames =
            introFrames +
            timeline.reduce((sum, entry) => sum + entry.durationInFrames, 0);

          return {
            durationInFrames: Math.max(DEFAULT_FPS, totalFrames),
            fps: DEFAULT_FPS,
            width: DEFAULT_WIDTH,
            height: DEFAULT_HEIGHT,
          };
        }}
      />
    </>
  );
}
