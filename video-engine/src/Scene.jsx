import { phrases } from "./animations/kinetic";
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getScenePalette } from "./animations/motion";
import { SceneTransition } from "./transitions/SceneTransition";
import { KineticCanvas } from "./components/KineticCanvas";

const clean = value => String(value || "").trim().replace(/\s+/g, " ");

export function Scene({ scene, sceneIndex = 0, totalScenes, documentaryTitle,
  durationInFrames, palette = getScenePalette(sceneIndex) }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = durationInFrames / fps;
  const time = frame / fps;
  const heading = clean(scene.section_title);
  const copy = clean(scene.narration) || clean(scene.on_screen_text) || heading || documentaryTitle || "";
  const beats = React.useMemo(() => phrases(copy, seconds), [copy, seconds]);
  const index = Math.max(0, beats.findLastIndex(beat => time >= beat.from));
  const beat = beats[index];
  const label = heading || clean(scene.on_screen_text);
  const showLabel = label && label.length <= 60 && !copy.toLowerCase().includes(label.toLowerCase());
  const counter = [sceneIndex + 1, totalScenes || 1].map(n => String(n).padStart(2, "0")).join(" / ");

  return (
    <SceneTransition durationInFrames={durationInFrames} transition={scene.transition || "fade"}
      sceneIndex={sceneIndex} videoSeed={scene.video_seed || "framewrite"}>
      <AbsoluteFill style={{overflow:"hidden"}}>
        <KineticCanvas text={beat.text} label={showLabel ? counter + "     " + label : counter}
          seed={scene.video_seed || documentaryTitle} base={palette.bgA}
          scene={sceneIndex} beat={index} time={time}
          elapsed={time-beat.from} duration={beat.to-beat.from} />
        {scene.audio_file && <Audio src={staticFile(`audio/${scene.audio_file}`)} />}
      </AbsoluteFill>
    </SceneTransition>
  );
}
