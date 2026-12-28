// A cube of light made of 27 smaller ones. Over her palm its layers turn; while she edits, it is put together between her hands.
import * as THREE from "three";

const BATCHES = 6; // of pieces, see "assemble" in motions.js
const V3 = THREE.Vector3, Quat = THREE.Quaternion, GAP = 0.0205, AXES = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];

export class Cube {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.at = null; this.mode = "palm"; this.built = 0; this.tilt = 0; this.loose = [];
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), g = c.getContext("2d");
    g.globalAlpha = 0.16; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); g.globalAlpha = 1; g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(4, 4, 56, 56);
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0175, 0.0175, 0.0175), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }), 27);
    this.bits.frustumCulled = false; this.bits.renderOrder = 12; this.bits.visible = false; scene.add(this.bits);
    this.home = Array.from({ length: 27 }, (_, i) => new V3((i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1));
    this.away = this.home.map((_, i) => new V3(Math.sin(i * 12.9) * 0.17, Math.sin(i * 7.3) * 0.1 + 0.02, Math.cos(i * 4.7) * 0.07));
    this.order = this.home.map((_, i) => ((i * 11) % 27) / 27);
  }

  // Where a piece is that is not in its place: around the others, or in the hand that has taken it.
  free(i, dt, time, tip, snap) {
    const mine = tip && this.order[i] >= snap / BATCHES && this.order[i] < (snap + 1) / BATCHES, goal = mine ? tip.clone().add(this.home[i].clone().multiplyScalar(0.013)) : this.away[i].clone().add(new V3(0, Math.sin(time * 1.7 + i) * 0.008, 0));
    this.loose[i] ||= goal.clone(); return this.loose[i].lerp(goal, 1 - Math.exp(-dt * (mine ? 13 : 4)));
  }

  palm(side) {
    const spot = (name) => this.body.bone(side + name)?.getWorldPosition(new V3());
    return spot("Hand").lerp(spot("MiddleProximal") || spot("Hand"), 0.8);
  }

  update(dt, time, pose) {
    const on = !!pose.cube;
    if (on && pose.cube !== this.mode) { this.mode = pose.cube; this.built = 0; }
    this.level += ((on ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 6));
    this.bits.visible = this.level > 0.02;
    if (!this.bits.visible) { this.at = null; this.built = 0; return; }
    const goal = this.mode === "palm" ? this.palm("right").add(new V3(0, 0.075 + Math.sin(time * 1.8) * 0.006, 0.01)) : this.body.bone("chest").getWorldPosition(new V3()).add(new V3(0, 0.03, 0.235)).lerp(this.palm("left").lerp(this.palm("right"), 0.5).add(new V3(0, 0.035, 0.035)), 0.3);
    this.at = this.at ? this.at.lerp(goal, 1 - Math.exp(-dt * 12)) : goal;
    // pose.snap: how many of the BATCHES are in their place; pose.grab: the hand that has the next one
    const snap = pose.snap || 0; if (this.mode !== "build") this.built = 2; else if (snap < this.snap) this.built = 0; else this.built += ((snap / BATCHES) * 1.12 - this.built) * (1 - Math.exp(-dt * 14)); this.snap = snap;
    const left = this.palm("left"), right = this.palm("right"), lean = this.mode === "build" ? Math.atan2(right.y - left.y, left.x - right.x) * -0.9 : 0; this.tilt += (lean - this.tilt) * (1 - Math.exp(-dt * 9)); // turns with her hands
    const tip = pose.grab && this.body.bone(pose.grab + "IndexDistal")?.getWorldPosition(new V3()).add(new V3(0, 0, 0.012)).sub(this.at);
    const whole = new Quat().setFromEuler(new THREE.Euler(0.45, time * (this.mode === "palm" ? 0.8 : 0.35), 0.2)), beat = time * 1.05, axis = AXES[Math.floor(beat) % 3], layer = (Math.floor(beat * 0.73) % 3) - 1, k = Math.min(1, (beat % 1) * 1.7), twist = new Quat().setFromAxisAngle(axis, ((k * k * (3 - 2 * k)) * Math.PI) / 2);
    whole.premultiply(new Quat().setFromAxisAngle(AXES[2], this.tilt)); const m = new THREE.Matrix4();
    this.home.forEach((h, i) => {
      const p = h.clone().multiplyScalar(GAP), q = new Quat(), in_ = Math.max(0, Math.min(1, (this.built - this.order[i]) * 9)), ease = in_ * in_ * (3 - 2 * in_);
      if (this.mode === "palm" && Math.round(h.dot(axis)) === layer) { p.applyQuaternion(twist); q.copy(twist); }
      p.applyQuaternion(whole); q.premultiply(whole);
      if (ease < 1) { p.lerp(this.free(i, dt, time, tip, snap), 1 - ease); q.multiply(new Quat().setFromAxisAngle(AXES[i % 3], (1 - ease) * (3 + time))); }
      this.bits.setMatrixAt(i, m.compose(p.add(this.at), q, new V3(1, 1, 1).multiplyScalar(this.level)));
    });
    this.bits.instanceMatrix.needsUpdate = true; this.bits.material.color.set(this.screens.colours.main); this.bits.material.opacity = 0.85 * this.level;
  }
}
