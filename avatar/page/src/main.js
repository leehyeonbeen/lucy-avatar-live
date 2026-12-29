// A 3D character for the overlay window. rig.js and body.js move the bones, motions.js holds everything they do as data,
// effects/ draws what appears around them, and characters/<name>.js brings the model and its settings.
// Quick test: ./install.sh --build, then open local/build/index.html#thinking
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import { Body } from "./body.js";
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
import { Plans } from "./effects/plans.js";
import { Screens } from "./effects/screens.js";
import { Smoke } from "./effects/smoke.js";
import { Swarm } from "./effects/swarm.js";
import { Wire } from "./effects/wire.js";
import { HAND, ALARMS, ASIDES, AWAY, BACK, CHECK, ENOUGH, FULL, FULL_FRONT, FULL_LOW, JACK_IN, MENU, PAUSE, REACTIONS, REST, RISE, STATES, TOUCH, WAITING, WORN, canFlip, flip } from "./motions.js";
import { facing, position, gain } from "./shared.js";

const MARGIN = 0.035; // empty part of her own box above her hair and below her boots
const PAD = { top: 0.22, bottom: 0.03 }; // room around that box for raised hands, as in Overlay.swift
const CAMERA_HEIGHT = 1.2; // metres above the floor
const HEAD_AT = 1.515; // metres; every character is brought to this height of its head bone, which all motions are made for
const FACE_DOWN = 0.06; // radians; turns the face down to the camera, which is lower than the eyes
const SETTLE = 1.6; // seconds she stays with thinking or working before changing between them
// Seconds a motion gets before she leaves it for another state or kind of work; a shorter one is played to its end. A session changes
// between thinking and work every ten seconds or so: left at once, motions were cut off after three and all looked like their beginnings.
const STAY = 6;
const QUIET = 1.5; // seconds without her voice before her hands rest. Between two sentences it is silent for 0.6 s: resting then cut every motion in two
const LAG = 2.5; // but she is never more than so many seconds behind the session; a change that is over sooner she lets pass
const BUSY = { speaking: 1 }; // a touch does not take her hands off this
const WHOLE = { alarm: 1, "jack in": 1 }; // these do
const TENDER = { chest: 1, belly: 1, hips: 1 }; // where a touch startles her
const FITTING = 0.5; // how often a motion that shows the kind of work is chosen over a general one
// Kinds of work with a picture of their own (globe, scan, assemble, dispatch). Such a call is often over in a second, before she has
// turned to it: she owes it its motion for KEEP seconds, and plays it although the session is thinking again.
const OWN = { web: 1, read: 1, edit: 1, agent: 1 }, KEEP = 8;
const LONG = 15, REST_TIME = 120; // seconds one command takes before she gets bored (one in seven takes that long, one in twenty more than 25); seconds until she may be bored again
const FRESH = 300; // seconds until a motion she has done is as likely as before
const HARD = 480, WORN_AGAIN = 1500; // seconds of work after which she is worn out, and until she may be so again: most turns are long, and she would begin nearly every rest with it
const AWAY_FOR = 300; // seconds without the mouse after which she notices that someone is back
const ASIDE = [70, 160]; // seconds between two small things she does in the middle of thinking or work, like a sneeze
const RARE = 100, SCENE = 0.4; // seconds between the great scenes (monowire, deep dive, her double), and how often one is chosen after that

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
// How much is drawn; chosen in the right-click menu. pixels: the most points of the picture for one point of the window (a screen has
// two). shadows: how fine those are that her parts throw on each other, 0 for none. lamps: screens, embers and the wire light her.
// rate: pictures a second.
// What a level draws. Measured in her window, it is the pictures a second that cost: at work Best takes 57% of a processor core,
// Medium 37%, Low 27%, and 25%, 12%, 7% while she stands; the graphics card hardly notices any of them. Shadows finer than 1024
// look no different, even from close by, and neither does drawing her finer than the screen: Best has neither.
const QUALITY = { low: { pixels: 1, shadows: 0, lamps: false, rate: 20 }, medium: { pixels: 1.5, shadows: 1024, lamps: true, rate: 30 }, best: { pixels: 3, shadows: 1024, lamps: true, rate: 60 } };
let frames = window.FRAMES || 0; // pictures a second as chosen in her menu; 0: as the quality has it
let quality = { ...(QUALITY[window.QUALITY] || QUALITY.medium), ...(frames && { rate: frames }) };
const points = () => Math.min(quality.pixels, window.devicePixelRatio); // for each point of the page: what the level allows, and no more than the screen shows
renderer.setPixelRatio(points());
document.body.appendChild(renderer.domElement);
const character = { name: "", callers: [{ name: "Unknown" }], mouth: [0, 0, 0.11], ...window.CHARACTER };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, 0.1, 30);
const post = (message) => window.webkit?.messageHandlers?.avatar?.postMessage(message);

