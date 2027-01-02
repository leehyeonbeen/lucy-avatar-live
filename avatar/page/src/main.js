// The avatar's page. body.js moves the bones, motions.js holds what she does as data, effects/ draws what is around her.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import { Body } from "./body.js";
import { Buttons } from "./buttons.js";
import { Bar } from "./effects/bar.js";
import { Bottle } from "./effects/bottle.js";
import { Bubble } from "./effects/bubble.js";
import { Caption } from "./effects/caption.js";
import { Cable } from "./effects/cable.js";
import { Cube } from "./effects/cube.js";
import { Duck } from "./effects/duck.js";
import { Eyes } from "./effects/eyes.js";
import { Ghost } from "./effects/ghost.js";
import { Machine } from "./effects/machine.js";
import { Keys } from "./effects/keys.js";
import { Floor } from "./effects/floor.js";
import { Globe } from "./effects/globe.js";
import { Hit } from "./effects/hit.js";
import { Ink } from "./effects/ink.js";
import { Snap } from "./effects/snap.js";
import { Gum } from "./effects/gum.js";
import { Braindance } from "./effects/braindance.js";
import { Target } from "./effects/target.js";
import { Toss } from "./effects/toss.js";
import { Sweat } from "./effects/sweat.js";
import { Watch } from "./effects/watch.js";
import { Finish } from "./finish.js";
import { Moon } from "./effects/moon.js";
import { Pen } from "./effects/pen.js";
import { Spinner } from "./effects/spinner.js";
import { Lighter } from "./effects/lighter.js";
import { Screens } from "./effects/screens.js";
import { Smoke } from "./effects/smoke.js";
import { Wire } from "./effects/wire.js";
import { HAND, ALARMS, ASIDES, AWAY, atPosts, BACK, CHECK, ENOUGH, FULL, FULL_FRONT, FULL_LOW, JACK_IN, MENU, PAUSE, REACTIONS, REST, RISE, STATES, TOUCH, WAITING, WORN, canFlip, flip } from "./motions.js";
import { facing, position, gain } from "./shared.js";

const MARGIN = 0.035; // parts of her box above and below her
const PAD = { top: 0.22, bottom: 0.03 }, TOP = PAD.top, SIGNS = 170; // as in Overlay.swift
const CAMERA_HEIGHT = 1.2; // metres
const HEAD_AT = 1.515; // metres
const FACE_DOWN = 0.06; // radians
const SETTLE = 1.6; // seconds
// Seconds a motion gets before another state.
const STAY = 6;
const QUIET = 1.5; // seconds
const LAG = 2.5; // seconds
const BUSY = { speaking: 1 };
const WHOLE = { alarm: 1, "jack in": 1 };
const TENDER = { chest: 1, belly: 1, hips: 1 };
// Work with a picture of its own, owed for so many seconds, as most of it is over in one. The web outlasts a great scene.
const OWN = { web: 30, agent: 8 };
const AT_ONE = [1.6, 4.6]; // seconds a small copy stays at one thing
// 0 to 1, uneven from step to step and the same at each run: by chance two films of one scene would differ.
const lot = (copy, step) => { const x = Math.sin(step * 7.13 + copy * 3.7) * 43758.5453; return x - Math.floor(x); };
const LONG = 15, REST_TIME = 120; // seconds of a command until she is bored; until she may be again
const HARD = 480, WORN_AGAIN = 1500; // the same for being worn out
const AWAY_FOR = 300; // seconds
const ASIDE = [25, 35]; // seconds

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
const QUALITY = { low: { pixels: 1, shadows: 0, lamps: false }, medium: { pixels: 1.5, shadows: 1024, lamps: true }, best: { pixels: 3, shadows: 1024, lamps: true } };
let frames = window.FRAMES || -1; // pictures a second; -1: Auto
let quality = QUALITY[window.QUALITY] || QUALITY.best;
const points = () => Math.min(quality.pixels, window.devicePixelRatio);
renderer.setPixelRatio(points());
document.body.appendChild(renderer.domElement);
const character = { name: "", callers: [{ name: "Unknown" }], mouth: [0, 0, 0.11], ...window.CHARACTER };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, 0.1, 30);
const post = (message) => window.webkit?.messageHandlers?.avatar?.postMessage(message);
const buttons = new Buttons((name, value) => post({ type: "button", name, value }));

let vrm = null, body = null, ghost = null, machine = null, paint = null, screens = null, eyes = null, cable = null, smoke = null, bubble = null, caption = null, hit = null, extras = [], tall = 1.72, last = 0, closeUp = false;
let orbit = 0, orbitGoal = 0; // radians
let state = "standby", wanted = "standby", since = 0, talk = 0, quietFor = 9;
let kind = "", busy = 0, begun = 0, until = 0, nextAside = 30, lastAside = ""; // kind: what the tool does; busy: when it began
let lastBored = -99, wantedSince = 0, rests = false, span = 1;
let asked = false;
let bored = false, finish = null; // finish: what she still does after a wait
let motion = null, tempo = 1, key = 0, left = 0, forced = null, forcedOther = false;
let reaction = null, clicks = [], plugged = false;
const SOON = 300; // seconds
let cableIn = -999;
const UNPLUG = 4; // seconds
let agentsOut = false, crewSent = false, crewSince = 0, crewMirror = false, crewSteps = [1, 1, 1, 1], crewDue = null, crewNow = null; // agentsOut: subagents of her session are at work; crewSent: her copies are out for them
let owed = -99, owedKind = "", shownUntil = 0, hurry = false; // owed: when work of OWN came; shownUntil: its motion has its time
const cursor = { x: 0, y: 0, near: false, at: null, solid: null, button: null, her: null }; // her: whether she is under the mouse, null if not known
const lips = { level: 0, wide: 0, round: 0, at: -9, now: 0, w: 0, r: 0 };
let skipped = 0;
const clock = () => performance.now() / 1000 + skipped;
let hardSince = 0, lastWorn = -WORN_AGAIN, worn = false, broken = false; // broken: a failure not put right yet
let jolt = 0;
const mouse = { x: 0, y: 0, at: 0, turns: [], way: 0, from: 0, next: 0 };
let lipsAt = null;
const fixed = {};

function decode(text) {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

// Skin comes through clothes where she bends far.
function tuck(scene, [names, by] = []) {
  if (!names) return;
  const rule = new RegExp(names), parts = [];
  scene.traverse((o) => { if (o.isMesh && rule.test(o.name) && o.geometry.attributes.normal) parts.push(o); });
  for (const part of parts) {
    const at = part.geometry.attributes.position, way = part.geometry.attributes.normal, was = at.clone();
    for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) - way.getX(i) * by, at.getY(i) - way.getY(i) * by, at.getZ(i) - way.getZ(i) * by);
    at.needsUpdate = true;
    scene.traverse((o) => {
      if (!o.isMesh || o.geometry.attributes.normal || !o.name.startsWith(part.name + ".")) return;
      const hull = o.geometry.clone(); hull.computeVertexNormals();
      const line = o.geometry.attributes.position, out = hull.attributes.normal; let same = 0;
      for (let i = 0; i < line.count; i += 5) {
        let near = 0, least = Infinity;
        for (let k = 0; k < was.count; k++) { const d = (line.getX(i) - was.getX(k)) ** 2 + (line.getY(i) - was.getY(k)) ** 2 + (line.getZ(i) - was.getZ(k)) ** 2; if (d < least) { least = d; near = k; } }
        same += out.getX(i) * way.getX(near) + out.getY(i) * way.getY(near) + out.getZ(i) * way.getZ(near);
      }
      const side = same < 0 ? -by : by;
      for (let i = 0; i < line.count; i++) line.setXYZ(i, line.getX(i) - out.getX(i) * side, line.getY(i) - out.getY(i) * side, line.getZ(i) - out.getZ(i) * side);
      line.needsUpdate = true; hull.dispose();
    });
  }
}

