// The machine of a deep dive: cables into the back of her head, and a visor.
import * as THREE from "three";
import { PALETTES } from "./palettes.js";
import { Sparks } from "./sparks.js";
import { canvas, facing, position } from "../shared.js";

const RED = new THREE.Color("#ff2448"), V3 = THREE.Vector3, THICK = 0.0105, PARTS = 48, AROUND = 10;
// Each cable: where it comes from, over her, and the lowest point of the bow it hangs in, [right, up, ahead] m from where she stands;
// where it goes into her head and from which side it comes there, seen from the head bone. None is farther to a side than her screens.
const CABLES = [
  { from: [0.3, 2.02, -0.3], bow: [0.34, 1.5, -0.26], into: [0.03, 0.085, -0.062], way: [0.45, 0.25, -0.85] },
  { from: [-0.3, 2.02, -0.3], bow: [-0.34, 1.5, -0.26], into: [-0.03, 0.085, -0.062], way: [-0.45, 0.25, -0.85] },
  { from: [0.1, 2.03, -0.44], bow: [0.2, 1.4, -0.4], into: [0.022, 0.035, -0.07], way: [0.3, -0.2, -0.93] },
  { from: [-0.1, 2.03, -0.44], bow: [-0.2, 1.4, -0.4], into: [-0.022, 0.035, -0.07], way: [-0.3, -0.2, -0.93] },
];
const ARRIVE = 1.0, WAIT = 0.75, CLOSE = 0.3, LEAVE = 0.55; // seconds: cables in, pain, visor; and out again
// TAKES: seconds a light takes down a cable. AHEAD: uneven, no two at once.
const TAKES = 4, AHEAD = [0, 0.56, 0.3, 0.81], LAP = 1.1, RINGS = 13, WIDE = 3.2; // LAP: from one light to the next; WIDE: in its own thickness
const wave = (ahead) => (ahead > 0 ? Math.exp(-((ahead / 0.0125) ** 2)) : Math.exp(ahead / 0.0275)); // the same in glows()

// aura: drawn over the screens, or the red ones drown it
function glows(material, own, aura = false) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vAlong; varying vec3 vOut, vEye;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvAlong = uv.x; vOut = normalMatrix * normal; vEye = -mvPosition.xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying float vAlong; varying vec3 vOut, vEye; uniform float at, lit, flow;
      float wave(float d) { return d > 0.0 ? exp(-d * d / 0.00015625) : exp(d / 0.0275); }
      float rough(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 43758.5), fract(sin((i + 1.0) * 91.7) * 43758.5), f); }`)
      .replace("#include <opaque_fragment>", `
      float inside = clamp(dot(normalize(vOut), normalize(vEye)), 0.0, 1.0), here = max(wave(vAlong - at), wave(vAlong - at - ${LAP.toFixed(1)}));
      float ring = fract(vAlong * ${RINGS}.0), open = smoothstep(0.0, 0.03, ring) * (1.0 - smoothstep(0.875, 0.905, ring));
      float grain = smoothstep(0.25, 0.75, rough(vAlong * 70.0 - flow * 9.0) * 0.6 + rough(vAlong * 31.0 - flow * 5.0 + 7.0) * 0.5), burns = lit * here * mix(0.35 + 0.65 * grain, 1.0, here * here);
      ${aura ? `
      float side = sqrt(max(0.0, 1.0 - inside * inside)) * ${WIDE.toFixed(1)};
      float out_ = pow(max(0.0, 1.0 - side / ${WIDE.toFixed(1)}), 2.2), heart = open * (1.0 - smoothstep(0.25, 0.8, side));
      outgoingLight = (vec3(1.0, 0.012, 0.05) * out_ * 1.15 + vec3(1.0, 0.3, 0.2) * heart * pow(burns, 1.5) * 0.9) * burns * pow(min(1.0, vAlong / 0.3), 1.5);
      float most = max(outgoingLight.r, 0.0001); outgoingLight /= most; diffuseColor.a = min(1.0, pow(most, 0.6)); // where there is no light nothing may be drawn: her window is clear` : `
      outgoingLight *= mix(vec3(1.0), vec3(0.16, 0.13, 0.17), lit);
      outgoingLight += vec3(1.0, 0.0, 0.03) * open * (burns * (0.55 + 0.6 * inside) + lit * 0.1 * pow(inside, 6.0));
      outgoingLight += vec3(1.0, 0.62, 0.5) * open * pow(burns, 2.0) * pow(inside, 2.5) * 1.1;`}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "machine" + aura;
  return material;
}