let vrm = null, body = null, paint = null, screens = null, eyes = null, cable = null, smoke = null, bubble = null, caption = null, hit = null, extras = [], tall = 1.72, last = 0, closeUp = false;
let orbit = 0, orbitGoal = 0; // how far she is turned, in radians
let state = "standby", wanted = "standby", since = 0, talk = 0, quietFor = 9;
let kind = "", busy = 0, begun = 0, until = 0, lastRare = -30, nextAside = 60; // kind: what the tool at work does, see motions.js; busy: when it began
let lastBored = -99, wantedSince = 0, rests = false, span = 1; // wantedSince: when the session last changed what it does; span: how long this pastime takes
let asked = false; // the motion was chosen from the menu
let bored = false, finish = null; // finish: what she still does when the wait is over, before anything else
let motion = null, seen = {}, tempo = 1, key = 0, left = 0, forced = null, forcedOther = false; // seen: when each motion was last begun; tempo: how briskly she does this one
let reaction = null, clicks = [], plugged = false; // plugged: the cable is in her neck
const SOON = 300; // seconds after the cable was last in during which she does not go through plugging it in again
let cableIn = -999; // when it was last in
const UNPLUG = 4; // seconds of rest after which the cable goes. It stays in while she says a note between two steps: taken out for each, it came and went all the time
let owed = -99, owedKind = "", shownUntil = 0, hurry = false; // owed: when a kind of work of OWN came, owedKind; shownUntil: its motion has its time until then; hurry: she turns to thinking at once
const cursor = { x: 0, y: 0, near: false, at: null, solid: null };
const lips = { level: 0, wide: 0, round: 0, at: -9, now: 0, w: 0, r: 0 };
let skipped = 0; // seconds that simulate() ran ahead of the clock
const clock = () => performance.now() / 1000 + skipped;
let hardSince = 0, lastWorn = -WORN_AGAIN, worn = false, broken = false; // hardSince: when she last began to work after a rest; broken: something failed and is not put right yet
let jolt = 0; // seconds for which her picture is still torn
const mouse = { x: 0, y: 0, at: 0, turns: [], way: 0, from: 0, next: 0 };
let lipsAt = null; // for checking, see smile()
const fixed = {}; // expressions held by set(), for checking the face

