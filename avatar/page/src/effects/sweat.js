// Sweat when she is worn out: small clear beads that run down her temples and cheeks and leave a wet trace, and a few that stay.
import * as THREE from "three";
import { Ribbon } from "./ribbon.js";

const V3 = THREE.Vector3;
// Where they are is given for each character in character.json under "sweat", in metres from her head as she faces ahead:
// runs: the ways beads take down her face, as points on her skin; still: beads that stay, each with how wide it is.
const ROUND = 3.4; // seconds a bead takes
const STEPS = 14; // points of its trace

// A bead of water: clear, lighter at its rim, with the light on one side and its glow on the other. No outline.
function bead() {
  const c = Object.assign(document.createElement("canvas"), { width: 96, height: 128 }), g = c.getContext("2d");
  const shape = () => { g.beginPath(); g.moveTo(48, 14); g.bezierCurveTo(53, 44, 80, 56, 80, 84); g.arc(48, 84, 32, 0, Math.PI); g.bezierCurveTo(16, 56, 43, 44, 48, 14); g.closePath(); };
  g.save(); g.filter = "blur(5px)"; g.translate(4, 6); shape(); g.fillStyle = "rgba(170,90,85,.3)"; g.fill(); g.restore(); // what it darkens on her skin
  shape(); g.save(); g.clip();
  const body = g.createRadialGradient(48, 80, 4, 48, 80, 40); body.addColorStop(0, "rgba(255,255,255,.16)"); body.addColorStop(0.7, "rgba(196,228,255,.34)"); body.addColorStop(1, "rgba(142,190,240,.62)"); g.fillStyle = body; g.fillRect(0, 0, 96, 128);
  g.filter = "blur(4px)"; g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 9; g.beginPath(); g.arc(48, 82, 23, 0.15 * Math.PI, 0.7 * Math.PI); g.stroke(); // light gathers on the far side
  g.restore(); g.fillStyle = "rgba(255,255,255,.96)"; g.beginPath(); g.ellipse(36, 70, 6, 10, 0.5, 0, 7); g.fill(); g.beginPath(); g.arc(44, 54, 2.6, 0, 7); g.fill();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}

export class Sweat {
  constructor(scene, body) {
    this.body = body; this.level = 0; const map = bead();
    const drop = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 13; scene.add(s); return s; };
    const { runs = [], still = [] } = body.character.sweat || {};
    this.runs = runs.map((way, i) => ({ line: new THREE.CatmullRomCurve3(way.map((p) => new V3(...p))), from: (i * 0.56) % 1, s: drop(), trace: new Ribbon(scene, STEPS, 12) }));
    this.still = still.map(([x, y, z, size], i) => ({ at: new V3(x, y, z), size, s: drop(), after: 0.2 + i * 0.16 }));
  }

  update(dt, time, pose, camera) {
    this.level += ((pose.sweat ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 3)); const on = this.level > 0.03;
    for (const { s, trace } of this.runs) { s.visible = on; trace.mesh.visible = on; } for (const { s } of this.still) s.visible = on; if (!on) { this.since = undefined; return; }
    this.since ??= time;
    const head = this.body.bone("head"), near = new V3().setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(0.004), place = (p) => head.localToWorld(p.clone()).add(near); // in front of her skin, or it would cut the bead
    for (const { s, trace, line, from } of this.runs) {
      const t = ((time - this.since) / ROUND + from) % 1, grown = Math.min(1, t * 7), gone = Math.min(1, (1 - t) * 9);
      const far = Math.max(0, Math.min(1, (t - 0.12) / 0.74)), k = far - 0.045 * Math.sin(far * Math.PI * 6), fall = Math.max(0, t - 0.86) / 0.14; // it gathers, runs and stops by turns, and falls from her jaw
      s.position.copy(place(line.getPoint(k))); s.position.y -= fall * fall * 0.05;
      const wide = 0.0118 * (0.45 + 0.55 * grown) * this.level; s.scale.set(wide, wide * (1.33 + 0.3 * fall), 1); s.material.opacity = gone * this.level;
      const points = Array.from({ length: STEPS }, (_, i) => Object.assign(place(line.getPoint((k * i) / (STEPS - 1))), { a: (i / (STEPS - 1)) ** 1.6 }));
      trace.lay(points, camera, (x) => 0.0022 * Math.min(1, x * 4), "#f4fbff", 0.3 * this.level * gone * Math.min(1, k * 6), (p) => p.a);
    }
    for (const { s, at, size, after } of this.still) {
      const there = Math.max(0, Math.min(1, (time - this.since - after * 3) / 0.8)) * this.level;
      s.position.copy(place(at)); s.scale.set(size * there, size * 1.25 * there, 1); s.material.opacity = there * (0.8 + 0.2 * Math.sin(time * 2.3 + after * 20));
    }
  }
}
