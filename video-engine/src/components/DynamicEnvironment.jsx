import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { sampleCameraRig } from "../animations/gsapTimeline";
import { SeededRandom } from "../animations/background/SeededRandom";

/**
 * Topic-specific dynamic cinema environments with MULTIPLE distinct visual
 * styles per topic so consecutive scenes NEVER repeat the same animation
 * (no more identical ball-arc/floodlight loop across the whole video!).
 */
export function DynamicEnvironment({
  environmentType = "general",
  palette,
  scene,
  sceneIndex = 0,
  durationInFrames = 240,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, fps);
  const durSec = Math.max(1, durationInFrames / Math.max(1, fps));
  const rig = sampleCameraRig(t, durSec, scene?.camera_movement, sceneIndex);

  const env = String(environmentType || "general").toLowerCase();
  if (env === "general") return null;

  // Pick a distinct sub-style per scene using the video seed (never repeats previous scene)
  const seedOffset = new SeededRandom(scene?.video_seed || "framewrite").int(0, 3);
  const styleVariant = scene?.environment_variant ?? ((sceneIndex + seedOffset) % 4);
  const panX = rig.camX * 0.45;
  const glowOpacity = Math.min(0.55, rig.glow + 0.12);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          transform: `translate3d(${panX.toFixed(1)}px, 0, 0)`,
        }}
      >
        <defs>
          <radialGradient id={`envGlow-${sceneIndex}`} cx="50%" cy="62%" r="55%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity={glowOpacity} />
            <stop offset="55%" stopColor={palette.secondary} stopOpacity="0.08" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`beamGrad-${sceneIndex}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.highlight} stopOpacity="0.28" />
            <stop offset="100%" stopColor={palette.accent} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`horizonGrad-${sceneIndex}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.26" />
            <stop offset="100%" stopColor={palette.bgA} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        <rect width="1920" height="1080" fill={`url(#envGlow-${sceneIndex})`} />

        {/* === CRICKET / SPORTS (4 completely different styles) === */}
        {env === "cricket" && styleVariant === 0 && (
          <g>
            {/* Style 0: Floodlit stadium bowl + sweeping beams + ball trajectory arc */}
            {[170, 1750].map((tx, idx) => {
              const sway = Math.sin(t * 0.45 + idx * 2) * 35;
              const beamTargetX = idx === 0 ? 780 + sway : 1140 - sway;
              return (
                <g key={tx}>
                  <polygon
                    points={`${tx},190 ${beamTargetX - 180},960 ${beamTargetX + 180},960`}
                    fill={`url(#beamGrad-${sceneIndex})`}
                    opacity="0.45"
                  />
                  <rect x={tx - 26} y={152} width={52} height={32} rx={6} fill={palette.highlight} opacity="0.72" />
                  <rect x={tx - 5} y={184} width={10} height={690} fill={palette.bgB} opacity="0.65" />
                </g>
              );
            })}
            <ellipse cx="960" cy="905" rx="820" ry="135" fill="none" stroke={palette.accent} strokeWidth="2" opacity="0.3" />
            <polygon points="890,850 1030,850 1075,975 845,975" fill={palette.secondary} opacity="0.14" stroke={palette.highlight} strokeWidth="1.2" strokeOpacity="0.26" />
            {[948, 960, 972].map((sx) => (
              <line key={sx} x1={sx} y1={834} x2={sx} y2={852} stroke={palette.highlight} strokeWidth="2.5" opacity="0.55" />
            ))}
            {(() => {
              const p = (t * 0.34) % 1;
              const bx = 260 + p * 1400;
              const by = 780 - Math.sin(p * Math.PI) * 510;
              return (
                <g>
                  <path d="M 260 780 Q 960 -240 1660 780" fill="none" stroke={palette.accent} strokeWidth="2" strokeDasharray="12 16" opacity="0.3" />
                  <circle cx={bx} cy={by} r="18" fill={palette.accent} opacity="0.26" />
                  <circle cx={bx} cy={by} r="6.5" fill="#ffffff" opacity="0.95" />
                </g>
              );
            })()}
          </g>
        )}

        {env === "cricket" && styleVariant === 1 && (
          <g>
            {/* Style 1: Angled speed-seam velocity streaks (NO floodlights, NO pitch arc) */}
            {Array.from({ length: 14 }).map((_, i) => {
              const p = ((t * 0.42 + i / 14) % 1);
              const x1 = -240 + p * 2300;
              const y1 = 120 + (i * 72) % 860;
              const len = 180 + (i % 4) * 90;
              return (
                <g key={i}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x1 + len}
                    y2={y1 - len * 0.16}
                    stroke={i % 2 === 0 ? palette.accent : palette.secondary}
                    strokeWidth={i % 3 === 0 ? 3 : 1.6}
                    strokeLinecap="round"
                    opacity={Math.sin(p * Math.PI) * 0.42}
                  />
                  <circle
                    cx={x1 + len}
                    cy={y1 - len * 0.16}
                    r={i % 3 === 0 ? 4 : 2.2}
                    fill={palette.highlight}
                    opacity={Math.sin(p * Math.PI) * 0.65}
                  />
                </g>
              );
            })}
            {/* Minimal lower scoreboard baseline ticks */}
            <line x1="160" y1="900" x2="1760" y2="900" stroke={palette.accent} strokeWidth="1.4" opacity="0.26" />
          </g>
        )}

        {env === "cricket" && styleVariant === 2 && (
          <g>
            {/* Style 2: Overhead tactical fielding formation radar (NO floodlights) */}
            {[160, 290, 420].map((r, i) => (
              <circle
                key={r}
                cx="960"
                cy="540"
                r={r}
                fill="none"
                stroke={i === 2 ? palette.accent : palette.secondary}
                strokeWidth={i === 2 ? 1.8 : 1.2}
                strokeDasharray={i === 1 ? "8 12" : undefined}
                opacity="0.22"
              />
            ))}
            {Array.from({ length: 11 }).map((_, i) => {
              const baseAngle = (i / 11) * Math.PI * 2;
              const a = baseAngle + Math.sin(t * 0.5 + i) * 0.18;
              const dist = i < 4 ? 175 : 310 + (i % 3) * 42;
              const fx = 960 + Math.cos(a) * dist;
              const fy = 540 + Math.sin(a) * (dist * 0.68);
              return (
                <g key={i}>
                  <circle cx={fx} cy={fy} r="10" fill={palette.accent} opacity="0.16" />
                  <circle cx={fx} cy={fy} r="3.6" fill={palette.highlight} opacity="0.72" />
                </g>
              );
            })}
            <rect x="944" y="505" width="32" height="70" rx="4" fill={palette.accent} opacity="0.14" stroke={palette.highlight} strokeWidth="1" strokeOpacity="0.3" />
          </g>
        )}

        {env === "cricket" && styleVariant === 3 && (
          <g>
            {/* Style 3: Rising victory light pillars & golden spark embers */}
            {Array.from({ length: 12 }).map((_, i) => {
              const bx = 120 + i * 150;
              const pulse = 0.25 + Math.abs(Math.sin(t * 0.9 + i * 0.7)) * 0.55;
              const bh = 260 + pulse * 460;
              return (
                <rect
                  key={i}
                  x={bx}
                  y={1080 - bh}
                  width={38}
                  height={bh}
                  fill={`url(#beamGrad-${sceneIndex})`}
                  opacity={pulse * 0.42}
                />
              );
            })}
            {Array.from({ length: 28 }).map((_, i) => {
              const p = ((t * 0.2 + i / 28) % 1);
              const ex = 80 + ((i * 137) % 1760) + Math.sin(t * 1.1 + i) * 28;
              const ey = 1040 - p * 980;
              return (
                <circle
                  key={i}
                  cx={ex}
                  cy={ey}
                  r={2 + (i % 3) * 1.2}
                  fill={i % 2 === 0 ? palette.accent : palette.highlight}
                  opacity={Math.sin(p * Math.PI) * 0.65}
                />
              );
            })}
          </g>
        )}

        {/* === SPACE / PLANETARY (4 styles) === */}
        {env === "space" && styleVariant === 0 && (
          <g>
            {Array.from({ length: 65 }).map((_, i) => {
              const sx = (i * 197.3 + 41) % 1920;
              const sy = (i * 131.7 + 23) % 720;
              const twinkle = 0.25 + Math.abs(Math.sin(t * 1.8 + i * 1.3)) * 0.65;
              return <circle key={i} cx={sx} cy={sy} r={1.1 + (i % 3) * 0.85} fill={i % 5 === 0 ? palette.accent : "#ffffff"} opacity={twinkle} />;
            })}
            <circle cx="960" cy="1960" r="1180" fill={palette.bgA} stroke={palette.accent} strokeWidth="4" strokeOpacity="0.6" />
            <g transform="translate(1520 260) rotate(-18)">
              <ellipse cx="0" cy="0" rx="135" ry="26" fill="none" stroke={palette.secondary} strokeWidth="2.5" opacity="0.45" />
              <circle cx="0" cy="0" r="64" fill={palette.bgB} stroke={palette.accent} strokeWidth="1.5" strokeOpacity="0.45" />
            </g>
          </g>
        )}

        {env === "space" && styleVariant === 1 && (
          <g>
            {/* Deep star warp streaks radiating outward */}
            {Array.from({ length: 42 }).map((_, i) => {
              const a = (i / 42) * Math.PI * 2;
              const p = ((t * 0.45 + i / 42) % 1);
              const r1 = 40 + p * 680;
              const r2 = r1 + 65 * p;
              return (
                <line
                  key={i}
                  x1={960 + Math.cos(a) * r1}
                  y1={540 + Math.sin(a) * r1 * 0.6}
                  x2={960 + Math.cos(a) * r2}
                  y2={540 + Math.sin(a) * r2 * 0.6}
                  stroke={i % 3 === 0 ? palette.highlight : palette.accent}
                  strokeWidth={1.2 + p * 1.5}
                  opacity={Math.sin(p * Math.PI) * 0.6}
                />
              );
            })}
          </g>
        )}

        {env === "space" && styleVariant === 2 && (
          <g>
            {/* Orbital telemetry coordinate grid + drifting crescent */}
            {Array.from({ length: 7 }).map((_, i) => (
              <line key={`h-${i}`} x1="120" y1={160 + i * 125} x2="1800" y2={160 + i * 125} stroke={palette.accent} strokeWidth="0.9" opacity="0.14" />
            ))}
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`v-${i}`} x1={180 + i * 195} y1="120" x2={180 + i * 195} y2="960" stroke={palette.secondary} strokeWidth="0.9" opacity="0.12" />
            ))}
            <circle cx={420 + Math.sin(t * 0.3) * 40} cy={300} r="96" fill={palette.bgB} stroke={palette.accent} strokeWidth="2.5" strokeOpacity="0.45" />
          </g>
        )}

        {env === "space" && styleVariant === 3 && (
          <g>
            {/* Eclipse corona glow + drifting diagonal asteroid belt */}
            <circle cx="960" cy="520" r="245" fill="none" stroke={palette.accent} strokeWidth="14" opacity="0.14" />
            <circle cx="960" cy="520" r="235" fill={palette.bgA} opacity="0.55" stroke={palette.highlight} strokeWidth="2" strokeOpacity="0.4" />
            {Array.from({ length: 32 }).map((_, i) => {
              const p = ((t * 0.16 + i / 32) % 1);
              const ax = -80 + p * 2100;
              const ay = 180 + p * 680 + Math.sin(i * 3.1) * 90;
              return <circle key={i} cx={ax} cy={ay} r={2 + (i % 4)} fill={palette.secondary} opacity={Math.sin(p * Math.PI) * 0.52} />;
            })}
          </g>
        )}

        {/* === HISTORY / HERITAGE (2 alternating styles) === */}
        {env === "history" && styleVariant % 2 === 0 && (
          <g>
            {[150, 340, 1580, 1770].map((cx, idx) => (
              <g key={cx} opacity="0.34">
                <rect x={cx - 26} y={240 + (idx % 2) * 30} width={52} height={700} fill={palette.bgB} stroke={palette.accent} strokeWidth="1.2" strokeOpacity="0.35" />
                <rect x={cx - 38} y={226 + (idx % 2) * 30} width={76} height={18} rx={3} fill={palette.accent} opacity="0.32" />
              </g>
            ))}
            <line x1="180" y1="885" x2="1740" y2="885" stroke={palette.accent} strokeWidth="1.8" opacity="0.38" />
          </g>
        )}
        {env === "history" && styleVariant % 2 === 1 && (
          <g>
            {Array.from({ length: 32 }).map((_, i) => {
              const mx = (i * 89 + Math.sin(t * 0.4 + i) * 32) % 1920;
              const my = 960 - ((t * 18 + i * 38) % 900);
              return <circle key={i} cx={mx} cy={my} r={2 + (i % 3) * 1.1} fill={i % 2 === 0 ? palette.accent : palette.highlight} opacity="0.36" />;
            })}
            <path d="M 520 960 L 520 460 A 440 360 0 0 1 1400 460 L 1400 960" fill="none" stroke={palette.accent} strokeWidth="2" opacity="0.28" />
          </g>
        )}

        {/* === TECHNOLOGY (2 alternating styles) === */}
        {env === "technology" && styleVariant % 2 === 0 && (
          <g>
            {Array.from({ length: 14 }).map((_, i) => (
              <line key={`v-${i}`} x1="960" y1="640" x2={-300 + i * 195} y2="1080" stroke={palette.accent} strokeWidth="1.1" opacity="0.22" />
            ))}
            {Array.from({ length: 8 }).map((_, i) => {
              const p = ((i / 8) + t * 0.18) % 1;
              const y = 640 + Math.pow(p, 1.9) * 440;
              return <line key={`h-${i}`} x1="0" y1={y} x2="1920" y2={y} stroke={palette.accent} strokeWidth={0.8 + p * 1.4} opacity={0.1 + p * 0.32} />;
            })}
          </g>
        )}
        {env === "technology" && styleVariant % 2 === 1 && (
          <g>
            {[90, 165, 240, 1680, 1755, 1830].map((tx, idx) => {
              const h = 160 + Math.sin(t * 1.6 + idx * 1.4) * 55 + (idx % 3) * 70;
              return (
                <g key={tx}>
                  <rect x={tx - 18} y={760 - h} width={36} height={h} rx={3} fill={palette.accent} opacity="0.1" stroke={palette.accent} strokeWidth="1" strokeOpacity="0.32" />
                  <line x1={tx - 18} y1={760 - h} x2={tx + 18} y2={760 - h} stroke={palette.highlight} strokeWidth="2.5" opacity="0.7" />
                </g>
              );
            })}
          </g>
        )}

        {/* === NATURE === */}
        {env === "nature" && (
          <g>
            {[0, 1].map((idx) => {
              const shift = Math.sin(t * 0.6 + idx * 1.7) * 55;
              const yBase = 240 + idx * 80;
              return (
                <path key={idx} d={`M -60 ${yBase} Q 480 ${yBase - 90 + shift} 960 ${yBase + 20} T 1980 ${yBase - shift}`} fill="none" stroke={idx === 0 ? palette.accent : palette.secondary} strokeWidth={idx === 0 ? 28 : 18} strokeLinecap="round" opacity="0.1" />
              );
            })}
            <path d="M -80 860 L 220 610 L 490 740 L 790 520 L 1110 710 L 1430 560 L 1720 690 L 2000 590 L 2000 1080 L -80 1080 Z" fill={palette.bgB} opacity="0.58" />
            <path d="M -80 940 L 310 720 L 660 850 L 980 680 L 1280 830 L 1600 710 L 2000 840 L 2000 1080 L -80 1080 Z" fill={palette.bgA} opacity="0.78" />
          </g>
        )}

        {/* === BUSINESS === */}
        {env === "business" && (
          <g>
            {Array.from({ length: 14 }).map((_, i) => {
              const bx = 90 + i * 130;
              const bh = 90 + i * 24 + Math.sin(t * 1.1 + i * 0.7) * 24;
              return <rect key={i} x={bx} y={960 - bh} width={54} height={bh} rx={4} fill={`url(#horizonGrad-${sceneIndex})`} opacity="0.28" />;
            })}
            <path d="M 100 860 Q 420 790 720 710 T 1340 500 T 1820 310" fill="none" stroke={palette.accent} strokeWidth="3.5" opacity="0.48" />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
