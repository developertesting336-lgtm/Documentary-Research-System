import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { computeSpringProgress } from "../animations/motion";

export function DocumentaryTypography({
  documentaryTitle,
  sceneNumber,
  totalScenes,
  sectionTitle,
  onScreenText,
  visualSuggestion,
  palette,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badgeProgress = computeSpringProgress(frame, fps, 3, 18);
  const lineProgress = computeSpringProgress(frame, fps, 14, 18);
  const calloutProgress = computeSpringProgress(frame, fps, 22, 16);

  const titleWords = String(sectionTitle || "").split(" ").filter(Boolean);
  const paddedNum = String(sceneNumber).padStart(2, "0");
  const paddedTotal = String(totalScenes).padStart(2, "0");

  return (
    <>
      {/* Left-side readability gradient scrim so headlines always pop */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: 1180,
          background:
            "linear-gradient(90deg, rgba(4,6,16,0.72) 0%, rgba(4,6,16,0.36) 62%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 132,
          left: 110,
          maxWidth: 940,
        }}
      >
        {/* Top Series Title */}
        <div
          style={{
            opacity: badgeProgress,
            transform: `translateY(${interpolate(badgeProgress, [0, 1], [-12, 0])}px)`,
            fontSize: 18,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.68)",
            fontWeight: 600,
            marginBottom: 20,
          }}
        >
          {documentaryTitle}
        </div>

        {/* Chapter Pill */}
        <div
          style={{
            opacity: badgeProgress,
            transform: `translateX(${interpolate(badgeProgress, [0, 1], [-24, 0])}px)`,
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: "10px 24px",
            borderRadius: 999,
            border: `1.5px solid ${palette.accent}77`,
            backgroundColor: palette.accentSoft,
            marginBottom: 28,
            boxShadow: `0 8px 28px ${palette.accent}22`,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              backgroundColor: palette.accent,
              boxShadow: `0 0 16px ${palette.accent}`,
            }}
          />
          <span
            style={{
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: palette.accent,
              textTransform: "uppercase",
            }}
          >
            Chapter {paddedNum} / {paddedTotal}
          </span>
        </div>

        {/* Word-by-Word Spring Headline */}
        <h1
          style={{
            margin: 0,
            fontSize: 80,
            lineHeight: 1.07,
            fontWeight: 700,
            letterSpacing: "-0.028em",
            color: "#ffffff",
            fontFamily: "Georgia, 'Times New Roman', serif",
            textShadow: "0 14px 42px rgba(0,0,0,0.55)",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 20px",
          }}
        >
          {titleWords.map((word, idx) => {
            const wp = computeSpringProgress(frame, fps, 6 + idx * 3, 15);
            return (
              <span
                key={idx}
                style={{
                  display: "inline-block",
                  opacity: wp,
                  transform: `translateY(${interpolate(wp, [0, 1], [42, 0])}px)`,
                }}
              >
                {word}
              </span>
            );
          })}
        </h1>

        {/* Animated Gradient Accent Divider */}
        <div
          style={{
            height: 5,
            width: interpolate(lineProgress, [0, 1], [0, 290]),
            background: `linear-gradient(90deg, ${palette.accent}, ${palette.secondary}, transparent)`,
            borderRadius: 999,
            marginTop: 30,
            marginBottom: 30,
            boxShadow: `0 0 18px ${palette.accent}66`,
          }}
        />

        {/* Lower-Third Callout Card */}
        {(onScreenText || visualSuggestion) && (
          <div
            style={{
              opacity: calloutProgress,
              transform: `translateY(${interpolate(calloutProgress, [0, 1], [26, 0])}px)`,
              display: "inline-flex",
              flexDirection: "column",
              gap: 10,
              maxWidth: 760,
              padding: "22px 30px",
              borderRadius: 20,
              borderLeft: `5px solid ${palette.accent}`,
              borderTop: "1px solid rgba(255,255,255,0.1)",
              borderRight: "1px solid rgba(255,255,255,0.08)",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(9, 13, 28, 0.78)",
              boxShadow: "0 20px 44px rgba(0,0,0,0.42)",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: palette.accent,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: palette.accent,
                }}
              />
              <span>Key Insight</span>
            </div>

            {onScreenText ? (
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  color: "#f8fafc",
                  lineHeight: 1.32,
                }}
              >
                {onScreenText}
              </div>
            ) : null}

            {visualSuggestion ? (
              <div
                style={{
                  fontSize: 17,
                  color: "rgba(226,232,240,0.78)",
                  lineHeight: 1.48,
                }}
              >
                {visualSuggestion}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}
