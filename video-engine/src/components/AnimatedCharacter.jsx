import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { computeSpringProgress } from "../animations/motion";

/**
 * Returns a natural blink scaleY (1 = open, 0.1 = closed) every ~95 frames.
 */
function getBlinkScale(frame, offset = 0) {
  const cycle = (frame + offset) % 96;
  if (cycle >= 88 && cycle <= 91) return 0.12;
  if (cycle === 87 || cycle === 92) return 0.55;
  return 1;
}

/**
 * Animated mouth openness synced with simulated speech cadence.
 */
function getMouthOpen(frame, offset = 0) {
  const t = (frame + offset) * 0.42;
  return 0.25 + Math.abs(Math.sin(t) * Math.cos(t * 0.47)) * 0.95;
}

function HostCharacter({ frame, palette }) {
  const breathe = Math.sin(frame * 0.08) * 5;
  const headTilt = Math.sin(frame * 0.05) * 3.5;
  const armWave = Math.sin(frame * 0.09) * 14;
  const blink = getBlinkScale(frame, 10);
  const mouthOpen = getMouthOpen(frame, 5);
  const cardFloat = Math.sin(frame * 0.07) * 8;

  return (
    <g transform={`translate(0 ${breathe})`}>
      {/* Floating glowing script card */}
      <g transform={`translate(355 ${175 + cardFloat}) rotate(${Math.sin(frame * 0.04) * 3})`}>
        <rect
          width="118"
          height="148"
          rx="16"
          fill="#0f172a"
          stroke={palette.accent}
          strokeWidth="2.5"
        />
        <rect x="18" y="24" width="60" height="10" rx="5" fill={palette.accent} />
        <rect x="18" y="48" width="82" height="8" rx="4" fill="#e2e8f0" opacity="0.7" />
        <rect x="18" y="66" width="74" height="8" rx="4" fill="#e2e8f0" opacity="0.5" />
        <rect x="18" y="84" width="82" height="8" rx="4" fill="#e2e8f0" opacity="0.5" />
        <rect x="18" y="106" width="46" height="22" rx="8" fill={palette.secondary} opacity="0.85" />
      </g>

      {/* Shadow */}
      <ellipse cx="250" cy="498" rx="108" ry="18" fill="rgba(0,0,0,0.42)" />

      {/* Torso / Blazer */}
      <path
        d="M168 485 Q172 340 250 326 Q328 340 332 485 Z"
        fill="#1e293b"
        stroke={palette.accent}
        strokeWidth="2"
      />
      {/* Shirt V-neck */}
      <path d="M225 330 L250 402 L275 330 Z" fill="#f8fafc" />
      {/* Tie / Scarf */}
      <path d="M244 338 L256 338 L259 385 L250 398 L241 385 Z" fill={palette.accent} />

      {/* Left Arm (resting) */}
      <path
        d="M174 358 Q138 408 156 462"
        fill="none"
        stroke="#1e293b"
        strokeWidth="30"
        strokeLinecap="round"
      />
      <circle cx="158" cy="466" r="16" fill="#f5c6a5" />

      {/* Right Arm (gesturing toward floating card) */}
      <g transform={`rotate(${armWave} 324 356)`}>
        <path
          d="M324 356 Q364 338 386 296"
          fill="none"
          stroke="#1e293b"
          strokeWidth="28"
          strokeLinecap="round"
        />
        <circle cx="388" cy="292" r="16" fill="#f5c6a5" />
      </g>

      {/* Neck */}
      <rect x="234" y="294" width="32" height="44" rx="14" fill="#eab694" />

      {/* Head */}
      <g transform={`rotate(${headTilt} 250 285)`}>
        {/* Hair Back */}
        <ellipse cx="250" cy="212" rx="76" ry="70" fill="#1e1b4b" />
        {/* Face */}
        <ellipse cx="250" cy="236" rx="64" ry="70" fill="#f5c6a5" />
        {/* Ears */}
        <circle cx="186" cy="240" r="14" fill="#eab694" />
        <circle cx="314" cy="240" r="14" fill="#eab694" />
        {/* Hair Top Sweep */}
        <path
          d="M182 222 Q195 148 272 152 Q316 158 318 214 Q290 184 246 186 Q208 188 182 222 Z"
          fill="#1e1b4b"
        />

        {/* Cheeks */}
        <circle cx="212" cy="256" r="10" fill="#f472b6" opacity="0.24" />
        <circle cx="288" cy="256" r="10" fill="#f472b6" opacity="0.24" />

        {/* Eyes */}
        <g transform={`translate(226 232) scale(1 ${blink})`}>
          <ellipse rx="8" ry="10" fill="#0f172a" />
          <circle cx="-2.5" cy="-3.5" r="2.8" fill="#ffffff" />
        </g>
        <g transform={`translate(274 232) scale(1 ${blink})`}>
          <ellipse rx="8" ry="10" fill="#0f172a" />
          <circle cx="-2.5" cy="-3.5" r="2.8" fill="#ffffff" />
        </g>

        {/* Eyebrows */}
        <path d="M214 212 Q226 205 238 210" fill="none" stroke="#1e1b4b" strokeWidth="4" strokeLinecap="round" />
        <path d="M262 210 Q274 205 286 212" fill="none" stroke="#1e1b4b" strokeWidth="4" strokeLinecap="round" />

        {/* Animated Lip-Sync Mouth */}
        <ellipse
          cx="250"
          cy="272"
          rx="14"
          ry={3 + mouthOpen * 10}
          fill="#991b1b"
        />
        <rect
          x="240"
          y={270 - mouthOpen * 4}
          width="20"
          height="4"
          rx="2"
          fill="#ffffff"
          opacity={mouthOpen > 0.45 ? 0.9 : 0}
        />
      </g>
    </g>
  );
}

