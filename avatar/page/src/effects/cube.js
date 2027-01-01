// A cube of 27 smaller ones. spin: faster, as she flicks it
import * as THREE from "three";
import { canvas, position, gain } from "../shared.js";
import { LOOSE } from "../motions.js";

const BATCHES = 6; // of pieces, see "assemble" in motions.js
const INTO = [0.32, 0.05]; // seconds a piece takes into the cube, and each one later than the one before
const V3 = THREE.Vector3, Quat = THREE.Quaternion, GAP = 0.0205, AXES = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];

export class Cube {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.at = null; this.mode = "palm"; this.loose = []; this.lead = []; this.speed = 0; this.turn = 0;
    const c = canvas(64, 64), g = c.getContext("2d");
    g.globalAlpha = 0.16; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); g.globalAlpha = 1; g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(4, 4, 56, 56);
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0175, 0.0175, 0.0175), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }), 27);
    this.bits.frustumCulled = false; this.bits.renderOrder = 12; this.bits.visible = false; scene.add(this.bits);
    this.home = Array.from({ length: 27 }, (_, i) => new V3((i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1));
    const order = this.home.map((_, i) => ((i * 11) % 27) / 27);
    this.batch = order.map((part) => Math.floor(part * BATCHES));
    this.rank = order.map((part, i) => order.filter((other, n) => this.batch[n] === this.batch[i] && other < part).length); // in its batch
    this.put = this.home.map(() => 0); // seconds since its batch was put in
    this.away = this.home.map((_, i) => new V3(Math.sin(i * 12.9), Math.sin(i * 7.3), Math.cos(i * 4.7)).multiplyScalar(0.022)); // from where its batch waits
  }

  // waits: where each batch does, from the cube
  free(i, dt, time, tip, snap, waits) {
    if (this.batch[i] < snap && this.loose[i]) return this.loose[i]; // on its way into the cube, from where her hand let it go
    const mine = tip && this.batch[i] === snap, goal = mine ? tip.clone().add(this.home[i].clone().multiplyScalar(0.013)) : waits[this.batch[i]].clone().add(this.away[i]).add(new V3(0, Math.sin(time * 1.7 + i) * 0.006, 0));
    // Eased twice, each at its own pace: they set off softly and string out behind her hand.
    const pace = mine ? 8 + 1.5 * ((i * 7) % 5) : 5; this.lead[i] ||= goal.clone(); this.loose[i] ||= goal.clone();
    this.lead[i].lerp(goal, gain(dt, pace)); return this.loose[i].lerp(this.lead[i], gain(dt, pace));
  }

  palm(side) {
    const spot = (name) => position(this.body.bone(side + name));
    return spot("Hand").lerp(spot("MiddleProximal") || spot("Hand"), 0.8);
  }

  update(dt, time, pose) {
    const on = !!pose.cube, chest = position(this.body.bone("chest")), turn = this.body.turnOf("chest"), from = (at) => new V3(...at).applyQuaternion(turn).add(chest); // as her hands are placed
    if (on && pose.cube !== this.mode) { this.mode = pose.cube; this.put.fill(0); }
    this.level += ((on ? 1 : 0) - this.level) * gain(dt, 6);
    this.bits.visible = this.level > 0.02;
    if (!this.bits.visible) { this.at = null; this.put.fill(0); return; }
    const goal = this.mode === "palm" ? this.palm(pose.mirror ? "left" : "right").add(new V3(0, 0.075 + Math.sin(time * 1.8) * 0.006, 0.01)) : this.palm(pose.mirror ? "right" : "left").add(new V3(0, 0.06, 0)); // built over the palm that holds it
    this.at = this.at ? this.at.lerp(goal, gain(dt, 12)) : goal;
    // snap: batches in place; grab: the hand with the next one
    const snap = pose.snap || 0; this.put = this.put.map((since, i) => (this.mode !== "build" ? 9 : snap < this.snap || this.batch[i] >= snap ? 0 : since + dt)); this.snap = snap;
    const waits = this.mode === "build" ? LOOSE.map((at) => from([pose.mirror ? at[0] : -at[0], at[1], at[2]]).sub(this.at)) : []; // beside the hand that brings them
    const tip = pose.grab && position(this.body.bone(pose.grab + "IndexDistal")).add(new V3(0, 0, 0.012)).sub(this.at);
    // spin: she flicks it round, away from the hand that does
    const usual = this.mode === "palm" ? 0.8 : 0.35; this.speed += ((pose.spin ? (pose.mirror ? -pose.spin : pose.spin) : usual) - this.speed) * gain(dt, pose.spin ? 14 : 1.6); this.turn += this.speed * dt;
    const whole = new Quat().setFromEuler(new THREE.Euler(0.45, this.turn, 0.2)), beat = time * 1.05, axis = AXES[Math.floor(beat) % 3], layer = (Math.floor(beat * 0.73) % 3) - 1, k = Math.min(1, (beat % 1) * 1.7), twist = new Quat().setFromAxisAngle(axis, ((k * k * (3 - 2 * k)) * Math.PI) / 2);
    const m = new THREE.Matrix4();
    this.home.forEach((h, i) => {
      const p = h.clone().multiplyScalar(GAP), q = new Quat(), in_ = Math.max(0, Math.min(1, (this.put[i] - this.rank[i] * INTO[1]) / INTO[0])), ease = in_ * in_ * (3 - 2 * in_);
      if (this.mode === "palm" && Math.round(h.dot(axis)) === layer) { p.applyQuaternion(twist); q.copy(twist); }
      p.applyQuaternion(whole); q.premultiply(whole);
      if (ease < 1) { p.lerp(this.free(i, dt, time, tip, snap, waits), 1 - ease); q.multiply(new Quat().setFromAxisAngle(AXES[i % 3], (1 - ease) * (3 + time))); }
      this.bits.setMatrixAt(i, m.compose(p.add(this.at), q, new V3(1, 1, 1).multiplyScalar(this.level)));
    });
    this.bits.instanceMatrix.needsUpdate = true; this.bits.material.color.set(this.screens.colours.main); this.bits.material.opacity = 0.85 * this.level;
  }
}
