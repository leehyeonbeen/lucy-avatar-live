// The big machine she is hooked to for a deep dive: thick cables come down out of the dark over her, hang in bows beside her and go
// into the back of her head, and a visor closes over her eyes. Her own cable only links her deck; through these her whole mind goes out.
import * as THREE from "three";
import { PALETTES } from "./palettes.js";
import { Sparks } from "./sparks.js";
import { canvas, facing, position } from "../shared.js";

const V3 = THREE.Vector3, THICK = 0.0105, PARTS = 36, AROUND = 7;
// Each cable: where it comes from, over her, and the lowest point of the bow it hangs in, [right, up, ahead] m from where she stands;
// where it goes into her head and from which side it comes there, seen from the head bone. None is farther to a side than her screens.
const CABLES = [
  { from: [0.3, 2.02, -0.3], bow: [0.34, 1.5, -0.26], into: [0.03, 0.085, -0.062], way: [0.45, 0.25, -0.85] },
  { from: [-0.3, 2.02, -0.3], bow: [-0.34, 1.5, -0.26], into: [-0.03, 0.085, -0.062], way: [-0.45, 0.25, -0.85] },
  { from: [0.1, 2.03, -0.44], bow: [0.2, 1.4, -0.4], into: [0.022, 0.035, -0.07], way: [0.3, -0.2, -0.93] },
  { from: [-0.1, 2.03, -0.44], bow: [-0.2, 1.4, -0.4], into: [-0.022, 0.035, -0.07], way: [-0.3, -0.2, -0.93] },
];
const ARRIVE = 1.0, WAIT = 0.75, CLOSE = 0.3, LEAVE = 0.55; // seconds: the cables come and go in, it hurts, the visor closes; and all of it goes again
const EYES = [0, 0.06, 0.012], ROUND = 0.107, HIGH = 0.046, ARC = 2.95; // the visor: its middle seen from the head bone, m, and its bend in radians