function ResearcherCharacter({ frame, palette }) {
  const breathe = Math.sin(frame * 0.075 + 1) * 5;
  const headTilt = Math.sin(frame * 0.045 + 0.5) * 4;
  const glassSweep = Math.sin(frame * 0.06) * 26;
  const blink = getBlinkScale(frame, 35);
  const mouthOpen = getMouthOpen(frame, 18);

  return (
    <g transform={`translate(0 ${breathe})`}>
      <ellipse cx="250" cy="498" rx="112" ry="18" fill="rgba(0,0,0,0.42)" />

      {/* Lab / Field Jacket */}
      <path
        d="M164 486 Q172 340 250 326 Q328 340 336 486 Z"
        fill="#f8fafc"
        stroke={palette.accent}
        strokeWidth="2.5"
      />
      <path d="M222 330 L250 412 L278 330 Z" fill={palette.secondary} />

      {/* Left Arm */}
      <path
        d="M174 358 Q144 410 162 462"
        fill="none"
        stroke="#f8fafc"
        strokeWidth="30"
        strokeLinecap="round"
      />
      <circle cx="164" cy="466" r="16" fill="#d9a074" />

      {/* Right Arm + Animated Magnifying Glass */}
      <g transform={`translate(${glassSweep * 0.35} ${-Math.abs(glassSweep) * 0.25})`}>
        <path
          d="M324 358 Q368 352 390 302"
          fill="none"
          stroke="#f8fafc"
          strokeWidth="28"
          strokeLinecap="round"
        />
        <circle cx="392" cy="296" r="16" fill="#d9a074" />
        {/* Handle */}
        <line x1="394" y1="286" x2="412" y2="250" stroke={palette.accent} strokeWidth="10" strokeLinecap="round" />
        {/* Lens */}
        <circle cx="426" cy="222" r="40" fill={`${palette.accent}28`} stroke={palette.accent} strokeWidth="6" />
        <path d="M404 208 Q418 194 438 202" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* Neck */}
      <rect x="234" y="294" width="32" height="44" rx="14" fill="#c98e62" />

      {/* Head */}
      <g transform={`rotate(${headTilt} 250 282)`}>
        <ellipse cx="250" cy="214" rx="74" ry="66" fill="#3b2f2f" />
        <ellipse cx="250" cy="236" rx="64" ry="70" fill="#d9a074" />
        <circle cx="186" cy="240" r="14" fill="#c98e62" />
        <circle cx="314" cy="240" r="14" fill="#c98e62" />
        {/* Curly Hair Silhouette */}
        <circle cx="206" cy="176" r="24" fill="#3b2f2f" />
        <circle cx="242" cy="164" r="28" fill="#3b2f2f" />
        <circle cx="282" cy="172" r="26" fill="#3b2f2f" />
        <circle cx="304" cy="196" r="20" fill="#3b2f2f" />

        {/* Glasses */}
        <circle cx="226" cy="232" r="20" fill="rgba(255,255,255,0.12)" stroke={palette.accent} strokeWidth="4" />
        <circle cx="274" cy="232" r="20" fill="rgba(255,255,255,0.12)" stroke={palette.accent} strokeWidth="4" />
        <line x1="246" y1="232" x2="254" y2="232" stroke={palette.accent} strokeWidth="4" />

        {/* Eyes */}
        <g transform={`translate(226 232) scale(1 ${blink})`}>
          <ellipse rx="7" ry="9" fill="#0f172a" />
          <circle cx="-2" cy="-3" r="2.5" fill="#ffffff" />
        </g>
        <g transform={`translate(274 232) scale(1 ${blink})`}>
          <ellipse rx="7" ry="9" fill="#0f172a" />
          <circle cx="-2" cy="-3" r="2.5" fill="#ffffff" />
        </g>

        {/* Mouth */}
        <ellipse cx="250" cy="272" rx="13" ry={3 + mouthOpen * 9} fill="#7f1d1d" />
      </g>
    </g>
  );
}

