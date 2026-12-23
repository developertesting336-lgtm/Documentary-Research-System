import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { computeSpringProgress } from "../animations/motion";

const CANVAS_SIZE = 600;

function extractUniqueEdges(geometry) {
  const edgesGeo = new THREE.EdgesGeometry(geometry, 12);
  const pos = edgesGeo.attributes.position.array;
  const segments = [];
  for (let i = 0; i < pos.length; i += 6) {
    segments.push([
      new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]),
      new THREE.Vector3(pos[i + 3], pos[i + 4], pos[i + 5]),
    ]);
  }
  edgesGeo.dispose();
  geometry.dispose();
  return segments;
}

function buildFibonacciSpherePoints(count = 140, radius = 155) {
  const pts = [];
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

function buildSpiralGalaxyPoints(count = 190, maxRadius = 210) {
  const pts = [];
  const arms = 3;
  for (let i = 0; i < count; i += 1) {
    const arm = i % arms;
    const t = i / count;
    const radius = 18 + Math.pow(t, 0.85) * maxRadius;
    const angle = arm * ((Math.PI * 2) / arms) + t * 5.2;
    const spread = Math.sin(i * 12.9898) * 14 * (0.4 + t * 0.6);
    const y = Math.cos(i * 78.233) * 18 * (1 - t * 0.6);
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * radius + spread,
        y,
        Math.sin(angle) * radius + spread
      )
    );
  }
  return pts;
}

function buildOrbitRing(radius = 215, segments = 64) {
  const ring = [];
  for (let i = 0; i < segments; i += 1) {
    const a1 = (i / segments) * Math.PI * 2;
    const a2 = ((i + 1) / segments) * Math.PI * 2;
    ring.push([
      new THREE.Vector3(Math.cos(a1) * radius, 0, Math.sin(a1) * radius),
      new THREE.Vector3(Math.cos(a2) * radius, 0, Math.sin(a2) * radius),
    ]);
  }
  return ring;
}

/**
 * True Three.js 3D geometry & matrix projection rendered to a fast 2D canvas
 * inside Remotion (zero WebGL crashes, super crisp & fast on CPU).
 */
export function ThreeScene3D({ sceneIndex, palette, durationInFrames }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef(null);

  const variant = sceneIndex % 4;
  const enter = computeSpringProgress(frame, fps, 6, 16);

  const geometries = useMemo(() => {
    return {
      spherePts: buildFibonacciSpherePoints(145, 148),
      orbitRing: buildOrbitRing(212, 72),
      torusEdges: extractUniqueEdges(new THREE.TorusKnotGeometry(110, 30, 68, 8)),
      icoEdges: extractUniqueEdges(new THREE.IcosahedronGeometry(162, 1)),
      octaEdges: extractUniqueEdges(new THREE.OctahedronGeometry(92, 0)),
      galaxyPts: buildSpiralGalaxyPoints(210, 215),
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = CANVAS_SIZE;
    const h = CANVAS_SIZE;
    const cx = w / 2;
    const cy = h / 2;
    const fov = 560;

    ctx.clearRect(0, 0, w, h);

    // Subtle ambient radial halo behind the 3D object
    const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 260);
    halo.addColorStop(0, `${palette.accent}33`);
    halo.addColorStop(0.55, `${palette.secondary}11`);
    halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    const rotY = (frame / Math.max(1, durationInFrames)) * Math.PI * 2 * 0.9;
    const rotX = Math.sin(frame * 0.018) * 0.42 + 0.32;
    const euler = new THREE.Euler(rotX, rotY, rotX * 0.35, "YXZ");
    const mat = new THREE.Matrix4().makeRotationFromEuler(euler);
    const vTemp = new THREE.Vector3();

    const project = (vec, customMat = mat) => {
      vTemp.copy(vec).applyMatrix4(customMat);
      const z = vTemp.z + 520;
      const scale = fov / Math.max(80, z);
      return {
        x: cx + vTemp.x * scale,
        y: cy + vTemp.y * scale,
        depth: THREE.MathUtils.clamp((vTemp.z + 220) / 440, 0, 1),
        scale,
      };
    };

    const drawEdges = (edges, color, baseWidth = 1.4, customMat = mat) => {
      for (let i = 0; i < edges.length; i += 1) {
        const p1 = project(edges[i][0], customMat);
        const p2 = project(edges[i][1], customMat);
        const depthAvg = (p1.depth + p2.depth) * 0.5;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.16 + (1 - depthAvg) * 0.78;
        ctx.lineWidth = baseWidth * (0.65 + (1 - depthAvg) * 0.55);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const drawPoints = (pts, baseRadius = 3.2, customMat = mat) => {
      const projected = pts.map((pt) => project(pt, customMat));
      projected.sort((a, b) => b.depth - a.depth);
      for (let i = 0; i < projected.length; i += 1) {
        const p = projected[i];
        const r = Math.max(1.2, baseRadius * p.scale);
        ctx.globalAlpha = 0.18 + (1 - p.depth) * 0.82;
        ctx.fillStyle = p.depth < 0.35 ? "#ffffff" : i % 3 === 0 ? palette.secondary : palette.accent;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (variant === 0) {
      // 3D Fibonacci Globe + Tilted Orbital Ring
      const ringMat = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(1.15, -rotY * 0.6, 0.35, "YXZ")
      );
      drawEdges(geometries.orbitRing, palette.secondary, 1.8, ringMat);
      drawPoints(geometries.spherePts, 3.6);
      drawEdges(geometries.orbitRing, palette.accent, 1.2, mat);
    } else if (variant === 1) {
      // 3D Torus Knot Wireframe
      drawEdges(geometries.torusEdges, palette.accent, 1.45);
    } else if (variant === 2) {
      // 3D Geodesic Icosahedron + Counter-Rotating Inner Octahedron
      const innerMat = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(-rotX * 1.4, -rotY * 1.7, 0.2, "YXZ")
      );
      drawEdges(geometries.icoEdges, palette.accent, 1.5);
      drawEdges(geometries.octaEdges, palette.secondary, 2.1, innerMat);
    } else {
      // 3D Spinning Spiral Galaxy
      const galaxyMat = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(0.92, rotY * 1.2, Math.sin(frame * 0.01) * 0.2, "YXZ")
      );
      drawPoints(geometries.galaxyPts, 3.5, galaxyMat);
      const core = project(new THREE.Vector3(0, 0, 0), galaxyMat);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(core.x, core.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [frame, durationInFrames, palette, variant, geometries]);

  return (
    <div
      style={{
        position: "absolute",
        right: 72,
        top: 155,
        width: CANVAS_SIZE,
        height: CANVAS_SIZE,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.82, 1])}) translateY(${interpolate(
          enter,
          [0, 1],
          [34, 0]
        )}px)`,
        pointerEvents: "none",
      }}
    >
      <canvas ref={canvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} />
    </div>
  );
}
