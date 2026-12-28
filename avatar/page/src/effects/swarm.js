// Small windows she sends out when work goes to subagents. Each flies from her hand to its place around her and works there by itself.
import * as THREE from "three";

const WIDE = 0.19, TALL = 0.112, BEND = 0.15; // size of a window and the radius it is bent to, in metres
const PLACES = [[-46, 0.47, 0.35], [43, 0.5, 0.35], [-60, 0.2, 0.34], [57, 0.18, 0.34], [-37, -0.11, 0.38], [39, -0.15, 0.38]]; // degrees to the viewer's right, up from the chest, distance

export class Swarm {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.sent = 0; this.fade = 0;
    const shape = new THREE.PlaneGeometry(WIDE, TALL, 20, 1), p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) / BEND; p.setXYZ(i, Math.sin(a) * BEND, p.getY(i), (Math.cos(a) - 1) * BEND + 0.02); } // bent round her
    this.cards = PLACES.map((place, i) => {
      const c = Object.assign(document.createElement("canvas"), { width: 220, height: 130 }), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      mesh.renderOrder = 12; mesh.visible = false; scene.add(mesh);
      return { mesh, map, g: c.getContext("2d"), place, t: -1, from: new THREE.Vector3(), drawn: 0, i };
    });
  }

  draw({ g, t, i }, time, c) {
    const part = Math.min(1, Math.max(0, (t - 0.6) / (5 + i * 1.3))), done = part >= 1;
    g.clearRect(0, 0, 220, 130); g.globalAlpha = 0.72; g.fillStyle = c.deep; g.fillRect(0, 0, 220, 130); g.globalAlpha = 1; g.strokeStyle = c.main; g.lineWidth = 5; g.strokeRect(2.5, 2.5, 215, 125);
    g.fillStyle = c.main; g.fillRect(0, 0, 220, 32); g.fillStyle = c.deep; g.font = "800 22px Menlo, monospace"; g.textBaseline = "middle"; g.fillText("AGENT 0" + (i + 1), 12, 17);
    g.fillStyle = c.hot; g.font = "700 22px Menlo, monospace"; g.fillText(done ? "DONE" : ["search", "read", "test", "check"][Math.floor(time * 0.8 + i) % 4] + ".".repeat(Math.floor(time * 3) % 4), 14, 60);
    for (let k = 0; k < 12; k++) { g.globalAlpha = k / 12 < part ? 1 : 0.25; g.fillStyle = c.main; g.fillRect(14 + k * 16, 88, 12, 24); }
  }

  update(dt, time, pose) {
    const n = pose.send || 0;
    if (n && !this.sent) this.fade = 1;
    while (n > this.sent && this.sent < this.cards.length) { // the pose says how many are out by now
      const card = this.cards[this.sent++]; card.t = 0;
      const side = card.place[0] < 0 ? "right" : "left"; (this.body.bone(side + "MiddleProximal") || this.body.bone(side + "Hand")).getWorldPosition(card.from);
    }
    if (!n && this.sent) { this.fade -= dt * 2.2; if (this.fade <= 0) { this.sent = 0; for (const card of this.cards) { card.t = -1; card.mesh.visible = false; } } } else if (n) this.fade = 1;
    const chest = this.body.bone("chest").getWorldPosition(new THREE.Vector3());
    for (const card of this.cards) {
      if (card.t < 0) continue;
      card.t += dt;
      const [degrees, up, far] = card.place, a = ((degrees + Math.sin(time * 0.5 + card.i) * 4) * Math.PI) / 180, to = new THREE.Vector3(chest.x + Math.sin(a) * far, chest.y + up + Math.sin(time * 1.1 + card.i * 2) * 0.012, Math.cos(a) * far);
      const k = Math.min(1, card.t / 0.75), ease = 1 - (1 - k) ** 3, at = card.from.clone().lerp(to, ease); at.z += Math.sin(Math.PI * ease) * 0.12;
      card.mesh.visible = true; card.mesh.position.copy(at); card.mesh.rotation.set(-0.12 - card.place[1] * 0.5, a * 0.6 + (1 - ease) * 5, 0, "YXZ"); card.mesh.scale.setScalar(0.25 + 0.75 * ease);
      card.mesh.material.opacity = Math.max(0, this.fade) * 0.95;
      if (time - card.drawn > 0.12 || time < card.drawn) { this.draw(card, time, this.screens.colours); card.map.needsUpdate = true; card.drawn = time; }
    }
  }
}
