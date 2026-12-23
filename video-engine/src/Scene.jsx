import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { getScenePalette } from "./animations/motion";
import { SceneTransition } from "./transitions/SceneTransition";
import { ProceduralBackdrop } from "./components/ProceduralBackdrop";
import { ThreeScene3D } from "./components/ThreeScene3D";
import { AnimatedCharacter } from "./components/AnimatedCharacter";
import { DocumentaryTypography } from "./components/DocumentaryTypography";
import { AudioCueOverlay } from "./components/AudioCueOverlay";
import { SubtitlesBar } from "./components/SubtitlesBar";

export function Scene({
  scene,
  sceneIndex,
  totalScenes,
  documentaryTitle,
  durationInFrames,
}) {
  const palette = getScenePalette(sceneIndex);
  const imageSrc = scene.image_file
    ? staticFile(`images/${scene.image_file}`)
    : null;
  const audioSrc = scene.audio_file
    ? staticFile(`audio/${scene.audio_file}`)
    : null;

  return (
    <SceneTransition
      durationInFrames={durationInFrames}
      transition={scene.transition || "fade"}
      fadeFrames={14}
    >
      <AbsoluteFill>
        <ProceduralBackdrop
          palette={palette}
          sceneIndex={sceneIndex}
          cameraMovement={scene.camera_movement}
          durationInFrames={durationInFrames}
          imageSrc={imageSrc}
        />

        <div style={{ opacity: 0.34 }}>
          <ThreeScene3D
            sceneIndex={sceneIndex}
            palette={palette}
            durationInFrames={durationInFrames}
          />
        </div>

        <AnimatedCharacter sceneIndex={sceneIndex} palette={palette} />

        <AudioCueOverlay
          backgroundMusic={scene.background_music}
          soundEffects={scene.sound_effects}
          palette={palette}
        />

        <DocumentaryTypography
          documentaryTitle={documentaryTitle}
          sceneNumber={scene.scene_number || sceneIndex + 1}
          totalScenes={totalScenes}
          sectionTitle={scene.section_title || `Scene ${sceneIndex + 1}`}
          onScreenText={scene.on_screen_text}
          visualSuggestion={scene.visual_suggestion}
          palette={palette}
        />

        <SubtitlesBar
          narration={scene.narration}
          durationInFrames={durationInFrames}
          palette={palette}
        />

        {audioSrc ? <Audio src={audioSrc} /> : null}
      </AbsoluteFill>
    </SceneTransition>
  );
}
