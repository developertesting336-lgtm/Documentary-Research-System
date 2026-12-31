import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Scene } from "./Scene";
import { DocumentaryIntro } from "./components/DocumentaryIntro";
import { resolveVideoTheme } from "./animations/motion";

export const INTRO_DURATION_SECONDS = 2.2;

export function getIntroFrames(script, fps) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  return scenes.length >= 2 ? Math.round(INTRO_DURATION_SECONDS * fps) : 0;
}

export function computeSceneFrames(script, fps) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  if (scenes.length === 0) return [];

  const hasSyncedAudio = scenes.some((scene) => Boolean(scene.audio_file));
  const totalOverride = hasSyncedAudio ? 0 : Number(script?.duration_seconds) || 0;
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

export function Documentary({ script }) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const timeline = computeSceneFrames(script, fps);
  const introFrames = getIntroFrames(script, fps);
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
  const globalFadeIn = interpolate(frame, [0, fps * 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const globalFadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - fps * 22 / 30), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const masterOpacity = Math.min(globalFadeIn, globalFadeOut);
  const palette = resolveVideoTheme(script);

  return (
    <AbsoluteFill key={script.job_id || script.video_seed} style={{ backgroundColor: palette.bgA }}>
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {introFrames > 0 && (
          <Sequence from={0} durationInFrames={introFrames} name="Documentary Intro">
            <DocumentaryIntro
              title={script?.title || "Documentary"}
              subtitle={
                script?.logline ||
                script?.summary ||
                script?.scenes?.[0]?.section_title ||
                ""
              }
              palette={palette}
              introStyle={script?.visual_identity?.introStyle}
              videoSeed={script?.video_seed || script?.title || "framewrite"}
              durationInFrames={introFrames}
            />
          </Sequence>
        )}

        {timeline.map((entry, index) => (
          <Sequence
            key={index}
            from={introFrames + entry.from}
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
              palette={palette}
              renderMode={script?.render_mode || "advanced"}
              environmentType={script?.environment_type || "general"}
            />
          </Sequence>
        ))}

        {/* Ultra-minimal cinema hairline progress bar at the very bottom */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 3,
            backgroundColor: "rgba(255,255,255,0.06)",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${palette.accent}, ${palette.secondary})`,
              boxShadow: `0 0 14px ${palette.accent}`,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
