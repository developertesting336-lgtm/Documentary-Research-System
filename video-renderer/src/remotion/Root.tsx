import React from "react";
import { Composition } from "remotion";
import { Documentary, DocumentaryProps, computeTimeline } from "./Documentary";

const DEFAULT_PROPS: DocumentaryProps = {
  title: "Framewrite Documentary",
  aspectRatio: "16:9",
  width: 1920,
  height: 1080,
  fps: 30,
  captions: true,
  scenes: [
    {
      id: 1,
      section_title: "Technology & Innovation",
      narration: "Technology is transforming how businesses create and share stories across the world.",
      visual: "Rotating 3D globe and digital connections",
      audioDuration: 6,
      media: { type: "threejs", template: "globe" },
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Documentary"
      component={Documentary}
      durationInFrames={180}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => {
        const fps = props?.fps || 30;
        const width = props?.width || 1920;
        const height = props?.height || 1080;
        const timeline = computeTimeline(props?.scenes || [], fps);
        const totalFrames = timeline.reduce((sum, item) => sum + item.durationInFrames, 0);
        return {
          fps,
          width,
          height,
          durationInFrames: Math.max(fps, totalFrames),
        };
      }}
    />
  );
};
