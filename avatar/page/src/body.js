// Moves the bones. A pose says where things should be; springs carry them there, each part at its own pace,
// so the hips start, the chest and head follow and the hands arrive last.
import * as THREE from "three";
import { Rig } from "./rig.js";
import { facing, position, gain } from "./shared.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion;
const FINGERS = ["Index", "Middle", "Ring", "Little"], JOINTS = [["Proximal", 1.25], ["Intermediate", 1.6], ["Distal", 1.0]];
const BALL = new V3(0, -0.092, 0.105); // from the ankle to the ball of the foot, which stays down when the heel lifts
// Where her feet stand: right, ahead in metres and turned in radians. Flat and close together, unlike the model's.
const FEET = { left: [0.086, 0.0, 0.36], right: [-0.088, 0.035, -0.16] };
const FLATTER = 1.1; // her level mouth goes a little beyond its shape when she is cross; from 1.2 on its corners become fangs
const LIDS = 0.18; // how far her lids hang when nothing moves her
const FACES = ["aa", "ih", "ou", "ee", "oh", "happy", "angry", "surprised", "blink", "think", "wink", "wince", "flat", "short"];

const turned = (x, y, z) => new Quat().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));
const mirror = (v, side) => new V3(side === "left" ? v[0] : -v[0], v[1], v[2]);

function spring(hz, damping, start) { return { x: [...start], v: start.map(() => 0), goal: [...start], hz, damping }; }

// The goal itself moves over gradually, so a movement gathers speed before it slows down instead of starting at full force.

// A heart, a fifth of a metre wide: where its line is at the angle a, from its middle. It is drawn by hand: its line wavers and
// does not end where it began, one half is larger than the other, and it leans. own: how, for this one; no two are alike.
const heart = (a, [one, two, lean, larger]) => {
  const p = new V3(16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), 0);
  p.multiplyScalar(1 + 0.05 * Math.sin(2.3 * a + one) + 0.028 * Math.sin(5.7 * a + two));
  p.x *= p.x > 0 ? 1 + larger : 1 - larger; p.y += larger * 7 * Math.sin(a);
  return p.applyAxisAngle(new V3(0, 0, 1), lean).multiplyScalar(0.007);
};
const byHand = () => [Math.random() * 6.28, Math.random() * 6.28, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.16];

function follow(s, goal, dt, speed = 1) {
  const w = 2 * Math.PI * s.hz * speed, steps = Math.max(1, Math.ceil(dt / 0.006)), h = dt / steps;
  for (let n = 0; n < steps; n++) for (let i = 0; i < s.x.length; i++) {
    s.goal[i] += (goal[i] - s.goal[i]) * (1 - Math.exp(-h * w * 1.15));
    s.v[i] += (w * w * (s.goal[i] - s.x[i]) - 2 * s.damping * w * s.v[i]) * h;
    s.x[i] += s.v[i] * h;
  }
  return s.x;
}

// The outline of a part of her body around the length of its bone, measured on the model.
class Shell {
  constructor(points) {
    const low = Math.min(...points.map((p) => p.y)), high = Math.max(...points.map((p) => p.y));
    this.low = low; this.high = high; this.x = this.z = 0;
    for (const p of points) { this.x += p.x / points.length; this.z += p.z / points.length; }
    this.rows = Array.from({ length: Math.ceil((high - low) / 0.025) + 1 }, () => new Array(24).fill(0));
    for (const p of points) {
      const row = this.rows[Math.round((p.y - low) / 0.025)], x = p.x - this.x, z = p.z - this.z, at = Math.round(this.sector(x, z)) % 24;
      row[at] = Math.max(row[at], Math.hypot(x, z));
    }
    for (const row of this.rows) for (let n = 0; n < 24; n++) row.forEach((r, i) => { if (!r) row[i] = (row[(i + 23) % 24] + row[(i + 1) % 24]) / 2; }); // sectors without a point
  }

  sector(x, z) { return ((Math.atan2(x, z) / Math.PI) * 12 + 24) % 24; }

  // Distance from the middle to the surface.
  far(y, x, z) {
    const v = Math.max(0, Math.min(this.rows.length - 1.001, (y - this.low) / 0.025)), a = this.sector(x, z), i = Math.floor(v), k = Math.floor(a), f = v - i, g = a - k;
    const row = (r) => r[k % 24] * (1 - g) + r[(k + 1) % 24] * g;
    return row(this.rows[i]) * (1 - f) + row(this.rows[i + 1]) * f;
  }

  // The way out for a point that is less than gap away from the surface. side: 1 or -1, where a point near the middle leaves.
  out(p, gap, side) {
    const edge = Math.min(1, (p.y - this.low + 0.01) / 0.05, (this.high + 0.01 - p.y) / 0.05);
    const x = p.x - this.x, z = p.z - this.z, inside = (s, u, w) => this.far(p.y, x + u * s, z + w * s) + gap - Math.hypot(x + u * s, z + w * s);
    if (edge <= 0 || inside(0, 0, 0) <= 0) return null;
    const length = Math.hypot(x + side * 0.07, z) || 1, u = (x + side * 0.07) / length, w = z / length;
    let s = 0, before = inside(0, u, w);
    for (; s < 0.4; s += 0.01) {
      const next = inside(s + 0.01, u, w);
      if (next <= 0) { s += 0.01 * before / (before - next); break; }
      before = next;
    }
    return new V3(u * s * edge, 0, w * s * edge);
  }
}

