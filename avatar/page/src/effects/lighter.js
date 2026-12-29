// A steel lighter in her hand: its lid snaps open and shut, and it burns when she strikes it.
import * as THREE from "three";
import { canvas, position, gain } from "../shared.js";

const V3 = THREE.Vector3;

export class Lighter {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.open = 0; this.burn = 0; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    // Brushed steel: light from above, a bright stripe along it, and a dark edge around each part so that it reads as one solid thing.
    const c = canvas(64, 128), g = c.getContext("2d"), shade = g.createLinearGradient(0, 0, 64, 128); for (const [at, colour] of [[0, "#f4f7fb"], [0.3, "#aeb6c4"], [0.48, "#e9edf3"], [0.56, "#8b93a3"], [1, "#59606f"]]) shade.addColorStop(at, colour);
    g.fillStyle = shade; g.fillRect(0, 0, 64, 128); g.globalAlpha = 0.12; g.fillStyle = "#000"; for (let y = 0; y < 128; y += 3) g.fillRect(0, y, 64, 1);
    const steel = new THREE.CanvasTexture(c); steel.colorSpace = THREE.SRGBColorSpace;
    const box = (w, h, d, y, to = this.group, color = null) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial(color ? { color } : { map: steel, toneMapped: false })); m.position.y = y; to.add(m);
      if (!color) { const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.0022, h + 0.0022, d + 0.0022), new THREE.MeshBasicMaterial({ color: "#1b1d24", side: THREE.BackSide })); m.add(edge); }
      return m;
    };
    box(0.038, 0.038, 0.013, 0); box(0.022, 0.013, 0.009, 0.0255, this.group, "#3d4350"); this.wheel = box(0.007, 0.007, 0.01, 0.028, this.group, "#c9a23a"); this.wheel.position.x = 0.012; this.fly = 1; this.spin = 0; // case, chimney, wheel
    this.lid = new THREE.Group(); this.lid.position.set(-0.019, 0.02, 0); this.group.add(this.lid); box(0.038, 0.019, 0.013, 0.0095, this.lid).position.x = 0.019; // hinged at one edge
    // The flame: a tongue that is blue at the wick, yellow in its body and thin and orange at its tip, a glow around it, and sparks when the wheel is struck.
    const f = canvas(64, 160), q = f.getContext("2d"), tongue = q.createLinearGradient(0, 160, 0, 0); for (const [at, colour] of [[0, "rgba(90,150,255,0.95)"], [0.16, "rgba(255,246,214,1)"], [0.5, "rgba(255,206,92,0.95)"], [0.82, "rgba(255,138,40,0.7)"], [1, "rgba(255,110,30,0)"]]) tongue.addColorStop(at, colour);
    q.fillStyle = tongue; q.beginPath(); q.moveTo(32, 160); q.bezierCurveTo(4, 150, 2, 104, 20, 62); q.bezierCurveTo(27, 40, 30, 20, 32, 0); q.bezierCurveTo(34, 20, 37, 40, 44, 62); q.bezierCurveTo(62, 104, 60, 150, 32, 160); q.fill();
    const h = canvas(64, 64), r = h.getContext("2d"), round = r.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, "rgba(255,190,90,0.75)"); round.addColorStop(1, "rgba(255,150,50,0)"); r.fillStyle = round; r.fillRect(0, 0, 64, 64);
    const sprite = (map, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(map), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.renderOrder = order; scene.add(s); s.visible = false; return s; };
    this.glow = sprite(h, 11); [this.flame, this.lick, this.inner] = [12, 12, 13].map((order) => { const s = sprite(f, order); s.center.set(0.5, 0); return s; }); // a body, a tongue that licks up beside it, and a core
    this.sparks = Array.from({ length: 7 }, () => ({ s: sprite(h, 13), v: new V3(), life: 0 })); this.lean = 0; this.last = new V3(); this.lidSpeed = 0;
  }

  // pose.lighter: the hand that has it; pose.lid: it is open; pose.flame: it burns; pose.fling: she throws it up
  update(dt, time, pose) {
    if (pose.lighter) this.side = pose.lighter;
    this.level += ((pose.lighter ? 1 : 0) - this.level) * gain(dt, 9); this.group.visible = this.level > 0.04;
    if (!this.group.visible && !this.flame.visible && this.fly === 1 && !this.open) return; // away already
    if (!this.group.visible) { this.open = this.burn = this.lidSpeed = 0; this.fly = 1; for (const s of [this.flame, this.lick, this.inner, this.glow, ...this.sparks.map((one) => one.s)]) s.visible = false; return; }
    // The lid is thrown open by a spring: it swings a little past and comes back.
    const want = pose.lid ? 1 : 0; for (let steps = Math.ceil(dt / 0.008), n = 0; n < steps; n++) { const step = dt / steps; this.lidSpeed += ((want - this.open) * 900 - this.lidSpeed * 34) * step; this.open = Math.max(-0.02, Math.min(1.12, this.open + this.lidSpeed * step)); if (this.open <= -0.02 || this.open >= 1.12) this.lidSpeed *= -0.3; } // in small steps: at 20 pictures a second the spring never came to rest
    const lit = pose.flame && this.open > 0.7; if (lit && !this.was) for (const one of this.sparks) { one.life = 0.12 + Math.random() * 0.16; one.v.set((Math.random() - 0.5) * 0.7, 0.25 + Math.random() * 0.6, (Math.random() - 0.3) * 0.5); one.s.position.copy(this.group.position).add(new V3(0, 0.03, 0)); } // the wheel is struck
    if (lit && !this.was) this.spin = 40; this.spin *= Math.exp(-dt * 9); this.wheel.rotation.z -= this.spin * dt; // her thumb turns the wheel
    this.was = lit; this.burn += ((lit ? 1 : 0) - this.burn) * gain(dt, lit ? 16 : 30); this.lid.rotation.z = 2.4 * this.open;
    // In her fist: it stands along her knuckles, its flat side to her palm, her fingers around it and its top out over her first finger.
    const spot = (name) => position(this.body.bone(this.side + name)), first = spot("IndexProximal"), little = spot("LittleProximal"), knuckles = first.clone().lerp(little, 0.5);
    const up = first.clone().sub(little).normalize(), along = knuckles.clone().sub(spot("Hand")); along.addScaledVector(up, -along.dot(up)).normalize();
    const palm = up.clone().cross(along); if (palm.dot(spot("MiddleDistal").sub(knuckles)) < 0) palm.negate();
    const grip = knuckles.clone().addScaledVector(palm, 0.02).addScaledVector(along, -0.008).addScaledVector(up, 0.016);
    const turned = this.side === "left" ? -1 : 1; this.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(palm).multiplyScalar(turned), up, palm.clone().multiplyScalar(turned))); // in her left hand it is turned round, so its wheel is at her thumb there too this.group.scale.setScalar(this.level);
    // Thrown: a little way up out of her hand, once end over end, and back into it.
    if (pose.fling && !this.flung) this.fly = 0; this.flung = !!pose.fling;
    if (this.fly < 1) { this.fly = Math.min(1, this.fly + dt / 0.5); const k = this.fly; grip.y += 0.15 * 4 * k * (1 - k); this.group.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), 2 * Math.PI * k * k * (3 - 2 * k))); }
    this.group.position.copy(grip);
    // It burns upwards whatever way she holds it, leans back when her hand moves, and is never still.
    const wick = grip.clone().addScaledVector(new V3(0, 1, 0).applyQuaternion(this.group.quaternion), 0.034 * this.level), speed = (grip.x - this.last.x) / Math.max(dt, 1e-3); this.last.copy(grip); this.lean += (Math.max(-0.9, Math.min(0.9, -speed * 2.2)) - this.lean) * gain(dt, 9);
    const k = this.burn, live = 1 + 0.16 * Math.sin(time * 23) + 0.1 * Math.sin(time * 37 + 1) + 0.07 * Math.sin(time * 61), sway = this.lean + 0.1 * Math.sin(time * 9) + 0.06 * Math.sin(time * 17);
    // A small flame. Its tongue is thinner and taller, sways against its body and comes and goes: so it is never the same shape twice.
    const lick = 0.5 + 0.5 * Math.sin(time * 13 + Math.sin(time * 5.3) * 2);
    for (const [s, wide, tall, clear, lean, stretch] of [[this.flame, 0.016, 0.04, 0.8, sway, live], [this.lick, 0.009, 0.05, 0.55 * lick, -sway * 1.4 + 0.25 * Math.sin(time * 21), 0.75 + 0.45 * lick], [this.inner, 0.008, 0.022, 0.95, sway * 0.6, live]]) {
      s.visible = k > 0.04; s.position.copy(wick); s.scale.set(wide * k * (1.1 - 0.1 * live), tall * k * stretch, 1); s.material.rotation = -lean * 0.5; s.material.opacity = clear * Math.min(1, k * 1.4);
    }
    this.glow.visible = k > 0.04; this.glow.position.copy(wick).add(new V3(0, 0.012, 0)); this.glow.scale.setScalar(0.06 * k * (0.9 + 0.1 * live)); this.glow.material.opacity = 0.32 * k;
    for (const one of this.sparks) { one.life -= dt; one.s.visible = one.life > 0; if (!one.s.visible) continue; one.v.y -= 2.5 * dt; one.s.position.addScaledVector(one.v, dt); one.s.scale.setScalar(0.007 * Math.min(1, one.life / 0.1)); }
  }

}
