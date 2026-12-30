import React, { useLayoutEffect, useRef } from "react";
import * as T from "three";
import { SVGRenderer } from "three/addons/renderers/SVGRenderer.js";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { buildModel } from "./topicModels.mjs";

function studio(host,software) {
  const canvas = document.createElement("canvas");
  const context = !software && canvas.getContext("webgl2", {
    alpha: true, antialias: true, preserveDrawingBuffer: true,
  });
  // Software-only browsers can still project the same geometry and camera.
  const renderer = context ? new T.WebGLRenderer({ canvas, context, alpha: true }) : new SVGRenderer();
  renderer.setSize(720, 720);
  const surface = renderer.domElement;
  Object.assign(surface.style, { width: "100%", height: "100%", display: "block" });
  host.appendChild(surface);
  const world = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .1, 30);
  world.add(new T.AmbientLight(0xfffaff, .67));
  const key = new T.DirectionalLight(0xffefd7, 2.1);
  key.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0xa4d6ff, 2.7);
  rim.position.set(4, 2, -3);
  world.add(key, rim);
  const models = new Map();
  return {
    draw(kind, accent, secondary, angle, height, distance, progress) {
      if (!kind) return;
      const id = [kind, accent, secondary].join("/");
      if (!models.has(id)) {
        const model = buildModel(kind, accent, secondary);
        models.set(id, model);
        world.add(model);
      }
      for (const [name, model] of models) model.visible = name === id;
      const subject = models.get(id);
      subject.userData.pose?.(progress);
      if (kind === "cup") subject.position.y = -.3 + .44 * T.MathUtils.smoothstep(progress, .04, .65);
      camera.position.set(distance * Math.sin(angle), height, distance * Math.cos(angle));
      camera.lookAt(0, 0, 0);
      renderer.render(world, camera);
      if (!context) surface.style.backgroundColor = "transparent";
    },
    dispose() {
      const materials = new Set();
      world.traverse(o => {
        o.geometry?.dispose();
        if (o.material) materials.add(o.material);
      });
      materials.forEach(m => m.dispose());
      renderer.dispose?.();
      renderer.forceContextLoss?.();
      surface.remove();
    },
  };
}

export function TopicStage({ shots, align, palette, durationInFrames, index, software=false }) {
  const frame = useCurrentFrame();
  const host = useRef(null);
  const stage = useRef(null);
  // Scale the shot clock with the actual sequence length, including duration overrides.
  const time = frame * shots.at(-1).endSec / durationInFrames;
  const i = Math.max(0, shots.findLastIndex(s => time >= s.startSec));
  const shot = shots[i];
  const u = (time - shot.startSec) / (shot.endSec - shot.startSec);
  const phase = Math.PI * (i + u + index);
  const fade = T.MathUtils.smoothstep;
  let opacity = shot.model ? 1 : 0;
  if (i && shots[i - 1].model !== shot.model) opacity *= fade(time - shot.startSec, 0, .32);
  if (i + 1 < shots.length && shots[i + 1].model !== shot.model)
    opacity *= fade(shot.endSec - time, 0, .32);

  useLayoutEffect(() => {
    const instance = studio(host.current,software);
    stage.current = instance;
    return () => instance.dispose();
  }, [software]);
  useLayoutEffect(() => {
    // Continuous position and velocity across shot boundaries; no wall clock or accumulated deltas.
    stage.current.draw(shot.model, palette.accent, palette.secondary,
      .46 * Math.cos(phase), 1.35 + .72 * Math.sin(.5 * phase),
      5.82 + .48 * Math.cos(phase * .67), u);
  }, [shot.model, palette.accent, palette.secondary, phase, u]);

  return <div ref={host} style={{
    position: "absolute", width: 804, height: 804, top: 138,
    [align === "split-right" ? "left" : "right"]: 56, opacity,
    background: `radial-gradient(closest-side, ${palette.accent}36, transparent)`,
  }} />;
}
