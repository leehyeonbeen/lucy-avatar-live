// The moon far above her and a few stars, while she gazes at the sky.
import * as THREE from "three";
import picture from "../../assets/moon.webp"; // made by assets/moon.py from NASA's maps

const SIZE = 420;

export class Moon {
  constructor(scene) {
    this.level = 0; this.side = -1;
    const sprite = (size, draw, order) => {
      const c = Object.assign(document.createElement("canvas"), { width: size, height: size }); draw(c.getContext("2d"));
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = order; s.visible = false; scene.add(s); return s;
    };
    // Its light in the air: widest and faintest at the rim, with no edge of its own.
    this.glow = sprite(256, (g) => { const light = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 0.42], [0.3, 0.3], [0.42, 0.15], [0.6, 0.055], [0.8, 0.015], [1, 0]].forEach(([at, a]) => light.addColorStop(at, `rgba(188,206,255,${a})`)); g.fillStyle = light; g.fillRect(0, 0, 256, 256); }, 3);
    this.disc = sprite(SIZE, () => {}, 4);
    const photo = new Image(); photo.onload = () => { const { map } = this.disc.material; map.image.getContext("2d").drawImage(photo, 0, 0, SIZE, SIZE); map.needsUpdate = true; }; photo.src = picture;
    // Stars are points: most of them faint, a few bright, each with its own tint.
    let seed = 11; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, point = (g) => { const light = g.createRadialGradient(16, 16, 0, 16, 16, 16); [[0, 1], [0.1, 0.9], [0.22, 0.28], [0.5, 0.05], [1, 0]].forEach(([at, a]) => light.addColorStop(at, `rgba(255,255,255,${a})`)); g.fillStyle = light; g.fillRect(0, 0, 32, 32); };
    this.stars = Array.from({ length: 46 }, () => { const s = sprite(32, point, 2), bright = random() ** 3.2; s.material.color.setHSL(random() < 0.3 ? 0.08 : 0.61, 0.5, 0.8 + 0.2 * random()); return { s, x: (random() - 0.5) * 0.68, y: 1.6 + random() * 0.44, size: 0.0055 + 0.008 * bright, bright: 0.45 + 0.55 * bright, pace: 0.6 + random() * 2.2, phase: random() * 6.28 }; });
  }

  update(dt, time, pose) {
    if (pose.moon) this.side = pose.moon;
    this.level += ((pose.moon ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 1.2));
    const on = this.level > 0.02; this.disc.visible = this.glow.visible = on; for (const { s } of this.stars) s.visible = on;
    if (!on) return;
    this.disc.position.set(this.side * 0.2, 1.84 + 0.02 * this.level, -0.45); this.disc.scale.setScalar(0.19); this.disc.material.opacity = this.level;
    this.glow.position.copy(this.disc.position).z -= 0.01; this.glow.scale.setScalar(0.5 + 0.012 * Math.sin(time * 0.9)); this.glow.material.opacity = this.level * 0.9;
    for (const { s, x, y, size, bright, pace, phase } of this.stars) {
      const near = Math.hypot(x - this.disc.position.x, y - this.disc.position.y); // the moon outshines those beside it
      s.position.set(x, y, -0.75); s.scale.setScalar(size); s.material.opacity = this.level * bright * (0.78 + 0.22 * Math.sin(time * pace + phase)) * Math.min(1, Math.max(0, (near - 0.1) / 0.14));
    }
  }
}
