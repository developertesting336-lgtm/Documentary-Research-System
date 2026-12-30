// Clean capability adapters for Ultra Cinematic mode dependencies.
// Each adapter loads lazily and degrades gracefully if an asset/GPU is unavailable.

async function loadVrmCharacter(url, gltfLoader) {
  const { VRMLoaderPlugin } = await import("@pixiv/three-vrm");
  if (!gltfLoader || !url) return null;
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await gltfLoader.loadAsync(url);
  return gltf?.userData?.vrm || null;
}

async function createPhysicsWorld(gravityY = -9.81) {
  const RAPIER = await import("@dimforge/rapier3d-compat");
  await RAPIER.init();
  return new RAPIER.World({ x: 0, y: gravityY, z: 0 });
}

async function createThreeTextMesh(text, options = {}) {
  const { Text } = await import("troika-three-text");
  const mesh = new Text();
  mesh.text = String(text || "");
  mesh.fontSize = options.fontSize || 0.6;
  mesh.color = options.color || "#f8fafc";
  mesh.anchorX = options.anchorX || "center";
  mesh.anchorY = options.anchorY || "middle";
  mesh.sync();
  return mesh;
}

async function createQuarksBatch() {
  const quarks = await import("three.quarks");
  return new quarks.BatchedRenderer();
}

async function inspectFontMetrics(fontBuffer) {
  const opentype = await import("opentype.js");
  return opentype.parse(fontBuffer);
}

async function checkPixiFiltersAvailable() {
  try {
    const pixi = await import("pixi.js");
    const filters = await import("pixi-filters");
    return Boolean(pixi && filters);
  } catch {
    return false;
  }
}

module.exports = {
  loadVrmCharacter,
  createPhysicsWorld,
  createThreeTextMesh,
  createQuarksBatch,
  inspectFontMetrics,
  checkPixiFiltersAvailable,
};
