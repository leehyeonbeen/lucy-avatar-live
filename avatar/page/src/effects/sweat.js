// Sweat when she is worn out: small clear beads that run down her temples and cheeks and leave a wet trace, and a few specks that stay.
import * as THREE from "three";
import { Ribbon } from "./ribbon.js";
import { canvas, gain } from "../shared.js";

const V3 = THREE.Vector3;
// Where they are is given for each character in character.json under "sweat", in metres from her head as she faces ahead:
// runs: the ways beads take down her face, as points on her skin; still: beads that stay, each with how wide it is.
const ROUND = 4.6; // seconds a bead takes
const STEPS = 14; // points of its trace

// A bead of water as it lies on skin: nearly clear, so that her skin shows through, a thin shade where it stands off her, the light that
// passes through gathered at its far side, and one small sharp glint. No colour of its own and no outline: those made it a sticker.
// tail: a running bead is drawn out behind; one that stays is round.
function bead(tail) {
  const c = canvas(96, 128), g = c.getContext("2d");
  const shape = () => { g.beginPath(); if (tail) { g.moveTo(48, 22); g.bezierCurveTo(52, 48, 74, 60, 74, 86); g.arc(48, 86, 26, 0, Math.PI); g.bezierCurveTo(22, 60, 44, 48, 48, 22); } else g.ellipse(48, 84, 27, 25, 0, 0, 7); g.closePath(); };
  g.save(); g.filter = "blur(3px)"; g.translate(2, 4); shape(); g.fillStyle = "rgba(120,62,58,.2)"; g.fill(); g.restore();
  shape(); g.save(); g.clip();
  const body = g.createRadialGradient(48, 82, 6, 48, 84, 30); body.addColorStop(0, "rgba(255,255,255,.03)"); body.addColorStop(0.75, "rgba(255,255,255,.1)"); body.addColorStop(1, "rgba(255,255,255,.3)"); g.fillStyle = body; g.fillRect(0, 0, 96, 128);
  g.filter = "blur(3px)"; g.strokeStyle = "rgba(105,55,52,.3)"; g.lineWidth = 6; g.beginPath(); g.arc(48, 86, 25, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); // darker under its upper edge
  g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 7; g.beginPath(); g.arc(48, 84, 18, 0.12 * Math.PI, 0.62 * Math.PI); g.stroke();
  g.restore(); g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(38, 74, 4.5, 7, 0.5, 0, 7); g.fill();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}

export class Sweat {
  constructor(scene, body) {
    this.body = body; this.level = 0; const long = bead(true), round = bead(false);
    const drop = (map) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 13; scene.add(s); return s; };
    const { runs = [], still = [] } = body.character.sweat || {};
    // Two beads on each way, a large one and a small one half a round after it: one alone came round like a clock.
    this.runs = runs.flatMap((way, i) => [[0, 1], [0.47, 0.62]].map(([late, size]) => ({ line: new THREE.CatmullRomCurve3(way.map((p) => new V3(...p))), from: (i * 0.56 + late) % 1, size, s: drop(long), trace: new Ribbon(scene, STEPS, 12) })));
    this.still = still.map(([x, y, z, size], i) => ({ at: new V3(x, y, z), size, s: drop(round), after: 0.2 + i * 0.16 }));
  }

  update(dt, time, pose, camera) {
    this.level += ((pose.sweat ? 1 : 0) - this.level) * gain(dt, 3); const on = this.level > 0.03;
    for (const { s, trace } of this.runs) { s.visible = on; trace.mesh.visible = on; } for (const { s } of this.still) s.visible = on; if (!on) { this.since = undefined; return; }
    this.since ??= time;
    const head = this.body.bone("head"), near = new V3().setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(0.004), place = (p) => head.localToWorld(p.clone()).add(near); // in front of her skin, or it would cut the bead
    for (const { s, trace, line, from, size } of this.runs) {
      const t = ((time - this.since) / ROUND + from) % 1, grown = Math.min(1, t * 7), gone = Math.min(1, (1 - t) * 9);
      const far = Math.max(0, Math.min(1, (t - 0.12) / 0.74)), k = far - 0.045 * Math.sin(far * Math.PI * 6), fall = Math.max(0, t - 0.86) / 0.14; // it gathers, runs and stops by turns, and falls from her jaw
      s.position.copy(place(line.getPoint(k))); s.position.y -= fall * fall * 0.05;
      const wide = 0.0095 * size * (0.45 + 0.55 * grown) * this.level; s.scale.set(wide, wide * (1.33 + 0.3 * fall), 1); s.material.opacity = gone * this.level;
      const points = Array.from({ length: STEPS }, (_, i) => Object.assign(place(line.getPoint((k * i) / (STEPS - 1))), { a: (i / (STEPS - 1)) ** 1.6 }));
      trace.lay(points, camera, (x) => 0.0017 * size * Math.min(1, x * 4), "#ffffff", 0.3 * this.level * gone * Math.min(1, k * 6), (p) => p.a);
    }
    for (const { s, at, size, after } of this.still) {
      const there = Math.max(0, Math.min(1, (time - this.since - after * 3) / 0.8)) * this.level;
      s.position.copy(place(at)); s.scale.set(size * there, size * 1.25 * there, 1); s.material.opacity = there * (0.8 + 0.2 * Math.sin(time * 2.3 + after * 20));
    }
  }
}
