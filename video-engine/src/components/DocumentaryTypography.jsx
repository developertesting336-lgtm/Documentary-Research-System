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
import { sampleGsapEase } from "../animations/gsapTimeline";
import {
  chooseTextPreset,
  sampleWordMotion,
} from "../animations/background/KineticTypographyEngine";

function parseStatNumber(raw) {
  const s = String(raw || "").trim();
  const match = s.match(/^([^\d-]*)(-?\d+(?:[.,]\d+)?)(.*)$/);
  if (!match) return null;
  const numericStr = match[2].replace(/,/g, "");
  const target = Number(numericStr);
  if (!Number.isFinite(target)) return null;
  const decimals = numericStr.includes(".") ? numericStr.split(".")[1].length : 0;
  return {
    prefix: match[1] || "",
    target,
    decimals,
    suffix: match[3] || "",
  };
}

function isCalendarYear(raw, aiIsYear = false) {
  if (aiIsYear === true) return true;
  const s = String(raw || "").trim();
  return /^(1[0-9]{3}|20[0-9]{2}|2100)$/.test(s);
}

function formatAnimatedStat(parsed, progress) {
  const current = parsed.target * progress;
  const formatted =
    parsed.decimals > 0
      ? current.toFixed(parsed.decimals)
      : Math.round(current).toLocaleString("en-US");
  return `${parsed.prefix}${formatted}${parsed.suffix}`;
}

function findStatSpokenStartFrame(wordTimings, primaryStat, fps) {
  if (!Array.isArray(wordTimings) || !primaryStat) return null;
  const digits = String(primaryStat).replace(/[^\d]/g, "");
  if (!digits) return null;
  const hit = wordTimings.find((w) => {
    const wt = String(w?.text || "").replace(/[^\d]/g, "");
    return wt && (wt === digits || wt.startsWith(digits) || digits.startsWith(wt));
  });
  if (!hit || !Number.isFinite(Number(hit.offset_ms))) return null;
  return Math.max(0, Math.round((Number(hit.offset_ms) / 1000) * fps));
}

/**
 * Concise kinetic keyword beats (NO long narration paragraphs on screen).
 */
function buildConciseBeats(scene, onScreenText) {
  const beats = [];
  const cleanOnScreen = String(onScreenText || "").replace(/\s+/g, " ").trim();
  if (cleanOnScreen.length >= 3) beats.push(cleanOnScreen);

  const aiKeywords = Array.isArray(scene?.ai_elements?.keywords)
    ? scene.ai_elements.keywords.filter(Boolean)
    : [];
  if (aiKeywords.length >= 2) {
    beats.push(aiKeywords.slice(0, 3).join(" · "));
  }

  const narration = String(scene?.narration || "").replace(/\s+/g, " ").trim();
  if (narration) {
    const sentences = narration
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 8 && s.split(/\s+/).length <= 14);
    for (const sentence of sentences) {
      if (!beats.some((b) => b.toLowerCase() === sentence.toLowerCase())) {
        beats.push(sentence);
      }
      if (beats.length >= 3) break;
    }
  }

  if (beats.length === 0 && scene?.section_title) {
    beats.push(String(scene.section_title).trim());
  }
  return beats.slice(0, 3);
}

/**
 * 100% procedural kinetic typography & data visualization engine (ZERO images).
 * Uses 35 distinct GSAP text animation presets (Hindi/Devanagari word-safe),
 * exact WordBoundary-synced stat count-ups, and animated bar infographics.
 */
