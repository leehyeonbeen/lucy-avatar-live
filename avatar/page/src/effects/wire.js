// The monowire: a thin glowing thread, amber as in the film, from each of her wrists. It hangs and trails after the hand; in a stroke it lashes through the
// air before her and through the screens, which leaves arcs of light and splinters.
import * as THREE from "three";
import { Ribbon } from "./ribbon.js";
import { blocks } from "./blocks.js";
import { position, gain } from "../shared.js";

const COUNT = 40, LINK = 0.017, SPLINTERS = 44, TRAIL = 64, V3 = THREE.Vector3;
// A stroke: the direction in which the wire leaves her hand at its beginning and at its end, in degrees seen by the viewer, counted from the right.
// time: seconds in which the hand turns it. forward: how far it swings out before her, or behind her. 3 only throws it up behind her for the first stroke.
const STROKES = { 1: { begin: 124, end: -62, time: 0.36, forward: 1.9, tears: 1 }, 2: { begin: -82, end: 138, time: 0.4, forward: 2.6, tears: 1 }, 3: { begin: 268, end: 124, time: 0.5, forward: -2.6 } };
const DELAY = 0.2; // seconds the bend needs to its tip
const CIRCLE = 0.385; // where the screens hang around her

export class Wire {
  // other: the wire of her other wrist, which goes by pose.wire2 and pose.cut2 and lashes the other way round
  constructor(scene, body, other = false) {
    this.other = other; this.body = body; this.level = 0; this.points = null; this.stroke = null; this.age = 9; this.last = 0;
    // Drawn twice: the part inside the circle of screens is seen through them, the part outside is before them.
    this.layers = [[7, 8, 9], [13, 14, 15]].map((orders) => orders.map((order) => new Ribbon(scene, COUNT, order)));
    this.trails = [[1, 1], [0.62, 0.7]].map(([at, strength]) => ({ node: Math.round(at * (COUNT - 1)), strength, path: [], glow: new Ribbon(scene, TRAIL, 12), core: new Ribbon(scene, TRAIL, 13) }));
    this.bits = blocks(scene, SPLINTERS, 13); this.flying = Array.from({ length: SPLINTERS }, () => ({ p: new V3(), v: new V3(), turn: new THREE.Euler(), size: 0, age: 9 }));
  }