function AstronautCharacter({ frame, palette }) {
  const floatY = Math.sin(frame * 0.06) * 18;
  const tilt = Math.sin(frame * 0.035) * 6;
  const armWave = Math.sin(frame * 0.09) * 18;
  const blink = getBlinkScale(frame, 20);
  const gleamX = interpolate((frame * 2.2) % 160, [0, 160], [-55, 55]);

  return (
    <g transform={`translate(0 ${floatY - 22}) rotate(${tilt} 250 300)`}>
      {/* Floating Zero-G Sparkles */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const sx = 90 + idx * 84;
        const sy = 140 + Math.sin(frame * 0.07 + idx * 1.6) * 30 + (idx % 2) * 180;
        const sr = 3 + Math.abs(Math.sin(frame * 0.1 + idx)) * 3.5;
        return <circle key={idx} cx={sx} cy={sy} r={sr} fill={idx % 2 === 0 ? palette.accent : "#fff"} opacity="0.8" />;
      })}

      {/* Jetpack Bubbles */}
      {[0, 1, 2].map((idx) => {
        const by = 435 + ((frame * 2.4 + idx * 36) % 90);
        const br = 12 - idx * 2.5;
        return <circle key={idx} cx={250 + (idx - 1) * 26} cy={by} r={br} fill={palette.accent} opacity={0.45 - idx * 0.1} />;
      })}

      {/* Backpack */}
      <rect x="172" y="308" width="156" height="122" rx="28" fill="#cbd5e1" />

      {/* Legs */}
      <rect x="200" y="424" width="38" height="72" rx="18" fill="#f8fafc" transform={`rotate(${Math.sin(frame * 0.07) * 6} 219 424)`} />
      <rect x="262" y="424" width="38" height="72" rx="18" fill="#f8fafc" transform={`rotate(${-Math.sin(frame * 0.07) * 6} 281 424)`} />

      {/* Arms */}
      <g transform={`rotate(${-armWave} 186 332)`}>
        <path d="M186 332 Q132 318 112 276" fill="none" stroke="#f8fafc" strokeWidth="32" strokeLinecap="round" />
        <circle cx="110" cy="272" r="17" fill={palette.accent} />
      </g>
      <g transform={`rotate(${armWave * 0.6} 314 332)`}>
        <path d="M314 332 Q366 348 386 392" fill="none" stroke="#f8fafc" strokeWidth="32" strokeLinecap="round" />
        <circle cx="388" cy="396" r="17" fill={palette.accent} />
      </g>

      {/* Suit Torso */}
      <rect x="186" y="306" width="128" height="132" rx="40" fill="#f8fafc" />
      <rect x="218" y="338" width="64" height="44" rx="12" fill="#0f172a" stroke={palette.accent} strokeWidth="2.5" />
      <circle cx="236" cy="360" r="6" fill={palette.accent} />
      <rect x="250" y="354" width="22" height="5" rx="2.5" fill={palette.secondary} />
      <rect x="250" y="364" width="16" height="5" rx="2.5" fill="#fff" opacity="0.7" />

      {/* Helmet */}
      <circle cx="250" cy="222" r="94" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="4" />
      {/* Visor */}
      <ellipse cx="250" cy="226" rx="70" ry="56" fill="#0b1120" stroke={palette.accent} strokeWidth="4" />
      {/* Cute Eyes Inside Visor */}
      <g transform={`translate(226 226) scale(1 ${blink})`}>
        <ellipse rx="7" ry="9" fill={palette.accent} />
      </g>
      <g transform={`translate(274 226) scale(1 ${blink})`}>
        <ellipse rx="7" ry="9" fill={palette.accent} />
      </g>
      {/* Visor Reflection Gleam */}
      <path
        d={`M${220 + gleamX * 0.4} 192 Q250 178 ${278 + gleamX * 0.4} 192`}
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.32"
      />
    </g>
  );
}

