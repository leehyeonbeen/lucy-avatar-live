// The turntable of the plans: a ring around her that is low and near in front of her and high and far behind her.
import * as THREE from "three";
import { gain } from "../shared.js";

const V3 = THREE.Vector3, RADIUS = 0.43, NARROW = 0.66, STEP = 50; // metres; how much narrower than deep the ring is; degrees from one plan to the next
const FOLLOW = 0.4; // how far the table turns to bring the plan she looks at to the front

// The place on the ring at an angle, in degrees to the viewer's right of the front.
function onRing(degrees, lower = 0, wider = 0) {
  const a = (degrees * Math.PI) / 180, r = RADIUS + wider, x = Math.sin(a) * r * NARROW, z = Math.cos(a) * r;
  return new V3(x, 1.25 + 0.37 * (r - z) + 0.42 * (Math.sqrt(x * x + 0.003) - 0.055) - lower, z - 0.03);
}

export class Turntable {
  constructor(scene) {
    this.turn = 0; this.spread = 0; this.level = 0;
    this.rings = [[0.115, 0, 0.0016], [0.13, 0.035, 0.0009]].map(([lower, wider, thick]) => {
      const path = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => onRing(i * 7.5, lower, wider)), true);
      const ring = new THREE.Mesh(new THREE.TubeGeometry(path, 120, thick, 5, true), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); ring.renderOrder = 9; ring.visible = false; scene.add(ring); return ring;
    });
    this.ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.003, 0.016, 0.003), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), 36); this.ticks.frustumCulled = false; this.ticks.renderOrder = 9; this.ticks.visible = false; scene.add(this.ticks);
  }

  // view: the plan she looks at, 0 to 4
  update(dt, on, view, colour, level) {
    if (!on) { this.spread = 0; this.turn = 0; }
    this.spread += ((on ? 1 : 0) - this.spread) * gain(dt, 4.5); if (on) this.turn += ((view - 2) * STEP * FOLLOW - this.turn) * gain(dt, 4.5);
    this.level += ((on ? level : 0) - this.level) * gain(dt, 6);
    for (const part of [...this.rings, this.ticks]) { part.visible = this.level > 0.02; part.material.color.set(colour); part.material.opacity = 0.62 * this.level; }
    if (!this.ticks.visible) return;
    const m = new THREE.Matrix4(); for (let i = 0; i < 36; i++) this.ticks.setMatrixAt(i, m.setPosition(onRing(i * 10 - this.turn, 0.122, 0.018))); this.ticks.instanceMatrix.needsUpdate = true;
  }

  // Where a plan stands: [x, y, z, how far it is turned to the side, size]. It is turned to her, a little less than the ring, so its face can still be seen from the front.
  place(n) {
    const degrees = (n - 2) * STEP * this.spread - this.turn, at = onRing(degrees), yaw = Math.max(-1.25, Math.min(1.25, (degrees * Math.PI * 0.82) / 180));
    return [at.x, at.y, at.z, yaw, 0.8 + 0.32 * ((at.z + 0.03) / RADIUS + 1) * 0.5];
  }
}