export function DocumentaryTypography({
  scene,
  documentaryTitle,
  sceneNumber,
  totalScenes,
  sectionTitle,
  onScreenText,
  palette,
  durationInFrames = 240,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / Math.max(1, fps);

  const isOpeningScene = sceneNumber === 1;
  const localFallback = extractScriptElements(scene);
  const ai = scene?.ai_elements || null;

  const primaryStat = ai?.primary_stat ?? localFallback.primaryStat;
  const statLabel = ai?.stat_label || "";
  const isYear = isCalendarYear(primaryStat, ai?.is_year);
  const parsedStat = primaryStat && !isYear ? parseStatNumber(primaryStat) : null;
  const chartData = Array.isArray(ai?.chart_data) ? ai.chart_data : [];
  const layoutMode = ai?.layout_mode || "center-hero";

  const titleText = String(sectionTitle || "");
  const titleWords = titleText.split(/\s+/).filter(Boolean);
  const centerBeats = buildConciseBeats(scene, onScreenText);

  const titlePreset = chooseTextPreset(
    sceneNumber - 1,
    scene?.video_seed || "framewrite",
    titleText
  );
  const beatPreset = chooseTextPreset(
    sceneNumber + 7,
    scene?.video_seed || "framewrite",
    centerBeats.join(" ")
  );

  // Beat 1: Opening hero title
  const titleHoldEnd = Math.min(
    Math.round(fps * (isOpeningScene ? 3.2 : 2.6)),
    Math.round(durationInFrames * 0.34)
  );
  const titleFadeOutStart = Math.max(Math.round(fps * 1.1), titleHoldEnd - 14);
  const titleExit = interpolate(
    frame,
    [titleFadeOutStart, titleHoldEnd],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) }
  );
  const titleOpacity = 1 - titleExit;
  const ruleProgress = computeSpringProgress(frame, fps, 10, 16);
  const shimmerPos = interpolate(frame, [6, Math.max(38, titleHoldEnd)], [-35, 135], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Beat 2: Kinetic showcase (concise keywords + stats + animated bar charts)
  const beat2Start = titleHoldEnd - 2;
  const beat2End = Math.max(beat2Start + 36, durationInFrames - 16);
  const beat2Span = Math.max(1, beat2End - beat2Start);

  const beat2FadeIn = interpolate(frame, [beat2Start, beat2Start + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const beat2FadeOut = interpolate(frame, [beat2End - 14, beat2End], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const beat2Opacity = Math.min(beat2FadeIn, beat2FadeOut);
  const beat2Pop = computeSpringProgress(frame, fps, beat2Start + 2, 14);

  // Exact WordBoundary-synced stat reveal (NEVER shows premature 0 counter!)
  const spokenStatFrame = findStatSpokenStartFrame(
    scene?.word_timings,
    primaryStat,
    fps
  );
  const statCueStartFrame =
    spokenStatFrame !== null
      ? Math.max(beat2Start, Math.min(beat2End - Math.round(fps * 1.2), spokenStatFrame - 4))
      : beat2Start + 4;
  const statVisible = Boolean(primaryStat) && frame >= statCueStartFrame;
  const countProgress = sampleGsapEase(
    timeSec,
    statCueStartFrame / Math.max(1, fps),
    1.1,
    "power3.out"
  );
  const displayedStat = isYear
    ? String(primaryStat || "").replace(/,/g, "")
    : parsedStat
      ? formatAnimatedStat(parsedStat, countProgress)
      : primaryStat;

  const isSplitLeft = layoutMode === "split-left";
  const isSplitRight = layoutMode === "split-right";
  const alignItems = isSplitLeft
    ? "flex-start"
    : isSplitRight
      ? "flex-end"
      : "center";
  const textAlign = isSplitLeft ? "left" : isSplitRight ? "right" : "center";
  const chartMaxVal = chartData.reduce((m, d) => Math.max(m, d.value), 1);

  // Shockwave pulse ring
  const shockwaveT = Math.max(0, (frame - beat2Start) % 82) / 82;
  const shockwaveR = 110 + shockwaveT * 210;
  const shockwaveAlpha = frame >= beat2Start ? (1 - shockwaveT) * 0.36 : 0;

  // Dynamic concise beat cycling
  const beatCount = Math.max(1, centerBeats.length);
  const singleBeatDur = beat2Span / beatCount;
  const localBeatFrame = Math.max(0, frame - beat2Start);
  const activeBeatIndex = Math.min(
    beatCount - 1,
    Math.floor(localBeatFrame / singleBeatDur)
  );
  const beatLocalPos = localBeatFrame - activeBeatIndex * singleBeatDur;
  const beatLocalSec = beatLocalPos / Math.max(1, fps);
  const beatOut = interpolate(
    beatLocalPos,
    [Math.max(14, singleBeatDur - 11), singleBeatDur],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) }
  );
  const activeBeatText = centerBeats[activeBeatIndex] || "";
  const activeBeatWords = activeBeatText.split(/\s+/).filter(Boolean);
  const centerShimmer = interpolate((frame * 1.6) % 160, [0, 160], [-35, 135]);

  const paddedNum = String(sceneNumber || 1).padStart(2, "0");
  const paddedTotal = totalScenes ? String(totalScenes).padStart(2, "0") : "";

  // Extract a crisp short supporting line from narration to balance split layouts
  const supportPhrase = (() => {
    const raw = String(scene?.narration || "").replace(/\s+/g, " ").trim();
    if (!raw) return String(sectionTitle || "").trim();
    const first = raw.split(/(?<=[.!?।])\s+/)[0] || raw;
    const words = first.split(/\s+/).filter(Boolean);
    return words.length <= 16 ? first : words.slice(0, 15).join(" ");
  })();
  const supportWords = supportPhrase.split(/\s+/).filter(Boolean);

  // Subtle scrolling kinetic ticker strip at bottom edge
  const tickerText = [
    documentaryTitle,
    sectionTitle,
    ...(Array.isArray(ai?.keywords) ? ai.keywords : localFallback.keywords),
  ]
    .filter(Boolean)
    .map((s) => String(s).toUpperCase())
    .join("   ✦   ");
  const tickerShift = interpolate((frame * 1.4) % 900, [0, 900], [0, -50]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Minimal top-center chapter progress rail */}
      {totalScenes > 1 && (
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 10,
            opacity: 0.78,
          }}
        >
          {Array.from({ length: totalScenes }).map((_, idx) => {
            const isCurrent = idx === sceneNumber - 1;
            const isPast = idx < sceneNumber - 1;
            return (
              <span
                key={idx}
                style={{
                  width: isCurrent ? 30 : 7,
                  height: 5,
                  borderRadius: 99,
                  backgroundColor: isCurrent
                    ? palette.accent
                    : isPast
                      ? `${palette.secondary}aa`
                      : "rgba(255,255,255,0.22)",
                  boxShadow: isCurrent ? `0 0 14px ${palette.accent}` : "none",
                }}
              />
            );
          })}
        </div>
      )}

      {/* Soft radial/directional readability veil */}
      {titleOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: titleOpacity * 0.6,
            background:
              "radial-gradient(ellipse at center, rgba(4,7,18,0.7) 0%, rgba(4,7,18,0.22) 55%, transparent 82%)",
          }}
        />
      )}
      {beat2Opacity > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: beat2Opacity * 0.64,
            background: isSplitLeft
              ? "linear-gradient(90deg, rgba(4,7,18,0.82) 0%, rgba(4,7,18,0.42) 48%, transparent 100%)"
              : isSplitRight
                ? "linear-gradient(270deg, rgba(4,7,18,0.82) 0%, rgba(4,7,18,0.42) 48%, transparent 100%)"
                : "radial-gradient(ellipse at center, rgba(4,7,18,0.68) 0%, rgba(4,7,18,0.2) 52%, transparent 80%)",
          }}
        />
      )}

      {/* Beat 1: Opening Hero Title (35 GSAP kinetic presets) */}
      {titleOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 120px",
            opacity: titleOpacity,
          }}
        >
          {isOpeningScene && documentaryTitle && (
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "0.38em",
                textTransform: "uppercase",
                color: palette.accent,
                marginBottom: 24,
                opacity: computeSpringProgress(frame, fps, 2, 18),
                textShadow: `0 0 24px ${palette.accent}66`,
              }}
            >
              {documentaryTitle}
            </div>
          )}

          <h1
            style={{
              margin: 0,
              textAlign: "center",
              fontSize: isOpeningScene ? 104 : 92,
              lineHeight: 1.08,
              fontWeight: 800,
              fontFamily: "'Noto Sans Devanagari', Georgia, 'Times New Roman', serif",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "8px 26px",
              maxWidth: 1520,
            }}
          >
            {titleWords.map((word, idx) => {
              const wm = sampleWordMotion(titlePreset.id, timeSec, idx, 0.08);
              return (
                <span
                  key={idx}
                  style={{
                    display: "inline-block",
                    opacity: wm.opacity,
                    transform: `translate3d(${wm.x.toFixed(1)}px, ${wm.y.toFixed(1)}px, 0) scale(${wm.scale.toFixed(3)}) rotate(${wm.rotateDeg.toFixed(2)}deg)`,
                    backgroundImage: `linear-gradient(105deg, #ffffff 0%, #ffffff ${Math.max(0, shimmerPos - 16)}%, ${palette.accent} ${shimmerPos}%, #ffffff ${Math.min(100, shimmerPos + 16)}%, #cbd5e1 100%)`,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {word}
                </span>
              );
            })}
          </h1>

          <div
            style={{
              marginTop: 30,
              height: 3,
              width: interpolate(ruleProgress, [0, 1], [0, 320]),
              background: `linear-gradient(90deg, transparent, ${palette.accent}, ${palette.secondary}, transparent)`,
              boxShadow: `0 0 22px ${palette.accent}`,
              opacity: ruleProgress,
            }}
          />
        </AbsoluteFill>
      )}

      {/* Beat 2: Procedural Motion Graphics Showcase (ZERO images, balanced full-frame) */}
      {beat2Opacity > 0.01 && (
        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems,
            justifyContent: "center",
            padding: "0 120px",
            opacity: beat2Opacity,
          }}
        >
          {/* Giant ultra-subtle drifting chapter numeral watermark (fills empty space cleanly) */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: isSplitRight ? 110 : isSplitLeft ? undefined : "50%",
              right: isSplitLeft ? 110 : undefined,
              transform: `translate(${isSplitLeft || isSplitRight ? "0" : "-50%"}, calc(-52% + ${interpolate(
                beat2Pop,
                [0, 1],
                [40, 0]
              ).toFixed(1)}px))`,
              fontSize: 340,
              fontWeight: 900,
              lineHeight: 1,
              fontFamily: "Georgia, 'Times New Roman', serif",
              color: palette.accent,
              opacity: (isSplitLeft || isSplitRight ? 0.1 : 0.06) * beat2Pop,
              userSelect: "none",
              pointerEvents: "none",
            }}
          >
            {paddedNum}
          </div>

          {/* Balanced Opposite-Side Kinetic Story Panel for split-left / split-right layouts */}
          {(isSplitLeft || isSplitRight) && (
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: isSplitRight ? 115 : undefined,
                right: isSplitLeft ? 115 : undefined,
                transform: `translate3d(0, -50%, 0)`,
                width: 620,
                display: "flex",
                flexDirection: "column",
                alignItems: isSplitRight ? "flex-start" : "flex-end",
                textAlign: isSplitRight ? "left" : "right",
                gap: 18,
              }}
            >
              {/* Animated vertical glowing accent bar */}
              <div
                style={{
                  width: 64,
                  height: 4,
                  borderRadius: 99,
                  background: `linear-gradient(90deg, ${palette.accent}, ${palette.secondary})`,
                  boxShadow: `0 0 18px ${palette.accent}66`,
                  opacity: beat2Pop,
                }}
              />
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.28em",
                  textTransform: "uppercase",
                  color: palette.accent,
                  opacity: beat2Pop * 0.9,
                }}
              >
                {sectionTitle}
              </div>
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 600,
                  lineHeight: 1.42,
                  color: palette.highlight,
                  fontFamily: "'Noto Sans Devanagari', Georgia, serif",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: isSplitRight ? "flex-start" : "flex-end",
                  gap: "4px 10px",
                  opacity: beat2Pop * 0.88,
                }}
              >
                {supportWords.map((w, i) => {
                  const wm = sampleWordMotion(beatPreset.id, Math.max(0, beatLocalSec - 0.12), i, 0);
                  return (
                    <span
                      key={i}
                      style={{
                        display: "inline-block",
                        opacity: wm.opacity,
                        transform: `translate3d(0, ${(wm.y * 0.6).toFixed(1)}px, 0)`,
                      }}
                    >
                      {w}
                    </span>
                  );
                })}
              </div>
              {/* Subtle animated progress bars accent */}
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {[0.4, 0.72, 0.52, 0.9].map((ratio, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: 6,
                      height: Math.round(
                        18 + ratio * 28 * (0.6 + Math.abs(Math.sin(timeSec * 2.2 + idx * 0.9)) * 0.4)
                      ),
                      borderRadius: 99,
                      background: idx % 2 === 0 ? palette.accent : palette.secondary,
                      opacity: 0.55 * beat2Pop,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Micro kicker (no concentric rings, no radar circles) */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 14,
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              color: palette.accent,
              opacity: beat2Pop * 0.92,
            }}
          >
            <span style={{ width: 26, height: 1, background: `linear-gradient(90deg, transparent, ${palette.accent})` }} />
            <span>
              {statVisible
                ? statLabel || "VERIFIED FIGURE"
                : paddedTotal
                  ? `CHAPTER ${paddedNum} · ${paddedTotal}`
                  : `CHAPTER ${paddedNum}`}
            </span>
            <span style={{ width: 26, height: 1, background: `linear-gradient(90deg, ${palette.accent}, transparent)` }} />
          </div>

          {/* Animated Numerical Typography (hidden until spoken cue!) */}
          {statVisible && (
            <div
              style={{
                fontSize: 148,
                fontWeight: 800,
                lineHeight: 0.95,
                letterSpacing: "-0.04em",
                fontFamily: "Georgia, 'Times New Roman', serif",
                backgroundImage: `linear-gradient(115deg, #ffffff 0%, ${palette.highlight} ${Math.max(10, centerShimmer - 18)}%, ${palette.accent} ${centerShimmer}%, ${palette.secondary} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 18px 42px rgba(0,0,0,0.8))",
              }}
            >
              {displayedStat}
            </div>
          )}

          {/* Dynamic GSAP Animated Bar Chart */}
          {chartData.length >= 2 && (
            <div
              style={{
                width: 680,
                maxWidth: "82%",
                marginTop: statVisible ? 18 : 10,
                marginBottom: 14,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                opacity: beat2Pop,
              }}
            >
              {chartData.map((item, idx) => {
                const barProg = sampleGsapEase(
                  timeSec,
                  (beat2Start + 4 + idx * 4) / Math.max(1, fps),
                  1.05,
                  "power3.out"
                );
                const pct = Math.max(6, Math.round((item.value / chartMaxVal) * 100 * barProg));
                return (
                  <div key={`${item.label}-${idx}`} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span style={{ width: 130, fontSize: 16, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: palette.highlight, textAlign: "right", flexShrink: 0 }}>
                      {item.label}
                    </span>
                    <div style={{ flex: 1, height: 16, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: `linear-gradient(90deg, ${palette.secondary}, ${palette.accent})`, boxShadow: `0 0 14px ${palette.accent}88` }} />
                    </div>
                    <span style={{ width: 76, fontSize: 17, fontWeight: 800, color: palette.accent, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
                      {Math.round(item.value * barProg).toLocaleString("en-US")}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Concise Kinetic Beats (35 GSAP presets, Hindi/Devanagari safe) */}
          {activeBeatWords.length > 0 && (
            <div
              style={{
                marginTop: statVisible ? 18 : 6,
                fontSize: statVisible ? 32 : 50,
                fontWeight: 700,
                lineHeight: 1.24,
                textAlign,
                fontFamily: "'Noto Sans Devanagari', Georgia, 'Times New Roman', serif",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: isSplitLeft ? "flex-start" : isSplitRight ? "flex-end" : "center",
                gap: "4px 14px",
                maxWidth: isSplitLeft || isSplitRight ? 920 : 1240,
                overflowWrap: "break-word",
                opacity: activeBeatIndex === beatCount - 1 ? 1 : beatOut,
              }}
            >
              {activeBeatWords.map((word, idx) => {
                const wm = sampleWordMotion(beatPreset.id, beatLocalSec, idx, 0);
                return (
                  <span
                    key={`${activeBeatIndex}-${idx}`}
                    style={{
                      display: "inline-block",
                      opacity: wm.opacity,
                      transform: `translate3d(${wm.x.toFixed(1)}px, ${wm.y.toFixed(1)}px, 0) scale(${wm.scale.toFixed(3)}) rotate(${wm.rotateDeg.toFixed(2)}deg)`,
                      backgroundImage: `linear-gradient(105deg, #ffffff 0%, #ffffff ${Math.max(0, centerShimmer - 18)}%, ${palette.accent} ${centerShimmer}%, #ffffff ${Math.min(100, centerShimmer + 18)}%, ${palette.highlight} 100%)`,
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                    }}
                  >
                    {word}
                  </span>
                );
              })}
            </div>
          )}

          {/* Glowing underline & active beat progress dots */}
          <div
            style={{
              marginTop: 22,
              height: 2.5,
              width: interpolate(beat2Pop, [0, 1], [0, 260]),
              background: `linear-gradient(90deg, transparent, ${palette.accent}, ${palette.secondary}, transparent)`,
              boxShadow: `0 0 18px ${palette.accent}aa`,
            }}
          />

          {beatCount > 1 && (
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, opacity: 0.85 }}>
              {Array.from({ length: beatCount }).map((_, idx) => {
                const isCurrent = idx === activeBeatIndex;
                const fillPct = isCurrent
                  ? Math.min(100, Math.round((beatLocalPos / Math.max(1, singleBeatDur)) * 100))
                  : idx < activeBeatIndex
                    ? 100
                    : 0;
                return (
                  <span key={idx} style={{ position: "relative", overflow: "hidden", width: isCurrent ? 36 : 8, height: 5, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.2)" }}>
                    <span style={{ position: "absolute", inset: 0, width: `${fillPct}%`, borderRadius: 99, backgroundColor: palette.accent, boxShadow: isCurrent ? `0 0 10px ${palette.accent}` : "none" }} />
                  </span>
                );
              })}
            </div>
          )}

          {/* Subtle kinetic marquee ticker band across lower edge (keeps full frame animated) */}
          {tickerText && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 28,
                overflow: "hidden",
                whiteSpace: "nowrap",
                opacity: 0.24 * beat2Pop,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.32em",
                  color: palette.highlight,
                  transform: `translate3d(${tickerShift.toFixed(2)}%, 0, 0)`,
                }}
              >
                {`${tickerText}   ✦   ${tickerText}   ✦   ${tickerText}`}
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
