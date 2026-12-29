import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { computeSpringProgress } from "../animations/motion";
import { extractScriptElements } from "../animations/sceneMatcher";

function MotifGraphic({ type, frame, palette, size = 150 }) {
  const half = size / 2;

  if (type === "radar") {
    const sweepAngle = (frame * 3.2) % 360;
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
        <circle cx={half} cy={half} r={half - 8} fill="none" stroke={palette.accent} strokeWidth="1.2" opacity="0.32" />
        <circle cx={half} cy={half} r={half * 0.62} fill="none" stroke={palette.accent} strokeWidth="1" strokeDasharray="4 6" opacity="0.28" />
        <circle cx={half} cy={half} r={half * 0.28} fill="none" stroke={palette.secondary} strokeWidth="1" opacity="0.35" />
        <line x1={8} y1={half} x2={size - 8} y2={half} stroke={palette.accent} strokeWidth="0.8" opacity="0.2" />
        <line x1={half} y1={8} x2={half} y2={size - 8} stroke={palette.accent} strokeWidth="0.8" opacity="0.2" />
        <g transform={`rotate(${sweepAngle} ${half} ${half})`}>
          <line x1={half} y1={half} x2={half} y2={10} stroke={palette.accent} strokeWidth="2.2" opacity="0.85" />
          <path
            d={`M ${half} ${half} L ${half} 10 A ${half - 10} ${half - 10} 0 0 1 ${half + (half - 10) * 0.65} ${half - (half - 10) * 0.75} Z`}
            fill={palette.accent}
            opacity="0.16"
          />
        </g>
        <circle cx={half} cy={half} r="3.5" fill="#ffffff" />
      </svg>
    );
  }

  if (type === "waveform") {
    const count = 18;
    const gap = size / count;
    return (
      <svg width={size} height={size * 0.56} viewBox={`0 0 ${size} ${size * 0.56}`}>
        {Array.from({ length: count }).map((_, i) => {
          const h =
            10 +
            Math.abs(Math.sin(frame * 0.14 + i * 0.55) * Math.cos(frame * 0.06 + i * 0.2)) *
              (size * 0.42);
          return (
            <rect
              key={i}
              x={i * gap + gap * 0.22}
              y={(size * 0.56 - h) / 2}
              width={Math.max(2.5, gap * 0.5)}
              height={h}
              rx={3}
              fill={i % 3 === 0 ? palette.secondary : palette.accent}
              opacity={0.45 + (h / (size * 0.52)) * 0.45}
            />
          );
        })}
      </svg>
    );
  }

  if (type === "bars") {
    const bars = 7;
    const w = size / (bars * 1.45);
    const maxH = size * 0.68;
    return (
      <svg width={size} height={size * 0.8} viewBox={`0 0 ${size} ${size * 0.8}`}>
        <line x1={6} y1={size * 0.74} x2={size - 6} y2={size * 0.74} stroke={palette.accent} strokeWidth="1.2" opacity="0.35" />
        {Array.from({ length: bars }).map((_, i) => {
          const baseRatio = 0.28 + (i / bars) * 0.58;
          const wave = Math.sin(frame * 0.09 + i * 0.8) * 0.16;
          const h = Math.max(8, (baseRatio + wave) * maxH);
          const x = 10 + i * ((size - 20) / bars);
          return (
            <rect
              key={i}
              x={x}
              y={size * 0.74 - h}
              width={w}
              height={h}
              rx={3}
              fill={i === bars - 1 ? palette.highlight : i % 2 === 0 ? palette.accent : palette.secondary}
              opacity={0.38 + (i / bars) * 0.52}
            />
          );
        })}
      </svg>
    );
  }

  if (type === "orbit-dots") {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
        {[0.32, 0.56, 0.82].map((rRatio, idx) => {
          const r = half * rRatio;
          const speed = (idx % 2 === 0 ? 1 : -1) * (0.045 + idx * 0.015);
          const angle = frame * speed + idx * 1.8;
          const dx = half + Math.cos(angle) * r;
          const dy = half + Math.sin(angle) * r;
          return (
            <g key={idx}>
              <circle cx={half} cy={half} r={r} fill="none" stroke={palette.accent} strokeWidth="1" strokeDasharray="3 8" opacity="0.28" />
              <circle cx={dx} cy={dy} r={4.5 - idx * 0.5} fill={idx === 0 ? "#ffffff" : idx === 1 ? palette.accent : palette.secondary} opacity="0.9" />
            </g>
          );
        })}
        <circle cx={half} cy={half} r="5" fill={palette.accent} />
      </svg>
    );
  }

  if (type === "nodes") {
    const pts = [
      { x: 0.2, y: 0.28 },
      { x: 0.52, y: 0.16 },
      { x: 0.82, y: 0.36 },
      { x: 0.72, y: 0.78 },
      { x: 0.28, y: 0.72 },
      { x: 0.5, y: 0.5 },
    ].map((p, i) => ({
      x: p.x * size + Math.sin(frame * 0.05 + i) * 4,
      y: p.y * size + Math.cos(frame * 0.045 + i * 1.4) * 4,
    }));
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5]];
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {links.map(([a, b], i) => (
          <line
            key={i}
            x1={pts[a].x}
            y1={pts[a].y}
            x2={pts[b].x}
            y2={pts[b].y}
            stroke={palette.accent}
            strokeWidth="1.2"
            opacity="0.34"
          />
        ))}
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={i === 5 ? 6 : 4}
            fill={i === 5 ? "#ffffff" : i % 2 === 0 ? palette.accent : palette.secondary}
            opacity="0.9"
          />
        ))}
      </svg>
    );
  }

  if (type === "grid-pulse") {
    const cols = 5;
    const rows = 4;
    const cell = size / 6;
    return (
      <svg width={size} height={size * 0.8} viewBox={`0 0 ${size} ${size * 0.8}`}>
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const wave = Math.sin(frame * 0.1 + r * 0.7 + c * 0.6) * 0.5 + 0.5;
            return (
              <rect
                key={`${r}-${c}`}
                x={cell * 0.65 + c * cell}
                y={cell * 0.5 + r * cell}
                width={cell * 0.58}
                height={cell * 0.58}
                rx={4}
                fill={wave > 0.65 ? palette.accent : palette.secondary}
                opacity={0.14 + wave * 0.62}
              />
            );
          })
        )}
      </svg>
    );
  }

  if (type === "spark-trail") {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {Array.from({ length: 12 }).map((_, i) => {
          const p = ((frame * 0.018 + i / 12) % 1);
          const x = size * (0.14 + (i % 4) * 0.24) + Math.sin(p * Math.PI * 2 + i) * 10;
          const y = size * (1 - p);
          const alpha = Math.sin(p * Math.PI);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.5 + (i % 3) * 1.6}
              fill={i % 2 === 0 ? palette.accent : "#ffffff"}
              opacity={alpha * 0.8}
            />
          );
        })}
      </svg>
    );
  }

  // Default: concentric pulsing rings
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
      {[0, 1, 2].map((idx) => {
        const p = ((frame * 0.015 + idx / 3) % 1);
        const r = 14 + p * (half - 16);
        const alpha = (1 - p) * 0.72;
        return (
          <circle
            key={idx}
            cx={half}
            cy={half}
            r={r}
            fill="none"
            stroke={idx % 2 === 0 ? palette.accent : palette.secondary}
            strokeWidth="1.6"
            opacity={alpha}
          />
        );
      })}
      <circle cx={half} cy={half} r="4.5" fill="#ffffff" />
    </svg>
  );
}

