import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getScenePalette } from "./animations/motion";
import { SceneTransition } from "./transitions/SceneTransition";
import { RevealText } from "./components/RevealText";

const motions = ["pop", "left", "drop", "right", "rise", "words"];
const clean = value => String(value || "").trim().replace(/\s+/g, " ");

// Keep narration in order, breaking near punctuation without splitting words.
// Allocate time by word count when the voice track has no word timestamps.
function phrases(text, seconds) {
  const words = text.split(" ");
  const count = Math.max(1, Math.min(Math.ceil(words.length / 8), Math.floor(seconds / 2)));
  const result = [];
  let start = 0;
  for (let left = count; left > 0; left--) {
    const target = Math.round((words.length - start) / left);
    let end = start + target;
    if (left > 1) {
      for (const shift of [0, -1, 1, -2, 2]) {
        const cut = end + shift;
        if (cut >= start + 3 && words.length - cut >= 3 * (left - 1) &&
            /[.,;!?।]$/u.test(words[cut - 1])) {
          end = cut;
          break;
        }
      }
    }
    result.push({ text: words.slice(start, end).join(" "),
      from: seconds * start / words.length, to: seconds * end / words.length });
    start = end;
  }
  return result;
}

function entrance(mode, p, width, height) {
  const remaining = (1 - p) ** 3;
  const bounce = (1 - p) ** 2 * (1 - 3.4 * p);
  switch (mode) {
    case "pop": return `scale(${1 - .55 * bounce})`;
    case "left": return `translateX(${-width * remaining}px)`;
    case "right": return `translateX(${width * remaining}px)`;
    case "drop": return `translateY(${-height * .72 * bounce}px)`;
    case "rise": return `translateY(${height * .65 * remaining}px)`;
    default: return "none";
  }
}

export function Scene({ scene, sceneIndex = 0, totalScenes, documentaryTitle,
  durationInFrames, palette = getScenePalette(sceneIndex) }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const seconds = durationInFrames / fps;
  const time = frame / fps;
  const heading = clean(scene.section_title);
  const copy = clean(scene.narration) || clean(scene.on_screen_text) || heading || documentaryTitle || "";
  const beats = React.useMemo(() => phrases(copy, seconds), [copy, seconds]);
  const index = Math.max(0, beats.findLastIndex(beat => time >= beat.from));
  const beat = beats[index];
  const mode = motions[(sceneIndex + index) % motions.length];
  const length = beat.to - beat.from;
  const p = Math.min(1, (time - beat.from) / Math.min(.55, length * .28));
  const exit = Math.max(0, 1 - (beat.to - time) / Math.min(.18, length * .12));
  const label = heading || clean(scene.on_screen_text);
  const showLabel = label && label.length <= 60 && !copy.toLowerCase().includes(label.toLowerCase());
  const drift = 20 + 60 * (sceneIndex % 2 ? 1 - time / seconds : time / seconds);

  return (
    <SceneTransition durationInFrames={durationInFrames} transition={scene.transition || "fade"}
      sceneIndex={sceneIndex} videoSeed={scene.video_seed || "framewrite"}>
      <AbsoluteFill style={{ overflow: "hidden", color: "white",
        background: `radial-gradient(ellipse at ${drift}% 15%, ${palette.glow}, transparent 68%),
          linear-gradient(150deg, ${palette.bgB}, ${palette.bgA})` }}>
        <div style={{ position: "absolute", top: "10%", left: "10%", right: "10%",
          display: "flex", alignItems: "center", gap: width * .02, color: palette.accent,
          font: `bold ${width * .019}px Arial, sans-serif` }}>
          <span>{String(sceneIndex + 1).padStart(2, "0")} / {String(totalScenes || 1).padStart(2, "0")}</span>
          {showLabel && <div style={{ flex: 1 }}>
            <RevealText text={label} progress={Math.min(1, time / .45)} size={width * .024}
              height={height * .12} style={{ textAlign: "right", fontFamily: "Arial, sans-serif" }} />
          </div>}
        </div>
        <AbsoluteFill style={{ justifyContent: "center", paddingInline: "10%",
          opacity: Math.min(1, p * 3) * (1 - exit),
          transform: `translateY(${-(exit ** 2) * height * .04}px) ${entrance(mode, p, width, height)}` }}>
          <RevealText text={beat.text} progress={mode === "words" ? p : 1}
            size={width * .078} height={height * .52}
            style={{ textAlign: "center", color: index % 2 ? palette.accent : "#fff" }} />
        </AbsoluteFill>
        {scene.audio_file && <Audio src={staticFile(`audio/${scene.audio_file}`)} />}
      </AbsoluteFill>
    </SceneTransition>
  );
}
