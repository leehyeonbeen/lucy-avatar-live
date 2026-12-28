// A pen that she twirls round her thumb while she thinks: a quick turn, now and then two, and a rest in between.
import * as THREE from "three";

const V3 = THREE.Vector3, Quat = THREE.Quaternion, LENGTH = 0.142;

export class Pen {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.turn = 0; this.start = 0; this.rounds = 1; this.next = 0; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    const part = (top, bottom, length, y, color, side = THREE.FrontSide) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, length, 12), new THREE.MeshBasicMaterial({ color, side })); m.position.y = y; this.group.add(m); };
    part(0.0056, 0.0056, LENGTH + 0.002, 0, "#241522", THREE.BackSide); part(0.0056, 0.0012, 0.018, -LENGTH / 2 - 0.008, "#241522", THREE.BackSide);
    part(0.0044, 0.0044, LENGTH * 0.62, LENGTH * 0.19, "#ffc51f"); part(0.0046, 0.0046, LENGTH * 0.38, -LENGTH * 0.31, "#3a3344"); part(0.0044, 0.0006, 0.016, -LENGTH / 2 - 0.007, "#e9e6ee"); part(0.0047, 0.0047, 0.012, LENGTH * 0.46, "#ff5f8d");
  }

  // pose.pen: the hand that has it; pose.twirl: it goes round
  update(dt, time, pose) {
    if (pose.pen) this.side = pose.pen;
    this.level += ((pose.pen ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 9)); this.group.visible = this.level > 0.04;
    if (!this.group.visible) { this.next = 0; return; }
    if (pose.twirl && time > this.next) { this.start = time; this.rounds = Math.random() < 0.3 ? 2 : 1; this.next = time + 0.42 * this.rounds + 0.35 + Math.random() * 0.75; }
    const t = Math.min(1, (time - this.start) / (0.42 * this.rounds)), round = t * t * (3 - 2 * t) * this.rounds * 2 * Math.PI, lift = Math.sin(Math.PI * t);
    const spot = (name) => this.body.bone(this.side + name)?.getWorldPosition(new V3()) || this.body.bone(this.side + "Hand").getWorldPosition(new V3()), out = this.side === "left" ? 1 : -1;
    // Between thumb and first finger, turning before her fingers where the viewer can see it.
    const grip = spot("IndexIntermediate").lerp(spot("ThumbDistal"), 0.4).add(new V3(0, 0.004, 0.017)), angle = 0.95 + round, along = new V3(-out * Math.sin(angle), -Math.cos(angle), 0.18).normalize();
    this.group.position.copy(grip).addScaledVector(along, -0.012 * (1 - lift)).add(new V3(0, 0.014 * lift, 0)); this.group.quaternion.setFromUnitVectors(new V3(0, -1, 0), along); this.group.scale.setScalar(this.level);
  }
}