async function build(data) {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const model = await loader.parseAsync(data, ""), copy = model.userData.vrm;
  copy.scene.traverse((o) => { o.frustumCulled = false; });
  tuck(copy.scene, character.tuck);
  VRMUtils.rotateVRM0(copy);
  copy.scene.updateWorldMatrix(true, true);
  const head = position(copy.humanoid.getNormalizedBoneNode("head")).y;
  if (Math.abs(head / HEAD_AT - 1) > 0.01) copy.scene.scale.setScalar(HEAD_AT / head);
  return { vrm: copy, body: new Body(copy, character, model.scene.userData.stand, model.scene.userData.soles) };
}

// Her small copies, made one by one when she first sends them: each is a body of its own, 40 MB and 0.2 s.
const CREW = 4, crew = [];
let hire = () => {};

async function load() {
  const data = decode(character.model);
  ({ vrm, body } = await build(data));
  const sun = new THREE.DirectionalLight("#ffffff", Math.PI); sun.position.set(0.4, 1.2, 2);
  scene.add(vrm.scene, sun);
  tall = new THREE.Box3().setFromObject(vrm.scene).max.y;
  vrm.lookAt.target = body.lookTarget;
  scene.add(body.lookTarget);
  screens = new Screens(scene, body);
  paint = new Finish(body);
  paint.detail(quality.shadows);
  caption = new Caption(body);
  eyes = new Eyes(scene, body, screens);
  cable = new Cable(scene, body);
  smoke = new Smoke(scene, body);
  bubble = new Bubble(scene, body);
  const wire = new Wire(scene, body), wire2 = new Wire(scene, body, true); screens.blades = [wire, wire2];
  ghost = new Ghost(scene, await build(data), vrm, screens);
  hire = async () => { hire = () => {}; while (crew.length < CREW) crew.push(new Ghost(scene, await build(decode(character.model)), vrm, screens, crew.length + 1)); };
  extras = [hit = new Hit(scene), new Spinner(scene, body), new Lighter(scene, body), machine = new Machine(scene, body), new Keys(scene, body, screens), new Bar(scene, screens), new Cube(scene, body, screens), new Globe(scene, body, screens), wire, wire2, new Moon(scene), new Ink(scene, body), new Snap(scene, body), new Gum(scene, body), new Braindance(scene, body), new Target(scene, body), new Toss(scene, body, screens), new Sweat(scene, body), new Watch(scene, body), new Duck(scene, body), new Pen(scene, body), new Bottle(scene, body), new Floor(scene, body, paint.shared), { update: (dt, time, pose) => ghost.update(dt, time, pose, { body }) }, { update: (dt, time, pose) => { if (pose.ghosts) hire(); crew.forEach((one, n) => { if (pose.ghosts || one.group.visible) one.update(dt, time, { ...pose, ghost: pose.ghosts?.[n], deep: 0 }, { body }); }); } }];
  resize();
}

function aimCamera() {
  PAD.top = Math.max(TOP, window.innerHeight * (1 + PAD.bottom) / Math.max(1, window.innerHeight - SIGNS) - 1 - PAD.bottom);
  const box = tall * (1 + 2 * MARGIN), distance = box / 2 / Math.tan(THREE.MathUtils.degToRad(9)), all = box * (1 + PAD.top + PAD.bottom);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(all / 2 / distance));
  camera.position.set(Math.sin(orbit) * distance, CAMERA_HEIGHT, Math.cos(orbit) * distance);
  camera.lookAt(0, tall / 2 + (box * (PAD.top - PAD.bottom)) / 2, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(); // or light and shadow lag a picture behind
}

function resize() {
  renderer.setPixelRatio(points());
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  aimCamera();
  const box = tall * (1 + 2 * MARGIN), scale = window.innerHeight / (box * (1 + PAD.top + PAD.bottom)); const ground = window.innerHeight - PAD.bottom * box * scale; buttons.place(scale, ground - MARGIN * tall * scale, ground, tall * scale);
  if (last) renderer.render(scene, camera);
}

const likely = (m) => character.motions?.weight?.[m.name] ?? 1;
// For filming: the motions of "show" in character.json, in order.
let order = null;
let show_ = null;
const dice = Math.random;
const between = (hold) => (Array.isArray(hold) ? hold[0] + (show_ ? 0.5 : Math.random()) * (hold[1] - hold[0]) : hold);

// Each is as likely as the others unless the character says so, but none comes twice in a row.
function pick(all) {
  const others = all.filter((m) => m.name !== motion?.name), list = others.length ? others : all, worth = list.map(likely);
  let at = Math.random() * worth.reduce((sum, w) => sum + w, 0);
  return list[Math.max(0, worth.findIndex((w) => (at -= w) <= 0))];
}

function choose() {
  if (forced && !bored) return begin(forced, state === "coding" && WAITING.includes(forced), forcedOther);
  if (show_ && order?.[state]?.length) {
    const due = state === "coding" && isOwed() && STATES.coding.find((m) => m.for?.includes(owedKind) && m.name !== motion?.name);
    if (due) owed = -99;
    const list = order[state], name = due ? due.name : list[show_[state]++ % list.length], next = [...STATES[state], ...WAITING].find((m) => m.name === name) || STATES[state][0];
    begin(next); tempo = 1; left = between(motion.keys[0].hold); bored = false; worn = false;
    return;
  }
  // While her small copies are out there is no other copy, and she does not send them again.
  const copied = (m) => agentsOut && m.keys.some((k) => k.ghost || k.ghosts) && !(m.for?.includes("agent") && !crewSent);
  const time = clock(), all = STATES[state], usable = all.filter((m) => m !== WORN && !character.motions?.skip?.includes(m.name) && !(m.later && time - since < 3) && !copied(m));
  if (worn && state === "standby") { worn = false; return begin(WORN); }
  let list = usable, must = false;
  if (state === "coding") {
    const due = isOwed() ? owedKind : "", fits = usable.filter((m) => m.for?.includes(due || kind) && m.name !== motion?.name);
    must = !!due && fits.length > 0 && !bored; owed = bored ? owed : -99;
    // The first motion of a web search, or of subagents, shows what it does.
    list = fits.length && (must || begun < busy) ? fits : usable.filter((m) => !m.for || m.for.includes(kind));
  }
  if (bored) { bored = false; finish = ending({ ...REST, ...motion.keys[motion.keys.length - 1] }); left = finish[0].hold; lastBored = time; return; }
  const waits = dull(time) && !must;
  if (waits) list = WAITING;
  if (state === "standby") { const turn = list.filter((m) => !!m.quiet === !motion?.quiet); if (turn.length) list = turn; }
  begin(pick(list), waits, Math.random() < 0.5);
  if (must) shownUntil = begun + Math.min(span, STAY);
  if (time > nextAside && time - since > 3 && !waits && !must && !motion.whole && !reaction && (state === "thinking" || state === "coding")) {
    const small = pick(ASIDES.filter((m) => m.name !== lastAside)); lastAside = small.name; nextAside = time + between(ASIDE); play("aside", Math.random() < 0.5 && canFlip(small) ? small.keys.map(flip) : small.keys);
  }
}

