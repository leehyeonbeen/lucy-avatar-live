// A plain skeleton in world axes, in a T-pose when nothing is turned. The body moves this one, and apply() hands it to the
// model, whichever way the file faces (VRM 0.x looks backwards) and whichever optional bones it leaves out.
import * as THREE from "three";

const PARENTS = { spine: "hips", chest: "spine", upperChest: "chest", neck: "upperChest", head: "neck", leftShoulder: "upperChest", rightShoulder: "upperChest" };

export class Rig {
  constructor(vrm) {
    const h = vrm.humanoid, node = (name) => h.getNormalizedBoneNode(name), at = (n) => n.getWorldPosition(new THREE.Vector3());
    vrm.scene.updateWorldMatrix(true, true);
    this.model = {}; this.bones = {}; this.root = new THREE.Object3D();
    this.facing = node("hips").getWorldQuaternion(new THREE.Quaternion()); this.back = this.facing.clone().invert();
    const spot = {};
    const add = (name, parent, place) => { const b = new THREE.Object3D(); b.name = name; spot[name] = place; b.position.copy(place).sub(parent ? spot[parent] : new THREE.Vector3()); (parent ? this.bones[parent] : this.root).add(b); this.bones[name] = b; };
    add("hips", null, at(node("hips")));
    for (const [name, parent] of Object.entries(PARENTS)) add(name, parent, node(name) ? at(node(name)) : spot[parent].clone());
    const rest = Object.keys(h.normalizedHumanBones).filter((name) => node(name) && !this.bones[name] && !/Eye|jaw/.test(name));
    const above = (name) => { for (let n = node(name).parent; n; n = n.parent) { const p = Object.keys(h.normalizedHumanBones).find((k) => node(k) === n); if (p) return p; } return "hips"; };
    while (rest.length) {
      const name = rest.shift(), side = name.startsWith("left") ? "left" : "right", parent = /UpperArm$/.test(name) ? side + "Shoulder" : above(name);
      if (this.bones[parent]) add(name, parent, at(node(name))); else rest.push(name);
    }
    this.names = Object.keys(this.bones);
    for (const name of this.names) if (node(name)) this.model[name] = node(name);
    this.hips = node("hips");
  }

  apply() {
    for (const name in this.model) {
      const q = this.bones[name].quaternion.clone();
      for (let p = this.bones[name].parent; p.name && !this.model[p.name]; p = p.parent) q.premultiply(p.quaternion); // turns of bones the model lacks
      this.model[name].quaternion.copy(this.back).multiply(q).multiply(this.facing);
    }
    this.hips.position.copy(this.bones.hips.position); this.hips.parent.updateWorldMatrix(true, false); this.hips.parent.worldToLocal(this.hips.position);
  }
}
