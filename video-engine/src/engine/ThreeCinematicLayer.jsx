import React, { useMemo, useRef, useEffect } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect } from "postprocessing";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float wave(vec2 p, float t) {
    return sin(p.x * 3.2 + t * 0.7) * 0.5 + cos(p.y * 2.6 - t * 0.5) * 0.5;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float w1 = wave(p * 1.4, uTime);
    float w2 = wave(p.yx * 2.1 + w1 * 0.55, uTime * 1.1);
    float mixVal = clamp(0.5 + 0.5 * sin(w1 + w2), 0.0, 1.0);
    float rim = smoothstep(0.15, 1.25, length(p));
    vec3 col = mix(uColorA, uColorB, mixVal * 0.85);
    col = mix(col, uAccent, smoothstep(0.68, 1.0, mixVal) * 0.24 * rim);
    gl_FragColor = vec4(col, 0.42);
  }
`;

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

function ShaderBackdrop({ palette, time, sceneIndex }) {
  const matRef = useRef();
  const meshRef = useRef();
  const easeFn = useMemo(() => gsap.parseEase("power2.inOut"), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(palette?.bgA || "#050914") },
      uColorB: { value: new THREE.Color(palette?.bgB || "#101d38") },
      uAccent: { value: new THREE.Color(palette?.accent || "#7dd3fc") },
    }),
    [palette?.accent, palette?.bgA, palette?.bgB]
  );

  if (matRef.current) {
    matRef.current.uniforms.uTime.value = time + sceneIndex * 3.1;
  }
  if (meshRef.current) {
    const p = easeFn((Math.sin(time * 0.25) + 1) * 0.5);
    meshRef.current.position.y = (p - 0.5) * 0.35;
  }

  return (
    <group>
      <mesh ref={meshRef} position={[0, 0, -4]}>
        <planeGeometry args={[18, 10, 1, 1]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 3, 2]} intensity={1.8} color={palette?.accent || "#7dd3fc"} />
      <mesh position={[sceneIndex % 2 === 0 ? 3.8 : -3.8, -0.6, -1.8]} rotation={[time * 0.12, time * 0.18, 0]}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial
          color={palette?.secondary || "#a5b4fc"}
          emissive={palette?.accent || "#7dd3fc"}
          emissiveIntensity={0.28}
          wireframe
          transparent
          opacity={0.32}
        />
      </mesh>
    </group>
  );
}

function ComposerBridge({ enabled }) {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    try {
      const composer = new EffectComposer(gl);
      composer.setSize(size.width, size.height);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new EffectPass(
          camera,
          new BloomEffect({ intensity: 0.45, luminanceThreshold: 0.55 }),
          new VignetteEffect({ darkness: 0.38, offset: 0.35 })
        )
      );
      composerRef.current = composer;
      return () => composer.dispose();
    } catch {
      composerRef.current = null;
      return undefined;
    }
  }, [enabled, gl, scene, camera, size.width, size.height]);

  useEffect(() => {
    if (composerRef.current) {
      composerRef.current.render();
    }
  });

  return null;
}

export function ThreeCinematicLayer({ palette, sceneIndex = 0, usePostprocessing = true }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const time = frame / Math.max(1, fps);

  return (
    <WebGLErrorBoundary>
      <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.65 }}>
        <ThreeCanvas
          width={width}
          height={height}
          camera={{ fov: 45, position: [0, 0, 5] }}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        >
          <ShaderBackdrop palette={palette} time={time} sceneIndex={sceneIndex} />
          <ComposerBridge enabled={usePostprocessing} />
        </ThreeCanvas>
      </AbsoluteFill>
    </WebGLErrorBoundary>
  );
}
