// The crackle of a snap of her fingers.
import * as THREE from "three";
import { Sparks } from "./sparks.js";
import { position } from "../shared.js";

export class Snap {
  constructor(scene, body) { this.body = body; this.sparks = new Sparks(scene); this.sparks.arcs.scale.set(0.13, 0.13, 1); this.done = false; }

  update(dt, time, pose) {
    if (pose.crack && !this.done) this.sparks.burst(position(this.body.bone(pose.crack + "MiddleDistal")).add(new THREE.Vector3(0, 0.015, 0.02)));
    this.done = !!pose.crack; this.sparks.update(dt);
  }
}