const isOwed = () => clock() - owed < OWN[owedKind];
// Not while her copies are out: the screens she sends behind her would hang in theirs.
const dull = (time) => state === "coding" && wanted === "coding" && time - busy > LONG && time - lastBored > REST_TIME && !forced && !show_ && !agentsOut;

function begin(next, waits = false, other = false) {
  if (state === "standby" && !waits && !show_ && !next.quiet) post({ type: "doing", motion: next.name }); // only standing is nothing she did
  const own = next.keys, keys = other && canFlip(next) ? own.map(flip) : own;
  if (!waits) screens?.recast(!!show_, next);
  until = 0; asked = false; motion = { ...next, keys: waits ? [...(bored ? [] : AWAY[Math.floor(Math.random() * AWAY.length)].map((k) => (other ? flip(k) : k))), ...(Math.random() < 0.65 && !forced ? CHECK.map((k) => (other ? k : flip(k))) : []), ...keys] : keys }; bored = waits; tempo = forced ? 1 : 0.92 + Math.random() * 0.2;
  span = motion.keys.reduce((sum, k) => sum + (Array.isArray(k.hold) ? (k.hold[0] + k.hold[1]) / 2 : k.hold), 0) / tempo; key = 0; left = between(motion.keys[0].hold) / tempo; begun = clock();
}

function enter() {
  finish = null;
  if ((WHOLE[reaction?.name] || reaction?.name === "aside") && (state === "speaking" || state === "listening")) reaction = null;
}

function ending(now) {
  const turn = (v) => v && [v[0], -v[1], -v[2]], way = (k) => (screens.side < 0 ? { ...k, ...(k.turn && { turn: turn(k.turn) }), ...(k.spine && { spine: turn(k.spine) }), ...(k.head && { head: turn(k.head) }), ...(k.look && { look: [-k.look[0], k.look[1]] }), ...(k.left && k.right ? { left: k.right, right: k.left } : {}) } : k);
  const low = now.hips[1] < -0.3, rise = { ...RISE, leftFoot: now.leftFoot.map((v) => v * 0.5), rightFoot: now.rightFoot.map((v) => v * 0.5) }, back = BACK.map(way);
  const keys = wanted === "thinking" ? [low ? rise : { ...back[2], hold: 0.7 }]
    : now.front ? [FULL_FRONT] : [{ ...now, ...(low ? FULL_LOW : way(FULL)) }, ...(low ? [rise] : []), ...(wanted === "standby" ? [] : back)];
  return [...keys, { ...keys[keys.length - 1], hold: 0.3, close: 1 }].map((k) => ({ ...REST, ...k, holo: "wait", done: 1 }));
}

function statePose(dt, time) {
  const voice = wanted === "speaking" || wanted === "listening" || hurry;
  if (bored && !finish && !asked && (wanted !== state || until)) { bored = false; lastBored = time; if (!voice) { finish = ending({ ...REST, ...motion.keys[key] }); left = finish[0].hold; } }
  if (finish && voice) { finish = null; motion = null; }
  if (finish) {
    left -= dt;
    if (left <= 0) { finish.shift(); if (finish.length) left = finish[0].hold; else { finish = null; motion = null; } }
    if (finish) return finish[0];
  }
  if (asked && voice) asked = false;
  const goal = wanted === "thinking" && !hurry && (isOwed() || time < shownUntil) ? "coding" : wanted, asks = goal === wanted ? wantedSince : owed;
  if (goal !== state && !asked) {
    const swap = goal !== "standby" && goal !== "listening" && goal !== "speaking" && state !== "standby" && state !== "listening" && !hurry;
    if (!swap || (time - since > SETTLE && (!motion || time - asks > LAG || time >= begun + Math.min(span, STAY)) && !motion?.whole)) { state = goal; since = time; motion = null; if (state === "speaking") quietFor = 0; enter(); }
  }
  // Cut short, her copy would still be out.
  if (!motion || (until && time >= until)) choose();
  if (reaction?.name === "jack in" || reaction?.name === "aside") { if (shownUntil > time) shownUntil += dt; begun += dt; return { ...REST, ...motion.keys[key], ...(key ? {} : { ghost: undefined }) }; }
  left -= dt;
  if (left <= 0) { key++; if (key < motion.keys.length) left = between(motion.keys[key].hold) / tempo; else choose(); }
  rests = state === "speaking" && quietFor > QUIET && !forced;
  if (rests) { left = Math.max(left, 0.05); return PAUSE; }
  if (finish) return finish[0];
  const held = bored ? { holo: "wait", span } : {};
  const now = motion.keys[key];
  return { ...REST, ...held, ...now, speed: (now.speed || 1) * tempo };
}

function reactionPose(pose, dt) {
  if (!reaction) return pose;
  reaction.left -= dt;
  if (reaction.left <= 0) {
    reaction.key++;
    if (reaction.key >= reaction.keys.length) { if (reaction.name !== "jack in" && reaction.name !== "aside") left = Math.min(left, 0.4); reaction = null; return pose; }
    reaction.left = between(reaction.keys[reaction.key].hold);
  }
  const step = reaction.keys[reaction.key], side = reaction.side, act = { ...REST, ...step };
  act.head = [act.head[0], act.head[1] - (step.away || 0) * side, act.head[2] + (step.away || 0) * side * 0.35];
  act.spine = [act.spine[0], act.spine[1] - (step.away || 0) * side * 0.35, act.spine[2] + (step.away || 0) * side * 0.12];
  if (step.near) act[side > 0 ? "left" : "right"] = step.near;
  if (!BUSY[state] || WHOLE[reaction.name] || TENDER[reaction.name] || reaction.name === "enough") return { ...act, holo: act.holo ?? pose.holo, call: act.call ?? pose.call, view: pose.view, pick: pose.pick, front: pose.front, ghost: pose.ghost, ghosts: pose.ghosts, send: pose.send, deep: pose.deep, span: pose.span };
  return { ...pose, head: act.head, spine: act.spine, shrug: act.shrug, face: act.face, look: act.look, follow: act.follow, speed: act.speed, blush: act.blush };
}

// Her small copies stay at their posts until the last subagent is back, whatever she does meanwhile.
function withCrew(pose, time) {
  if (!agentsOut) return pose;
  if (pose.ghosts) { crewSent = true; crewMirror = !!pose.mirror; crewSteps = [1, 1, 1, 1]; crewDue = null; return pose; } // 1: as she sends them
  if (!crewSent && time - crewSince < OWN.agent) return pose; // she sends them herself first
  crewSent = true;
  // Each goes over to its next thing at uneven times of its own: all four at one moment, or each at an even pace, looked drilled.
  const due = crewDue || crewSteps.map((_, i) => time + 0.3 + lot(i, 0) * (AT_ONE[1] - 0.3)), over = due.map((at) => time >= at);
  if (!crewDue || over.includes(true)) {
    crewSteps = crewSteps.map((step, i) => (over[i] ? step + 1 : step)); crewDue = due.map((at, i) => (over[i] ? time + AT_ONE[0] + lot(i, crewSteps[i]) * (AT_ONE[1] - AT_ONE[0]) : at));
    crewNow = atPosts(crewSteps, crewMirror);
  }
  return { ...pose, ghosts: crewNow, flipped: crewMirror };
}