// The next step of a turn that has a way to go: quicker the longer it is, never faster than most, and always the short way round.
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How a touch pushes her: speeds given to the head [down, turn, tilt], the spine [forward, turn, tilt] and the hips [aside, up, ahead].
// Only the first three startle her, and her thigh a little: there also the shoulders [up], the hand on that side and the other one [outwards, up, ahead], and her
// face. Anywhere else she hardly stirs.
const SHOVES = {
  chest: [[2.8, 0, 0], [-3.8, -1.8, 0], [0, 0, -0.7], 2.6, [-0.7, 2.4, 0.9], [-0.7, 2.1, 0.9]], // shrinks back, shoulders and arms up
  belly: [[3, 0, 0], [6, 0, 0.8], [0, -0.25, -1], 1.2, [-1, 0.6, 1.1], [-0.9, 0.5, 1]], // folds over it
  hips: [[1.6, 0, 0], [4.6, 0, 0], [0, 0.4, -1.4], 1.6, [-1.1, 0.3, 0.7], [-1.1, 0.3, 0.7]], // leaps back from the hips
  thigh: [[1.2, 0, 0], [3, 0.4, 0.5], [-0.25, 0.1, -0.8], 0.8, [-0.4, 0.1, 0.9], [-0.3, 0.2, 0.6]], // draws it back; it does not show in her face
  hair: [[3, 0, 1.2], [1, 0, 0.3], [0, -0.25, 0]], face: [[-0.4, -3, 1], [0, -0.6, 0.2], [-0.04, 0, -0.05]], back: [[-1.2, 0, 0], [1.2, 0.4, 0], [0, 0, -0.2]],
  shoulder: [[0, 0.8, 0.5], [0, -1.6, 0.5], [-0.08, 0, 0]], arm: [[0, 0.7, 0.4], [0, -1.4, 0.5], [-0.08, 0, 0]], hand: [[0.3, 0, 0.2], [0.15, -0.7, 0.2], [-0.03, 0, 0]], deck: [[0.5, 0.4, 0], [0.4, -0.5, 0.4], [-0.14, 0, -0.05]],
  leg: [[0.5, 0, 0], [0.3, 0, 0.7], [-0.2, -0.09, 0]], foot: [[0.7, 0, 0], [0.5, 0, 0], [0, 0.14, 0]],
};
// Follows a goal without overshooting and without a jerk, however the goal jumps. s: { x, v }, quick: how fast, in radians a second
function chase(s, goal, quick, dt) {
  const w = quick * dt; s.v.addScaledVector(goal.clone().sub(s.x), quick * w).multiplyScalar(1 / (1 + 2 * w + w * w)); s.x.addScaledVector(s.v, dt); return s.x;
}
const WRIST = 1.35; // how far a wrist bends, in radians
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (gap, dt, quick, most) => Math.max(-dt * most, Math.min(dt * most, wrap(gap) * gain(dt, quick)));

// Rotation that turns the T-pose hand so its fingers point along one direction with the palm along another.
function handTurn(side, fingers, palm) {
  const basis = (along, down) => {
    const x = along.clone().normalize(), y = down.clone().addScaledVector(x, -down.dot(x)).normalize();
    return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y));
  };
  const rest = basis(mirror([1, 0, 0], side), new V3(0, -1, 0));
  return new Quat().setFromRotationMatrix(basis(mirror(fingers, side), mirror(palm, side)).multiply(rest.invert()));
}

export class Body {
  // character: its settings (see characters/README.md). stand: turns of the pose it was modelled in, if that was not a
  // T-pose. soles: height of each ankle over a flat sole; measured when it is not given.
  constructor(vrm, character, stand = {}, soles) {
    this.vrm = vrm; this.character = character; this.rig = new Rig(vrm);
    this.stand = Object.fromEntries(this.rig.names.map((name) => [name, stand[name] ? new Quat(...stand[name]) : new Quat()]));
    for (const name of this.rig.names) this.bone(name).quaternion.copy(this.stand[name]);
    this.rig.root.updateWorldMatrix(true, true);
    this.home = this.bone("hips").position.clone();
    this.measure();
    soles ||= this.soles;
    this.joints = {}; this.feet = {}; this.rest = {}; this.hands = {}; this.legs = {};
    for (const name of ["hips", "chest"]) this.rest[name] = facing(this.bone(name)).invert();
    for (const side of ["left", "right"]) {
      const [x, z, turn] = FEET[side];
      this.feet[side] = { at: new V3(x, soles[side], z), turn: turned(0, turn, 0) };
      this.legs[side] = spring(1.5, 0.9, [0, 0, 0, 0, 0, 0]);
      this.hands[side] = {
        at: null, elbow: spring(1.5, 1, [0.4, 0, -1]), curl: spring(2.2, 1, [0.4, 0.4, 0.4, 0.4, 0.2]), slow: new Quat(), turn: new Quat(),
      };
    }
    this.air = 0; this.shake = { left: 0, right: 0 }; this.steps = { left: 0, right: 0 }; this.raised = { left: 0, right: 0 }; this.started = 9;
    this.hair = [...(vrm.springBoneManager?.joints || [])].map((joint) => ({ joint, weight: joint.settings.gravityPower, down: joint.settings.gravityDir.clone() }));
    // From her right wrist to the filter of a cigarette between the first two fingers, in the T-pose.
    const joint = (name) => position(this.bone(name)).sub(position(this.bone("rightHand"))).applyQuaternion(facing(this.bone("rightHand")).invert());
    this.filter = joint("rightIndexIntermediate").add(joint("rightMiddleIntermediate")).multiplyScalar(0.5).add(new V3(0, -0.024, 0));
    // A bottle lies across her right palm; its mouth is on the side of the thumb.
    const palm = joint("rightMiddleProximal").multiplyScalar(0.86).add(new V3(0, -0.036, -0.004)); this.bottle = { palm: palm.toArray(), mouth: palm.clone().add(new V3(0, 0, 0.116)) };
    this.hips = spring(1.05, 0.85, [0, 0, 0]); this.lean = spring(1.05, 0.85, [0, 0, 0]);
    this.spine = spring(1.3, 0.8, [0, 0, 0]); this.shrug = spring(1.6, 0.8, [0, 0]);
    this.head = spring(1.55, 0.82, [0, 0, 0]); this.gaze = spring(5, 1, [0, 0]);
    this.along = spring(1.7, 1, [0, 0, 0, 0, 0]); // see goAlong()
    this.face = spring(2.6, 1, FACES.map(() => 0));
    for (const bind of vrm.expressionManager.getExpression("flat")?.binds || []) bind.weight *= FLATTER;
    this.lookTarget = new THREE.Object3D();
    this.blinkAt = 1.5; this.sway = 1; this.saccade = [0, 0, 0]; this.chestLook = 0;
  }

  bone(name) { return this.rig.bones[name]; }

