import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

/**
 * Supports English and Hindi (Devanagari) fonts with kinetic word-by-word highlight.
 */
export const Subtitles: React.FC<{
  narration: string;
  durationInFrames: number;
  accent: string;
}> = ({ narration, durationInFrames, accent }) => {
  const frame = useCurrentFrame();
  const clean = String(narration || "").replace(/\s+/g, " ").trim();
  if (!clean) return null;

  const words = clean.split(" ");
  const perChunk = 10;
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += perChunk) {
    chunks.push(words.slice(i, i + perChunk));
  }

  const totalWords = Math.max(1, words.length);
  const globalWord = Math.min(
    totalWords - 1,
    Math.floor(
      interpolate(frame, [0, Math.max(1, durationInFrames)], [0, totalWords], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    )
  );

  const chunkIndex = Math.min(chunks.length - 1, Math.floor(globalWord / perChunk));
  const chunkStart = chunkIndex * perChunk;
  const activeChunk = chunks[chunkIndex] || [];

  return (
    <div
      style={{
        position: "absolute",
        left: "6%",
        right: "6%",
        bottom: "7%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          maxWidth: "90%",
          padding: "16px 30px",
          borderRadius: 18,
          backgroundColor: "rgba(5, 8, 22, 0.84)",
          border: `1.5px solid ${accent}44`,
          fontFamily: "'Noto Sans Devanagari', 'Inter', system-ui, sans-serif",
          textAlign: "center",
          boxShadow: "0 16px 40px rgba(0,0,0,0.48)",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 30,
            lineHeight: 1.45,
            fontWeight: 600,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "4px 8px",
          }}
        >
          {activeChunk.map((word, idx) => {
            const globalIdx = chunkStart + idx;
            const isCurrent = globalIdx === globalWord;
            const isSpoken = globalIdx < globalWord;
            return (
              <span
                key={`${chunkIndex}-${idx}`}
                style={{
                  color: isCurrent
                    ? "#060914"
                    : isSpoken
                      ? "#ffffff"
                      : "rgba(226,232,240,0.58)",
                  backgroundColor: isCurrent ? accent : "transparent",
                  padding: isCurrent ? "1px 9px" : "1px 2px",
                  borderRadius: 8,
                }}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
};
