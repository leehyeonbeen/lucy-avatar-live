// The error as a red window beside her, and the shot that breaks it to pieces.
import * as THREE from "three";
import { Sparks } from "./sparks.js";

const V3 = THREE.Vector3, W = 384, H = 200, WIDE = 0.2, HIGH = 0.104, AT = new V3(-0.225, 1.735, 0.26), COLUMNS = 7, ROWS = 4;

export class Target {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.age = 9; this.sparks = new Sparks(scene); this.sparks.arcs.scale.set(0.2, 0.2, 1);
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
    g.fillStyle = "rgba(60,4,12,.86)"; g.fillRect(0, 0, W, H); g.fillStyle = "#ff3347"; g.fillRect(0, 0, W, 40); g.strokeStyle = "#ff3347"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.font = "bold 25px ui-monospace, Menlo, monospace"; g.fillStyle = "#2a0208"; g.fillText("ERROR", 16, 29); g.fillText("×", W - 32, 29); g.font = "bold 58px ui-monospace, Menlo, monospace"; g.fillStyle = "#ff6a78"; g.textAlign = "center"; g.fillText("exit 1", W / 2, 116); g.fillStyle = "rgba(255,106,120,.6)"; for (let i = 0; i < 3; i++) g.fillRect(60, 142 + i * 15, 264 - i * 58, 6);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    // Cut into triangles on a crooked grid, each with its own way to fly.
    const spot = (i, j) => { const inner = i > 0 && i < COLUMNS && j > 0 && j < ROWS, r = (k) => Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 0.32; return [(i + (inner ? r(1) : 0)) / COLUMNS, (j + (inner ? r(2) : 0)) / ROWS]; }, uv = [];
    for (let i = 0; i < COLUMNS; i++) for (let j = 0; j < ROWS; j++) { const [a, b, d, e] = [spot(i, j), spot(i + 1, j), spot(i, j + 1), spot(i + 1, j + 1)]; for (const t of (i + j) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) uv.push(...t.flat()); }
    const shape = new THREE.BufferGeometry(); shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array((uv.length / 2) * 3), 3));
    this.mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.mesh.position.copy(AT); this.mesh.rotation.y = 0.2; this.mesh.frustumCulled = false; this.mesh.renderOrder = 11; this.mesh.visible = false; scene.add(this.mesh);
    this.way = Array.from({ length: uv.length / 6 }, () => [Math.random() - 0.5, Math.random() - 0.35, Math.random() * 0.7 - 0.45, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16]);
  }

  // pose.target: it hangs there; pose.shot: it is hit
  update(dt, time, pose) {
    if (pose.shot && !this.hit && this.level > 0.3) { this.age = 0; this.sparks.burst(AT); } this.hit = !!pose.shot; this.sparks.update(dt); this.age += dt;
    const broken = this.age < 0.95; this.level += ((pose.target && !broken ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 10)); if (broken) this.level = this.age > 0.9 ? 0 : 1;
    this.mesh.visible = this.level > 0.02; if (!this.mesh.visible) return;
    const { uv, position } = this.mesh.geometry.attributes, t = broken ? this.age : 0, kick = Math.exp(-t * 2.2), far = (1 - kick) / 2.2, spin = new V3();
    for (let n = 0; n < this.way.length; n++) {
      const [vx, vy, vz, sx, sy] = this.way[n], i = n * 3, mid = [0, 1, 2].reduce((s, k) => [s[0] + uv.getX(i + k) / 3, s[1] + uv.getY(i + k) / 3], [0, 0]), turn = new THREE.Euler(sx * far, sy * far, 0);
      for (let k = 0; k < 3; k++) { spin.set((uv.getX(i + k) - mid[0]) * WIDE, (uv.getY(i + k) - mid[1]) * HIGH, 0).applyEuler(turn); position.setXYZ(i + k, (mid[0] - 0.5) * WIDE + spin.x + (vx * 0.5 + (mid[0] - 0.5) * 0.45) * far, (mid[1] - 0.5) * HIGH + spin.y + (vy * 0.55 + (mid[1] - 0.5) * 0.4) * far - 0.8 * t * t, spin.z + vz * 0.5 * far); }
    }
    position.needsUpdate = true; this.mesh.material.opacity = broken ? Math.max(0, 1 - (t / 0.9) ** 2) : 1; this.mesh.scale.set(1, broken ? 1 : Math.min(1, this.level * 1.05), 1);
    if (!broken) this.mesh.position.y = AT.y + 0.004 * Math.sin(time * 2.2);
  }
}