  // Outlines of her head, trunk and thighs, which arms and hands stay out of. The model was made in the standing pose.
  measure() {
    const parts = { hips: ["hips"], chest: ["spine", "chest", "upperChest"], leftUpperLeg: ["leftUpperLeg"], rightUpperLeg: ["rightUpperLeg"], head: ["head"] };
    const owner = {}, points = {}, back = {}, low = { left: Infinity, right: Infinity };
    for (const [part, names] of Object.entries(parts)) {
      points[part] = []; back[part] = this.bone(part).matrixWorld.clone().invert();
      for (const name of names) { const node = this.vrm.humanoid.getRawBoneNode(name); if (node) owner[node.name] = part; }
    }
    for (const side of ["left", "right"]) for (const name of ["Foot", "Toes"]) { const node = this.vrm.humanoid.getRawBoneNode(side + name); if (node) owner[node.name] = side; }
    this.rig.apply(); this.vrm.humanoid.update(); this.vrm.scene.updateMatrixWorld(true);
    const loose = this.character.loose && new RegExp(this.character.loose), at = new V3(); // things that hang on her and do not count as her body
    this.vrm.scene.traverse((o) => {
      if (!o.isSkinnedMesh || loose?.test(o.name) || loose?.test(o.parent.name)) return;
      const { position: all, skinIndex, skinWeight } = o.geometry.attributes, bones = o.skeleton.bones.map((b) => owner[b.name]);
      for (let i = 0; i < all.count; i++) {
        const share = {};
        for (let k = 0; k < 4; k++) { const part = bones[skinIndex.getComponent(i, k)]; if (part) share[part] = (share[part] || 0) + skinWeight.getComponent(i, k); }
        for (const part in share) {
          if (share[part] <= (part === "chest" ? 0.6 : part === "head" ? 0.9 : 0.3)) continue;
          o.getVertexPosition(i, at).applyMatrix4(o.matrixWorld);
          if (part in low) low[part] = Math.min(low[part], at.y); else points[part].push(at.clone().applyMatrix4(back[part]));
        }
      }
    });
    this.soles = Object.fromEntries(Object.entries(low).map(([side, y]) => [side, position(this.bone(side + "Foot")).y - y]));
    this.shells = Object.fromEntries(Object.entries(points).map(([part, list]) => [part, new Shell(list)]).filter(Boolean));
  }

  // The furthest any of her parts would push a point that is inside of it, or null. head: how much her head does so, 0 to 1
  escape(p, gap, side, head = 1) {
    let most = null;
    for (const part in this.shells) {
      if (!head && part === "head") continue; // something has to reach her lips
      const { to, turn } = this.frames[part], push = this.shells[part].out(p.clone().applyMatrix4(to), gap, /Leg/.test(part) ? 0 : side === "left" ? 1 : -1);
      if (push && part === "head") push.multiplyScalar(head);
      if (push && (!most || push.length() > most.length())) most = push.applyQuaternion(turn);
    }
    return most;
  }

  // Turns a bone so that the direction from -> to becomes the direction from -> goal.
  aim(node, from, to, goal) {
    const turn = new Quat().setFromUnitVectors(to.clone().sub(from).normalize(), goal.clone().sub(from).normalize());
    node.quaternion.copy(facing(node.parent).invert().multiply(turn).multiply(facing(node)));
    node.updateWorldMatrix(false, true);
  }

  // Two-bone IK: where the elbow or knee and the end of the limb go, with the joint pointing along out.
  // The joint of a named limb swings around at its own pace, because its direction is unsteady while the limb is almost straight.
  limb(s, a, b, goal, out, give, name, pace) {
    const line = goal.clone().sub(s), soft = (a + b) * give, full = (a + b) * 0.9995 - soft;
    let d = Math.max(Math.abs(a - b) + 0.01, line.length());
    if (d > full) d = full + soft * (1 - Math.exp((full - d) / soft)); // straightens gradually, or the joint would snap
    line.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const side = out.clone().addScaledVector(line, -out.dot(line)).normalize(), before = name && this.joints[name]; let swing = 0;
    if (before) {
      const old = before.side.clone().applyQuaternion(new Quat().setFromUnitVectors(before.line, line));
      const angle = Math.atan2(old.clone().cross(side).dot(line), old.dot(side)), most = pace * 0.55;
      // An elbow may stop at once, but it gathers speed gradually.
      const step = Math.max(-most, Math.min(most, angle * (1 - Math.exp(-pace)))), had = /Leg/.test(name) ? most : Math.max(0, before.swing * Math.sign(step)) + pace * 0.09;
      swing = Math.sign(step) * Math.min(Math.abs(step), had); side.copy(old.applyAxisAngle(line, swing));
    }
    if (name) this.joints[name] = { side: side.clone(), line: line.clone(), swing };
    return { side, joint: s.clone().addScaledVector(line, along).addScaledVector(side, Math.sqrt(Math.max(0, a * a - along * along))), end: s.clone().addScaledVector(line, d) };
  }

  bend(upper, lower, end, to) {
    this.aim(upper, position(upper), position(lower), to.joint);
    this.aim(lower, position(lower), position(end), to.end);
  }

