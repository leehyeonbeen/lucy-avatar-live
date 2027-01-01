// Her copy of light, and the small ones she sends out for subagents.
import * as THREE from "three";
import { PALETTES } from "./palettes.js";
import { Keys } from "./keys.js";
import { REST } from "../motions.js";
import { canvas, position, gain } from "../shared.js";

const V3 = THREE.Vector3, Quat = THREE.Quaternion, WAIST = 1.0;
const LAG = 0.07, FAR = 0.06; // seconds; metres at most
const CLEAR = [0.14, 0.36]; // metres from her
const BEHIND = 0.3, HERS = 0.45; // where the small ones leave her and come back: metres behind her. How much of the way out they stand as she does
const QUIET = { look: [0, 0], faceDown: 0, talk: 0, voice: 0, fixed: {}, mouth: {} };
// How a small copy goes over to its next thing, in seconds: when each part sets out, and how long the eyes, the head and the back take. A hand takes HAND[0] and HAND[1] more for each metre; the one with the longer way goes first.
const SETS_OUT = { look: 0, head: 0.06, spine: 0.2, first: 0.14, second: 0.38 }, TAKES = { look: 0.28, head: 0.6, spine: 0.9 }, HAND = [0.5, 1.5];
const BOW = [0.32, -0.14]; // of the way: how far a hand rises and comes towards her in the middle of it
const slowly = (u) => u * u * u * (10 + u * (6 * u - 15)); // slow at both ends
const between = (a, b, u) => a.map((v, i) => v + ((b[i] ?? v) - v) * u);

