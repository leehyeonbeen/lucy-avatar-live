// A window she is done with: she takes one of her screens out of the air, crumples it up between her hands and throws it away over
// her shoulder. A new one opens where it hung.
import * as THREE from "three";

const V3 = THREE.Vector3, W = 256, H = 180, BALL = 0.034, TAKEN = "log", HELD = 0.135; // which screen, and how wide it is in her hands

export class Toss {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.round = 0; this.age = 9; this.at = new V3(); this.v = new V3();
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
    g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.fillRect(0, 0, W, 26); g.lineWidth = 4; g.strokeStyle = "#fff"; g.strokeRect(2, 2, W - 4, H - 4); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(255,255,255,${0.55 + 0.4 * (i % 2)})`; g.fillRect(16 + (i % 3) * 14, 42 + i * 19, 90 + ((i * 53) % 100), 8); }
    const map = this.plain = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; // only if that screen is not there
    const mesh = (shape, more) => { const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, ...more })); m.visible = false; m.renderOrder = 12; scene.add(m); return m; };
    this.sheet = mesh(new THREE.PlaneGeometry(1, 1), { map, depthWrite: false });
    // A ball of folds: bent out of shape, every side a little lighter or darker.
    const ball = new THREE.IcosahedronGeometry(1, 2), p = ball.attributes.position, colour = []; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = 0.86 + 0.17 * Math.sin(v.x * 9 + v.y * 5) * Math.sin(v.y * 8 - v.z * 7); p.setXYZ(i, v.x * k, v.y * k, v.z * k); if (i % 3 === 0) { const shade = 0.45 + ((Math.sin(i * 12.9) * 43758.5) % 1 + 1) % 1 * 0.55; for (let n = 0; n < 3; n++) colour.push(shade, shade, shade); } } ball.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
    this.ball = mesh(ball, { vertexColors: true, side: THREE.FrontSide }); this.rim = mesh(ball, { color: "#0b2f2a", side: THREE.BackSide }); this.rim.renderOrder = 11;
  }

  // pose.toss: 1 held in both hands, 2 crumpled up and in her right hand, 3 thrown
  update(dt, time, pose) {
    const spot = (name) => this.body.bone(name).getWorldPosition(new V3()), hands = ["left", "right"].map((s) => spot(s + "MiddleProximal"));
    this.level += ((pose.toss === 1 || pose.toss === 2 ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 9)); this.round += ((pose.toss >= 2 ? 1 : 0) - this.round) * (1 - Math.exp(-dt * (pose.toss ? 7 : 20)));
    if (pose.toss === 3 && !this.thrown) { this.age = 0; this.v.set(-0.16, 1.25, -1.15); } this.thrown = pose.toss === 3; this.age += dt;
    if (pose.toss && !this.held) { this.from = this.screens.take(TAKEN); this.since = 0; this.sheet.material.map = this.from?.texture || this.plain; } // its own picture goes with it
    if (!pose.toss && this.held) this.screens.give(TAKEN, 0.45);
    this.held = !!pose.toss; this.since += dt;
    const colour = this.screens.colours.main, flies = this.age < 0.85, there = this.level > 0.04 || flies, from = this.from, k = from ? Math.min(1, this.since / 0.4) ** 2 * (3 - 2 * Math.min(1, this.since / 0.4)) : 1;
    if (!flies) { const both = hands[0].clone().add(hands[1]).multiplyScalar(0.5), hand = this.body.bone("rightHand"), own = new V3(...this.body.bottle.palm).applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion())).add(hand.getWorldPosition(new V3())), near = 1 - Math.min(1, Math.max(0, (hands[0].distanceTo(hands[1]) - 0.1) / 0.09)); this.at.copy(both.add(new V3(0, 0.03, 0.035)).lerp(own, pose.toss === 2 ? 1 - near : 0)); if (from) this.at.lerpVectors(from.middle, this.at, k); }
    else { this.v.y -= dt * 3.4; this.at.addScaledVector(this.v, dt); }
    const fade = flies ? Math.max(0, 1 - (this.age / 0.85) ** 3) : from ? 1 : Math.min(1, this.level * 1.3), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0.08 * Math.sin(time * 1.3)));
    this.sheet.visible = there && !flies && this.round < 0.9 && (!!from || this.level > 0.04); this.ball.visible = this.rim.visible = there && this.round > 0.12;
    // From the size and the place it hung at to the size of a sheet in her hands, and then smaller as it is crumpled up.
    const wide = from ? from.wide + (HELD - from.wide) * k : 0.17, high = from ? from.high + (HELD * (from.high / from.wide) - from.high) * k : 0.12;
    this.sheet.position.copy(this.at); this.sheet.quaternion.copy(from ? from.turn.clone().slerp(flat, k) : flat); this.sheet.scale.set((from ? -1 : 1) * wide * (1 - 0.72 * this.round), high * (1 - 0.66 * this.round), 1); // a screen is written for her, so the viewer sees it the wrong way round
    this.sheet.material.opacity = (from ? from.clear + (1 - from.clear) * k : 1) * fade * (1 - this.round); this.sheet.material.color.set(from ? "#ffffff" : colour);
    for (const m of [this.ball, this.rim]) { m.position.copy(this.at); m.scale.setScalar(BALL * (1.5 - 0.5 * this.round) * Math.min(1, this.round * 1.4) * (m === this.rim ? 1.09 : 1)); m.rotation.set(time * (flies ? 9 : 0.4), time * (flies ? 6 : 0.3), 0); m.material.opacity = fade * Math.min(1, this.round * 1.6); } this.ball.material.color.set(colour);
  }
}