function update(dt, time) {
  if (asides.until && time > asides.until) { asides.until = 0; show(...asides.after); }
  if (asides.until && asides.lips) { lips.level = Math.sin(time * 1.7) > -0.8 ? Math.max(0, 0.42 + 0.5 * Math.sin(time * 16) * Math.sin(time * 4.7)) : 0; lips.wide = 0.3 + 0.3 * Math.sin(time * 5.3); lips.round = 0.25 + 0.25 * Math.sin(time * 3.9 + 1); lips.at = time; }
  if (time - lips.at > 0.3) lips.level = 0;
  const quick = gain(dt, 26);
  lips.now += (lips.level - lips.now) * quick; lips.w += (lips.wide - lips.w) * quick * 0.7; lips.r += (lips.round - lips.r) * quick * 0.7;
  quietFor = lips.level > 0.05 ? 0 : quietFor + dt;
  talk += ((state === "speaking" ? 1 : 0) - talk) * gain(dt, 4);
  const next = statePose(dt, time);
  if (plugged) cableIn = time;
  if (character.cable && !plugged && !reaction && (state === "coding" || next.plug) && next.plug !== "out") {
    if (time - cableIn < SOON && !next.plug) plugged = true;
    else plugIn();
  }
  const pose = withCrew(reactionPose(next, dt), time);
  if (pose.plug === "out") plugged = false; else if (pose.plug === "in" && reaction?.name === "jack in") plugged = true; else if (state === "standby" && time - since > UNPLUG && !next.plug && reaction?.name !== "jack in") plugged = false;

  const m = lips.now, open = Math.max(0, 1 - lips.w - lips.r);
  const around = Math.atan2(Math.sin(orbit), Math.cos(orbit)), seen = Math.max(0, Math.cos(around * 0.75));
  const wander = [Math.sin(time * 0.43) * 0.1 + Math.sin(time * 0.91 + 1) * 0.05, Math.sin(time * 0.37) * 0.04];
  const free = cursor.near ? [cursor.x * 0.75 * Math.cos(around), cursor.y * 0.55] : wander, look = free.map((v, i) => v + (wander[i] - v) * talk * 0.9);
  const chews = pose.chew ? Math.max(0, Math.sin(time * 7.5)) * (0.6 + 0.4 * Math.sin(time * 1.1)) : 0;
  jolt -= dt; if (pose.glitch && !torn) jolt = 0.34; torn = !!pose.glitch;
  const talks = pose.murmur && Math.sin(time * 1.9) > -0.35 ? Math.max(0, Math.sin(time * 13) * 0.35 + Math.sin(time * 7.3 + 1) * 0.35) : 0;
  body.update(pose, dt, time, {
    look: [Math.max(-1, Math.min(1, look[0] + around * 0.75 * seen)), look[1]], faceDown: FACE_DOWN, talk, voice: m, fixed,
    mouth: { aa: m * (0.25 + 0.6 * open) + talks * 0.8 + chews * 0.16, ih: m * 0.55 * lips.w, ee: m * 0.35 * lips.w, ou: m * 0.75 * lips.r + chews * 0.3, oh: m * 0.4 * Math.min(lips.r * 1.5, open) + talks * 0.25 },
  });
  vrm.update(dt);
  screens.info.out = !!ghost?.group.visible; screens.update(dt, time, pose, camera);
  eyes.update(dt, time, camera, pose);
  paint.update(dt, pose, camera, screens);
  paint.lamps(quality.lamps ? lamps(pose, time) : [], camera);
  sign();
  caption.update(dt, time, wanted === "speaking" || quietFor < 0.5, lips.now, camera, bubble, ["thinking", "coding"].includes(wanted) || (screens.scheme === "alarm" && screens.level > 0.05) ? screens.colours : null, screens.around);
  cable.update(dt, time, pose, plugged);
  for (const extra of extras) extra.update(dt, time, pose, camera);
  smoke.update(dt, time, pose, camera);
  const read = caption.read(), reads = read.join(); if (reads !== cursor.reads) { cursor.reads = reads; post({ type: "read", boxes: read }); }
  bubble.update(dt, time, ((state === "thinking" && !pose.moon) || !!pose.dream) && !WHOLE[reaction?.name] && !caption.text, camera, pose.dream ? screens.callers[0].picture : null);
}

let deepLit = 0, deepSeen = 0;
// finish.js uses only the first four.
function lamps(pose, time) {
  const list = [], at = (name, x = 0, y = 0, z = 0) => position(body.bone(name)).add(new THREE.Vector3(x, y, z)), light = (place, colour, power, reach) => list.push([place, new THREE.Color(colour).multiplyScalar(power), reach]);
  for (const [out, hand] of [[pose.wire, pose.mirror ? "left" : "right"], [pose.wire2, pose.mirror ? "right" : "left"]]) if (out) light(at(hand + "Hand", 0, 0, 0.1), "#ff8a1f", 0.75 * out, 0.75);
  if (pose.crack || pose.shot) light(at((pose.crack === "left" ? "left" : "right") + "MiddleDistal", 0, 0.03, 0.08), "#8fdcff", 1.3, 0.6);
  if (pose.wreath) for (const x of [0.13, -0.13]) light(at("head", x, 0.02, 0.12), "#ff4fc8", pose.wreath === 2 ? 0.62 : 0.3, 0.5);
  if (pose.flame) light(at(pose.lighter + "IndexProximal", 0, 0.06, 0.05), "#ffa53a", 1.0 + 0.1 * Math.sin(time * 13) + 0.06 * Math.sin(time * 31), 0.44);
  if (pose.cigarette) light(at((pose.mirror ? "left" : "right") + "IndexIntermediate", 0, 0.03, 0.06), "#ff7a30", (pose[pose.mirror ? "left" : "right"].hold ? 0.75 : 0.42) + 0.06 * Math.sin(time * 9), 0.34);
  deepLit += ((pose.deep ? 1 : 0) - deepLit) * Math.min(1, Math.max(0, time - deepSeen) * 1.3); deepSeen = time;
  if (deepLit > 0.02) {
    const k = deepLit * (0.8 + 0.35 * machine.beat); light(at("head", 0, 0.05, 0.14), "#ff2d6b", 0.5 * k, 0.36);
    light(at("head", 0, 0.16, -0.24), "#ff1f45", 2.6 * k, 0.95); for (const x of [0.4, -0.4]) light(at("chest", x, 0.05, 0.14), "#ff2448", 2.1 * k, 1.15);
  }
  if (screens.level > 0.05) { const c = screens.colours.main, k = screens.level, near = pose.holo === "call" ? 0.08 : /^mind/.test(pose.holo || "") ? 0.22 : 0.4; if (pose.holo !== "wait") { light(at("chest", 0.42, 0.12, 0.42), c, near * k, 0.95); light(at("chest", -0.42, 0.12, 0.42), c, near * k, 0.95); } else light(at("chest", 0, 0.1, -0.5), c, 0.6 * k, 0.9); }
  if (pose.moon) light(at("head", 0.2 * pose.moon, 0.42, 0.1), "#cfdcff", 0.42, 0.95);
  return list;
}

