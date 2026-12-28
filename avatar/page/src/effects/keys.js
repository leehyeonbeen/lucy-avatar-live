// A keyboard of light under her fingers while she types: it slopes up away from her, and the keys she strikes light up.
import * as THREE from "three";

const V3 = THREE.Vector3, Quat = THREE.Quaternion;
// Metres; how steep it is, radians: it lies as her fingers do; steeper, it would stand before her like a screen. It is put under her
// finger tips, wherever they are: UNDER them by this much, with its middle BEFORE them by this much, towards her.
const WIDE = 0.34, DEEP = 0.15, SLOPE = 0.3, UNDER = 0.009, BEFORE = 0.012, TIP = 0.9; // TIP: the last part of a finger, in lengths of the part before it 
const ROWS = [13, 12, 11, 10], BEAT = 1 / 11; // keys in each row, the lowest row with its long key apart; seconds between two strokes
const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Keys {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.level = 0; this.drawn = -1; this.scheme = ""; this.at = null;
    this.canvas = Object.assign(document.createElement("canvas"), { width: 660, height: 210 }); this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, DEEP), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.mesh.visible = false; this.mesh.renderOrder = 11; scene.add(this.mesh);
  }

  // The keys in their rows, and the ones struck at this beat bright.
  draw(beat, c) {
    const g = this.canvas.getContext("2d"), w = 660, h = 210, gap = 6, tall = (h - 16 - gap * 4) / 5, struck = [0, 1, 2].map((k) => Math.floor(noise(beat * 2 + k * 7.3) * 46));
    g.clearRect(0, 0, w, h); g.globalAlpha = 0.22; g.fillStyle = c.deep; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 14); g.fill(); g.globalAlpha = 0.85; g.strokeStyle = c.main; g.lineWidth = 3; g.stroke();
    let n = 0;
    const key = (x, y, wide, lit) => { g.beginPath(); g.roundRect(x, y, wide, tall, 5); g.globalAlpha = lit ? 0.95 : 0.3; g.fillStyle = lit ? c.hot : c.main; g.fill(); g.globalAlpha = lit ? 1 : 0.9; g.strokeStyle = lit ? c.hot : c.soft; g.lineWidth = 3; g.stroke(); };
    ROWS.forEach((count, row) => { const wide = (w - 16 - gap * (count - 1)) / count; for (let k = 0; k < count; k++) key(8 + k * (wide + gap), 8 + row * (tall + gap), wide, struck.includes(n++)); });
    const y = 8 + 4 * (tall + gap), side = (w - 16 - gap * 6 - 250) / 6; // the lowest row: three keys, the long one, three keys
    for (let k = 0; k < 7; k++) key(8 + (k < 3 ? k : k - 1) * (side + gap) + (k > 3 ? 250 + gap : 0), y, k === 3 ? 250 : side, k === 3 && noise(beat * 3.1) > 0.8);
    g.globalAlpha = 1; this.map.needsUpdate = true;
  }

  // For her copy of light, which has a body of its own: `copy` tells whether it is there, its colours, and where that body stands
  // (a matrix); its bones are asked as if it stood in the middle.
  update(dt, time, pose, camera, copy) {
    if (copy && !copy.on) { this.level = 0; this.mesh.visible = false; return; } // gone with it at once
    const typing = !!(pose.left?.typing || pose.right?.typing), on = copy ? copy.on && typing : !!pose.holo && !pose.deep && typing;
    this.level += ((on ? 1 : 0) - this.level) * (1 - Math.exp(-dt * (on ? 6 : 9))); this.mesh.visible = this.level > 0.02;
    if (!this.mesh.visible) return;
    const c = copy ? copy.colours : this.screens.colours, beat = Math.floor(time / BEAT);
    if (beat !== this.drawn || this.scheme !== c.main) { this.draw(beat, c); this.drawn = beat; this.scheme = c.main; }
    const turn = this.body.turnOf("chest"), ahead = new V3(0, 0, 1).applyQuaternion(turn).setY(0).normalize(), facing = new Quat().setFromUnitVectors(new V3(0, 0, 1), ahead); // it does not lean as she does
    const up = new V3(0, 1, 0), along = ahead.clone().multiplyScalar(Math.cos(SLOPE)).addScaledVector(up, Math.sin(SLOPE)), off = up.clone().multiplyScalar(Math.cos(SLOPE)).addScaledVector(ahead, -Math.sin(SLOPE)), across = new V3().crossVectors(up, ahead);
    const place = (name) => this.body.bone(name).getWorldPosition(new V3()), tips = new V3(); let count = 0;
    for (const side of ["left", "right"]) if (pose[side]?.typing) for (const finger of ["Index", "Middle", "Ring"]) { const last = place(side + finger + "Distal"); tips.add(last.clone().add(last.clone().sub(place(side + finger + "Intermediate")).multiplyScalar(TIP))); count++; }
    if (count) {
      const goal = tips.multiplyScalar(1 / count).addScaledVector(off, -UNDER).addScaledVector(along, -BEFORE), chest = place("chest");
      goal.addScaledVector(across, chest.clone().sub(goal).dot(across)); // in the middle before her, also when one hand is elsewhere
      this.at = this.at && this.level > 0.1 ? this.at.lerp(goal, 1 - Math.exp(-dt * 5)) : goal; // her fingers go up and down; it stays
    }
    if (!this.at) { this.mesh.visible = false; return; }
    this.mesh.position.copy(this.at);
    this.mesh.quaternion.copy(facing).multiply(new Quat().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2 - SLOPE)); // flat, its far edge raised
    this.mesh.scale.setScalar(0.7 + 0.3 * this.level);
    if (copy) { const turned = new Quat(), size = new V3(); copy.matrix.decompose(new V3(), turned, size); this.mesh.position.applyMatrix4(copy.matrix); this.mesh.quaternion.premultiply(turned); this.mesh.scale.multiplyScalar(size.x); } this.mesh.material.opacity = this.level * (0.92 + 0.08 * Math.sin(time * 23));
  }
}
