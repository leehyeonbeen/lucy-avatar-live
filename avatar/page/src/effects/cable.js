// The cable between the deck on her belt and her neck. It hangs in a loose bow before her and lies on her body.
// It is only seen once she has pulled it out and plugged it in, and runs back into the deck when she is done.
import * as THREE from "three";
import { Sparks } from "./sparks.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion, COUNT = 40, THICK = 0.0044, SAG = 0.035;

export class Cable {
  constructor(scene, body) {
    this.body = body; this.length = 0; this.seat = 0; this.lie = 0; this.carried = false; this.nodes = null; this.pop = 0; this.sparks = new Sparks(scene);
    if (!body.character.cable) return;
    const c = Object.assign(document.createElement("canvas"), { width: 8, height: 64 }), g = c.getContext("2d");
    g.fillStyle = "#8d8a94"; g.fillRect(0, 0, 8, 64); g.fillStyle = "#c9c6cc"; g.fillRect(2, 0, 3, 64); g.fillStyle = "#4a4552"; g.fillRect(0, 48, 8, 16);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.rotation = Math.PI / 2; map.repeat.set(1, 46);
    const outline = () => new THREE.MeshBasicMaterial({ color: "#241522", side: THREE.BackSide });
    this.wire = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map })); this.edge = new THREE.Mesh(new THREE.BufferGeometry(), outline());
    this.wire.frustumCulled = this.edge.frustumCulled = false;
    this.plug = new THREE.Group();
    for (const [radius, length, y, color] of [[0.0052, 0.016, 0.006, "#b9b3ba"], [0.0082, 0.022, 0.025, "#d3ced3"], [0.0066, 0.012, 0.042, "#8d8a94"]]) {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), new THREE.MeshBasicMaterial({ color })), line = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.0012, radius + 0.0012, length + 0.0024, 10), outline());
      core.position.y = line.position.y = y; this.plug.add(core, line);
    }
    this.socket = new THREE.Group(); // where it comes out of the deck
    for (const [radius, length, y, color, back] of [[0.0092, 0.012, 0.002, "#241522", 1], [0.008, 0.011, 0.002, "#6d6977"], [0.0074, 0.009, 0.01, "#241522", 1], [0.0062, 0.008, 0.01, "#b9b3ba"]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), new THREE.MeshBasicMaterial({ color, side: back ? THREE.BackSide : THREE.FrontSide })); m.position.y = y; this.socket.add(m); }
    for (const m of [this.wire, this.edge, this.plug, this.socket]) { m.visible = false; scene.add(m); }
  }

  place(bone, [x, y, z]) { return new V3(x, y, z).applyQuaternion(this.body.turnOf(bone)).add(this.body.bone(bone).getWorldPosition(new V3())); }

  // Pushes a point out of the deck, a box beside her hips, by its nearest side: the one to her middle, the top or the front.
  clearDeck(p, [low, high]) {
    const hips = this.body.bone("hips").getWorldPosition(new V3()), turn = this.body.bone("hips").getWorldQuaternion(new Quat()), q = p.clone().sub(hips).applyQuaternion(turn.clone().invert()), gap = 0.008;
    if (q.x < low[0] - gap || q.x > high[0] + gap || q.y < low[1] - gap || q.y > high[1] + gap || q.z < low[2] - gap || q.z > high[2] + gap) return;
    const ways = [[q.x - low[0] + gap, "x", low[0] - gap], [high[1] + gap - q.y, "y", high[1] + gap], [high[2] + gap - q.z, "z", high[2] + gap]].sort((a, b) => a[0] - b[0]);
    q[ways[0][1]] = ways[0][2]; p.copy(q.applyQuaternion(turn).add(hips));
  }

  // plugged: it is in her neck
  update(dt, time, pose, plugged) {
    const own = this.body.character.cable;
    if (!own) return;
    if (pose.plug === "hand") { if (!this.carried && this.length < 0.05) { this.nodes = null; this.seat = this.lie = 0; } this.carried = true; }
    else if (this.carried) { this.carried = false; if (plugged) this.pop = 0.07; }
    const out = this.carried || plugged;
    this.length += ((out ? 1 : 0) - this.length) * (1 - Math.exp(-dt * (out ? 7 : 4.5))); this.seat += ((plugged && !this.carried ? 1 : 0) - this.seat) * (1 - Math.exp(-dt * 22));
    const shown = this.length > 0.04;
    for (const m of [this.wire, this.edge, this.plug, this.socket]) m.visible = shown;
    if (shown) this.draw(dt, own, out); else this.nodes = null;
    if (this.pop > 0 && (this.pop -= dt) <= 0) this.sparks.burst(this.plug.position);
    this.sparks.update(dt);
  }

  draw(dt, own, held) {
    const neck = this.body.bone("neck"), turn = neck.getWorldQuaternion(new Quat());
    const finger = (name) => this.body.bone("right" + name)?.getWorldPosition(new V3());
    let tip = new V3(...own.port).applyQuaternion(turn).add(neck.getWorldPosition(new V3())), out = new V3(...own.out).normalize().applyQuaternion(turn);
    if (this.seat < 0.999 && held) {
      const hand = (finger("IndexIntermediate") || tip.clone()).lerp(finger("ThumbDistal") || tip, 0.5), away = hand.clone().sub(finger("LowerArm")).negate().normalize().lerp(new V3(0, -0.5, 0.2), 0.4).normalize();
      tip.lerpVectors(hand, tip, this.seat); out.lerpVectors(away, out, this.seat).normalize();
    }
    const hips = this.body.bone("hips"), hold = hips.getWorldQuaternion(new Quat()), deck = new V3(...own.deck).applyQuaternion(hold).add(hips.getWorldPosition(new V3())), leave = new V3(...own.leave).normalize().applyQuaternion(hold); // fixed to the bone, as the deck is
    this.socket.position.copy(deck); this.socket.quaternion.setFromUnitVectors(new V3(0, 1, 0), leave);
    const last = COUNT - 1, end = tip.clone().addScaledVector(out, 0.046), start = deck.clone().addScaledVector(leave, 0.03);
    this.lie += ((this.seat > 0.5 ? 1 : 0) - this.lie) * (1 - Math.exp(-dt * 6));
    // Where it wants to be: hanging between the deck and her hand, or in a loose bow along her body once it is in. A rope worked
    // out link by link trembles here, since her body pushes it away while its length pulls it back.
    const line = (points) => new THREE.CatmullRomCurve3(points, false, "centripetal").getSpacedPoints(last), far = deck.distanceTo(end);
    const free = line([deck, start, ...[0.3, 0.55, 0.8].map((t) => start.clone().lerp(end, t).add(new V3(0, -Math.sin(Math.PI * t) * Math.min(0.13, far * 0.35), 0.03 * Math.sin(Math.PI * t)))), end]);
    const worn = line([deck, start, ...own.route.map(([bone, ...at]) => this.place(bone, at)), tip.clone().addScaledVector(out, 0.075), end]);
    let goal = free.map((p, n) => { const t = n / last, q = worn[n]; q.y -= SAG * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2; return p.lerp(q, this.lie); });
    for (let n = 3; n < last - 2; n++) { const push = this.body.escape(goal[n], 0.012, n > COUNT * 0.55 ? "right" : "left", true); if (push) goal[n].add(push); if (own.box) this.clearDeck(goal[n], own.box); }
    for (let k = 0; k < 6; k++) goal = goal.map((p, n) => (n < 2 || n > last - 2 ? p : p.clone().multiplyScalar(2).add(goal[n - 1]).add(goal[n + 1]).multiplyScalar(0.25)));
    if (!held) { const way = new THREE.CatmullRomCurve3(goal); goal = goal.map((_, n) => way.getPoint((n / last) * this.length)); } // it runs back into the deck
    this.nodes ||= goal.map((p) => ({ p: p.clone(), v: new V3() }));
    const nodes = this.nodes, steps = 4, h = Math.min(dt, 0.034) / steps, w = 2 * Math.PI * 3;
    nodes.forEach((n, k) => {
      for (let s = 0; s < steps; s++) { n.v.addScaledVector(goal[k].clone().sub(n.p), w * w * h).multiplyScalar(1 / (1 + 2 * 0.72 * w * h)); n.p.addScaledVector(n.v, h); }
      const ends = Math.min(1, Math.min(k, held ? last - k : last) / 6); n.p.lerp(goal[k], 1 - ends * ends * (3 - 2 * ends)); // its two ends are held
    });
    const curve = new THREE.CatmullRomCurve3(nodes.filter((_, i) => i % 2 === 0 || i === last).map((n) => n.p.clone()), false, "centripetal");
    for (const [mesh, radius] of [[this.wire, THICK], [this.edge, THICK + 0.0012]]) { mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve, 84, radius, 7); }
    if (!held) { tip = nodes[last].p.clone(); out = nodes[last - 1].p.clone().sub(tip).normalize(); tip.addScaledVector(out, -0.046); } // let go of, it follows the rope home
    this.plug.position.copy(tip); this.plug.quaternion.setFromUnitVectors(new V3(0, 1, 0), out); this.plug.scale.setScalar(Math.min(1, this.length * 4));
  }
}
