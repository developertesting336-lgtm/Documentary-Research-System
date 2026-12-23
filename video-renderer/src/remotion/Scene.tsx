import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeScene, getPalette } from "./ThreeScene";
import { Subtitles } from "./Subtitles";
import { Transitions } from "./Transitions";

export interface SceneItem {
  id: number;
  section_title?: string;
  narration: string;
  visual?: string;
  camera?: string;
  transition?: string;
  on_screen_text?: string;
  audioDuration?: number;
  audioRelPath?: string | null;
  mediaRelPath?: string | null;
  media?: {
    type: string;
    template?: string | null;
  };
}

export const Scene: React.FC<{
  scene: SceneItem;
  sceneIndex: number;
  totalScenes: number;
  documentaryTitle: string;
  durationInFrames: number;
  captions: boolean;
}> = ({
  scene,
  sceneIndex,
  totalScenes,
  documentaryTitle,
  durationInFrames,
  captions,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const palette = getPalette(sceneIndex);

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cam = String(scene.camera || "slow zoom").toLowerCase();
  const scale = cam.includes("zoom out")
    ? interpolate(progress, [0, 1], [1.14, 1.02])
    : interpolate(progress, [0, 1], [1.02, 1.14]);
  const panX = cam.includes("pan right")
    ? interpolate(progress, [0, 1], [-24, 24])
    : cam.includes("pan left")
      ? interpolate(progress, [0, 1], [24, -24])
      : 0;

  const titleSpring = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 16 } });
  const heading = scene.section_title || `Scene ${scene.id || sceneIndex + 1}`;
  const mediaType = scene.media?.type || "threejs";

  return (
    <Transitions durationInFrames={durationInFrames} transition={scene.transition}>
      <AbsoluteFill
        style={{
          background: `linear-gradient(135deg, ${palette.bgA}, ${palette.bgB})`,
          overflow: "hidden",
        }}
      >
        {/* Background Layer: Stock Video / Stock Image / Three.js 3D */}
        {mediaType === "video" && scene.mediaRelPath ? (
          <AbsoluteFill style={{ transform: `scale(${scale}) translateX(${panX}px)` }}>
            <OffthreadVideo
              src={staticFile(scene.mediaRelPath)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.72 }}
            />
          </AbsoluteFill>
        ) : mediaType === "image" && scene.mediaRelPath ? (
          <AbsoluteFill style={{ transform: `scale(${scale}) translateX(${panX}px)` }}>
            <Img
              src={staticFile(scene.mediaRelPath)}
              style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.7 }}
            />
          </AbsoluteFill>
        ) : (
          <ThreeScene
            template={scene.media?.template || "globe"}
            sceneIndex={sceneIndex}
            durationInFrames={durationInFrames}
            width={width}
            height={height}
          />
        )}

        {/* Readability Overlay Scrim */}
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(90deg, rgba(4,6,18,0.82) 0%, rgba(4,6,18,0.42) 55%, rgba(4,6,18,0.22) 100%)",
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to top, rgba(4,6,18,0.88) 0%, transparent 40%, rgba(4,6,18,0.45) 100%)",
          }}
        />

        {/* Animated Title & Lower Third */}
        <div
          style={{
            position: "absolute",
            top: "15%",
            left: "6%",
            maxWidth: "56%",
            opacity: titleSpring,
            transform: `translateY(${interpolate(titleSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          <div
            style={{
              fontSize: 18,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.68)",
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {documentaryTitle}
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "7px 18px",
              borderRadius: 999,
              border: `1.5px solid ${palette.primary}66`,
              backgroundColor: `${palette.primary}22`,
              color: palette.primary,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginBottom: 20,
            }}
          >
            Scene {String(scene.id || sceneIndex + 1).padStart(2, "0")} /{" "}
            {String(totalScenes).padStart(2, "0")}
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: width >= 1200 ? 68 : 50,
              lineHeight: 1.08,
              color: "#ffffff",
              fontFamily: "Georgia, 'Times New Roman', serif",
              textShadow: "0 10px 30px rgba(0,0,0,0.45)",
            }}
          >
            {heading}
          </h1>

          {(scene.on_screen_text || scene.visual) && (
            <div
              style={{
                marginTop: 24,
                padding: "14px 22px",
                borderLeft: `4px solid ${palette.primary}`,
                backgroundColor: "rgba(8,12,26,0.72)",
                borderRadius: 12,
                color: "#e2e8f0",
                fontSize: 21,
                lineHeight: 1.4,
              }}
            >
              {scene.on_screen_text || scene.visual}
            </div>
          )}
        </div>

        {/* Synchronized Subtitles */}
        {captions && (
          <Subtitles
            narration={scene.narration}
            durationInFrames={durationInFrames}
            accent={palette.primary}
          />
        )}

        {/* Narration Audio Track */}
        {scene.audioRelPath && <Audio src={staticFile(scene.audioRelPath)} />}
      </AbsoluteFill>
    </Transitions>
  );
};
