// Where a finger touches her: some short strokes that fly apart, as in a comic.
import * as THREE from "three";

const STROKES = 7, TIME = 0.28;

export class Hit {
  constructor(scene) {
    this.age = 9; this.size = 1;
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 16 }), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(40, 0, 64, 8); g.quadraticCurveTo(40, 16, 0, 8); g.fill();
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    this.strokes = Array.from({ length: STROKES }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.renderOrder = 21; s.visible = false; scene.add(s); return s; });
    this.at = new THREE.Vector3(); this.turn = 0;
  }

  show(at, size) { this.age = 0; this.at.copy(at); this.size = size; this.turn = Math.random() * 6.28; for (const s of this.strokes) s.material.color.set(size === 1 ? "#ffd84d" : "#ffffff"); }

  update(dt, time, pose, camera) {
    this.age += dt; const t = this.age / TIME, on = t < 1; for (const s of this.strokes) s.visible = on; if (!on) return;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), out = 1 - (1 - t) ** 3;
    this.strokes.forEach((s, i) => {
      const a = this.turn + (i / STROKES) * 2 * Math.PI, far = (0.028 + 0.055 * out) * this.size * (i % 2 ? 1 : 0.8);
      s.position.copy(this.at).addScaledVector(right, Math.cos(a) * far).addScaledVector(up, Math.sin(a) * far); s.material.rotation = a; s.material.opacity = Math.min(1, (1 - t) * 1.6);
      s.scale.set(0.045 * this.size * (1 - t * 0.5), 0.011 * this.size * (1 - t * 0.6), 1);
    });
  }
}
