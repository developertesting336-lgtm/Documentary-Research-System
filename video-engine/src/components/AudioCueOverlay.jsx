import React from "react";
import { useCurrentFrame } from "remotion";

const BARS = [0.4, 0.85, 0.55, 1, 0.65, 0.9, 0.5];

/**
 * Subtle documentary edit indicator with animated waveform and audio cue metadata.
 */
export function AudioCueOverlay({ backgroundMusic, soundEffects, palette }) {
  const frame = useCurrentFrame();
  if (!backgroundMusic && !soundEffects) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 64,
        right: 90,
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "12px 20px",
        borderRadius: 14,
        backgroundColor: "rgba(8, 12, 26, 0.55)",
        border: "1px solid rgba(255,255,255,0.12)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 4,
          height: 24,
        }}
      >
        {BARS.map((base, idx) => {
          const wave = Math.abs(Math.sin(frame * 0.16 + idx * 0.9));
          const h = Math.max(5, Math.round((0.35 + wave * 0.65) * base * 24));
          return (
            <div
              key={idx}
              style={{
                width: 4,
                height: h,
                borderRadius: 99,
                backgroundColor: palette.accent,
              }}
            />
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {backgroundMusic ? (
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "rgba(248,250,252,0.88)",
              maxWidth: 280,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {backgroundMusic}
          </span>
        ) : null}
        {soundEffects ? (
          <span
            style={{
              fontSize: 12,
              color: "rgba(203,213,225,0.7)",
              maxWidth: 280,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            SFX: {soundEffects}
          </span>
        ) : null}
      </div>
    </div>
  );
}
