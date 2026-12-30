import "@fontsource/space-grotesk/latin-700.css";
import { KineticCanvas } from "./KineticCanvas";
import { RevealText } from "./RevealText";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { gsap } from "gsap";
import { SeededRandom } from "../animations/background/SeededRandom";

import {
  UNIQUE_INTRO_STYLES as INTRO_STYLES,
  resolveIntroStyle,
} from "../animations/identity/UniqueIntroGenerator";

function chooseIntroStyle(seed = "framewrite") {
  const rng = new SeededRandom(`intro:${seed}`);
  return rng.pick(INTRO_STYLES);
}

function getAutoTitleSize(title = "") {
  const len = String(title).length;
  if (len <= 18) return 112;
  if (len <= 28) return 92;
  if (len <= 42) return 76;
  return 62;
}

/**
 * 12 distinct 5-second professional documentary intro sequences.
 * Zero rotating circles, zero radar rings, zero cartoon presenters.
 */
export function DocumentaryIntro({
  title = "Documentary",
  subtitle = "",
  palette,
  introStyle: requestedStyle = "",
  videoSeed = "framewrite",
  durationInFrames = 150,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / Math.max(1, fps);
  const durSec = durationInFrames / Math.max(1, fps);
  const style = resolveIntroStyle(requestedStyle) || chooseIntroStyle(videoSeed);

  const editorial = style === "minimal-editorial";
  const state = { p: 0, textP: 0, outP: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(state, { p: 1, duration: Math.min(1.1, durSec * 0.35), ease: "power3.out" }, 0);
  tl.to(state, { textP: 1, duration: 0.9, ease: "power4.out" }, 0.35);
  tl.to(state, { outP: 1, duration: 0.55, ease: "power2.in" }, Math.max(1.5, durSec - 0.55));
  tl.time(Math.max(0, Math.min(durSec, t)));
  tl.kill();

  const opacity = 1 - state.outP;
  const titleFontSize = getAutoTitleSize(title);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgA,
        opacity,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {/* Clean gradient foundation */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(135deg, ${palette.bgA} 0%, ${palette.bgB} 60%, ${palette.bgA} 100%)`,
        }}
      />

      {/* Style-specific geometric architectural motion (NO rotating circles) */}
      {(style === "sliding-panels" || style === "staggered-blocks") && (
        <AbsoluteFill style={{ flexDirection: "row" }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const slide = interpolate(
              state.p,
              [Math.max(0, i * 0.12), Math.min(1, 0.5 + i * 0.12)],
              [-100, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  background: i % 2 === 0 ? palette.bgB : palette.bgA,
                  borderRight: `1px solid ${palette.accent}22`,
                  transform: style === "staggered-blocks"
                    ? `translate3d(0, ${i % 2 ? -slide : slide}%, 0)`
                    : `translate3d(${slide * 5}%, 0, 0)`,
                }}
              />
            );
          })}
        </AbsoluteFill>
      )}

      {style === "split-screen-h" && (
        <>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "50%", backgroundColor: palette.bgB, transform: `translate3d(${(1 - state.p) * -100}%, 0, 0)`, borderBottom: `2px solid ${palette.accent}44` }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "50%", backgroundColor: palette.bgA, transform: `translate3d(${(1 - state.p) * 100}%, 0, 0)` }} />
        </>
      )}

      {style === "diagonal-wipe" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(125deg, ${palette.accent}24 0%, transparent 45%, ${palette.secondary}1f 100%)`,
            clipPath: `polygon(0 0, ${(state.p * 140).toFixed(1)}% 0, ${(state.p * 110).toFixed(1)}% 100%, 0 100%)`,
          }}
        />
      )}

      {style === "color-sweep" && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${interpolate(state.p, [0, 1], [-40, 110])}%`,
            width: "35%",
            background: `linear-gradient(90deg, transparent, ${palette.accent}35, transparent)`,
            transform: "skewX(-16deg)",
          }}
        />
      )}

      {style === "curtain-v" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderTop: `3px solid ${palette.accent}`,
            borderBottom: `3px solid ${palette.secondary}`,
            clipPath: `inset(${((1 - state.p) * 50).toFixed(1)}% 0 ${((1 - state.p) * 50).toFixed(1)}% 0)`,
            background: `linear-gradient(180deg, ${palette.accent}18, transparent 40%, ${palette.secondary}14)`,
          }}
        />
      )}

      {(style === "layered-parallax" || style === "object-entrance" || style === "camera-flythrough") && (
        <AbsoluteFill style={{ opacity: 0.4 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${10 + i * 28}%`,
                top: `${16 + i * 18}%`,
                width: `${28 - i * 4}%`,
                height: 4,
                background: `linear-gradient(90deg, transparent, ${i % 2 === 0 ? palette.accent : palette.secondary}, transparent)`,
                transform: style === "object-entrance"
                  ? `translateY(${(1 - state.p) * 180}px) rotate(-35deg) scaleX(${state.p})`
                  : `translateX(${(1 - state.p) * (i % 2 === 0 ? -180 : 180)}px)`,
              }}
            />
          ))}
        </AbsoluteFill>
      )}

      <AbsoluteFill style={{opacity: .72, mixBlendMode: "screen"}}>
        <KineticCanvas backgroundOnly seed={videoSeed} base={palette.bgA}
          time={t} elapsed={t} duration={durSec} />
      </AbsoluteFill>
      {/* Centered Editorial Title & Subtitle */}
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: editorial ? "flex-start" : "center",
          justifyContent: "center",
          padding: "0 110px",
          textAlign: editorial ? "left" : "center",
        }}
      >
        <div
          style={{
            width: interpolate(state.textP, [0, 1], [0, 160]),
            height: 3,
            background: `linear-gradient(90deg, transparent, ${palette.accent}, transparent)`,
            marginBottom: 28,
          }}
        />

        <div style={{
          width: "100%", maxWidth: 1510, color: "#fffdf6",
          transform: style === "kinetic-type"
            ? `translateX(${(state.textP - 1) * 180}px) skewX(${(state.textP - 1) * 8}deg)`
            : `scale(${1 + 0.035 * t / durSec})`,
          clipPath: style === "mask-reveal"
            ? `inset(-10% ${100 * (1 - state.textP)}% -10% -5%)` : undefined,
          transformOrigin: editorial ? "left center" : "center",
          textShadow: "0 6px 28px #0009",
        }}>
          <RevealText text={title} size={titleFontSize + 14} height={480}
            style={{fontFamily:editorial?"Georgia, serif":"'Space Grotesk', 'Noto Sans Devanagari', sans-serif",letterSpacing:"-0.024em"}}
            progress={(t - 0.16) / 1.12} />
        </div>
        {subtitle && subtitle !== title && subtitle.length <= 120 && (
          <div style={{ width: "100%", maxWidth: 1260, marginTop: 28 }}>
            <RevealText text={subtitle} size={48} height={202}
              progress={(t - 0.96) / 0.88}
              style={{ fontFamily: "Arial, 'Noto Sans Devanagari', sans-serif",
                fontWeight: 500, color: palette.accent }} />
          </div>
        )}

        <div
          style={{
            width: interpolate(state.textP, [0, 1], [0, 260]),
            height: 2,
            background: `linear-gradient(90deg, transparent, ${palette.secondary}, transparent)`,
            marginTop: 32,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export { INTRO_STYLES, chooseIntroStyle };
