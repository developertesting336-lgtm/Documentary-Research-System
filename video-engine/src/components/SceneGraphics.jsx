import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { computeSpringProgress } from "../animations/motion";

/**
 * Distinct, continuously animated documentary motion-graphic centerpiece
 * rendered on the right side of each scene (Vox / explainer style).
 */
export function SceneGraphics({ sceneIndex, palette, durationInFrames }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = computeSpringProgress(frame, fps, 6, 16);
  const variant = sceneIndex % 4;
  const spin = interpolate(frame, [0, durationInFrames], [0, 360]);
  const slowSpin = spin * 0.25;

  return (
    <div
      style={{
        position: "absolute",
        right: 90,
        top: 170,
        width: 560,
        height: 560,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.84, 1])}) translateY(${interpolate(
          enter,
          [0, 1],
          [32, 0]
        )}px)`,
        pointerEvents: "none",
      }}
    >
      {/* Variant 0: Orbital Radar & Data Telemetry */}
      {variant === 0 && (
        <svg viewBox="0 0 560 560" width="560" height="560">
          <defs>
            <radialGradient id={`rad-${sceneIndex}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={palette.accent} stopOpacity="0.24" />
              <stop offset="65%" stopColor={palette.secondary} stopOpacity="0.06" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <circle cx="280" cy="280" r="260" fill={`url(#rad-${sceneIndex})`} />

          <g transform={`translate(280 280)`}>
            <circle r="220" fill="none" stroke={palette.accent} strokeWidth="1.5" opacity="0.28" />
            <circle
              r="180"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="2"
              strokeDasharray="18 14"
              transform={`rotate(${slowSpin})`}
              opacity="0.65"
            />
            <circle r="130" fill="none" stroke={palette.accent} strokeWidth="1.5" opacity="0.45" />
            <circle
              r="76"
              fill="none"
              stroke={palette.accent}
              strokeWidth="2.5"
              strokeDasharray="60 40"
              transform={`rotate(${-slowSpin * 1.8})`}
            />

            {/* Sweeping radar line */}
            <g transform={`rotate(${slowSpin * 2.2})`}>
              <line x1="0" y1="0" x2="215" y2="0" stroke={palette.accent} strokeWidth="2.5" opacity="0.85" />
              <path d="M 0 0 L 215 0 A 215 215 0 0 0 185 -108 Z" fill={palette.accent} opacity="0.12" />
            </g>

            {/* Orbiting nodes */}
            {[0, 1, 2, 3].map((idx) => {
              const angle = ((idx * 90 + slowSpin * 1.2) * Math.PI) / 180;
              const radius = idx % 2 === 0 ? 180 : 130;
              const cx = Math.cos(angle) * radius;
              const cy = Math.sin(angle) * radius;
              const pulseR = 6 + Math.abs(Math.sin(frame * 0.08 + idx)) * 5;
              return (
                <g key={idx}>
                  <circle cx={cx} cy={cy} r={pulseR + 6} fill={palette.accent} opacity="0.18" />
                  <circle cx={cx} cy={cy} r={pulseR * 0.65} fill={idx % 2 === 0 ? palette.accent : "#fff"} />
                </g>
              );
            })}

            <circle r="14" fill={palette.accent} />
            <circle r="24" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.55" />
          </g>
        </svg>
      )}

      {/* Variant 1: Animated Story Timeline & Traveling Signal */}
      {variant === 1 && (
        <div
          style={{
            width: "100%",
            padding: 36,
            borderRadius: 28,
            background: "rgba(10,14,28,0.62)",
            border: `1px solid ${palette.accent}44`,
            boxShadow: `0 24px 60px rgba(0,0,0,0.45)`,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: palette.accent,
              marginBottom: 28,
            }}
          >
            Narrative Progression
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            {[0, 1, 2, 3].map((idx) => {
              const barGrow = computeSpringProgress(frame, fps, 10 + idx * 8, 16);
              const shimmer = 58 + Math.sin(frame * 0.06 + idx * 1.4) * 26;
              return (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background:
                        idx === 0
                          ? palette.accent
                          : `linear-gradient(135deg, ${palette.accent}55, ${palette.secondary}55)`,
                      color: idx === 0 ? "#060914" : "#fff",
                      fontWeight: 800,
                      fontSize: 16,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transform: `scale(${barGrow})`,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        height: 12,
                        borderRadius: 99,
                        backgroundColor: "rgba(255,255,255,0.1)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.min(100, shimmer * barGrow)}%`,
                          borderRadius: 99,
                          background: `linear-gradient(90deg, ${palette.accent}, ${palette.secondary})`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Variant 2: Kinetic Audio Spectrum & Dual Waves */}
      {variant === 2 && (
        <div
          style={{
            width: "100%",
            height: 400,
            padding: 36,
            borderRadius: 28,
            background: "rgba(10,14,28,0.62)",
            border: `1px solid ${palette.accent}44`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: palette.accent,
              }}
            >
              Dynamic Signal
            </span>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: palette.accent,
                opacity: 0.5 + Math.abs(Math.sin(frame * 0.14)) * 0.5,
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              height: 240,
              gap: 10,
            }}
          >
            {Array.from({ length: 16 }, (_, idx) => {
              const wave = Math.abs(Math.sin(frame * 0.12 + idx * 0.45));
              const wave2 = Math.abs(Math.cos(frame * 0.08 + idx * 0.3));
              const heightPct = 20 + (wave * 0.65 + wave2 * 0.35) * 76;
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${heightPct}%`,
                    borderRadius: 99,
                    background: `linear-gradient(to top, ${palette.accent}, ${palette.secondary})`,
                    opacity: 0.85,
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Variant 3: Animated Constellation Network */}
      {variant === 3 && (
        <svg viewBox="0 0 560 560" width="560" height="560">
          {(() => {
            const nodes = [
              { x: 280, y: 120 },
              { x: 430, y: 210 },
              { x: 390, y: 390 },
              { x: 170, y: 390 },
              { x: 130, y: 210 },
              { x: 280, y: 270 },
            ].map((n, i) => ({
              x: n.x + Math.sin(frame * 0.03 + i * 1.3) * 14,
              y: n.y + Math.cos(frame * 0.025 + i * 1.1) * 14,
            }));

            const links = [
              [0, 1],
              [1, 2],
              [2, 3],
              [3, 4],
              [4, 0],
              [0, 5],
              [1, 5],
              [2, 5],
              [3, 5],
              [4, 5],
            ];

            return (
              <g>
                {links.map(([a, b], i) => (
                  <line
                    key={i}
                    x1={nodes[a].x}
                    y1={nodes[a].y}
                    x2={nodes[b].x}
                    y2={nodes[b].y}
                    stroke={i % 2 === 0 ? palette.accent : palette.secondary}
                    strokeWidth="2"
                    strokeDasharray="8 8"
                    strokeDashoffset={-frame * 1.6}
                    opacity="0.65"
                  />
                ))}
                {nodes.map((n, i) => (
                  <g key={i}>
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={i === 5 ? 34 : 22}
                      fill={palette.accent}
                      opacity="0.16"
                    />
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={i === 5 ? 16 : 10}
                      fill={i === 5 ? "#ffffff" : palette.accent}
                    />
                  </g>
                ))}
              </g>
            );
          })()}
        </svg>
      )}
    </div>
  );
}
