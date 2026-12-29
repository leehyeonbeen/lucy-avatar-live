// What she draws in the air with a finger: a line of light that stays until she lets it go.
import * as THREE from "three";
import { Ribbon } from "./ribbon.js";
import { position, gain } from "../shared.js";

const COUNT = 220;

export class Ink {
  constructor(scene, body) {
    this.body = body; this.points = []; this.level = 0; this.glow = new Ribbon(scene, COUNT, 13); this.core = new Ribbon(scene, COUNT, 14);
  }

  // pose.draw: the hand that draws, or "hold". pose.ink: colours of the glow and the line, when it is no heart but a straight stroke
  update(dt, time, pose, camera) {
    const waits = pose[pose.draw]?.heart && this.body.hands[pose.draw].begun === undefined; // her finger is not at the beginning of the heart yet
    const tip = pose.draw && !waits && this.body.bone(pose.draw + "IndexDistal");
    if (tip) { const p = position(tip).add(new THREE.Vector3(0, 0.012, 0.012)), last = this.points[this.points.length - 1]; if (pose.ink && last) { p.y = this.points[0].y + (p.y - this.points[0].y) * 0.12; p.z = Math.max(p.z, this.points[0].z); } if (!last || last.distanceTo(p) > 0.004) this.points.push(p); }
    if (pose.ink) this.ink = pose.ink; else if (pose.draw) this.ink = null;
    this.points = this.points.slice(-COUNT); if (!this.points.length) this.level = 0;
    this.level += ((pose.draw ? 1 : 0) - this.level) * gain(dt, pose.draw ? 9 : 3);
    const shown = this.points.length > 3 && this.level > 0.02; this.glow.mesh.visible = this.core.mesh.visible = shown;
    if (!shown) { if (!pose.draw) this.points = []; return; }
    const line = this.points, beat = 1 + 0.25 * Math.max(0, Math.sin(time * 5)) * (pose.draw === "hold" ? 1 : 0), thin = (x) => Math.min(1, (x * COUNT + 1) / 6) * (x * COUNT < line.length ? 1 : 0) * beat;
    this.glow.lay(line, camera, (x) => (this.ink ? 0.01 : 0.016) * thin(x), this.ink?.[0] || "#ff5f9d", 0.45 * this.level); this.core.lay(line, camera, (x) => (this.ink ? 0.0036 : 0.0052) * thin(x), this.ink?.[1] || "#ffe3ee", this.level);
  }
}
