// A watch of light around her left wrist that shows what time it is, while she points at it.
import * as THREE from "three";

const V3 = THREE.Vector3;

export class Watch {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.shown = "";
    this.canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 112 }); this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    const mesh = (shape, more, order) => { const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...more })); m.visible = false; m.renderOrder = order; scene.add(m); return m; };
    this.rings = [[0.036, 0.0035], [0.0385, 0.0011]].map(([r, tall], i) => mesh(new THREE.CylinderGeometry(r, r, tall, 40, 1, true), { color: i ? "#fff3d6" : "#ffb03a", depthWrite: false }, 12));
    this.face = mesh(new THREE.PlaneGeometry(0.094, 0.041), { map: this.map }, 15);
  }

  draw(text) {
    const g = this.canvas.getContext("2d"); g.clearRect(0, 0, 256, 112); g.fillStyle = "rgba(40,22,2,.78)"; g.beginPath(); g.roundRect(4, 4, 248, 104, 16); g.fill(); g.lineWidth = 4; g.strokeStyle = "#ffb03a"; g.stroke();
    g.font = "bold 74px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd98a"; g.fillText(text, 128, 60); this.map.needsUpdate = true;
  }

  // pose.watch: it is on
  update(dt, time, pose, camera) {
    this.level += ((pose.watch ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 7)); const on = this.level > 0.03; for (const m of [...this.rings, this.face]) m.visible = on; if (!on) return;
    const now = new Date(), text = `${String(now.getHours()).padStart(2, "0")}${Math.sin(time * 6.28) > -0.6 ? ":" : " "}${String(now.getMinutes()).padStart(2, "0")}`; if (text !== this.shown) this.draw(this.shown = text);
    const { at, along } = this.body.wrist(); this.rings.forEach((m, i) => { m.position.copy(at).addScaledVector(along, i ? 0.006 : 0); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), along); m.material.opacity = this.level * (i ? 0.75 : 0.9); });
    this.face.position.copy(at).add(new V3(0.012, 0.085, 0.09)); // over her wrist, before the hand that points at it this.face.quaternion.copy(camera.quaternion); this.face.scale.setScalar(0.6 + 0.4 * this.level); this.face.material.opacity = this.level;
  }
}