function decode(text) {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

// Reads the model and sets it up at the right height with its skeleton in place.
// Skin that lies under clothes is coarser than they are and comes through them where she bends far. A character's settings may
// name such parts ("tuck": [names, metres]): they are drawn in by that much, and the lines around them with them.
function tuck(scene, [names, by] = []) {
  if (!names) return;
  const rule = new RegExp(names), parts = [];
  scene.traverse((o) => { if (o.isMesh && rule.test(o.name) && o.geometry.attributes.normal) parts.push(o); });
  for (const part of parts) {
    const at = part.geometry.attributes.position, way = part.geometry.attributes.normal, was = at.clone();
    for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) - way.getX(i) * by, at.getY(i) - way.getY(i) * by, at.getZ(i) - way.getZ(i) * by);
    at.needsUpdate = true;
    scene.traverse((o) => { // its line is a hull around it and comes in with it, each point at a right angle to the hull
      if (!o.isMesh || o.geometry.attributes.normal || !o.name.startsWith(part.name + ".")) return;
      const hull = o.geometry.clone(); hull.computeVertexNormals();
      const line = o.geometry.attributes.position, out = hull.attributes.normal; let same = 0; // which side of the hull is its outside is told by the skin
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

async function load() {
  const data = decode(character.model);
  ({ vrm, body } = await build(data));
  const sun = new THREE.DirectionalLight("#ffffff", Math.PI); sun.position.set(0.4, 1.2, 2); // for models that are not drawn flat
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
  const ghost = new Ghost(scene, await build(data), vrm, screens);
  extras = [hit = new Hit(scene), new Spinner(scene, body), new Lighter(scene, body), new Machine(scene, body), new Keys(scene, body, screens), new Bar(scene, screens), new Plans(scene, screens), new Cube(scene, body, screens), new Globe(scene, body, screens), new Swarm(scene, body, screens), wire, wire2, new Moon(scene), new Ink(scene, body), new Snap(scene, body), new Gum(scene, body), new Braindance(scene, body), new Target(scene, body), new Toss(scene, body, screens), new Sweat(scene, body), new Watch(scene, body), new Duck(scene, body), new Pen(scene, body), new Bottle(scene, body), { update: (dt, time, pose) => ghost.update(dt, time, pose, { body }) }];
  resize();
}

function aimCamera() {
  const box = tall * (1 + 2 * MARGIN), distance = box / 2 / Math.tan(THREE.MathUtils.degToRad(9)), all = box * (1 + PAD.top + PAD.bottom);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(all / 2 / distance));
  camera.position.set(Math.sin(orbit) * distance, CAMERA_HEIGHT, Math.cos(orbit) * distance);
  camera.lookAt(0, tall / 2 + (box * (PAD.top - PAD.bottom)) / 2, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(); // light and shadow are worked out from it before the picture is drawn; a frame late they would lag behind when she is turned
}

function resize() {
  renderer.setPixelRatio(points());
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  aimCamera();
  if (last) renderer.render(scene, camera); // a new size empties the picture
}

// A character's settings may leave motions out ("skip") or make them more or less likely ("weight").
const likely = (m) => character.motions?.weight?.[m.name] ?? 1;
// For filming her: with a show on, each state plays the motions character.json lists under "show", in that order and for the same
// time every run, with none of what comes by chance (asides, pastimes, being worn out, mirrored motions).
let order = null; // the lists of the show
let show_ = null; // the place in each state's list
const dice = Math.random;
const between = (hold) => (Array.isArray(hold) ? hold[0] + (show_ ? 0.5 : Math.random()) * (hold[1] - hold[0]) : hold);

// One of a list, each as likely as the others unless the character's settings say otherwise. What she has just done comes back only slowly, so that all of them are seen.
function pick(list) {
  const time = clock(), worth = list.map((m) => likely(m) * (0.02 + Math.min(1, (time - (seen[m.name] ?? -FRESH)) / FRESH) ** 2));
  let at = Math.random() * worth.reduce((sum, w) => sum + w, 0);
  return list[Math.max(0, worth.findIndex((w) => (at -= w) <= 0))];
}

function choose() {
  if (forced && !bored) return begin(forced, state === "coding" && WAITING.includes(forced), forcedOther);
  if (show_ && order?.[state]?.length) {
    // A kind of work with a picture of its own (a search, an edit) is shown by that, as always; the list is for the rest.
    const due = state === "coding" && clock() - owed < KEEP && STATES.coding.find((m) => m.for?.includes(owedKind) && !m.rare && m.name !== motion?.name);
    if (due) owed = -99;
    const list = order[state], name = due ? due.name : list[show_[state]++ % list.length], next = [...STATES[state], ...WAITING].find((m) => m.name === name) || STATES[state][0];
    begin(next); tempo = 1; left = between(motion.keys[0].hold); bored = false; worn = false;
    return;
  }
  const time = clock(), all = STATES[state], usable = all.filter((m) => m !== WORN && !character.motions?.skip?.includes(m.name) && !(m.rare && time - lastRare < RARE) && !(m.later && time - since < 3)); // worn out she is only after long work, see below: not by lot
  if (worn && state === "standby") { worn = false; return begin(WORN); }
  let list = usable, must = false;
  if (state === "coding") {
    const due = time - owed < KEEP ? owedKind : "", fits = usable.filter((m) => m.for?.includes(due || kind) && m.name !== motion?.name && !(due && m.rare)); // not the same again at once: for writing there is only typing
    must = !!due && fits.length > 0 && !bored; owed = bored ? owed : -99;
    list = fits.length && (must || Math.random() < FITTING) ? fits : usable.filter((m) => !m.for);
  }
  if (bored) { bored = false; finish = ending({ ...REST, ...motion.keys[motion.keys.length - 1] }); left = finish[0].hold; lastBored = time; return; } // one pastime is enough: she takes the work back
  const waits = dull(time) && !must;
  const scenes = list.concat(usable).filter((m) => m.rare); if (scenes.length && !must && Math.random() < SCENE) list = scenes; else list = list.filter((m) => !m.rare);
  if (waits) list = WAITING;
  if (state === "standby") { const turn = list.filter((m) => !!m.quiet === !motion?.quiet); if (turn.length) list = turn; } // one motion, then she stands still for a moment; all of them, if a character has left one kind out
  begin(pick(list), waits, Math.random() < 0.5);
  if (must) shownUntil = begun + Math.min(span, STAY);
  if (time > nextAside && time - since > 3 && !waits && !motion.rare && !reaction && (state === "thinking" || state === "coding")) {
    const small = pick(ASIDES); seen[small.name] = time; nextAside = time + between(ASIDE); play("aside", Math.random() < 0.5 && canFlip(small) ? small.keys.map(flip) : small.keys);
  }
}

// Whether the command at work has taken so long that she turns to something else.
const dull = (time) => state === "coding" && wanted === "coding" && time - busy > LONG && time - lastBored > REST_TIME && !forced && !show_;

// other: the other way round, if the motion allows it
function begin(next, waits = false, other = false) {
  const own = next.keys, keys = other && canFlip(next) ? own.map(flip) : own;
  if (!waits) screens?.recast(!!show_); // other screens than last time; not for a wait, at which her screens stay as they are
  until = 0; asked = false; motion = { ...next, keys: waits ? [...(bored ? [] : AWAY[Math.floor(Math.random() * AWAY.length)].map((k) => (other ? flip(k) : k))), ...(Math.random() < 0.65 && !forced ? [other ? CHECK : flip(CHECK)] : []), ...keys] : keys }; bored = waits; tempo = forced ? 1 : 0.92 + Math.random() * 0.2;
  seen[next.name] = clock(); span = motion.keys.reduce((sum, k) => sum + (Array.isArray(k.hold) ? (k.hold[0] + k.hold[1]) / 2 : k.hold), 0) / tempo; key = 0; left = between(motion.keys[0].hold) / tempo; begun = clock(); if (next.rare) lastRare = begun;
}

function enter() {
  finish = null;
  if (WHOLE[reaction?.name] && (state === "speaking" || state === "listening")) reaction = null;
}

// What she does when a wait is over, from the pose she is in. When nothing is left to do, the work goes where it is.
function ending(now) {
  // She looks round and beckons to the side by which her screens went: the other way round if she threw them with her other hand.
  const turn = (v) => v && [v[0], -v[1], -v[2]], way = (k) => (screens.side < 0 ? { ...k, ...(k.turn && { turn: turn(k.turn) }), ...(k.spine && { spine: turn(k.spine) }), ...(k.head && { head: turn(k.head) }), ...(k.look && { look: [-k.look[0], k.look[1]] }), ...(k.left && k.right ? { left: k.right, right: k.left } : {}) } : k);
  const low = now.hips[1] < -0.3, rise = { ...RISE, leftFoot: now.leftFoot.map((v) => v * 0.5), rightFoot: now.rightFoot.map((v) => v * 0.5) }, back = BACK.map(way);
  const keys = wanted === "thinking" ? [low ? rise : { ...back[2], hold: 0.7 }] // the next thought does not wait
    : now.front ? [FULL_FRONT] : [{ ...now, ...(low ? FULL_LOW : way(FULL)) }, ...(low ? [rise] : []), ...(wanted === "standby" ? [] : back)];
  return [...keys, { ...keys[keys.length - 1], hold: 0.3, close: 1 }].map((k) => ({ ...REST, ...k, holo: "wait", done: 1 }));
}

// The pose of the state she is in, moving on to the next key or motion when its time is up.
function statePose(dt, time) {
  // The wait is over: the bar fills up, she gets up, takes the work back to her front and only then turns to what is next.
  const voice = wanted === "speaking" || wanted === "listening" || hurry; // is not kept waiting
  if (bored && !finish && !asked && (wanted !== state || until)) { bored = false; lastBored = time; if (!voice) { finish = ending({ ...REST, ...motion.keys[key] }); left = finish[0].hold; } }
  if (finish && voice) { finish = null; motion = null; }
  if (finish) {
    left -= dt;
    if (left <= 0) { finish.shift(); if (finish.length) left = finish[0].hold; else { finish = null; motion = null; } }
    if (finish) return finish[0];
  }
  if (asked && voice) asked = false;
  const goal = wanted === "thinking" && !hurry && (time - owed < KEEP || time < shownUntil) ? "coding" : wanted, asks = goal === wanted ? wantedSince : owed;
  if (goal !== state && !asked) { // a great scene is played to its end
    const swap = goal !== "standby" && goal !== "listening" && goal !== "speaking" && state !== "standby" && state !== "listening" && !hurry;
    if (!swap || (time - since > SETTLE && (!motion || time - asks > LAG || time >= begun + Math.min(span, STAY)) && !motion?.rare)) { state = goal; since = time; motion = null; if (state === "speaking") quietFor = 0; enter(); } // her voice comes a moment after she begins
  }
  // Bored, she ends what she is doing first: choose() turns to a pastime when this motion is over. Cut short, her copy was still out and
  // her screens were thrown behind her in the middle of it.
  if (!motion || (until && time >= until)) choose();
  // It begins when the cable is in. And a small thing in between, like a sneeze, takes her whole body: what she was about to do waits
  // for it, or it would go on unseen underneath and be half over.
  if (reaction?.name === "jack in" || reaction?.name === "aside") { if (shownUntil > time) shownUntil += dt; return { ...REST, ...motion.keys[key], ...(key ? {} : { ghost: undefined }) }; } // a ghost would hang half out of her until then
  left -= dt;
  if (left <= 0) { key++; if (key < motion.keys.length) left = between(motion.keys[key].hold) / tempo; else choose(); }
  rests = state === "speaking" && quietFor > QUIET && !forced;
  if (rests) { left = Math.max(left, 0.05); return PAUSE; }
  if (finish) return finish[0]; // the pastime is over
  const held = bored ? { holo: "wait", span } : {}; // the bar is nearly full when the pastime ends
  const now = motion.keys[key];
  return { ...REST, ...held, ...now, speed: (now.speed || 1) * tempo };
}

// A click plays its own keys; while she works or speaks only her face, head and back take part.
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
  if (!BUSY[state] || WHOLE[reaction.name] || TENDER[reaction.name] || reaction.name === "enough") return { ...act, holo: act.holo ?? pose.holo, call: act.call ?? pose.call, view: pose.view, pick: pose.pick, front: pose.front, ghost: pose.ghost, deep: pose.deep, span: pose.span }; // her screens stay, and the plans with the one she looked at
  return { ...pose, head: act.head, spine: act.spine, shrug: act.shrug, face: act.face, look: act.look, follow: act.follow, speed: act.speed, blush: act.blush };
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
  if (character.cable && !plugged && !reaction && (state === "coding" || next.plug) && next.plug !== "out") { // no work without the cable
    if (time - cableIn < SOON && !next.plug) plugged = true; // she had it in a moment ago: it is in again without the whole motion
    else plugIn();
  }
  const pose = reactionPose(next, dt);
  if (pose.plug === "out") plugged = false; else if (pose.plug === "in" && reaction?.name === "jack in") plugged = true; else if (state === "standby" && time - since > UNPLUG && !next.plug && reaction?.name !== "jack in") plugged = false;

  const m = lips.now, open = Math.max(0, 1 - lips.w - lips.r);
  const around = Math.atan2(Math.sin(orbit), Math.cos(orbit)), seen = Math.max(0, Math.cos(around * 0.75));
  const wander = [Math.sin(time * 0.43) * 0.1 + Math.sin(time * 0.91 + 1) * 0.05, Math.sin(time * 0.37) * 0.04];
  // Turned a little, she keeps looking at the viewer; from behind she looks ahead again.
  // Talking, she faces the viewer: the pointer mostly rests on the chat below her, and she would say it all with her head down.
  const free = cursor.near ? [cursor.x * 0.75 * Math.cos(around), cursor.y * 0.55] : wander, look = free.map((v, i) => v + (wander[i] - v) * talk * 0.9);
  // On the phone her lips move in phrases, without a sound.
  const chews = pose.chew ? Math.max(0, Math.sin(time * 7.5)) * (0.6 + 0.4 * Math.sin(time * 1.1)) : 0;
  jolt -= dt; if (pose.glitch && !torn) jolt = 0.34; torn = !!pose.glitch;
  const talks = pose.murmur && Math.sin(time * 1.9) > -0.35 ? Math.max(0, Math.sin(time * 13) * 0.35 + Math.sin(time * 7.3 + 1) * 0.35) : 0;
  body.update(pose, dt, time, {
    look: [Math.max(-1, Math.min(1, look[0] + around * 0.75 * seen)), look[1]], faceDown: FACE_DOWN, talk, voice: m, fixed,
    mouth: { aa: m * (0.25 + 0.6 * open) + talks * 0.8 + chews * 0.16, ih: m * 0.55 * lips.w, ee: m * 0.35 * lips.w, ou: m * 0.75 * lips.r + chews * 0.3, oh: m * 0.4 * Math.min(lips.r * 1.5, open) + talks * 0.25 },
  });
  vrm.update(dt);
  screens.update(dt, time, pose, camera);
  eyes.update(dt, time, camera, pose);
  paint.update(dt, pose, camera, screens);
  paint.lamps(quality.lamps ? lamps(pose, time) : [], camera);
  caption.update(dt, time, wanted === "speaking" || quietFor < 0.5, lips.now, camera); // a remark is said in any state
  cable.update(dt, time, pose, plugged);
  for (const extra of extras) extra.update(dt, time, pose, camera);
  smoke.update(dt, time, pose, camera);
  bubble.update(dt, time, ((state === "thinking" && !pose.moon) || !!pose.dream) && !WHOLE[reaction?.name] && !caption.text, camera, pose.dream ? screens.callers[0].picture : null);
}

let deepLit = 0, deepSeen = 0;
// What throws light on her at the moment. Only the first four are used (finish.js), so what matters most comes first.
function lamps(pose, time) {
  const list = [], at = (name, x = 0, y = 0, z = 0) => position(body.bone(name)).add(new THREE.Vector3(x, y, z)), light = (place, colour, power, reach) => list.push([place, new THREE.Color(colour).multiplyScalar(power), reach]);
  for (const [out, hand] of [[pose.wire, pose.mirror ? "left" : "right"], [pose.wire2, pose.mirror ? "right" : "left"]]) if (out) light(at(hand + "Hand", 0, 0, 0.1), "#ff8a1f", 0.75 * out, 0.75); // the wires glow amber
  if (pose.crack || pose.shot) light(at((pose.crack === "left" ? "left" : "right") + "MiddleDistal", 0, 0.03, 0.08), "#8fdcff", 1.3, 0.6);
  if (pose.wreath) for (const x of [0.13, -0.13]) light(at("head", x, 0.02, 0.12), "#ff4fc8", pose.wreath === 2 ? 0.62 : 0.3, 0.5);
  if (pose.flame) light(at(pose.lighter + "IndexProximal", 0, 0.06, 0.05), "#ffa53a", 1.0 + 0.1 * Math.sin(time * 13) + 0.06 * Math.sin(time * 31), 0.44); // its flame on her face and chest
  if (pose.cigarette) light(at((pose.mirror ? "left" : "right") + "IndexIntermediate", 0, 0.03, 0.06), "#ff7a30", (pose[pose.mirror ? "left" : "right"].hold ? 0.75 : 0.42) + 0.06 * Math.sin(time * 9), 0.34);
  deepLit += ((pose.deep ? 1 : 0) - deepLit) * Math.min(1, Math.max(0, time - deepSeen) * 1.3); deepSeen = time;
  if (deepLit > 0.02) { // before her screens, as only four lamps are used. Hooked to the machine she stands in its red light: from the cables behind her head, and from behind her at both sides
    const k = deepLit * (0.88 + 0.12 * Math.sin(time * 5)); light(at("head", 0, 0.05, 0.14), "#ff2d6b", 0.5 * k, 0.36); // her visor
    light(at("head", 0, 0.16, -0.24), "#ff1f45", 2.6 * k, 0.95); for (const x of [0.4, -0.4]) light(at("chest", x, 0.05, 0.14), "#ff2448", 2.1 * k, 1.15);
  }
  if (screens.level > 0.05) { const c = screens.colours.main, k = screens.level, near = pose.holo === "call" ? 0.08 : /^mind/.test(pose.holo || "") ? 0.22 : 0.4; if (pose.holo !== "wait") { light(at("chest", 0.42, 0.12, 0.42), c, near * k, 0.95); light(at("chest", -0.42, 0.12, 0.42), c, near * k, 0.95); } else light(at("chest", 0, 0.1, -0.5), c, 0.6 * k, 0.9); }
  if (pose.moon) light(at("head", 0.2 * pose.moon, 0.42, 0.1), "#cfdcff", 0.42, 0.95);
  return list;
}

// The window lets clicks through wherever nothing of her is drawn, so it needs to know what is under the cursor.
function feel() {
  if (!cursor.at) return;
  const [x, y] = cursor.at, gl = renderer.getContext(), size = 7, pixels = new Uint8Array(size * size * 4);
  let solid = false;
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
    gl.readPixels(Math.round(x * gl.drawingBufferWidth) - 3, Math.round((1 - y) * gl.drawingBufferHeight) - 3, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 24) { solid = true; break; }
  }
  if (solid !== cursor.solid) { cursor.solid = solid; post({ type: "solid", on: solid }); }
  cursor.at = null;
}

let due = 0; // when the next picture is to be drawn
function pump(force) {
  const now = clock();
  // The screen asks 60 or 120 times a second, and a picture is drawn when its time has come, half of the screen's shortest wait let off.
  // Counted on from picture to picture, so that 90 a second are three of four of the screen's 120 and not all of them.
  if (!whole || ((away || now < due - 0.004) && !force)) return;
  due = Math.max(due, now - 2 / quality.rate) + 1 / quality.rate;
  const dt = Math.min(0.05, now - last);
  last = now;
  orbit += (orbitGoal - orbit) * gain(dt, 12);
  if (!closeUp) aimCamera();
  update(dt, now);
  draw(now);
  feel();
}

// For a moment her picture is torn into strips that are out of place.
let torn = false;
let away = false; // her window is hidden: nothing is worked out or drawn
let whole = false; // all of her is made. The window asks for pictures from the start (Overlay.swift), and one drawn before would show her half made, or for good if the rest failed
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

function frame() { pump(); requestAnimationFrame(frame); }

// Talking with the viewer in the chat window: "listening" while they write, "thinking", and "speaking" for as long as her answer is.
// Whatever she did before goes on afterwards.
const asides = { until: 0, after: ["standby", ""], lips: false };
function talkTo(name, seconds) {
  const { after } = asides; if (wanted === "speaking" && !asides.until) return; // she is reading a reply aloud
  asides.until = 0; if (name) { show(name); Object.assign(asides, { until: clock() + seconds, lips: name === "speaking" }); } else show(...after);
  asides.after = after;
}

// what: the kind of work, for "coding". Another kind ends the motion of the one before, unless it has only just begun or is a great scene.
function show(name, what = "") {
  if (!STATES[name]) return;
  // Writing an answer is no netrunning: she does not plug in for it, and thinks on. Only a tool brings the cable out. Once it is in,
  // because a tool was used, the writing is typed like the rest.
  if (name === "coding" && what === "write" && !plugged && !show_) { name = "thinking"; what = ""; }
  asides.after = [name, what]; if (asides.until > clock() && name !== "speaking" && name !== "listening") return; // she is talking with the viewer
  asides.until = 0;
  const now = clock();
  if (wanted === "standby" && name !== "standby") { hardSince = now; nextAside = Math.max(nextAside, now + between(ASIDE)); } // no small thing right as she begins: the time she rested does not count
  if (name === "standby" && wanted !== "standby") { worn = now - hardSince > HARD && now - lastWorn > WORN_AGAIN; if (worn) lastWorn = now; }
  if (broken && wanted === "coding" && name !== "coding" && busy > broken) { broken = false; if (!reaction && (state === "coding" || state === "thinking")) react("shot", 1); } // the next thing went well
  if (name !== wanted || what !== kind) busy = now;
  if (name !== wanted) wantedSince = now;
  wanted = name;
  hurry = name === "thinking" && what === "voice"; // her answer is being made into her voice: whatever she was doing, she is done with it
  if (name !== "coding" && name !== "thinking") owed = shownUntil = -99;
  if (name === "coding" && OWN[what] && !(state === "coding" && motion?.for?.includes(what))) { owed = now; owedKind = what; }
  if (name !== "coding" || what === kind) return;
  kind = what;
  if (state === "coding" && motion && !motion.rare && !asked) until = Math.max(clock(), begun + Math.min(span, STAY));
}

function play(name, keys, side = 1) { reaction = { name, keys, key: 0, left: between(keys[0].hold), side }; }

const plugIn = () => play("jack in", JACK_IN);

const react = (name, side) => play(name, REACTIONS[name], side);

const lateKeys = WAITING.find((m) => m.name === "it is late").keys;

// What the mouse does: back after a long rest, or shaken beside her.
function follow(x, y, near, px, py) {
  const now = clock(), dx = px - mouse.x, moved = Math.hypot(dx, py - mouse.y) > 0.004, free = !reaction && state !== "speaking" && state !== "listening";
  if (!moved) return;
  if (mouse.at && now - mouse.at > AWAY_FOR && free) react("glance", 1);
  const way = Math.abs(dx) > 0.03 ? Math.sign(dx) : 0; if (way && way !== mouse.way) { if (Math.abs(px - mouse.from) > 0.25) mouse.turns.push(now); mouse.way = way; mouse.from = mouse.x; }
  mouse.turns = mouse.turns.filter((t) => now - t < 1.6); Object.assign(mouse, { x: px, y: py, at: now });
  if (mouse.turns.length >= 5 && near && free && now > mouse.next) { mouse.turns = []; mouse.next = now + 25; react("chase", x < 0 ? -1 : 1); }
}

// Something went wrong in the session. Another error while she is still dealing with one does not start over.
let alarms = 0;
// In the deep dive she is not in her body: a touch or an error only makes it flinch, and no reaction is played. The copy feels it:
// it looks about, to both sides and up, hurries to end what it was at, comes back into her, and she wakes. Returns whether she is in the dive.
function roused() {
  if (motion?.name !== "deep dive" || !motion.keys[key]) return false;
  const back = motion.keys.findIndex((k, i) => k.ghost && !motion.keys[i + 1]?.ghost); // the key in which the copy goes back into her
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

// Something chosen from the menu. It is played to its end in any state, unless she has to listen or speak.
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

// Which part of her is at a point of the window: the nearest one, measured against its own size in metres.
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
  const eye = camera.position, way = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(eye).normalize(); // where the finger is, just before her
  return [behind && /chest|belly/.test(best[0]) ? "back" : best[0], where, eye.clone().addScaledVector(way, (spotAt || spot("chest")).distanceTo(eye) - 0.14), behind]; // far from all of her: as near as her chest
}

// Each touch shoves her a little, whatever she is doing. She does not do one of the last things again, each part of her gets used to it (she
// starts less and less, and more often not at all), and many touches in a short time are too much for her. The first one on a tender part always
// startles her. How her reactions are marked: see TOUCH.
const AGAIN = 10, TIRED = 25, past = []; // seconds; past: the names of her last reactions
const SAYS = 0.3, DISTURBED = 0.25, said = []; // how often she says something with it; how much of that, at work, is about the work instead; said: the last of it
const known = {}; let spent = -99; // known: how many touches on each part she still has in mind; spent: when her patience was last out
// One of the character's lines ("says" in character.json): for what she does, and now and then for what she is disturbed at.
function remark(name) {
  const at = { standby: "", thinking: "thinking", coding: "working" }[wanted]; if (at === undefined || show_ || Math.random() >= SAYS) return;
  const list = (character.says?.[at && Math.random() < DISTURBED ? at : name] || []).filter(([english]) => !said.includes(english)); if (!list.length) return;
  const [english, korean] = list[Math.floor(Math.random() * list.length)]; said.push(english); if (said.length > 4) said.shift(); post({ type: "remark", english, korean });
}

function click(x, y) {
  const now = clock(), last = clicks[clicks.length - 1]; let [part, side, at, behind] = touched(x, y);
  // Her own hand or arm lies on the place by now: whoever touches that means what is under it.
  if (last && reaction && now - last.at < AGAIN && /^(hand|arm|shoulder)$/.test(part) && last.part !== "hand" && Math.hypot((x - last.x) * camera.aspect, y - last.y) < 0.06) ({ part, side } = last);
  clicks = clicks.filter((c) => now - c.at < AGAIN).concat({ at: now, part, side, x, y });
  const was = known[part], habit = was ? was.n * Math.exp((was.at - now) / TIRED) : 0, first = TENDER[part] && habit < 0.3, start = first ? 1 : 1 / (1 + 0.6 * habit); known[part] = { n: habit + 1, at: now }; hit.show(at, part === "hair" ? 1 : 0.55);
  if (roused()) return body.shove(part, side, behind);
  if (show_ && state === "standby") until = clock() + 0.05; // in a show a touch ends what she was doing: the next of the list comes after her reaction
  // Whatever she is doing, a click cuts in: also while she sulks, or she seems not to have felt it.
  const many = clicks.length >= 6 && !first, all = many ? ENOUGH : TOUCH[part], times = clicks.filter((c) => c.part === part).length, level = Math.min(times, Math.max(...all.map((a) => a.level || 1)));
  const firm = all.filter((a) => (a.level || 1) === level), fit = (firm.length ? firm : all.filter((a) => !a.level)).filter((a) => (first ? !a.again && !a.still && !a.level : times > 1 || !a.again));
  const fresh = fit.filter((a) => !past.includes(a.name)), list = fresh.length ? fresh : fit;
  const weigh = (a) => (a.still ? 0.4 + 0.6 * habit : 1); let dice = Math.random() * list.reduce((sum, a) => sum + weigh(a), 0);
  const next = list.find((a) => (dice -= weigh(a)) < 0) || list[list.length - 1], out = many || next.last; past.push(next.name); if (past.length > 3) past.shift();
  body.shove(part, side, behind, next.still ? 0.12 : start);
  lastBored = Math.max(lastBored, now - REST_TIME + 20); // after a touch she goes back to work, not to a pastime
  if (out) { const before = spent; spent = now; clicks = []; if (now - before < 30) { remark("sulk"); return react("sulk", 1); } } // the wire did not help
  remark(next.name);
  const eased = next.keys.map((k, i) => (i || !k.blush ? k : { ...k, blush: k.blush * start, face: { surprised: start, oh: 0.5 * start }, shrug: k.shrug.map((v) => v * start), speed: 1 + ((k.speed || 1) - 1) * (0.4 + 0.6 * start) })); // the start itself
  play(out ? "enough" : part, side < 0 && !next.one ? eased.map(flip) : eased);
}

// Close-up for checking the model: middle of the picture and its height, in metres.
function view(x, y, height, angle = 0) {
  closeUp = true; camera.fov = 18;
  const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(9));
  camera.position.set(x + Math.sin(angle) * distance, y, Math.cos(angle) * distance);
  camera.lookAt(x, y, 0); camera.updateProjectionMatrix();
}