function CreatorCharacter({ frame, palette }) {
  const bob = Math.sin(frame * 0.1) * 6;
  const headNod = Math.sin(frame * 0.1) * 4;
  const blink = getBlinkScale(frame, 55);
  const mouthOpen = getMouthOpen(frame, 2);
  const pulse = 0.6 + Math.abs(Math.sin(frame * 0.18)) * 0.4;

  return (
    <g transform={`translate(0 ${bob})`}>
      <ellipse cx="250" cy="498" rx="112" ry="18" fill="rgba(0,0,0,0.42)" />

      {/* Hoodie */}
      <path
        d="M164 486 Q174 344 250 328 Q326 344 336 486 Z"
        fill={palette.secondary}
        opacity="0.92"
      />
      {/* Hoodie Strings */}
      <line x1="234" y1="340" x2="232" y2="394" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <line x1="266" y1="340" x2="268" y2="394" stroke="#fff" strokeWidth="4" strokeLinecap="round" />

      {/* Left Arm */}
      <path d="M174 360 Q140 412 168 462" fill="none" stroke={palette.secondary} strokeWidth="30" strokeLinecap="round" />
      <circle cx="170" cy="466" r="16" fill="#f2c1a0" />

      {/* Right Arm + Floating Studio Mic */}
      <path d="M324 360 Q360 398 340 448" fill="none" stroke={palette.secondary} strokeWidth="28" strokeLinecap="round" />
      <circle cx="338" cy="450" r="15" fill="#f2c1a0" />

      {/* Glowing Studio Mic */}
      <g transform="translate(360 302)">
        <line x1="0" y1="40" x2="0" y2="110" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
        <rect x="-18" y="-26" width="36" height="62" rx="18" fill="#1e293b" stroke={palette.accent} strokeWidth="3" />
        <line x1="-10" y1="-8" x2="10" y2="-8" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" />
        <line x1="-10" y1="4" x2="10" y2="4" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" />
        <line x1="-10" y1="16" x2="10" y2="16" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" />
        <circle cx="0" cy="0" r="44" fill="none" stroke={palette.accent} strokeWidth="2" opacity={pulse * 0.45} />
      </g>

      {/* Neck */}
      <rect x="234" y="294" width="32" height="44" rx="14" fill="#e5b08d" />

      {/* Head + Headphones */}
      <g transform={`rotate(${headNod} 250 282)`}>
        <ellipse cx="250" cy="212" rx="74" ry="66" fill="#0f172a" />
        <ellipse cx="250" cy="236" rx="64" ry="70" fill="#f2c1a0" />
        {/* Hair */}
        <path d="M184 218 Q206 146 286 154 Q316 164 316 218 Q284 186 244 188 Q206 190 184 218 Z" fill="#0f172a" />

        {/* Headphones Band & Cups */}
        <path d="M174 234 Q174 146 250 146 Q326 146 326 234" fill="none" stroke="#1e293b" strokeWidth="12" strokeLinecap="round" />
        <rect x="160" y="210" width="26" height="54" rx="12" fill={palette.accent} />
        <rect x="314" y="210" width="26" height="54" rx="12" fill={palette.accent} />

        {/* Eyes */}
        <g transform={`translate(226 232) scale(1 ${blink})`}>
          <ellipse rx="8" ry="10" fill="#0f172a" />
          <circle cx="-2.5" cy="-3.5" r="2.8" fill="#ffffff" />
        </g>
        <g transform={`translate(274 232) scale(1 ${blink})`}>
          <ellipse rx="8" ry="10" fill="#0f172a" />
          <circle cx="-2.5" cy="-3.5" r="2.8" fill="#ffffff" />
        </g>

        {/* Mouth */}
        <ellipse cx="250" cy="272" rx="14" ry={3 + mouthOpen * 10} fill="#991b1b" />
      </g>
    </g>
  );
}

