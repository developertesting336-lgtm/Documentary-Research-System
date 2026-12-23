import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene, SceneItem } from "./Scene";
import { getPalette } from "./ThreeScene";

export interface DocumentaryProps {
  title: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
  fps?: number;
  captions?: boolean;
  music?: boolean;
  scenes: SceneItem[];
}

export function computeTimeline(scenes: SceneItem[], fps: number) {
  let cursor = 0;
  return scenes.map((scene) => {
    const audioSec = Math.max(2, Number(scene.audioDuration) || 5);
    const durationInFrames = Math.ceil(audioSec * fps);
    const from = cursor;
    cursor += durationInFrames;
    return { scene, from, durationInFrames };
  });
}

export const Documentary: React.FC<DocumentaryProps> = ({
  title,
  captions = true,
  scenes = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const timeline = computeTimeline(scenes, fps);

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const activeIdx = Math.max(
    0,
    timeline.findIndex((t) => frame >= t.from && frame < t.from + t.durationInFrames)
  );
  const palette = getPalette(activeIdx);

  return (
    <AbsoluteFill style={{ backgroundColor: "#04060e" }}>
      {timeline.map((entry, idx) => (
        <Sequence
          key={entry.scene.id || idx}
          from={entry.from}
          durationInFrames={entry.durationInFrames}
          name={`Scene ${entry.scene.id || idx + 1}`}
        >
          <Scene
            scene={entry.scene}
            sceneIndex={idx}
            totalScenes={timeline.length}
            documentaryTitle={title}
            durationInFrames={entry.durationInFrames}
            captions={captions}
          />
        </Sequence>
      ))}

      {/* Top Timeline Bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          backgroundColor: "rgba(255,255,255,0.12)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
