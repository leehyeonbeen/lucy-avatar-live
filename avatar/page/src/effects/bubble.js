// The thought bubble: three dots, or the face of someone she thinks of.
import * as THREE from "three";
import { canvas, gain } from "../shared.js";
import { PALETTES } from "./palettes.js";

const WIDE = 78; // points of the window, whatever her size

export class Bubble {
  constructor(scene, body) {
    this.body = body; this.size = 0; this.speed = 0; this.face = 0; this.picture = null; this.high = 0; // metres it takes over her head
    this.canvas = canvas(330, 256);
    this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.sprite.center.set(0.2, 0); this.sprite.renderOrder = 30; this.sprite.visible = false;
    scene.add(this.sprite);
  }

  draw(time) {
    const g = this.canvas.getContext("2d"), c = this.face > 0.5 ? PALETTES.dream : this.alone ? PALETTES.private : PALETTES.lens, k = this.face;
    const glass = (shape) => { g.globalAlpha = 0.84; g.fillStyle = c.deep; g.beginPath(); shape(); g.fill(); g.globalAlpha = 1; g.strokeStyle = c.main; g.lineWidth = 6; g.shadowColor = c.main; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0; };
    g.clearRect(0, 0, 330, 256);
    for (const [x, y, r] of [[56, 236, 10], [88, 202, 17]]) glass(() => g.arc(x, y, r, 0, 7));
    glass(() => g.roundRect(20, 20, 290, 146, 60));
    g.save(); g.beginPath(); g.roundRect(23, 23, 284, 140, 57); g.clip();
    if (k > 0.02) {
      const { naturalWidth: w } = this.picture;
      g.save(); g.globalAlpha = k; g.beginPath(); g.arc(122, 93, 64, 0, 7); g.clip(); g.drawImage(this.picture, w * 0.17, w * 0.01, w * 0.7, w * 0.7, 55, 26, 134, 134); g.restore();
      g.fillStyle = c.main;
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.42 + i / 3) % 1, x = 238 + Math.sin(time * 1.6 + i * 2) * 14 + (i - 1) * 20, y = 142 - 104 * t, r = 11 + 5 * (i % 2);
        g.globalAlpha = k * Math.sin(Math.PI * t); g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); g.fill();
      }
    }
    g.fillStyle = c.main; g.globalAlpha = 0.16; g.fillRect(20, 20, 290, 40); g.globalAlpha = 0.13; for (let y = 24; y < 166; y += 7) g.fillRect(20, y, 290, 2.5);
    g.restore(); g.shadowColor = c.main;
    for (let i = 0; i < 3; i++) {
      const wave = Math.max(0, Math.sin(time * 4.2 - i * 0.85)) ** 1.6;
      g.globalAlpha = (1 - k) * (0.5 + 0.5 * wave); g.fillStyle = wave > 0.5 ? c.hot : c.soft; g.shadowBlur = 18 * wave;
      g.beginPath(); g.arc(93 + i * 72, 100 - 18 * wave, 16 + 3 * wave, 0, 7); g.fill();
    }
    g.shadowBlur = 0; g.globalAlpha = 1; this.map.needsUpdate = true;
  }

  update(dt, time, on, camera, picture) {
    if (picture?.complete && picture.naturalWidth) this.picture = picture; else picture = null;
    this.face += ((picture ? 1 : 0) - this.face) * gain(dt, this.size < 0.1 ? 90 : 6);
    this.speed += (((on ? 1 : 0) - this.size) * 260 - this.speed * 22) * dt; this.size += this.speed * dt;
    this.sprite.visible = this.size > 0.03; this.high = 0;
    if (!this.sprite.visible) return;
    this.draw(time);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    this.body.bone("head").getWorldPosition(this.sprite.position).addScaledVector(right, 0.085);
    this.sprite.position.y += 0.225 + Math.sin(time * 1.7) * 0.006;
    const point = (2 * camera.position.distanceTo(this.sprite.position) * Math.tan((camera.getEffectiveFOV() * Math.PI) / 360)) / window.innerHeight; // metres
    const wide = this.size * (1 + 0.6 * this.face) * WIDE * point;
    this.sprite.scale.set(wide, wide * (256 / 330), 1); this.high = Math.max(0, wide) * 0.78;
  }
}