window.avatar = {
  // Switches the show on or off, or tells whether it is on; it begins at the top of every list.
  show_: (on = !show_, lists = character.show) => {
    order = lists;
    // What else is thrown by dice (which plan she picks, where a spark flies) comes out the same every run too.
    if (on) { let seed = 20261228; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } else Math.random = dice;
    if (on && !show_) cableIn = -999; // a show has the cable put in, also when she had it in a moment ago
    show_ = on ? { standby: 0, thinking: 0, coding: 0, speaking: 0, listening: 0 } : null; forced = null; motion = null; nextAside = clock() + (on ? 1e9 : between(ASIDE)); return !!show_; },
  show, talkTo, pump, view, click, touched, react, alarm, jackIn: () => { plugged = false; plugIn(); },
  resize: () => { closeUp = false; resize(); },
  // For checking: a camera close to a bone. high: metres in sight, angle: degrees to the viewer's right
  close: (bone, high, angle = 0, up = 0) => { closeUp = true; const p = position(body.bone(bone)), a = (angle * Math.PI) / 180; p.y += up; camera.fov = 18; const far = high / 2 / Math.tan((9 * Math.PI) / 180); camera.position.set(p.x + Math.sin(a) * far, p.y, p.z + Math.cos(a) * far); camera.lookAt(p); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); },
  carry: (x, y) => body.carried(+x || 0, +y || 0),
  shown: (yes) => { away = !yes; },
  edge: (soft) => paint.edge(soft), // for trying out
  // The pictures a second that were chosen in her menu stay when the quality changes.
  quality: (name) => { if (typeof name === "object" && name.rate) frames = name.rate; quality = { ...(typeof name === "object" ? { ...quality, ...name } : QUALITY[name] || quality), ...(frames && { rate: frames }) }; resize(); paint?.detail(quality.shadows); }, // a level, or single settings to measure them
  caption: (text) => caption.say(String(text || ""), clock()), // the sentence she begins to say
  rotate: (turn) => { orbitGoal -= turn * Math.PI; }, // a drag as wide as she is tall is half a turn
  // level 0..1; wide and round say how close the sound is to "ee" and to "oo"
  lip: (level, wide = 0, round = 0) => { lips.level = Math.max(0, Math.min(1, +level || 0)); lips.wide = +wide || 0; lips.round = +round || 0; lips.at = clock(); },
  gaze: (x, y, near, px, py) => { follow(+x || 0, +y || 0, !!near, px, py); cursor.x = +x || 0; cursor.y = +y || 0; cursor.near = !!near; cursor.at = [px, py]; },
  menu: (name) => (name === "front" ? (orbitGoal = Math.round(orbitGoal / (2 * Math.PI)) * 2 * Math.PI) : ask(name)),
  // Checking: holds one motion of a state, one expression, or tells what is playing.
  play: (from, name, other = false) => { forcedOther = other; bored = false; forced = name ? [...STATES[from], ...WAITING].find((m) => m.name === name) : null; finish = null; state = wanted = from; motion = null; },
  // Tries a key out: its hands may be given by name.
  pose: (key) => { forced = { name: "pose", keys: [{ hold: 99, ...key, left: HAND[key.left] || key.left || HAND.hang, right: HAND[key.right] || key.right || HAND.hang }] }; forcedOther = false; finish = null; state = wanted = "standby"; motion = null; },
  set: (name, value) => { fixed[name] = value; },
  simulate: (seconds, voice) => { for (let t = 0; t < seconds; t += 1 / 60) { skipped += 1 / 60; last = clock(); if (voice) { lips.level = Math.max(0, 0.5 + 0.5 * Math.sin(last * 17) * Math.sin(last * 5)); lips.at = last; } update(1 / 60, last); } },
  motions: (name) => (name === "reactions" ? Object.entries(REACTIONS).map(([n, keys]) => ({ name: n, keys })) : name === "alarms" ? ALARMS.map((keys, n) => ({ name: "alarm " + n, keys })) : name === "bored" ? WAITING : name === "jack" ? [{ name: "jack in", keys: JACK_IN }] : STATES[name]).map((m) => [m.name, m.keys.map((k) => (Array.isArray(k.hold) ? (k.hold[0] + k.hold[1]) / 2 : k.hold))]),
  now: () => ({ state, motion: motion?.name, key, wanted, waits: bored || !!finish, rests }),
  keys: () => motion?.keys.length || 0, // for checking
  // For checking: how far the corners of her mouth are above its middle in the picture, in parts of its width. About -0.3 is level; more is a smile.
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
  width: () => { // for checking: how far to each side anything of her can be seen, in metres
    const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, rows = 90, line = new Uint8Array(w * 4), v = new THREE.Vector3(0, 1, 0).project(camera), u = new THREE.Vector3(1, 1, 0).project(camera), metre = ((u.x - v.x) / 2) * w, mid = ((v.x + 1) / 2) * w; let low = mid, high = mid;
    renderer.render(scene, camera); for (let r = 0; r < rows; r++) { gl.readPixels(0, Math.floor((r + 0.5) * h / rows), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, line); for (let x = 0; x < low; x++) if (line[x * 4 + 3] > 70) { low = x; break; } for (let x = w - 1; x > high; x--) if (line[x * 4 + 3] > 70) { high = x; break; } }
    return [(mid - low) / metre, (high - mid) / metre];
  },
  jolt: () => jolt > 0,
  extra: (name) => extras.find((e) => e.constructor.name === name), // for checking
  draw: () => draw(clock()), // for checking: the same picture again
  late: () => reaction?.keys === lateKeys || motion?.name === "it is late", // for checking
  what: () => (reaction ? [...Object.values(TOUCH).flat(), ...ENOUGH].find((t) => t.keys === reaction.keys || t.keys.length === reaction.keys.length && t.keys.every((k, i) => k.hold === reaction.keys[i].hold))?.name || reaction.name : ""), // for checking: the reaction that is playing
  near: (x, y, part) => { const list = [[0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]]; return list.every(([a, b]) => touched(x + a, y + b)[0] === part); },
  touch: (part, n, side = 1) => { const all = part === "enough" ? ENOUGH : TOUCH[part], { keys, one } = all[n] || all.find((a) => a.name === n); play(part, side < 0 && !one ? keys.map(flip) : keys); },
  touches: () => Object.entries({ ...TOUCH, enough: ENOUGH }).flatMap(([part, all]) => all.map((a, n) => [part, n, a.keys.map((k) => k.hold)])),
  // For checking: the outline of the part under a point of the picture, seen from a bone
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
  screens: () => screens, // for checking
  behind: () => { const b = screens.behind; return b ** 3 * (b * (b * 6 - 15) + 10); },
  rope: () => (cable.nodes || []).map((n) => n.p.toArray()),
  cable: () => ({ plugged, shown: cable.length > 0.04, carried: cable.carried, busy: !!reaction }),
  plan: () => ({ view: screens.info.view, picked: screens.info.picked, at: screens.panels["option" + Math.max(0, screens.info.view)].at }),
  turn: (name) => facing(body.bone(name)).toArray(),
  where: (name) => position(body.bone(name)).toArray(),
};

window.addEventListener("resize", resize);
load().then(() => {
  const start = location.hash.slice(1);
  if (STATES[start]) state = wanted = start;
  // Lets the springs of her body and hair come to rest before she is shown.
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
