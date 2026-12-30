import * as T from "three";

// No scripts, remote URLs or shader source from the model. Each component
// gets a local transform and the assembly is fitted to a common shot volume.
export function assemble(parts, palette) {
  const root = new T.Group();
  const shapes = {
    box: () => new T.BoxGeometry(),
    cylinder: () => new T.CylinderGeometry(0.5, 0.5, 1, 36),
    cone: () => new T.ConeGeometry(0.5, 1, 36),
    sphere: () => new T.SphereGeometry(0.5, 32, 18),
    ring: () => new T.TorusGeometry(0.4, 0.08, 12, 40),
  };
  for (const part of parts) {
    const material = new T.MeshStandardMaterial({
      color: part.color || palette.accent,
      metalness: 0.32,
      roughness: 0.37,
    });
    const mesh = new T.Mesh(shapes[part.shape](), material);
    mesh.position.fromArray(part.position);
    mesh.rotation.set(...part.rotation);
    mesh.scale.fromArray(part.size);
    root.add(mesh);
  }
  const box = new T.Box3().setFromObject(root);
  const center = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3());
  const scale = 2.35 / Math.max(size.x, size.y, size.z, 0.01);
  root.scale.setScalar(scale);
  root.position.copy(center).multiplyScalar(-scale);
  const anchors = root.children.map((m) => m.position.clone());
  root.userData.pose = (progress) => {
    root.children.forEach((m, i) => {
      const u = T.MathUtils.smoothstep(
        progress,
        (i * 0.34) / parts.length,
        0.46 + (i * 0.34) / parts.length,
      );
      m.position.copy(anchors[i]);
      m.position.y += ((i % 2 ? -1 : 1) * (1 - u) * 0.78) / scale;
      m.visible = u > 0;
    });
  };
  return root;
}
