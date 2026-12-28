// Chewing gum: a bubble grows at her lips and bursts.
import * as THREE from "three";

const V3 = THREE.Vector3;

export class Gum {
  constructor(scene, body) {
    this.body = body; this.size = 0; this.age = 9; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    const ball = (radius, material, order) => { const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), new THREE.MeshBasicMaterial({ toneMapped: false, ...material })); m.renderOrder = order; this.group.add(m); return m; };
    ball(1.045, { color: "#6d2340", side: THREE.BackSide }, 9); ball(1, { color: "#ff8db4", transparent: true, opacity: 0.93 }, 10);
    const shine = ball(1, { color: "#ffffff", transparent: true, opacity: 0.85 }, 11); shine.scale.set(0.17, 0.26, 0.05); shine.position.set(-0.42, 0.45, 0.8); shine.rotation.z = -0.6;
    this.bits = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 7), new THREE.MeshBasicMaterial({ color: "#ff8db4", transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; m.renderOrder = 11; scene.add(m); return { m, v: new V3() }; });
  }

  // pose.gum: how large the bubble becomes, in metres, or "pop"
  update(dt, time, pose) {
    const head = this.body.bone("head"), turn = head.getWorldQuaternion(new THREE.Quaternion()), ahead = new V3(0, -0.08, 1).normalize().applyQuaternion(turn), lips = new V3(...this.body.character.mouth).applyQuaternion(turn).add(head.getWorldPosition(new V3()));
    if (pose.gum === "pop" && this.size > 0.006) {
      const middle = lips.clone().addScaledVector(ahead, this.size); this.age = 0;
      for (const [i, b] of this.bits.entries()) { const a = (i / this.bits.length) * 6.28 + Math.random() * 0.5; b.v.set(Math.cos(a), Math.sin(a), 0.4).multiplyScalar(0.25 + Math.random() * 0.2); b.m.position.copy(middle).addScaledVector(b.v, 0.07); b.size = this.size * (0.1 + Math.random() * 0.14); }
      this.size = 0;
    }
    const goal = +pose.gum || 0; this.size += (goal - this.size) * (1 - Math.exp(-dt * (goal > this.size ? 1.5 : 9))); this.group.visible = this.size > 0.003;
    const wobble = 0.03 * Math.sin(time * 9) * Math.min(1, this.size / 0.03);
    this.group.position.copy(lips).addScaledVector(ahead, this.size * 0.93); this.group.quaternion.copy(turn); this.group.scale.set(this.size * (1 + wobble), this.size * (1 - wobble), this.size);
    this.age += dt;
    for (const b of this.bits) { b.m.visible = this.age < 0.34; if (!b.m.visible) continue; b.v.y -= dt * 1.4; b.m.position.addScaledVector(b.v, dt); b.m.scale.set(b.size, b.size * 0.7, 1); b.m.material.opacity = 1 - (this.age / 0.34) ** 2; }
  }
}
