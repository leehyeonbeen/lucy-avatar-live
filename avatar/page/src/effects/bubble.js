// The thought bubble over her head: three dots that rise and fall one after another while a model is thinking,
// or the face of someone she thinks of.
import * as THREE from "three";

export class Bubble {
  constructor(scene, body) {
    this.body = body; this.size = 0; this.speed = 0; this.face = 0; this.picture = null;
    this.canvas = Object.assign(document.createElement("canvas"), { width: 330, height: 256 });
    this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.sprite.center.set(0.2, 0); this.sprite.renderOrder = 30; this.sprite.visible = false; // grows from the end near her head
    scene.add(this.sprite);
  }

  draw(time) {
    const g = this.canvas.getContext("2d");
    g.clearRect(0, 0, 330, 256); g.lineWidth = 9; g.strokeStyle = "#241522"; g.fillStyle = "#ffffff";
    for (const [x, y, r] of [[56, 238, 11], [88, 202, 19]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.roundRect(10, 10, 310, 160, 78); g.fill(); g.stroke();
    if (this.face > 0.02) { // the bubble shows a part of the picture, with a few hearts beside it
      const k = this.face, { naturalWidth: w } = this.picture;
      g.save(); g.beginPath(); g.roundRect(14, 14, 302, 152, 74); g.clip(); g.globalAlpha = k;
      g.fillStyle = "#ffe3ec"; g.fillRect(0, 0, 330, 180); g.beginPath(); g.arc(122, 92, 70, 0, 7); g.clip(); g.drawImage(this.picture, w * 0.17, w * 0.01, w * 0.7, w * 0.7, 50, 20, 144, 144);
      g.restore(); g.save(); g.fillStyle = "#ff5f8d";
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.42 + i / 3) % 1, x = 238 + Math.sin(time * 1.6 + i * 2) * 14 + (i - 1) * 20, y = 142 - 104 * t, r = 11 + 5 * (i % 2);
        g.globalAlpha = k * Math.sin(Math.PI * t); g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); g.fill();
      }
      g.restore();
    }
    g.globalAlpha = 1 - this.face;
    for (let i = 0; i < 3; i++) {
      const wave = Math.max(0, Math.sin(time * 4.2 - i * 0.85)) ** 1.6; // rises softly and rests in between
      g.fillStyle = `rgb(${Math.round(205 + 50 * wave)},${Math.round(196 - 96 * wave)},${Math.round(212 - 60 * wave)})`;
      g.beginPath(); g.arc(93 + i * 72, 90 - 20 * wave, 18 + 3 * wave, 0, 7); g.fill();
    }
    g.globalAlpha = 1; this.map.needsUpdate = true;
  }

  update(dt, time, on, camera, picture) {
    if (picture?.complete && picture.naturalWidth) this.picture = picture; else picture = null;
    this.face += ((picture ? 1 : 0) - this.face) * (1 - Math.exp(-dt * (this.size < 0.1 ? 90 : 6)));
    this.speed += (((on ? 1 : 0) - this.size) * 260 - this.speed * 22) * dt; this.size += this.speed * dt; // pops up with a little bounce
    this.sprite.visible = this.size > 0.03;
    if (!this.sprite.visible) return;
    this.draw(time);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    this.body.bone("head").getWorldPosition(this.sprite.position).addScaledVector(right, 0.085);
    this.sprite.position.y += 0.225 + Math.sin(time * 1.7) * 0.006;
    const size = this.size * (1 + 0.6 * this.face); // a face needs more room than dots
    this.sprite.scale.set(0.222 * size, 0.172 * size, 1);
  }
}
