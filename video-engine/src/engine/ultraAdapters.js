import * as T from "three";
import { BatchedRenderer, ParticleSystem, ConstantValue, Bezier } from "three.quarks";

// Only local, operator-selected self-contained models may load assets.
export async function loadVrmCharacter(url) {
  const [{ VRMLoaderPlugin }, { GLTFLoader }] = await Promise.all([
    import("@pixiv/three-vrm"),
    import("three/addons/loaders/GLTFLoader.js"),
  ]);
  const manager = new T.LoadingManager();
  manager.setURLModifier((path) => {
    if (path === url || /^(blob:|data:)/.test(path)) return path;
    throw new Error("Use a self-contained VRM");
  });
  const loader = new GLTFLoader(manager);
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const vrm = (await loader.loadAsync(url)).userData.vrm;
  if (!vrm) throw new Error("Missing VRM humanoid");
  return vrm;
}

export async function createThreeTextMesh(text) {
  const [{ Text }, opentype] = await Promise.all([import("troika-three-text"), import("opentype.js")]);
  const url = new URL("typeface-roboto/files/roboto-latin-700.woff", import.meta.url).href;
  const font = opentype.parse(await (await fetch(url)).arrayBuffer());
  if ([...text].some((ch) => !font.charToGlyphIndex(ch))) return null;
  const mesh = new Text();
  mesh.font = url;
  mesh.text = text;
  mesh.fontSize = Math.min(0.7, 2.9 / font.getAdvanceWidth(text, 1));
  mesh.anchorX = "center";
  mesh.anchorY = "middle";
  mesh.color = 0xffffff;
  await new Promise((resolve) => mesh.sync(resolve));
  return mesh;
}

// Emit once. Position and age come from the requested frame, never the
// previous frame or time spent in the browser.
export function createParticles(count, seed, color) {
  const batch = new BatchedRenderer();
  const material = new T.MeshBasicMaterial({
    color,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const system = new ParticleSystem({
    material,
    duration: 10000,
    looping: false,
    shape: {
      initialize(p) {
        p.position.set(0, 0, 0);
        p.velocity.set(0, 0, 0);
      },
      update() {},
    },
    startLife: new ConstantValue(10000),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.018),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [
      { time: 0, count: new ConstantValue(count), probability: 1, interval: 0, cycle: 1 },
    ],
  });
  batch.addSystem(system);
  const curve = new Bezier(0, 0.9, 0.35, 0);
  return {
    batch,
    emitter: system.emitter,
    draw(t) {
      batch.update(0);
      for (let i = 0; i < system.particleNum; i++) {
        const p = system.particles[i],
          u = (t * (0.08 + (i % 7) * 0.014) + i * 0.618 + (seed % 41)) % 1;
        const a = i * 2.39996 + (seed % 19) + t * 0.14;
        p.position.set(3.6 * Math.sin(a + u * 0.8), u * 5 - 2.5, -3 + 4.3 * Math.cos(i * 8.1));
        p.size.setScalar(curve.genValue(u) * (0.012 + 0.01 * (i % 5)));
      }
      batch.update(0);
    },
    dispose() {
      system.dispose();
      material.dispose();
      batch.children.forEach((b) => b.dispose?.());
    },
  };
}
