import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { phrases } from "./animations/kinetic";
import { getScenePalette } from "./animations/motion";
import { directionFor, syncPhrases } from "./engine/direction";
import { SceneTransition } from "./transitions/SceneTransition";
import { KineticCanvas } from "./components/KineticCanvas";

export function Scene({
  scene,
  sceneIndex = 0,
  totalScenes,
  documentaryTitle,
  durationInFrames,
  palette = getScenePalette(sceneIndex),
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = durationInFrames / fps;
  const time = frame / fps;
  const seed = scene.video_seed || documentaryTitle || "framewrite";
  const d = useMemo(
    () => scene.direction || directionFor(scene, sceneIndex, seed),
    [scene, sceneIndex, seed],
  );
  const copy = String(
    scene.narration || scene.on_screen_text || scene.section_title || documentaryTitle || "",
  )
    .trim()
    .replace(/\s+/g, " ");
  const beats = useMemo(
    () => syncPhrases(phrases(copy, seconds), scene.word_timings, seconds),
    [copy, seconds, scene.word_timings],
  );
  const index = Math.max(
    0,
    beats.findLastIndex((b) => time >= b.from),
  );
  const beat = beats[index];
  const elapsed = time - beat.from;
  const duration = beat.to - beat.from;
  const heading = String(scene.section_title || "").trim();
  const label = [
    String(sceneIndex + 1).padStart(2, "0") + " / " + String(totalScenes || 1).padStart(2, "0"),
    heading.length <= 58 ? heading : "",
  ]
    .filter(Boolean)
    .join("     ");
  const colors = { ...palette, ...d.palette };

  return (
    <SceneTransition
      durationInFrames={durationInFrames}
      sceneIndex={sceneIndex}
      videoSeed={seed}
      transition={d.transition || scene.transition || "fade"}
    >
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <KineticCanvas
          seed={seed}
          scene={sceneIndex}
          time={time}
          beat={index}
          elapsed={elapsed}
          duration={duration}
          palette={colors}
          motif={null}
          renderMode="clean"
          text={beat.text}
          label={label}
          side={null}
          focus={d.focus}
          typography={d.typography}
        />
        {scene.audio_file && <Audio src={staticFile("audio/" + scene.audio_file)} />}
      </AbsoluteFill>
    </SceneTransition>
  );
}
