import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

/**
 * Studio-grade word-by-word karaoke subtitle bar with an animated pill highlight
 * and thin scene caption progress bar.
 */
export function SubtitlesBar({ narration, durationInFrames, palette }) {
  const frame = useCurrentFrame();
  const cleanText = String(narration || "").replace(/\s+/g, " ").trim();
  if (!cleanText) return null;

  const words = cleanText.split(" ");
  const wordsPerChunk = 10;
  const chunks = [];

  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk));
  }

  const totalWords = Math.max(1, words.length);
  const globalWordFloat = interpolate(
    frame,
    [0, Math.max(1, durationInFrames)],
    [0, totalWords],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const activeGlobalWord = Math.min(totalWords - 1, Math.floor(globalWordFloat));

  const activeChunkIndex = Math.min(
    chunks.length - 1,
    Math.floor(activeGlobalWord / wordsPerChunk)
  );
  const chunkStartWord = activeChunkIndex * wordsPerChunk;
  const activeChunkWords = chunks[activeChunkIndex] || [];

  const chunkDurationFrames = Math.max(1, durationInFrames / chunks.length);
  const localFrame = frame - activeChunkIndex * chunkDurationFrames;
  const chunkPct = interpolate(localFrame, [0, chunkDurationFrames], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const captionOpacity = interpolate(
    localFrame,
    [0, 6, Math.max(7, chunkDurationFrames - 6), chunkDurationFrames],
    [0, 1, 1, 0.3],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 110,
        right: 110,
        bottom: 72,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          opacity: captionOpacity,
          maxWidth: 1360,
          padding: "20px 40px 24px",
          borderRadius: 20,
          backgroundColor: "rgba(5, 8, 22, 0.86)",
          border: `1.5px solid ${palette.accent}44`,
          textAlign: "center",
          boxShadow: "0 20px 48px rgba(0,0,0,0.52)",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 33,
            lineHeight: 1.48,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: "6px 8px",
          }}
        >
          {activeChunkWords.map((word, idx) => {
            const globalIdx = chunkStartWord + idx;
            const isCurrent = globalIdx === activeGlobalWord;
            const isSpoken = globalIdx < activeGlobalWord;
            return (
              <span
                key={`${activeChunkIndex}-${idx}`}
                style={{
                  color: isCurrent
                    ? "#060914"
                    : isSpoken
                      ? "#ffffff"
                      : "rgba(226,232,240,0.55)",
                  backgroundColor: isCurrent ? palette.accent : "transparent",
                  padding: isCurrent ? "2px 10px" : "2px 2px",
                  borderRadius: 10,
                  transform: isCurrent ? "scale(1.06)" : "scale(1)",
                  display: "inline-block",
                  boxShadow: isCurrent ? `0 0 22px ${palette.accent}88` : "none",
                }}
              >
                {word}
              </span>
            );
          })}
        </p>

        {/* Bottom Caption Progress Line */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 4,
            backgroundColor: "rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${chunkPct}%`,
              background: `linear-gradient(90deg, ${palette.accent}, ${palette.secondary})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
