import { phrases } from "./animations/kinetic";
import { pickMotif } from "./animations/motifs";
import { getQualityMode } from "./engine/qualityModes";
import { getMorphPath, sampleMotionPath } from "./engine/morphLayer";
import { ThreeCinematicLayer } from "./engine/ThreeCinematicLayer";
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getScenePalette } from "./animations/motion";
import { SceneTransition } from "./transitions/SceneTransition";
import { KineticCanvas } from "./components/KineticCanvas";

const clean = value => String(value || "").trim().replace(/\s+/g, " ");

export function Scene({ scene, sceneIndex = 0, totalScenes, documentaryTitle,
  durationInFrames, palette = getScenePalette(sceneIndex), renderMode = "advanced" }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = durationInFrames / fps;
  const time = frame / fps;
  const qMode = getQualityMode(renderMode);
  const heading = clean(scene.section_title);
  const copy = clean(scene.narration) || clean(scene.on_screen_text) || heading || documentaryTitle || "";
  const beats = React.useMemo(() => phrases(copy, seconds), [copy, seconds]);
  const index = Math.max(0, beats.findLastIndex(beat => time >= beat.from));
  const beat = beats[index];
  const label = heading || clean(scene.on_screen_text);
  const showLabel = label && label.length <= 60 && !copy.toLowerCase().includes(label.toLowerCase());
  const counter = [sceneIndex + 1, totalScenes || 1].map(n => String(n).padStart(2, "0")).join(" / ");
  const mood = scene?.ai_elements?.mood || scene?.mood || "cinematic";

  const motif = React.useMemo(() => {
    const explicit = scene?.ai_elements?.motif || scene?.motif;
    const subjectText = [
      documentaryTitle,
      scene?.ai_elements?.environment_type,
      scene?.environment_type,
      scene?.section_title,
      scene?.narration,
      scene?.visual_suggestion,
    ].filter(Boolean).join(" ");
    return pickMotif({
      explicit,
      subjectText,
      sceneIndex,
      seed: scene?.video_seed || documentaryTitle || "framewrite",
    });
  }, [documentaryTitle, scene, sceneIndex]);

  const morphT = (Math.sin(time * 0.65 + sceneIndex) + 1) * 0.5;
  const morphD = qMode.useMorphLayer ? getMorphPath(sceneIndex, sceneIndex + 1, morphT) : null;
  const orb = qMode.useMorphLayer ? sampleMotionPath(sceneIndex, (time * 0.14) % 1) : null;

  return (
    <SceneTransition durationInFrames={durationInFrames} transition={scene.transition || "fade"}
      sceneIndex={sceneIndex} videoSeed={scene.video_seed || "framewrite"}>
      <AbsoluteFill style={{overflow:"hidden"}}>
        <KineticCanvas text={beat.text} label={showLabel ? counter + "     " + label : counter}
          seed={scene.video_seed || documentaryTitle} base={palette.bgA}
          palette={palette} motif={motif} mood={mood} renderMode={qMode.id}
          scene={sceneIndex} beat={index} time={time}
          elapsed={time-beat.from} duration={beat.to-beat.from} />
        {qMode.useMorphLayer && morphD && orb && (
          <svg
            viewBox="0 0 1920 1080"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <g transform={`translate(${sceneIndex % 2 === 0 ? 1710 : 210} 210) scale(0.9)`} opacity="0.22">
              <path d={morphD} fill="none" stroke={palette.accent} strokeWidth="2.5" />
            </g>
            <path d={orb.d} fill="none" stroke={palette.secondary} strokeWidth="1.5" strokeDasharray="8 14" opacity="0.2" />
            <circle cx={orb.x} cy={orb.y} r="16" fill={palette.accent} opacity="0.2" />
            <circle cx={orb.x} cy={orb.y} r="5" fill={palette.highlight} opacity="0.82" />
          </svg>
        )}
        {qMode.useThreeLayer && (
          <ThreeCinematicLayer
            palette={palette}
            sceneIndex={sceneIndex}
            usePostprocessing={qMode.usePostprocessing}
          />
        )}
        {scene.audio_file && <Audio src={staticFile(`audio/${scene.audio_file}`)} />}
      </AbsoluteFill>
    </SceneTransition>
  );
}
