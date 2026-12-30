import { assemble } from "./assembly.mjs";
import React, { useRef, useMemo, useLayoutEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { useVideoConfig, delayRender, continueRender, staticFile } from "remotion";
import * as T from "three";
import { gsap } from "gsap";
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  DepthOfFieldEffect,
  VignetteEffect,
} from "postprocessing";
import { buildModel } from "../components/topicModels.mjs";
import { createParticles, createThreeTextMesh, loadVrmCharacter } from "./ultraAdapters";

const vertexShader = `
varying vec2 v;
void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const fragmentShader = `
varying vec2 v;
uniform float clock;
uniform vec3 tint;
uniform float frequency;
void main(){
 vec2 p=v-.5;
 float a=sin(p.x*frequency+clock*.5)+cos(9.*p.y-clock*.3);
 float b=sin(p.y*14.+a+clock*.32);
 float light=pow(.5+.5*cos(9.*p.y+1.8*b+clock*.45),4.);
 float edge=1.-smoothstep(.12,.47,length(p));
 gl_FragColor=vec4(tint*(.4+light),edge*(.18+.34*light));
}`;

function Post({ enabled, focus }) {
  const { gl, scene, camera, size } = useThree();
  const fx = useRef();
  useLayoutEffect(() => {
    if (!enabled) return;
    let composer;
    try {
      composer = new EffectComposer(gl);
      composer.setSize(size.width, size.height);
      composer.addPass(new RenderPass(scene, camera));
      if (focus)
        composer.addPass(
          new EffectPass(
            camera,
            new DepthOfFieldEffect(camera, {
              focusDistance: 5.4,
              focusRange: 3.1,
              bokehScale: 1.4,
              height: 240,
            }),
          ),
        );
      composer.addPass(
        new EffectPass(
          camera,
          new BloomEffect({ intensity: 0.48, luminanceThreshold: 0.72, height: 240 }),
          new VignetteEffect({ darkness: 0.23, offset: 0.32 }),
        ),
      );
      fx.current = composer;
    } catch (e) {
      console.warn("Using direct 3D render", e.message);
    }
    return () => {
      fx.current = null;
      composer?.dispose();
      gl.autoClear = true;
    };
  }, [gl, scene, camera, size.width, size.height, enabled, focus]);
  useFrame(() => {
    if (fx.current) {
      try {
        fx.current.render(0);
        return;
      } catch (e) {
        fx.current = null;
        console.warn("Postprocessing disabled", e.message);
      }
    }
    gl.autoClear = true;
    gl.render(scene, camera);
  }, 1);
  return null;
}

function Asset({ url, word, t }) {
  const [asset, set] = useState(null);
  const [failed, fail] = useState(false);
  useLayoutEffect(() => {
    if (!url && !word) return;
    set(null);
    fail(false);
    const wait = delayRender("Local 3D asset");
    let alive = true,
      obj;
    const timer = setTimeout(() => {
      fail(true);
      alive = false;
      continueRender(wait);
    }, 12000);
    (url ? loadVrmCharacter(staticFile(url)) : createThreeTextMesh(word))
      .then((a) => {
        obj = a;
        if (alive) {
          set(a);
          fail(!a);
        }
      })
      .catch((e) => {
        if (alive) fail(true);
        console.warn("Skipping optional asset:", e.message);
      })
      .finally(() => {
        clearTimeout(timer);
        if (alive) continueRender(wait);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
      continueRender(wait);
      obj?.dispose?.();
      obj?.scene?.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose?.();
      });
    };
  }, [url, word]);
  useLayoutEffect(() => {
    if (!asset?.humanoid) return;
    const bone = (name) => asset.humanoid.getNormalizedBoneNode(name);
    for (const [name, sign] of [
      ["leftUpperArm", -1],
      ["rightUpperArm", 1],
    ]) {
      const arm = bone(name);
      if (arm) arm.rotation.z = sign * (1.19 + 0.09 * Math.sin(t * 2));
    }
    const head = bone("head");
    if (head) head.rotation.set(0.055 * Math.sin(t * 2), 0.15 * Math.sin(t), 0);
    asset.expressionManager?.setValue("blink", Math.max(0, 1 - 12 * Math.abs((t % 3.7) - 1)));
    asset.humanoid.update();
    asset.expressionManager?.update();
  }, [asset, t]);
  const fallback = useMemo(() => {
    if (!failed || !word) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    ctx.textAlign = "center";
    ctx.font = "bold 112px Arial";
    ctx.fillStyle = "white";
    ctx.fillText(word, 384, 132, 740);
    return new T.CanvasTexture(canvas);
  }, [failed, word]);
  useLayoutEffect(() => () => fallback?.dispose(), [fallback]);
  if (fallback)
    return (
      <sprite scale={[3, 0.75, 1]}>
        <spriteMaterial map={fallback} />
      </sprite>
    );
  if (!asset) return null;
  return asset.scene ? (
    <primitive object={asset.scene} scale={1.6} position={[0, -1.38, 0]} />
  ) : (
    <primitive object={asset} rotation={[0, 0.32 * Math.sin(t), 0]} />
  );
}

function Dust({ budget, seed, t, color }) {
  const particles = useMemo(() => createParticles(budget, seed, color), [budget, seed, color]);
  useLayoutEffect(() => () => particles.dispose(), [particles]);
  useLayoutEffect(() => particles.draw(t), [particles, t]);
  return (
    <>
      <primitive object={particles.batch} />
      <primitive object={particles.emitter} />
    </>
  );
}

function Horizon({ t }) {
  const uniforms = useMemo(() => ({ clock: { value: 0 } }), []);
  uniforms.clock.value = t;
  return (
    <mesh position={[0, -3.9, -2.8]}>
      <sphereGeometry args={[3.05, 64, 48]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
        varying vec3 n; varying vec3 p;
        void main(){
          n=normalize(normalMatrix*normal); p=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
        fragmentShader={`
        varying vec3 n; varying vec3 p; uniform float clock;
        void main(){
          float x=p.x+clock*.038;
          float f=sin(13.*x+4.*cos(p.z*6.))+cos(19.*p.y+sin(7.*x));
          float cloud=smoothstep(.4,1.7,f+sin(44.*p.y+cos(22.*x))*.35);
          float rim=pow(1.-max(0.,normalize(n).z),3.);
          vec3 ocean=mix(vec3(.005,.03,.15),vec3(.32,.65,.89),cloud);
          vec3 sun=ocean*(.2+.8*smoothstep(-.8,.5,x))+vec3(.2,.75,1.)*rim;
          gl_FragColor=vec4(sun,1.);
        }`}
      />
    </mesh>
  );
}

function Landscape({ d, t }) {
  const geo = useMemo(() => {
    const g = new T.PlaneGeometry(12, 8, 80, 52);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const f = 1.5 + (d.hash % 71) / 27;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      const h =
        Math.sin(x * f + z) * 0.13 + 0.09 * Math.cos(z * f * 2 + x) + 0.06 * Math.sin(x * 8 - z * 4);
      pos.setY(i, h + Math.max(0, -z - 1) * (0.3 + 0.2 * Math.cos(x * 2)));
    }
    g.computeVertexNormals();
    return g;
  }, [d.hash]);
  useLayoutEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={[Math.sin(t * 0.24) * 0.25, -1.52, -0.75]} receiveShadow>
      <meshStandardMaterial flatShading color={d.palette.bgB} roughness={0.48} metalness={0.26} />
    </mesh>
  );
}

function Stage({ d, mode, kind, t, progress, drop, vrm, word, low }) {
  const { camera, invalidate } = useThree();
  const { accent, secondary } = d.palette;
  const uniforms = useMemo(
    () => ({
      clock: { value: t },
      tint: { value: new T.Color(accent) },
      frequency: { value: 6 + (d.hash % 11) },
    }),
    [accent, d.hash],
  );
  const model = useMemo(() => {
    if (!kind || vrm) return null;
    const m = kind === "assembly" ? assemble(d.parts, d.palette) : buildModel(kind, accent, secondary);
    m.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    return m;
  }, [kind, accent, secondary, vrm, d]);
  useLayoutEffect(
    () => () =>
      model?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      }),
    [model],
  );
  const space = /orbit|cosmos|space|galaxy|sky|moon|अंतरिक्ष/i.test(d.environment);
  const warm = /gold|warm|sunset|amber/i.test(d.lighting);
  const pulse = gsap.parseEase("power2.inOut")(progress);
  useLayoutEffect(() => {
    uniforms.clock.value = t + (d.hash % 27);
    const angle = /orbit|pan/i.test(d.camera) ? 0.68 * (pulse - 0.5) : 0.16 * Math.sin(0.6 * t);
    const truck = /truck|track|slide/i.test(d.camera) ? (pulse - 0.5) * 0.85 : 0;
    const distance = 5.6 + (/pull|out/i.test(d.camera) ? 1 : -1) * 0.64 * (pulse - 0.5);
    camera.position.set(
      Math.sin(angle) * distance + truck,
      /crane|rise/i.test(d.camera) ? 1.7 - 2 * pulse : 0.45,
      Math.cos(angle) * distance,
    );
    camera.lookAt(truck * 0.47, 0, 0);
    model?.userData.pose?.(progress);
    invalidate();
  }, [t, model, camera, pulse, d, uniforms, progress]);
  const rise = kind === "rocket" || /rise|launch/i.test(d.action);
  const glow = mode.usePostprocessing && !low;
  return (
    <>
      <mesh position={[0, 0, -4]}>
        <planeGeometry args={[9, 9]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
        />
      </mesh>
      <hemisphereLight intensity={1.35} color="#fffaff" groundColor={secondary} />
      <directionalLight
        position={[-3, 5, 4]}
        color={warm ? "#ffce99" : "#edf6ff"}
        intensity={2.4}
        castShadow={!low}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <pointLight position={[3, 1 + Math.sin(t), -1]} intensity={32} color={accent} />
      <group
        position={[0, rise ? 0.6 * (pulse - 0.5) : drop * 0.55, 0]}
        rotation={[0, /spin|rotate/i.test(d.action) ? t * 0.65 : 0.25 * Math.sin(t * 0.8), 0]}
        scale={0.84 + 0.16 * gsap.parseEase("power3.out")(Math.min(1, progress * 5))}
      >
        {model ? <primitive object={model} /> : <Asset url={vrm} word={word} t={t} />}
      </group>
      {kind === "satellite" && <Horizon t={t} />}
      {/mountain|landscape|terrain|desert|lunar|moon|nature|forest|valley|surface|पर्वत|चाँद/i.test(
        d.environment,
      ) && <Landscape d={d} t={t} />}
      {!space && model && (
        <mesh receiveShadow position={[0, -1.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7, 7]} />
          <shadowMaterial opacity={0.4} />
        </mesh>
      )}
      {mode.useQuarks && (
        <Dust budget={low ? 32 : mode.particleBudget} seed={d.hash} t={t} color={accent} />
      )}
      <Post enabled={glow} focus={space || /focus|depth|bokeh/i.test(d.effects.join(" "))} />
    </>
  );
}

class Boundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let gpu;
function capabilities() {
  if (gpu) return gpu;
  const gl = document.createElement("canvas").getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
  gpu = { ok: !!gl, low: /swiftshader|llvmpipe/i.test(renderer) || navigator.hardwareConcurrency < 4 };
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gpu;
}
export function hasWebGL() {
  return capabilities().ok;
}
export function ThreeCinematicLayer({ side, ...props }) {
  const { height } = useVideoConfig();
  const { ok, low: limited } = capabilities();
  const low = props.tier === "low" || (props.tier !== "high" && limited);
  if (!ok) return null;
  const size = low ? 480 : props.mode.usePostprocessing ? 960 : 720;
  return (
    <Boundary>
      <div
        style={{
          position: "absolute",
          [side]: "2%",
          top: "10%",
          width: "45%",
          height: "80%",
          maskImage: "radial-gradient(ellipse,black 52%,transparent 72%)",
        }}
      >
        <ThreeCanvas
          frameloop="demand"
          width={size}
          height={size}
          style={{ transformOrigin: "top left", transform: "scale(" + (height * 0.8) / size + ")" }}
          dpr={1}
          shadows={!low}
          camera={{ fov: 37, position: [0, 0, 5.6], near: 0.1, far: 32 }}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
        >
          <Stage {...props} low={low} />
        </ThreeCanvas>
      </div>
    </Boundary>
  );
}
