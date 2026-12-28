// Cigarette between the first two fingers of her right hand, its smoke, and her breath.
import * as THREE from "three";

const POINTS = 130, LIFE = 2.9; // of a thread of smoke; seconds

// A thread of smoke: it rises from the tip, curls, widens and thins out.
class Thread {
  constructor(scene, seed) {
    this.seed = seed; this.points = []; this.wait = 0; this.last = null;
    const c = Object.assign(document.createElement("canvas"), { width: 32, height: 1 }), g = c.getContext("2d"), soft = g.createLinearGradient(0, 0, 32, 0), shape = new THREE.BufferGeometry(), index = [];
    [[0, 0], [0.25, 0.35], [0.5, 1], [0.75, 0.35], [1, 0]].forEach(([at, a]) => soft.addColorStop(at, `rgba(255,255,255,${a})`)); g.fillStyle = soft; g.fillRect(0, 0, 32, 1);
    shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3)); shape.setAttribute("color", new THREE.BufferAttribute(new Float32Array(POINTS * 8).fill(1), 4));
    shape.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(POINTS * 4).map((_, i) => (i % 4 === 2 ? 1 : i % 2 ? 0.5 : 0)), 2));
    for (let i = 0; i < POINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); shape.setIndex(index);
    this.mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; scene.add(this.mesh);
  }

  // tip: where it burns, or null
  update(dt, time, tip, camera) {
    for (const q of this.points) {
      q.age += dt; const free = Math.min(1, q.age * 0.9), a = time * 0.9 + this.seed;
      q.p.x += (Math.sin(q.p.y * 31 - a * 2.3) * 0.042 + Math.sin(q.p.y * 13 + a) * 0.03) * free * dt; q.p.z += Math.sin(q.p.y * 23 + a * 1.7) * 0.02 * free * dt; q.p.y += (0.125 - 0.02 * q.age) * dt;
    }
    while (this.points.length && this.points[this.points.length - 1].age > LIFE) this.points.pop();
    this.wait += dt;
    if (!tip) this.last = null;
    else if (this.wait >= 0.03 || !this.last) { // closer together when the hand is quick, so that it does not break
      const from = this.last || tip, count = Math.min(6, Math.max(1, Math.ceil(from.distanceTo(tip) / 0.007)));
      for (let i = 1; i <= count; i++) this.points.unshift({ p: from.clone().lerp(tip, i / count), age: this.wait * (1 - i / count) });
      this.points.length = Math.min(this.points.length, POINTS - 1); this.last = tip.clone(); this.wait = 0;
    }
    const line = tip ? [{ p: tip, age: 0 }, ...this.points] : this.points; this.mesh.visible = line.length > 2; if (!this.mesh.visible) return;
    const { position, color } = this.mesh.geometry.attributes, view = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2), end = line.length - 1, side = new THREE.Vector3();
    for (let i = 0; i < POINTS; i++) {
      const n = Math.min(end, i), { p, age } = line[n], k = Math.min(1, age / LIFE), turn = line[Math.min(end, n + 5)].p.clone().sub(line[Math.max(0, n - 5)].p).cross(view).normalize();
      if (turn.dot(side) < 0) turn.negate(); side.lerp(turn, i ? 0.16 : 1); // turns slowly along the thread, or a wide end would fold into spikes
      const across = side.clone().multiplyScalar(0.004 + 0.03 * k ** 0.8);
      position.setXYZ(i * 2, p.x + across.x, p.y + across.y, p.z + across.z); position.setXYZ(i * 2 + 1, p.x - across.x, p.y - across.y, p.z - across.z);
      const clear = i > end ? 0 : 0.95 * (1 - k) ** 1.3 * Math.min(1, (end - i) / 6); color.setW(i * 2, clear); color.setW(i * 2 + 1, clear);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}

export class Smoke {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.puffs = []; this.threads = [0, 2.6].map((seed) => new Thread(scene, seed));
    this.stick = new THREE.Group();
    const part = (radius, length, y, color, line) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), new THREE.MeshBasicMaterial({ color, side: line ? THREE.BackSide : THREE.FrontSide })); m.position.y = y; this.stick.add(m); return m; };
    part(0.0046, 0.0725, 0.012, "#2a2028", true); part(0.0034, 0.022, -0.012, "#d9914f"); part(0.0034, 0.043, 0.0205, "#f6f3ee");
    this.ember = part(0.0036, 0.005, 0.0445, "#ff6a2a");
    scene.add(this.stick);
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), g = c.getContext("2d"), soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, "rgba(255,255,255,0.8)"); soft.addColorStop(0.5, "rgba(245,245,250,0.32)"); soft.addColorStop(1, "rgba(240,240,250,0)");
    g.fillStyle = soft; g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 12; scene.add(s); this.puffs.push({ s, age: 9, life: 1, v: new THREE.Vector3(), size: 0.01, strength: 0 }); }
  }

  puff(at, velocity, life, size, strength) {
    const p = this.puffs.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b));
    Object.assign(p, { age: 0, life, size, strength }); p.v.copy(velocity); p.s.position.copy(at); p.s.visible = true; p.s.material.rotation = Math.random() * 6;
  }

  update(dt, time, pose, camera) {
    let tip = null; this.level += ((pose.cigarette ? 1 : 0) - this.level) * (1 - Math.exp(-dt * 6));
    this.stick.visible = this.level > 0.05;
    const hand = this.body.bone("rightHand"), turn = hand.getWorldQuaternion(new THREE.Quaternion());
    if (this.stick.visible) {
      const at = this.body.bone("rightIndexIntermediate").getWorldPosition(new THREE.Vector3()).add(this.body.bone("rightMiddleIntermediate").getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
      this.stick.position.copy(at); this.stick.quaternion.copy(turn); this.stick.scale.setScalar(this.level);
      const drag = pose.right.from === "head" ? 1 : 0;
      this.ember.material.color.setRGB(1, 0.32 + 0.4 * drag, 0.1 + 0.25 * drag);
      tip = new THREE.Vector3(0, 0.047, 0).applyQuaternion(turn).add(at);
    }
    for (const thread of this.threads) thread.update(dt, time, tip, camera);
    if (pose.exhale && pose.cigarette) { // a sigh is only air
      const head = this.body.bone("head"), look = head.getWorldQuaternion(new THREE.Quaternion());
      if (Math.random() < dt * 40) this.puff(new THREE.Vector3(...this.body.character.mouth).add(new THREE.Vector3(0, -0.004, 0.01)).applyQuaternion(look).add(head.getWorldPosition(new THREE.Vector3())), new THREE.Vector3((Math.random() - 0.5) * 0.13, -0.02 + Math.random() * 0.08, 0.3 + Math.random() * 0.14).applyQuaternion(look), 2.4 + Math.random(), 0.019, 0.8);
    }
    for (const p of this.puffs) {
      if (p.age > p.life) { p.s.visible = false; continue; }
      p.age += dt; const k = p.age / p.life;
      p.v.multiplyScalar(Math.exp(-dt * 1.2)); p.v.y += dt * 0.03; p.s.position.addScaledVector(p.v, dt); p.s.position.x += Math.sin(time * 2 + p.life * 9 + k * 5) * dt * 0.012;
      p.s.scale.setScalar(p.size * (1 + k * 5)); p.s.material.opacity = Math.max(0, p.strength * Math.min(1, k * 8) * (1 - k) ** 1.5);
    }
  }
}
