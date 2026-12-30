import { captionPlan } from "../animations/captionPlan";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { supported } from "../animations/identity/StatisticsValidator";

import { RevealText } from "./RevealText";

function findStatSpokenStartFrame(wordTimings, primaryStat, fps) {
  if (!Array.isArray(wordTimings) || !primaryStat) return null;
  const digits = String(primaryStat).replace(/[^\d]/g, "");
  if (!digits) return null;
  const hit = wordTimings.find((w) => {
    const wt = String(w?.text || "").replace(/[^\d]/g, "");
    return wt && (wt === digits);
  });
  if (!hit || !Number.isFinite(Number(hit.offset_ms))) return null;
  return Math.max(0, Math.round((Number(hit.offset_ms) / 1000) * fps));
}

const clamp = x => Math.max(0, Math.min(1, x));

export function DocumentaryTypography({
  scene, sceneNumber, totalScenes, sectionTitle, onScreenText, palette, durationInFrames,
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ai = scene.ai_elements || {};
  const seconds = durationInFrames / fps;
  const now = frame / fps;
  const shots = scene.topicShots || [];
  const scale = shots.length ? seconds / shots.at(-1).endSec : 1;
  const shot = shots.find(s => now >= s.startSec * scale && now < s.endSec * scale);
  const candidate = ai.primary_stat;
  const verified = ai.stat_label && supported(candidate, scene) ? candidate : null;
  const rows = (ai.chart_data || []).filter(d => supported(d.value, scene));
  const chart = rows.length >= 2;
  const useShots = shot && !chart;
  const statFrame = findStatSpokenStartFrame(scene.word_timings, verified, fps);
  const inStatWindow = !useShots || (statFrame == null ? shot === shots[0] :
    statFrame >= shot.startSec * scale * fps && statFrame < shot.endSec * scale * fps);
  const align = { "split-left": "left", "split-right": "right" }[ai.layout_mode] || "center";
  const anchor = { left: "flex-start", right: "flex-end", center: "center" }[align];

  const plan = captionPlan(scene, onScreenText, seconds, chart || verified != null);
  const titleEnd = useShots ? Math.min(1.65, shots[0].endSec * scale * .38) : plan.titleEnd;
  const opening = now < titleEnd;
  const second = now >= plan.change;
  const start = opening ? 0 : useShots ? Math.max(titleEnd, shot.startSec * scale)
    : second ? plan.change : titleEnd;
  const end = opening ? titleEnd : useShots ? shot.endSec * scale : second ? seconds : plan.change;
  const enter = (now - start) / Math.min(0.72, (end - start) * 0.37);
  const exit = clamp((end - now) / Math.min(0.24, (end - start) * 0.2));
  const message = opening ? sectionTitle : useShots ? shot.caption || sectionTitle : plan.lines[second ? 1 : 0];
  const quoted = useShots && shot.quantity && !message.toLowerCase().includes(shot.quantity.toLowerCase());
  const stat = quoted ? shot.quantity : inStatWindow && !shot?.quantity ? verified : null;
  const data = chart || stat != null;
  const cue = quoted ? shot.cue * scale * fps : statFrame;
  const statProgress = clamp((frame - Math.max(titleEnd * fps, cue ?? 0)) / (0.42 * fps));
  const maximum = Math.max(1, ...rows.map(d => d.value));
  const pad = n => String(n).padStart(2, "0");

  return (
    <AbsoluteFill style={{
      padding: "108px 158px", alignItems: anchor, justifyContent: "center",
      background: align === "center" ? "radial-gradient(ellipse, #040811a8, transparent 80%)"
        : `linear-gradient(to ${align === "left" ? "right" : "left"}, #040811cc, #04081166 54%, transparent)`,
      color: "#fffdf8", textAlign: align, fontFamily: "Arial, sans-serif",
    }}>
      <div style={{ width: scene.topicShots?.length ? 920 : align === "center" ? 1440 : 1140, display: "flex",
        flexDirection: "column", alignItems: anchor }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24,
          flexDirection: align === "right" ? "row-reverse" : "row", marginBottom: 28,
          opacity: clamp(now * 4), fontSize: 32, fontWeight: 700, letterSpacing: 5 }}>
          <div style={{ background: palette.accent, height: 5, width: 110 * clamp(now * 1.5) }} />
          {pad(sceneNumber)} / {pad(totalScenes)}
        </div>
        <div style={{ width: "100%", opacity: exit, transform: `translateY(${(exit - 1) * 24}px)` }}>
          {message && <RevealText text={message} progress={enter}
            size={opening ? 116 : data ? 68 : 92} height={opening || !data ? 620 : 252}
            style={{ textShadow: "0 4px 16px #0009" }} />}
          {!opening && stat != null && (
            <div style={{ opacity: statProgress, color: palette.accent, marginTop: 18 }}>
              <RevealText text={stat} progress={statProgress} size={112} height={145} />
              {!quoted && ai.stat_label && <RevealText text={ai.stat_label} progress={statProgress}
                size={38} height={76} style={{ fontFamily: "Arial, sans-serif" }} />}
            </div>
          )}
          {!opening && chart && (
            <div style={{ marginTop: 26, opacity: clamp(enter) }}>
              {rows.map((row, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "34% 1fr 19%",
                  alignItems: "center", gap: 24, height: Math.min(80, 300 / rows.length) }}>
                  <RevealText text={row.label} progress={enter} size={36} height={Math.floor(270 / rows.length)}
                    style={{ textAlign: "right", fontFamily: "Arial, sans-serif" }} />
                  <div style={{ height: 16, background: "#ffffff26" }}>
                    <div style={{ background: palette.accent, height: "100%",
                      width: `${100 * row.value / maximum * clamp(enter - i * 0.08)}%` }} />
                  </div>
                  <RevealText text={row.value} progress={enter} size={36} height={Math.floor(270 / rows.length)}
                    style={{ textAlign: "left", fontFamily: "Arial, sans-serif" }} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}
