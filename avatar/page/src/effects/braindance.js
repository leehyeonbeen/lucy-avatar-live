// A braindance: a jointed clasp sits on each temple beside her eyes, which light up, and what she sees hangs around them as a
// small band of light: the surface of the moon with the earth above it.
import * as THREE from "three";
import picture from "../../assets/braindance.webp"; // made by assets/braindance.py from a photograph by NASA

const V3 = THREE.Vector3, BAND = { x: 0.262, z: 0.225, tall: 0.158, up: 0.05, reach: 1.34 }; // around her head: its radii, height, level and how far it goes round to each side
// Seen from the front, metres from the bone of her head to her left: from above the end of the brow, past the eye, to the cheekbone.
const SPINE = [[0.056, 0.106], [0.0715, 0.094], [0.081, 0.073], [0.0825, 0.049], [0.0765, 0.028]];
const STEEL = "#dd93c6", DARK = "#7a3a6c", INK = "#3c2140", GLOW = "#ff3fc4", WHITE = new THREE.Color("#ffffff");

export class Braindance {
  constructor(scene, body) {
    this.body = body; this.on = 0; this.level = 0; this.clasps = new THREE.Group(); this.clasps.visible = false; scene.add(this.clasps);
    // The band: clear before her eyes, stronger towards the temples, with lines running through it.
    const n = 56, at = [], uv = [], index = []; for (let i = 0; i <= n; i++) { const a = -BAND.reach + (2 * BAND.reach * i) / n, tall = BAND.tall * (1 - 0.16 * Math.abs(a / BAND.reach) ** 2); for (const k of [-0.5, 0.5]) { at.push(Math.sin(a) * BAND.x, k * tall, Math.cos(a) * BAND.z); uv.push(i / n, k + 0.5); } if (i < n) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); shape.setIndex(index);
    const map = new THREE.TextureLoader().load(picture, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; });
    this.look = { map: { value: map }, time: { value: 0 }, level: { value: 0 }, torn: { value: 0 } };
    this.band = new THREE.Mesh(shape, new THREE.ShaderMaterial({ uniforms: this.look, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float time, level, torn; varying vec2 at;
        void main() {
          float row = floor(at.y * 26.0), slip = torn * (fract(sin(row * 12.9 + floor(time * 24.0) * 78.2) * 43758.5) - 0.5) * 0.09, side = abs(at.x * 2.0 - 1.0); vec2 p = vec2(at.x + slip, at.y);
          vec3 c = vec3(texture2D(map, p + vec2(0.0022, 0.0)).r, texture2D(map, p).g, texture2D(map, p - vec2(0.0022, 0.0)).b); // the colours lie a little apart, as in any cheap projection
          float bright = dot(c, vec3(0.3, 0.55, 0.15)), lines = 0.86 + 0.14 * sin(at.y * 165.0 - time * 7.0), edge = smoothstep(0.045, 0.0, min(at.y, 1.0 - at.y)), sweep = smoothstep(0.05, 0.0, abs(fract(time * 0.17) * 1.5 - 0.25 - at.x));
          c = pow(c, vec3(0.72)) * 1.45; vec3 tone = c * vec3(1.0, 0.92, 1.04) + vec3(1.0, 0.45, 0.86) * (0.05 + edge * 0.75 + sweep * 0.22);
          float open = smoothstep(side - 0.16, side, level * 1.25); // it unrolls from the middle to the sides
          float a = (mix(0.08, 0.95, smoothstep(0.26, 0.52, side)) * (0.34 + 0.95 * sqrt(bright)) + edge * mix(0.35, 0.75, side) + sweep * 0.12) * smoothstep(1.0, 0.90, side) * lines * open * min(1.0, level * 1.4);
          gl_FragColor = vec4(tone, clamp(a, 0.0, 0.92)); #include <colorspace_fragment>
        }`.replace("; #include <colorspace_fragment>", ";\n#include <colorspace_fragment>\n") }));
    this.band.renderOrder = 9; this.band.visible = false; this.band.frustumCulled = false; scene.add(this.band); this.turn = new THREE.Quaternion(); this.at = null;
    this.dust = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Mesh(new THREE.CircleGeometry(1, 8), new THREE.MeshBasicMaterial({ color: "#ffd9f6", transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 12; scene.add(s); return { s, a: (i % 2 ? 1 : -1) * (0.75 + ((i * 0.618) % 1) * 0.75), from: (i * 0.29) % 1, size: 0.0009 + ((i * 0.53) % 1) * 0.0012 }; });
  }

  // How far forward her head and hair come at a point of her face, seen from the bone.
  surface() {
    const head = this.body.bone("head"), at = head.getWorldPosition(new V3()), turn = head.getWorldQuaternion(new THREE.Quaternion()), ray = new THREE.Raycaster(), meshes = [];
    this.body.vrm.scene.traverse((o) => { if (o.isMesh && /^(Head|Hair1)$/.test(o.parent.name) || o.isMesh && /^(Head|Hair1)(_\d+)?$/.test(o.name)) meshes.push(o); });
    return (x, y) => { ray.set(new V3(x, y, 0.4).applyQuaternion(turn).add(at), new V3(0, 0, -1).applyQuaternion(turn)); const hit = ray.intersectObjects(meshes, false)[0]; return hit && hit.distance < 0.42 ? 0.4 - hit.distance : 0.06; };
  }

  // Made when she first puts them on, to the shape of her face.
  build() {
    const depth = this.surface(), solid = { at: [], colour: [], edge: [] }, light = new V3(-0.5, 0.65, 0.6).normalize();
    // Facets with hard shades, and a dark line around them.
    const add = (shape, color, line = 0.0011) => {
      const g = shape.index ? shape.toNonIndexed() : shape, p = g.attributes.position, base = new THREE.Color(color), middle = new V3(); for (let i = 0; i < p.count; i++) middle.add(new V3().fromBufferAttribute(p, i)); middle.divideScalar(p.count);
      for (let i = 0; i < p.count; i += 3) {
        const t = [0, 1, 2].map((k) => new V3().fromBufferAttribute(p, i + k)), n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).normalize(), lit = n.dot(light), shade = lit > 0.62 ? 1.55 : lit > 0.1 ? 1 : 0.5;
        for (const q of t) { solid.at.push(q.x, q.y, q.z); solid.colour.push(base.r * shade, base.g * shade, base.b * shade); }
        for (const q of [t[0], t[2], t[1]]) { const out = q.clone().sub(middle).normalize().multiplyScalar(line).add(q); solid.edge.push(out.x, out.y, out.z); }
      }
    };
    const bar = (a, b, wide, thick, narrow, color) => { const along = b.clone().sub(a), g = new THREE.CylinderGeometry(wide * narrow, wide, along.length() * 0.93, 6); g.scale(1, 1, thick); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), along.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); add(g, color); };
    const block = (at, size, turn, color, line) => { const g = new THREE.BoxGeometry(...size); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn))); g.translate(...at.toArray()); if (color) add(g, color, line); else shine.push(g); }, shine = [], halos = [];
    for (const side of [1, -1]) {
      const on = (x, y, out = 0.006) => new V3(side * x, y, depth(side * x, y) + out), p = SPINE.map(([x, y]) => on(x, y)); for (let i = 1; i < p.length - 1; i++) p[i].z = Math.max(p[i].z, (p[i - 1].z + p[i + 1].z) / 2); // no dents
      p.slice(0, -1).forEach((a, i) => bar(a, p[i + 1], [0.0078, 0.0098, 0.0104, 0.0092][i], 0.66, [1.15, 1.02, 0.92, 0.84][i], i % 2 ? DARK : STEEL));
      for (const i of [1, 2, 3, 4]) { const g = new THREE.CylinderGeometry(0.0066, 0.0066, 0.009, 12); g.rotateX(Math.PI / 2); g.translate(p[i].x, p[i].y, p[i].z + 0.002); add(g, i % 2 ? INK : "#efc7e6"); const dot = new THREE.CircleGeometry(0.0034, 14); dot.translate(p[i].x, p[i].y, p[i].z + 0.0072); shine.push(dot); }
      // Blocks of light at the top, and claws that hold on to her forehead.
      for (const [x, y, w, tilt] of [[0.0655, 0.1125, 0.0125, 0.5], [0.0765, 0.1015, 0.0125, 0.8], [0.0855, 0.087, 0.0115, 1.1]]) { const q = on(Math.min(x, 0.08), y, 0.0075); q.x = side * x; block(q, [w, 0.0085, 0.0085], [0, 0, -side * tilt], INK); block(q.clone().add(new V3(0, 0, 0.0047)), [w * 0.72, 0.0048, 0.0012], [0, 0, -side * tilt]); }
      for (const [from, x, y] of [[0, 0.037, 0.103], [1, 0.05, 0.084]]) { const tip = on(x, y, 0.004); bar(p[from], tip, 0.0046, 0.7, 0.5, STEEL); const g = new THREE.SphereGeometry(0.0043, 10, 8); g.translate(...tip.toArray()); add(g, "#efc7e6"); }
      // The plate under her eye, with the light that falls on it.
      const a = on(0.0745, 0.018, 0.007), b = on(0.0415, 0.0075, 0.0055), along = b.clone().sub(a), half = a.clone().add(b).multiplyScalar(0.5), g = new THREE.BoxGeometry(along.length(), 0.0145, 0.0052), strip = new THREE.BoxGeometry(along.length() * 0.88, 0.0052, 0.0014);
      const x = along.clone().normalize(), z = new V3(0, 0, 1).addScaledVector(x, -x.z).normalize(), y = z.clone().cross(x), up = y.y > 0 ? 1 : -1, stand = new THREE.Matrix4().makeBasis(x, y, z).setPosition(half); g.applyMatrix4(stand); strip.translate(0, up * 0.0032, 0.0032); strip.applyMatrix4(stand);
      halos.push([half.clone().add(new V3(0, 0.006, 0.012)), 0.075], [on(0.075, 0.1, 0.02), 0.07]); add(g, DARK); shine.push(strip); bar(p[4], a, 0.0072, 0.7, 0.9, STEEL);
    }
    const mesh = (at, more, colour) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); if (colour) g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, ...more })); m.frustumCulled = false; this.clasps.add(m); return m; };
    this.parts = [mesh(solid.edge, { color: "#1b0f20" }), mesh(solid.at, { vertexColors: true }, solid.colour)]; this.parts.forEach((m, i) => (m.renderOrder = 6 + i));
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), soft = c.getContext("2d"), fade = soft.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 0.95], [0.25, 0.42], [0.6, 0.1], [1, 0]].forEach(([t, v]) => fade.addColorStop(t, `rgba(255,255,255,${v})`)); soft.fillStyle = "#000000"; soft.fillRect(0, 0, 64, 64); soft.fillStyle = fade; soft.fillRect(0, 0, 64, 64); const glow = new THREE.CanvasTexture(c); // used as transparency; faint colour on clear comes out speckled
    this.halos = halos.map(([at, size]) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ alphaMap: glow, color: GLOW, transparent: true, depthWrite: false, toneMapped: false })); h.position.copy(at); h.scale.setScalar(size); h.renderOrder = 8; this.clasps.add(h); return h; });
    this.lamps = shine.map((g) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, toneMapped: false })); m.renderOrder = 8; this.clasps.add(m); return m; });
  }

  // pose.wreath: 1 she has them on, 2 and is somewhere else
  update(dt, time, pose) {
    this.on += ((pose.wreath ? 1 : 0) - this.on) * (1 - Math.exp(-dt * 9)); this.level += ((pose.wreath === 2 ? 1 : 0) - this.level) * (1 - Math.exp(-dt * (pose.wreath === 2 ? 1.5 : 4)));
    this.clasps.visible = this.on > 0.04; this.band.visible = this.level > 0.012;
    if (this.clasps.visible) {
      if (!this.parts) this.build();
      const head = this.body.bone("head"); this.clasps.position.copy(head.getWorldPosition(new V3())); this.clasps.quaternion.copy(head.getWorldQuaternion(new THREE.Quaternion())); this.clasps.scale.set(1 + 0.22 * (1 - this.on), 1, 1 + 0.08 * (1 - this.on)); // they close in on her temples
      for (const m of this.parts) m.material.opacity = Math.min(1, this.on * 1.3); this.lamps.forEach((m, i) => { const power = 0.45 + 0.55 * this.level * (0.75 + 0.25 * Math.sin(time * 5 - i * 1.3)); m.material.opacity = this.on; m.material.color.set(GLOW).multiplyScalar(0.35 + 0.65 * power).lerp(WHITE, 0.14 * this.level * power); });
      for (const h of this.halos) h.material.opacity = 0.62 * this.on * (0.25 + 0.75 * this.level) * (0.85 + 0.15 * Math.sin(time * 5));
    }
    for (const d of this.dust) d.s.visible = this.band.visible; if (!this.band.visible) { this.at = null; return; }
    // It hangs around her head and follows it a little late.
    const head = this.body.bone("head"), at = head.getWorldPosition(new V3()), turn = head.getWorldQuaternion(new THREE.Quaternion()), k = 1 - Math.exp(-dt * 9); if (!this.at) { this.at = at.clone(); this.turn.copy(turn); } this.at.lerp(at, k); this.turn.slerp(turn, k);
    this.band.position.copy(new V3(0, BAND.up, 0).applyQuaternion(this.turn).add(this.at)); this.band.quaternion.copy(this.turn); this.band.scale.setScalar(0.94 + 0.06 * this.level);
    this.look.time.value = time; this.look.level.value = this.level; this.look.torn.value = (this.level < 0.8 && Math.sin(time * 47) * Math.sin(time * 19) > 0.2) || Math.sin(time * 1.3) * Math.sin(time * 3.7) > 0.93 ? 1 : 0; // like a bad picture as it comes and goes
    for (const d of this.dust) { const t = (d.from + time * 0.06) % 1; d.s.position.copy(new V3(Math.sin(d.a) * BAND.x * 1.06, BAND.up + (t - 0.5) * BAND.tall * 1.9, Math.cos(d.a) * BAND.z * 1.06).applyQuaternion(this.turn).add(this.at)); d.s.scale.setScalar(d.size); d.s.material.opacity = this.level * Math.sin(Math.PI * t) * 0.8; }
  }
}
