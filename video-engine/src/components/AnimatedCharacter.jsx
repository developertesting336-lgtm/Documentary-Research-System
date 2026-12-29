import React, { useMemo } from "react";
import {
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { computeSpringProgress } from "../animations/motion";
import { SeededRandom } from "../animations/background/SeededRandom";

const HAIR_COLORS = [
  ["#1e2348", "#0b1024"], // Midnight Blue-Black
  ["#3b2314", "#1b0e07"], // Warm Espresso
  ["#4a1f1d", "#210c0b"], // Dark Auburn
  ["#24242c", "#0f0f14"], // Jet Charcoal
];

const COAT_COLORS = [
  ["#1e293b", "#0f172a", "#080e1f"], // Midnight Slate
  ["#2a1b24", "#180d14", "#0e060b"], // Deep Burgundy
  ["#152924", "#0d1b18", "#07100e"], // Forest Emerald
  ["#262630", "#171720", "#0c0c12"], // Executive Charcoal
  ["#1b2540", "#10172b", "#080c18"], // Royal Navy
];

const SKIN_TONES = [
  ["#fbd5bc", "#e8b494", "#d99a78"],
  ["#f3c6a5", "#dca47d", "#c78b63"],
  ["#e5b38c", "#cc956c", "#b37c54"],
];

function getBlinkScale(frame, offset = 0) {
  const cycle = (frame + offset) % 94;
  if (cycle >= 86 && cycle <= 89) return 0.1;
  if (cycle === 85 || cycle === 90) return 0.52;
  return 1;
}

function getMouthOpen(frame, isSpeaking) {
  if (!isSpeaking) return 0.12;
  const t = frame * 0.44;
  return 0.24 + Math.abs(Math.sin(t) * Math.cos(t * 0.51)) * 0.88;
}

/**
 * Cinema-lit procedural narrator character synced to exact WordBoundary timings.
 * Her look (hair style, hair color, outfit color, skin tone, accessories)
 * changes deterministically for every new video via `videoSeed`.
 */
export function AnimatedCharacter({
  sceneIndex = 0,
  palette,
  videoSeed = "framewrite",
  durationInFrames = 240,
  audioDurationSeconds = 0,
  wordTimings = [],
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const look = useMemo(() => {
    const rng = new SeededRandom(`narrator:${videoSeed}`);
    return {
      hairStyle: rng.int(0, 3), // 0: long, 1: bob, 2: bun, 3: side-wave
      hairColors: rng.pick(HAIR_COLORS),
      coatColors: rng.pick(COAT_COLORS),
      skin: rng.pick(SKIN_TONES),
      hasGlasses: rng.next() < 0.35,
      hasEarrings: rng.next() < 0.55,
      innerTop: rng.pick(["#e2e8f0", "#f8fafc", "#fde68a", "#cbd5e1"]),
    };
  }, [videoSeed]);

  const currentMs = (frame / Math.max(1, fps)) * 1000;
  const hasWordTimings = Array.isArray(wordTimings) && wordTimings.length > 0;
  const activeWord = hasWordTimings
    ? wordTimings.find(
        (w) =>
          currentMs >= Number(w.offset_ms) &&
          currentMs <= Number(w.offset_ms) + Number(w.duration_ms || 180)
      )
    : null;

  const speakEndFrame =
    audioDurationSeconds > 0
      ? Math.round(audioDurationSeconds * fps)
      : Math.max(fps, durationInFrames - 8);
  const isSpeaking = hasWordTimings
    ? Boolean(activeWord)
    : frame >= 6 && frame < speakEndFrame;

  const enterDelay = sceneIndex === 0 ? Math.round(fps * 1.4) : Math.round(fps * 0.6);
  const enter = computeSpringProgress(frame, fps, enterDelay, 16);
  const exit = interpolate(
    frame,
    [Math.max(0, durationInFrames - 12), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  const breathe = Math.sin(frame * 0.075) * 4.5;
  const headTilt = Math.sin(frame * 0.042 + sceneIndex) * 2.8;
  const hairSway = Math.sin(frame * 0.06) * 5;
  const gesture = isSpeaking ? Math.sin(frame * 0.09) * 10 : Math.sin(frame * 0.04) * 3;
  const blink = getBlinkScale(frame, sceneIndex * 17);
  const mouthOpen = getMouthOpen(frame, isSpeaking);

  const isRight = sceneIndex % 2 === 1;
  const voiceRingPulse = isSpeaking ? 0.5 + Math.abs(Math.sin(frame * 0.25)) * 0.5 : 0.15;

  return (
    <div
      style={{
        position: "absolute",
        bottom: -14,
        left: isRight ? undefined : 64,
        right: isRight ? 64 : undefined,
        width: 340,
        height: 410,
        opacity: enter * exit * 0.96,
        transform: `translate3d(0, ${interpolate(enter, [0, 1], [60, 0]).toFixed(1)}px, 0) scaleX(${
          isRight ? -1 : 1
        })`,
        transformOrigin: "bottom center",
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 360 430" style={{ width: "100%", height: "100%", overflow: "visible" }}>
        <defs>
          <radialGradient id={`narratorGlow-${sceneIndex}`} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.28" />
            <stop offset="55%" stopColor={palette.secondary} stopOpacity="0.1" />
            <stop offset="100%" stopColor={palette.accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`coatGrad-${sceneIndex}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={look.coatColors[0]} />
            <stop offset="55%" stopColor={look.coatColors[1]} />
            <stop offset="100%" stopColor={look.coatColors[2]} />
          </linearGradient>
          <linearGradient id={`hairGrad-${sceneIndex}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={look.hairColors[0]} />
            <stop offset="100%" stopColor={look.hairColors[1]} />
          </linearGradient>
          <linearGradient id={`skinGrad-${sceneIndex}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={look.skin[0]} />
            <stop offset="100%" stopColor={look.skin[1]} />
          </linearGradient>
        </defs>

        <circle cx="180" cy="200" r="165" fill={`url(#narratorGlow-${sceneIndex})`} />

        <circle
          cx="180"
          cy="192"
          r={118 + voiceRingPulse * 14}
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.2"
          strokeDasharray="6 14"
          opacity={0.18 + voiceRingPulse * 0.22}
          transform={`rotate(${frame * 0.35} 180 192)`}
        />

        <g transform={`translate(0 ${breathe.toFixed(1)})`}>
          {/* Varied Back Hair Style */}
          {look.hairStyle === 0 && (
            <path
              d={`M114 148 Q102 225 ${108 + hairSway} 296 Q142 308 180 296 Q218 308 ${252 + hairSway * 0.6} 296 Q258 225 246 148 Z`}
              fill={`url(#hairGrad-${sceneIndex})`}
              stroke={palette.accent}
              strokeWidth="1"
              strokeOpacity="0.3"
            />
          )}
          {look.hairStyle === 1 && (
            <path
              d={`M112 152 Q104 206 ${116 + hairSway * 0.5} 248 Q148 258 180 248 Q212 258 ${244 + hairSway * 0.4} 248 Q256 206 248 152 Z`}
              fill={`url(#hairGrad-${sceneIndex})`}
              stroke={palette.accent}
              strokeWidth="1"
              strokeOpacity="0.28"
            />
          )}
          {look.hairStyle === 2 && (
            <circle cx="180" cy="100" r="34" fill={`url(#hairGrad-${sceneIndex})`} stroke={palette.accent} strokeWidth="1.2" strokeOpacity="0.35" />
          )}
          {look.hairStyle === 3 && (
            <path
              d={`M110 148 Q92 212 ${118 + hairSway} 274 Q148 292 180 282 Q220 294 ${248 + hairSway * 0.7} 270 Q268 208 248 148 Z`}
              fill={`url(#hairGrad-${sceneIndex})`}
              stroke={palette.accent}
              strokeWidth="1"
              strokeOpacity="0.28"
            />
          )}

          {/* Shoulders & Blazer */}
          <path
            d="M84 430 Q92 292 180 278 Q268 292 276 430 Z"
            fill={`url(#coatGrad-${sceneIndex})`}
            stroke={palette.accent}
            strokeWidth="1.8"
            strokeOpacity="0.58"
          />
          <path d="M150 284 L180 358 L210 284 Q180 294 150 284 Z" fill={look.innerTop} opacity="0.92" />
          <path d="M142 288 L178 368 L160 398 L122 332 Z" fill={look.coatColors[1]} stroke={palette.secondary} strokeWidth="1" strokeOpacity="0.4" />
          <path d="M218 288 L182 368 L200 398 L238 332 Z" fill={look.coatColors[1]} stroke={palette.secondary} strokeWidth="1" strokeOpacity="0.4" />

          {/* Expressive gesturing arm */}
          <g transform={`rotate(${gesture.toFixed(1)} 258 312)`}>
            <path d="M258 312 Q296 300 314 252" fill="none" stroke={look.coatColors[1]} strokeWidth="26" strokeLinecap="round" />
            <path d="M258 312 Q296 300 314 252" fill="none" stroke={palette.accent} strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.45" />
            <circle cx="316" cy="248" r="14" fill={`url(#skinGrad-${sceneIndex})`} />
          </g>

          <path d="M104 316 Q76 364 90 426" fill="none" stroke={look.coatColors[1]} strokeWidth="26" strokeLinecap="round" />

          {/* Neck & pendant */}
          <rect x="164" y="242" width="32" height="46" rx="14" fill={look.skin[1]} />
          <circle cx="180" cy="296" r="4" fill={palette.accent} />

          {/* Head */}
          <g transform={`rotate(${headTilt.toFixed(2)} 180 218)`}>
            <ellipse cx="180" cy="182" rx="56" ry="64" fill={`url(#skinGrad-${sceneIndex})`} />
            <path d="M126 176 Q128 128 180 120" fill="none" stroke={palette.accent} strokeWidth="2.4" strokeLinecap="round" opacity="0.42" />
            <ellipse cx="148" cy="200" rx="10" ry="6" fill="#f472b6" opacity="0.2" />
            <ellipse cx="212" cy="200" rx="10" ry="6" fill="#f472b6" opacity="0.2" />

            {/* Top hair sweep */}
            <path
              d="M122 178 Q122 104 188 106 Q238 110 242 178 Q226 138 182 136 Q142 138 122 178 Z"
              fill={`url(#hairGrad-${sceneIndex})`}
            />
            <path d="M148 124 Q184 114 218 132" fill="none" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" opacity="0.4" />

            {/* Optional earrings */}
            {look.hasEarrings && (
              <>
                <circle cx="123" cy="204" r="5" fill="none" stroke={palette.highlight} strokeWidth="2" opacity="0.85" />
                <circle cx="237" cy="204" r="5" fill="none" stroke={palette.highlight} strokeWidth="2" opacity="0.85" />
              </>
            )}

            {/* Eyes */}
            <g transform={`translate(158 180) scale(1 ${blink})`}>
              <ellipse rx="7.5" ry="9" fill="#0f172a" />
              <circle cx="-2.2" cy="-3" r="2.6" fill="#ffffff" />
              <circle cx="2" cy="2.8" r="1.1" fill={palette.accent} opacity="0.8" />
            </g>
            <g transform={`translate(202 180) scale(1 ${blink})`}>
              <ellipse rx="7.5" ry="9" fill="#0f172a" />
              <circle cx="-2.2" cy="-3" r="2.6" fill="#ffffff" />
              <circle cx="2" cy="2.8" r="1.1" fill={palette.accent} opacity="0.8" />
            </g>

            {/* Optional stylish glasses */}
            {look.hasGlasses && (
              <g fill="none" stroke={palette.highlight} strokeWidth="2" opacity="0.72">
                <rect x="142" y="168" width="32" height="22" rx="8" />
                <rect x="186" y="168" width="32" height="22" rx="8" />
                <line x1="174" y1="179" x2="186" y2="179" />
              </g>
            )}

            <path d="M146 162 Q158 156 170 161" fill="none" stroke={look.hairColors[0]} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M190 161 Q202 156 214 162" fill="none" stroke={look.hairColors[0]} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M180 186 Q184 196 179 200" fill="none" stroke={look.skin[2]} strokeWidth="2" strokeLinecap="round" />

            {/* Lip-synced mouth */}
            <g transform="translate(180 218)">
              {isSpeaking ? (
                <>
                  <ellipse rx="11" ry={Math.max(2.5, 8 * mouthOpen)} fill="#881337" />
                  <ellipse cy={Math.max(1.5, 4 * mouthOpen)} rx="6.5" ry={Math.max(1.2, 2.5 * mouthOpen)} fill="#fb7185" opacity="0.7" />
                </>
              ) : (
                <path d="M-11 0 Q0 7 11 0" fill="none" stroke="#9f1239" strokeWidth="3" strokeLinecap="round" />
              )}
            </g>

            <circle cx="126" cy="190" r="4" fill={palette.accent} />
            <circle cx="126" cy="190" r="8" fill={palette.accent} opacity="0.22" />
          </g>
        </g>
      </svg>
    </div>
  );
}
