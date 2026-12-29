// A keyboard of light under her fingers while she types: it slopes up away from her, and a key lights up when a finger over it goes down.
import * as THREE from "three";
import { canvas, position, gain } from "../shared.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion;
// Metres; how steep it is, radians: it lies as her fingers do; steeper, it would stand before her like a screen. It is put under her
// finger tips, wherever they are: UNDER them by this much, with its middle BEFORE them by this much, towards her.
const WIDE = 0.34, DEEP = 0.15, SLOPE = 0.3, UNDER = 0.009, BEFORE = 0.012, TIP = 0.9; // TIP: the last part of a finger, in lengths of the part before it 
const ROWS = [13, 12, 11, 10]; // keys in each row, the lowest row with its long key apart
const FINGERS = ["Index", "Middle", "Ring", "Little"], DOWN = 0.55, NEAR = 0.03; // a finger strikes when it is so far down (0 to 1) and its tip within so many metres of the keys
const WIDTH = 660, HEIGHT = 210, GAP = 6, TALL = (HEIGHT - 16 - GAP * 4) / 5; // of the picture, in points
const KEYS = ROWS.flatMap((count, row) => { const wide = (WIDTH - 16 - GAP * (count - 1)) / count; return [...Array(count).keys()].map((k) => [8 + k * (wide + GAP), 8 + row * (TALL + GAP), wide]); });
{ const y = 8 + 4 * (TALL + GAP), side = (WIDTH - 16 - GAP * 6 - 250) / 6; for (let k = 0; k < 7; k++) KEYS.push([8 + (k < 3 ? k : k - 1) * (side + GAP) + (k > 3 ? 250 + GAP : 0), y, k === 3 ? 250 : side]); } // the lowest row: three keys, the long one, three keys

export class Keys {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.drawn = ""; this.struck = []; this.at = null;
    this.canvas = canvas(WIDTH, HEIGHT); this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, DEEP), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.mesh.visible = false; this.mesh.renderOrder = 11; scene.add(this.mesh);
  }

  // The keys in their rows, and the ones that are struck bright.
  draw(c) {
    const g = this.canvas.getContext("2d");
    g.clearRect(0, 0, WIDTH, HEIGHT); g.globalAlpha = 0.22; g.fillStyle = c.deep; g.beginPath(); g.roundRect(1, 1, WIDTH - 2, HEIGHT - 2, 14); g.fill(); g.globalAlpha = 0.85; g.strokeStyle = c.main; g.lineWidth = 3; g.stroke();
    KEYS.forEach(([x, y, wide], n) => { const lit = this.struck.includes(n); g.beginPath(); g.roundRect(x, y, wide, TALL, 5); g.globalAlpha = lit ? 0.95 : 0.3; g.fillStyle = lit ? c.hot : c.main; g.fill(); g.globalAlpha = lit ? 1 : 0.9; g.strokeStyle = lit ? c.hot : c.soft; g.lineWidth = 3; g.stroke(); });
    g.globalAlpha = 1; this.map.needsUpdate = true;
  }

  // For her copy of light, which has a body of its own: `copy` tells whether it is there, its colours, and where that body stands
  // (a matrix); its bones are asked as if it stood in the middle.
  update(dt, time, pose, camera, copy) {
    if (copy && !copy.on) { this.level = 0; this.mesh.visible = false; return; } // gone with it at once
    const typing = !!(pose.left?.typing || pose.right?.typing), on = copy ? copy.on && typing : !!pose.holo && !pose.deep && typing;
    this.level += ((on ? 1 : 0) - this.level) * gain(dt, on ? 6 : 9); this.mesh.visible = this.level > 0.02;
    if (!this.mesh.visible) return;
    const c = copy ? copy.colours : this.screens.colours;
    const turn = this.body.turnOf("chest"), ahead = new V3(0, 0, 1).applyQuaternion(turn).setY(0).normalize(), lies = new Quat().setFromUnitVectors(new V3(0, 0, 1), ahead); // it does not lean as she does
    const up = new V3(0, 1, 0), along = ahead.clone().multiplyScalar(Math.cos(SLOPE)).addScaledVector(up, Math.sin(SLOPE)), off = up.clone().multiplyScalar(Math.cos(SLOPE)).addScaledVector(ahead, -Math.sin(SLOPE)), across = new V3().crossVectors(up, ahead);
    const place = (name) => position(this.body.bone(name)), tips = new V3(), over = []; let count = 0;
    for (const side of ["left", "right"]) if (pose[side]?.typing) FINGERS.forEach((finger, i) => { const last = place(side + finger + "Distal"), tip = last.clone().add(last.clone().sub(place(side + finger + "Intermediate")).multiplyScalar(TIP)); if (i < 3) { tips.add(tip); count++; } if (this.body.hands[side].strokes?.[i] > DOWN) over.push(tip); });
    if (count) {
      const goal = tips.multiplyScalar(1 / count).addScaledVector(off, -UNDER).addScaledVector(along, -BEFORE), chest = place("chest");
      goal.addScaledVector(across, chest.clone().sub(goal).dot(across)); // in the middle before her, also when one hand is elsewhere
      this.at = this.at && this.level > 0.1 ? this.at.lerp(goal, gain(dt, 5)) : goal; // her fingers go up and down; it stays
    }
    if (!this.at) { this.mesh.visible = false; return; }
    const size = 0.7 + 0.3 * this.level; this.struck = [];
    for (const tip of over) {
      const way = tip.sub(this.at), x = (way.dot(across) / WIDE / size + 0.5) * WIDTH, y = (0.5 - way.dot(along) / DEEP / size) * HEIGHT; if (Math.abs(way.dot(off)) > NEAR) continue;
      const n = KEYS.findIndex((k) => x >= k[0] - GAP / 2 && x < k[0] + k[2] + GAP / 2 && y >= k[1] - GAP / 2 && y < k[1] + TALL + GAP / 2); if (n >= 0) this.struck.push(n);
    }
    const now = this.struck.join() + c.main; if (now !== this.drawn) { this.draw(c); this.drawn = now; }
    this.mesh.position.copy(this.at);
    this.mesh.quaternion.copy(lies).multiply(new Quat().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2 - SLOPE)); // flat, its far edge raised
    this.mesh.scale.setScalar(size);
    if (copy) { const turned = new Quat(), large = new V3(); copy.matrix.decompose(new V3(), turned, large); this.mesh.position.applyMatrix4(copy.matrix); this.mesh.quaternion.premultiply(turned); this.mesh.scale.multiplyScalar(large.x); } this.mesh.material.opacity = this.level * (0.92 + 0.08 * Math.sin(time * 23));
  }
}