  // The shape of the wire in a stroke. Its beginning turns with the hand and each part further out does the same a little later,
  // so a bend runs along it to the tip, which comes round last and fastest.
  shape(root, link, age) {
    const { begin, end, time, forward } = this.stroke, line = [root.clone()];
    for (let i = 1; i < COUNT; i++) {
      const far = i / (COUNT - 1), t = Math.max(0, Math.min(1, (age - DELAY * far ** 1.15) / time)), k = t * t * (3 - 2 * t) * (1 - far) + t ** 1.9 * far, a = ((begin + (end - begin) * k) * Math.PI) / 180;
      line.push(line[i - 1].clone().addScaledVector(new V3(Math.cos(a), Math.sin(a), forward * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.8))).normalize(), link));
    }
    return line;
  }

  update(dt, time, pose, camera) {
    const out = (this.other ? pose.wire2 : pose.wire) || 0, cut = (this.other ? pose.cut2 : pose.cut) || 0, mirror = !!pose.mirror !== this.other, hand = mirror ? "left" : "right";
    this.level += (out - this.level) * gain(dt, out ? 7 : 5);
    if (cut && cut !== this.last && STROKES[cut]) { const s = STROKES[cut]; this.stroke = mirror ? { ...s, begin: 180 - s.begin, end: 180 - s.end } : s; this.age = 0; for (const t of this.trails) t.path = []; } this.last = cut; this.age += dt;
    this.splinter(dt);
    const shown = this.level > 0.03; for (const part of this.layers.flat()) part.mesh.visible = shown; this.lash = false;
    if (!shown) { this.points = null; this.trace(dt, camera); return; }
    const root = position(this.body.bone(hand + "Hand"));
    if (!this.points) this.points = Array.from({ length: COUNT }, () => ({ p: root.clone(), old: root.clone() }));
    const link = LINK * this.level, lash = !!this.stroke && this.age < this.stroke.time + DELAY * 0.93; this.lash = lash && !!this.stroke.tears;
    if (lash) { // its speed is kept, so that it swings on by itself afterwards
      const goal = this.shape(root, link, this.age), take = gain(dt, 12 + 160 * this.age);
      this.points.forEach((n, i) => { const p = n.p.clone().lerp(goal[i], i ? take : 1); n.old.copy(n.p).lerp(p, 1 - 1 / 3); n.p.copy(p); });
    } else {
      const steps = 3, h = Math.min(dt, 0.03) / steps;
      for (let s = 0; s < steps; s++) {
        for (const n of this.points) { const v = n.p.clone().sub(n.old).multiplyScalar(0.975).clampLength(0, 0.05); n.old.copy(n.p); n.p.add(v); n.p.y -= 7 * h * h; }
        this.points[0].p.lerpVectors(this.points[0].p, root, (s + 1) / steps);
        for (let k = 0; k < 14; k++) for (let i = 0; i < COUNT - 1; i++) {
          const a = this.points[i].p, b = this.points[i + 1].p, d = b.clone().sub(a), far = d.length() || 1e-6, fix = d.multiplyScalar((far - link) / far);
          if (i) { a.addScaledVector(fix, 0.5); b.addScaledVector(fix, -0.5); } else b.sub(fix);
        }
        for (let i = 1; i < COUNT - 1; i++) this.points[i].p.lerp(this.points[i - 1].p.clone().add(this.points[i + 1].p).multiplyScalar(0.5), 0.12); // a wire makes no sharp bends
        for (let i = 2; i < COUNT; i++) { const push = this.body.escape(this.points[i].p, 0.012, hand, true); if (push) { this.points[i].p.add(push); this.points[i].old.add(push); } } // it does not hang through her
      }
    }
    this.trace(dt, camera, this.lash && { root, link }); this.root = root;
    const live = 0.85 + 0.15 * Math.sin(time * 47), hot = this.lash ? 1.5 : 1, line = this.points.map(({ p }) => p);
    const eye = camera.position.clone().setY(0).normalize(), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, before = (p) => smooth(CIRCLE - 0.02, CIRCLE + 0.02, Math.hypot(p.x, p.z)) * smooth(-0.12, 0, p.x * eye.x + p.z * eye.z);
    this.layers.forEach((ribbons, front) => [[0.016, 0.24, "#ff8a1f"], [0.0052, 0.75, "#ff8a1f"], [0.0019, 1, "#fff0c8"]].forEach(([wide, opacity, colour], i) => ribbons[i].lay(line, camera, (x) => wide * hot * (1 - x ** 3 * 0.7), colour, Math.min(1, opacity * live * hot * Math.min(1, this.level * 1.5)), front ? before : (p) => 1 - before(p))));
  }

  // The light its tip and its middle leave in the air: the way they really took, brightest where they are now.
  trace(dt, camera, lash) {
    for (const trail of this.trails) {
      for (const q of trail.path) q.age += dt; trail.path = trail.path.filter((q) => q.age < 0.24);
      if (lash && this.age > 0.05 + DELAY * (trail.node / (COUNT - 1)) ** 1.15) for (const back of [0.75, 0.5, 0.25, 0]) { // between two frames as well: the tip is too quick for one point a frame
        const root = lash.root.clone().lerp(this.root || lash.root, back); trail.path.unshift({ p: this.shape(root, lash.link, this.age - back * dt)[trail.node], age: back * dt }); trail.path.length = Math.min(trail.path.length, TRAIL);
      }
      const shown = trail.path.length > 3; trail.glow.mesh.visible = trail.core.mesh.visible = shown; if (!shown) continue;
      const line = trail.path.map((q) => q.p), n = line.length, fresh = 1 - trail.path[0].age / 0.24, thin = (x) => Math.max(0, 1 - (x * TRAIL) / (n - 1)) ** 1.3 * Math.min(1, x * TRAIL * 0.12 + 0.3);
      trail.glow.lay(line, camera, (x) => 0.042 * thin(x), "#ff8a1f", 0.5 * fresh * trail.strength); trail.core.lay(line, camera, (x) => 0.0105 * thin(x), "#fff3d6", 0.95 * fresh * trail.strength);
    }
  }

  // Splinters fly off where it goes through a screen. at: points along the tear
  burst(at) {
    for (const p of at) { const bit = this.flying.reduce((a, b) => (a.age > b.age ? a : b)); bit.p.copy(p); bit.v.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.3) * 0.7, 0.1 + Math.random() * 0.35); bit.turn.set(Math.random() * 6, Math.random() * 6, 0); bit.size = 0.005 + Math.random() * 0.011; bit.age = 0; bit.red = Math.random() < 0.35; }
  }

  splinter(dt) {
    this.bits.visible = this.flying.some((bit) => bit.age < 0.95); if (!this.bits.visible) return;
    const m = new THREE.Matrix4(), teal = new THREE.Color("#5ff0d2"), red = new THREE.Color("#ffa63d");
    this.flying.forEach((bit, i) => {
      bit.age += dt; bit.v.y -= 2.4 * dt; bit.v.multiplyScalar(Math.exp(-dt * 0.8)); bit.p.addScaledVector(bit.v, dt); bit.turn.x += dt * 7; bit.turn.y += dt * 5;
      const k = Math.max(0, Math.min(1, 1 - bit.age / 0.95)); this.bits.setMatrixAt(i, m.compose(bit.p, new THREE.Quaternion().setFromEuler(bit.turn), new V3(bit.size, bit.size * 0.7, 0.0015).multiplyScalar(k))); this.bits.setColorAt(i, bit.red ? red : teal);
    });
    this.bits.instanceMatrix.needsUpdate = true; if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true;
  }
}