function feel() {
  if (!cursor.at) return;
  const [x, y] = cursor.at, gl = renderer.getContext(), size = 7, pixels = new Uint8Array(size * size * 4);
  let solid = false;
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
    gl.readPixels(Math.round(x * gl.drawingBufferWidth) - 3, Math.round((1 - y) * gl.drawingBufferHeight) - 3, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 24) { solid = true; break; }
  }
  const button = !show_ && !closeUp && buttons.over(x * window.innerWidth, y * window.innerHeight, solid, clock(), screens.around); // what a button opens too
  cursor.her = solid;
  const stops = caption.over(x * window.innerWidth, y * window.innerHeight); if (button || stops) solid = true;
  if (button !== cursor.button) { cursor.button = button; post({ type: "on_button", on: button }); }
  if (buttons.grip !== cursor.grip) { cursor.grip = buttons.grip; post({ type: "slider", on: buttons.grip }); }
  if (solid !== cursor.solid) { cursor.solid = solid; post({ type: "solid", on: solid }); }
  cursor.at = null;
}

// Auto: 30, 60 or 120, as 90 is uneven on a 120 Hz screen.
const STILL = 30, CALM = 60, QUICK = 120, SLOW = 15, BRISK = 150, HOLDS = 0.3; // SLOW, BRISK: points of the screen a second; HOLDS: seconds
const places = new WeakMap(), spot = new THREE.Vector3(), seenBy = new THREE.Matrix4();
let quickUntil = 0, calmUntil = 0;
const rate = (now) => (frames > 0 ? frames : now < quickUntil ? QUICK : now < calmUntil ? CALM : STILL);

// Speed of `spot` on the screen. What flickers to and fro does not count.
function pace(thing, n, dt, now) {
  spot.applyMatrix4(seenBy);
  const x = (spot.x / 2) * window.innerWidth, y = (spot.y / 2) * window.innerHeight, points = places.get(thing) || places.set(thing, []).get(thing), was = points[n];
  if (!was || now - was.at > 0.1) { points[n] = { x, y, vx: 0, vy: 0, at: now }; return 0; }
  if (was.at === now) return 0; // meshes share their bones
  const vx = (x - was.x) / dt, vy = (y - was.y) / dt, speed = Math.hypot(vx, vy), before = Math.hypot(was.vx, was.vy), on = vx * was.vx + vy * was.vy > 0.5 * speed * before;
  Object.assign(was, { x, y, vx, vy, at: now });
  return on ? Math.min(speed, before) : 0;
}
function watchSpeed(dt, now) {
  let most = 0; seenBy.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  scene.traverseVisible((o) => {
    if (o.isSkinnedMesh) return o.skeleton.bones.forEach((bone) => { spot.setFromMatrixPosition(bone.matrixWorld); most = Math.max(most, pace(bone, 0, dt, now)); });
    const points = o.isMesh && o.geometry.attributes.position; if (!points || [o.material].flat()[0].opacity < 0.1) return;
    for (const part of [0, 0.5, 0.99]) { spot.fromBufferAttribute(points, Math.floor(points.count * part)).applyMatrix4(o.matrixWorld); most = Math.max(most, pace(o, part, dt, now)); }
  });
  // What moves without any point of it moving: her lips, the light in the cables, her copy.
  const own = motion?.keys[key], alive = state === "speaking" || talk > 0.02 || own?.murmur || own?.deep || screens.info.out;
  if (most > SLOW || alive) calmUntil = now + HOLDS;
  if (most > BRISK) quickUntil = now + HOLDS;
  return most;
}

let due = 0;
function pump(force) {
  const now = clock();
  // Counted on, or 90 a second become 120.
  if (!whole || ((away || now < due - 0.004) && !force)) return;
  due = Math.max(due, now - 2 / rate(now)) + 1 / rate(now);
  const dt = Math.min(0.1, now - last), steps = Math.max(1, Math.ceil(dt / 0.05)); // longer steps shake the springs: 15 a second takes two
  last = now;
  orbit += (orbitGoal - orbit) * gain(dt, 12);
  if (!closeUp) aimCamera();
  for (let n = steps - 1; n >= 0; n--) update(dt / steps, now - (n * dt) / steps);
  draw(now);
  feel();
  if (frames < 0 && quickUntil - now < HOLDS / 2) watchSpeed(dt, now);
}

let torn = false;
let away = false;
let whole = false; // or she stays half made if the rest fails
function draw(time) {
  paint.shade(renderer, scene, camera);
  if (jolt <= 0) return renderer.render(scene, camera);
  const w = window.innerWidth, h = window.innerHeight, beat = Math.floor(time * 22), noise = (n) => { const s = Math.sin(n * 127.1 + beat * 311.7) * 43758.5; return s - Math.floor(s); };
  renderer.setScissorTest(true);
  for (let y = 0, n = 0; y < h; n++) {
    const tall = Math.max(4, h * (0.012 + 0.075 * noise(n + 0.3))), off = noise(n + 0.7) > 0.45 ? (noise(n + 0.1) - 0.5) * w * 0.11 * Math.min(1, jolt * 6) : 0;
    renderer.setScissor(0, y, w, tall); if (off) camera.setViewOffset(w, h, off, 0, w, h); renderer.render(scene, camera); if (off) camera.clearViewOffset(); y += tall;
  }
  renderer.setScissorTest(false);
}

let screenAsked = 0;
function frame() { screenAsked = performance.now(); pump(); requestAnimationFrame(frame); }

const asides = { until: 0, after: ["standby", ""], lips: false };
function talkTo(name, seconds) {
  const { after } = asides; if (wanted === "speaking" && !asides.until) return;
  asides.until = 0; if (name) { show(name); Object.assign(asides, { until: clock() + seconds, lips: name === "speaking" }); } else show(...after);
  asides.after = after;
}

// The sign over her says what she plays: she thinks on for seconds after the session has begun to work, and thinks while it only writes.
let signed = null, signedAs = null;
function sign() {
  if (!signed) return;
  let [text, talk, name, now, colour, icons, other] = signed;
  const plays = state === "thinking" ? "working" : state === "coding" ? "coding" : "";
  if (other?.length && plays && plays !== now && ["working", "coding"].includes(now)) { now = plays; [text, colour] = other; }
  if (now === signedAs) return;
  signedAs = now; caption.voicing(text, name, now, colour, icons, talk); buttons.talks(talk || !["waiting", "working", "coding"].includes(now) ? text : "", colour, talk); // waiting, working and coding are of the session, not of her voice
}