/**
 * Borderless, prestige motion-graphics overlay powered by Google Gemini AI
 * (`scene.ai_elements`) with automatic fallback to local script extraction.
 */
export function ScriptElementsOverlay({
  scene,
  sceneIndex,
  palette,
  durationInFrames = 240,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFallback = extractScriptElements(scene);
  const ai = scene?.ai_elements || null;

  const keywords =
    Array.isArray(ai?.keywords) && ai.keywords.length > 0
      ? ai.keywords
      : localFallback.keywords;
  const motifs =
    Array.isArray(ai?.visual_motifs) && ai.visual_motifs.length > 0
      ? ai.visual_motifs
      : ["rings", "orbit-dots"];

  const startFrame = Math.min(
    Math.round(fps * (sceneIndex === 0 ? 3.1 : 2.3)),
    Math.round(durationInFrames * 0.42)
  );
  const endFrame = Math.max(startFrame + 36, durationInFrames - 18);

  const fadeIn = interpolate(frame, [startFrame, startFrame + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const fadeOut = interpolate(frame, [endFrame - 16, endFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const masterOpacity = Math.min(fadeIn, fadeOut);

  if (masterOpacity <= 0.01) return null;

  const narratorIsRight = sceneIndex % 2 === 1;
  const statSideRight = !narratorIsRight;
  const motifPop = computeSpringProgress(frame, fps, startFrame + 4, 16);

  const keywordSlots = [
    { top: "14%", left: "7%" },
    { top: "18%", right: "7%" },
    { top: "54%", left: narratorIsRight ? "8%" : undefined, right: narratorIsRight ? undefined : "8%" },
  ];

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: masterOpacity }}>
      {/* Animated AI-selected motif graphic (opposite side from narrator) */}
      <div
        style={{
          position: "absolute",
          top: "27%",
          left: statSideRight ? 88 : undefined,
          right: statSideRight ? undefined : 88,
          opacity: motifPop * 0.85,
          transform: `scale(${interpolate(motifPop, [0, 1], [0.8, 1]).toFixed(3)})`,
        }}
      >
        <MotifGraphic type={motifs[0]} frame={frame} palette={palette} size={156} />
      </div>

      {/* Subtle secondary motif near lower opposite corner */}
      {motifs[1] && (
        <div
          style={{
            position: "absolute",
            bottom: "18%",
            right: statSideRight ? 104 : undefined,
            left: statSideRight ? undefined : 104,
            opacity: motifPop * 0.65,
          }}
        >
          <MotifGraphic type={motifs[1]} frame={frame + 18} palette={palette} size={118} />
        </div>
      )}

      {/* Drifting Borderless AI Concept Keywords */}
      {keywords.map((word, idx) => {
        const slot = keywordSlots[idx % keywordSlots.length];
        const driftY = Math.sin(frame * 0.035 + idx * 1.9) * 8;
        const driftX = Math.cos(frame * 0.025 + idx * 1.3) * 6;
        const wp = computeSpringProgress(frame, fps, startFrame + 6 + idx * 6, 18);

        return (
          <div
            key={`${word}-${idx}`}
            style={{
              position: "absolute",
              ...slot,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              opacity: wp * 0.65,
              transform: `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0)`,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: idx % 2 === 0 ? palette.accent : palette.secondary,
                boxShadow: `0 0 12px ${palette.accent}`,
              }}
            />
            <span
              style={{
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: "0.28em",
                color: palette.highlight,
                textShadow: "0 2px 12px rgba(0,0,0,0.8)",
              }}
            >
              {word}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
