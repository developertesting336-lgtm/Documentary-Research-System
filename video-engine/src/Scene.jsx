import { topicShots } from "./animations/topicShots";
import { TopicStage } from "./components/TopicStage";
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
  scene: inputScene,
  sceneIndex,
  totalScenes,
  documentaryTitle,
  durationInFrames,
  palette: videoPalette,
  environmentType = "general",
}) {
  // Studio can load a raw script without the Node export planner.
  const scene = React.useMemo(() => {
    if (inputScene.topicShots || inputScene.storyShots?.length) return inputScene;
    const shots = topicShots(inputScene, documentaryTitle || environmentType);
    if (!shots.length) return inputScene;
    const layout_mode = sceneIndex % 2 ? "split-right" : "split-left";
    return { ...inputScene, topicShots: shots,
      ai_elements: { ...inputScene.ai_elements, layout_mode } };
  }, [inputScene, documentaryTitle, environmentType, sceneIndex]);
  const palette = videoPalette || getScenePalette(sceneIndex);
  const resolvedEnvironment =
    scene?.ai_elements?.environment_type || environmentType || "general";
  const subjects = scene.topicShots?.length > 0;
  const audioSrc = scene.audio_file
    ? staticFile(`audio/${scene.audio_file}`)
    : null;

  return (
    <SceneTransition
      durationInFrames={durationInFrames}
      transition={scene.transition || "fade"}
      sceneIndex={sceneIndex}
      videoSeed={scene.video_seed || "framewrite"}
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
            {!subjects && <DynamicEnvironment
              environmentType={resolvedEnvironment}
              palette={palette}
              scene={scene}
              sceneIndex={sceneIndex}
              durationInFrames={durationInFrames}
            />}

            {/* 50-preset non-rotational Three.js + GSAP multi-layer background engine */}
            <AbsoluteFill style={{ opacity: subjects ? 0.38 : 1 }}>
              <ThreeScene3D
                scene={scene}
                sceneIndex={sceneIndex}
                palette={palette}
                durationInFrames={durationInFrames}
              />
            </AbsoluteFill>
            {subjects && <TopicStage shots={scene.topicShots} align={scene.ai_elements.layout_mode}
              palette={palette} durationInFrames={durationInFrames} index={sceneIndex} />}

            {/* Word reveals & animated data visualizations */}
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