// out: subagents of her session are at work, and her copies with them
function show(name, what = "", out) {
  if (!STATES[name]) return;
  if (out !== undefined && !!out !== agentsOut) {
    agentsOut = !!out; crewSent = false; crewSince = clock();
    if (agentsOut && !(isOwed() && owedKind === "web")) { owed = crewSince; owedKind = "agent"; if (state === "coding" && motion && !motion.whole && !asked) until = Math.max(crewSince, begun + Math.min(span, STAY)); }
  }
  if (name === "coding" && what === "write" && !plugged && !show_) { name = "thinking"; what = ""; }
  asides.after = [name, what]; if (asides.until > clock() && name !== "speaking" && name !== "listening") return;
  asides.until = 0;
  const now = clock();
  if (wanted === "standby" && name !== "standby") { hardSince = now; nextAside = Math.max(nextAside, now + between(ASIDE)); }
  if (name === "standby" && wanted !== "standby") { worn = now - hardSince > HARD && now - lastWorn > WORN_AGAIN; if (worn) lastWorn = now; }
  if (broken && wanted === "coding" && name !== "coding" && busy > broken) { broken = false; if (!reaction && (state === "coding" || state === "thinking")) react("shot", 1); }
  if (name !== wanted || what !== kind) busy = now;
  if (name !== wanted) wantedSince = now;
  wanted = name;
  hurry = name === "thinking" && what === "voice";
  if (name !== "coding" && name !== "thinking") owed = shownUntil = -99;
  if (name === "coding" && what !== kind && what === "web" && !(state === "coding" && motion?.for?.includes(what))) { owed = now; owedKind = what; }
  if (name !== "coding" || what === kind) return;
  kind = what;
  // Only a tool with a motion of its own ends what she does early.
  if (state === "coding" && motion && !motion.whole && !asked && (bored || OWN[what] || motion.for)) until = Math.max(clock(), begun + Math.min(span, STAY));
}

function play(name, keys, side = 1) { reaction = { name, keys, key: 0, left: between(keys[0].hold), side }; }

const plugIn = () => play("jack in", JACK_IN);

const react = (name, side) => play(name, REACTIONS[name], side);

const lateKeys = WAITING.find((m) => m.name === "it is late").keys;

function follow(x, y, near, px, py) {
  const now = clock(), dx = px - mouse.x, moved = Math.hypot(dx, py - mouse.y) > 0.004, free = !reaction && state !== "speaking" && state !== "listening";
  if (!moved) return;
  if (mouse.at && now - mouse.at > AWAY_FOR && free) react("glance", 1);
  const way = Math.abs(dx) > 0.03 ? Math.sign(dx) : 0; if (way && way !== mouse.way) { if (Math.abs(px - mouse.from) > 0.25) mouse.turns.push(now); mouse.way = way; mouse.from = mouse.x; }
  mouse.turns = mouse.turns.filter((t) => now - t < 1.6); Object.assign(mouse, { x: px, y: py, at: now });
  if (mouse.turns.length >= 5 && near && free && now > mouse.next) { mouse.turns = []; mouse.next = now + 25; react("chase", x < 0 ? -1 : 1); }
}

let alarms = 0;
function roused() {
  if (motion?.name !== "deep dive" || !motion.keys[key]) return false;
  const back = motion.keys.findIndex((k, i) => k.ghost && !motion.keys[i + 1]?.ghost);
  if (motion.keys[key].ghost && key < back && !motion.roused) {
    const now = motion.keys[key], g = now.ghost, scared = (hold, look, more) => ({ ...now, holo: "danger", hold, ghost: { ...g, torn: 0.25, speed: 2, left: HAND.guard, right: HAND.guard, look, ...more } });
    const hurry = [scared(0.3, [-0.8, 0.15]), scared(0.3, [0.8, -0.1]), scared(0.3, [0, 0.6], { head: [-0.1, 0, 0] }), scared(1, [0, -0.3], { torn: 0.12, left: HAND.type, right: HAND.type, head: [0.07, 0, 0] })];
    const keys = [...motion.keys.slice(0, key), ...hurry, { ...motion.keys[back], hold: 0.6, ghost: { ...motion.keys[back].ghost, speed: 2.6 } }, ...motion.keys.slice(back + 1)];
    motion = { ...motion, keys, roused: true }; left = 0.3;
  }
  return true;
}

function alarm() {
  broken = clock();
  if (roused()) { body.shove("chest", 1, false); return; }
  if (state === "speaking" || state === "listening" || reaction?.name === "alarm") return;
  play("alarm", ALARMS[alarms++ % ALARMS.length]);
}

function ask(name) {
  const [from, what, n] = name.split("/");
  if (from === "reactions") return react(what, 1);
  if (from === "touch") { const { keys } = (TOUCH[what] || ENOUGH)[n]; return play(TOUCH[what] ? what : "enough", keys); }
  if (from === "alarm") return play("alarm", ALARMS[what]);
  if (name === "jack in") { plugged = false; return plugIn(); }
  const found = (from === "bored" ? WAITING : STATES[from]).find((m) => m.name === what);
  if (!found || state === "speaking" || state === "listening") return;
  reaction = finish = null; begin(found, bored && WAITING.some((m) => m.name === what)); asked = true;
}

const PARTS = [["hair", "head", 0.09, [0, 0.12, 0]], ["face", "head", 0.075, [0, 0.015, 0.05]], ["chest", "chest", 0.1, [0, 0.04, 0.05]], ["belly", "spine", 0.085, [0, 0, 0.05]], ["hips", "hips", 0.09, [0, -0.01, 0.05]],
  ...["left", "right"].flatMap((s) => [["shoulder", s + "UpperArm", 0.075, [0, 0, 0]], ["arm", s + "UpperArm", 0.055, , s + "LowerArm"], ["arm", s + "LowerArm", 0.045, , s + "Hand"], ["hand", s + "Hand", 0.05, , s + "MiddleProximal"], ["thigh", s + "UpperLeg", 0.08, , s + "LowerLeg"], ["leg", s + "LowerLeg", 0.065, , s + "Foot"], ["foot", s + "Foot", 0.07, [0, -0.04, 0.05]]])];
function touched(x, y) {
  const flat = (v) => { const p = v.clone().project(camera); return [((p.x + 1) / 2) * camera.aspect, (1 - p.y) / 2]; }, spot = (name) => position(body.bone(name));
  const metre = (() => { const a = spot("chest"), b = a.clone().setY(a.y + 1); return Math.abs(flat(a)[1] - flat(b)[1]); })(), px = x * camera.aspect, behind = Math.cos(orbit) < -0.2;
  let best = ["chest", 9], where = 1, spotAt = null;
  const list = [...PARTS, ...(character.cable?.box && !behind ? [["deck", "hips", 0.055, character.cable.box[0].map((v, i) => (v + character.cable.box[1][i]) / 2)]] : [])];
  for (const [part, bone, size, off, to] of list) {
    if (!body.bone(bone)) continue;
    const from = spot(bone).add(new THREE.Vector3(...(off || [0, 0, 0])).applyQuaternion(facing(body.bone(bone)))), a = flat(from), b = to && body.bone(to) ? flat(spot(to)) : a;
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), far = Math.hypot(px - a[0] - dx * t, y - a[1] - dy * t) / metre / size;
    if (far < best[1]) { best = [part, far]; spotAt = from; where = /^right/.test(bone) ? -1 : /^left/.test(bone) ? 1 : px > flat(spot("chest"))[0] === !behind ? 1 : -1; }
  }
  const eye = camera.position, way = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(eye).normalize();
  return [behind && /chest|belly/.test(best[0]) ? "back" : best[0], where, eye.clone().addScaledVector(way, (spotAt || spot("chest")).distanceTo(eye) - 0.14), behind];
}

