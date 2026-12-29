// A duck of light on her palm to which she explains her problem. It listens, nods and now and then hops.
import * as THREE from "three";
import { blocks } from "./blocks.js";
import { position, gain } from "../shared.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion;
// [x, y, z, width, height, depth, colour, belongs to the head]. It looks along z.
const PARTS = [
  [0, 0.02, -0.02, 0.5, 0.24, 0.66, 0], [0, 0.17, -0.06, 0.42, 0.1, 0.5, 0], [0, 0.16, -0.38, 0.26, 0.14, 0.14, 0], [0, 0.24, -0.45, 0.16, 0.1, 0.1, 0], [0.27, 0.08, -0.06, 0.07, 0.17, 0.4, 3], [-0.27, 0.08, -0.06, 0.07, 0.17, 0.4, 3],
  [0, 0.4, 0.2, 0.34, 0.32, 0.34, 0, 1], [0, 0.35, 0.43, 0.2, 0.07, 0.16, 1, 1], [0.175, 0.45, 0.26, 0.02, 0.09, 0.09, 2, 1], [-0.175, 0.45, 0.26, 0.02, 0.09, 0.09, 2, 1], [0, 0.585, 0.17, 0.1, 0.07, 0.12, 0, 1],
];

export class Duck {
  constructor(scene, body) { this.body = body; this.level = 0; this.at = null; this.mesh = blocks(scene, PARTS.length, 12); }

  // pose.duck: the hand it sits on
  update(dt, time, pose) {
    if (pose.duck) this.side = pose.duck;
    this.level += ((pose.duck ? 1 : 0) - this.level) * gain(dt, 7); this.mesh.visible = this.level > 0.03;
    if (!this.mesh.visible) { this.at = null; return; }
    const spot = (name) => position(this.body.bone(this.side + name)), hop = Math.max(0, Math.sin(time * 1.15)) ** 14, goal = spot("Hand").lerp(spot("MiddleProximal") || spot("Hand"), 0.85).add(new V3(0, 0.036, 0));
    if (pose.duck || !this.at) this.at = this.at ? this.at.lerp(goal, gain(dt, 16)) : goal; else this.at.y += dt * 0.22; // at the end it rises from her palm and is gone, so that the hand does not turn through it
    const inward = this.side === "left" ? -1 : 1, size = 0.15 * this.level, colours = ["#ffc51f", "#ff7a1a", "#2a1a05", "#ffdf7a"].map((c) => new THREE.Color(c)), m = new THREE.Matrix4();
    const whole = new Quat().setFromEuler(new THREE.Euler(0, inward * (0.75 + 0.12 * Math.sin(time * 0.7)), 0)), head = new Quat().setFromEuler(new THREE.Euler(0.14 * Math.max(0, Math.sin(time * 2.3)), 0.35 * Math.sin(time * 0.9), 0.16 * Math.sin(time * 0.62))), neck = new V3(0, 0.26, 0.17);
    PARTS.forEach(([x, y, z, w, h, d, colour, top], i) => {
      const place = new V3(x, y, z); if (top) place.sub(neck).applyQuaternion(head).add(neck);
      place.multiplyScalar(size).applyQuaternion(whole).add(this.at); place.y += hop * 0.03;
      this.mesh.setMatrixAt(i, m.compose(place, top ? whole.clone().multiply(head) : whole, new V3(w, h, d).multiplyScalar(size))); this.mesh.setColorAt(i, colours[colour]);
    });
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true; this.mesh.material.opacity = Math.min(1, this.level * 1.2);
  }
}
