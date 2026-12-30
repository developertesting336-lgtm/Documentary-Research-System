import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { getCameraTransform } from "../animations/motion";

const PARTICLE_SEEDS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  x: (i * 19.7 + 7) % 100,
  y: (i * 29.3 + 11) % 100,
  size: 2.2 + (i % 4) * 1.3,
  speed: 0.45 + (i % 5) * 0.22,
  alpha: 0.14 + (i % 3) * 0.08,
}));

/**
 * 100% procedural animated cinema backdrop (ZERO external images/photos).
 */
export function ProceduralBackdrop({
  palette,
  sceneIndex,
  cameraMovement,
  durationInFrames,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const motionFrame = frame * 30 / fps;
  const cameraTransform = getCameraTransform(
    frame,
    durationInFrames,
    cameraMovement
  );

  const gridOffset = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 128]);
  const pulse = interpolate(Math.sin(motionFrame * 0.055), [-1, 1], [0.88, 1.14]);
  const sweepX = interpolate(frame, [0, Math.max(1, durationInFrames)], [-30, 120]);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${palette.bgA} 0%, ${palette.bgB} 55%, ${palette.bgA} 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          transform: cameraTransform,
          transformOrigin: "center center",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 1120,
            height: 1120,
            borderRadius: "50%",
            right: sceneIndex % 2 === 0 ? -240 : undefined,
            left: sceneIndex % 2 !== 0 ? -240 : undefined,
            top: -220,
            background: `radial-gradient(circle, ${palette.glow} 0%, transparent 65%)`,
            transform: `scale(${pulse})`,
          }}
        />

        <div
          style={{
            position: "absolute",
            width: 860,
            height: 860,
            borderRadius: "50%",
            left: sceneIndex % 2 === 0 ? 80 : undefined,
            right: sceneIndex % 2 !== 0 ? 80 : undefined,
            bottom: -260,
            background: `radial-gradient(circle, ${palette.accentSoft} 0%, transparent 65%)`,
          }}
        />

        <div
          style={{
            position: "absolute",
            top: -200,
            bottom: -200,
            left: `${sweepX}%`,
            width: 280,
            transform: "rotate(22deg)",
            background: `linear-gradient(90deg, transparent, ${palette.accent}14, transparent)`,
          }}
        />

        <div
          style={{
            position: "absolute",
            inset: -140,
            opacity: 0.16,
            backgroundImage: `linear-gradient(${palette.accent}2e 1px, transparent 1px), linear-gradient(90deg, ${palette.accent}2e 1px, transparent 1px)`,
            backgroundSize: "92px 92px",
            backgroundPosition: `${gridOffset}px ${gridOffset * 0.45}px`,
            maskImage:
              "radial-gradient(ellipse at center, black 24%, transparent 78%)",
          }}
        />

        {PARTICLE_SEEDS.map((p) => {
          const yDrift = ((p.y - motionFrame * p.speed * 0.14) % 100 + 100) % 100;
          const xDrift = p.x + Math.sin(motionFrame * 0.03 + p.id) * 1.6;
          return (
            <div
              key={p.id}
              style={{
                position: "absolute",
                left: `${xDrift}%`,
                top: `${yDrift}%`,
                width: p.size,
                height: p.size,
                borderRadius: "50%",
                backgroundColor: p.id % 3 === 0 ? "#ffffff" : palette.accent,
                opacity: p.alpha,
              }}
            />
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 36%, rgba(4,6,14,0.68) 100%)",
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to top, rgba(4,6,14,0.88) 0%, rgba(4,6,14,0.12) 38%, rgba(4,6,14,0.45) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
}