const AGAIN = 10, TIRED = 25, past = []; // seconds
const SAYS = 0.62, DISTURBED = 0.25, said = []; // about half of all clicks: a line said just now is left out
const known = {}; let spent = -99; // known: touches each part has in mind; spent: when her patience was last out
function remark(name) {
  const at = { standby: "", thinking: "thinking", coding: "working" }[wanted]; if (at === undefined || show_ || Math.random() >= SAYS) return;
  const list = (character.says?.[at && Math.random() < DISTURBED ? at : name] || []).filter(([english]) => !said.includes(english)); if (!list.length) return;
  const [english, korean, japanese] = list[Math.floor(Math.random() * list.length)]; said.push(english); if (said.length > 4) said.shift(); post({ type: "remark", english, korean, japanese }); return english;
}

// For the private chat: what was touched, what she did and what she said to it, if anything.
const tell = (part, reaction) => { const line = remark(reaction); if (!show_) post({ type: "touched", part, reaction, said: line || "" }); };

function click(x, y) {
  if (caption.over(x * window.innerWidth, y * window.innerHeight)) { caption.say("", clock()); return post({ type: "voice_stop" }); }
  if (!show_ && buttons.press(x * window.innerWidth, y * window.innerHeight)) return;
  if (cursor.her === false) return; // beside her
  const now = clock(), last = clicks[clicks.length - 1]; let [part, side, at, behind] = touched(x, y);
  if (last && reaction && now - last.at < AGAIN && /^(hand|arm|shoulder)$/.test(part) && last.part !== "hand" && Math.hypot((x - last.x) * camera.aspect, y - last.y) < 0.06) ({ part, side } = last);
  clicks = clicks.filter((c) => now - c.at < AGAIN).concat({ at: now, part, side, x, y });
  const was = known[part], habit = was ? was.n * Math.exp((was.at - now) / TIRED) : 0, first = TENDER[part] && habit < 0.3, start = first ? 1 : 1 / (1 + 0.6 * habit); known[part] = { n: habit + 1, at: now }; hit.show(at, part === "hair" ? 1 : 0.55);
  if (roused()) return body.shove(part, side, behind);
  if (show_ && state === "standby") until = clock() + 0.05;
  const many = clicks.length >= 6 && !first, all = many ? ENOUGH : TOUCH[part], times = clicks.filter((c) => c.part === part).length, level = Math.min(times, Math.max(...all.map((a) => a.level || 1)));
  const firm = all.filter((a) => (a.level || 1) === level), fit = (firm.length ? firm : all.filter((a) => !a.level)).filter((a) => (first ? !a.again && !a.still && !a.level : times > 1 || !a.again));
  const fresh = fit.filter((a) => !past.includes(a.name)), list = fresh.length ? fresh : fit;
  const weigh = (a) => (a.still ? 0.4 + 0.6 * habit : 1); let dice = Math.random() * list.reduce((sum, a) => sum + weigh(a), 0);
  const next = list.find((a) => (dice -= weigh(a)) < 0) || list[list.length - 1], out = many || next.last; past.push(next.name); if (past.length > 3) past.shift();
  body.shove(part, side, behind, next.still ? 0.12 : start);
  lastBored = Math.max(lastBored, now - REST_TIME + 20);
  if (out) { const before = spent; spent = now; clicks = []; if (now - before < 30) { tell(part, "sulk"); return react("sulk", 1); } }
  tell(part, next.name);
  const eased = next.keys.map((k, i) => (i || !k.blush ? k : { ...k, blush: k.blush * start, face: { surprised: start, oh: 0.5 * start }, shrug: k.shrug.map((v) => v * start), speed: 1 + ((k.speed || 1) - 1) * (0.4 + 0.6 * start) }));
  play(out ? "enough" : part, side < 0 && !next.one ? eased.map(flip) : eased);
}

// metres
function view(x, y, height, angle = 0) {
  closeUp = true; camera.fov = 18;
  const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(9));
  camera.position.set(x + Math.sin(angle) * distance, y, Math.cos(angle) * distance);
  camera.lookAt(x, y, 0); camera.updateProjectionMatrix();
}

