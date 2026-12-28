// A short electric crackle: jagged arcs around a point and sparks flying off it.
import * as THREE from "three";

export class Sparks {
  // covered: what is nearer to the viewer hides it, as her head does for a crackle behind it; size: how wide the arcs reach, m
  constructor(scene, covered = false, size = 0.26) {
    this.age = 9; this.at = new THREE.Vector3();
    this.canvas = Object.assign(document.createElement("canvas"), { width: 192, height: 192 }); this.map = new THREE.CanvasTexture(this.canvas); this.map.colorSpace = THREE.SRGBColorSpace;
    const sprite = (map) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: covered, depthWrite: false, toneMapped: false })); s.renderOrder = 20; s.visible = false; scene.add(s); return s; };
    this.arcs = sprite(this.map); this.arcs.scale.set(size, size, 1);
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 12 }), g = c.getContext("2d"), streak = g.createLinearGradient(0, 0, 64, 0);
    streak.addColorStop(0, "rgba(120,220,255,0)"); streak.addColorStop(0.7, "rgba(190,240,255,0.9)"); streak.addColorStop(1, "#ffffff"); g.fillStyle = streak; g.beginPath(); g.ellipse(34, 6, 30, 4, 0, 0, 7); g.fill();
    const line = new THREE.CanvasTexture(c);
    this.bits = Array.from({ length: 16 }, () => ({ s: sprite(line), v: new THREE.Vector3(), life: 0 }));
  }

  burst(at) {
    this.age = 0; this.at.copy(at);
    for (const b of this.bits) { const a = Math.random() * 6.28, fast = 0.35 + Math.random() * 0.75; b.v.set(Math.cos(a) * fast, Math.sin(a) * fast + 0.25, 0.1 + Math.random() * 0.2); b.life = 0.25 + Math.random() * 0.35; b.s.position.copy(at); }
  }

  update(dt) {
    this.age += dt;
    const live = this.age < 0.55; this.arcs.visible = live && Math.random() > 0.15;
    if (this.arcs.visible) {
      const g = this.canvas.getContext("2d"), fade = 1 - this.age / 0.55; g.clearRect(0, 0, 192, 192); g.lineCap = "round";
      const bright = g.createRadialGradient(96, 96, 0, 96, 96, 60); bright.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`); bright.addColorStop(0.3, `rgba(130,225,255,${0.55 * fade})`); bright.addColorStop(1, "rgba(90,200,255,0)"); g.fillStyle = bright; g.fillRect(0, 0, 192, 192);
      for (let i = 0; i < 6; i++) {
        let a = Math.random() * 6.28, x = 96, y = 96; const path = [[x, y]];
        for (let n = 0; n < 5; n++) { a += (Math.random() - 0.5) * 1.7; const r = 9 + Math.random() * 14; x += Math.cos(a) * r; y += Math.sin(a) * r; path.push([x, y]); }
        for (const [width, colour] of [[7, `rgba(70,190,255,${0.55 * fade})`], [2.6, `rgba(255,255,255,${fade})`]]) { g.lineWidth = width; g.strokeStyle = colour; g.beginPath(); path.forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); }
      }
      this.map.needsUpdate = true; this.arcs.position.copy(this.at);
    }
    for (const b of this.bits) {
      b.s.visible = this.age < b.life;
      if (!b.s.visible) continue;
      b.v.y -= dt * 3; b.s.position.addScaledVector(b.v, dt); b.s.material.rotation = Math.atan2(b.v.y, b.v.x); b.s.material.opacity = 1 - this.age / b.life; b.s.scale.set(0.045, 0.0085, 1);
    }
  }
}
