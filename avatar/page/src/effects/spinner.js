// A fidget spinner between her thumb and middle finger. Flicked, it spins on for a while; thrown, it flies to her other hand.
import * as THREE from "three";
import { position, gain } from "../shared.js";

const V3 = THREE.Vector3;

export class Spinner {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.rate = 0; this.angle = 0; this.flight = 1; this.at = new V3(); this.from = new V3(); this.turn = new THREE.Quaternion(); this.left = new THREE.Quaternion(); this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.wheel = new THREE.Group(); this.group.add(this.wheel);
    const disc = (r, tall, color, x = 0, z = 0, to = this.wheel) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 20), new THREE.MeshBasicMaterial({ color })); m.position.set(x, 0, z); to.add(m); };
    for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3; disc(0.0125, 0.007, "#2a2433", Math.sin(a) * 0.021, Math.cos(a) * 0.021); disc(0.008, 0.0078, "#2fd9b5", Math.sin(a) * 0.021, Math.cos(a) * 0.021); }
    disc(0.014, 0.0066, "#2a2433"); disc(0.0085, 0.0105, "#e9e6ee", 0, 0, this.group); // the cap she holds it by does not turn
  }

  // pose.spinner: the hand that has it; pose.whirl: she flicks it
  update(dt, time, pose) {
    const side = pose.spinner;
    if (side && this.side && side !== this.side && this.level > 0.5) { this.flight = 0; this.from.copy(this.at); this.left.copy(this.turn); } // thrown over
    if (side) this.side = side;
    this.level += ((side ? 1 : 0) - this.level) * gain(dt, 9); this.group.visible = this.level > 0.04;
    if (!this.group.visible) { this.rate = 0; this.flight = 1; this.fresh = true; return; }
    this.rate += ((pose.whirl ? 34 : 0) - this.rate) * gain(dt, pose.whirl ? 5 : 0.35); this.angle += this.rate * dt; this.wheel.rotation.y = this.angle;
    const spot = (name) => position(this.body.bone(this.side + name)), thumb = spot("ThumbDistal"), finger = spot("MiddleDistal"), hold = thumb.clone().lerp(finger, 0.5);
    this.flight = Math.min(1, this.flight + dt / 0.38); const k = this.flight;
    this.at.copy(k < 1 ? this.from.clone().lerp(hold, k * k * (3 - 2 * k)).add(new V3(0, 0.09 * Math.sin(Math.PI * k), 0)) : hold);
    // In the air it turns from how it left one hand to how the other takes it, and once over meanwhile: no jump at either end.
    const held = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), finger.sub(thumb).normalize()), e = k * k * (3 - 2 * k);
    if (k < 1) this.turn.copy(this.left).slerp(held, e).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), 2 * Math.PI * e)); else if (this.fresh) this.turn.copy(held); else this.turn.slerp(held, gain(dt, 16)); // as it is held, at once, when it comes out
    this.fresh = false;
    this.group.position.copy(this.at); this.group.quaternion.copy(this.turn); this.group.scale.setScalar(this.level);
  }
}
