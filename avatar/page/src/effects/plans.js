// Small models that turn before the options of the menu. Five of them are drawn by lot each time the menu opens.
import * as THREE from "three";
import { blocks } from "./blocks.js";
import { gain } from "../shared.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion, UP = new V3(0, 1, 0), MOST = 26;
const range = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const cube = (x, y, z, size) => ({ at: new V3(x, y, z), size: new V3(size, size, size) });
const bar = (x, y, z, w, h, d) => ({ at: new V3(x, y, z), size: new V3(w, h, d) });
const rod = (a, b) => ({ at: a.clone().lerp(b, 0.5), size: new V3(0.035, a.distanceTo(b), 0.035), turn: new Quat().setFromUnitVectors(UP, b.clone().sub(a).normalize()), thin: true });
const net = (dots, lines, size) => [...dots.map(([x, y, z], i) => cube(x, y, z, i ? size : size * 1.4)), ...lines.map(([a, b]) => rod(new V3(...dots[a]), new V3(...dots[b])))];

// Everything lies within -0.5 to 0.5.
export const PLANS = [
  { title: "step by step", parts: range(6, (i) => bar(-0.4 + i * 0.16, -0.42 + i * 0.07, 0, 0.15, 0.16 + i * 0.14, 0.4)) },
  { title: "skyline", parts: range(9, (i) => { const h = [0.35, 0.8, 0.5, 0.95, 0.6, 0.3, 0.45, 0.7, 0.9][i]; return bar(((i % 3) - 1) * 0.3, h / 2 - 0.5, (Math.floor(i / 3) - 1) * 0.3, 0.2, h, 0.2); }) },
  { title: "graph", parts: net([[0, 0.05, 0], [-0.4, 0.3, 0.2], [0.42, 0.25, 0.1], [-0.3, -0.35, -0.25], [0.3, -0.4, 0.25], [0.05, 0.45, -0.35], [0.1, -0.1, 0.45]], [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 5], [2, 4], [3, 6]], 0.15) },
  { title: "layers", parts: range(4, (i) => bar(0, -0.4 + i * 0.27, 0, 0.85 - i * 0.12, 0.09, 0.6 - i * 0.08)) },
  { title: "rebuild", parts: range(8, (i) => cube((i % 2 ? 1 : -1) * 0.23, (i & 2 ? 1 : -1) * 0.23, (i & 4 ? 1 : -1) * 0.23, 0.32)), breathe: 1 },
  { title: "loop", parts: range(12, (i) => ({ ...cube(Math.sin((i * Math.PI) / 6) * 0.42, Math.cos((i * Math.PI) / 6) * 0.42, 0, 0.14), turn: new Quat().setFromAxisAngle(new V3(0, 0, 1), (-i * Math.PI) / 6) })), chase: 1 },
  { title: "tree", parts: net([[0, 0.45, 0], [-0.28, 0.08, 0.12], [0.28, 0.08, -0.12], [-0.42, -0.36, 0.3], [-0.14, -0.36, -0.12], [0.16, -0.36, 0.14], [0.44, -0.36, -0.28]], [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]], 0.14) },
  { title: "pyramid", parts: [...range(9, (i) => cube(((i % 3) - 1) * 0.29, -0.36, (Math.floor(i / 3) - 1) * 0.29, 0.25)), ...range(4, (i) => cube((i % 2) * 0.29 - 0.145, -0.07, (i >> 1) * 0.29 - 0.145, 0.25)), cube(0, 0.22, 0, 0.25)] },
  { title: "helix", parts: range(20, (i) => { const a = (i >> 1) * 0.62 + (i % 2) * Math.PI; return cube(Math.cos(a) * 0.32, -0.47 + (i >> 1) * 0.104, Math.sin(a) * 0.32, 0.11); }) },
  { title: "merge", parts: net([[0, -0.05, 0], [-0.42, 0.38, 0.1], [0, 0.42, -0.2], [0.42, 0.38, 0.1], [0, -0.45, 0]], [[1, 0], [2, 0], [3, 0], [0, 4]], 0.16) },
];

export class Plans {
  constructor(scene, screens) { this.screens = screens; this.mesh = blocks(scene, 5 * MOST, 12); this.spin = new Array(5).fill(0); this.heat = new Array(5).fill(0); }

  update(dt, time, pose, camera) {
    const { info, colours, layout, panels, shown, level } = this.screens;
    this.mesh.visible = layout === "menu" && level > 0.02;
    if (!this.mesh.visible) return;
    this.mesh.renderOrder = camera.position.z > 0 ? 12 : 9; // the models stand on the outer side of the cards
    const main = new THREE.Color(colours.main), soft = new THREE.Color(colours.soft), hot = new THREE.Color("#ffffff"), m = new THREE.Matrix4(), none = new V3();
    for (let n = 0; n < 5; n++) {
      const p = panels["option" + n], seen = info.view === n, plan = PLANS[info.plans[n]];
      this.heat[n] += ((seen ? 1 : 0) - this.heat[n]) * gain(dt, 7); this.spin[n] += dt * (0.55 + 1.5 * this.heat[n]);
      // Once she has touched it, the model draws together into the mark on the card.
      const left = seen ? Math.max(0, 1 - info.picked / 0.22) : 1, size = p.at && plan ? p.at[5] * 0.56 * (1 + 0.16 * this.heat[n]) * left * (p.clear ?? 1) * shown : 0;
      const spot = p.at && this.screens.card(p.at, 0, 0.1, 0.05 + 0.02 * this.heat[n]), whole = new Quat().setFromEuler(new THREE.Euler(0.42, this.spin[n] + n, 0)); if (spot) whole.premultiply(spot.turn);
      for (let i = 0; i < MOST; i++) {
        const part = plan?.parts[i], k = n * MOST + i;
        if (!part || size < 0.001) { this.mesh.setMatrixAt(k, m.compose(none, new Quat(), none)); continue; }
        const grow = plan.breathe ? 1.05 + 0.18 * Math.sin(time * 1.6 + n) : 1, lit = plan.chase ? Math.max(0, 1 - ((time * 9 - i + 120) % 12) / 4) : 0;
        const place = part.at.clone().multiplyScalar(size * grow).applyQuaternion(whole).add(spot.place);
        this.mesh.setMatrixAt(k, m.compose(place, part.turn ? whole.clone().multiply(part.turn) : whole, part.size.clone().multiplyScalar(size)));
        this.mesh.setColorAt(k, main.clone().lerp(soft, part.thin ? 0.1 : 0.35).lerp(hot, Math.min(1, this.heat[n] * 0.6 + lit * 0.6)));
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.material.opacity = 0.95 * Math.min(1, level * 1.3);
  }
}