export class Ghost {
  // twin: the first one, whose shapes and pictures it uses. small: which of the small ones, from 1, or 0. Those leave her from behind as tall as she is and come back so, standing as she does
  constructor(scene, { vrm, body }, twin, screens, small = 0) {
    this.vrm = vrm; this.body = body; this.screens = screens; this.level = 0; this.at = new V3(); this.speed = new V3(); this.goal = new V3(); this.tall = 1; this.size = 1; this.yaw = 0; this.rush = 0;
    this.small = small; this.home = new V3(0, 0, small ? -BEHIND : 0); this.at.copy(this.home); if (!small) screens.copy = this.at;
    this.light = { main: { value: new THREE.Color() }, hot: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, time: { value: 0 }, level: { value: 0 }, tear: { value: 0 }, own: { value: 0.42 }, heat: { value: 0.75 }, home: { value: new THREE.Matrix4() } };
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.keys = new Keys(scene, body, screens, !!small);
    const own = [], shared = [];
    vrm.scene.traverse((o) => o.isMesh && own.push(o)); twin.scene.traverse((o) => o.isMesh && shared.push(o));
    own.forEach((mesh, i) => {
      const from = [shared[i].material].flat()[0], look = { map: from.map || null, color: from.color || "#ffffff", alphaTest: from.alphaTest || 0.02, side: from.side, transparent: true };
      mesh.geometry.dispose(); mesh.geometry = shared[i].geometry; mesh.material = this.glass(new THREE.MeshBasicMaterial({ ...look, depthWrite: false, toneMapped: false })); mesh.renderOrder = 9;
      const front = mesh.clone(); front.material = this.glass(new THREE.MeshBasicMaterial({ ...look, colorWrite: false }), true); front.renderOrder = 8;
      if (mesh.isSkinnedMesh) front.bind(mesh.skeleton, mesh.bindMatrix);
      if (mesh.morphTargetInfluences) front.morphTargetInfluences = mesh.morphTargetInfluences;
      mesh.parent.add(front);
    });
    this.group.add(vrm.scene, body.lookTarget); vrm.lookAt.target = body.lookTarget;
    const dot = canvas(32, 32), g = dot.getContext("2d"), round = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    round.addColorStop(0, "#ffffff"); round.addColorStop(0.35, "rgba(255,255,255,.75)"); round.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = round; g.fillRect(0, 0, 32, 32);
    this.stream = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 70), 3)), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.022, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.stream.frustumCulled = false; this.stream.renderOrder = 10; this.stream.visible = false; scene.add(this.stream);
  }

  // front: hides what is behind it.
  glass(material, front = false) {
    material.customProgramCacheKey = () => "glass" + front;
    material.onBeforeCompile = (shader) => {
      for (const name in this.light) shader.uniforms["g_" + name] = this.light[name];
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vEye; varying float vTall; uniform mat4 g_home; uniform float g_time, g_tear;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vEye = -mvPosition.xyz; vTall = (g_home * modelMatrix * vec4(transformed, 1.0)).y;
          float slice = floor(vTall * 26.0 + floor(g_time * 17.0) * 3.0);
          gl_Position.x += step(0.72, fract(sin(slice * 12.9898) * 43758.5453)) * (fract(sin(slice * 78.233) * 43758.5453) - 0.5) * 0.09 * g_tear * gl_Position.w;`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vEye; varying float vTall; uniform vec3 g_main, g_hot, g_deep; uniform float g_time, g_level, g_own, g_heat;")
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          ${front ? "if (g_level < 0.14) discard;" : ""}
          float light = dot(outgoingLight, vec3(0.3, 0.59, 0.11)), edge = pow(clamp(1.0 - abs(dot(normalize(cross(dFdx(vEye), dFdy(vEye))), normalize(vEye))), 0.0, 1.0), 1.7);
          vec3 tone = mix(g_deep, g_main, smoothstep(0.0, 0.45, light)); tone = mix(tone, g_hot, smoothstep(0.4, 0.95, light) * g_heat) + g_main * edge * 0.55;
          tone = mix(tone, outgoingLight * (0.75 + g_main * 0.45), g_own);
          float lines = 0.9 + 0.1 * sin(gl_FragCoord.y * 1.05 - g_time * 9.0), foot = smoothstep(0.0, 0.62, vTall);
          gl_FragColor = vec4(tone * lines, clamp(0.8 + 0.2 * edge, 0.0, 1.0) * foot * g_level * diffuseColor.a);`);
    };
    return material;
  }

  // All parts at one moment and straight there, it looked like a machine that goes from one picture to the next.
  goOver(act, time) {
    const sign = JSON.stringify([act.left.at, act.right.at, act.look, act.head]);
    if (sign !== this.sign) { this.from = this.shown || { left: act.left, right: act.right, look: act.look, head: act.head, spine: act.spine }; this.sign = sign; this.since = time; }
    const from = this.from, part = (sets, takes) => slowly(Math.min(1, Math.max(0, (time - this.since - sets) / takes)));
    const way = (side) => (from[side].from === act[side].from ? new V3(...from[side].at).distanceTo(new V3(...act[side].at)) : 0), first = way("left") >= way("right") ? "left" : "right";
    const shown = { look: between(from.look, act.look, part(SETS_OUT.look, TAKES.look)), head: between(from.head, act.head, part(SETS_OUT.head, TAKES.head)), spine: between(from.spine, act.spine, part(SETS_OUT.spine, TAKES.spine)) };
    for (const side of ["left", "right"]) {
      const far = way(side), u = part(side === first ? SETS_OUT.first : SETS_OUT.second, HAND[0] + HAND[1] * far), bow = Math.sin(Math.PI * u) * far, at = between(from[side].at, act[side].at, u);
      shown[side] = far ? { ...(u < 0.4 ? from[side] : act[side]), at: [at[0], at[1] + BOW[0] * bow, at[2] + BOW[1] * bow] } : act[side];
    }
    this.shown = shown;
    return { ...act, ...shown };
  }

  update(dt, time, pose, { body: real }) {
    const away = this.at.distanceTo(this.home), home = !pose.ghost && this.last && away > 0.16, group = this.group;
    const sent = pose.ghost, hers = this.small && (sent || home) ? { ...pose, wire: 0 } : null, near = this.small && sent && away < HERS * this.home.distanceTo(new V3(...sent.at));
    const g = near ? { ...hers, at: sent.at, size: sent.size, fly: sent.fly, yaw: sent.yaw } : sent || (home ? (this.small ? { ...hers, at: this.home.toArray(), size: 1, fly: 1 } : { ...this.last, at: [0, 0.03, -0.12], size: 1, fly: 1, left: this.last.right, face: { blink: 1 } }) : null);
    if (pose.ghost) this.last = pose.ghost; else if (!home) this.last = null;
    this.level += ((g ? g.level ?? 0.9 : 0) - this.level) * gain(dt, g ? 3.5 : 5);
    group.visible = this.stream.visible = this.level > 0.015;
    if (!group.visible) { this.out = false; this.at.copy(this.home); this.speed.set(0, 0, 0); this.goal.copy(this.home); this.size = this.tall = 1; this.yaw = 0; this.keys.update(dt, time, {}, null, { on: false }); return; }
    if (!this.out) for (let n = 0; n < 8; n++) this.body.update({ ...pose, wire: 0 }, 0.12, time, QUIET);
    this.out = true;
    let act = { ...REST, ...(g || {}) }; const [x, y, z] = g?.at || this.home.toArray(), w = 2 * Math.PI * (g?.fly || 0.55), steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    const afloat = this.small && sent && !near, wave = (rate, shift) => Math.sin((time * 0.8 + this.small * 1.3) * rate + shift), more = (now, by) => now.map((v, i) => v + (by[i] || 0));
    if (!afloat) this.sign = this.shown = null;
    if (afloat) { // neither her legs nor her back, her head or her hands are ever still
      act = this.goOver(act, time); act.head = more(act.head, [0.04 * wave(0.9, 1), 0.06 * wave(0.47, 2), 0.03 * wave(0.71, 4)]);
      for (const side of ["left", "right"]) act[side] = { ...act[side], at: more(act[side].at, [0.012 * wave(1.3, side === "left" ? 5 : 6), 0.008 * wave(0.9, side === "left" ? 7 : 8), 0.006 * wave(1.9, side === "left" ? 2 : 4)]) };
      act.leftFoot = more(act.leftFoot, [0.07 * wave(1, 0), 0, 0.13 * wave(0.7, 1), 0.2 * wave(0.7, 1)]); act.rightFoot = more(act.rightFoot, [0.07 * wave(0.8, 2), 0, 0.13 * wave(0.6, 3), 0.2 * wave(0.6, 3)]);
      act.spine = more(act.spine, [0.07 * wave(0.5, 0), 0.1 * wave(0.37, 1), 0.06 * wave(0.61, 2)]); act.turn = more(act.turn, [0.05 * wave(0.43, 3), 0.08 * wave(0.29, 0), 0]);
    }
    for (let n = 0; n < steps; n++) { this.goal.lerp(new V3(x, y + (afloat ? 0.02 * wave(1.1, 0) : 0), z), gain(h, w * 1.3)); this.speed.addScaledVector(this.goal.clone().sub(this.at), w * w * h).multiplyScalar(Math.exp(-2 * 0.85 * w * h)); this.at.addScaledVector(this.speed, h); }
    this.tall += ((g?.size ?? 1) - this.tall) * gain(dt, 4); this.size += (this.tall - this.size) * gain(dt, 4); this.yaw += ((g?.yaw || 0) + this.speed.x * 0.45 - this.yaw) * gain(dt, 6);
    const pace = this.speed.length(); this.rush += (Math.max(0, pace - 0.25) - this.rush) * gain(dt, 8);

    group.position.set(0, 0, 0); group.quaternion.identity(); group.scale.setScalar(1); group.updateMatrixWorld(true);
    const late = this.speed.clone().multiplyScalar(-LAG).clampLength(0, FAR);
    for (const [side, out] of [["left", 1], ["right", -1]]) {
      const { at } = act[side], foot = act[side + "Foot"];
      act[side] = { ...act[side], at: [at[0] + late.x * out, at[1] + late.y, at[2] + late.z] }; act[side + "Foot"] = [foot[0], foot[1] + late.x * out, foot[2] + late.z, ...foot.slice(3)];
    }
    this.body.update(act, dt, time + 0.7 + 1.7 * this.small, QUIET);
    const turn = new Quat().setFromEuler(new THREE.Euler(this.small ? 0 : Math.min(0.5, Math.hypot(this.speed.x, this.speed.z) * 0.28), this.yaw, -this.speed.x * 0.42, "YXZ")), waist = new V3(0, WAIST, 0);
    group.quaternion.copy(turn); group.scale.setScalar(this.size);
    group.position.copy(this.at).add(waist.clone().multiplyScalar(this.size)).sub(waist.applyQuaternion(turn).multiplyScalar(this.size)); group.updateMatrixWorld(true);
    this.vrm.update(dt);

    if (pose.ghost) this.deep = !!pose.deep;
    const c = home ? this.tint : (this.tint = this.deep ? PALETTES.dive : this.screens.colours), light = this.light, seen = this.level * THREE.MathUtils.smoothstep(this.at.distanceTo(this.home), CLEAR[0], CLEAR[1]);
    light.own.value = this.deep ? 0.1 : 0.42; light.heat.value = this.deep ? 0.3 : 0.75;
    light.main.value.set(c.main); light.hot.value.set(c.hot); light.deep.value.set(c.deep); light.time.value = time; light.level.value = seen * (0.95 + 0.05 * Math.sin(time * 31));
    light.home.value.copy(group.matrixWorld).invert(); light.tear.value = Math.min(0.3, this.rush * 0.14 + (Math.sin(time * 1.7) * Math.sin(time * 4.3) > 0.86 ? 0.16 : 0) + (1 - Math.min(1, seen * 1.3)) * 0.4 + (g?.torn || 0));
    this.keys.update(dt, time, act, null, { on: !!pose.ghost && seen > 0.3, colours: c, matrix: group.matrixWorld });
    const from = position(real.bone("neck")).add(new V3(0, 0, -0.06)), to = position(this.body.bone("neck")).applyMatrix4(group.matrixWorld), far = from.distanceTo(to);
    const bow = from.clone().lerp(to, 0.5).add(new V3(0, 0.12 + 0.05 * Math.sin(time * 1.3), -0.16)), place = this.stream.geometry.attributes.position;
    for (let i = 0; i < place.count; i++) {
      const t = (i / place.count + time * 0.22) % 1, a = (1 - t) ** 2, b = 2 * t * (1 - t), e = t * t, sway = Math.sin(t * 19 - time * 5 + i) * 0.012 * Math.sin(Math.PI * t);
      place.setXYZ(i, from.x * a + bow.x * b + to.x * e + sway, from.y * a + bow.y * b + to.y * e + sway, from.z * a + bow.z * b + to.z * e);
    }
    place.needsUpdate = true; this.stream.material.color.set(c.soft); this.stream.material.opacity = 0.75 * this.level * Math.min(1, far * 4);
  }
}