const EYES = [0, 0.06, 0.012], ROUND = 0.107, HIGH = 0.046, ARC = 2.95; // from the head bone, m and radians

export class Machine {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.beat = 0; this.seated = false; this.sparks = [new Sparks(scene, true, 0.5), new Sparks(scene, true, 0.5)];
    const c = canvas(64, 8), g = c.getContext("2d");
    g.fillStyle = "#8fc3d6"; g.fillRect(0, 0, 64, 8); g.fillStyle = "#d9f3fa"; g.fillRect(0, 1, 64, 2); g.fillStyle = "#3d6a80"; g.fillRect(0, 6, 64, 2); g.fillStyle = "#1c2f3d"; g.fillRect(58, 0, 6, 8);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(RINGS, 1);
    this.cables = CABLES.map((way) => {
      const own = { at: { value: 0 }, lit: { value: 0 }, flow: { value: 0 } };
      const tube = new THREE.Mesh(new THREE.BufferGeometry(), glows(new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, toneMapped: false }), own)), edge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide, vertexColors: true, transparent: true }));
      const plug = new THREE.Group();
      for (const [radius, length, y, color] of [[THICK * 1.5, 0.03, 0.02, "#b8dbe6"], [THICK * 1.15, 0.014, 0.0, "#40586a"]]) {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), new THREE.MeshBasicMaterial({ color })), line = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.0016, radius + 0.0016, length + 0.003, 10), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide }));
        core.position.y = line.position.y = y; plug.add(core, line);
      }
      const aura = new THREE.Mesh(new THREE.BufferGeometry(), glows(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), own, true));
      for (const m of [tube, edge, plug, aura]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
      aura.renderOrder = 13;
      return { ...way, tube, edge, plug, aura, own };
    });

    const glass = canvas(512, 96), v = glass.getContext("2d"), p = PALETTES.dive;
    v.fillStyle = "#24090f"; v.fillRect(0, 0, 512, 96); v.fillStyle = p.soft; v.fillRect(0, 0, 512, 9); v.fillStyle = "#8a939c"; v.fillRect(0, 89, 512, 7);
    v.fillStyle = p.main; v.strokeStyle = p.main; v.lineWidth = 4;
    const bar = (x, y, w, h) => { v.beginPath(); v.roundRect(x, y, w, h, Math.min(h / 2, 8)); v.fill(); };
    for (const side of [0, 1]) {
      const x = (n) => (side ? 512 - n : n), wide = (n, w) => (side ? x(n) - w : x(n));
      bar(wide(70, 84), 19, 84, 18); bar(wide(70, 62), 41, 62, 18); bar(wide(70, 92), 63, 92, 18); bar(wide(168, 22), 22, 22, 7); bar(wide(168, 22), 34, 22, 7); bar(wide(176, 11), 66, 11, 11);
      v.beginPath(); v.moveTo(x(166), 50); v.lineTo(x(204), 50); v.lineTo(x(222), 32); v.lineTo(x(256), 32); v.stroke();
    }
    this.visor = new THREE.Mesh(new THREE.CylinderGeometry(ROUND, ROUND, HIGH, 28, 1, true, -ARC / 2, ARC), new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(glass), { colorSpace: THREE.SRGBColorSpace }), side: THREE.DoubleSide, transparent: true, toneMapped: false }));
    this.rim = new THREE.Mesh(new THREE.CylinderGeometry(ROUND + 0.002, ROUND + 0.002, HIGH + 0.005, 28, 1, true, -ARC / 2 - 0.02, ARC + 0.04), new THREE.MeshBasicMaterial({ color: "#12202b", side: THREE.BackSide }));
    for (const m of [this.visor, this.rim]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
  }

  update(dt, time, pose) {
    const on = !!pose.deep, all = ARRIVE + WAIT + CLOSE;
    this.level = Math.max(0, Math.min(1, this.level + (on ? dt / all : -dt / LEAVE)));
    const shown = this.level > 0.004, grown = Math.min(1, (this.level * all) / ARRIVE), shut = Math.max(0, (this.level * all - ARRIVE - WAIT) / CLOSE);
    for (const c of this.cables) { c.tube.visible = c.edge.visible = shown; c.plug.visible = grown > 0.3; if (!shown) c.aura.visible = false; }
    this.visor.visible = this.rim.visible = shut > 0.02;
    for (const s of this.sparks) s.update(dt);
    if (!shown) { this.seated = false; return; }
    const seated = on ? grown >= 1 : this.seated && this.level > 0.9;
    this.beat *= Math.exp(-dt * 5);
    const head = this.body.bone("head"), turn = facing(head), at = position(head);
    this.cables.forEach((c, n) => {
      const end = new V3(...c.into).applyQuaternion(turn).add(at), out = new V3(...c.way).normalize().applyQuaternion(turn);
      const sway = new V3(Math.sin(time * 0.7 + n * 1.9) * 0.012, Math.sin(time * 0.9 + n) * 0.01, 0);
      const whole = new THREE.CatmullRomCurve3([new V3(...c.from), new V3(...c.from).lerp(new V3(...c.bow), 0.55).add(new V3(Math.sign(c.from[0]) * 0.03, 0, 0)), new V3(...c.bow).add(sway), end.clone().addScaledVector(out, 0.085), end.clone().addScaledVector(out, 0.03), end], false, "centripetal");
      const part = grown >= 1 ? whole : new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, k) => whole.getPoint((k / 11) * Math.max(0.05, grown))));
      const lit = Math.min(1, shut), run = ((time / TAKES + AHEAD[n]) % 1) * LAP - 0.05;
      c.own.at.value = run; c.own.lit.value = lit; c.own.flow.value = time; c.aura.visible = lit > 0.02;
      for (const [mesh, radius, round] of [[c.tube, THICK, AROUND], [c.edge, THICK + 0.0026, AROUND], [c.aura, THICK * WIDE, 16]]) {
        if (mesh === c.aura && !c.aura.visible) continue;
        mesh.geometry.dispose(); const tube = mesh.geometry = new THREE.TubeGeometry(part, PARTS, radius, round); if (mesh === c.aura) continue;
        const count = tube.attributes.position.count, colour = new Float32Array(count * 4).fill(1);
        for (let i = 0; i < count; i++) colour[i * 4 + 3] = Math.min(1, (tube.attributes.uv.getX(i) * grown) / 0.3) ** 1.5;
        tube.setAttribute("color", new THREE.BufferAttribute(colour, 4));
      }
      const arrives = lit * Math.max(wave(1 - run), wave(1 - run - LAP));
      c.plug.children.forEach((m, k) => { if (k % 2 === 0) m.material.color.set(k ? "#40586a" : "#b8dbe6").lerp(RED, arrives); }); this.beat = Math.max(this.beat, arrives);
      const tip = part.getPoint(1), way = part.getTangent(1).negate();
      c.plug.position.copy(tip); c.plug.quaternion.setFromUnitVectors(new V3(0, 1, 0), way);
    });
    if (seated && !this.seated) this.sparks.forEach((s, n) => s.burst(this.cables[n].plug.position));
    this.seated = seated;
    for (const m of [this.visor, this.rim]) { m.position.copy(new V3(...EYES).applyQuaternion(turn).add(at)); m.quaternion.copy(turn); m.scale.set(1, Math.max(0.02, Math.min(1, shut)), 1); }
    this.visor.material.opacity = 0.97; this.visor.material.color.setScalar(0.85 + 0.55 * this.beat);
  }
}