export class Machine {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.seated = false; this.sparks = [new Sparks(scene, true, 0.5), new Sparks(scene, true, 0.5)]; // they crackle as the cables go in
    const c = canvas(64, 8), g = c.getContext("2d");
    g.fillStyle = "#8fc3d6"; g.fillRect(0, 0, 64, 8); g.fillStyle = "#d9f3fa"; g.fillRect(0, 1, 64, 2); g.fillStyle = "#3d6a80"; g.fillRect(0, 6, 64, 2); g.fillStyle = "#1c2f3d"; g.fillRect(58, 0, 6, 8);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(13, 1);
    this.cables = CABLES.map((way) => {
      const tube = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true })), edge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide, vertexColors: true, transparent: true }));
      const plug = new THREE.Group();
      for (const [radius, length, y, color] of [[THICK * 1.5, 0.03, 0.02, "#b8dbe6"], [THICK * 1.15, 0.014, 0.0, "#40586a"]]) {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), new THREE.MeshBasicMaterial({ color })), line = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.0016, radius + 0.0016, length + 0.003, 10), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide }));
        core.position.y = line.position.y = y; plug.add(core, line);
      }
      const halo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#ff2448", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); // the red light around a cable that is in
      for (const m of [tube, edge, plug, halo]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
      return { ...way, tube, edge, plug, halo };
    });

    const glass = canvas(512, 96), v = glass.getContext("2d"), p = PALETTES.dive;
    v.fillStyle = "#24090f"; v.fillRect(0, 0, 512, 96); v.fillStyle = p.soft; v.fillRect(0, 0, 512, 9); v.fillStyle = "#8a939c"; v.fillRect(0, 89, 512, 7);
    v.fillStyle = p.main; v.strokeStyle = p.main; v.lineWidth = 4;
    const bar = (x, y, w, h) => { v.beginPath(); v.roundRect(x, y, w, h, Math.min(h / 2, 8)); v.fill(); };
    for (const side of [0, 1]) { // the same marks on both sides, the other way round
      const x = (n) => (side ? 512 - n : n), wide = (n, w) => (side ? x(n) - w : x(n));
      bar(wide(70, 84), 19, 84, 18); bar(wide(70, 62), 41, 62, 18); bar(wide(70, 92), 63, 92, 18); bar(wide(168, 22), 22, 22, 7); bar(wide(168, 22), 34, 22, 7); bar(wide(176, 11), 66, 11, 11);
      v.beginPath(); v.moveTo(x(166), 50); v.lineTo(x(204), 50); v.lineTo(x(222), 32); v.lineTo(x(256), 32); v.stroke();
    }
    this.visor = new THREE.Mesh(new THREE.CylinderGeometry(ROUND, ROUND, HIGH, 28, 1, true, -ARC / 2, ARC), new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(glass), { colorSpace: THREE.SRGBColorSpace }), side: THREE.DoubleSide, transparent: true, toneMapped: false }));
    this.rim = new THREE.Mesh(new THREE.CylinderGeometry(ROUND + 0.002, ROUND + 0.002, HIGH + 0.005, 28, 1, true, -ARC / 2 - 0.02, ARC + 0.04), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide }));
    for (const m of [this.visor, this.rim]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
  }

  // deep: she is hooked up
  update(dt, time, pose) {
    const on = !!pose.deep, all = ARRIVE + WAIT + CLOSE;
    this.level = Math.max(0, Math.min(1, this.level + (on ? dt / all : -dt / LEAVE)));
    const shown = this.level > 0.004, grown = Math.min(1, (this.level * all) / ARRIVE), shut = Math.max(0, (this.level * all - ARRIVE - WAIT) / CLOSE);
    for (const c of this.cables) { c.tube.visible = c.edge.visible = shown; c.plug.visible = grown > 0.3; if (!shown) c.halo.visible = false; } // their ends come out of the dark with them
    this.visor.visible = this.rim.visible = shut > 0.02;
    for (const s of this.sparks) s.update(dt);
    if (!shown) { this.seated = false; return; }
    const seated = on ? grown >= 1 : this.seated && this.level > 0.9; // in; and they are out as soon as they begin to go
    const head = this.body.bone("head"), turn = facing(head), at = position(head);
    this.cables.forEach((c, n) => {
      const end = new V3(...c.into).applyQuaternion(turn).add(at), out = new V3(...c.way).normalize().applyQuaternion(turn);
      const sway = new V3(Math.sin(time * 0.7 + n * 1.9) * 0.012, Math.sin(time * 0.9 + n) * 0.01, 0);
      const whole = new THREE.CatmullRomCurve3([new V3(...c.from), new V3(...c.from).lerp(new V3(...c.bow), 0.55).add(new V3(Math.sign(c.from[0]) * 0.03, 0, 0)), new V3(...c.bow).add(sway), end.clone().addScaledVector(out, 0.085), end.clone().addScaledVector(out, 0.03), end], false, "centripetal");
      const part = grown >= 1 ? whole : new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, k) => whole.getPoint((k / 11) * Math.max(0.05, grown))));
      c.halo.visible = shown && shut > 0.02; c.halo.material.opacity = 0.2 * Math.min(1, shut) * (0.82 + 0.18 * Math.sin(time * 5 + n)); // connected, they glow red like neon
      for (const [mesh, radius] of [[c.tube, THICK], [c.edge, THICK + 0.0018], [c.halo, THICK * 2.7]]) {
        if (mesh === c.halo && !c.halo.visible) continue; // not built while it is not seen
        mesh.geometry.dispose(); const tube = mesh.geometry = new THREE.TubeGeometry(part, PARTS, radius, AROUND), count = tube.attributes.position.count, colour = new Float32Array(count * 4);
        for (let i = 0; i < count; i++) { // they come out of the dark, and light runs along them, out of her
          const along = tube.attributes.uv.getX(i) * grown, glow = mesh === c.tube ? Math.max(0, Math.sin((along * 2.2 + time * 0.9 + n * 0.3) * 2 * Math.PI)) ** 8 * Math.min(1, shut + 0.2) : 0;
          const red = Math.min(1, glow + 0.5 * Math.min(1, shut)); colour.set([1 + 0.6 * red, 1 - 0.62 * red, 1 - 0.42 * red, Math.min(1, along / 0.3) ** 1.5], i * 4);
        }
        tube.setAttribute("color", new THREE.BufferAttribute(colour, 4));
      }
      const tip = part.getPoint(1), way = part.getTangent(1).negate();
      c.plug.position.copy(tip); c.plug.quaternion.setFromUnitVectors(new V3(0, 1, 0), way);
    });
    if (seated && !this.seated) this.sparks.forEach((s, n) => s.burst(this.cables[n].plug.position)); // not when they come out: enough breaks then
    this.seated = seated;
    for (const m of [this.visor, this.rim]) { m.position.copy(new V3(...EYES).applyQuaternion(turn).add(at)); m.quaternion.copy(turn); m.scale.set(1, Math.max(0.02, Math.min(1, shut)), 1); }
    this.visor.material.opacity = 0.97; this.visor.material.color.setScalar(0.9 + 0.1 * Math.sin(time * 13) * Math.sin(time * 3.1));
  }
}
