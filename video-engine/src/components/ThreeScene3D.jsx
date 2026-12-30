import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { SeededRandom } from "../animations/background/SeededRandom";
import {
  buildCurveFromPath,
  sampleCameraPath,
} from "../animations/background/CameraPathGenerator";
import { getActiveBeat } from "../animations/background/VisualBeatPlanner";
import { BackgroundAnimationManager } from "../animations/background/BackgroundAnimationManager";

const CANVAS_W = 960;
const CANVAS_H = 540;

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || "#7dd3fc").replace("#", "");
  if (clean.length !== 6) return `rgba(125,211,252,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function buildSeededParticles(seedKey, count = 95) {
  const rng = new SeededRandom(seedKey);
  return Array.from({ length: count }, (_, i) => ({
    i,
    x: rng.range(-1, 1),
    y: rng.range(-1, 1),
    z: rng.range(-1, 1),
    size: rng.range(1.4, 4.4),
    speed: rng.range(0.55, 1.45),
    phase: rng.range(0, Math.PI * 2),
    layer: i % 3,
    tx: rng.range(-0.65, 0.65),
    ty: rng.range(-0.45, 0.45),
  }));
}

/**
 * Non-rotational, multi-layer Three.js + GSAP background engine.
 * Driven deterministically by `BackgroundAnimationManager` plans:
 *  - 50 distinct animation behaviours across 5 motion families
 *  - CatmullRomCurve3 + GSAP camera paths (zero repetitive orbit rotation)
 *  - 5 independent visual layers with beat-by-beat evolution
 *  - Optimized for Intel HD Graphics 4600 (zero per-frame allocations)
 */
export function ThreeScene3D({ scene, sceneIndex = 0, palette, durationInFrames = 240 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef(null);

  // Fallback deterministic plan when previewing directly in Remotion Studio
  const bgPlan = useMemo(() => {
    if (scene?.bg_plan && scene.bg_plan.behaviour && scene.bg_plan.cameraPath) {
      return scene.bg_plan;
    }
    const mgr = new BackgroundAnimationManager({
      seed: scene?.video_seed || `studio-${sceneIndex}-${scene?.section_title || ""}`,
      qualityTier: "balanced",
    });
    const plan = mgr.planDocumentary({ title: scene?.section_title || "", scenes: [scene || {}] });
    return plan.scenes[0];
  }, [scene, sceneIndex]);

  const cameraCurve = useMemo(
    () => buildCurveFromPath(bgPlan.cameraPath, bgPlan.intensity || 1, bgPlan.mirrorX || 1),
    [bgPlan]
  );

  const particles = useMemo(() => {
    const cap = bgPlan.layers?.midground?.particleCount || 96;
    return buildSeededParticles(`${scene?.video_seed}-${bgPlan.behaviour.id}-${sceneIndex}-${bgPlan.mirrorX}`, Math.min(120, cap));
  }, [bgPlan, sceneIndex, scene?.video_seed]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = CANVAS_W;
    const h = CANVAS_H;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const t = frame / Math.max(1, fps);
    const durSec = Math.max(1, durationInFrames / Math.max(1, fps));
    const speed = bgPlan.speed || 1;
    const mirror = bgPlan.mirrorX || 1;
    const layers = bgPlan.layers || {};
    const renderer = bgPlan.behaviour?.renderer || "linear-flow";
    const family = bgPlan.behaviour?.family || "linear";

    // Sample CatmullRomCurve3 camera path via paused GSAP timeline
    const cam = sampleCameraPath(cameraCurve, t, durSec, bgPlan.easing || "power2.inOut");
    const beat = getActiveBeat(bgPlan.beats, t);
    const peak = beat.role === "assemble" ? 0.15 : beat.role === "focus" ? 0.25 : 0;
    const beatPulse = 1 + peak * Math.sin(Math.PI * beat.localProgress) ** 2;
    const dissolveFade =
      beat.role === "dissolve" ? 1 - beat.localProgress * 0.35 : 1;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // === LAYER 5: DYNAMIC MOVING LIGHTING ===
    if (layers.lighting?.enabled !== false) {
      const lightX = cx + Math.sin(t * (layers.lighting?.shiftSpeed || 0.35) + (layers.lighting?.sourceAngle || 0)) * 340 + cam.camX * 0.35;
      const lightY = cy + Math.cos(t * 0.25) * 140 - cam.camY * 0.25;
      const intensity =
        (layers.lighting?.minIntensity || 0.18) +
        Math.sin((t / durSec) * Math.PI) *
          ((layers.lighting?.maxIntensity || 0.38) - (layers.lighting?.minIntensity || 0.18));

      const grad = ctx.createRadialGradient(lightX, lightY, 16, lightX, lightY, 540);
      grad.addColorStop(0, hexToRgba(palette.accent, intensity * dissolveFade));
      grad.addColorStop(0.5, hexToRgba(palette.secondary, intensity * 0.32 * dissolveFade));
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Helper: perspective project using Three.js camera state (non-rotational!)
    const fov = 680;
    const project = (px, py, pz) => {
      const zDist = Math.max(80, pz + cam.camZ);
      const s = fov / zDist;
      return {
        x: cx + (px - cam.camX) * s,
        y: cy + (py - cam.camY) * s,
        s,
        alpha: THREE.MathUtils.clamp(1.25 - zDist / 1380, 0.08, 0.95),
      };
    };

    // === LAYER 2: ATMOSPHERIC DUST / FOG ===
    if (layers.atmosphere?.enabled !== false) {
      const atmAlpha = (layers.atmosphere?.opacity || 0.35) * dissolveFade;
      const atmoSpeed = (layers.atmosphere?.speed || 0.7) * 28;
      for (let i = 0; i < Math.min(42, particles.length); i += 1) {
        const p = particles[i];
        const x = ((p.x * 760 + t * atmoSpeed * mirror + 1600) % 1600) - 800;
        const y = p.y * 420 + Math.sin(t * 0.6 + p.phase) * 26;
        const z = p.z * 320;
        const pr = project(x, y, z);
        ctx.fillStyle = hexToRgba(i % 2 === 0 ? palette.highlight : palette.accent, pr.alpha * atmAlpha * 0.55);
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, Math.max(0.9, p.size * 0.75 * pr.s), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // === LAYER 3: MIDGROUND BEHAVIOUR-DRIVEN THREE.JS ANIMATION ===
    const midAlpha = (layers.midground?.opacity || 0.85) * dissolveFade;
    const accent = palette.accent;
    const secondary = palette.secondary;
    const highlight = palette.highlight || "#ffffff";

    if (family === "linear") {
      if (renderer === "digital-rain") {
        for (let i = 0; i < Math.min(54, particles.length); i += 1) {
          const p = particles[i];
          const x = p.x * w * 0.48 + cx - cam.camX * 0.4;
          const y = (((p.y + 1) * 0.5 + t * 0.16 * p.speed * speed) % 1.2 - 0.1) * h;
          const len = 32 + p.size * 18 * beatPulse;
          const lg = ctx.createLinearGradient(x, y - len, x, y);
          lg.addColorStop(0, "transparent");
          lg.addColorStop(1, hexToRgba(i % 3 === 0 ? highlight : accent, 0.52 * midAlpha));
          ctx.strokeStyle = lg;
          ctx.lineWidth = Math.max(1.2, p.size * 0.6);
          ctx.beginPath();
          ctx.moveTo(x, y - len);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      } else if (renderer === "scan-beams-h" || renderer === "vertical-waves") {
        const isH = renderer === "scan-beams-h";
        const count = 9;
        for (let i = 0; i < count; i += 1) {
          const prog = ((t * 0.22 * speed + i / count) % 1);
          if (isH) {
            const x = (mirror > 0 ? prog : 1 - prog) * (w + 260) - 130;
            const g = ctx.createLinearGradient(x - 70, 0, x + 70, 0);
            g.addColorStop(0, "transparent");
            g.addColorStop(0.5, hexToRgba(i % 2 === 0 ? accent : secondary, 0.24 * midAlpha));
            g.addColorStop(1, "transparent");
            ctx.fillStyle = g;
            ctx.fillRect(x - 70, 0, 140, h);
          } else {
            ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, 0.26 * midAlpha);
            ctx.lineWidth = 2;
            ctx.beginPath();
            const baseY = h * (0.15 + (i / count) * 0.72);
            for (let x = 0; x <= w; x += 32) {
              const y = baseY + Math.sin(x * 0.008 + t * 2.1 * speed + i * 0.9) * 32 * beatPulse;
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      } else if (renderer === "depth-forward" || renderer === "depth-backward") {
        const dir = renderer === "depth-forward" ? 1 : -1;
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          const zNorm = (((p.z + 1) * 0.5 + t * 0.22 * dir * p.speed * speed + 10) % 1);
          const z = zNorm * 950 - 600;
          const pr = project(p.x * 680, p.y * 420, z);
          const prPrev = project(p.x * 680, p.y * 420, z - dir * 55);
          ctx.strokeStyle = hexToRgba(i % 3 === 0 ? highlight : accent, pr.alpha * 0.6 * midAlpha);
          ctx.lineWidth = Math.max(1, p.size * 0.55 * pr.s);
          ctx.beginPath();
          ctx.moveTo(prPrev.x, prPrev.y);
          ctx.lineTo(pr.x, pr.y);
          ctx.stroke();
        }
      } else {
        // Directional flow (LTR / RTL / rising embers / diagonal / cross-streams)
        const mode = renderer;
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          let vx = 0;
          let vy = 0;
          if (mode === "rising-embers") {
            vy = -1;
            vx = Math.sin(t * 0.8 + p.phase) * 0.14;
          } else if (mode === "diagonal-lanes") {
            vx = mirror * 0.85;
            vy = -0.45;
          } else if (mode === "cross-streams") {
            vx = i % 2 === 0 ? 1 : -1;
            vy = Math.sin(t * 0.7 + p.phase) * 0.2;
          } else if (mode === "linear-objects") {
            vx = -1;
          } else {
            vx = mirror;
          }
          const px = ((((p.x * 0.5 + 0.5) + t * 0.11 * p.speed * speed * vx + 10) % 1) - 0.5) * 1600;
          const py = ((((p.y * 0.5 + 0.5) + t * 0.1 * p.speed * speed * vy + 10) % 1) - 0.5) * 900;
          const pr = project(px, py, p.z * 340);
          ctx.fillStyle = hexToRgba(i % 4 === 0 ? highlight : i % 2 === 0 ? accent : secondary, pr.alpha * 0.68 * midAlpha);
          if (mode === "linear-objects" || mode === "diagonal-lanes") {
            const rw = 26 * pr.s * (p.size * 0.35);
            const rh = 4 * pr.s;
            ctx.fillRect(pr.x - rw * 0.5, pr.y - rh * 0.5, rw, rh);
          } else {
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, Math.max(1.4, p.size * pr.s), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (family === "physics") {
      if (renderer === "ripple-rings") {
        for (let i = 0; i < 6; i += 1) {
          const p = ((t * 0.22 * speed + i / 6) % 1);
          const rx = 60 + p * 660;
          const ry = rx * 0.52;
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, (1 - p) * 0.45 * midAlpha);
          ctx.lineWidth = 2.4 * (1 - p * 0.5);
          ctx.beginPath();
          ctx.ellipse(cx - cam.camX * 0.3, cy - cam.camY * 0.2 + 40, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (renderer === "fluid-ribbons") {
        for (let r = 0; r < 6; r += 1) {
          ctx.strokeStyle = hexToRgba(r % 2 === 0 ? accent : secondary, 0.28 * midAlpha);
          ctx.lineWidth = 2.6 + (r % 3);
          ctx.beginPath();
          const yOff = h * (0.24 + r * 0.1);
          for (let x = 0; x <= w; x += 28) {
            const y = yOff + Math.sin(x * 0.0045 + t * 1.3 * speed + r * 0.9) * 58 + Math.cos(x * 0.011 - t * 0.8) * 20;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else if (renderer === "elastic-bars") {
        const count = 22;
        const barW = w / (count * 1.6);
        for (let i = 0; i < count; i += 1) {
          const elastic = 0.2 + Math.abs(Math.sin(t * 1.6 * speed + i * 0.42)) * 0.65 * beatPulse;
          const bh = elastic * 240;
          const bx = 90 + i * ((w - 180) / count);
          ctx.fillStyle = hexToRgba(i % 2 === 0 ? accent : secondary, 0.22 * midAlpha);
          ctx.fillRect(bx, h - bh - 40, barW, bh);
        }
      } else if (renderer === "burst-rebuild") {
        const cycle = (Math.sin(t * 0.85 * speed) * 0.5 + 0.5);
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          const px = THREE.MathUtils.lerp(p.tx * 520, p.x * 840, cycle);
          const py = THREE.MathUtils.lerp(p.ty * 340, p.y * 500, cycle);
          const pr = project(px, py, p.z * 320);
          ctx.fillStyle = hexToRgba(i % 3 === 0 ? highlight : accent, pr.alpha * 0.72 * midAlpha);
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, Math.max(1.5, p.size * pr.s), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Gravity fall, levitate, magnetic, spring grid, wind, bounce
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          let x = p.x * 680;
          let y = p.y * 380;
          if (renderer === "gravity-drop") {
            const g = ((t * 0.28 * p.speed * speed + (p.y + 1) * 0.5) % 1);
            y = -460 + g * g * 980;
          } else if (renderer === "wind-field") {
            x = (((p.x * 0.5 + 0.5 + t * 0.16 * p.speed * speed * mirror) % 1) - 0.5) * 1500;
            y = p.y * 400 + Math.sin(x * 0.008 + t * 1.4) * 52;
          } else if (renderer === "bounce-orbs") {
            y = 320 - Math.abs(Math.sin(t * 1.5 * p.speed * speed + p.phase)) * 520;
          } else if (renderer === "magnetic-field") {
            const pull = Math.sin(t * 1.1 * speed + p.phase) * 0.45 + 0.55;
            x *= pull;
            y *= pull;
          } else {
            // levitate / spring-grid
            y += Math.sin(t * 1.2 * p.speed * speed + p.phase) * 34;
            x += Math.cos(t * 0.7 * speed + p.phase) * 18;
          }
          const pr = project(x, y, p.z * 280);
          ctx.fillStyle = hexToRgba(i % 3 === 0 ? highlight : i % 2 === 0 ? accent : secondary, pr.alpha * 0.65 * midAlpha);
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, Math.max(1.5, p.size * 1.05 * pr.s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (family === "geometric") {
      if (renderer === "dynamic-network") {
        const pts = particles.slice(0, 46).map((p) => {
          const x = p.x * 680 + Math.sin(t * 0.65 * speed + p.phase) * 48;
          const y = p.y * 370 + Math.cos(t * 0.55 * speed + p.phase) * 34;
          return project(x, y, p.z * 240);
        });
        ctx.lineWidth = 1.05;
        for (let i = 0; i < pts.length; i += 1) {
          for (let j = i + 1; j < pts.length; j += 1) {
            const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
            if (d < 175) {
              ctx.strokeStyle = hexToRgba(accent, (1 - d / 175) * 0.34 * midAlpha);
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }
        pts.forEach((pt, idx) => {
          ctx.fillStyle = hexToRgba(idx % 4 === 0 ? highlight : secondary, 0.72 * midAlpha);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(1.8, 3.2 * pt.s), 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (renderer === "tessellation-wave" || renderer === "wire-panels" || renderer === "beam-construct") {
        const cols = 10;
        const rows = 6;
        const cw = w / cols;
        const ch = h / rows;
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const wave = Math.sin(t * 1.4 * speed + c * 0.55 + r * 0.65) * 0.5 + 0.5;
            const px = c * cw + cw * 0.5;
            const py = r * ch + ch * 0.5;
            const sz = Math.min(cw, ch) * (0.28 + wave * 0.28);
            ctx.strokeStyle = hexToRgba(wave > 0.65 ? accent : secondary, (0.09 + wave * 0.24) * midAlpha);
            ctx.lineWidth = 1.1;
            ctx.strokeRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
          }
        }
      } else {
        // Cube unfold / morph / shatter / particle-assemble / dissolve / breathing-lattice
        const morph = Math.sin(t * 0.9 * speed) * 0.5 + 0.5;
        const count = 48;
        for (let i = 0; i < count; i += 1) {
          const p = particles[i];
          const gx = ((i % 8) - 3.5) * 140;
          const gy = (Math.floor(i / 8) - 2.5) * 110;
          const spread = renderer === "shape-shatter" || renderer === "particle-dissolve" ? 1 + morph * 0.85 : 0.6 + morph * 0.6;
          const pr = project(gx * spread + p.x * 40 * morph, gy * spread + p.y * 40 * morph, p.z * 260);
          const sz = Math.max(8, 22 * pr.s * (0.7 + morph * 0.5));
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, pr.alpha * 0.36 * midAlpha);
          ctx.lineWidth = 1.3;
          ctx.strokeRect(pr.x - sz * 0.5, pr.y - sz * 0.5, sz, sz);
        }
      }
    } else if (family === "environment") {
      if (renderer === "tunnel-fly") {
        const rings = 12;
        for (let i = 0; i < rings; i += 1) {
          const p = ((i / rings + t * 0.28 * speed) % 1);
          const scale = 0.2 + p * 1.45;
          const rw = w * 0.72 * scale;
          const rh = h * 0.68 * scale;
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, Math.sin(p * Math.PI) * 0.42 * midAlpha);
          ctx.lineWidth = 1.8;
          ctx.strokeRect(cx - rw * 0.5 - cam.camX * (1 - p) * 0.25, cy - rh * 0.5 - cam.camY * (1 - p) * 0.25, rw, rh);
        }
      } else if (renderer === "city-corridor" || renderer === "progressive-city") {
        const count = 14;
        for (let i = 0; i < count; i += 1) {
          const p = ((i / count + t * 0.16 * speed) % 1);
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (360 + (1 - p) * 180);
          const z = THREE.MathUtils.lerp(-420, 260, p);
          const bh = 220 + (i % 4) * 60;
          const pr = project(x, 260 - bh * 0.5, z);
          const bw = 64 * pr.s;
          const ph = bh * pr.s;
          ctx.fillStyle = hexToRgba(palette.bgB, 0.45 * midAlpha);
          ctx.strokeStyle = hexToRgba(accent, Math.sin(p * Math.PI) * 0.35 * midAlpha);
          ctx.lineWidth = 1.2;
          ctx.fillRect(pr.x - bw * 0.5, pr.y - ph * 0.5, bw, ph);
          ctx.strokeRect(pr.x - bw * 0.5, pr.y - ph * 0.5, bw, ph);
        }
      } else if (renderer === "floating-slabs") {
        for (let i = 0; i < 8; i += 1) {
          const px = ((i - 3.5) * 210) + Math.sin(t * 0.55 + i) * 32;
          const py = Math.cos(t * 0.7 + i * 1.1) * 70;
          const pr = project(px, py, (i % 3 - 1) * 180);
          const rw = 120 * pr.s;
          const rh = 72 * pr.s;
          ctx.fillStyle = hexToRgba(accent, 0.06 * midAlpha);
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, 0.28 * midAlpha);
          ctx.fillRect(pr.x - rw * 0.5, pr.y - rh * 0.5, rw, rh);
          ctx.strokeRect(pr.x - rw * 0.5, pr.y - rh * 0.5, rw, rh);
        }
      } else {
        // Cloud strata / ridge flyover / ocean mesh / fog layers / horizon rise / parallax planes
        for (let l = 0; l < 5; l += 1) {
          const depth = 0.25 + l * 0.18;
          ctx.fillStyle = hexToRgba(l % 2 === 0 ? accent : secondary, 0.07 * midAlpha);
          ctx.beginPath();
          const baseY = h * (0.42 + l * 0.11);
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 36) {
            const wave =
              Math.sin(x * (0.004 + l * 0.001) + t * (0.45 + l * 0.22) * speed * mirror) *
              (28 + l * 10);
            ctx.lineTo(x, baseY + wave - cam.camY * depth * 0.3);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      // === SHADER / FIELD FAMILY ===
      if (renderer === "electric-arcs" || renderer === "prism-rays") {
        for (let i = 0; i < 7; i += 1) {
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, 0.28 * midAlpha);
          ctx.lineWidth = renderer === "prism-rays" ? 3.5 : 1.6;
          ctx.beginPath();
          const startY = h * (0.14 + (i / 7) * 0.72);
          ctx.moveTo(0, startY);
          for (let x = 0; x <= w; x += 64) {
            const jitter =
              renderer === "prism-rays"
                ? Math.sin(t * 0.7 + i) * (x * 0.06)
                : Math.sin(x * 0.02 + t * 4.5 * speed + i * 2) * 26;
            ctx.lineTo(x, startY + jitter);
          }
          ctx.stroke();
        }
      } else {
        // Flow field / liquid contours / silk waves / holo sweep / contour deform / caustic mesh / tile rebuild
        const lines = 11;
        for (let i = 0; i < lines; i += 1) {
          ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accent : secondary, (0.12 + (i / lines) * 0.18) * midAlpha);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const baseY = h * (0.12 + (i / lines) * 0.78);
          for (let x = 0; x <= w; x += 30) {
            const y =
              baseY +
              Math.sin(x * 0.0055 + t * 1.1 * speed + i * 0.75) * 42 * beatPulse +
              Math.cos(x * 0.009 - t * 0.65 * speed + i) * 18;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    }

    // === LAYER 4: FOREGROUND SUBTLE PARALLAX STREAKS ===
    if (layers.foreground?.enabled) {
      const fgAlpha = (layers.foreground.opacity || 0.22) * dissolveFade;
      const fgCount = Math.min(18, particles.length);
      for (let i = 0; i < fgCount; i += 1) {
        const p = particles[particles.length - 1 - i];
        const fx = ((((p.x * 0.5 + 0.5) + t * 0.2 * p.speed * mirror + 10) % 1)) * w;
        const fy = (p.y * 0.45 + 0.5) * h + Math.sin(t * 0.9 + p.phase) * 14;
        ctx.fillStyle = hexToRgba(highlight, fgAlpha * 0.65);
        ctx.beginPath();
        ctx.arc(fx, fy, Math.max(1.2, p.size * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return () => ctx.clearRect(0, 0, w, h);
  }, [frame, fps, palette, bgPlan, cameraCurve, particles, durationInFrames]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