/**
 * Expressive animated documentary characters (Host, Researcher, Astronaut, Creator)
 * with breathing, blinking, gestures, and lip-sync mouth movement.
 */
export function AnimatedCharacter({ sceneIndex, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = computeSpringProgress(frame, fps, 6, 15);
  const variant = sceneIndex % 4;
  const glowScale = 0.94 + Math.sin(frame * 0.06) * 0.06;

  return (
    <div
      style={{
        position: "absolute",
        right: 95,
        top: 170,
        width: 540,
        height: 540,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.82, 1])}) translateY(${interpolate(
          enter,
          [0, 1],
          [40, 0]
        )}px)`,
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 500 540" width="540" height="540">
        {/* Soft Spotlight Halo Behind Character */}
        <defs>
          <radialGradient id={`char-glow-${sceneIndex}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.28" />
            <stop offset="55%" stopColor={palette.secondary} stopOpacity="0.1" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
        <circle
          cx="250"
          cy="290"
          r={225 * glowScale}
          fill={`url(#char-glow-${sceneIndex})`}
        />
        <circle
          cx="250"
          cy="290"
          r="205"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.5"
          strokeDasharray="10 14"
          opacity="0.36"
          transform={`rotate(${frame * 0.28} 250 290)`}
        />
        <circle
          cx="250"
          cy="290"
          r="234"
          fill="none"
          stroke={palette.secondary}
          strokeWidth="1"
          strokeDasharray="4 16"
          opacity="0.28"
          transform={`rotate(${-frame * 0.18} 250 290)`}
        />

        {/* Sleek Holographic Stage Pedestal */}
        <ellipse
          cx="250"
          cy="502"
          rx={148 + Math.sin(frame * 0.08) * 6}
          ry="22"
          fill="none"
          stroke={palette.accent}
          strokeWidth="2"
          opacity="0.45"
        />
        <ellipse
          cx="250"
          cy="502"
          rx="116"
          ry="14"
          fill={palette.accent}
          opacity="0.12"
        />

        {variant === 0 && <HostCharacter frame={frame} palette={palette} />}
        {variant === 1 && <ResearcherCharacter frame={frame} palette={palette} />}
        {variant === 2 && <AstronautCharacter frame={frame} palette={palette} />}
        {variant === 3 && <CreatorCharacter frame={frame} palette={palette} />}

        {/* Orbiting Ambient Accent Dots */}
        {[0, 1, 2].map((idx) => {
          const angle = (frame * 0.03 + idx * 2.094);
          const ox = 250 + Math.cos(angle) * 212;
          const oy = 290 + Math.sin(angle) * 165;
          return (
            <circle
              key={idx}
              cx={ox}
              cy={oy}
              r={4 + Math.abs(Math.sin(frame * 0.08 + idx)) * 2.5}
              fill={idx % 2 === 0 ? palette.accent : "#ffffff"}
              opacity="0.72"
            />
          );
        })}
      </svg>
    </div>
  );
}
