import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { getCameraTransform } from "../animations/motion";

const PARTICLE_SEEDS = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  x: (i * 19.7 + 7) % 100,
  y: (i * 29.3 + 11) % 100,
  size: 2.5 + (i % 4) * 1.5,
  speed: 0.55 + (i % 5) * 0.24,
  alpha: 0.16 + (i % 3) * 0.1,
}));

/**
 * Fast, high-impact animated documentary backdrop (no slow CPU blur filters).
 */
export function ProceduralBackdrop({
  palette,
  sceneIndex,
  cameraMovement,
  durationInFrames,
  imageSrc,
}) {
  const frame = useCurrentFrame();
  const cameraTransform = getCameraTransform(
    frame,
    durationInFrames,
    cameraMovement
  );

  const gridOffset = interpolate(frame, [0, durationInFrames], [0, 128]);
  const pulse = interpolate(Math.sin(frame * 0.06), [-1, 1], [0.85, 1.15]);
  const sweepX = interpolate(frame, [0, durationInFrames], [-30, 120]);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${palette.bgA} 0%, ${palette.bgB} 55%, ${palette.bgA} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Moving Camera Layer */}
      <AbsoluteFill
        style={{
          transform: cameraTransform,
          transformOrigin: "center center",
        }}
      >
        {imageSrc ? (
          <Img
            src={imageSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.5,
            }}
          />
        ) : null}

        {/* Smooth Radial Glow Orbs (GPU/CPU fast — no CSS blur filter) */}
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

        {/* Animated Diagonal Light Beam */}
        <div
          style={{
            position: "absolute",
            top: -200,
            bottom: -200,
            left: `${sweepX}%`,
            width: 280,
            transform: "rotate(22deg)",
            background: `linear-gradient(90deg, transparent, ${palette.accent}16, transparent)`,
          }}
        />

        {/* Parallax Architectural Grid */}
        <div
          style={{
            position: "absolute",
            inset: -140,
            opacity: 0.2,
            backgroundImage: `linear-gradient(${palette.accent}33 1px, transparent 1px), linear-gradient(90deg, ${palette.accent}33 1px, transparent 1px)`,
            backgroundSize: "92px 92px",
            backgroundPosition: `${gridOffset}px ${gridOffset * 0.45}px`,
            maskImage:
              "radial-gradient(ellipse at center, black 28%, transparent 80%)",
          }}
        />

        {/* Flowing Horizon Waves */}
        <svg
          viewBox="0 0 1920 1080"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0.25,
          }}
        >
          {[0, 1, 2].map((idx) => {
            const waveY = 740 + idx * 90;
            const shift = Math.sin(frame * 0.045 + idx * 1.2) * 42;
            return (
              <path
                key={idx}
                d={`M -120 ${waveY} Q 460 ${waveY - 80 + shift} 960 ${waveY} T 2040 ${waveY - shift}`}
                fill="none"
                stroke={idx % 2 === 0 ? palette.accent : palette.secondary}
                strokeWidth={idx === 1 ? 2.6 : 1.5}
              />
            );
          })}
        </svg>

        {/* Drifting Glowing Particles */}
        {PARTICLE_SEEDS.map((p) => {
          const yDrift = (p.y - frame * p.speed * 0.14 + 100) % 100;
          const xDrift = p.x + Math.sin(frame * 0.03 + p.id) * 1.6;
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

      {/* Editorial Vignette Overlay */}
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
