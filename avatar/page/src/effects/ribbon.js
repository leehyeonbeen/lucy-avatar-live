// A line of light with a width, turned to the camera.
import * as THREE from "three";

const V3 = THREE.Vector3;

export class Ribbon {
  constructor(scene, count, order) {
    const shape = new THREE.BufferGeometry(), index = []; this.count = count;
    shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    shape.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 8).fill(1), 4));
    for (let i = 0; i < count - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); shape.setIndex(index);
    this.mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false; scene.add(this.mesh);
  }

  // width: a function of the place along the line, 0 to 1; clear: how solid it is at a point, 0 to 1
  lay(points, camera, width, colour, opacity, clear) {
    const { position: at, color } = this.mesh.geometry.attributes, view = new V3().setFromMatrixColumn(camera.matrixWorld, 2), end = points.length - 1;
    for (let i = 0; i < this.count; i++) {
      const p = points[Math.min(end, i)], next = points[Math.min(end, i + 1)], last = points[Math.max(0, Math.min(end, i) - 1)], across = next.clone().sub(last).cross(view).normalize().multiplyScalar(width(i / this.count) * 0.5);
      at.setXYZ(i * 2, p.x + across.x, p.y + across.y, p.z + across.z); at.setXYZ(i * 2 + 1, p.x - across.x, p.y - across.y, p.z - across.z);
    }
    if (clear) { for (let i = 0; i < this.count; i++) { const a = clear(points[Math.min(end, i)]); color.setW(i * 2, a); color.setW(i * 2 + 1, a); } color.needsUpdate = true; }
    at.needsUpdate = true; this.mesh.material.color.set(colour); this.mesh.material.opacity = opacity;
  }
}
