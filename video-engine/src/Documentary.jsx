import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Scene } from "./Scene";
import { getScenePalette } from "./animations/motion";

export function computeSceneFrames(script, fps) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  if (scenes.length === 0) return [];

  const totalOverride = Number(script?.duration_seconds) || 0;
  const rawDurations = scenes.map((scene) => {
    const sec = Number(scene.duration_seconds);
    return Number.isFinite(sec) && sec > 0 ? sec : 10;
  });

  const rawSum = rawDurations.reduce((a, b) => a + b, 0);
  const scale =
    totalOverride > 0 && rawSum > 0 ? totalOverride / rawSum : 1;

  let cursor = 0;
  return scenes.map((scene, index) => {
    const durationInFrames = Math.max(
      fps,
      Math.round(rawDurations[index] * scale * fps)
    );
    const from = cursor;
    cursor += durationInFrames;
    return {
      scene,
      from,
      durationInFrames,
    };
  });
}

function formatTimecode(frame, fps) {
  const totalSeconds = Math.floor(frame / fps);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const ff = frame % fps;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(ff).padStart(2, "0")}`;
}

export function Documentary({ script }) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const timeline = computeSceneFrames(script, fps);
  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames)],
    [0, 100],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // Smooth cinema fade-in & closing fade-to-black
  const globalFadeIn = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const globalFadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - 20), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const masterOpacity = Math.min(globalFadeIn, globalFadeOut);

  const activeEntryIndex = Math.max(
    0,
    timeline.findIndex(
      (entry) =>
        frame >= entry.from && frame < entry.from + entry.durationInFrames
    )
  );
  const activePalette = getScenePalette(activeEntryIndex);

  return (
    <AbsoluteFill style={{ backgroundColor: "#04060e" }}>
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {timeline.map((entry, index) => (
          <Sequence
            key={entry.scene.scene_number || index}
            from={entry.from}
            durationInFrames={entry.durationInFrames}
            name={`Scene ${entry.scene.scene_number || index + 1}: ${
              entry.scene.section_title || ""
            }`}
          >
            <Scene
              scene={entry.scene}
              sceneIndex={index}
              totalScenes={timeline.length}
              documentaryTitle={script?.title || "Documentary"}
              durationInFrames={entry.durationInFrames}
            />
          </Sequence>
        ))}

        {/* Subtle Editorial Frame Ticks (Cinema Viewfinder Accent) */}
        {[
          { top: 34, left: 34, borderTop: true, borderLeft: true },
          { top: 34, right: 34, borderTop: true, borderRight: true },
          { bottom: 34, left: 34, borderBottom: true, borderLeft: true },
          { bottom: 34, right: 34, borderBottom: true, borderRight: true },
        ].map((corner, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 26,
              height: 26,
              top: corner.top,
              bottom: corner.bottom,
              left: corner.left,
              right: corner.right,
              borderTop: corner.borderTop
                ? `2px solid ${activePalette.accent}55`
                : "none",
              borderBottom: corner.borderBottom
                ? `2px solid ${activePalette.accent}55`
                : "none",
              borderLeft: corner.borderLeft
                ? `2px solid ${activePalette.accent}55`
                : "none",
              borderRight: corner.borderRight
                ? `2px solid ${activePalette.accent}55`
                : "none",
              pointerEvents: "none",
            }}
          />
        ))}

        {/* Sleek Top Timeline Progress Bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 6,
            backgroundColor: "rgba(255,255,255,0.1)",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${activePalette.accent}, ${activePalette.secondary})`,
              boxShadow: `0 0 20px ${activePalette.accent}`,
            }}
          />
        </div>

        {/* Framewrite Brand Badge */}
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 110,
            display: "flex",
            alignItems: "center",
            gap: 12,
            opacity: 0.88,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: `linear-gradient(135deg, ${activePalette.accent}, ${activePalette.secondary})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#060914",
              fontWeight: 900,
              fontSize: 17,
              boxShadow: `0 6px 18px ${activePalette.accent}55`,
            }}
          >
            F
          </div>
          <span
            style={{
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#ffffff",
            }}
          >
            Framewrite
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: activePalette.accent,
              padding: "3px 10px",
              borderRadius: 99,
              background: `${activePalette.accent}1f`,
              border: `1px solid ${activePalette.accent}44`,
            }}
          >
            Original
          </span>
        </div>

        {/* Running Documentary Timecode (Bottom Right) */}
        <div
          style={{
            position: "absolute",
            bottom: 40,
            right: 76,
            fontFamily: "monospace",
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: "0.1em",
            color: "rgba(226,232,240,0.62)",
          }}
        >
          TC {formatTimecode(frame, fps)}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
