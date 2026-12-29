// The progress bar of a wait: blocks that stand out of the small window that goes behind her with her screens. They fill one by one, and once the work is
// done they turn green and a wave runs through them.
import * as THREE from "three";
import { blocks } from "./blocks.js";
import { gain } from "../shared.js";

const COUNT = 24, green = new THREE.Color("#5ff09a"), white = new THREE.Color("#ffffff");

export class Bar {
  constructor(scene, screens) {
    this.screens = screens; this.grown = new Array(COUNT).fill(0);
    this.blocks = blocks(scene, COUNT, 12);
  }

  update(dt, time, pose, camera) {
    const { info, colours, layout, shown } = this.screens, at = this.screens.panels.waiting.at;
    this.blocks.visible = layout === "wait" && !!at && shown > 0.02;
    if (!this.blocks.visible) { this.grown.fill(0); return; }
    this.blocks.renderOrder = camera.position.z > 0 ? 12 : 9;
    const done = info.doneFor > 0 && info.progress > 0.98, main = new THREE.Color(colours.main), hot = new THREE.Color(colours.hot), dim = main.clone().multiplyScalar(0.38), m = new THREE.Matrix4(), wide = (Math.abs(at[3]) * 0.92) / COUNT;
    for (let i = 0; i < COUNT; i++) {
      const full = info.progress * COUNT - i; // above 1 full, between 0 and 1 the one that is filling
      this.grown[i] += (Math.max(0, Math.min(1, full)) - this.grown[i]) * gain(dt, 9);
      const k = this.grown[i], next = full > 0 && full < 1 && !done, wave = done ? Math.max(0, 1 - Math.abs(info.doneFor * 2.6 - 0.35 - i / COUNT) / 0.16) : 0;
      const deep = 0.006 + 0.045 * k + 0.04 * wave, tall = at[4] * (0.13 + 0.035 * k + 0.05 * wave), u = ((i + 0.5) / COUNT - 0.5) * 0.92;
      const { place, turn } = this.screens.point(at, u, -0.335, deep / 2 + 0.004, this.screens.panels.waiting.frame); // on the circle its screen hangs on, which goes round behind her with the others
      this.blocks.setMatrixAt(i, m.compose(place, turn, new THREE.Vector3(wide * 0.74, tall, deep).multiplyScalar(0.3 + 0.7 * shown)));
      this.blocks.setColorAt(i, done ? green.clone().lerp(white, wave * 0.7) : dim.clone().lerp(hot, next ? k * (0.6 + 0.4 * Math.sin(time * 8)) : k * k));
    }
    this.blocks.instanceMatrix.needsUpdate = this.blocks.instanceColor.needsUpdate = true; this.blocks.material.opacity = shown * 0.96;
  }
}
