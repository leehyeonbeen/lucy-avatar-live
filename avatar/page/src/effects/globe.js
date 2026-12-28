// A globe of dots between her hands while the web is searched. spin in a pose makes it turn faster.
import * as THREE from "three";

export class Globe {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.turn = 0; this.speed = 0.5; this.at = null;
    const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 512 }), g = c.getContext("2d");
    g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo((i * 1024) / 12, 0); g.lineTo((i * 1024) / 12, 512); g.stroke(); }
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (i * 512) / 6); g.lineTo(1024, (i * 512) / 6); g.stroke(); }
    const land = (u, v) => Math.sin(u * 6.28 * 2 + 1 + Math.sin(v * 7) * 1.3) + Math.sin(u * 6.28 * 3 - v * 6) * 0.8 + Math.cos(v * 9 + u * 6.28) * 0.7; // made up, but it wraps around
    g.fillStyle = "#ffffff"; for (let y = 50; y < 462; y += 15) for (let x = 0; x < 1024; x += 16) if (land(x / 1024, y / 512) > 0.55) { g.beginPath(); g.arc(x + 8, y, 5.4, 0, 7); g.fill(); }
    const map = new THREE.CanvasTexture(c); map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4;
    const layer = (side, opacity) => new THREE.Mesh(new THREE.SphereGeometry(0.088, 40, 24), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side, opacity, toneMapped: false }));
    this.far = layer(THREE.BackSide, 0.3); this.near = layer(THREE.FrontSide, 0.95); this.far.renderOrder = 12; this.near.renderOrder = 13;
    this.belt = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.0016, 6, 72), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); this.belt.renderOrder = 13;
    this.group = new THREE.Group(); this.group.add(this.far, this.near, this.belt); this.group.rotation.z = 0.3; this.group.visible = false; scene.add(this.group); // not there until it is asked for: one that was never told anything lay at her feet
  }

  update(dt, time, pose) {
    this.level += ((pose.globe ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 5));
    this.group.visible = this.level > 0.02;
    if (!this.group.visible) { this.at = null; return; }
    const chest = this.body.bone("chest").getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.055 + Math.sin(time * 1.3) * 0.005, 0.3));
    this.at = this.at ? this.at.lerp(chest, 1 - Math.exp(-dt * 8)) : chest; this.group.position.copy(this.at);
    this.speed += ((pose.spin || 0.5) - this.speed) * (1 - Math.exp(-dt * (pose.spin ? 9 : 1.6))); this.turn += this.speed * dt;
    this.near.rotation.y = this.far.rotation.y = this.turn; this.belt.rotation.set(1.35 + Math.sin(time * 0.7) * 0.12, 0, time * 0.4);
    this.group.scale.setScalar(this.level * (0.96 + 0.04 * Math.sin(time * 2.2)));
    const c = this.screens.colours; this.near.material.color.set(c.soft); this.far.material.color.set(c.main); this.belt.material.color.set(c.hot);
  }
}