  // An elbow is a hinge: the upper arm is rolled until the forearm bends towards its inner side, wherever the elbow points.
  // It goes on from where the arm was a moment ago. Counted from the T-pose, an arm would flip over whenever it points the
  // other way, across her chest or behind her.
  hinge(side, upper, lower, hand, arm, body, dt) {
    const h = this.hands[side], out = new V3(side === "left" ? 1 : -1, 0, 0), axis = arm.joint.clone().sub(position(upper)).normalize();
    const wanted = arm.side.clone().negate(); wanted.addScaledVector(axis, -wanted.dot(axis)).normalize();
    let now;
    if (h.upper) {
      const held = body.clone().multiply(h.upper); now = new Quat().setFromUnitVectors(out.clone().applyQuaternion(held), axis).multiply(held);
      const inner = new V3(0, 0, 1).applyQuaternion(now); now.premultiply(new Quat().setFromAxisAngle(axis, ease(Math.atan2(inner.clone().cross(wanted).dot(axis), inner.dot(wanted)), dt, 14, 8)));
    } else { const x = axis.clone().multiplyScalar(out.x); now = new Quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, wanted.clone().cross(x), wanted)); }
    h.upper = body.clone().invert().multiply(now);
    upper.quaternion.copy(facing(upper.parent).invert().multiply(now)); upper.updateWorldMatrix(false, true);
    this.aim(lower, position(lower), position(hand), arm.end);
  }

  // How far a bone is turned away from the standing pose. Hand targets turn with it.
  turnOf(name) {
    if (name === "head" || name === "neck") return facing(this.bone("head"));
    return this.rest[name] ? facing(this.bone(name)).multiply(this.rest[name]) : new Quat();
  }

  update(pose, dt, time, live) {
    const speed = pose.speed || 1, bone = (name) => this.bone(name);
    this.sway += ((pose.sway ?? 1) - this.sway) * gain(dt, 2);
    const shift = (Math.sin(time * 0.52) * 0.75 + Math.sin(time * 0.23 + 1) * 0.25) * this.sway;
    const breath = Math.sin(time * 1.65), drift = Math.sin(time * 0.31) * this.sway;

    // Floating: she leaves the floor, and her hair drifts upwards.
    this.air += ((pose.float || 0) - this.air) * gain(dt, 1.6);
    this.height = this.air * (0.13 + Math.sin(time * 1.4) * 0.014);
    // The strand between her fingers goes with them.
    const busy = ["left", "right"].find((side) => pose[side].fiddle), pinch = busy && position(this.bone(busy + "IndexDistal"));
    for (const { joint, weight, down } of this.hair) {
      const way = pinch && pinch.clone().sub(position(joint.bone)), near = way ? Math.max(0, 1 - way.length() / 0.12) : 0;
      joint.settings.gravityPower = weight - this.air * 0.3 + near * 0.9; joint.settings.gravityDir.copy(near ? down.clone().lerp(way.normalize(), Math.min(1, near * 1.6)).normalize() : down);
    }
    const hips = follow(this.hips, pose.hips, dt, speed), lean = follow(this.lean, pose.turn, dt, speed);
    const spine = follow(this.spine, pose.spine, dt, speed), shrug = follow(this.shrug, pose.shrug, dt, speed), along = this.goAlong(dt, pose);
    bone("hips").position.set(this.home.x + hips[0] + shift * 0.012, this.home.y + this.height + hips[1] - 0.007 - Math.abs(shift) * 0.002, this.home.z + hips[2] + drift * 0.004);
    bone("hips").quaternion.copy(this.stand.hips).premultiply(turned(lean[0], lean[1] + drift * 0.03, lean[2] + shift * 0.022));
    const bendBack = (name, share, x, y, z) => bone(name).quaternion.copy(this.stand[name]).multiply(turned(spine[0] * share + x, spine[1] * share + y, spine[2] * share + z));
    this.chestLook += (live.look[0] * (pose.follow ?? 1) - this.chestLook) * gain(dt, 5); // her chest turns with her head, never alone
    bendBack("spine", 0.42, breath * 0.004, 0, -shift * 0.012);
    bendBack("chest", 0.38, -breath * 0.011 + along[0] * 0.6, drift * 0.02 + this.chestLook * 0.05 + along[1] * 0.6, -shift * 0.014 + along[2] * 0.6);
    bendBack("upperChest", 0.2, -breath * 0.008 + along[0] * 0.4, along[1] * 0.4, along[2] * 0.4);
    bone("leftShoulder").quaternion.copy(turned(0, 0, shrug[0] + breath * 0.012 + along[3]));
    bone("rightShoulder").quaternion.copy(turned(0, 0, -shrug[1] - breath * 0.012 - along[4]));
    this.rig.root.updateWorldMatrix(true, true);
    this.stepFeet(pose, dt, time, speed);
    this.frames = Object.fromEntries(Object.keys(this.shells).map((part) => [part, { to: bone(part).matrixWorld.clone().invert(), turn: facing(bone(part)) }]));
    this.turnHead(pose, dt, time, live, speed);
    for (const side of ["left", "right"]) this.moveHand(side, pose, dt, time, live, speed);
    this.showFace(pose, dt, time, live);
    this.rig.apply();
  }

  // An arm does not move by itself: chest, shoulders and head go along with a moving hand and come back when it rests.
  goAlong(dt, pose) {
    const [l, r] = ["left", "right"].map((side) => (this.hands[side].at?.v || [0, 0, 0]).map((v) => Math.max(-1.2, Math.min(1.2, v)))), much = pose.wire || pose.heart ? 0.3 : 1;
    return follow(this.along, [-0.025 * (l[1] + r[1]), 0.07 * (r[2] - l[2]) + 0.045 * (l[0] + r[0]), 0.055 * (l[1] - r[1]), 0.1 * l[1], 0.1 * r[1]].map((x) => x * much), dt);
  }

  // foot: up, out, ahead in metres, heel lift and turn in radians, and how far the knee points outwards.
  stepFeet(pose, dt, time, speed) {
    for (const side of ["left", "right"]) {
      this.shake[side] += ((pose.jiggle === side ? 1 : 0) - this.shake[side]) * gain(dt, 7);
      const f = follow(this.legs[side], pose[side + "Foot"], dt, speed), foot = this.bone(side + "Foot"), rest = this.feet[side];
      const turn = turned(0, side === "left" ? f[4] : -f[4], 0).multiply(rest.turn), pace = this.steps[side] += (Math.hypot(this.legs[side].v[1], this.legs[side].v[2]) - this.steps[side]) * gain(dt, 16), step = pace * (1 - smooth(0.02, 0.12, f[0])); // a foot that moves over leaves the floor, but not in one picture: her knee, nearly straight, would jump. One in the air has left it already
      const heel = Math.max(0, f[3]) + Math.min(0.3, step * 1.1) + this.air * 0.95 + 0.11 * this.shake[side] * (1 + Math.sin(time * 22)), tipped = turn.clone().multiply(turned(heel, 0, 0));
      this.raised[side] += (Math.max(Math.min(0.03, step * 0.09), 0.02 * smooth(0.012, 0.06, step)) - this.raised[side]) * gain(dt, 12); // even a slow one is a small step, not a slide
      const at = new V3(0, this.height, 0).add(rest.at).add(mirror([f[1], f[0] + this.raised[side], f[2]], side));
      at.add(BALL.clone().applyQuaternion(turn)).sub(BALL.clone().applyQuaternion(tipped));
      for (const part of ["UpperLeg", "LowerLeg"]) this.bone(side + part).quaternion.copy(this.stand[side + part]);
      this.bone(side + "UpperLeg").updateWorldMatrix(true, true);
      const upper = this.bone(side + "UpperLeg"), lower = this.bone(side + "LowerLeg"), hip = position(upper), knee = position(lower);
      this.bend(upper, lower, foot, this.limb(hip, hip.distanceTo(knee), knee.distanceTo(position(foot)), at, mirror([f[5], 0, 1], side), 0.012, side + "Leg", dt * 14 * speed));
      foot.quaternion.copy(facing(foot.parent).invert().multiply(tipped));
      this.bone(side + "Toes")?.quaternion.copy(turned(-heel * 0.8 * (1 - this.air), 0, 0));
    }
  }

  // Where she looks is given towards the viewer; the head goes part of the way and the eyes do the rest.
  turnHead(pose, dt, time, live, speed) {
    if (time > this.saccade[2]) this.saccade = [(Math.random() - 0.5) * 0.07, (Math.random() - 0.5) * 0.045, time + 0.6 + Math.random() * 2.2];
    const share = pose.follow ?? 1;
    const lookX = pose.look[0] + live.look[0] * share, lookY = pose.look[1] + live.look[1] * share;
    const nod = live.talk * (Math.sin(time * 2.1) * 0.018 + live.voice * 0.035);
    const h = follow(this.head, [pose.head[0] + live.faceDown - lookY * 0.5, pose.head[1] + lookX * 0.55, pose.head[2]], dt, speed);
    const along = this.along.x, wanted = turned(h[0] + nod + Math.sin(time * 0.47) * 0.008 + along[0] * 0.7, h[1] + live.talk * Math.sin(time * 1.3) * 0.02 + along[1] * 0.6, h[2] + Math.sin(time * 0.6) * 0.018 + along[2] * 0.7);
    const head = this.bone("head"), neck = this.bone("neck"), below = facing(neck.parent);
    neck.quaternion.copy(below.clone().invert().multiply(below.clone().slerp(wanted, 0.5)));
    neck.updateWorldMatrix(false, true);
    head.quaternion.copy(facing(neck).invert().multiply(wanted));
    head.updateWorldMatrix(false, true);
    const g = follow(this.gaze, [lookX + this.saccade[0], lookY + this.saccade[1]], dt), eyes = position(head);
    this.lookTarget.position.set(eyes.x + Math.sin(g[0]) * 2, eyes.y + 0.06 - live.faceDown * 2 + Math.tan(g[1]) * 2, eyes.z + Math.cos(g[0]) * 2);
  }

  // Where a watch sits on her left arm, and which way that arm runs.
  wrist() {
    const hand = position(this.bone("leftHand")), elbow = position(this.bone("leftLowerArm")), along = elbow.sub(hand).normalize(); return { at: hand.addScaledVector(along, 0.03), along };
  }

  moveHand(side, pose, dt, time, live, speed) {
    const p = pose[side], h = this.hands[side], chest = this.bone("chest"), base = position(chest), body = this.turnOf("chest");
    const from = p.from === "knee" ? side + "LowerLeg" : p.from, around = this.turnOf(from), phase = side === "left" ? 1.7 : 0;
    // A cigarette goes between her lips, at a corner of her mouth; the mouth of a bottle is set on them, in the middle.
    const mouth = this.character.mouth, onLips = this.character.lips || [0, mouth[1] - 0.004, mouth[2] + 0.014];
    const goal = position(this.bone(from)).add((p.hold ? ((m) => new V3(side === "left" ? -m[0] : m[0], m[1], m[2]))(p.hold === "bottle" ? onLips : mouth) : mirror(p.at, side)).applyQuaternion(around));
    if (p.work) goal.add(new V3(Math.sin(time * 1.9 + phase) * 0.018, Math.sin(time * 3.1 + phase * 2) * 0.012, Math.sin(time * 2.3 + phase) * 0.01).multiplyScalar(p.work));
    if (p.path) goal.add(new V3(Math.sin(time * p.path[2]) * p.path[0], Math.cos(time * p.path[2]) * p.path[1], 0)); // goes round, or to and fro
    if (p.heart) goal.add(heart(0, h.own ??= byHand())); else h.begun = h.asked = h.heart = h.own = undefined; // she draws a heart, from its dip
    if (p.wave) goal.x += Math.sin(time * 8.5) * 0.04 * p.wave;
    goal.y += live.talk * live.voice * 0.018 + Math.sin(time * 1.65 + phase) * 0.0025;
    if (p.taps) goal.copy(this.wrist().at).add(mirror(p.at, side)); // her fingertip goes to the watch
    if (p.hold === "nail" || p.taps) { // the tip of the first finger as it is bent now
      const last = this.bone(side + "IndexDistal"), before = this.bone(side + "IndexIntermediate"), tip = position(last), long = tip.clone().add(tip.clone().sub(position(before)).multiplyScalar(0.75)).sub(position(this.bone(side + "Hand")));
      h.nail ||= long.clone(); h.nail.lerp(long, p.taps ? 0.12 : 0.3); goal.sub(h.nail);
    } else if (p.hold) {
      // The way there is laid out for the hand as it will be turned in the end; turning on the way it would make the goal wander.
      const far = h.at ? smooth(0.02, 0.09, h.hold ?? 1) : 0, turn = h.turn.clone().slerp(around.clone().multiply(handTurn(side, p.fingers, p.palm)), far);
      const held = (p.hold === "bottle" ? this.bottle.mouth : this.filter).clone().multiply(new V3(side === "left" ? -1 : 1, 1, 1));
      goal.sub(held.clone().applyQuaternion(turn)); h.hold = h.at ? goal.clone().sub(base).distanceTo(new V3(...h.at.x)) : 1;
    }
    goal.sub(base);
    if (!pose.wire) { // an arm does not reach far out to her side
      const aside = new V3(side === "left" ? 1 : -1, 0, 0).applyQuaternion(body), over = goal.dot(aside) - 0.25; if (over > 0) goal.addScaledVector(aside, -over * 0.62);
    }
    const last = goal.clone();
    if (h.at) { // from behind her to her front, or back, a hand goes round by her side
      const own = body.clone().invert(), now = new V3(...h.at.x).applyQuaternion(own), to = goal.clone().applyQuaternion(own), out = side === "left" ? 1 : -1;
      // Raised over her head, an arm comes down in front of her side, and goes up the same way; straight down the forearm would turn right round.
      if (now.y > 0.3 && to.y < 0.14) goal.copy(new V3(0.25 * out, 0.12, 0.2).applyQuaternion(body));
      else if (now.z * to.z < 0 && Math.abs(to.z) > 0.03 && Math.min(now.y, to.y) < 0.1) goal.copy(new V3(0.27 * out, Math.min(-0.12, (now.y + to.y) / 2), now.x * out < 0.2 ? now.z * 0.6 : to.z).applyQuaternion(body)); // first out, then past her, low
      else if (now.y < 0.02 && to.y > 0.1 && now.z < 0.15 && !pose.wire) goal.copy(new V3(0.16 * out, Math.max(-0.2, Math.min(0.03, now.y + 0.17)), 0.25).applyQuaternion(body)); // forward first, so that the elbow bends, and then up in front of her; close past the shoulder the arm would fold up and the elbow go over the top
      else if (to.y > 0.36 && now.y < 0.12) goal.copy(new V3(0.23 * out, 0.24, 0.2).applyQuaternion(body));
    }
    if (!h.at) { h.at = spring(1.3, 0.8, goal.toArray()); h.slow.copy(body); h.turn.copy(body); }
    // The heart lies where her fingertip is as she begins, and stays there while she sways. Her hand is put on its line directly, in
    // p.heart seconds: through the spring it would come late and cut the lobes short, and the limit to her side would press one in.
    if (p.heart) {
      const tip = position(this.bone(side + "IndexDistal")), wrist = position(this.bone(side + "Hand")); h.asked ??= time;
      if (h.begun === undefined && (Math.hypot(...h.at.v) < 0.05 || time - h.asked > 0.6)) { h.begun = time; h.heart = tip.clone().sub(heart(0, h.own)); }
      if (h.begun !== undefined) {
        const to = h.heart.clone().add(heart(Math.min(1.07, (time - h.begun) / p.heart) * 2 * Math.PI, h.own)).sub(tip.sub(wrist)).sub(base).toArray();
        h.at.v = to.map((x, i) => (x - h.at.x[i]) / Math.max(dt, 0.001)); h.at.x = to; h.at.goal = [...to]; goal.fromArray(to);
      }
    }
    const upper = this.bone(side + "UpperArm"), lower = this.bone(side + "LowerArm"), hand = this.bone(side + "Hand");
    for (const node of [upper, lower, hand]) node.quaternion.identity();
    upper.updateWorldMatrix(true, true);
    const top = position(upper), elbow = position(lower), a = top.distanceTo(elbow), b = elbow.distanceTo(position(hand));
    const at = new V3(...(h.begun !== undefined ? h.at.x : follow(h.at, goal.toArray(), dt, speed))).add(base);
    // Past the shoulder the hand swings around in front of it. Straight past it the arm would fold up and the elbow whirl around.
    const reach = at.clone().sub(top), near = p.hold || p.stay ? 0.12 : 0.2, least = h.least = (h.least ?? near) + Math.max(-dt * 0.3, Math.min(dt * 0.12, near - (h.least ?? near))) * speed; // changes slowly, or the hand would be thrown
    if (reach.length() < least) at.copy(top).add(reach.add(mirror([0.03, 0, 0.11], side).applyQuaternion(body).multiplyScalar(1 - reach.length() / least)).setLength(least));
    // A hand that is to touch her head may do so once it is nearly there, and one that rests on her is laid on her there; on the way both keep off.
    // All of it changes little by little with the way that is left: where it was switched at a line, the hand trembled on that line.
    const left = last.distanceTo(new V3(...h.at.x)), apart = p.hold || p.stay ? smooth(0.06, 0.14, left) : 1; h.apart ??= apart;
    h.apart += Math.max(-dt * 3.5 * speed, Math.min(dt * 1.6 * speed, apart - h.apart)); // neither is a hand that leaves her head thrown off it
    const rests = p.rests ? 1 - smooth(0.015, 0.06, left) : 0, gap = (on, off) => off + (on - off) * rests, far = 0.012 * smooth(0.04, 0.12, left), clear = this.escape(at, gap(0.016, 0.03), side, h.apart);
    if (clear) at.add(clear);
    at.sub(base); h.eased ||= { x: at.clone(), v: new V3() }; chase(h.eased, at, 30 * speed, dt); // the way around her may change sides at once, the hand may not
    at.copy(h.eased.x).add(base);
    // Once the bottle is at her lips it stays there while it is tilted; the hand goes round its mouth without a delay.
    const lips = last.clone().add(base); h.kiss = p.hold === "bottle" && (h.kiss > 0 || at.distanceTo(lips) < 0.045) ? Math.min(1, (h.kiss || 0) + dt * 3) : 0; at.lerp(lips, h.kiss * h.kiss * (3 - 2 * h.kiss)); // drawn to them softly over the last centimetres, not with a jerk
    if (h.kiss === 1) { h.at = spring(1.3, 0.8, last.toArray()); h.eased.x.copy(last); h.eased.v.set(0, 0, 0); } // from here it goes on when the bottle leaves them
    // Where the elbow points is given for the hand at its place. On the way there it turns along with the arm, as if the arm went by her front;
    // the same direction all the way would lie on the other side of the arm for a while, and the elbow would go over the top.
    const pole = mirror(follow(h.elbow, p.elbow, dt, speed), side).applyQuaternion(body), ahead = new V3(0, 0, 1).applyQuaternion(body), there = last.clone().add(base).sub(top).normalize();
    pole.addScaledVector(there, -pole.dot(there)).applyQuaternion(new Quat().setFromUnitVectors(there, ahead)).applyQuaternion(new Quat().setFromUnitVectors(ahead, at.clone().sub(top).normalize()));
    let arm = this.limb(top, a, b, at, pole, 0.03, side + "Arm", dt * 9 * speed);
    const planned = at.clone();
    // Moves the arm out until fingers, palm, wrist, forearm and elbow are all outside of her body. A hand that touches her head may do
    // so, but nothing else of her: there only the elbow makes room.
    const tips = (h.tips || [[0.07, 0, 0], [0.13, 0, 0]].map(([x]) => new V3(side === "left" ? x : -x, 0, 0))).map((t) => t.clone().applyQuaternion(h.turn));
    for (let n = 0; n < 10; n++) {
      const fore = [[arm.joint.clone().lerp(arm.end, 0.7), 0.036], [arm.joint.clone().lerp(arm.end, 0.35), 0.042]], parts = [[arm.end, gap(0.016, 0.03)], ...tips.map((t) => [arm.end.clone().add(t), gap(0.002, 0.014 + far)]), ...(h.thumb ? [[arm.end.clone().add(h.thumb.clone().applyQuaternion(h.turn)), -0.008]] : []), ...fore]; // the outlines are a little wide: held off like a finger, the thumb would keep a resting hand away from her
      const furthest = (list, but) => list.map(([q, gap]) => this.escape(q, gap, side, but)).reduce((x, y) => (y && (!x || y.length() > x.length()) ? y : x), null);
      const push = furthest(parts, h.apart), aside = h.apart < 1 && furthest(fore, 1), bump = this.escape(arm.joint, 0.045, side);
      if (!push && !aside && !bump) break;
      if (push) at.add(push);
      const pole = arm.joint.clone().sub(top);
      if (bump) pole.add(bump);
      if (push) pole.addScaledVector(push, 0.5);
      if (aside) pole.addScaledVector(aside, 1.5 * (1 - h.apart));
      arm = this.limb(top, a, b, at, pole, 0.03);
    }
    // The correction comes and goes gradually, or the hand would twitch at the first touch.
    at.sub(planned); h.push ||= { x: new V3(), v: new V3() }; chase(h.push, at, (at.length() > h.push.x.length() ? 26 : 10) * speed, dt); // out quickly, back slowly
    const out = arm.joint.clone().sub(top).normalize(); h.out ||= out.clone(); // the elbow too, but by turning: a straight way between two directions leads through none
    h.out.applyQuaternion(new Quat().slerp(new Quat().setFromUnitVectors(h.out, out), 1 - Math.exp(-22 * speed * dt))).normalize();
    arm = this.limb(top, a, b, planned.add(h.push.x), h.out.clone(), 0.03, side + "ArmClear", dt * 16 * speed);
    this.hinge(side, upper, lower, hand, arm, body, dt * speed);

    // Without a direction for the fingers the hand goes on along the forearm.
    let along = facing(lower), wanted = along.clone(), twist = 0;
    if (p.fingers) {
      const swing = p.wave ? Math.sin(time * 8.5 - 0.5) * 0.3 * p.wave : 0;
      wanted = around.clone().multiply(handTurn(side, [p.fingers[0] + (side === "left" ? swing : -swing), p.fingers[1], p.fingers[2]], p.palm));
      const off = along.clone().invert().multiply(wanted); twist = wrap(2 * Math.atan2(off.x, off.w));
      const on = (h.wound ?? twist) + wrap(twist - (h.wound ?? twist)); if (Math.abs(on) < 3.5) twist = on; // goes on past half a turn, or the forearm would unwind the other way round
      h.wound = twist; twist *= 0.6;
    } else h.wound = undefined;
    // On a long way the hand first goes along with the forearm. With the pose it will have at the end, its wrist would be bent back as long as the arm hangs.
    const carries = p.hold || pose.bottle || pose.cigarette || pose.wire || pose.cube || pose.globe || pose.duck === side || pose.pen === side || pose.spinner === side || pose.lighter === side, way = last.distanceTo(new V3(...h.at.x));
    const goalThere = carries ? 1 : 1 - 0.8 * smooth(0.1, 0.3, way); h.there = h.there === undefined ? goalThere : h.there + (goalThere - h.there) * gain(dt, 14); twist *= h.there;
    // The forearm turns with the hand, more than half of the way, as a real one does, and turns back as slowly.
    h.twist = h.twist === undefined ? twist : h.twist + Math.max(-dt * speed * 5, Math.min(dt * speed * 5, (twist - h.twist) * gain(dt, speed * 7))); // not the shorter way round: a forearm has to turn back the way it came
    lower.quaternion.multiply(turned(h.twist, 0, 0)); lower.updateWorldMatrix(false, true); along = facing(lower);
    if (p.fingers) {
      const angle = along.angleTo(wanted); // a wrist does not bend further than this
      if (angle > WRIST) wanted = along.clone().slerp(wanted, WRIST / angle);
      if (h.there < 1) wanted = along.clone().slerp(wanted, h.there);
    } else wanted = along.clone();
    const quick = gain(dt, 11 * speed);
    h.slow.slerp(wanted, quick); h.turn.slerp(h.slow, quick);
    const bent = along.angleTo(h.turn); if (bent > WRIST) h.turn.copy(along.clone().slerp(h.turn, WRIST / bent)); // on the way too, when the arm is quicker than the hand
    hand.quaternion.copy(along.invert().multiply(h.turn));
    hand.updateWorldMatrix(false, true);

    const curl = Array.isArray(p.curl) ? p.curl : [p.curl * 0.8, p.curl, p.curl * 1.12, p.curl * 1.25];
    const ease = gain(dt, 9); h.taps = (h.taps ?? 0) + ((p.typing || 0) - (h.taps ?? 0)) * ease; h.rolls = (h.rolls ?? 0) + ((p.fiddle || 0) - (h.rolls ?? 0)) * ease; // typing and rolling a strand begin and end gradually
    const c = [...follow(h.curl, [...curl, p.thumb ?? 0.3], dt, speed)], sign = side === "left" ? -1 : 1;
    h.strokes ||= []; // how far down each finger is that types, 0 to 1, for the keys under it
    FINGERS.forEach((finger, i) => {
      const stroke = Math.max(0, Math.sin(time * 13 + i * 2.1 + phase * 3)) * h.taps; h.strokes[i] = stroke;
      const tap = stroke * 0.22 + Math.sin(time * 6.2 + i * 0.9) * (i < 2 ? 0.17 : 0.07) * h.rolls + Math.sin(time * 0.9 + i * 0.5 + phase) * 0.025 * Math.max(0, 1 - h.taps - h.rolls);
      for (const [part, amount] of JOINTS) this.bone(side + finger + part)?.quaternion.copy(turned(0, 0, sign * amount * Math.max(0, c[i] + tap)));
    });
    c[4] = Math.max(0, c[4] - Math.sin(time * 6.2 + 0.4) * 0.2 * h.rolls); // rubs against the first finger
    this.bone(side + "ThumbMetacarpal")?.quaternion.copy(turned(0, -sign * 0.25 * c[4], sign * 0.3 * c[4]));
    this.bone(side + "ThumbProximal")?.quaternion.copy(turned(0, -sign * 0.5 * c[4], 0));
    this.bone(side + "ThumbDistal")?.quaternion.copy(turned(0, -sign * 0.7 * c[4], 0));
    // Where her fingertips are now, seen from the hand, to keep them out of her in the next picture.
    hand.updateWorldMatrix(false, true); const wrist = position(hand), own = facing(hand).invert(), local = (q) => q.sub(wrist).applyQuaternion(own);
    h.tips = [["Middle", 0.8], ["Index", 0.8], ["Ring", 0.8], ["Little", 0.8]].flatMap(([finger, more]) => { const last = this.bone(side + finger + "Distal"), before = this.bone(side + finger + "Intermediate"); if (!last || !before) return []; const q = position(last); return [local(q.clone().add(q.clone().sub(position(before)).multiplyScalar(more)))]; });
    const knuckle = this.bone(side + "MiddleProximal"); if (knuckle) h.tips.push(local(position(knuckle))); if (!h.tips.length) h.tips = null;
    const thumb = this.bone(side + "ThumbDistal"); h.thumb = thumb && local(position(thumb).multiplyScalar(1.8).addScaledVector(position(this.bone(side + "ThumbProximal")), -0.8));
  }

  // A touch: the part gives way at once and the rest swings after it. side: 1 on the viewer's right
  // She is being moved about: the ground goes one way and the rest of her follows late. x, y: how far, in widths of her box
  carried(x, y) {
    const k = (v, most) => Math.max(-most, Math.min(most, v)), add = (s, i, v, most) => { s.v[i] = k(s.v[i] + v, most); };
    add(this.spine, 2, k(x * 7, 0.5), 1.6); add(this.head, 2, k(x * 9, 0.6), 2); add(this.hips, 0, k(-x * 0.5, 0.04), 0.14);
    add(this.spine, 0, k(-y * 3, 0.3), 1); add(this.hips, 1, k(-y * 0.7, 0.05), 0.18); add(this.shrug, 0, k(y * 3, 0.3), 1); add(this.shrug, 1, k(y * 3, 0.3), 1);
  }

  shove(part, side, behind, much = 1) { // much: less for one that no longer startles her
    const [head, spine, hips, shrug, near, far] = SHOVES[part] || SHOVES.chest, back = behind ? -1 : 1, turn = [1, side, side];
    head.forEach((v, i) => { this.head.v[i] += 0.6 * much * v * turn[i]; }); spine.forEach((v, i) => { this.spine.v[i] += 0.6 * much * v * turn[i]; }); hips.forEach((v, i) => { this.hips.v[i] += 0.6 * much * v * [side, 1, back][i]; });
    if (!shrug) return;
    if (part !== "thigh") { this.started = 0; this.startled = much; } for (const i of [0, 1]) this.shrug.v[i] = Math.min(3, this.shrug.v[i] + much * shrug);
    for (const [name, out] of [["left", 1], ["right", -1]]) {
      const v = this.hands[name].at?.v; if (!v) continue; // clicked many times in a row, they would fly off
      (out === side ? near : far).forEach((x, i) => { v[i] = Math.max(-2.6, Math.min(2.6, v[i] + much * x * [out, 1, 1][i])); });
    }
  }

  // For checking: how far the upper arm is rolled about its own length, and the forearm twisted, in degrees.
  rolls(side) {
    const h = this.hands[side], out = new V3(side === "left" ? 1 : -1, 0, 0), axis = out.clone().applyQuaternion(h.upper), own = new Quat().setFromUnitVectors(out, axis).invert().multiply(h.upper);
    return [wrap(2 * Math.atan2(own.x, own.w)) * 57.3, h.twist * 57.3, axis.toArray()];
  }

  // For checking: how far an elbow is bent, and how far it is bent to the wrong side of its hinge, in degrees.
  elbow(side) {
    const out = new V3(side === "left" ? 1 : -1, 0, 0), upper = facing(this.bone(side + "UpperArm")), axis = out.clone().applyQuaternion(upper), inner = new V3(0, 0, 1).applyQuaternion(upper);
    const fore = out.applyQuaternion(facing(this.bone(side + "LowerArm"))), across = fore.clone().addScaledVector(axis, -fore.dot(axis));
    return [(axis.angleTo(fore) * 180) / Math.PI, (across.angleTo(inner) * 180) / Math.PI];
  }

  // For checking: how deep the worst point of an arm is inside of her, in metres.
  pierce(side) { // the same without her head, which hands may touch: [metres, which point of the arm, which part of her]
    const at = (name) => position(this.bone(side + name)), elbow = at("LowerArm"), wrist = at("Hand"); let top = [0, "", ""];
    for (const [name, q] of [["elbow", elbow], ["forearm", elbow.clone().lerp(wrist, 0.35)], ["forearm 2", elbow.clone().lerp(wrist, 0.7)], ["wrist", wrist], ["palm", at("MiddleProximal")], ["fingers", at("MiddleDistal")], ["index", at("IndexDistal")]]) for (const part in this.shells) {
      if (part === "head") continue;
      const push = this.shells[part].out(q.clone().applyMatrix4(this.frames[part].to), 0, /Leg/.test(part) ? 0 : side === "left" ? 1 : -1); if (push && push.length() > top[0]) top = [push.length(), name, part];
    }
    return top;
  }
  depth(side) {
    const at = (name) => position(this.bone(side + name)), elbow = at("LowerArm"), wrist = at("Hand");
    return Math.max(...[elbow, elbow.clone().lerp(wrist, 0.35), elbow.clone().lerp(wrist, 0.7), wrist, at("MiddleProximal"), at("MiddleDistal"), at("IndexDistal")].map((q) => this.escape(q, 0, side)?.length() || 0));
  }

  showFace(pose, dt, time, live) {
    const f = follow(this.face, FACES.map((name) => pose.face[name] || 0), dt, Math.sqrt(pose.speed || 1));
    if (time > this.blinkAt + 0.19) this.blinkAt = time + (Math.random() < 0.18 ? 0.12 : 1.8 + Math.random() * 3.6);
    const lid = time > this.blinkAt ? Math.sin(Math.PI * Math.min(1, (time - this.blinkAt) / 0.19)) ** 0.8 : 0;
    const manager = this.vrm.expressionManager, value = Object.fromEntries(FACES.map((name, i) => [name, f[i] + (live.mouth[name] || 0)]));
    // Startled, her eyes fly open at once, whatever face she makes, and then that face comes back.
    this.started += dt; const start = (this.startled || 0) * Math.min(1, this.started / 0.07) * (1 - smooth(0.4, 0.8, this.started));
    for (const name of ["happy", "angry", "blink", "think", "wink", "wince"]) value[name] *= 1 - start; value.surprised = Math.max(value.surprised, start); value.oh = Math.max(value.oh, 0.5 * start);
    value.blink = value.wink > 0.1 || (value.wince > 0.1 && manager.getExpression("wince")) ? value.blink * Math.max(0, 1 - 2 * Math.max(value.wink, value.wince)) : Math.max(value.blink, lid * (1 - start), LIDS * Math.max(0, 1 - 3 * value.surprised));
    // Her drawn mouth smiles a little, and more the further her head is bowed or raised: seen in her window, its corners go up.
    // So it is held level as it is seen, but not all the way when she bows deeply: then it looked like another face. A smile has to be asked for.
    const ahead = new V3(0, 0, 1).applyQuaternion(facing(this.bone("head"))), bowed = Math.asin(Math.max(-1, Math.min(1, -ahead.y)));
    const usual = Math.min(1.06, Math.max(0.62, Math.min(0.9, 0.74 + 1.05 * (bowed - 0.14))) + 3 * Math.max(0, 0.05 - bowed)) * Math.max(0, 1 - value.happy / 0.3) * (1 - Math.min(1, value.wince));
    value.flat = usual + (FLATTER - usual) * Math.min(1, value.flat); // asked for, it does not smile at all
    value.short = Math.max(0, Math.min(0.7, 2.2 * (bowed - 0.12))); // seen from above, her chin would look long
    if (!manager.getExpression("think")) { value.angry += value.think * 0.35; value.ou += value.think * 0.3; } // only Lucy's model has a pondering face, and a wince
    if (!manager.getExpression("wince")) { value.blink = Math.min(1, value.blink + value.wince); value.angry += value.wince * 0.6; value.ee += value.wince * 0.4; }
    for (const name of FACES) manager.setValue(name === "wink" ? "blinkLeft" : name, Math.max(0, Math.min(1, (live.fixed[name] ?? value[name]) / (name === "flat" ? FLATTER : 1))));
  }
}
