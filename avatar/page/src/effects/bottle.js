// A bottle of water in her right hand.
import * as THREE from "three";
import { facing, position, gain } from "../shared.js";

const V3 = THREE.Vector3;

export class Bottle {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.full = 1; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    const part = (top, bottom, length, y, color, opacity = 1, side = THREE.FrontSide, order = 0) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, length, 20), new THREE.MeshBasicMaterial({ color, side, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })); m.position.y = y; m.renderOrder = order; this.group.add(m); return m;
    };
    // Its middle is in her palm, its mouth at 0.115.
    part(0.0272, 0.0272, 0.1384, -0.02, "#241522", 1, THREE.BackSide); part(0.0122, 0.0272, 0.0312, 0.064, "#241522", 1, THREE.BackSide); part(0.0122, 0.0122, 0.0372, 0.096, "#241522", 1, THREE.BackSide);
    part(0.026, 0.026, 0.136, -0.02, "#d8f1fb"); part(0.011, 0.026, 0.028, 0.062, "#c4e8f7"); part(0.0109, 0.0109, 0.02, 0.085, "#d8f1fb"); part(0.0112, 0.0112, 0.02, 0.1045, "#2f7fe0");
    this.water = part(0.0262, 0.0262, 0.1, -0.036, "#6cc6ee"); part(0.0266, 0.0266, 0.042, -0.012, "#2f7fe0"); part(0.0268, 0.0268, 0.008, -0.012, "#ffffff");
    part(0.004, 0.004, 0.1, -0.02, "#ffffff", 0.55).position.set(0.013, -0.02, 0.0225);
  }

  update(dt, time, pose) {
    if (pose.bottle && this.level < 0.05) this.full = 1;
    this.level += ((pose.bottle ? 1 : 0) - this.level) * gain(dt, 9); this.group.visible = this.level > 0.04;
    if (!this.group.visible) return;
    const side = pose.mirror ? "left" : "right", hand = this.body.bone(side + "Hand"), turn = facing(hand);
    if (pose[side].hold && pose.gulp) this.full = Math.max(0.3, this.full - dt * 0.12);
    this.water.scale.y = this.full; this.water.position.y = -0.086 + 0.05 * this.full;
    this.group.position.copy(new V3(...this.body.bottle.palm).multiply(new V3(pose.mirror ? -1 : 1, 1, 1)).applyQuaternion(turn).add(position(hand)));
    this.group.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(0, 0, 1).applyQuaternion(turn)); this.group.scale.setScalar(this.level);
  }
}
