// Many small boxes of light. Their sides differ in brightness, so they look solid without a lamp.
import * as THREE from "three";

export function blocks(scene, count, order) {
  const box = new THREE.BoxGeometry(1, 1, 1), shade = [0.62, 0.55, 1, 0.38, 0.86, 0.5], colours = new Float32Array(24 * 3); // right, left, top, bottom, front, back
  for (let i = 0; i < 24; i++) colours.fill(shade[Math.floor(i / 4)], i * 3, i * 3 + 3);
  box.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const mesh = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }), count);
  mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; scene.add(mesh);
  return mesh;
}