window.avatar = {
  show_: (on = !show_, lists = character.show) => {
    order = lists;
    if (on) { let seed = 20261228; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } else Math.random = dice;
    if (on) buttons.show(false);
    if (on && !show_) cableIn = -999;
    show_ = on ? { standby: 0, thinking: 0, coding: 0, speaking: 0, listening: 0 } : null; forced = null; motion = null; nextAside = clock() + (on ? 1e9 : between(ASIDE)); return !!show_; },
  // For when the screen does not ask.
  pump: (force) => { if (force || performance.now() - screenAsked > 50) pump(force); },
  show, talkTo, view, click, touched, react, alarm, jackIn: () => { plugged = false; plugIn(); },
  resize: () => { closeUp = false; resize(); },
  // For checking. high: metres, angle: degrees
  close: (bone, high, angle = 0, up = 0) => { closeUp = true; const p = position(body.bone(bone)), a = (angle * Math.PI) / 180; p.y += up; camera.fov = 18; const far = high / 2 / Math.tan((9 * Math.PI) / 180); camera.position.set(p.x + Math.sin(a) * far, p.y, p.z + Math.cos(a) * far); camera.lookAt(p); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); },
  carry: (x, y) => body.carried(+x || 0, +y || 0),
  shown: (yes) => { away = !yes; },
  edge: (soft) => paint.edge(soft),
  quality: (name) => { if (typeof name === "object") { const { rate = frames, ...more } = name; frames = rate; quality = { ...quality, ...more }; } else quality = QUALITY[name] || quality; resize(); paint?.detail(quality.shadows); }, // a name of QUALITY, or { rate }: pictures a second
  hears: (text) => caption.hears(text),
  voicing: (text, talk, name, now, colour, icons, alarm, other) => { signed = [text, talk, name, now, colour, icons, other]; signedAs = null; sign(); }, // talk: whether Talk is on
  caption: (text, silent, name, state, colour, icons, alarm) => caption.say(String(text || ""), clock(), silent, alarm), // silent: without her voice; the four between are of voicing
  rotate: (turn) => { orbitGoal -= turn * Math.PI; },
  // wide, round: how close to "ee" and "oo"
  lip: (level, wide = 0, round = 0) => { lips.level = Math.max(0, Math.min(1, +level || 0)); lips.wide = +wide || 0; lips.round = +round || 0; lips.at = clock(); },
  gaze: (x, y, near, px, py) => { follow(+x || 0, +y || 0, !!near, px, py); cursor.x = +x || 0; cursor.y = +y || 0; cursor.near = !!near; cursor.at = [px, py]; },
  settings: (now) => buttons.settings(now),
  inChat: (open, alone) => { buttons.inChat(open, alone); caption.alone = bubble.alone = screens.alone = alone; },
  buttons: () => buttons,
  stand: (at) => buttons.stand(at),
  slide: (x, y, done) => buttons.slide(window.innerWidth / 2 + x, y * window.innerHeight, done), // x: points from the middle, which stays when the window grows
  menu: (name) => (name === "front" ? (orbitGoal = Math.round(orbitGoal / (2 * Math.PI)) * 2 * Math.PI) : ask(name)),
  // For checking, from here on.
  aside: (name) => play("aside", ASIDES.find((m) => m.name === name).keys),
  play: (from, name, other = false) => { forcedOther = other; bored = false; forced = name ? [...STATES[from], ...WAITING].find((m) => m.name === name) : null; finish = null; state = wanted = from; motion = null; },
  pose: (key) => { forced = { name: "pose", keys: [{ hold: 99, ...key, left: HAND[key.left] || key.left || HAND.hang, right: HAND[key.right] || key.right || HAND.hang }] }; forcedOther = false; finish = null; state = wanted = "standby"; motion = null; },
  set: (name, value) => { fixed[name] = value; },
  simulate: (seconds, voice) => { for (let t = 0; t < seconds; t += 1 / 60) { skipped += 1 / 60; last = clock(); if (voice) { lips.level = Math.max(0, 0.5 + 0.5 * Math.sin(last * 17) * Math.sin(last * 5)); lips.at = last; } update(1 / 60, last); } },
  motions: (name) => (name === "reactions" ? Object.entries(REACTIONS).map(([n, keys]) => ({ name: n, keys })) : name === "alarms" ? ALARMS.map((keys, n) => ({ name: "alarm " + n, keys })) : name === "bored" ? WAITING : name === "jack" ? [{ name: "jack in", keys: JACK_IN }] : STATES[name]).map((m) => [m.name, m.keys.map((k) => (Array.isArray(k.hold) ? (k.hold[0] + k.hold[1]) / 2 : k.hold))]),
  now: () => ({ state, motion: motion?.name, key, wanted, waits: bored || !!finish, rests, pictures: rate(clock()) }),
  speed: (dt) => watchSpeed(dt, clock()),
  keys: () => motion?.keys.length || 0,
  // How far the corners of her mouth are up; -0.3 is level.
  smile: () => {
    const head = []; vrm.scene.traverse((o) => { if (o.morphTargetDictionary?.flat !== undefined && !o.userData.noSmile) head.push(o); });
    if (!lipsAt) for (const o of head) {
      const by = o.geometry.morphAttributes.position[o.morphTargetDictionary.flat], all = [...Array(by.count).keys()].filter((i) => Math.abs(by.getY(i)) > 1e-4); if (!all.length) continue;
      const xs = all.map((i) => o.geometry.attributes.position.getX(i)), middle = (Math.min(...xs) + Math.max(...xs)) / 2, low = all.slice().sort((a, b) => by.getY(a) - by.getY(b)), left = low.filter((i) => o.geometry.attributes.position.getX(i) > middle), right = low.filter((i) => o.geometry.attributes.position.getX(i) <= middle);
      lipsAt = { o, at: [left[0], right[0], ...low.slice(-1)] };
    }
    const [a, b, c] = lipsAt.at.map((i) => lipsAt.o.localToWorld(lipsAt.o.getVertexPosition(i, new THREE.Vector3())).project(camera)), across = (u, v) => [(u.x - v.x) * camera.aspect, u.y - v.y], [w, h] = across(a, b), [x, y] = across(c, b), far = Math.hypot(w, h);
    return (w * y - h * x) / far / far;
  },
  depth: (side) => body.depth(side),
  elbow: (side) => body.elbow(side),
  rolls: (side) => body.rolls(side),
  pierce: (side) => body.pierce(side),
  shapes: () => screens.shapes(),
  width: () => {
    const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, rows = 90, line = new Uint8Array(w * 4), v = new THREE.Vector3(0, 1, 0).project(camera), u = new THREE.Vector3(1, 1, 0).project(camera), metre = ((u.x - v.x) / 2) * w, mid = ((v.x + 1) / 2) * w; let low = mid, high = mid;
    renderer.render(scene, camera); for (let r = 0; r < rows; r++) { gl.readPixels(0, Math.floor((r + 0.5) * h / rows), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, line); for (let x = 0; x < low; x++) if (line[x * 4 + 3] > 70) { low = x; break; } for (let x = w - 1; x > high; x--) if (line[x * 4 + 3] > 70) { high = x; break; } }
    return [(mid - low) / metre, (high - mid) / metre];
  },
  jolt: () => jolt > 0,
  extra: (name) => extras.find((e) => e.constructor.name === name),
  draw: () => draw(clock()),
  late: () => reaction?.keys === lateKeys || motion?.name === "it is late",
  what: () => (reaction ? [...Object.values(TOUCH).flat(), ...ENOUGH].find((t) => t.keys === reaction.keys || t.keys.length === reaction.keys.length && t.keys.every((k, i) => k.hold === reaction.keys[i].hold))?.name || reaction.name : ""),
  near: (x, y, part) => { const list = [[0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]]; return list.every(([a, b]) => touched(x + a, y + b)[0] === part); },
  touch: (part, n, side = 1) => { const all = part === "enough" ? ENOUGH : TOUCH[part], { keys, one } = all[n] || all.find((a) => a.name === n); play(part, side < 0 && !one ? keys.map(flip) : keys); },
  touches: () => Object.entries({ ...TOUCH, enough: ENOUGH }).flatMap(([part, all]) => all.map((a, n) => [part, n, a.keys.map((k) => k.hold)])),
  part: (x, y, bone) => {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera); vrm.scene.updateMatrixWorld(true);
    const hit = ray.intersectObject(vrm.scene, true).find((h) => h.object.isSkinnedMesh), { index, attributes } = hit.object.geometry, at = (i) => hit.object.localToWorld(hit.object.getVertexPosition(i, new THREE.Vector3()));
    const key = (i) => ["getX", "getY", "getZ"].map((f) => attributes.position[f](i).toFixed(5)).join(), owner = new Map(), find = (k) => { while (owner.get(k) !== k) k = owner.get(k); return k; };
    for (let i = 0; i < index.count; i++) { const k = key(index.getX(i)); if (!owner.has(k)) owner.set(k, k); }
    for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((n) => find(key(index.getX(i + n)))); owner.set(b, a); owner.set(find(c), a); }
    const mine = find(key(hit.face.a)), b = body.bone(bone), from = position(b), turn = facing(b).invert(), box = new THREE.Box3(); let count = 0;
    for (let i = 0; i < index.count; i++) if (find(key(index.getX(i))) === mine) { box.expandByPoint(at(index.getX(i)).sub(from).applyQuaternion(turn)); count++; }
    return { name: hit.object.name, count, min: box.min.toArray(), max: box.max.toArray(), hit: hit.point.sub(from).applyQuaternion(turn).toArray() };
  },
  screens: () => screens,
  behind: () => { const b = screens.behind; return b ** 3 * (b * (b * 6 - 15) + 10); },
  rope: () => (cable.nodes || []).map((n) => n.p.toArray()),
  cable: () => ({ plugged, shown: cable.length > 0.04, carried: cable.carried, busy: !!reaction }),
  turn: (name) => facing(body.bone(name)).toArray(),
  where: (name) => position(body.bone(name)).toArray(),
};

window.addEventListener("resize", resize);
load().then(() => {
  const start = location.hash.slice(1);
  if (STATES[start]) state = wanted = start;
  vrm.springBoneManager?.reset();
  for (let i = 0; i < 120; i++) update(1 / 60, i / 60);
  last = clock(); whole = true;
  document.title = "ready";
  post({ type: "menu", groups: MENU });
  post({ type: "ready" });
  frame();
}).catch((err) => {
  document.title = "failed: " + err.message;
  post({ type: "error", message: err.message + "\n" + err.stack });
});
