import { ShotArt } from "./components/ShotArt";
import { directShots } from "./engine/shotDirector";
import { TopicStage } from "./components/TopicStage";
import { LightTrails } from "./engine/LightTrails";
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { phrases } from "./animations/kinetic";
import { getScenePalette } from "./animations/motion";
import { getQualityMode } from "./engine/qualityModes";
import { directionFor, syncPhrases } from "./engine/direction";
import { getMorphPath, sampleMotionPath } from "./engine/morphLayer";
import { ThreeCinematicLayer, hasWebGL } from "./engine/ThreeCinematicLayer";
import { SceneTransition } from "./transitions/SceneTransition";
import { KineticCanvas } from "./components/KineticCanvas";
import { validateSceneStatistics } from "./animations/identity/StatisticsValidator";

function Chart({ rows, palette, side, time }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <svg viewBox="0 0 800 620" style={{ position: "absolute", [side]: "5%", width: "40%", top: "21%" }}>
      {rows.map((r, i) => {
        const p = 1 - (1 - Math.max(0, Math.min(1, (time - i * 0.18) / 0.8))) ** 3;
        return (
          <g key={i} transform={`translate(35 ${90 + 145 * i})`} opacity={p}>
            <text
              fill="white"
              fontFamily="Arial,sans-serif"
              fontSize={Math.min(40, 960 / r.label.length)}
            >
              {r.label}
            </text>
            <text x="730" textAnchor="end" fontSize="38" fill={palette.accent}>
              {r.value}
            </text>
            <rect y="28" width="730" height="24" rx="10" fill="#ffffff1a" />
            <rect
              y="28"
              width={(730 * p * r.value) / max}
              height="24"
              rx="10"
              fill={i % 2 ? palette.secondary : palette.accent}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function Scene({
  scene,
  sceneIndex = 0,
  totalScenes,
  documentaryTitle,
  durationInFrames,
  palette = getScenePalette(sceneIndex),
  renderMode = "advanced",
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = durationInFrames / fps,
    time = frame / fps;
  const mode = getQualityMode(renderMode);
  const seed = scene.video_seed || documentaryTitle || "framewrite";
  const base = useMemo(
    () => scene.direction || directionFor(scene, sceneIndex, seed),
    [scene, sceneIndex, seed],
  );
  const copy = String(
    scene.narration || scene.on_screen_text || scene.section_title || documentaryTitle || "",
  )
    .trim()
    .replace(/\s+/g, " ");
  const beats = useMemo(
    () => syncPhrases(phrases(copy, seconds), scene.word_timings, seconds),
    [copy, seconds, scene.word_timings],
  );
  const index = Math.max(
    0,
    beats.findLastIndex((b) => time >= b.from),
  );
  const beat = beats[index],
    elapsed = time - beat.from,
    duration = beat.to - beat.from;
  const rows = useMemo(() => {
    const rows = scene.ai_elements?.chart_data?.length
      ? scene.ai_elements.chart_data
      : scene.visual_data;
    const ai_elements = { chart_data: Array.isArray(rows) ? rows : [] };
    validateSceneStatistics({ scenes: [{ narration: scene.narration, ai_elements }] });
    return ai_elements.chart_data.filter((r) => r.value >= 0).slice(0, 4);
  }, [scene]);
  const chart = rows.length > 1;
  const shots = useMemo(()=>scene.topicShots?.length ? scene.topicShots : directShots(scene),[scene]);
  const clock = time * shots.at(-1).endSec / seconds;
  const shot = shots.find(s=>clock >= s.startSec && clock < s.endSec) || shots.at(-1);
  const progress = Math.max(0, Math.min(1,(clock-shot.startSec)/(shot.endSec-shot.startSec)));
  const d = useMemo(()=>({...base,camera:shot.camera || base.camera,action:shot.action || base.action,
    effects:shot.effects?.length ? shot.effects : base.effects}),[base,shot]);
  const art = !chart && shot.illustration;
  const kind = shot.model || (!art && d.parts?.length ? "assembly" : null);
  const vrm =
    mode.useVrm && /^[\w-]+\.vrm$/i.test(scene.vrm_file || "") ? "models/" + scene.vrm_file : null;
  // Use the dimensional word as the start of the sentence, keeping the rest
  // of the caption intact and avoiding duplicated text in adjacent columns.
  const first = beat.text.split(" ")[0];
  const webgl = mode.useThreeLayer && scene.gpu_tier !== "software" && !chart && !art && hasWebGL();
  const word =
    webgl &&
    !kind &&
    !vrm &&
    /^[a-zA-Z]{3,14}$/.test(first) &&
    first.toLowerCase() === d.focus?.toLowerCase() &&
    beat.text.length > first.length
      ? first
      : null;
  const subject = webgl && (kind || vrm || word);
  const projected = !webgl && !chart && kind && kind !== "assembly";
  const side = word ? "left" : art || chart || subject || projected ? d.side : null;
  const heading = String(scene.section_title || "").trim();
  const label = [
    String(sceneIndex + 1).padStart(2, "0") + " / " + String(totalScenes || 1).padStart(2, "0"),
    heading.length <= 58 ? heading : "",
  ].join("     ");
  const colors = { ...palette, ...d.palette };
  const liquid =
    mode.useMorphLayer &&
    !/cut/i.test(d.transition) &&
    (/liquid|morph/i.test(d.transition) || sceneIndex % 3 === 1);
  const wipe = Math.min(1, time / Math.min(0.8, seconds * 0.25));
  const path = mode.useMorphLayer && sampleMotionPath(sceneIndex, (time * 0.11) % 1);
  const options = {
    seed,
    scene: sceneIndex,
    time,
    beat: index,
    elapsed,
    duration,
    palette: colors,
    renderMode: mode.id,
  };
  return (
    <SceneTransition
      durationInFrames={durationInFrames}
      sceneIndex={sceneIndex}
      videoSeed={seed}
      transition={liquid ? "cut" : d.transition}
    >
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <KineticCanvas
          {...options}
          backgroundOnly
          mood={scene.ai_elements?.mood}
          motif={null}
        />
        {mode.useMorphLayer && (
          <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, width: "100%" }}>
            <path d={path.d} fill="none" stroke={colors.secondary} opacity=".18" strokeWidth="2" />
            <circle cx={path.x} cy={path.y} r="5" fill={colors.highlight} opacity=".65" />
          </svg>
        )}
        {webgl &&
          mode.usePostprocessing &&
          scene.gpu_tier !== "low" &&
          /streak|trail/i.test(d.effects.join(" ")) && (
            <LightTrails time={time} color={colors.accent} seed={d.hash} />
          )}
        {art && <ShotArt id={art} p={progress} side={side} palette={colors} camera={d.camera}/> }
        {subject && (
          <ThreeCinematicLayer
            tier={scene.gpu_tier}
            d={d}
            kind={kind}
            side={side}
            mode={mode}
            t={time}
            word={word}
            vrm={vrm}
            progress={progress}
            drop={scene.settle?.[Math.min(120, Math.round(time * 60))] || 0}
          />
        )}
        {projected && (
          <TopicStage
            shots={shots}
            software
            palette={colors}
            durationInFrames={durationInFrames}
            index={sceneIndex}
            align={side === "left" ? "split-right" : "split-left"}
          />
        )}
        {chart && <Chart rows={rows} palette={colors} side={side} time={time} />}
        <KineticCanvas
          {...options}
          foreground
          text={word ? beat.text.slice(first.length + 1) : beat.text}
          label={label}
          side={side}
          focus={d.focus}
          typography={d.typography}
        />
        {liquid && wipe < 1 && (
          <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, width: "100%" }}>
            <path
              d={getMorphPath(sceneIndex, sceneIndex + 1, wipe)}
              fill={colors.secondary}
              transform={`translate(${960 + 1450 * wipe} 540) scale(${22 * (1 - wipe) ** 2})`}
            />
          </svg>
        )}
        {scene.audio_file && <Audio src={staticFile("audio/" + scene.audio_file)} />}
      </AbsoluteFill>
    </SceneTransition>
  );
}
