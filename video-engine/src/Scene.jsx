import { StoryCanvas } from "./components/StoryCanvas";
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { getScenePalette } from "./animations/motion";
import { SceneTransition } from "./transitions/SceneTransition";
import { ProceduralBackdrop } from "./components/ProceduralBackdrop";
import { DynamicEnvironment } from "./components/DynamicEnvironment";
import { ThreeScene3D } from "./components/ThreeScene3D";
import { DocumentaryTypography } from "./components/DocumentaryTypography";

/**
 * 100% procedural Three.js + GSAP documentary scene.
 * Zero external images, zero cartoon presenter, zero rotating circular rings,
 * zero floating keyword clutter.
 */
export function Scene({
  scene,
  sceneIndex,
  totalScenes,
  documentaryTitle,
  durationInFrames,
  palette: videoPalette,
  environmentType = "general",
}) {
  const palette = videoPalette || getScenePalette(sceneIndex);
  const resolvedEnvironment =
    scene?.ai_elements?.environment_type || environmentType || "general";
  const audioSrc = scene.audio_file
    ? staticFile(`audio/${scene.audio_file}`)
    : null;

  return (
    <SceneTransition
      durationInFrames={durationInFrames}
      transition={scene.transition || "fade"}
      sceneIndex={sceneIndex}
      videoSeed={scene.video_seed || "framewrite"}
      fadeFrames={12}
    >
      <AbsoluteFill>
        {scene.storyShots?.length ? (
          <StoryCanvas
            shots={scene.storyShots}
            durationInFrames={durationInFrames}
          />
        ) : (
          <>
            {/* 100% procedural atmospheric backdrop (no photos) */}
            <ProceduralBackdrop
              palette={palette}
              sceneIndex={sceneIndex}
              cameraMovement={scene.camera_movement}
              durationInFrames={durationInFrames}
            />

            {/* Topic-specific procedural 3D environment with multi-style variation */}
            <DynamicEnvironment
              environmentType={resolvedEnvironment}
              palette={palette}
              scene={scene}
              sceneIndex={sceneIndex}
              durationInFrames={durationInFrames}
            />

            {/* 50-preset non-rotational Three.js + GSAP multi-layer background engine */}
            <ThreeScene3D
              scene={scene}
              sceneIndex={sceneIndex}
              palette={palette}
              durationInFrames={durationInFrames}
            />

            {/* 35-preset GSAP kinetic typography & animated data visualizations */}
            <DocumentaryTypography
              scene={scene}
              documentaryTitle={documentaryTitle}
              sceneNumber={scene.scene_number || sceneIndex + 1}
              totalScenes={totalScenes}
              sectionTitle={scene.section_title || `Scene ${sceneIndex + 1}`}
              onScreenText={scene.on_screen_text}
              palette={palette}
              durationInFrames={durationInFrames}
            />
          </>
        )}
        {audioSrc ? <Audio src={audioSrc} /> : null}
      </AbsoluteFill>
    </SceneTransition>
  );
}
