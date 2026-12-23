import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const PALETTES = [
  { primary: "#38bdf8", secondary: "#818cf8", bgA: "#060b1d", bgB: "#111b40" },
  { primary: "#fb923c", secondary: "#f472b6", bgA: "#140a0a", bgB: "#2d161b" },
  { primary: "#2dd4bf", secondary: "#38bdf8", bgA: "#041616", bgB: "#0d2e33" },
  { primary: "#c084fc", secondary: "#f472b6", bgA: "#12081c", bgB: "#26123a" },
];

export function getPalette(index: number) {
  return PALETTES[index % PALETTES.length];
}

function buildFibonacciSphere(count = 150, radius = 165) {
  const pts: THREE.Vector3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    pts.push(
      new THREE.Vector3(
        Math.cos(theta) * r * radius,
        y * radius,
        Math.sin(theta) * r * radius
      )
    );
  }
  return pts;
}

function extractEdges(geometry: THREE.BufferGeometry, threshold = 12) {
  const edges = new THREE.EdgesGeometry(geometry, threshold);
  const arr = edges.attributes.position.array;
  const out: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < arr.length; i += 6) {
    out.push([
      new THREE.Vector3(arr[i], arr[i + 1], arr[i + 2]),
      new THREE.Vector3(arr[i + 3], arr[i + 4], arr[i + 5]),
    ]);
  }
  edges.dispose();
  geometry.dispose();
  return out;
}

/**
 * Deterministic Three.js 3D scene templates synchronized with Remotion's current frame & FPS.
 * Uses Three.js Vector3/Euler/Matrix4/BufferGeometry projection for guaranteed CPU reliability.
 */
export const ThreeScene: React.FC<{
  template?: string;
  sceneIndex: number;
  durationInFrames: number;
  width: number;
  height: number;
}> = ({ template = "globe", sceneIndex, durationInFrames, width, height }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const palette = getPalette(sceneIndex);

  const geom = useMemo(
    () => ({
      globePts: buildFibonacciSphere(160, 175),
      torusEdges: extractEdges(new THREE.TorusKnotGeometry(118, 30, 72, 8)),
      icoEdges: extractEdges(new THREE.IcosahedronGeometry(170, 1)),
      octaEdges: extractEdges(new THREE.OctahedronGeometry(92, 0)),
      particles: Array.from({ length: 140 }, (_, i) => {
        const angle = i * 2.39996;
        const dist = 40 + (i / 140) * 320;
        const y = Math.sin(i * 1.7) * 140;
        return new THREE.Vector3(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      }),
    }),
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.72;
    const cy = height * 0.48;
    const fov = Math.min(width, height) * 0.72;
    const rotY = (frame / Math.max(1, durationInFrames)) * Math.PI * 2 * 0.8;
    const rotX = Math.sin(frame / fps * 0.55) * 0.35 + 0.25;
    const mat = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler(rotX, rotY, rotX * 0.25, "YXZ")
    );
    const tmp = new THREE.Vector3();

    // Soft radial ambient glow behind 3D subject
    const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.min(width, height) * 0.42);
    glow.addColorStop(0, `${palette.primary}38`);
    glow.addColorStop(0.55, `${palette.secondary}12`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const project = (v: THREE.Vector3, m = mat) => {
      tmp.copy(v).applyMatrix4(m);
      const z = tmp.z + 560;
      const s = fov / Math.max(80, z);
      return {
        x: cx + tmp.x * s,
        y: cy + tmp.y * s,
        depth: THREE.MathUtils.clamp((tmp.z + 240) / 480, 0, 1),
        s,
      };
    };

    const drawEdges = (edges: [THREE.Vector3, THREE.Vector3][], color: string, lw = 1.6, m = mat) => {
      for (let i = 0; i < edges.length; i += 1) {
        const p1 = project(edges[i][0], m);
        const p2 = project(edges[i][1], m);
        const d = (p1.depth + p2.depth) * 0.5;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.16 + (1 - d) * 0.8;
        ctx.lineWidth = lw * (0.65 + (1 - d) * 0.55);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const mode = template.toLowerCase();

    if (mode === "globe") {
      geom.globePts.forEach((pt, idx) => {
        const p = project(pt);
        ctx.globalAlpha = 0.2 + (1 - p.depth) * 0.8;
        ctx.fillStyle = idx % 4 === 0 ? "#ffffff" : idx % 2 === 0 ? palette.primary : palette.secondary;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.5, 3.8 * p.s), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else if (mode === "network") {
      const inner = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(-rotX * 1.3, -rotY * 1.5, 0.2, "YXZ")
      );
      drawEdges(geom.icoEdges, palette.primary, 1.5);
      drawEdges(geom.octaEdges, palette.secondary, 2.2, inner);
    } else if (mode === "chart") {
      const bars = 7;
      const barW = 34;
      const gap = 18;
      const totalW = bars * barW + (bars - 1) * gap;
      const startX = cx - totalW / 2;
      const baseY = cy + 140;
      for (let i = 0; i < bars; i += 1) {
        const targetH = 60 + ((i * 53) % 210);
        const grow = interpolate(frame, [i * 4, i * 4 + 28], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const h = targetH * grow + Math.sin(frame * 0.08 + i) * 8;
        const grad = ctx.createLinearGradient(0, baseY - h, 0, baseY);
        grad.addColorStop(0, palette.primary);
        grad.addColorStop(1, palette.secondary);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(startX + i * (barW + gap), baseY - h, barW, Math.max(8, h), 8);
        ctx.fill();
      }
    } else if (mode === "timeline") {
      const y = cy + 20;
      const left = cx - 220;
      const right = cx + 220;
      ctx.strokeStyle = `${palette.primary}66`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();

      for (let i = 0; i < 4; i += 1) {
        const x = left + ((right - left) * i) / 3;
        const pulse = 10 + Math.abs(Math.sin(frame * 0.08 + i * 1.1)) * 6;
        ctx.fillStyle = palette.primary;
        ctx.beginPath();
        ctx.arc(x, y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (mode === "particles") {
      geom.particles.forEach((pt, idx) => {
        const p = project(pt);
        ctx.globalAlpha = 0.2 + (1 - p.depth) * 0.78;
        ctx.fillStyle = idx % 3 === 0 ? "#ffffff" : palette.primary;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.2, 3.6 * p.s), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else {
      drawEdges(geom.torusEdges, palette.primary, 1.5);
    }
  }, [frame, fps, durationInFrames, width, height, palette, template, geom]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
      }}
    />
  );
};
