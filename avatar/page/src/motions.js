// Everything she does, as data. A motion is a list of keys, in metres and radians, x to the viewer's right:
//   hold                 seconds, or [shortest, longest]
//   hips                 [right, up, ahead]
//   turn, spine          [forward, left, tilt]
//   head, look, shrug    [down, turn, tilt], [right, up], [left, right]
//   left, right          a HAND: where the wrist goes, [outwards, up, ahead] from a bone
//   leftFoot, rightFoot  [up, out, ahead, heel lift, turn out, knee out]
//   holo                 a layout of screens.js
//   ghost                the copy's own pose, with at, size, level, yaw, fly and torn
//   call                 1 rings, 2 talking, 3 ended
// What an effect reads is explained in effects/.
// A motion may be `later` (not the first in thinking), `quiet` (she stands still), `for` kinds of work, `whole` (never cut short).
export const HAND = {
  hang: { from: "hips", at: [0.185, -0.012, 0], elbow: [0.45, 0, -1], fingers: [0.03, -1, 0.12], palm: [-1, 0, 0.15], curl: 0.38 },
  hangLoose: { from: "hips", at: [0.195, 0, 0.035], elbow: [0.5, 0, -1], fingers: [0, -1, 0.3], palm: [-0.9, 0, -0.35], curl: 0.3 },
  hip: { from: "hips", at: [0.115, 0.098, -0.03], rests: 1, elbow: [1, 0.1, -0.55], fingers: [0.16, -0.62, 0.77], palm: [-0.97, -0.22, 0.03], curl: 0.3, thumb: 0.25 },
  aside: { from: "hips", at: [0.215, 0.04, -0.1], elbow: [0.7, 0, -1], curl: 0.35 },
  back: { from: "hips", at: [0.012, 0.055, -0.17], elbow: [0.9, 0, -0.5], fingers: [-0.8, -0.55, 0], palm: [0, 0, -1], curl: 0.45 },
  clasp: { from: "hips", at: [0.05, 0.035, 0.155], elbow: [0.8, -0.2, -0.3], fingers: [-0.8, -0.55, 0.15], palm: [-0.1, 0, -1], curl: 0.35 },
  fold: { from: "chest", at: [-0.03, -0.045, 0.158], elbow: [0.8, -1, 0.1], fingers: [-1, 0.12, -0.1], palm: [0, 0.1, -1], curl: 0.3 },
  foldUnder: { from: "chest", at: [-0.02, -0.075, 0.14], elbow: [0.8, -1, 0.1], fingers: [-1, 0.05, -0.1], palm: [0, 0.4, -1], curl: 0.4 },
  chin: { from: "head", at: [0.018, -0.1, 0.117], stay: 1, elbow: [0.35, -1, 0.3], fingers: [-0.35, 0.95, -0.12], palm: [-0.35, -0.1, -1], curl: [0.5, 0.75, 0.8, 0.85], thumb: 0.1 },
  temple: { from: "head", at: [0.12, -0.05, 0.105], elbow: [0.35, -1, 0.5], fingers: [-0.32, 0.95, -0.35], palm: [-1, 0, -0.3], curl: [0.08, 0.75, 0.85, 0.9], thumb: 0.6 },
  nape: { from: "head", at: [0.13, -0.11, 0.1], elbow: [0.35, -1, 0.7], fingers: [-0.6, 0.45, -0.8], palm: [-0.8, 0, -0.1], curl: 0.3 },
  hair: { from: "head", at: [0.125, -0.02, 0.075], elbow: [0.35, -1, 0.7], fingers: [-0.35, 0.8, -0.55], palm: [-1, 0, -0.1], curl: 0.28 },
  cheek: { from: "head", at: [0.085, -0.085, 0.1], elbow: [0.45, -1, 0.3], fingers: [-0.18, 1, -0.3], palm: [-0.9, 0, -0.6], curl: 0.18 },
  port: { from: "neck", at: [0.125, -0.005, 0.105], elbow: [0.4, -1, 0.35], fingers: [-0.85, 0.35, -0.45], palm: [-0.4, 0, -1], curl: [0.25, 0.45, 0.6, 0.7], thumb: 0.7 },
  deck: { from: "hips", at: [-0.075, 0.13, 0.185], elbow: [0.8, -0.7, 0.3], fingers: [-1, -0.35, -0.15], palm: [0, 0.2, -1], curl: [0.45, 0.5, 0.6, 0.65], thumb: 0.7 },
  phone: { from: "head", at: [0.118, -0.085, 0.085], elbow: [0.35, -1, 0.45], fingers: [-0.25, 0.95, -0.4], palm: [-1, 0, -0.25], curl: [0.1, 0.14, 0.75, 0.82], thumb: 0.5 },
  heart: { from: "chest", at: [0.085, 0.035, 0.145], elbow: [0.7, -1, 0], fingers: [-1, 0.2, 0], palm: [0, 0, -1], curl: 0.14 },
  guard: { from: "chest", at: [0.08, 0.05, 0.17], elbow: [0.5, -1, -0.2], fingers: [-0.35, 0.8, 0.5], palm: [-0.2, -0.2, 1], curl: 0.25 },
  offer: { from: "chest", at: [0.155, -0.06, 0.19], elbow: [0.35, -1, -0.4], fingers: [0.4, 0.2, 1], palm: [-0.2, 1, 0.1], curl: 0.16 },
  offerIn: { from: "chest", at: [0.09, -0.05, 0.215], elbow: [0.4, -1, -0.3], fingers: [0.05, 0.3, 1], palm: [-0.5, 1, 0], curl: 0.2 },
  low: { from: "chest", at: [0.13, -0.12, 0.165], elbow: [0.4, -0.6, -0.8], fingers: [-0.15, -0.05, 1], palm: [-0.6, -0.8, 0], curl: 0.3 },
  explain: { from: "chest", at: [0.12, 0.01, 0.2], elbow: [0.45, -1, -0.2], fingers: [-0.15, 0.65, 0.8], palm: [-0.9, 0.2, 0.2], curl: 0.2 },
  count: { from: "chest", at: [0.12, 0.045, 0.175], elbow: [0.45, -1, -0.1], fingers: [0, 1, 0.2], palm: [-0.35, 0, 1], curl: [0.02, 0.8, 0.88, 0.9], thumb: 0.8 },
  point: { from: "chest", at: [0.1, 0.03, 0.24], elbow: [0.55, -1, -0.1], fingers: [-0.1, 0.55, 1], palm: [-0.7, -0.8, 0.4], curl: [0.02, 0.8, 0.88, 0.9], thumb: 0.8 },
  poke: { from: "chest", at: [0.205, 0.01, 0.265], elbow: [0.6, -1, -0.2], fingers: [0, 0.8, 0.7], palm: [-0.2, -0.7, 0.8], curl: [0.02, 0.8, 0.88, 0.9], thumb: 0.8 },
  type: { from: "chest", at: [0.085, -0.02, 0.215], elbow: [0.35, -1, -0.5], fingers: [-0.12, 0.2, 1], palm: [0, -1, 0.15], curl: 0.3, work: 0.8, typing: 1 },
  touch: { from: "chest", at: [0.12, 0.065, 0.225], elbow: [0.5, -1, -0.2], fingers: [-0.15, 0.75, 0.75], palm: [-0.15, -0.5, 1], curl: [0.05, 0.3, 0.45, 0.5], work: 0.5 },
  wave: { from: "head", at: [0.19, -0.075, 0.11], elbow: [0.5, -1, 0.1], fingers: [0, 1, 0], palm: [0, 0, 1], curl: 0.05, thumb: 0, wave: 1 },
  overhead: { from: "head", at: [0.035, 0.305, 0.015], elbow: [1, 0, 0.25], fingers: [-0.75, 0.65, 0], palm: [0.1, 1, 0], curl: 0.35 },
  trace: { from: "chest", at: [0.185, 0.2, 0.235], elbow: [0.6, -1, -0.1], fingers: [-0.1, 0.75, 0.7], palm: [-0.1, -0.6, 1], curl: [0.04, 0.74, 0.82, 0.87], thumb: 0.7 },
  palmUp: { from: "chest", at: [0.095, -0.05, 0.2], elbow: [0.4, -1, -0.2], fingers: [-0.45, 0.12, 1], palm: [0, 1, 0.1], curl: 0.16 },
  globe: { from: "chest", at: [0.135, 0.01, 0.225], elbow: [0.6, -1, -0.2], fingers: [-0.25, 0.55, 0.9], palm: [-1, 0.1, 0.1], curl: 0.3 },
  pinch: { from: "chest", at: [0.09, -0.005, 0.215], elbow: [0.55, -1, -0.25], fingers: [-0.55, 0.45, 0.75], palm: [-0.8, -0.35, 0.3], curl: [0.4, 0.45, 0.72, 0.8], thumb: 0.8 },
  yawn: { from: "head", at: [0.055, -0.075, 0.135], elbow: [0.6, -1, 0.35], fingers: [-0.8, 0.6, -0.1], palm: [0, 0, -1], curl: 0.22 },
  chinRest: { from: "head", at: [0.071, -0.099, 0.092], stay: 1, elbow: [0.62, -1, 0.75], fingers: [0.02, 1, -0.3], palm: [-1, 0.15, -0.35], curl: [0.3, 0.38, 0.46, 0.52], thumb: 0.2 },
  hug: { from: "knee", at: [-0.045, 0.035, 0.115], elbow: [0.7, -0.5, -0.5], fingers: [-0.85, -0.5, 0.2], palm: [-0.2, -0.6, -0.8], curl: 0.4 },
  shove: { from: "chest", at: [0.15, 0.2, 0.19], elbow: [0.7, -1, 0.1], fingers: [0.1, 0.75, 0.3], palm: [0, 0.75, 1], curl: 0.12 },
  hugLeft: { from: "knee", at: [-0.1, 0.08, 0.182], elbow: [0.8, -0.5, -0.4], fingers: [-0.7, -0.3, 0.65], palm: [-0.2, -0.9, -0.4], curl: 0.4 },
  clutch: { from: "head", at: [0.156, 0.07, 0.08], stay: 1, elbow: [1, -0.5, 0.6], fingers: [-0.42, 0.9, -0.12], palm: [-0.95, -0.4, -0.1], curl: [0.36, 0.43, 0.43, 0.4], thumb: 0.15 },
  sweep: { from: "chest", at: [0.32, 0.05, 0.03], elbow: [0.7, -1, -0.5], fingers: [0.9, 0.15, -0.35], palm: [0.3, -0.2, -1], curl: 0.15, thumb: 0.1 },
  sip: { from: "head", at: [0, 0, 0.11], hold: "bottle", elbow: [0.85, -0.75, 0.35], fingers: [-0.3, 0.88, -0.36], palm: [-0.94, -0.26, 0.2], curl: 0.62, thumb: 0.55 },
  grip: { from: "chest", at: [0.13, -0.045, 0.185], elbow: [0.5, -1, -0.3], fingers: [-0.45, 0.02, 1], palm: [-0.95, 0, -0.4], curl: 0.62, thumb: 0.55 },
  gripLow: { from: "hips", at: [0.2, 0.02, 0.06], elbow: [0.5, 0, -1], fingers: [-0.1, -0.35, 1], palm: [-1, 0, -0.1], curl: 0.62, thumb: 0.55 },
  thumbUp: { from: "chest", at: [0.12, 0.0, 0.225], elbow: [0.5, -1, -0.2], fingers: [-0.55, 0.05, 0.9], palm: [-0.85, 0, -0.5], curl: [0.98, 0.98, 0.98, 0.98], thumb: 0 },
  quote: { from: "chest", at: [0.17, 0.13, 0.15], elbow: [0.6, -1, 0], fingers: [0.05, 1, 0.15], palm: [-0.1, 0, 1], curl: [0.05, 0.05, 0.9, 0.9], thumb: 0.8 },
  nibble: { from: "head", at: [0, 0, 0.11], hold: "nail", elbow: [0.4, -1, 0.3], fingers: [-0.42, 0.9, -0.12], palm: [-0.45, -0.1, -0.9], curl: [0.2, 0.8, 0.9, 0.95], thumb: 0.85 },
  pen: { from: "chest", at: [0.13, 0.045, 0.19], elbow: [0.5, -1, -0.2], fingers: [-0.25, 0.9, 0.35], palm: [-0.55, -0.1, 0.8], curl: [0.42, 0.5, 0.68, 0.78], thumb: 0.45 },
  strand: { from: "head", at: [0.088, -0.125, 0.125], stay: 1, elbow: [0.45, -1, 0.35], fingers: [-0.25, 0.92, -0.05], palm: [-0.55, 0, -0.85], curl: [0.3, 0.5, 0.68, 0.76], thumb: 0.45 },
  hairMid: { from: "head", at: [0.15, -0.035, 0.075], stay: 1, elbow: [0.6, -1, 0.35], fingers: [-0.35, 0.85, -0.4], palm: [-0.95, -0.15, -0.1], curl: 0.3, thumb: 0.2 },
  hairTip: { from: "head", at: [0.135, -0.135, 0.075], stay: 1, elbow: [0.5, -1, 0.3], fingers: [-0.25, 0.9, -0.35], palm: [-0.95, 0, -0.2], curl: 0.42, thumb: 0.4 },
  nose: { from: "head", at: [0.088, -0.037, 0.143], stay: 1, elbow: [0.6, -1, 0.35], fingers: [-0.88, 0.47, 0.02], palm: [-0.1, -0.25, -1], curl: [0.12, 0.72, 0.84, 0.9], thumb: 0.7 },
  sneeze: { from: "head", at: [0.075, -0.06, 0.15], stay: 1, elbow: [0.75, -1, 0.4], fingers: [-0.72, 0.68, -0.05], palm: [-0.1, 0, -1], curl: 0.2, thumb: 0.2 },
  lips: { from: "head", at: [0, 0, 0.11], hold: "bottle", elbow: [0.7, -1, 0.3], fingers: [-0.55, 0.38, 0.5], palm: [-0.86, -0.1, -0.35], curl: 0.62, thumb: 0.55 },
  whisper: { from: "head", at: [0.092, -0.085, 0.125], elbow: [0.5, -1, 0.35], fingers: [-0.12, 1, 0.12], palm: [-0.85, 0, -0.55], curl: 0.08, thumb: 0.1 },
  whipUp: { from: "chest", at: [0.25, 0.25, 0.05], elbow: [1, -0.4, -0.2], fingers: [0.25, 1, -0.15], palm: [-0.4, 0, 1], curl: 0.55 },
  whipDown: { from: "chest", at: [-0.15, -0.1, 0.27], elbow: [0.8, -0.6, 0.4], fingers: [-0.9, -0.35, 0.5], palm: [0, -1, 0.1], curl: 0.55 },
  arch: { from: "head", at: [-0.05, 0.27, 0.02], elbow: [1, 0, 0.35], fingers: [-0.85, 0.5, 0.05], palm: [-0.5, -0.85, 0.1], curl: 0.25 },
  backLow: { from: "hips", at: [0.015, 0.0, -0.235], elbow: [0.6, 0, -1], fingers: [-0.7, -0.7, -0.2], palm: [0, 0, 1], curl: 0.5 },
  across: { from: "chest", at: [-0.17, 0.09, 0.235], elbow: [0.5, -0.4, 0.8], fingers: [-1, 0.05, 0.05], palm: [0, -0.2, -1], curl: 0.25 },
  pull: { from: "chest", at: [-0.035, 0.05, 0.3], elbow: [0.6, -1, 0.1], fingers: [-0.45, 0.85, -0.25], palm: [-0.2, -0.1, -1], curl: 0.5 },
  brow: { from: "head", at: [0.105, 0.045, 0.135], elbow: [0.7, -1, 0.35], fingers: [-1, 0.35, 0.05], palm: [0, -1, -0.3], curl: 0.12, thumb: 0.1 },
  browIn: { from: "head", at: [0.125, 0.02, 0.135], stay: 1, elbow: [0.6, -1, 0.7], fingers: [-0.58, 0.8, 0], palm: [-0.2, -0.1, -1], curl: [0.16, 0.16, 0.2, 0.28], thumb: 0.35 },
  browOut: { from: "head", at: [0.17, 0.012, 0.11], stay: 1, elbow: [0.7, -1, 0.65], fingers: [-0.42, 0.9, 0.03], palm: [-0.62, -0.1, -0.8], curl: [0.2, 0.2, 0.24, 0.3], thumb: 0.35 },
  forehead: { from: "head", at: [0.07, 0.0, 0.135], elbow: [0.4, -1, 0.5], fingers: [-0.55, 0.85, -0.2], palm: [-0.3, 0, -1], curl: 0.25 },
  smokeMouth: { from: "head", at: [0, -0.002, 0.119], hold: "filter", elbow: [0.85, -1, 0.35], fingers: [-0.58, 0.8, 0.02], palm: [-0.1, 0, -1], curl: [0, 0, 0.85, 0.95], thumb: 0.5 },
  smokeRest: { from: "chest", at: [0.13, -0.02, 0.17], elbow: [0.45, -1, -0.2], fingers: [-0.1, 0.75, 0.65], palm: [-0.95, 0.1, 0], curl: [0.12, 0.14, 0.5, 0.6], thumb: 0.5 },
};
const move = (hand, by, more) => ({ ...hand, at: hand.at.map((v, i) => v + by[i]), ...more });
const SMOKE_BESIDE = { from: "head", at: [0.115, -0.115, 0.145], elbow: [0.35, -1, 0.7], fingers: [-0.05, 0.95, 0.3], palm: [-0.9, 0.05, 0.25], curl: [0.12, 0.14, 0.5, 0.6], thumb: 0.5 };
const SMOKE_LOW = { ...HAND.smokeMouth, at: [0, -0.002, 0.125], elbow: [0.45, -1, 0.5], curl: [0, 0, 0.92, 1], thumb: 0.35 };

export const REST = {
  hips: [0, 0, 0], turn: [0, 0, 0], spine: [0, 0, 0], shrug: [0, 0], head: [0, 0, 0], look: [0, 0], follow: 1,
  left: HAND.hang, right: HAND.hang, leftFoot: [0, 0, 0, 0, 0, 0], rightFoot: [0, 0, 0, 0, 0, 0], face: {}, sway: 1, speed: 1,
};

const LEFT_LEG = { hips: [0.036, -0.006, 0], turn: [0, 0.07, 0.065], spine: [0, -0.06, -0.105], rightFoot: [0, 0.035, 0.03, 0.14, 0.12, 0.28] };
const RIGHT_LEG = { hips: [-0.04, -0.006, 0], turn: [0, -0.06, -0.065], spine: [0, 0.06, 0.105], leftFoot: [0, 0.05, 0.05, 0.12, 0, 0.28] };
const LOOSE_FOOT = [0, 0.035, 0.05, 0.16, 0.12, 0.2];
const SQUAT = {
  hips: [-0.015, -0.585, -0.13], turn: [0.12, 0.42, 0], spine: [0.42, -0.1, 0], head: [0.02, 0, 0.05], sway: 0.35,
  leftFoot: [0, -0.04, -0.015, 0.4, 0.02, 0.36], rightFoot: [0, -0.042, 0.03, 0.4, -0.5, -0.46],
};
const LOWERING = { speed: 0.72, left: { ...HAND.low, at: [0.145, 0.03, 0.295] }, right: { ...HAND.low, at: [0.145, 0.03, 0.295] } };
const HALF_SQUAT = { turn: [0.05, 0.22, 0], leftFoot: [0, -0.03, -0.01, 0.15, 0.02, 0.2], rightFoot: [0, -0.03, 0.03, 0.15, -0.3, -0.22] };

const CROSSED = { hips: [-0.052, -0.01, -0.01], turn: [0, -0.1, -0.075], spine: [0, 0.1, 0.125], leftFoot: [0, -0.24, 0.13, 0.8, -0.62, -0.28], rightFoot: [0, 0, 0, 0, -0.05, 0.05] };
const TOE_UP = { leftFoot: [0.026, -0.237, 0.14, 0.66, -0.62, -0.28] };
const CROSSING = { hips: [-0.032, -0.012, 0], turn: [0, -0.04, -0.04], leftFoot: [0.045, -0.07, 0.13, 0.3, -0.1, 0.05] };
const STRETCHED = { ...HAND.across, at: [-0.13, 0.13, 0.3], elbow: [1, 0.4, 0.6] };
const LENS = { holo: "call", follow: 0.15 }, EASY = { happy: 0.1, surprised: 0.1 };
const ZIPPO = { ...HAND.grip, at: [0.12, 0.03, 0.22], curl: 0.75, thumb: 0.35 }, POCKET = { ...HAND.hangLoose, at: [0.17, -0.01, 0.05], curl: 0.7 }, SPIN = { ...HAND.pinch, at: [0.11, 0.07, 0.22], curl: [0.2, 0.55, 0.3, 0.25], thumb: 0.6 };

const PUSH = { from: "chest", at: [0.045, 0.1, 0.3], elbow: [1, -0.4, 0], fingers: [-0.97, 0.12, 0.05], palm: [0, 0.05, 1], curl: 0.3 };
const WIDE = { from: "chest", at: [0.27, 0.36, 0.02], elbow: [0.4, -0.5, -1], fingers: [0.35, 0.95, 0.05], palm: [0.6, -0.5, 0.3], curl: 0.18 };
// The bottle at her lips, so many degrees less tipped than in HAND.sip.
const sip = (degrees) => { const a = (degrees * Math.PI) / 180, turn = ([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return { ...HAND.sip, fingers: turn(HAND.sip.fingers), palm: turn(HAND.sip.palm) }; };
const SIPS = [sip(34), sip(22), sip(14)], UPRIGHT = sip(66); // to and from her lips, or it spills
const FROM_LIPS = { ...HAND.grip, at: [0.15, 0.0, 0.225], fingers: HAND.lips.fingers, palm: HAND.lips.palm };
const FIDDLE = { ...HAND.strand, fiddle: 1, path: [0.002, 0.004, 1.9] };
const INKING = { ...HAND.trace, at: [0.215, 0.14, 0.235] };
const WREATH = { from: "head", at: [0.145, 0.01, 0.1], elbow: [0.7, -1, 0.35], fingers: [-0.3, 0.75, -0.4], palm: [-1, 0, -0.15], curl: [0.2, 0.35, 0.5, 0.6], thumb: 0.3 };
const WRIST_UP = { from: "chest", at: [0.01, 0.1, 0.21], elbow: [0.8, -0.75, 0], fingers: [-1, 0.16, 0.05], palm: [0, -0.72, -0.7], curl: 0.45, thumb: 0.3 };
const TAP = { from: "chest", taps: 1, at: [-0.004, 0.044, 0.036], elbow: [0.55, -0.85, 0.05], fingers: [-0.82, -0.5, -0.28], palm: [0.25, -0.75, -0.6], curl: [0.05, 0.75, 0.85, 0.9], thumb: 0.7 }; // at: from the watch
const WIPE = { from: "head", at: [0.02, 0.055, 0.16], elbow: [0.75, -0.8, 0.45], fingers: [-0.9, 0.42, 0], palm: [0.05, 0.1, 1], curl: 0.35, thumb: 0.3 };
const STANDBY = [
  // Quiet: one comes between any two others.
  { name: "stand", quiet: 1, keys: [{ hold: [1.5, 2.2] }] },
  { name: "rest on one leg", quiet: 1, keys: [{ ...LEFT_LEG, hold: [1.5, 2.2], left: HAND.hangLoose, right: HAND.hangLoose, head: [0.01, 0, 0.05] }] },
  { name: "rest with a hand on her hip", quiet: 1, keys: [{ ...RIGHT_LEG, hold: [1.5, 2.2], left: HAND.hangLoose, right: HAND.hip, head: [0, 0, -0.05] }] },
  { name: "switch legs", keys: [
    { ...LEFT_LEG, hold: [2.2, 3.6], head: [0, 0, 0.05], right: HAND.hangLoose },
    { hold: 0.35, hips: [0, -0.012, 0], left: HAND.hangLoose },
    { ...RIGHT_LEG, hold: [2.4, 4], head: [0, 0, -0.06], right: HAND.hip, left: HAND.hangLoose, look: [-0.12, 0] },
    { hold: 0.35, hips: [0, -0.012, 0], right: HAND.hangLoose },
    { ...LEFT_LEG, hold: [2.4, 4], head: [0.01, 0.04, 0.09], left: HAND.hip, look: [0.15, 0.03] },
    { hold: 0.35, hips: [0, -0.012, 0] },
    { ...RIGHT_LEG, hold: [2, 3.4], head: [0, 0, -0.04], left: HAND.hangLoose },
  ] },
  { name: "hand on hip", keys: [{ ...LEFT_LEG, hold: [3.5, 5.5], left: HAND.hip, head: [0.01, 0.04, 0.09] }] },
  { name: "toe taps", keys: [
    { ...LEFT_LEG, hold: 0.9, left: HAND.hip, rightFoot: [0, 0.04, 0.07, 0, 0.15, 0.2], look: [-0.1, -0.35], head: [0.04, 0, 0.05], follow: 0.3 },
    ...[0, 1, 2].flatMap(() => [
      { ...LEFT_LEG, hold: 0.2, left: HAND.hip, rightFoot: [0, 0.04, 0.07, 0.3, 0.15, 0.25], look: [-0.1, -0.35], head: [0.04, 0, 0.05], follow: 0.3, speed: 1.3 },
      { ...LEFT_LEG, hold: 0.24, left: HAND.hip, rightFoot: [0, 0.04, 0.07, 0, 0.15, 0.2], look: [-0.1, -0.35], head: [0.04, 0, 0.05], follow: 0.3, speed: 1.3 },
    ]),
    { ...LEFT_LEG, hold: 1.2, left: HAND.hip, look: [0.1, 0.05] },
  ] },
  { name: "jiggle a leg", keys: [
    { ...LEFT_LEG, hold: 0.8, left: HAND.hip, right: HAND.hangLoose, rightFoot: LOOSE_FOOT, look: [-0.25, 0.1], head: [0, 0, 0.06] },
    { ...LEFT_LEG, jiggle: "right", hold: [2, 3], left: HAND.hip, right: HAND.hangLoose, rightFoot: LOOSE_FOOT, look: [-0.3, 0.15], head: [-0.02, 0, 0.09] },
    { ...LEFT_LEG, hold: [0.8, 1.4], left: HAND.hip, right: HAND.hangLoose, rightFoot: LOOSE_FOOT, look: [0.1, 0], head: [0, 0, 0.03] },
    { ...LEFT_LEG, jiggle: "right", hold: [1.6, 2.4], left: HAND.foldUnder, right: HAND.fold, rightFoot: LOOSE_FOOT, look: [0.25, 0.05], head: [0.02, 0, -0.05] },
  ] },
  { name: "ankle", keys: [
    { ...RIGHT_LEG, hold: 0.8, leftFoot: [0, 0.03, -0.05, 0.75, 0, 0.1], right: HAND.hip, left: HAND.hangLoose },
    ...[0, 1].flatMap(() => [
      { ...RIGHT_LEG, hold: 0.55, leftFoot: [0, 0.03, -0.05, 0.75, 0.4, 0.3], right: HAND.hip, left: HAND.hangLoose },
      { ...RIGHT_LEG, hold: 0.55, leftFoot: [0, 0.03, -0.05, 0.75, -0.35, -0.05], right: HAND.hip, left: HAND.hangLoose },
    ]),
    { ...RIGHT_LEG, hold: 0.8, right: HAND.hip, left: HAND.hangLoose },
  ] },
  { name: "both on hips", keys: [{ hold: [3.5, 5], left: HAND.hip, right: HAND.hip, spine: [-0.03, 0, 0], head: [-0.02, 0, 0] }] },
  { name: "hands behind", keys: [
    { hold: 0.55, left: HAND.aside, right: HAND.aside },
    { ...RIGHT_LEG, hold: [3, 4.5], left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), spine: [-0.05, 0.04, 0.05], head: [-0.01, 0, -0.08] },
    { ...LEFT_LEG, hold: [3, 4.5], left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), spine: [-0.05, -0.04, -0.05], head: [0, 0.05, 0.08], look: [0.15, 0.08] },
    { hold: 0.5, left: HAND.aside, right: HAND.aside },
  ] },
  { name: "rock on heels", keys: [
    { hold: 0.5, left: HAND.aside, right: HAND.aside },
    ...[0, 1, 2].flatMap(() => [
      { hold: 0.65, left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), hips: [0, 0.022, 0.018], spine: [-0.05, 0, 0], leftFoot: [0, 0, 0, 0.26, 0, 0], rightFoot: [0, 0, 0, 0.26, 0, 0], head: [-0.03, 0, 0.05] },
      { hold: 0.6, left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), hips: [0, -0.008, -0.01], spine: [0, 0, 0] },
    ]),
    { hold: 0.5, left: HAND.aside, right: HAND.aside },
  ] },
  { name: "legs crossed", keys: [
    { ...CROSSING, hold: 0.5, left: HAND.hangLoose, right: HAND.hangLoose },
    { ...CROSSED, hold: [1.8, 2.6], right: HAND.hip, left: HAND.hangLoose, head: [0, 0, -0.1] },
    { ...CROSSED, hold: [1.6, 2.4], hips: [-0.06, -0.016, -0.01], turn: [0, -0.15, -0.085], spine: [0.02, 0.16, 0.145], right: HAND.hip, left: move(HAND.hang, [-0.05, 0.03, 0.09]), head: [0.03, 0.05, -0.02], look: [0.25, -0.05] },
    { ...CROSSED, ...TOE_UP, hold: 0.32, right: HAND.hip, left: HAND.hangLoose, head: [0, -0.03, -0.07] },
    { ...CROSSED, hold: 0.36, right: HAND.hip, left: HAND.hangLoose, head: [0, -0.03, -0.07] },
    { ...CROSSED, hold: [1.6, 2.6], right: HAND.hip, left: HAND.hangLoose, spine: [-0.03, 0.07, 0.095], head: [-0.02, -0.05, -0.1], look: [-0.15, 0.1] },
    { ...CROSSING, hold: 0.55, right: HAND.hangLoose },
  ] },
  { name: "legs crossed, arms folded", keys: [
    { ...CROSSING, hold: 0.5 },
    { ...CROSSED, hold: [1.8, 2.8], left: HAND.foldUnder, right: HAND.fold, head: [0.02, 0.05, 0.05], look: [0.2, 0] },
    { ...CROSSED, hold: [1.6, 2.6], hips: [-0.06, -0.016, -0.01], spine: [0, 0.14, 0.145], left: HAND.foldUnder, right: HAND.fold, head: [0, -0.08, -0.1], look: [-0.25, 0.08] },
    { ...CROSSING, hold: 0.55 },
  ] },
  { name: "phone call", keys: [
    { ...LEFT_LEG, ...LENS, call: 1, hold: 1.5, look: [0.4, 0.12], head: [0, 0, -0.06], face: { surprised: 0.25 } },
    { ...LEFT_LEG, ...LENS, call: 1, hold: 0.8, right: HAND.phone, look: [0.3, 0.05], head: [0.02, 0, -0.1] },
    { ...LEFT_LEG, ...LENS, call: 2, hold: [1.6, 2.2], right: HAND.phone, left: HAND.hip, murmur: 1, look: [0.15, 0.1], head: [0, 0, -0.1] },
    { ...LEFT_LEG, ...LENS, call: 2, hold: [1.2, 1.8], right: HAND.phone, left: HAND.hip, look: [0.3, 0.2], head: [0.05, 0, -0.14] },
    { ...RIGHT_LEG, ...LENS, call: 2, hold: [1.6, 2.4], right: HAND.phone, left: HAND.offerIn, murmur: 1, look: [-0.25, -0.05], head: [0.02, 0, -0.06] },
    { ...RIGHT_LEG, ...LENS, call: 2, hold: 1.1, right: HAND.phone, left: HAND.hangLoose, spine: [0.06, 0.03, 0.05], shrug: [0.07, 0.07], look: [0.05, -0.3], head: [0.1, 0, -0.12], face: { happy: 0.45, blink: 0.6 } },
    { ...LEFT_LEG, ...LENS, call: 2, hold: [1.4, 2], right: HAND.phone, left: HAND.hangLoose, murmur: 1, rightFoot: [0, 0.03, 0.06, 0.3, 0.2, 0.3], look: [-0.1, -0.3], head: [0.05, 0, -0.08], face: { happy: 0.35 } },
    { ...LEFT_LEG, ...LENS, call: 3, hold: 1.1, right: HAND.phone, left: HAND.hangLoose, look: [0.3, 0.05], head: [0, 0, -0.04] },
    { hold: 1.2, speed: 0.78, right: HAND.hangLoose, head: [0.03, 0, 0.05] },
  ] },
  { name: "twist", keys: [
    { hold: [1.3, 1.8], turn: [0, 0.16, 0], spine: [0, 0.34, 0], head: [0, 0.12, 0], look: [0.35, 0], left: HAND.aside, right: move(HAND.hang, [-0.06, 0.05, 0.1]), speed: 0.8 },
    { hold: [1.3, 1.8], turn: [0, -0.16, 0], spine: [0, -0.34, 0], head: [0, -0.12, 0], look: [-0.35, 0], right: HAND.aside, left: move(HAND.hang, [-0.06, 0.05, 0.1]), speed: 0.8 },
  ] },
  { name: "stretch", keys: [
    { hold: 0.8, left: { ...PUSH, at: [0.05, -0.1, 0.21], palm: [0, -1, 0.25] }, right: { ...PUSH, at: [0.05, -0.088, 0.22], palm: [0, -1, 0.25] }, spine: [0.05, 0, 0] },
    { hold: 0.9, left: PUSH, right: move(PUSH, [0, 0.012, 0.01]), spine: [0.06, 0, 0], shrug: [0.08, 0.08], head: [0.04, 0, 0], face: { blink: 0.4 }, speed: 0.9 },
    { hold: 0.45, left: { ...PUSH, at: [0.05, 0.3, 0.2], palm: [0, 0.75, 0.75] }, right: { ...PUSH, at: [0.05, 0.312, 0.21], palm: [0, 0.75, 0.75] }, shrug: [0.2, 0.2], face: { blink: 0.6 }, speed: 0.9 },
    { hold: 1.7, left: HAND.overhead, right: move(HAND.overhead, [0, 0.012, 0.012]), spine: [-0.13, 0, 0.03], hips: [0, 0.018, 0.02], shrug: [0.3, 0.3], leftFoot: [0, 0, 0, 0.24, 0, 0], rightFoot: [0, 0, 0, 0.24, 0, 0], head: [-0.14, 0, 0.05], follow: 0, face: { blink: 1, aa: 0.45 }, speed: 0.85 },
    { hold: 0.9, left: move(HAND.overhead, [0, -0.01, 0]), right: HAND.overhead, spine: [-0.08, 0, 0.14], hips: [-0.03, 0.005, 0.01], shrug: [0.3, 0.3], head: [-0.1, 0, 0.1], follow: 0, face: { blink: 1, aa: 0.2 }, speed: 0.85 },
    { hold: 0.75, left: WIDE, right: WIDE, hips: [0, -0.006, 0], face: { blink: 0.6 }, speed: 0.85 },
    { hold: 0.5, left: { ...HAND.aside, at: [0.27, 0.12, 0.02] }, right: { ...HAND.aside, at: [0.27, 0.12, 0.02] }, hips: [0, -0.012, 0], face: { blink: 0.4 }, speed: 0.85 },
    { hold: 1.4, shrug: [-0.04, -0.04], spine: [0.03, 0, 0], hips: [0, -0.01, 0] },
  ] },
  { name: "side stretch", keys: [
    { hold: 0.7, left: HAND.hip, right: { ...HAND.explain, at: [0.12, 0.16, 0.2] }, speed: 0.8 },
    { hold: 1.7, hips: [-0.045, 0, 0], turn: [0, 0, -0.06], spine: [-0.03, 0, -0.3], left: HAND.hip, right: HAND.arch, shrug: [0, 0.3], head: [0, 0, -0.16], follow: 0, face: { blink: 0.9, aa: 0.12 }, speed: 0.8 },
    { hold: 1.05, left: { ...HAND.explain, at: [0.12, 0.16, 0.2] }, right: { ...HAND.explain, at: [0.2, 0.1, 0.16] }, speed: 0.62 },
    { hold: 1.7, hips: [0.045, 0, 0], turn: [0, 0, 0.06], spine: [-0.03, 0, 0.3], right: HAND.hip, left: HAND.arch, shrug: [0.3, 0], head: [0, 0, 0.16], follow: 0, face: { blink: 0.9, aa: 0.12 }, speed: 0.8 },
    { hold: 1, left: { ...HAND.explain, at: [0.23, 0.12, 0.17] }, right: HAND.hangLoose, speed: 0.62 },
    { hold: 1.2, left: HAND.hangLoose, speed: 0.85 },
  ] },
  { name: "chest stretch", keys: [
    { hold: 0.6, left: HAND.aside, right: HAND.aside },
    { hold: 0.8, left: HAND.back, right: move(HAND.back, [0, 0.025, -0.01]) },
    { hold: 1.8, left: HAND.backLow, right: move(HAND.backLow, [0, 0.025, -0.01]), spine: [-0.17, 0, 0], hips: [0, 0.008, 0.03], shrug: [-0.06, -0.06], head: [-0.12, 0, 0], follow: 0, face: { blink: 1, oh: 0.15 }, speed: 0.8 },
    { hold: 0.6, left: HAND.aside, right: HAND.aside },
    { hold: 1, shrug: [-0.03, -0.03] },
  ] },
  { name: "shoulder stretch", keys: [
    { hold: 0.7, left: { ...HAND.explain, at: [0.04, 0.05, 0.27] }, speed: 0.9 },
    { hold: 1.8, left: STRETCHED, right: move(HAND.pull, [0.05, 0.03, 0.025]), spine: [0, -0.14, 0], head: [0, 0.14, 0.05], look: [0.25, 0], follow: 0.2, face: { blink: 0.35 }, speed: 0.85 },
    { hold: 0.6, left: { ...HAND.explain, at: [0.04, 0.03, 0.27] }, right: { ...HAND.explain, at: [0.04, 0.05, 0.27] } },
    { hold: 1.8, right: STRETCHED, left: move(HAND.pull, [0.05, 0.03, 0.025]), spine: [0, 0.14, 0], head: [0, -0.14, -0.05], look: [-0.25, 0], follow: 0.2, face: { blink: 0.35 }, speed: 0.85 },
    { hold: 1.1, speed: 0.78 },
  ] },
  { name: "roll shoulders", keys: [0, 1].flatMap(() => [
    { hold: 0.45, shrug: [0.24, 0.24], spine: [0.05, 0, 0], head: [0.04, 0, 0], face: { blink: 0.7 }, follow: 0.3 },
    { hold: 0.45, shrug: [0.1, 0.1], spine: [-0.1, 0, 0], head: [-0.06, 0, 0], left: move(HAND.hang, [0.02, 0.03, -0.05]), right: move(HAND.hang, [0.02, 0.03, -0.05]), face: { blink: 0.9 }, follow: 0.3 },
    { hold: 0.4, shrug: [-0.06, -0.06], face: { blink: 0.4 }, follow: 0.5 },
  ]) },
  { name: "play with her hair", keys: [
    { ...RIGHT_LEG, hold: 0.8, left: HAND.strand, right: HAND.foldUnder, look: [-0.2, -0.05], head: [0.04, 0, -0.08] },
    { ...RIGHT_LEG, hold: [3, 4.2], left: FIDDLE, right: HAND.foldUnder, look: [-0.35, 0.25], head: [-0.01, 0, -0.12] },
    { ...RIGHT_LEG, hold: [2.2, 3.4], left: FIDDLE, right: HAND.foldUnder, look: [0.3, -0.3], head: [0.08, 0, -0.1], face: { blink: 0.3 } },
    { ...LEFT_LEG, hold: [1.8, 2.8], left: FIDDLE, right: HAND.hip, look: [-0.4, 0.05], head: [0.02, 0, -0.05] },
    { ...LEFT_LEG, hold: 1, left: HAND.hangLoose, right: HAND.hip, look: [0, 0], head: [0, 0, 0.03] },
  ] },
  { name: "flick her lighter", keys: [
    { ...LEFT_LEG, hold: 0.55, right: POCKET, left: HAND.hangLoose, look: [-0.3, -0.3], head: [0.06, 0, 0.04] },
    { ...LEFT_LEG, lighter: "right", hold: 0.7, right: ZIPPO, left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", lid: 1, hold: 0.7, speed: 1.5, right: move(ZIPPO, [0.004, 0.006, 0], { thumb: 0.05 }), left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", lid: 1, hold: 0.22, speed: 1.6, right: move(ZIPPO, [0.004, 0.006, 0], { curl: [0.12, 0.75, 0.75, 0.75] }), left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", hold: 0.6, speed: 1.6, right: { ...ZIPPO, curl: [0.5, 0.75, 0.75, 0.75] }, left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", lid: 1, hold: 0.5, speed: 1.5, right: move(ZIPPO, [0.004, 0.006, 0], { thumb: 0.05 }), left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", lid: 1, flame: 1, hold: 0.22, speed: 2.4, right: move(ZIPPO, [0.004, 0.003, 0], { thumb: 0.75 }), left: HAND.hip, look: [-0.12, -0.22], head: [0.06, 0, 0.05] },
    { ...LEFT_LEG, lighter: "right", lid: 1, flame: 1, hold: [1.8, 2.6], speed: 0.8, right: move(ZIPPO, [0, 0.03, 0.01], { thumb: 0.3 }), left: HAND.hip, look: [-0.1, -0.16], head: [0.04, 0, 0.07], face: EASY },
    { ...RIGHT_LEG, lighter: "right", lid: 1, flame: 1, hold: 0.22, speed: 1.6, right: move(ZIPPO, [0.004, 0.006, 0], { curl: [0.12, 0.75, 0.75, 0.75] }), left: HAND.hip, look: [-0.1, -0.16], head: [0.03, 0, 0] },
    { ...RIGHT_LEG, lighter: "right", hold: 0.6, speed: 1.6, right: { ...ZIPPO, curl: [0.5, 0.75, 0.75, 0.75] }, left: HAND.hip, look: [0.3, 0.05], head: [0, 0, -0.05] },
    { ...RIGHT_LEG, lighter: "right", hold: 0.22, speed: 1.2, right: move(ZIPPO, [0, -0.015, 0]), left: HAND.hip, look: [0.1, -0.05], head: [0.02, 0, -0.04] },
    { ...RIGHT_LEG, lighter: "right", fling: 1, hold: 0.42, speed: 1.6, right: move(ZIPPO, [0, 0.012, 0], { curl: 0.5, thumb: 0.2 }), left: HAND.hip, look: [0, 0.02], head: [0, 0, -0.04] },
    { ...RIGHT_LEG, lighter: "right", fling: 1, hold: 0.4, speed: 1.1, right: move(ZIPPO, [0, -0.006, 0]), left: HAND.hip, look: [0.1, -0.05], head: [0.02, 0, -0.04] },
    { ...RIGHT_LEG, lighter: "right", hold: 0.6, right: POCKET, left: HAND.hangLoose, look: [0.1, 0], head: [0, 0, -0.03] },
    { ...RIGHT_LEG, hold: 0.5, right: HAND.hangLoose, left: HAND.hangLoose },
  ] },
  { name: "fidget spinner", keys: [
    { ...LEFT_LEG, spinner: "right", hold: 0.7, right: SPIN, left: HAND.hip, look: [-0.1, -0.2], head: [0.06, 0, 0.06], face: EASY },
    { ...LEFT_LEG, spinner: "right", whirl: 1, hold: [1.6, 2.2], right: SPIN, left: HAND.hip, look: [-0.1, -0.2], head: [0.06, 0, 0.08], face: EASY },
    { ...LEFT_LEG, spinner: "right", hold: [1.2, 1.8], right: move(SPIN, [0.01, -0.02, 0]), left: HAND.hip, look: [0.4, 0.1], head: [-0.02, 0, 0.03], face: EASY },
    { spinner: "right", hold: 0.26, speed: 1.7, right: move(SPIN, [-0.05, 0.05, 0]), left: SPIN, look: [0, -0.15] },
    { ...RIGHT_LEG, spinner: "left", hold: 0.55, left: move(SPIN, [0, 0.02, 0]), right: HAND.hangLoose, look: [0.1, -0.1], head: [0.02, 0, -0.04], face: EASY },
    { ...RIGHT_LEG, spinner: "left", whirl: 1, hold: [1.6, 2.2], left: SPIN, right: HAND.hip, look: [0.1, -0.2], head: [0.06, 0, -0.08], face: EASY },
    { ...RIGHT_LEG, spinner: "left", hold: [1, 1.5], left: SPIN, right: HAND.hip, look: [-0.35, 0.15], head: [-0.02, 0, -0.03], face: EASY },
    { spinner: "left", hold: 0.26, speed: 1.7, left: move(SPIN, [-0.05, 0.05, 0]), right: SPIN, look: [0, -0.15] },
    { ...LEFT_LEG, spinner: "right", whirl: 1, hold: [1.2, 1.7], right: move(SPIN, [0, 0.02, 0]), left: HAND.hangLoose, look: [-0.1, -0.2], head: [0.06, 0, 0.05], face: EASY },
    { ...LEFT_LEG, hold: 0.7, right: HAND.aside, left: HAND.hangLoose },
  ] },
  { name: "tuck hair", keys: [
    { hold: 0.4, left: { ...HAND.explain, at: [0.18, 0.1, 0.18] }, head: [0.02, -0.03, -0.05] },
    { hold: 0.7, left: HAND.hair, head: [0.03, -0.06, -0.1], look: [-0.1, -0.05], spine: [0, 0, 0.03] },
    { hold: 0.7, left: move(HAND.hair, [0.01, -0.03, -0.03], { fingers: [-0.2, 0.45, -0.9] }), head: [0.04, -0.08, -0.12], follow: 0.4 },
    { hold: 1.6, speed: 0.78, head: [0, 0, 0.04] },
  ] },
  { name: "neck", keys: [
    { hold: 0.8, right: HAND.nape, head: [0.12, 0, -0.1], follow: 0.2, face: { blink: 0.8 } },
    { hold: 0.9, right: HAND.nape, head: [0.05, 0, -0.28], follow: 0, face: { blink: 1 } },
    { hold: 0.9, right: HAND.nape, head: [-0.1, 0.05, 0.05], follow: 0, face: { blink: 1 }, shrug: [0.08, 0.08] },
    { hold: 0.9, right: HAND.nape, head: [0.04, 0, 0.26], follow: 0, face: { blink: 0.9 } },
    { hold: 1.2, speed: 0.78, shrug: [-0.03, -0.03] },
  ] },
  { name: "look at hand", keys: [
    { ...LEFT_LEG, hold: 1.4, right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, -1], curl: 0.1 }, left: HAND.hip, look: [-0.12, -0.3], head: [0.08, 0, 0.06], follow: 0 },
    { ...LEFT_LEG, hold: 1.4, right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, 1], curl: 0.45 }, left: HAND.hip, look: [-0.12, -0.3], head: [0.08, 0, 0.1], follow: 0 },
    { hold: 1 },
  ] },
  { name: "look around", keys: [
    { ...RIGHT_LEG, hold: [1.1, 1.8], look: [0.75, 0.1], spine: [0, 0.16, 0.05], turn: [0, 0.08, 0], follow: 0, left: HAND.hangLoose },
    { ...RIGHT_LEG, hold: [0.6, 1.1], look: [0.45, 0.4], spine: [0, 0.1, 0.05], follow: 0 },
    { hold: 0.4, hips: [0, -0.01, 0], look: [0, 0.1], follow: 0 },
    { ...LEFT_LEG, hold: [1.1, 1.8], look: [-0.75, 0.08], spine: [0, -0.16, -0.05], turn: [0, -0.08, 0], follow: 0, right: HAND.hangLoose },
    { ...LEFT_LEG, hold: [0.6, 1.1], look: [-0.4, -0.35], head: [0.03, 0, 0.05], spine: [0, -0.1, -0.05], follow: 0 },
    { hold: [0.8, 1.4], head: [0, 0, 0.05] },
  ] },
  { name: "look far", keys: [
    { hold: 0.8, right: HAND.brow, look: [-0.5, 0.12], spine: [0.05, -0.12, 0], hips: [0, 0.012, 0.015], leftFoot: [0, 0, 0, 0.2, 0, 0], rightFoot: [0, 0, 0, 0.2, 0, 0], follow: 0, face: { blink: 0.25 } },
    { hold: 1.2, right: HAND.brow, look: [-0.65, 0.1], spine: [0.07, -0.16, 0], hips: [0, 0.014, 0.02], leftFoot: [0, 0, 0, 0.24, 0, 0], rightFoot: [0, 0, 0, 0.24, 0, 0], follow: 0, face: { blink: 0.3 } },
    { hold: 1.5, right: HAND.brow, look: [0.6, 0.1], spine: [0.07, 0.16, 0], hips: [0, 0.014, 0.02], leftFoot: [0, 0, 0, 0.24, 0, 0], rightFoot: [0, 0, 0, 0.24, 0, 0], follow: 0, face: { blink: 0.3 } },
    { hold: 1, speed: 0.78, right: HAND.hangLoose, head: [0, 0, 0.09] },
  ] },
  { name: "over the shoulder", keys: [
    { hold: [1.4, 2], turn: [0, 0.3, 0], spine: [0, 0.34, 0], look: [0.9, 0.05], left: HAND.aside, right: move(HAND.hang, [-0.05, 0.05, 0.1]), follow: 0, speed: 0.85 },
    { hold: 0.9, look: [0.1, 0.05], head: [0, 0, 0.05] },
    { hold: [1.2, 1.8], turn: [0, -0.3, 0], spine: [0, -0.34, 0], look: [-0.9, 0.05], right: HAND.aside, left: move(HAND.hang, [-0.05, 0.05, 0.1]), follow: 0, speed: 0.85 },
    { hold: 0.8 },
  ] },
  { name: "gaze at the moon", keys: [
    { ...RIGHT_LEG, hold: 0.9, left: HAND.aside, right: HAND.aside, look: [-0.2, 0.3], head: [-0.05, 0, 0.04], follow: 0 },
    { ...RIGHT_LEG, moon: -1, hold: [3, 4], left: HAND.back, right: HAND.back, spine: [-0.05, 0.05, 0.09], look: [-0.42, 0.62], head: [-0.13, 0, 0.08], follow: 0, sway: 0.7, speed: 0.8, face: { blink: 0.4 } },
    { ...LEFT_LEG, moon: -1, hold: [2.6, 3.6], left: HAND.back, right: HAND.back, spine: [-0.06, -0.03, -0.07], look: [-0.4, 0.66], head: [-0.15, 0, -0.03], follow: 0, sway: 0.7, speed: 0.75, face: { blink: 0.36 } },
    { ...LEFT_LEG, moon: -1, hold: 0.6, left: HAND.back, right: HAND.aside, look: [-0.4, 0.64], head: [-0.13, 0, 0], follow: 0, sway: 0.7, speed: 0.8, face: { blink: 0.4 } },
    { ...RIGHT_LEG, moon: -1, hold: [2, 2.8], left: HAND.aside, right: HAND.heart, exhale: 1, spine: [-0.02, 0.05, 0.09], look: [-0.38, 0.5], head: [-0.08, 0, 0.11], follow: 0, speed: 0.75, face: { ou: 0.2, blink: 0.42 } },
    { hold: 1.4, look: [0, -0.1], head: [0.04, 0, 0], face: { blink: 0.4 } },
  ] },
  { name: "drink water", keys: [
    { ...LEFT_LEG, hold: 0.6, right: HAND.aside, left: HAND.hangLoose, look: [-0.25, -0.25], head: [0.05, 0, 0.04] },
    { ...LEFT_LEG, bottle: 1, hold: 0.7, right: HAND.gripLow, left: HAND.hangLoose, look: [-0.3, -0.3], head: [0.07, 0, 0.05] },
    { ...LEFT_LEG, bottle: 1, hold: 1, right: HAND.grip, left: HAND.hip, look: [-0.15, -0.3], head: [0.07, 0, 0.05] },
    { ...LEFT_LEG, bottle: 1, hold: 0.95, speed: 1, right: UPRIGHT, left: HAND.hip, head: [0.02, 0, 0.02], look: [0, -0.15], follow: 0, face: { blink: 0.4, ou: 0.25 } },
    { ...LEFT_LEG, bottle: 1, hold: 0.6, speed: 0.7, right: SIPS[0], left: HAND.hip, head: [-0.02, 0, 0.02], look: [0, -0.05], follow: 0, face: { blink: 0.5, ou: 0.3 } },
    { ...LEFT_LEG, bottle: 1, gulp: 1, hold: 0.9, speed: 0.6, right: SIPS[1], left: HAND.hip, spine: [-0.03, 0, 0], head: [-0.11, 0, 0.02], look: [0, 0.05], follow: 0, face: { blink: 0.65, ou: 0.3 } },
    { ...LEFT_LEG, bottle: 1, gulp: 1, hold: 1.5, speed: 0.6, right: SIPS[2], left: HAND.hip, spine: [-0.06, 0, 0], head: [-0.21, 0, 0.02], look: [0, 0.15], follow: 0, face: { blink: 0.8, ou: 0.3 } },
    { ...LEFT_LEG, bottle: 1, hold: 0.45, speed: 0.75, right: SIPS[0], left: HAND.hip, head: [-0.04, 0, 0.02], look: [0, 0], follow: 0, face: { blink: 0.6, ou: 0.25 } },
    { ...LEFT_LEG, bottle: 1, hold: 0.55, speed: 0.9, right: UPRIGHT, left: HAND.hip, head: [0, 0, 0.02], look: [0, -0.05], follow: 0, face: { blink: 0.55, ou: 0.2 } },
    { ...LEFT_LEG, bottle: 1, hold: 0.35, right: FROM_LIPS, left: HAND.hip, head: [-0.02, 0, 0.03], follow: 0, face: { blink: 0.5, ou: 0.1 } },
    { ...LEFT_LEG, bottle: 1, hold: 1.2, right: HAND.grip, left: HAND.hip, spine: [0.02, 0, 0], head: [0.02, 0, 0.05], look: [0.1, 0], face: { blink: 0.4, oh: 0.35 } },
    { ...RIGHT_LEG, bottle: 1, hold: 0.95, speed: 1, right: UPRIGHT, left: HAND.hangLoose, head: [0.02, 0, 0.02], look: [0.05, -0.1], follow: 0, face: { blink: 0.4, ou: 0.25 } },
    { ...RIGHT_LEG, bottle: 1, hold: 0.5, speed: 0.7, right: SIPS[0], left: HAND.hangLoose, head: [-0.02, 0, 0.02], look: [0.02, -0.05], follow: 0, face: { blink: 0.5, ou: 0.3 } },
    { ...RIGHT_LEG, bottle: 1, gulp: 1, hold: 0.8, speed: 0.6, right: SIPS[1], left: HAND.hangLoose, spine: [-0.03, 0, 0], head: [-0.1, 0, 0.02], look: [0, 0.05], follow: 0, face: { blink: 0.6, ou: 0.3 } },
    { ...RIGHT_LEG, bottle: 1, gulp: 1, hold: 1, speed: 0.6, right: SIPS[2], left: HAND.hangLoose, spine: [-0.05, 0, 0], head: [-0.18, 0, 0.02], look: [0, 0.15], follow: 0, face: { blink: 0.7, ou: 0.3 } },
    { ...RIGHT_LEG, bottle: 1, hold: 0.45, speed: 0.75, right: SIPS[0], left: HAND.hangLoose, head: [-0.04, 0, 0.02], look: [0, 0], follow: 0, face: { blink: 0.5, ou: 0.2 } },
    { ...RIGHT_LEG, bottle: 1, hold: 0.55, speed: 0.9, right: UPRIGHT, left: HAND.hangLoose, head: [0, 0, 0.02], look: [0, -0.05], follow: 0, face: { blink: 0.5, ou: 0.15 } },
    { ...RIGHT_LEG, bottle: 1, hold: 0.35, right: FROM_LIPS, left: HAND.hangLoose, head: [-0.02, 0, 0], follow: 0, face: { blink: 0.4 } },
    { ...RIGHT_LEG, bottle: 1, hold: [1.4, 2.2], right: HAND.grip, left: HAND.hangLoose, look: [0.25, 0.05], head: [0, 0, -0.05] },
    { ...RIGHT_LEG, bottle: 1, hold: 0.7, right: HAND.gripLow, left: HAND.hangLoose, look: [-0.2, -0.2], head: [0.04, 0, 0] },
    { ...RIGHT_LEG, hold: 0.7, right: HAND.aside, left: HAND.hangLoose },
  ] },
  { name: "worn out", keys: [
    { ...RIGHT_LEG, sweat: 1, hold: 1.3, speed: 0.8, left: HAND.hip, right: HAND.hangLoose, exhale: 1, spine: [0.13, 0.05, 0.1], shrug: [-0.09, -0.09], look: [0, -0.3], head: [0.14, 0, 0.07], follow: 0, face: { blink: 0.7, oh: 0.3 } },
    { ...RIGHT_LEG, sweat: 1, hold: 0.9, left: HAND.hip, right: WIPE, spine: [0.05, 0.04, 0.1], look: [0, -0.1], head: [0.05, 0, 0.03], follow: 0, face: { blink: 0.9 } },
    { ...RIGHT_LEG, sweat: 1, hold: 0.8, speed: 0.8, left: HAND.hip, right: move(WIPE, [0.055, -0.004, -0.03]), spine: [0.04, 0.04, 0.1], look: [0, -0.1], head: [0.04, -0.05, 0.05], follow: 0, face: { blink: 0.8 } },
    { ...RIGHT_LEG, sweat: 1, hold: 1.5, speed: 0.8, left: HAND.hip, right: HAND.hangLoose, exhale: 1, spine: [0.08, 0.05, 0.1], shrug: [-0.07, -0.07], look: [0.1, -0.15], head: [0.07, 0, 0.09], follow: 0, face: { blink: 0.6, ou: 0.4 } },
    "drink water",
  ] },
  { name: "sneeze", keys: [
    { hold: 0.8, left: HAND.hangLoose, right: HAND.hangLoose, look: [0.1, 0.25], head: [-0.03, 0, 0.03], follow: 0, face: { surprised: 0.2, blink: 0.3 } },
    { hold: 0.75, speed: 0.9, left: HAND.hangLoose, right: { ...HAND.explain, at: [0.1, 0.1, 0.19] }, spine: [-0.07, 0, 0], shrug: [0.09, 0.09], head: [-0.15, 0, 0.03], follow: 0, face: { blink: 0.7, oh: 0.35 } },
    { hold: 0.35, left: HAND.hangLoose, right: { ...HAND.explain, at: [0.1, 0.11, 0.19] }, spine: [-0.04, 0, 0], shrug: [0.05, 0.05], head: [-0.09, 0, 0.03], follow: 0, face: { blink: 0.5, oh: 0.15 } },
    { hold: 0.7, left: HAND.hangLoose, right: { ...HAND.explain, at: [0.09, 0.13, 0.2] }, spine: [-0.12, 0, 0], shrug: [0.17, 0.17], head: [-0.24, 0, 0.02], follow: 0, face: { blink: 0.9, aa: 0.55 } },
    { hold: 0.5, speed: 2.1, hips: [0, -0.04, -0.035], left: HAND.aside, right: { ...HAND.sneeze, at: [0.08, -0.065, 0.19] }, spine: [0.3, 0, 0], shrug: [0.16, 0.16], head: [0.27, 0, 0.02], follow: 0, face: { blink: 1 } },
    { hold: 0.7, hips: [0, -0.02, -0.02], left: HAND.aside, right: HAND.sneeze, spine: [0.16, 0, 0], shrug: [0.05, 0.05], head: [0.17, 0, 0.03], follow: 0, face: { blink: 0.95 } },
    { ...LEFT_LEG, hold: 1.3, left: HAND.hip, right: { ...HAND.nose, path: [0.007, 0.001, 11] }, look: [-0.1, -0.2], head: [0.05, 0, 0.05], follow: 0, face: { blink: 0.45 } },
    { ...LEFT_LEG, hold: 1.4, speed: 0.78, left: HAND.hip, right: HAND.hangLoose, look: [0.5, 0.1], head: [0, 0, 0.04], follow: 0, face: { blink: 0.2 } },
  ] },
  { name: "blow a bubble", keys: [
    { ...LEFT_LEG, chew: 1, hold: [1.8, 2.6], left: HAND.hip, right: HAND.hangLoose, look: [0.35, 0.05], head: [0.01, 0, 0.06], face: { blink: 0.2 } },
    { ...LEFT_LEG, gum: 0.034, hold: 2.1, left: HAND.hip, right: HAND.hangLoose, look: [0.25, 0.05], head: [-0.02, 0, 0.07], face: { ou: 0.75, blink: 0.25 } },
    { ...LEFT_LEG, gum: 0.044, hold: 1.1, left: HAND.hip, right: HAND.hangLoose, look: [0.05, -0.1], head: [-0.02, 0, 0.05], face: { ou: 0.8, blink: 0.1 } },
    { ...LEFT_LEG, gum: "pop", hold: 0.16, speed: 1.8, left: HAND.hip, right: HAND.hangLoose, head: [-0.035, 0, 0.05], face: { blink: 1 } },
    { ...LEFT_LEG, hold: 0.55, left: HAND.hip, right: HAND.hangLoose, head: [0, 0, 0.05], face: { blink: 0 } },
    { ...LEFT_LEG, hold: 0.14, left: HAND.hip, right: HAND.hangLoose, head: [0, 0, 0.05], face: { blink: 1 }, speed: 2 },
    { ...RIGHT_LEG, chew: 1, hold: [2, 3], left: HAND.hangLoose, right: HAND.hip, look: [-0.3, 0.05], head: [0.02, 0, -0.05], face: { blink: 0.25 } },
  ] },
  { name: "a braindance", keys: [
    { hold: 0.8, left: { ...HAND.explain, at: [0.13, 0.03, 0.19] }, right: { ...HAND.explain, at: [0.13, 0.03, 0.19] }, look: [0, -0.25], head: [0.06, 0, 0], follow: 0 },
    { wreath: 1, hold: 1.1, left: WREATH, right: WREATH, look: [0, 0], head: [0.05, 0, 0], follow: 0, face: { blink: 0.9 } },
    { wreath: 2, hold: 1.5, speed: 0.7, left: HAND.hangLoose, right: HAND.hangLoose, exhale: 1, shrug: [-0.05, -0.05], look: [0, 0], head: [0.02, 0, 0.02], follow: 0, sway: 0.5 },
    { ...LEFT_LEG, wreath: 2, hold: [3, 4], speed: 0.6, left: HAND.hangLoose, right: HAND.hangLoose, spine: [-0.04, 0.1, -0.08], look: [0.4, 0.42], head: [-0.09, 0, 0.05], follow: 0, sway: 0.6 },
    { ...LEFT_LEG, wreath: 2, hold: [2.4, 3.2], speed: 0.55, left: move(HAND.palmUp, [0.06, 0.12, 0.02]), right: HAND.hangLoose, spine: [-0.03, 0.08, -0.08], look: [0.35, 0.3], head: [-0.05, 0, 0.07], follow: 0, sway: 0.6 },
    { ...RIGHT_LEG, wreath: 2, hold: [2.4, 3.4], speed: 0.6, left: HAND.hangLoose, right: HAND.hangLoose, exhale: 1, spine: [-0.03, -0.06, 0.08], look: [-0.15, 0.2], head: [-0.03, 0, -0.05], follow: 0, sway: 0.6 },
    { wreath: 1, hold: 1, left: WREATH, right: WREATH, look: [0, 0], head: [0.05, 0, 0], follow: 0, face: { blink: 0.9 } },
    { hold: 0.7, left: { ...HAND.explain, at: [0.13, 0.03, 0.19] }, right: { ...HAND.explain, at: [0.13, 0.03, 0.19] }, look: [0, -0.2], head: [0.07, 0, 0], follow: 0, face: { blink: 0.6 } },
    { ...LEFT_LEG, hold: 1.5, left: HAND.hangLoose, right: HAND.hangLoose, look: [0.1, -0.1], head: [0.03, 0, 0.05], follow: 0.3, face: { blink: 0.45 } },
  ] },
  { name: "glitch", keys: [
    { glitch: 1, hold: 0.36, follow: 0, head: [0.02, 0, 0.02] },
    { ...LEFT_LEG, hold: 1.3, speed: 1.1, right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, -1], curl: 0.1 }, left: HAND.hangLoose, look: [-0.12, -0.3], head: [0.07, 0, 0.05], follow: 0 },
    { ...LEFT_LEG, hold: 0.9, right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, 1], curl: 0.45 }, left: HAND.hangLoose, look: [-0.12, -0.3], head: [0.07, 0, 0.09], follow: 0 },
    { ...LEFT_LEG, glitch: 1, hold: 0.24, right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, 1], curl: 0.45 }, left: HAND.hangLoose, look: [-0.12, -0.3], head: [0.07, 0, 0.09], follow: 0 },
    { ...LEFT_LEG, hold: 1.1, right: HAND.hangLoose, left: HAND.hangLoose, look: [0, 0], head: [0.02, 0, 0.06], face: { blink: 0.4 } },
  ] },
  { name: "it is late", oneSided: 1, keys: [
    { ...LEFT_LEG, hold: 0.45, watch: 1, left: WRIST_UP, right: HAND.explain, look: [0.05, -0.2], head: [0.05, 0, 0.02], follow: 0.2 },
    { ...LEFT_LEG, hold: 0.8, watch: 1, left: WRIST_UP, right: TAP, look: [0.05, -0.25], head: [0.07, 0, 0.03], follow: 0.2 },
    ...[0, 1].flatMap(() => [
      { ...LEFT_LEG, hold: 0.17, speed: 1.7, watch: 1, left: WRIST_UP, right: move(TAP, [0, -0.022, -0.016]), look: [0, 0], head: [0.03, 0, 0.05] },
      { ...LEFT_LEG, hold: 0.2, speed: 1.6, watch: 1, left: WRIST_UP, right: move(TAP, [0, 0.014, 0.004]), look: [0, 0], head: [0.03, 0, 0.05] },
    ]),
    { ...LEFT_LEG, hold: [2, 2.6], watch: 1, left: WRIST_UP, right: TAP, look: [0, 0], head: [0.03, 0, 0.11], follow: 1, face: { blink: 0.42 } },
    { ...LEFT_LEG, hold: 1.2, left: HAND.hip, right: HAND.hangLoose, look: [0, 0], head: [0.02, 0, 0.08], follow: 1, face: { blink: 0.3 } },
  ] },
  { name: "smoke", keys: [
    { ...LEFT_LEG, hold: 0.9, right: HAND.smokeRest, left: HAND.foldUnder, cigarette: 1 },
    ...[0, 1].flatMap(() => [
      { ...LEFT_LEG, hold: 0.35, right: move(HAND.smokeRest, [0.02, 0.18, 0.06]), left: HAND.foldUnder, cigarette: 1 }, // straight to her mouth the hand crosses her chest, which pushes the arm out and lets it back in
      { ...LEFT_LEG, hold: 1.65, right: HAND.smokeMouth, left: HAND.foldUnder, cigarette: 1, head: [0.03, 0, 0.05], face: { blink: 0.45, ou: 0.12 }, follow: 0.3 },
      { ...LEFT_LEG, hold: 0.55, right: HAND.smokeRest, left: HAND.foldUnder, cigarette: 1, face: { blink: 0.2 }, follow: 0.4 },
      { ...LEFT_LEG, hold: 1.5, right: HAND.smokeRest, left: HAND.foldUnder, cigarette: 1, exhale: 1, head: [-0.06, -0.16, 0.05], look: [-0.25, 0.12], face: { ou: 0.55, blink: 0.35 }, follow: 0.2 },
      { ...LEFT_LEG, hold: [1.4, 2.4], right: HAND.smokeRest, left: HAND.foldUnder, cigarette: 1, look: [0.2, 0.05] },
    ]),
  ] },
  { name: "squat and smoke", keys: [
    { hold: 0.9, speed: 0.85, hips: [0, -0.12, -0.04], spine: [0.2, 0, 0], ...HALF_SQUAT, right: move(HAND.low, [0, 0.04, 0.03]), left: HAND.low, cigarette: 1 },
    { ...SQUAT, ...LOWERING, hold: 1.05, cigarette: 1 },
    { ...SQUAT, hold: 0.6, speed: 0.6, left: move(HAND.hugLeft, [0.15, 0.03, 0.03], { fingers: [0, -0.25, 1], palm: [-0.15, -1, -0.25] }), right: move(HAND.low, [0, 0.13, 0.05]), cigarette: 1 }, // straight over her knee the elbow snaps, and fingers that turn in before the hand is across bend the wrist to 70 degrees
    { ...SQUAT, hold: 1.2, speed: 0.8, left: HAND.hugLeft, right: SMOKE_BESIDE, cigarette: 1, look: [0.15, 0] },
    ...[0, 1].flatMap(() => [
      { ...SQUAT, hold: 2, speed: 0.75, left: HAND.hugLeft, right: SMOKE_LOW, cigarette: 1, face: { blink: 0.5, ou: 0.12 }, head: [0.03, 0, 0.07], follow: 0.2 },
      { ...SQUAT, hold: 0.7, speed: 0.75, left: HAND.hugLeft, right: SMOKE_BESIDE, cigarette: 1, head: [0, 0, 0.03] },
      { ...SQUAT, hold: 2.1, speed: 0.75, left: HAND.hugLeft, right: SMOKE_BESIDE, cigarette: 1, exhale: 1, spine: [0.36, -0.1, 0], shrug: [-0.05, -0.05], head: [-0.14, -0.05, 0.05], look: [0.15, 0.35], face: { ou: 0.55, blink: 0.4 }, follow: 0 },
      { ...SQUAT, hold: [1.8, 3], speed: 0.75, left: HAND.hugLeft, right: move(SMOKE_BESIDE, [0.02, -0.05, 0.02]), cigarette: 1, head: [0.04, 0.05, -0.04], look: [0.25, -0.05], face: { blink: 0.25 } },
    ]),
    { hold: 1.3, speed: 0.72, hips: [0, -0.14, -0.03], spine: [0.22, 0, 0], ...HALF_SQUAT, right: HAND.low, left: HAND.low },
    { hold: 1.1 },
  ] },
];

const LISTEN = { spine: [0.045, 0, 0], look: [0, 0] };
const LISTENING = [
  { name: "tilt", keys: [
    { ...LISTEN, ...LEFT_LEG, spine: [0.045, -0.04, -0.06], hold: [2.4, 3.6], head: [0, 0.05, 0.12] },
    { ...LISTEN, ...LEFT_LEG, spine: [0.045, -0.04, -0.06], hold: 0.35, head: [0.1, 0.05, 0.12] },
    { ...LISTEN, ...LEFT_LEG, spine: [0.045, -0.04, -0.06], hold: [1.5, 2.5], head: [0, 0.05, 0.1] },
  ] },
  { name: "hands together", keys: [
    { ...LISTEN, hold: [2.5, 4], left: HAND.clasp, right: move(HAND.clasp, [0, 0.02, 0.012]), head: [0, -0.04, -0.09] },
    { ...LISTEN, hold: 0.35, left: HAND.clasp, right: move(HAND.clasp, [0, 0.02, 0.012]), head: [0.1, -0.04, -0.09] },
    { ...LISTEN, hold: 0.4, left: HAND.clasp, right: move(HAND.clasp, [0, 0.02, 0.012]), head: [0.01, -0.04, -0.09] },
    { ...LISTEN, hold: 0.35, left: HAND.clasp, right: move(HAND.clasp, [0, 0.02, 0.012]), head: [0.09, -0.04, -0.09] },
  ] },
  { name: "hand on hip", keys: [{ ...LISTEN, ...RIGHT_LEG, spine: [0.04, 0.04, 0.06], hold: [4, 6], right: HAND.hip, head: [0, -0.05, -0.1] }] },
];

const PONDER = { follow: 0.12, holo: "mind" };
const NARROW = { blink: 0.32 }, SHUT = { blink: 0.95 };
const CHIN = { ...PONDER, right: HAND.chin, left: { ...HAND.foldUnder, at: [-0.035, -0.07, 0.15] } };
const FOLDED = { ...PONDER, left: HAND.foldUnder, right: HAND.fold };
// side: the hand she uses. order: what she looks at first. pick: what she takes. doubt: the other one.
function choose() {
  const pick = Math.random() < 0.5 ? 1 : 3, side = pick === 1 ? "right" : "left", doubt = pick === 1 ? 0 : 4;
  const order = [0, 1, 2, 3, 4].map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).slice(0, 3 + Math.round(Math.random())).map(([, n]) => n);
  const other = side === "right" ? "left" : "right", lean = side === "right" ? 1 : -1;
  const see = (view) => ({ holo: "menu", view, look: [[-0.5, 0.08], [-0.48, -0.26], [0, -0.55], [0.48, -0.26], [0.5, 0.08]][view] });
  const finger = (view, back) => move(HAND.poke, view % 4 ? [0.045, -0.02, -0.06 - back] : [0.055, 0.25, -0.07 - back]);
  const chin = { ...PONDER, [side]: HAND.chin, [other]: { ...HAND.foldUnder, at: [-0.035, -0.07, 0.15] } }, point = { ...PONDER, [other]: HAND.hip };
  return [
    { ...PONDER, ...see(2), hold: 1.1, left: HAND.offer, right: HAND.offer, head: [0.02, 0, 0] },
    ...order.map((view, n) => ({ ...chin, ...see(view), ...(n < 2 ? LEFT_LEG : RIGHT_LEG), hold: [0.9, 1.3], head: [0.03, 0, (view - 2) * -0.05], ...(n === order.length - 1 ? { face: NARROW } : {}) })),
    { ...point, ...see(pick), hold: 0.85, [side]: finger(pick, 0.07), head: [0.04, 0, 0.05 * lean] },
    { ...point, ...see(doubt), hold: 0.8, [side]: finger(doubt, 0.07), head: [0.02, 0, -0.07 * lean], face: NARROW },
    { ...point, ...see(pick), hold: 0.75, [side]: finger(pick, 0.06), head: [0.04, 0, 0.04 * lean] },
    { ...point, ...see(pick), hold: 0.3, [side]: finger(pick, 0), head: [0.06, 0, 0.04 * lean], speed: 1.5 },
    { ...point, ...see(pick), pick: 1, hold: 0.45, [side]: finger(pick, 0), head: [0.06, 0, 0.04 * lean] },
    { ...point, ...see(pick), pick: 1, hold: 0.9, [side]: finger(pick, 0.06), head: [0.07, 0, -0.04 * lean] },
    { ...point, ...see(pick), pick: 1, hold: 0.5, [side]: HAND.hangLoose, head: [0.12, 0, 0], speed: 1.2 },
    { ...point, ...see(pick), pick: 1, hold: 0.9, [side]: HAND.hangLoose, head: [0.02, 0, 0.03 * lean] },
    { ...PONDER, hold: 0.9, [side]: HAND.hangLoose, [other]: HAND.hip, look: [0, 0], head: [0, 0, 0.02 * lean] },
  ];
}
const COUNT = { ...HAND.count, at: [0.1, 0.035, 0.205], fingers: [-0.32, 0.92, 0.12], palm: [-0.45, -0.1, -0.9] };
const DUCK = move(HAND.palmUp, [0.03, 0.03, 0.01]);
const PAT = { from: "chest", at: [0.04, 0.128, 0.265], elbow: [0.8, -0.5, 0], fingers: [-1, -0.12, 0.25], palm: [0, -1, 0.05], curl: 0.22, thumb: 0.3 };
const PAGE = { ...HAND.touch, at: [0.06, 0.07, 0.27] };
const EDGE = { ...HAND.pinch, at: [0.18, 0.17, 0.25], fingers: [-0.5, 0.75, 0.3], palm: [-0.8, -0.2, -0.4] };
const THINKING = [
  { name: "go through her notes", later: 1, keys: [
    { ...PONDER, holo: "aroundNotes1", hold: 1, left: PAGE, right: HAND.hip, look: [0, -0.25], head: [0.04, 0, 0] },
    { ...PONDER, holo: "aroundNotes2", ...LEFT_LEG, hold: [1, 1.4], left: move(PAGE, [0.1, 0, -0.03]), right: HAND.hip, look: [0.3, -0.25], head: [0.04, 0, 0.04], face: NARROW },
    { ...PONDER, holo: "aroundNotes3", ...LEFT_LEG, hold: [1, 1.4], left: move(PAGE, [0, -0.15, 0]), right: HAND.hip, look: [0, -0.5], head: [0.1, 0, 0] },
    { ...PONDER, holo: "aroundNotes4", ...RIGHT_LEG, hold: [1, 1.4], left: HAND.hip, right: move(PAGE, [0.1, -0.15, -0.03]), look: [-0.3, -0.5], head: [0.1, 0, -0.04], face: NARROW },
    { ...PONDER, holo: "aroundPair", ...RIGHT_LEG, hold: 0.6, speed: 1.2, left: HAND.hip, right: move(PAGE, [-0.05, -0.07, 0]), look: [-0.1, -0.38] },
    { ...PONDER, holo: "aroundPair", ...RIGHT_LEG, hold: [1.1, 1.6], left: HAND.foldUnder, right: HAND.chin, look: [-0.22, -0.38], head: [0.06, 0, 0.06] },
    { ...PONDER, holo: "aroundPair", ...LEFT_LEG, hold: [1.1, 1.6], left: HAND.foldUnder, right: HAND.chin, look: [0.22, -0.38], head: [0.06, 0, -0.06], face: NARROW },
  ] },
  { name: "hands on her hips", keys: [
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: 0.7, left: HAND.hip, right: HAND.hip, look: [0, 0.1] },
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: [2.2, 3], left: HAND.hip, right: HAND.hip, spine: [-0.07, -0.06, -0.105], shrug: [0.03, 0.03], look: [-0.25, 0.45], head: [-0.05, 0, 0.08] },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: [1.6, 2.4], left: HAND.hip, right: HAND.hip, spine: [0.08, 0.06, 0.105], look: [-0.1, -0.45], head: [0.12, 0, -0.06], face: SHUT, exhale: 1 },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: [1.6, 2.2], left: HAND.hip, right: HAND.chin, look: [-0.35, 0.3], head: [-0.02, 0, -0.1], face: NARROW },
  ] },
  { name: "a closer look", later: 1, keys: [
    { ...PONDER, ...RIGHT_LEG, hold: 0.6, speed: 1.15, left: { ...HAND.pinch, at: [0.2, 0.27, 0.27] }, right: HAND.hip, look: [0.35, 0.1] },
    { ...PONDER, ...RIGHT_LEG, holo: "mindTerm", hold: 0.8, left: EDGE, right: HAND.hip, look: [0.22, 0.02], head: [0, 0, -0.03] },
    { ...PONDER, ...RIGHT_LEG, holo: "mindTerm", hold: [1.6, 2.2], left: HAND.chin, right: HAND.foldUnder, look: [0.24, 0], head: [0.02, 0, 0.07], face: NARROW },
    { ...PONDER, ...LEFT_LEG, hold: 0.7, right: { ...HAND.pinch, at: [0.2, 0.25, 0.26] }, left: HAND.hip, look: [-0.4, 0.05] },
    { ...PONDER, ...LEFT_LEG, holo: "mindMemo", hold: [1.6, 2.2], right: EDGE, left: HAND.hip, look: [-0.22, 0], head: [0.02, 0, 0.05], face: NARROW },
    { ...PONDER, ...LEFT_LEG, hold: 0.9, right: HAND.hangLoose, left: HAND.hip, look: [-0.25, 0.1], head: [0, 0, -0.042] },
  ] },
  { name: "chin", keys: [
    { ...CHIN, ...LEFT_LEG, hold: [2.2, 3.4], look: [-0.45, 0.42], head: [-0.02, 0, 0.14] },
    { ...CHIN, ...LEFT_LEG, hold: [1.6, 2.4], look: [-0.1, -0.3], head: [0.07, 0, 0.06], face: NARROW },
    { ...CHIN, ...RIGHT_LEG, hold: [2, 3], look: [0.42, 0.38], head: [-0.02, 0, -0.13] },
    { ...CHIN, ...RIGHT_LEG, hold: [1.2, 1.8], look: [0.1, -0.1], head: [0.09, 0, -0.06], face: SHUT },
  ] },
  { name: "arms folded", keys: [
    { ...PONDER, hold: 0.5, left: HAND.low, right: HAND.low },
    { ...FOLDED, ...LEFT_LEG, hold: [1.8, 2.8], look: [0.05, -0.34], head: [0.11, 0, 0.07], face: SHUT },
    { ...FOLDED, ...LEFT_LEG, hold: [1.8, 2.8], look: [-0.42, 0.4], head: [-0.04, 0, 0.14] },
    { ...FOLDED, ...RIGHT_LEG, hold: [1.6, 2.6], look: [0.38, 0.15], head: [0.02, 0, -0.12], face: NARROW },
  ] },
  { name: "an idea", keys: [
    { ...PONDER, ...LEFT_LEG, holo: "mindB", hold: [1.8, 2.6], right: HAND.temple, left: HAND.back, look: [-0.3, -0.25], head: [0.06, 0, 0.1], face: NARROW },
    { ...PONDER, ...LEFT_LEG, holo: "mindB", hold: 1.1, right: HAND.count, left: HAND.hip, look: [-0.1, 0.4], head: [-0.05, 0, 0.04], face: { surprised: 0.25, oh: 0.2 }, speed: 1.25 },
    { ...PONDER, ...LEFT_LEG, holo: "mindB", hold: 0.8, right: move(HAND.count, [0.02, -0.03, 0]), left: HAND.hip, look: [0.15, 0.1], head: [0, 0, -0.1] },
    { ...CHIN, ...RIGHT_LEG, holo: "mindB", hold: [1.6, 2.4], look: [0.3, -0.2], head: [0.06, 0, -0.12], face: NARROW },
  ] },
  { name: "choose a plan", get keys() { return choose(); } },
  { name: "cube", keys: [
    { ...PONDER, ...LEFT_LEG, cube: "palm", hold: [2, 3], right: HAND.palmUp, left: HAND.hangLoose, look: [-0.18, -0.2], head: [0.07, 0, 0.12] },
    { ...PONDER, ...LEFT_LEG, cube: "palm", hold: [1.4, 2.2], right: move(HAND.palmUp, [0, 0.015, 0]), left: HAND.hangLoose, look: [0.35, 0.4], head: [-0.02, 0, -0.08] },
    { ...PONDER, ...RIGHT_LEG, cube: "palm", hold: [1.6, 2.2], right: move(HAND.palmUp, [0.01, 0.1, 0.02]), left: HAND.hip, look: [-0.2, 0.08], head: [0, 0, 0.1], face: NARROW },
    { ...PONDER, ...RIGHT_LEG, cube: "palm", hold: 1.1, right: HAND.palmUp, left: HAND.hip, look: [-0.15, -0.15], head: [0.05, 0, 0.04], face: { surprised: 0.25 } },
  ] },
  { name: "hands behind", keys: [
    { ...PONDER, holo: "mindC", hold: 0.5, left: HAND.aside, right: HAND.aside },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: [2.2, 3.2], left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), look: [0.35, -0.2], head: [-0.05, 0, -0.12] },
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: [1.8, 2.6], left: HAND.back, right: move(HAND.back, [0, 0.03, -0.01]), look: [-0.25, -0.3], head: [0.07, 0, 0.1], face: NARROW },
    { ...PONDER, holo: "mindC", hold: 0.45, left: HAND.aside, right: HAND.aside },
  ] },
  { name: "rub her forehead", keys: [
    { ...PONDER, ...RIGHT_LEG, hold: 1.1, speed: 0.8, right: HAND.browIn, left: HAND.hangLoose, look: [0, -0.2], head: [0.09, 0, 0.03], face: { blink: 0.5 } },
    { ...PONDER, ...RIGHT_LEG, hold: 1.1, speed: 0.6, right: HAND.browOut, left: HAND.hangLoose, look: [0, -0.2], head: [0.1, 0.05, 0.07], spine: [0.05, 0.03, 0.08], face: SHUT },
    { ...PONDER, ...RIGHT_LEG, hold: 0.9, speed: 0.75, right: HAND.browIn, left: HAND.hangLoose, look: [0, -0.2], head: [0.13, 0, 0.05], face: SHUT },
    ...[0, 1].flatMap(() => [
      { ...PONDER, ...RIGHT_LEG, hold: 0.7, speed: 0.7, right: move(HAND.browIn, [0, 0.003, 0.008]), left: HAND.hangLoose, look: [0, -0.2], head: [0.2, 0, 0.07], spine: [0.1, 0.05, 0.1], face: SHUT },
      { ...PONDER, ...RIGHT_LEG, hold: 0.55, speed: 0.7, right: HAND.browIn, left: HAND.hangLoose, look: [0, -0.2], head: [0.15, 0, 0.06], spine: [0.08, 0.05, 0.1], face: SHUT },
    ]),
    { ...PONDER, ...LEFT_LEG, hold: [1.4, 2], right: HAND.chin, left: HAND.foldUnder, look: [-0.3, 0.3], head: [-0.03, 0, 0.08] },
  ] },
  { name: "count on her fingers", keys: [
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: 1, right: { ...COUNT, curl: [0.8, 0.85, 0.9, 0.9] }, left: HAND.back, look: [-0.2, -0.25], head: [0.04, 0, 0.08] },
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: [0.9, 1.3], right: { ...COUNT, curl: [0.02, 0.85, 0.9, 0.9] }, left: HAND.back, look: [-0.25, -0.2], head: [0.02, 0, 0.1], murmur: 1 },
    { ...PONDER, ...LEFT_LEG, holo: "mindC", hold: [0.9, 1.3], right: { ...COUNT, curl: [0.02, 0.02, 0.9, 0.9] }, left: HAND.back, look: [0.2, 0.3], head: [-0.02, 0, -0.03], murmur: 1 },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: [0.9, 1.3], right: { ...COUNT, curl: [0.02, 0.02, 0.05, 0.9] }, left: HAND.back, look: [-0.3, -0.2], head: [0.03, 0, 0.08], murmur: 1 },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: 1.2, right: { ...move(COUNT, [0.02, -0.01, 0.02]), curl: 0.05, thumb: 0.1 }, left: HAND.back, look: [-0.2, -0.25], head: [0.05, 0, 0.12], face: NARROW },
    { ...PONDER, ...RIGHT_LEG, holo: "mindC", hold: 1.1, right: { ...COUNT, curl: 0.95, thumb: 0.9 }, left: HAND.hip, look: [0.1, 0.1], head: [0, 0, -0.06] },
  ] },
  { name: "play with her hair", keys: [
    { ...PONDER, holo: "mindLeft", ...RIGHT_LEG, hold: 0.8, left: HAND.strand, right: HAND.hangLoose, look: [-0.2, -0.05], head: [0.04, 0, -0.04] },
    { ...PONDER, holo: "mindLeft", ...RIGHT_LEG, hold: [3, 4.2], left: FIDDLE, right: HAND.hangLoose, look: [-0.35, 0.25], head: [-0.01, 0, 0.084] },
    { ...PONDER, holo: "mindLeft", ...RIGHT_LEG, hold: [2.2, 3.4], left: FIDDLE, right: HAND.hangLoose, look: [0.3, -0.3], head: [0.08, 0, -0.05], face: NARROW },
    { ...PONDER, holo: "mindLeft", ...LEFT_LEG, hold: [1.8, 2.8], left: FIDDLE, right: HAND.hip, look: [-0.4, 0.05], head: [0.02, 0, 0.035] },
    { ...PONDER, holo: "mindLeft", ...LEFT_LEG, hold: 1, left: HAND.hangLoose, right: HAND.hip, look: [0, 0], head: [0, 0, 0.015] },
  ] },
  { name: "bite her nails", keys: [
    { ...PONDER, ...RIGHT_LEG, hold: 0.9, right: HAND.nibble, left: HAND.hangLoose, look: [-0.25, -0.15], head: [0.05, 0, 0.04], face: { oh: 0.12 } },
    ...[-0.32, 0.3].flatMap((side) => [
      ...[0, 1, 2].flatMap(() => [
        { ...PONDER, ...RIGHT_LEG, hold: 0.17, speed: 1.3, right: HAND.nibble, left: HAND.hangLoose, look: [side, -0.1], head: [0.055, 0, 0.04], face: { ih: 0.3 } },
        { ...PONDER, ...RIGHT_LEG, hold: 0.19, speed: 1.3, right: HAND.nibble, left: HAND.hangLoose, look: [side, -0.1], head: [0.05, 0, 0.04], face: { oh: 0.16 } },
      ]),
      { ...PONDER, ...RIGHT_LEG, hold: [0.9, 1.4], right: HAND.nibble, left: HAND.hangLoose, look: [side, 0.1], head: [0.03, 0, side > 0 ? 0.02 : 0.07], face: { oh: 0.1 } },
    ]),
    { ...PONDER, ...LEFT_LEG, hold: 1.3, right: { ...HAND.count, at: [0.06, 0.03, 0.22], palm: [0, 0, 1], curl: 0.4 }, left: HAND.hangLoose, look: [-0.1, -0.28], head: [0.08, 0, 0.06] },
    { ...PONDER, ...LEFT_LEG, hold: 1, right: HAND.hangLoose, left: HAND.hip, look: [0.1, 0.05], head: [0.02, 0, -0.04] },
  ] },
  { name: "explain it to a duck", keys: [
    { ...PONDER, ...RIGHT_LEG, duck: "left", hold: 1.3, left: DUCK, right: HAND.hangLoose, look: [0.35, -0.22], head: [0.06, 0, -0.04] },
    { ...PONDER, ...RIGHT_LEG, duck: "left", hold: [1.2, 1.7], left: DUCK, right: HAND.explain, look: [0.38, -0.2], head: [0.05, 0, 0.07], murmur: 1 },
    { ...PONDER, ...RIGHT_LEG, duck: "left", hold: [1, 1.4], left: DUCK, right: HAND.offer, look: [0.3, -0.1], head: [0, 0, 0.01], murmur: 1, face: { surprised: 0.25 } },
    { ...PONDER, ...RIGHT_LEG, duck: "left", hold: [1.2, 1.7], left: DUCK, right: HAND.point, look: [0.38, -0.2], head: [0.06, 0, 0.07], murmur: 1, face: NARROW },
    { ...PONDER, ...LEFT_LEG, duck: "left", hold: 1.7, left: move(DUCK, [-0.01, 0.07, 0]), right: HAND.chin, look: [0.32, -0.02], head: [0.03, 0, -0.07] },
    { ...PONDER, ...LEFT_LEG, duck: "left", hold: 1.5, left: DUCK, right: HAND.count, look: [0.1, 0.35], head: [-0.05, 0, -0.035], face: { surprised: 0.25, oh: 0.2 }, speed: 1.2 },
    { ...PONDER, ...LEFT_LEG, duck: "left", hold: 0.7, left: move(DUCK, [0, -0.03, 0]), right: move(PAT, [0, 0.05, 0]), look: [0.36, -0.15], head: [0.04, 0, -0.04] },
    { ...PONDER, ...LEFT_LEG, duck: "left", hold: 1.5, left: move(DUCK, [0, -0.03, 0]), right: { ...PAT, path: [0.004, 0.011, 9] }, look: [0.38, -0.2], head: [0.05, 0, 0.07] },
    { ...PONDER, ...LEFT_LEG, duck: "left", hold: 0.5, left: move(DUCK, [0, -0.03, 0]), right: move(PAT, [0.06, 0.05, -0.02]), look: [0.3, -0.15], head: [0.03, 0, -0.03] },
  ] },
  { name: "twirl a pen", keys: [
    { ...PONDER, ...LEFT_LEG, pen: "right", holo: "mindB", hold: 0.9, right: HAND.pen, left: HAND.hip, look: [-0.2, -0.1], head: [0.04, 0, 0.03] },
    { ...PONDER, ...LEFT_LEG, pen: "right", twirl: 1, holo: "mindB", hold: [2.6, 3.6], right: HAND.pen, left: HAND.hip, look: [-0.05, -0.2], head: [-0.03, 0, 0.042] },
    { ...PONDER, ...RIGHT_LEG, pen: "right", holo: "mindB", hold: [1.3, 1.9], right: { ...HAND.chin, at: [0.055, -0.118, 0.135], curl: HAND.pen.curl, thumb: 0.5 }, left: HAND.hip, look: [0.35, -0.1], head: [0.05, 0, -0.04], face: NARROW },
    { ...PONDER, ...RIGHT_LEG, pen: "right", twirl: 1, holo: "mindB", hold: [2.4, 3.2], right: move(HAND.pen, [0.02, 0.03, 0]), left: HAND.hip, look: [-0.3, 0.05], head: [0.02, 0, -0.063] },
    { ...PONDER, ...RIGHT_LEG, pen: "right", holo: "mindB", hold: 1.1, right: move(HAND.pen, [0.03, 0.1, 0.02]), left: HAND.hip, look: [-0.1, 0.25], head: [-0.05, 0, 0.015], face: { surprised: 0.25, oh: 0.15 }, speed: 1.2 },
  ] },
  { name: "crouch and think", keys: [
    { ...PONDER, hold: 0.9, speed: 0.85, hips: [0, -0.12, -0.04], spine: [0.2, 0, 0], ...HALF_SQUAT, right: HAND.low, left: HAND.low },
    { ...PONDER, ...SQUAT, ...LOWERING, hold: 1.05 },
    { ...PONDER, ...SQUAT, hold: 0.65, speed: 0.8, left: HAND.chinRest, right: move(HAND.hug, [0.05, 0.1, 0.05]), head: [0.02, 0, -0.04] },
    { ...PONDER, ...SQUAT, hold: [2, 3], left: HAND.chinRest, right: HAND.hug, head: [0, 0, -0.14], look: [0.3, 0.2] },
    { ...PONDER, ...SQUAT, hold: [1.8, 2.6], left: HAND.chinRest, right: HAND.hug, head: [0.03, 0, -0.1], look: [-0.3, -0.1], face: SHUT },
    { ...PONDER, ...SQUAT, hold: 1.4, left: HAND.chinRest, right: HAND.hug, head: [-0.06, 0, -0.12], look: [0.15, 0.4], face: { surprised: 0.25, oh: 0.15 } },
    { ...PONDER, hold: 1.2, speed: 0.75, hips: [0, -0.14, -0.03], spine: [0.22, 0, 0], ...HALF_SQUAT, right: HAND.low, left: HAND.low },
  ] },
  { name: "scratch", keys: [
    { ...PONDER, ...RIGHT_LEG, holo: "mindB", hold: 0.9, right: HAND.nape, left: HAND.hip, look: [0.3, -0.2], head: [0.1, 0, -0.16], face: NARROW },
    { ...PONDER, ...RIGHT_LEG, holo: "mindB", hold: [1.6, 2.4], right: move(HAND.nape, [0.01, 0.015, 0.01]), left: HAND.hip, look: [-0.4, 0.38], head: [0, 0, -0.12] },
    { ...CHIN, holo: "mindB", hold: [1.6, 2.6], look: [0.1, -0.3], head: [0.06, 0, 0.08], face: NARROW },
  ] },
];

const JACK = { follow: 0.1, sway: 0.8 };
const SLACK = { from: "hips", at: [0.15, -0.05, 0.03], rests: 1, elbow: [0.3, 0, -1], fingers: [0, -1, 0.05], palm: [-1, 0, -0.1], curl: 0.5 };
const HOOKED = { ...JACK, plug: "out", deep: 1, sway: 0.15, follow: 0, hips: [0, -0.02, 0.012], spine: [0.05, 0, 0], shrug: [-0.22, -0.22], head: [0.27, 0, 0], left: SLACK, right: SLACK, face: { blink: 1 } };
const SPENT = { ...JACK, plug: "out", sweat: 1, follow: 0, sway: 0.5 };
const DANGLE = { from: "hips", at: [0.19, -0.03, 0.06], elbow: [0.4, 0, -1], fingers: [0, -1, 0.15], palm: [-0.8, 0, -0.4], curl: 0.42 };
const DOUBLED = { hips: [0, -0.07, -0.07], spine: [0.32, 0, 0.03], shrug: [0.04, 0.04], head: [0.24, 0, 0.05], look: [0, -0.4], left: DANGLE, right: DANGLE };
const BREATH_IN = { ...SPENT, ...DOUBLED, speed: 0.6, hips: [0, -0.055, -0.06], look: [0, -0.2], face: { blink: 0.8, aa: 0.3 } };
const BREATH_OUT = { ...SPENT, ...DOUBLED, speed: 0.5, exhale: 1, spine: [0.35, 0, 0.03], shrug: [0, 0], head: [0.3, 0, 0.05], face: { blink: 0.85, oh: 0.45 } };
const PANT = [{ ...BREATH_IN, hold: 1.2, spine: [0.13, 0, 0.03], shrug: [0.07, 0.07], head: [0.02, 0, 0.05] }, { ...BREATH_OUT, hold: 1.4 }];
const SOUL = { float: 1, size: 0.67, sway: 0.6, follow: 0, hips: [0, 0, 0], turn: [0.08, 0, 0], spine: [0, 0, 0], shrug: [0, 0], head: [0, 0, 0], look: [0, 0], face: {}, leftFoot: [0.05, -0.03, -0.08, 0, 0, 0.1], rightFoot: [0.2, -0.03, -0.16, 0, 0, 0.12] };
const LEAVES = [
  { hold: 0.85, ghost: { ...SOUL, at: [0.03, 0.34, -0.28], size: 0.92, level: 0.85, fly: 0.6, speed: 0.9, left: HAND.hangLoose, right: HAND.hangLoose, shrug: [0.05, 0.05], head: [0.12, 0, 0.03], face: { blink: 1 } } },
  { hold: 1.4, ghost: { ...SOUL, at: [0.25, 0.36, -0.4], fly: 0.6, speed: 0.9, left: HAND.low, right: move(HAND.touch, [0, -0.04, 0]), spine: [0.06, -0.1, 0], look: [0.4, -0.05], head: [0.04, 0, -0.05], face: { blink: 0.3 } } },
];
const TEAM = { ...JACK, holo: "team", left: HAND.type, right: HAND.type, look: [0, -0.22], head: [0.05, 0, 0] };
const TYPES = { ...SOUL, left: HAND.type, right: HAND.type, look: [0, -0.3], head: [0.05, 0, 0.04] };
const HERS = move(HAND.touch, [-0.07, -0.07, 0]);
const ACROSS = { ...SOUL, left: HAND.low, right: HAND.low, spine: [0.08, 0, 0], fly: 0.6 };
const DOUBLE = [
  { ...TEAM, ...LEAVES[0], left: HAND.low, right: HAND.low, spine: [-0.03, 0, 0], shrug: [0.05, 0.05], head: [0.04, 0, 0.02], look: [0, 0], face: { blink: 0.95 } },
  { ...TEAM, ...LEAVES[1], exhale: 1, left: HAND.low, right: HERS, look: [0.4, 0.1], head: [0, 0, -0.05] },
  { ...TEAM, hold: [2, 2.8], left: HAND.low, right: HERS, look: [0, -0.2], head: [0.04, 0, 0.04], ghost: { ...TYPES, at: [0.25, 0.33, -0.4] } },
  { ...TEAM, hold: 1.1, ghost: { ...ACROSS, at: [-0.24, 0.56, -0.4], look: [-0.5, 0.3] } },
  { ...TEAM, ...RIGHT_LEG, hold: [2, 2.8], left: HERS, right: HAND.hip, look: [0, -0.2], head: [0.04, 0, -0.04], ghost: { ...TYPES, at: [-0.24, 0.54, -0.4], head: [0.05, 0, -0.04] } },
  { ...TEAM, ...RIGHT_LEG, hold: 0.9, left: HAND.foldUnder, right: HAND.chin, look: [-0.42, 0.25], head: [-0.02, 0, 0.06], ghost: { ...ACROSS, at: [-0.27, 0.2, -0.4], look: [0, -0.5] } },
  { ...TEAM, ...RIGHT_LEG, hold: [1.8, 2.4], left: HAND.foldUnder, right: HAND.chin, look: [-0.4, -0.2], head: [0.04, 0, 0.06], ghost: { ...TYPES, at: [-0.27, 0.19, -0.4], head: [0.05, 0, -0.04] } },
  { ...TEAM, hold: 1.2, ghost: { ...ACROSS, at: [0.24, 0.56, -0.4], look: [0.5, 0.3] } },
  { ...TEAM, ...LEFT_LEG, hold: [2, 2.8], left: HAND.low, right: move(HERS, [0.03, 0.04, 0]), look: [0.05, -0.15], ghost: { ...TYPES, at: [0.24, 0.55, -0.4] } },
  { ...TEAM, hold: 1.2, left: HAND.low, right: HAND.offerIn, look: [0, 0.05], ghost: { ...SOUL, at: [0, 0.03, -0.12], size: 1, level: 0.7, left: HAND.hangLoose, right: HAND.hangLoose, fly: 0.6, face: { blink: 1 } } },
];
// Her small copies for subagents, behind her and turned a little inwards. Each has its own place, size and work, and its screen of LAYOUTS.crew before its hands.
const POSTS = [
  { at: [-0.25, 1.32, -0.4], size: 0.27, yaw: 0.21, turn: [0.16, 0, 0] },
  { at: [0.27, 1.05, -0.36], size: 0.38, yaw: -0.23, turn: [0.02, 0, -0.05], leftFoot: [0.18, -0.02, -0.12, 0.1, 0, 0.12], rightFoot: [0.04, -0.03, 0.03, 0, 0, 0.1] },
  { at: [-0.29, 0.55, -0.38], size: 0.33, yaw: 0.24, turn: [0.12, 0, 0.04], leftFoot: [0.12, -0.02, 0.06, 0, 0, 0.1], rightFoot: [0.06, -0.03, -0.12, 0.1, 0, 0.12] },
  { at: [0.28, 0.6, -0.42], size: 0.28, yaw: -0.23, turn: [0.08, 0, 0.1], leftFoot: [0.1, 0, 0.1, 0, 0, 0.1], rightFoot: [0.13, -0.02, -0.15, 0.2, 0, 0.15] },
];
const TAPS = { left: HAND.type, right: move(HAND.touch, [-0.02, 0.03, 0.02]), look: [0.1, 0.05], head: [0.02, 0, -0.04] };
const APART = move(HAND.touch, [0.06, 0.15, 0]), CLOSE = move(HAND.pinch, [-0.03, 0.15, 0.01]);
// What each does at its screen: types, types from a page, pulls a drawing apart and notes what it saw, swipes and types.
const ACTS = [
  [TYPES, TYPES, TAPS, { ...TYPES, head: [0.08, 0, -0.03], spine: [0.05, 0, 0] }],
  [{ ...TYPES, look: [0, -0.05], head: [0.02, 0, 0.03] }, TYPES, { ...TYPES, look: [0.1, -0.1], head: [0.03, 0, -0.04] }, TAPS],
  [{ left: CLOSE, right: CLOSE, look: [0, 0], head: [0.04, 0, 0] }, { left: APART, right: APART, look: [0, 0.05], head: [0.02, 0, 0.03], speed: 0.8 }, { left: HAND.low, right: { ...HAND.poke, at: [0.1, 0.16, 0.25] }, look: [-0.1, 0], head: [0.04, 0, -0.04] }, { left: HAND.type, right: HAND.type, look: [0, -0.25], head: [0.07, 0, 0] }],
  [{ left: HAND.low, right: move(HAND.touch, [0.02, 0.1, -0.03]), look: [-0.2, 0] }, { left: HAND.low, right: move(HAND.touch, [-0.07, 0.11, -0.02]), look: [0.15, 0], spine: [0, 0.03, -0.06], speed: 1.2 }, { left: HAND.type, right: HAND.type, look: [0, -0.25], head: [0.06, 0, 0] }],
];
// step: one for all, or one for each. out: how many have left, one after the other.
const copies = (step, out = 4) => POSTS.map((post, i) => i < out && { ...SOUL, ...ACTS[i][((step[i] ?? step) + i) % ACTS[i].length], ...post, fly: [0.62, 0.5, 0.56, 0.46][i] });
const CREW = { ...JACK, holo: "crew", send: 2 };
const TOSS = [move(HAND.offer, [0.06, 0.1, 0.02]), move(HAND.offer, [0.02, 0.02, 0])];
const WIND = { ...HAND.whipUp, at: [0.3, 0.34, 0.11], elbow: [1, -0.25, 0.2] };
const LASH = { ...JACK, holo: "wall", wire: 1, sway: 0.4 }, WHIP = { ...HAND.whipDown, at: [0.03, -0.01, 0.33], elbow: [1, 0, 0.3] };
const BUILD = { ...JACK, holo: "edit", cube: "build" }, CLOSED = { curl: [0.5, 0.55, 0.75, 0.82], thumb: 0.95 };
const HOLD = move(HAND.palmUp, [-0.03, -0.03, 0.03]); // the cube is built over this palm, see cube.js
const PUT = { ...HAND.pinch, at: [0.015, -0.044, 0.213] }; // her other hand, its fingertips in the cube
const FLICK = { from: "chest", at: [0.036, -0.024, 0.243], elbow: [0.5, -1, -0.3], fingers: [-0.7, 0.1, 0.7], palm: [0.1, -1, 0.1], curl: [0.95, 0.8, 0.88, 0.9], thumb: 0.95 }; // its first finger bent behind the thumb, at one corner of the cube
const PIECES = [[[0.22, 0.02, 0.25], 0.35], [[0.25, -0.04, 0.22], 0.4], [[0.2, 0.08, 0.27], 0.3], [[0.24, 0.06, 0.2], 0.4], [[0.21, -0.06, 0.27], 0.3], [[0.25, 0, 0.25], 0.4]]; // where that hand goes for each batch of pieces, how far she looks aside
const POINTS = (at) => [0.3, at[1] > 0.03 ? 0.3 : -0.1, 0.85]; // where its fingers point there
// For cube.js, from her chest as a hand's "at": where each batch of loose pieces waits, at those fingertips.
export const LOOSE = PIECES.map(([at]) => at.map((v, i) => v + (0.08 * POINTS(at)[i]) / Math.hypot(...POINTS(at))));
const OVERARM = { from: "chest", at: [0.18, 0.185, 0.085], elbow: [0.5, -1, 0.55], fingers: [0.05, 0.8, -0.55], palm: [-0.12, -0.55, -0.8], curl: 0.14, thumb: 0.2 };
const SHEET = { from: "chest", at: [0.1, 0.0, 0.225], elbow: [0.6, -1, -0.2], fingers: [-0.3, 0.6, 0.8], palm: [-1, 0, 0.1], curl: 0.3 };
const NEAR = { ...HAND.trace, at: [0.148, 0.25, 0.176] }, LEAF = { ...HAND.trace, at: [0.167, 0.23, 0.2] }, ROW = (up) => ({ ...HAND.trace, at: [0.166, up, 0.238] }), SPOT = (out, up) => ({ ...HAND.trace, at: [0.148 + 0.79 * out, up, 0.176 - 0.62 * out] }); // a finger on the screen pulled near, on the page, on a row of both, on a place of the screen pulled near
const PULL_NEAR = [
  { ...JACK, holo: "desk", hold: [1.2, 1.8], left: HAND.type, right: HAND.type, look: [0.28, 0.02], head: [0.03, 0, -0.04], spine: [0.03, 0.05, 0] },
  { ...JACK, holo: "desk", hold: 0.45, speed: 1.3, left: { ...HAND.touch, at: [0.18, 0.09, 0.22], curl: 0.1 }, right: HAND.type, look: [0.4, 0.08], head: [0, 0, -0.05], spine: [0.02, 0.09, 0] },
  { ...JACK, ...LEFT_LEG, holo: "deskStudy", hold: 0.8, speed: 0.9, left: { ...HAND.touch, at: [0.15, 0.08, 0.17], curl: 0.5 }, right: HAND.low, look: [0.3, 0.1], head: [0.02, 0, -0.04] },
];
const PUT_BACK = [
  { ...JACK, holo: "desk", hold: 0.6, speed: 1.2, left: { ...HAND.touch, at: [0.18, 0.09, 0.22], curl: 0.1 }, right: HAND.type, look: [0.35, 0.05], head: [0.02, 0, -0.03] },
  { ...JACK, holo: "desk", hold: [1.2, 1.8], left: HAND.type, right: HAND.type, look: [-0.1, -0.15], head: [0.05, 0, 0.02] },
];
const NEARER = { ...JACK, ...LEFT_LEG, holo: "deskStudy", right: HAND.chin, spine: [0.05, -0.03, -0.1], face: NARROW };
const WORKING = [
  { name: "type", keys: [
    { ...JACK, holo: "desk", hold: [1.8, 2.8], left: HAND.type, right: HAND.type, look: [-0.22, -0.12], head: [0.05, 0, 0.03], spine: [0.03, 0, 0] },
    { ...JACK, holo: "desk", hold: [1.2, 2], left: HAND.type, right: move(HAND.type, [0, 0.03, 0.01]), look: [0.25, 0.04], head: [0.02, 0, -0.04], spine: [0.03, 0.05, 0] },
    { ...JACK, holo: "desk", hold: 0.6, left: HAND.type, right: move(HAND.touch, [-0.02, 0.03, 0.02]), look: [-0.25, 0.08], head: [0.02, 0, 0.04] },
    { ...JACK, holo: "desk", hold: [1.6, 2.6], left: HAND.type, right: HAND.type, look: [0.05, -0.2], head: [0.07, 0, 0], spine: [0.05, 0, 0] },
  ] },
  { name: "look it over", keys: [
    { ...JACK, ...LEFT_LEG, holo: "deskLog", hold: [1.3, 1.8], left: HAND.foldUnder, right: HAND.chin, look: [0.3, 0.1], head: [0.02, 0, -0.07], face: NARROW },
    { ...JACK, ...RIGHT_LEG, holo: "deskMatrix", hold: [1.3, 1.8], left: HAND.hip, right: move(HAND.touch, [0.03, 0.06, 0]), look: [-0.3, 0.1], head: [0.02, 0, 0.06] },
    { ...JACK, holo: "desk", hold: 0.7, left: HAND.type, right: HAND.type, look: [0, -0.2], head: [0.05, 0, 0] },
  ] },
  { name: "study one", lines: "log", keys: [
    ...PULL_NEAR,
    { ...NEARER, hold: 0.7, left: NEAR, look: [0.32, 0.16], head: [0.03, 0, -0.06] },
    { ...NEARER, hold: 2.2, speed: 0.38, left: move(NEAR, [0.005, -0.18, 0.005]), look: [0.32, -0.1], head: [0.07, 0, -0.06], spine: [0.07, -0.03, -0.1] },
    { ...NEARER, hold: [0.9, 1.4], left: move(NEAR, [0, -0.09, 0]), look: [0.32, 0], head: [0.05, 0, -0.1], spine: [0.06, -0.03, -0.1] },
    ...PUT_BACK,
  ] },
  { name: "study a drawing", drawing: "log", keys: [
    ...PULL_NEAR,
    { ...NEARER, hold: 0.9, left: SPOT(-0.065, 0.3), look: [0.24, 0.18], head: [0.02, 0, -0.04] },
    { ...NEARER, hold: 1, speed: 0.75, left: SPOT(0.005, 0.17), look: [0.32, 0], head: [0.06, 0, -0.07], spine: [0.07, -0.03, -0.1] },
    { ...NEARER, hold: 1, speed: 0.75, left: SPOT(0.07, 0.27), look: [0.4, 0.14], head: [0.03, 0, -0.1] },
    { ...NEARER, hold: [0.9, 1.4], left: HAND.low, look: [0.32, 0.08], head: [0.04, 0, -0.1], spine: [0.06, -0.03, -0.1] },
    ...PUT_BACK,
  ] },
  { name: "swipe", keys: [
    { ...JACK, ...LEFT_LEG, holo: "wall", hold: 0.8, right: move(HAND.touch, [0.02, -0.02, -0.03]), left: HAND.low, look: [-0.35, 0.08] },
    { ...JACK, ...LEFT_LEG, holo: "wall", slide: 1, hold: 0.9, right: move(HAND.touch, [-0.07, -0.01, -0.02]), left: HAND.low, look: [0.25, 0.08], spine: [0, 0.03, -0.06], speed: 1.1 },
    { ...JACK, ...LEFT_LEG, holo: "wall", hold: [1.2, 2], right: move(HAND.touch, [0, -0.03, 0], { curl: [0.02, 0.7, 0.8, 0.85] }), left: HAND.low, look: [-0.1, 0.02] },
    { ...JACK, ...RIGHT_LEG, holo: "wall", hold: 0.8, left: move(HAND.touch, [0.02, -0.02, -0.03]), right: HAND.low, look: [0.35, 0.08] },
    { ...JACK, ...RIGHT_LEG, holo: "wall", slide: -1, hold: 0.9, left: move(HAND.touch, [-0.07, -0.01, -0.02]), right: HAND.low, look: [-0.25, 0.08], spine: [0, -0.03, 0.06], speed: 1.1 },
  ] },
  { name: "expand", keys: [
    { ...JACK, holo: "small", hold: 0.9, left: { ...HAND.touch, at: [0.035, 0.03, 0.225], curl: 0.45 }, right: { ...HAND.touch, at: [0.035, 0.03, 0.225], curl: 0.45 }, look: [0, -0.1], head: [0.04, 0, 0] },
    { ...JACK, holo: "wide", hold: 1.1, left: { ...HAND.touch, at: [0.15, 0.04, 0.2], curl: 0.08 }, right: { ...HAND.touch, at: [0.15, 0.04, 0.2], curl: 0.08 }, look: [0, 0.05], spine: [-0.03, 0, 0], speed: 0.95 },
    { ...JACK, holo: "wide", hold: [1.4, 2.4], left: HAND.touch, right: move(HAND.touch, [0.02, -0.05, 0]), look: [-0.3, 0.06], head: [0.01, 0, 0.05] },
    { ...JACK, holo: "wide", hold: [1.2, 2], left: move(HAND.touch, [0.01, 0.03, 0]), right: move(HAND.touch, [0.02, -0.06, 0]), look: [0.3, 0], head: [0.03, 0, -0.05] },
  ] },
  { name: "jacked in", keys: [
    { ...JACK, ...LEFT_LEG, holo: "orbit", hold: [2, 3], right: HAND.port, left: HAND.low, look: [0.1, -0.1], head: [0.03, 0.06, 0.12], face: { blink: 0.3 } },
    { ...JACK, ...LEFT_LEG, holo: "orbit", hold: [1.6, 2.6], right: HAND.port, left: { ...HAND.offer, work: 0.6 }, look: [0.35, 0.05], head: [0, 0, 0.1] },
    { ...JACK, ...LEFT_LEG, holo: "orbit", hold: [1.6, 2.6], right: HAND.port, left: move(HAND.touch, [0.02, -0.03, 0]), look: [-0.2, 0.1], head: [-0.02, 0, 0.09] },
  ] },
  { name: "scan", keys: [
    { ...JACK, ...LEFT_LEG, holo: "read", hold: 0.9, right: HAND.trace, left: HAND.low, look: [-0.32, 0.16], head: [0, 0, 0.05] },
    { ...JACK, ...LEFT_LEG, holo: "read", hold: 2.4, speed: 0.38, right: move(HAND.trace, [0.01, -0.21, 0.01]), left: HAND.low, look: [-0.32, -0.16], head: [0.05, 0, 0.05] },
    { ...JACK, ...LEFT_LEG, holo: "read", hold: 0.6, speed: 1.2, right: move(HAND.touch, [-0.07, 0, 0.02]), left: HAND.low, look: [-0.1, 0.05] },
    { ...JACK, ...RIGHT_LEG, holo: "read", hold: 0.7, right: HAND.trace, left: HAND.hip, look: [-0.32, 0.16], head: [0, 0, -0.06] },
    { ...JACK, ...RIGHT_LEG, holo: "read", hold: 2.4, speed: 0.38, right: move(HAND.trace, [0.01, -0.21, 0.01]), left: HAND.hip, look: [-0.32, -0.14], head: [0.04, 0, -0.06] },
  ] },
  { name: "leaf through", keys: [
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: 0.8, right: LEAF, left: HAND.hip, look: [-0.32, 0.16], head: [0, 0, -0.05] },
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: 1.9, speed: 0.42, right: move(LEAF, [0.005, -0.2, 0.005]), left: HAND.hip, look: [-0.32, -0.06], head: [0.04, 0, -0.05] },
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: 0.55, speed: 1.1, right: LEAF, left: HAND.hip, look: [-0.32, 0.12], head: [0.02, 0, -0.05] },
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: 0.6, right: LEAF, left: HAND.chin, look: [-0.32, 0.16], head: [0.02, 0, -0.06], face: NARROW },
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: 2.2, speed: 0.35, right: move(LEAF, [0.005, -0.12, 0.003]), left: HAND.chin, look: [-0.32, 0], head: [0.06, 0, -0.07], face: NARROW },
    { ...JACK, ...RIGHT_LEG, holo: "readNear", hold: [1, 1.5], right: HAND.low, left: HAND.chin, look: [-0.3, 0.05], head: [0.03, 0, -0.09], face: NARROW },
  ] },
  { name: "compare two", keys: [
    { ...JACK, holo: "editPair", hold: 0.8, left: HAND.low, right: HAND.low, look: [-0.33, 0.12], head: [0.02, 0, 0.04] },
    ...[0.23, 0.08].flatMap((up, n) => [
      { ...JACK, holo: "editPair", hold: 1.05, speed: 0.7, right: ROW(up), left: n ? ROW(0.17) : HAND.low, look: [-0.28, up - 0.1], head: [0.02 + n * 0.03, 0, 0.03], ...(n ? { face: NARROW } : {}) },
      { ...JACK, holo: "editPair", hold: 0.95, speed: 0.7, right: ROW(up - 0.06), left: ROW(up), look: [0.28, up - 0.1], head: [0.02 + n * 0.03, 0, -0.02], ...(n ? { face: NARROW } : {}) },
    ]),
    { ...JACK, holo: "editPair", hold: 0.5, left: HAND.low, right: ROW(0.08), look: [-0.33, -0.02], head: [0.06, 0, 0.06], face: NARROW },
    { ...JACK, ...LEFT_LEG, holo: "editPair", hold: 0.35, speed: 1.5, left: HAND.hip, right: { ...HAND.poke, at: [0.166, 0.08, 0.25] }, look: [-0.3, -0.02], head: [0.05, 0, 0.05] },
    { ...JACK, ...LEFT_LEG, holo: "editPair", hold: [1.1, 1.6], left: HAND.hip, right: move(HAND.touch, [0.02, 0, 0]), look: [-0.2, 0.05], head: [0.02, 0, 0.08] },
  ] },
  { name: "assemble", keys: [ // one hand holds the cube, the other brings the pieces: nothing is done in the air
    { ...BUILD, snap: 0, hold: 0.6, left: HOLD, right: HAND.low, look: [-0.3, -0.12], head: [0.04, 0, 0.03] },
    ...PIECES.flatMap(([at, look], n) => {
      const there = { from: "chest", at, elbow: [0.5, -1, -0.3], fingers: POINTS(at), palm: [-0.5, -0.75, 0.3] };
      const aside = { spine: [0.03, -0.05, 0], look: [-look, at[1] * 2 - 0.15], head: [0.04, 0, 0.04] };
      return [
        { ...BUILD, ...aside, snap: n, hold: 0.45, speed: 1.1, right: { ...there, curl: [0.25, 0.3, 0.5, 0.6], thumb: 0.45 }, left: HOLD },
        { ...BUILD, ...aside, snap: n, grab: "right", hold: 0.2, speed: 1.5, right: { ...there, ...CLOSED }, left: HOLD },
        { ...BUILD, snap: n, grab: "right", hold: 0.4, speed: 1.1, right: move(PUT, [0.05, 0.02, -0.01], CLOSED), left: HOLD, spine: [0.04, 0, 0], look: [0.04, -0.3], head: [0.08, 0, 0] },
        { ...BUILD, snap: n + 1, hold: 0.38, speed: 1.4, right: { ...PUT, ...CLOSED }, left: move(HOLD, [0, -0.006, 0]), spine: [0.05, 0, 0], look: [0.04, -0.32], head: [0.1, 0, 0] },
        ...(n === 2 ? [{ ...BUILD, snap: 3, hold: 0.9, speed: 0.9, left: move(HOLD, [0, 0.035, -0.01]), right: move(PUT, [0.08, 0, -0.02], { curl: 0.2, thumb: 0.3 }), look: [0.05, -0.2], head: [0.05, 0, 0.09], face: NARROW }] : []),
      ];
    }),
    { ...BUILD, ...LEFT_LEG, snap: 6, hold: 0.6, speed: 1.1, left: move(HOLD, [0, 0.03, 0]), right: move(PUT, [0.08, 0.01, -0.01], { curl: 0.12 }), look: [0.03, -0.18], head: [0, 0, 0.05], face: { surprised: 0.2 } },
    { ...BUILD, ...LEFT_LEG, snap: 6, hold: 0.5, speed: 1.4, left: HOLD, right: FLICK, look: [-0.03, -0.24], head: [0.05, 0, 0.08] },
    { ...BUILD, ...LEFT_LEG, snap: 6, spin: 11, hold: 0.16, speed: 3, left: HOLD, right: move(FLICK, [-0.012, 0, 0.012], { curl: [0, 0.8, 0.88, 0.9], thumb: 0.5 }), look: [0, -0.24], head: [0.05, 0, 0.08] }, // the finger snaps out against the corner: the cube spins
    { ...BUILD, ...LEFT_LEG, snap: 6, hold: 0.9, left: HOLD, right: move(FLICK, [0.05, 0.015, -0.03], { curl: 0.2, thumb: 0.3 }), look: [0.03, -0.2], head: [0.02, 0, 0.12] },
    { ...BUILD, ...LEFT_LEG, snap: 6, hold: [0.9, 1.3], left: HOLD, right: HAND.hip, look: [0.05, -0.12], head: [0, 0, 0.12] },
  ] },
  { name: "globe", for: ["web"], keys: [
    { ...JACK, holo: "web", globe: 1, hold: 1.2, left: HAND.globe, right: HAND.globe, look: [0, -0.18], head: [0.05, 0, 0.04] },
    { ...JACK, holo: "web", globe: 1, spin: 7, hold: 0.5, speed: 1.4, left: HAND.globe, right: move(HAND.globe, [-0.12, 0.04, 0.09]), look: [0.1, -0.15], spine: [0, 0.07, 0] },
    { ...JACK, holo: "web", globe: 1, hold: 1, left: HAND.globe, right: move(HAND.globe, [0.03, 0, 0]), look: [0, -0.18], head: [0.04, 0, -0.05] },
    { ...JACK, ...LEFT_LEG, holo: "web", globe: 1, hold: [1.2, 1.8], left: HAND.globe, right: { ...HAND.trace, at: [0.055, 0.06, 0.235] }, look: [-0.05, -0.15], head: [0.08, 0, 0.07] },
    { ...JACK, ...LEFT_LEG, holo: "web", globe: 1, hold: [1, 1.6], left: HAND.globe, right: HAND.low, look: [-0.35, 0.1], head: [0, 0, 0.03] },
  ] },
  { name: "dispatch", keys: [
    { ...JACK, holo: "agents", hold: 0.7, left: HAND.pinch, right: HAND.pinch, look: [0, -0.2], head: [0.05, 0, 0] },
    ...[1, 2, 3, 4, 5, 6].flatMap((n) => {
      const hand = n % 2 ? "right" : "left", other = n % 2 ? "left" : "right", x = n % 2 ? -1 : 1, row = (n - 1) >> 1;
      return [
        { ...JACK, holo: "agents", send: n, hold: 0.45, speed: 1.5, [hand]: move(HAND.offer, [0.05, [0.1, 0.04, -0.02][row], 0.02]), [other]: HAND.pinch, look: [0.35 * x, [0.2, 0.05, -0.1][row]], spine: [0, 0.09 * x, 0] },
        { ...JACK, holo: "agents", send: n, hold: 0.4, left: HAND.pinch, right: HAND.pinch, look: [0, -0.15], head: [0.04, 0, 0] },
      ];
    }),
    { ...JACK, holo: "agents", send: 6, hold: [1.6, 2.4], left: HAND.type, right: HAND.type, look: [-0.3, 0.1], head: [0.04, 0, 0.04], spine: [0.03, 0, 0] },
    { ...JACK, holo: "agents", send: 6, hold: [1.2, 1.8], left: HAND.type, right: move(HAND.type, [0, 0.03, 0.01]), look: [0.3, 0.05], head: [0.02, 0, -0.04], spine: [0.03, 0.05, 0] },
    { ...JACK, ...LEFT_LEG, holo: "agents", send: 6, hold: [2.4, 3.4], left: HAND.foldUnder, right: HAND.fold, look: [-0.3, 0.12], head: [0, 0, 0.08] },
    { ...JACK, ...LEFT_LEG, holo: "agents", send: 6, hold: [2, 3], left: HAND.foldUnder, right: HAND.fold, look: [0.35, 0.05], head: [0.02, 0, 0.03] },
  ] },
  { name: "send her copies", for: ["agent"], keys: [
    { ...CREW, hold: 0.6, left: HAND.pinch, right: HAND.pinch, look: [0, -0.2], head: [0.05, 0, 0] },
    { ...CREW, ghosts: copies(0, 1), hold: 0.45, speed: 1.6, left: TOSS[1], right: TOSS[0], spine: [-0.03, 0.06, 0], look: [-0.4, 0.4], head: [-0.06, 0, 0.04] },
    { ...CREW, ghosts: copies(0, 2), hold: 0.55, speed: 1.5, left: TOSS[0], right: TOSS[1], spine: [-0.02, -0.07, 0], look: [0.4, 0.15], head: [-0.01, 0, -0.04] },
    { ...CREW, ghosts: copies(0, 3), hold: 0.5, speed: 1.5, left: TOSS[1], right: TOSS[0], spine: [0.03, 0.06, 0], look: [-0.4, -0.25], head: [0.05, 0, 0.04] },
    { ...CREW, ghosts: copies(0), hold: 0.8, speed: 1.4, left: TOSS[0], right: HAND.low, spine: [0.04, -0.06, 0], look: [0.35, -0.35], head: [0.09, 0, -0.04] },
    { ...CREW, ...LEFT_LEG, ghosts: copies(1), hold: [1.6, 2.2], left: HAND.foldUnder, right: HAND.fold, look: [-0.45, 0.3], head: [-0.03, 0, 0.08] },
    { ...CREW, hold: 1.2, exhale: 1, left: HAND.foldUnder, right: HAND.fold, look: [-0.3, 0.15], head: [0.04, 0, 0.05] },
  ] },
  { name: "work with her double", whole: 1, keys: DOUBLE },
  { name: "monowire", whole: 1, keys: [
    { ...LASH, wire2: 1, ...RIGHT_LEG, hold: 1.0, speed: 0.9, right: { ...HAND.sweep, at: [0.23, -0.12, 0.12] }, left: { ...HAND.sweep, at: [0.21, -0.14, 0.1] }, spine: [0.02, 0.05, 0.1], look: [-0.15, -0.25], head: [0.07, 0, -0.03], face: { blink: 0.4, angry: 0.1 } },
    { ...LASH, wire2: 1, ...RIGHT_LEG, cut: 3, hold: 0.6, speed: 1.1, hips: [-0.02, 0.006, -0.01], turn: [0, -0.1, -0.02], right: WIND, left: HAND.aside, spine: [-0.1, -0.4, 0.06], shrug: [0, 0.06], look: [0.25, 0.05], head: [0, 0.1, 0.02], face: { angry: 0.3, blink: 0.15 } },
    { ...LASH, wire2: 1, cut: 1, cut2: 3, hold: 0.2, speed: 3.2, hips: [0.03, -0.03, 0.02], turn: [0, 0.12, 0.03], spine: [0.14, 0.46, -0.04], right: WHIP, left: WIND, shrug: [0.06, 0], look: [0.05, -0.1], head: [0.07, -0.06, 0], face: { angry: 0.5, blink: 0.1 } },
    { ...LASH, wire2: 1, cut: 1, cut2: 3, hold: 0.34, speed: 1.1, hips: [0.03, -0.022, 0.016], turn: [0, 0.13, 0.03], spine: [0.1, 0.5, -0.04], right: move(WHIP, [0.03, -0.05, -0.03]), left: move(WIND, [0.01, 0.02, -0.01]), shrug: [0.06, 0], look: [0.05, -0.1], head: [0.05, -0.06, 0], face: { angry: 0.5, blink: 0.1 } },
    { ...LASH, wire2: 1, cut: 1, cut2: 1, hold: 0.2, speed: 3.2, hips: [-0.024, -0.02, 0.014], turn: [0, -0.08, -0.02], spine: [0.08, -0.3, 0.02], left: { ...WHIP, at: [0, 0.02, 0.3] }, right: { ...HAND.sweep, at: [0.27, -0.06, 0.06] }, shrug: [0, 0.06], look: [-0.05, -0.1], head: [0.07, 0.06, 0], face: { angry: 0.5, blink: 0.1 } },
    { ...LASH, wire2: 1, cut: 1, cut2: 1, hold: 0.4, speed: 1.1, hips: [-0.024, -0.016, 0.012], turn: [0, -0.09, -0.02], spine: [0.07, -0.28, 0.02], left: { ...WHIP, at: [0, 0.01, 0.31] }, right: { ...HAND.sweep, at: [0.28, -0.08, 0.04] }, look: [-0.05, -0.1], head: [0.05, 0.06, 0], face: { angry: 0.45, blink: 0.1 } },
    { ...LASH, wire2: 1, ...RIGHT_LEG, hold: 1.1, speed: 0.8, left: { ...HAND.low, at: [0.1, -0.1, 0.26] }, right: HAND.aside, spine: [0.04, -0.16, 0.08], look: [0.05, 0.02], head: [0.03, 0, -0.05], face: { blink: 0.35, angry: 0.15 } },
    { ...LASH, ...RIGHT_LEG, wire: 0.4, wire2: 0.4, hold: 1.0, speed: 0.85, right: { ...HAND.sweep, at: [0.22, -0.04, 0.16] }, left: { ...HAND.sweep, at: [0.21, -0.08, 0.14] }, spine: [0, -0.06, 0.1], head: [0.02, 0, -0.05], follow: 0.6, face: { blink: 0.3 } },
    { ...JACK, holo: "wide", hold: [1.6, 2.2], speed: 0.9, right: HAND.type, left: HAND.type, look: [0.1, -0.1], head: [0.03, 0, 0.04] },
  ] },



  { name: "deep dive", whole: 1, keys: [
    { ...JACK, plug: "in", holo: "orbit", hold: 0.5, speed: 1.3, right: HAND.port, left: HAND.hangLoose, head: [0.05, 0.08, 0.13], look: [0.1, -0.15] },
    { ...JACK, plug: "hand", hold: 0.45, speed: 1.3, right: move(HAND.port, [0.05, -0.03, 0.05]), left: HAND.hangLoose, head: [0.03, 0.04, 0.08], look: [0.15, -0.1], face: { blink: 0.5 } },
    { ...JACK, plug: "out", deep: 1, hold: 1.0, left: HAND.hangLoose, right: HAND.hangLoose, spine: [-0.04, 0, 0], look: [0, 0.5], head: [-0.12, 0, 0] },
    { ...JACK, plug: "out", deep: 1, hold: 0.35, speed: 2, hips: [0, 0.012, 0.01], spine: [-0.13, 0, 0], shrug: [0.2, 0.2], head: [-0.34, 0, 0.04], left: HAND.low, right: HAND.low, face: { wince: 0.7, angry: 0.55 } },
    { ...JACK, plug: "out", deep: 1, hold: 0.7, speed: 1.2, sway: 0.2, spine: [-0.06, 0, 0.03], shrug: [0.14, 0.17], head: [-0.2, 0.05, 0.12], left: HAND.low, right: HAND.low, face: { wince: 0.78, angry: 0.7 } },
    ...LEAVES.map((k) => ({ ...HOOKED, holo: "dive", speed: 0.7, ...k })),
    { ...HOOKED, holo: "dive", hold: [2, 2.6], ghost: { ...SOUL, at: [0.25, 0.31, -0.4], left: HAND.type, right: HAND.type, look: [0, -0.3], head: [0.05, 0, 0.05] } },
    { ...HOOKED, holo: "dive", hold: 0.6, ghost: { ...SOUL, at: [0.25, 0.34, -0.46], left: HAND.trace, right: HAND.type, look: [0.55, 0.05], speed: 1.3 } },
    { ...HOOKED, holo: "dive", hold: 1.15, ghost: { ...SOUL, at: [-0.24, 0.58, -0.4], left: HAND.low, right: HAND.low, look: [-0.6, 0], fly: 0.65 } },
    { ...HOOKED, holo: "dive", hold: [1.4, 1.9], ghost: { ...SOUL, at: [-0.24, 0.54, -0.4], left: HAND.type, right: HAND.type, look: [0.05, -0.3], head: [0.05, 0, -0.05] } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: 0.5, ghost: { ...SOUL, at: [-0.2, 0.26, -0.42], torn: 0.3, speed: 1.8, left: HAND.guard, right: HAND.guard, look: [0.5, 0.5], head: [-0.1, 0, 0], spine: [-0.08, 0, 0], fly: 0.9 } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: 0.6, ghost: { ...SOUL, at: [-0.22, 0.3, -0.4], torn: 0.12, left: HAND.guard, right: HAND.aside, look: [0.55, 0.45], head: [-0.06, 0, 0.05] } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: 0.4, ghost: { ...SOUL, at: [-0.23, 0.29, -0.4], torn: 0.2, speed: 1.8, left: HAND.guard, right: HAND.low, look: [-0.8, 0.1], head: [0, 0, -0.05] } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: 0.4, ghost: { ...SOUL, at: [-0.23, 0.31, -0.4], torn: 0.2, speed: 1.8, left: HAND.low, right: HAND.guard, look: [0.2, -0.5], head: [0.1, 0, 0.05] } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: [1.5, 2], ghost: { ...SOUL, at: [-0.26, 0.09, -0.4], torn: 0.08, speed: 1.5, left: HAND.type, right: HAND.type, look: [0.05, -0.3], head: [0.07, 0, -0.05] } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: 0.9, ghost: { ...SOUL, at: [0.24, 0.58, -0.4], torn: 0.08, speed: 1.5, left: HAND.low, right: HAND.low, look: [0.6, 0], fly: 0.9 } },
    { ...HOOKED, sweat: 1, holo: "danger", hold: [1.2, 1.6], ghost: { ...SOUL, at: [0.24, 0.55, -0.4], torn: 0.08, speed: 1.6, left: HAND.type, right: HAND.type, look: [0, -0.3], head: [0.07, 0, 0.05] } },
    { ...HOOKED, sweat: 1, holo: "fled", hold: 0.7, ghost: { ...SOUL, at: [0.24, 0.55, -0.4], left: { ...HAND.trace, at: [0.13, 0.2, 0.24] }, right: HAND.hip, look: [-0.3, 0.45] } },
    { ...HOOKED, sweat: 1, holo: "fled", hold: 1.1, ghost: { ...SOUL, at: [0, 0.03, -0.1], size: 1, level: 0.75, left: HAND.hangLoose, right: HAND.hangLoose, head: [0.05, 0, 0], face: { blink: 1 }, fly: 0.8 } },
    { ...SPENT, holo: "burst", hold: 0.4, speed: 1.9, hips: [0, 0, -0.02], left: SLACK, right: SLACK, spine: [-0.14, 0, 0], shrug: [0.04, 0.04], head: [-0.2, 0, 0], look: [0, 0.2], face: { surprised: 1, angry: 0.45, ou: 0.4 } },
    { ...SPENT, holo: "burst", hold: 0.4, speed: 1.5, hips: [-0.02, -0.02, -0.03], left: SLACK, right: SLACK, spine: [0.04, 0, -0.05], shrug: [0.05, 0.03], head: [0.02, 0.07, -0.08], look: [0.2, -0.1], face: { surprised: 0.6, wince: 0.4, angry: 0.6, ou: 0.2 } },
    { ...SPENT, holo: "burst", hold: 0.5, speed: 1.3, hips: [0.02, -0.04, -0.04], left: SLACK, right: SLACK, spine: [0.2, 0, 0.05], shrug: [0.04, 0.04], head: [0.2, -0.05, 0.08], look: [0, -0.3], face: { wince: 0.8, angry: 0.7 } },
    { ...SPENT, ...DOUBLED, holo: "after", hold: 0.6, speed: 1.2, face: { wince: 0.6, angry: 0.3, oh: 0.3 } },
    ...PANT.map((k) => ({ ...k, holo: "after", hold: k.hold * 0.7, speed: k.speed * 1.4 })),
    { ...SPENT, ...RIGHT_LEG, holo: "after", hold: 0.7, speed: 1, left: HAND.hip, right: WIPE, spine: [0.08, 0.04, 0.1], look: [0, -0.15], head: [0.07, 0, 0.03], face: { blink: 0.9 } },
    { ...SPENT, ...RIGHT_LEG, holo: "after", hold: 0.6, speed: 1, exhale: 1, left: HAND.hip, right: move(WIPE, [0.055, -0.004, -0.03]), spine: [0.07, 0.04, 0.1], look: [0, -0.15], head: [0.06, -0.05, 0.05], face: { blink: 0.85, ou: 0.3 } },
    { ...JACK, sweat: 1, holo: "desk", hold: 1.6, speed: 0.8, left: HAND.type, right: HAND.type, spine: [0.06, 0, 0.02], shrug: [-0.05, -0.05], look: [0, -0.2], head: [0.09, 0, 0.04], face: { blink: 0.45 } },
  ] },
  { name: "throw a window away", keys: [
    { ...JACK, holo: "desk", hold: 0.55, left: { ...SHEET, at: [0.2, 0.1, 0.25], curl: 0.12 }, right: { ...SHEET, at: [-0.055, 0.09, 0.26], curl: 0.12 }, look: [0.3, 0.02], head: [0.02, 0.12, 0], spine: [0.02, 0.06, 0] },
    { ...JACK, holo: "desk", toss: 1, hold: 0.7, left: SHEET, right: SHEET, look: [0, -0.2], head: [0.05, 0, 0.02], spine: [0.02, 0, 0] },
    { ...JACK, holo: "desk", toss: 2, hold: 0.55, speed: 1.35, left: move(SHEET, [-0.06, -0.01, -0.01], { curl: 0.7 }), right: move(SHEET, [-0.06, -0.01, -0.01], { curl: 0.75 }), shrug: [0.05, 0.05], look: [0, -0.22], head: [0.06, 0, 0] },
    { ...JACK, ...LEFT_LEG, holo: "desk", toss: 2, hold: 0.55, left: HAND.type, right: { ...HAND.palmUp, at: [0.135, -0.005, 0.2], fingers: [-0.1, 0.35, 1], palm: [-0.1, 1, -0.3], curl: 0.62, thumb: 0.5 }, look: [0.1, -0.15], head: [0.04, 0, 0.02] },
    { ...JACK, ...LEFT_LEG, holo: "desk", toss: 2, hold: 0.36, speed: 1.5, left: HAND.type, right: { ...OVERARM, at: [0.17, 0.12, 0.155], fingers: [0.02, 1, 0.15], palm: [-0.15, 0.15, -1], curl: 0.6 }, look: [0.15, -0.18], head: [0.05, 0.03, 0.03] },
    { ...JACK, ...LEFT_LEG, holo: "desk", toss: 3, hold: 0.75, left: HAND.type, right: OVERARM, look: [0.15, -0.2], head: [0.05, 0, 0.03] },
    { ...JACK, holo: "desk", hold: [1.2, 1.8], left: HAND.type, right: HAND.type, look: [0, -0.18], head: [0.05, 0, 0] },
  ] },
  { name: "breach", keys: [
    { ...JACK, holo: "breach", hold: [1.8, 2.8], right: HAND.temple, left: HAND.touch, spine: [0.07, 0, 0], look: [-0.15, -0.12], head: [0.1, 0, 0.05] },
    { ...JACK, holo: "breach", hold: [1.4, 2.2], right: HAND.temple, left: move(HAND.touch, [-0.05, 0.02, 0.02]), spine: [0.08, 0.05, 0], look: [0.2, -0.05], head: [0.1, 0, 0.02] },
    { ...JACK, holo: "breach", hold: 0.9, right: HAND.guard, left: move(HAND.touch, [0.05, 0.02, 0]), spine: [0, 0, 0], look: [0, 0.05], head: [0, 0, 0] },
  ] },
];

const RACKED = { hips: [0, -0.025, -0.03], left: HAND.clutch, right: HAND.clutch, shrug: [0.14, 0.14], follow: 0 };
// When one command takes long.
const BORED = [
  { name: "yawn", keys: [
    { hold: 0.5, right: { ...HAND.explain, at: [0.08, 0.09, 0.22] }, left: HAND.hangLoose, follow: 0.2 },
    { hold: 1.7, right: HAND.yawn, left: HAND.hangLoose, spine: [-0.08, 0, 0], shrug: [0.16, 0.16], head: [-0.1, 0, 0.07], follow: 0, face: { blink: 1, aa: 0.95 }, speed: 0.85 },
    { hold: 1.4, right: HAND.hangLoose, spine: [0.07, 0, 0.02], shrug: [-0.06, -0.06], head: [0.12, 0, 0.12], follow: 0.2, face: { blink: 0.65 } },
    { hold: 1, face: { blink: 0.25 } },
  ] },
  { name: "jiggle a leg", keys: [
    { ...LEFT_LEG, hold: 0.9, left: HAND.foldUnder, right: HAND.fold, rightFoot: LOOSE_FOOT, look: [-0.3, 0.2], head: [0, 0, 0.06] },
    { ...LEFT_LEG, jiggle: "right", hold: [2.2, 3], left: HAND.foldUnder, right: HAND.fold, rightFoot: LOOSE_FOOT, look: [0.3, 0.25], head: [-0.02, 0, 0.1] },
    { ...LEFT_LEG, jiggle: "right", hold: [1.6, 2.2], left: HAND.foldUnder, right: HAND.fold, rightFoot: LOOSE_FOOT, look: [-0.35, -0.1], head: [0.05, 0, -0.05], face: { blink: 0.2 } },
    { ...LEFT_LEG, hold: 1.5, left: HAND.foldUnder, right: HAND.fold, exhale: 1, shrug: [-0.05, -0.05], spine: [0.05, -0.04, -0.08], look: [0, -0.15], head: [0.08, 0, 0.06], face: { blink: 0.8, ou: 0.4 } },
    { ...LEFT_LEG, jiggle: "right", hold: [1.8, 2.6], left: HAND.hip, right: HAND.hangLoose, rightFoot: LOOSE_FOOT, look: [0.1, 0.3], head: [-0.03, 0, 0.08] },
  ] },
  { name: "sigh", keys: [
    { ...RIGHT_LEG, hold: 1.1, left: HAND.hip, right: HAND.hangLoose, spine: [-0.06, 0.05, 0.1], shrug: [0.14, 0.14], look: [-0.1, 0.35], head: [-0.1, 0, 0.05], follow: 0, speed: 0.85, face: { blink: 0.3 } },
    { ...RIGHT_LEG, hold: 2, exhale: 1, left: HAND.hip, right: HAND.hangLoose, spine: [0.13, 0.05, 0.1], shrug: [-0.09, -0.09], look: [0, -0.25], head: [0.15, 0, 0.09], follow: 0, speed: 0.75, face: { blink: 0.85, ou: 0.55 } },
    { ...RIGHT_LEG, hold: [1.2, 2], left: HAND.hip, right: HAND.hangLoose, spine: [0.05, 0.06, 0.1], look: [0.35, 0.05], head: [0.05, 0, 0.1], face: { blink: 0.35 } },
  ] },
  // Taken out, asked for: the bubble with the picture of who she thinks of, and her hand on her heart.
  // { name: "think of someone", keys: [
  //   { ...RIGHT_LEG, hold: 1.1, left: HAND.hangLoose, right: HAND.clasp, look: [0.25, -0.15], head: [0.04, 0, -0.05], follow: 0 },
  //   { ...RIGHT_LEG, dream: 1, hold: [2.6, 3.4], left: HAND.aside, right: HAND.heart, look: [0.3, 0.42], head: [-0.04, 0, -0.1], follow: 0 },
  //   { ...RIGHT_LEG, dream: 1, hold: [2.2, 2.8], left: HAND.back, right: HAND.heart, spine: [-0.02, 0.1, 0.12], look: [0.22, 0.3], head: [0, 0, -0.17], follow: 0, face: { happy: 0.75, blink: 0.35 } },
  //   { ...LEFT_LEG, dream: 1, hold: 0.6, left: HAND.back, right: HAND.aside, look: [0.2, 0.33], head: [-0.02, 0, 0], follow: 0, face: { happy: 0.6 } },
  //   { ...LEFT_LEG, dream: 1, hold: 1.8, left: HAND.back, right: HAND.back, spine: [-0.02, -0.08, -0.12], exhale: 1, look: [0.2, 0.35], head: [-0.03, 0, 0.12], follow: 0, face: { happy: 0.5, ou: 0.3 } },
  //   { ...LEFT_LEG, hold: 0.6, left: HAND.aside, right: HAND.aside, look: [0, 0], follow: 0.3 },
  //   { ...LEFT_LEG, hold: 1.2, left: HAND.hangLoose, right: HAND.hair, look: [-0.1, -0.2], head: [0.06, 0, 0.05], face: { blink: 0.4 } },
  // ] },
  { name: "nails", keys: [
    { ...LEFT_LEG, hold: [1.6, 2.4], right: { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, 1], curl: 0.4 }, left: HAND.foldUnder, look: [-0.12, -0.28], head: [0.07, 0, 0.1], follow: 0, face: { blink: 0.2 } },
    { ...LEFT_LEG, hold: 1.1, exhale: 1, right: { ...HAND.count, at: [0.02, 0.075, 0.23], palm: [0, 0, 1], curl: 0.4 }, left: HAND.foldUnder, look: [-0.05, -0.25], head: [0.08, 0, 0.05], follow: 0, face: { ou: 0.7, blink: 0.4 } },
    { ...LEFT_LEG, hold: [1.4, 2], right: { ...HAND.count, at: [0.09, 0.05, 0.26], palm: [0, 0, -1], curl: 0.06 }, left: HAND.foldUnder, look: [-0.2, -0.05], head: [0, 0, 0.12], follow: 0 },
  ] },
  { name: "tap and wait", keys: [
    { ...LEFT_LEG, hold: 1, left: HAND.foldUnder, right: HAND.fold, rightFoot: [0, 0.04, 0.07, 0, 0.15, 0.2], look: [0.3, 0.3], head: [-0.02, 0, 0.08] },
    ...[0, 1, 2, 3].flatMap(() => [
      { ...LEFT_LEG, hold: 0.22, left: HAND.foldUnder, right: HAND.fold, rightFoot: [0, 0.04, 0.07, 0.3, 0.15, 0.25], look: [0.3, 0.3], head: [-0.02, 0, 0.08], speed: 1.3, face: { blink: 0.2 } },
      { ...LEFT_LEG, hold: 0.26, left: HAND.foldUnder, right: HAND.fold, rightFoot: [0, 0.04, 0.07, 0, 0.15, 0.2], look: [0.3, 0.3], head: [-0.02, 0, 0.08], speed: 1.3, face: { blink: 0.2 } },
    ]),
    { ...LEFT_LEG, hold: [1.2, 1.8], left: HAND.foldUnder, right: HAND.fold, look: [0, 0], head: [0.02, 0, -0.1] },
  ] },
  { name: "crouch and wait", keys: [
    { hold: 0.9, speed: 0.85, hips: [0, -0.12, -0.04], spine: [0.2, 0, 0], ...HALF_SQUAT, right: HAND.low, left: HAND.low },
    { ...SQUAT, ...LOWERING, hold: 1.05 },
    { ...SQUAT, hold: 0.65, speed: 0.8, left: { ...HAND.low, at: [0.13, 0.03, 0.2] }, right: move(HAND.hug, [0.05, 0.1, 0.05]), head: [0.02, 0, -0.04] },
    { ...SQUAT, hold: 1.4, speed: 0.8, left: HAND.chinRest, right: HAND.hug, head: [0.02, 0, -0.1] },
    { ...SQUAT, hold: [2.4, 3.6], left: HAND.chinRest, right: HAND.hug, head: [0, 0, -0.16], look: [0.45, 0.05], face: { blink: 0.35 } },
    { ...SQUAT, hold: 1.6, left: HAND.chinRest, right: HAND.hug, spine: [0.45, -0.1, 0.02], shrug: [-0.05, -0.05], head: [0.05, 0, -0.18], look: [0.1, -0.25], exhale: 1, face: { blink: 0.75, ou: 0.4 } },
    { ...SQUAT, hold: [1.8, 2.8], left: HAND.chinRest, right: HAND.hug, head: [0, 0, -0.14], look: [-0.25, 0.1], face: { blink: 0.25 } },
    { hold: 1.3, speed: 0.72, hips: [0, -0.14, -0.03], spine: [0.22, 0, 0], ...HALF_SQUAT, right: HAND.low, left: HAND.low },
  ] },
];

const PASTIMES = ["flick her lighter", "fidget spinner", "drink water", "gaze at the moon", "glitch", "stretch", "side stretch", "shoulder stretch", "smoke", "squat and smoke", "play with her hair", "legs crossed", "blow a bubble", "it is late", "neck", "roll shoulders", "chest stretch", "toe taps", "ankle", "rock on heels", "twist", "hands behind", "legs crossed, arms folded", "look at hand", "look around", "look far", "over the shoulder"];
export const WAITING = [...BORED, ...STANDBY.filter((m) => PASTIMES.includes(m.name))];
// Small things that come over her.
const SMALL = ["sneeze", "glitch", "tuck hair", "blow a bubble", "roll shoulders", "neck"];
export const ASIDES = STANDBY.filter((m) => SMALL.includes(m.name));
// She sends the screens behind her: the hand crosses, sweeps them away and falls, and her head goes after them. left: what the other hand does.
const sweep = (left, stance = {}) => [
  { ...stance, front: 1, hold: 0.5, left, right: move(HAND.across, [0.05, 0, 0]), spine: [0.05, 0.2, 0.03], look: [0.35, -0.1], head: [0.06, 0.1, -0.06], follow: 0, face: { blink: 0.4 } },
  { ...stance, hold: 0.24, speed: 2.6, left, right: { ...HAND.sweep, at: [0.29, 0.03, 0.04], curl: 0.2 }, turn: [0, -0.1, 0], spine: [0, -0.28, -0.04], look: [-0.7, 0.05], head: [0, -0.22, 0.06], follow: 0, face: { blink: 0.2 } },
  { ...stance, hold: 0.55, speed: 0.8, left, right: { ...HAND.aside, at: [0.27, 0.13, -0.12] }, turn: [0, -0.16, 0.02], spine: [-0.02, -0.32, -0.06], shrug: [0.04, -0.03], look: [-0.95, 0.12], head: [-0.03, -0.3, 0.08], follow: 0 },
  { ...stance, hold: 0.7, speed: 0.7, exhale: 1, left, right: HAND.hangLoose, turn: [0, -0.04, 0], spine: [0.03, -0.1, 0.03], shrug: [-0.05, -0.05], look: [-0.3, -0.05], head: [0.05, -0.1, 0.04], follow: 0, face: { blink: 0.6 } },
];
const RACK = [
  { front: 1, hold: 0.6, left: { ...HAND.explain, at: [0.17, 0.14, 0.17] }, right: { ...HAND.explain, at: [0.17, 0.14, 0.17] }, look: [0, -0.15], head: [0.03, 0, 0], follow: 0 },
  { ...RACKED, front: 1, hold: 1.5, spine: [0.26, 0, 0], head: [0.28, 0, 0.03], face: { blink: 1 } },
  ...[1, -1, 1].map((way) => ({ ...RACKED, front: 1, hold: 0.4, spine: [0.25, 0.04 * way, 0], head: [0.26, 0.17 * way, 0.05 * way], face: { blink: 1, ee: 0.15 } })),
  ...sweep(HAND.clutch).slice(0, 3),
  { hold: 1.3, exhale: 1, left: { ...HAND.explain, at: [0.2, 0.06, 0.16] }, right: HAND.aside, spine: [0.09, -0.05, 0], shrug: [-0.07, -0.07], look: [0, -0.1], head: [0.12, 0, 0.07], follow: 0, speed: 0.85, face: { blink: 0.7, ou: 0.45 } },
];
const GIVE_UP = [
  { front: 1, hold: 0.9, left: HAND.low, right: HAND.low, spine: [-0.04, 0, 0], shrug: [0.07, 0.07], look: [0, -0.15], head: [-0.03, 0, 0], follow: 0, face: { blink: 0.5 } },
  { front: 1, hold: 1.5, speed: 0.7, exhale: 1, left: HAND.hip, right: HAND.low, spine: [0.1, 0, 0.03], shrug: [-0.08, -0.08], look: [0, -0.35], head: [0.16, 0, 0.06], follow: 0, face: { blink: 0.9, ou: 0.45 } },
  ...sweep(HAND.hip),
  { hold: 0.7, left: HAND.hip, right: HAND.hangLoose, look: [0, -0.05], head: [0.04, 0, 0.05], follow: 0, face: { blink: 0.5 } },
];
const WAVE_OFF = [
  { front: 1, ...LEFT_LEG, hold: 1.4, left: HAND.foldUnder, right: HAND.fold, look: [0, -0.2], head: [0.04, 0, 0.08], follow: 0, face: { blink: 0.4 } },
  ...sweep(HAND.foldUnder, LEFT_LEG).slice(0, 3),
  { ...LEFT_LEG, hold: 0.8, left: HAND.foldUnder, right: HAND.fold, look: [-0.2, 0.1], head: [0, 0, 0.06], follow: 0 },
];
export const AWAY = [RACK, GIVE_UP, WAVE_OFF];
// A look over her shoulder at what hangs behind her: up, then down.
export const CHECK = [
  { ...LEFT_LEG, hold: 1, speed: 0.8, turn: [0, 0.22, 0.03], spine: [-0.03, 0.3, -0.05], shrug: [0.04, -0.02], look: [1, 0.3], head: [-0.07, 0.42, -0.08], left: HAND.hip, right: HAND.hangLoose, follow: 0 },
  { ...LEFT_LEG, hold: 0.9, speed: 0.6, turn: [0, 0.2, 0.03], spine: [0.02, 0.27, -0.04], look: [0.95, -0.15], head: [0.06, 0.36, -0.03], left: HAND.hip, right: HAND.hangLoose, follow: 0, face: { blink: 0.25 } },
];
const DONE = { follow: 0, dream: 0, moon: 0, jiggle: "", exhale: 0 };
export const FULL = { ...DONE, hold: 1.15, turn: [0, -0.3, 0], spine: [-0.03, -0.38, 0], look: [-1.2, 0.2], head: [-0.04, -0.1, 0] };
export const FULL_LOW = { ...DONE, hold: 1.2, look: [0.1, 0.6], head: [-0.12, 0, 0.04] };
export const FULL_FRONT = { ...DONE, hold: 1, left: HAND.low, right: HAND.low, look: [0, -0.2], head: [0.04, 0, 0] };
export const BACK = [
  { ...DONE, hold: 0.7, speed: 0.7, exhale: 1, spine: [0.03, -0.12, 0], shrug: [-0.05, -0.05], look: [-0.7, 0.05], head: [0.05, 0, 0.04], left: HAND.hangLoose, right: { ...HAND.palmUp, at: [0.2, -0.06, 0.14] }, face: { blink: 0.5, ou: 0.3 } },
  { ...DONE, front: 1, hold: 0.5, speed: 1.2, look: [-0.4, 0], left: HAND.hangLoose, right: { ...HAND.palmUp, at: [0.12, -0.02, 0.2], curl: 0.75 } },
  { ...DONE, front: 1, hold: 1.7, speed: 0.7, look: [0.05, -0.15], head: [0.03, 0, 0], left: HAND.low, right: HAND.low },
];
export const RISE = { ...REST, ...HALF_SQUAT, hold: 0.8, speed: 0.85, hips: [0, -0.14, -0.03], spine: [0.22, 0, 0], left: HAND.low, right: HAND.low };

const T = (hold, more) => ({ hold, ...more });
const BENT = { ...HAND.quote, curl: [0.62, 0.62, 0.92, 0.92] };
const SNAP = { from: "chest", at: [0.135, 0.075, 0.2], elbow: [0.5, -1, -0.1], fingers: [-0.35, 0.9, 0.35], palm: [-0.85, -0.1, 0.4], curl: [0.3, 0.55, 0.8, 0.88], thumb: 0.75 };
const OVER = { from: "chest", at: [0.185, 0.115, 0.125], elbow: [0.6, -1, 0.1], fingers: [-0.25, 1, 0.1], palm: [-1, -0.1, -0.15], curl: 0.98, thumb: 0 };
const NAILS = { ...HAND.count, at: [0.05, 0.02, 0.21], palm: [0, 0, 1], curl: 0.4 }, TEAL = ["#2fd9b5", "#d9fff5"];
const SPEAKING = [
  { name: "open right", keys: [
    T([0.7, 1.1], { ...LEFT_LEG, right: HAND.offerIn, left: HAND.hangLoose, head: [0.02, 0.03, 0.05] }),
    T([0.7, 1.1], { ...LEFT_LEG, right: HAND.offer, left: HAND.hangLoose, head: [-0.02, -0.05, 0.03] }),
    T([0.6, 1], { ...LEFT_LEG, right: move(HAND.offerIn, [0.02, 0.03, 0]), left: HAND.hangLoose, head: [0.03, 0, 0.06] }),
  ] },
  { name: "open left", keys: [
    T([0.7, 1.1], { ...RIGHT_LEG, left: HAND.offerIn, right: HAND.hangLoose, head: [0.02, -0.03, -0.05] }),
    T([0.8, 1.2], { ...RIGHT_LEG, left: HAND.offer, right: HAND.hangLoose, head: [-0.02, 0.05, -0.04] }),
  ] },
  { name: "both open", keys: [
    T([0.6, 0.9], { left: HAND.offerIn, right: HAND.offerIn, spine: [0.02, 0, 0] }),
    T([0.9, 1.4], { left: HAND.offer, right: HAND.offer, spine: [-0.03, 0, 0], shrug: [0.05, 0.05], head: [-0.03, 0, 0.05] }),
  ] },
  { name: "about me", keys: [
    T([1, 1.5], { ...RIGHT_LEG, right: HAND.heart, left: HAND.hangLoose, head: [0.03, 0, -0.07] }),
    T([0.8, 1.2], { ...RIGHT_LEG, right: HAND.offer, left: HAND.hangLoose, head: [-0.01, 0, 0.02] }),
  ] },
  { name: "one thing", keys: [
    T([0.7, 1], { ...LEFT_LEG, right: HAND.count, left: HAND.hip, head: [0.02, 0, 0.05] }),
    T(0.4, { ...LEFT_LEG, right: move(HAND.count, [-0.01, -0.035, 0.03]), left: HAND.hip, head: [0.06, 0, 0.05] }),
    T([0.7, 1.2], { ...LEFT_LEG, right: HAND.count, left: HAND.hip, head: [0, 0.04, 0.03] }),
  ] },
  { name: "shape it", keys: [
    T([0.6, 0.9], { left: HAND.explain, right: HAND.explain, spine: [0.03, 0, 0] }),
    T([0.6, 0.9], { left: move(HAND.explain, [0.05, 0.01, -0.01]), right: move(HAND.explain, [0.05, 0.01, -0.01]), head: [0, 0.04, 0.04] }),
    T([0.6, 0.9], { left: move(HAND.explain, [0, -0.05, 0]), right: move(HAND.explain, [0, -0.05, 0]), head: [0.04, -0.03, -0.03] }),
  ] },
  { name: "lean in", keys: [
    T([1.2, 1.8], { ...LEFT_LEG, spine: [0.09, -0.05, -0.08], left: HAND.hip, right: HAND.offerIn, head: [-0.02, 0, 0.08] }),
    T([0.8, 1.2], { ...LEFT_LEG, spine: [0.02, -0.05, -0.09], left: HAND.hip, right: HAND.low, head: [0, 0, 0.02] }),
  ] },
  { name: "who knows", keys: [
    T([0.9, 1.3], { left: move(HAND.offer, [0.04, 0.03, -0.03]), right: move(HAND.offer, [0.04, 0.03, -0.03]), shrug: [0.2, 0.2], head: [0, 0, 0.13], face: { surprised: 0.25 } }),
    T([0.8, 1.2], { left: HAND.low, right: HAND.low, head: [0.02, 0, 0.02] }),
  ] },
  { name: "first and second", keys: [
    T(0.6, { ...LEFT_LEG, right: { ...HAND.count, curl: 0.9 }, left: HAND.hip, look: [-0.12, 0], head: [0.02, 0, 0.05] }),
    T([1.1, 1.6], { ...LEFT_LEG, right: { ...HAND.count, curl: [0.02, 0.85, 0.9, 0.9] }, left: HAND.hip, head: [0.03, 0, 0.06] }),
    T([1.1, 1.6], { ...RIGHT_LEG, right: { ...move(HAND.count, [0.02, 0.01, 0]), curl: [0.02, 0.02, 0.9, 0.9] }, left: HAND.hip, head: [0, 0.04, -0.04] }),
    T([0.9, 1.4], { ...RIGHT_LEG, right: { ...HAND.count, curl: [0.02, 0.02, 0.05, 0.9] }, left: HAND.hip, head: [0.04, 0, 0.03] }),
  ] },
  { name: "in quotes", keys: [
    T([0.8, 1.2], { ...LEFT_LEG, left: HAND.offerIn, right: HAND.offerIn, head: [0.02, 0, -0.04] }),
    T(0.45, { ...LEFT_LEG, left: HAND.quote, right: HAND.quote, head: [0.02, 0, 0.09] }),
    ...[0, 1].flatMap(() => [T(0.2, { ...LEFT_LEG, left: BENT, right: BENT, head: [0.04, 0, 0.1], speed: 1.5 }), T(0.24, { ...LEFT_LEG, left: HAND.quote, right: HAND.quote, head: [0.02, 0, 0.09], speed: 1.5 })]),
    T([0.8, 1.3], { ...LEFT_LEG, left: HAND.offer, right: HAND.offer, head: [-0.02, 0, 0.03] }),
  ] },
  { name: "a secret", keys: [
    T(0.7, { ...RIGHT_LEG, right: HAND.explain, left: HAND.hangLoose, look: [-0.35, 0], head: [0, 0, -0.04] }),
    T([1.8, 2.6], { ...LEFT_LEG, hips: [0.03, -0.01, 0.03], spine: [0.15, 0.06, -0.08], right: HAND.whisper, left: HAND.hip, head: [0.04, 0, -0.12], face: { blink: 0.15 } }),
    T([0.8, 1.2], { ...LEFT_LEG, right: HAND.offerIn, left: HAND.hip, spine: [-0.03, 0, 0], head: [-0.03, 0, 0.05] }),
  ] },
  { name: "wag a finger", keys: [
    T(0.6, { ...LEFT_LEG, right: HAND.count, left: HAND.hip, head: [0.03, 0, 0.06] }),
    T([1.2, 1.7], { ...LEFT_LEG, right: { ...HAND.count, path: [0.035, 0.004, 11] }, left: HAND.hip, spine: [0.04, 0, 0], head: [0.05, 0, 0.09] }),
    T([0.9, 1.3], { ...LEFT_LEG, right: HAND.offerIn, left: HAND.hip, head: [0, 0, -0.03] }),
  ] },
  { name: "thumbs up", keys: [
    T([0.8, 1.2], { ...RIGHT_LEG, right: HAND.offerIn, left: HAND.hangLoose, head: [0.02, 0, -0.03] }),
    T([1.3, 1.9], { ...RIGHT_LEG, right: HAND.thumbUp, left: HAND.hip, spine: [0.02, 0.04, 0.06], head: [0.05, 0, 0.12] }),
    T([0.8, 1.2], { ...RIGHT_LEG, right: HAND.explain, left: HAND.hip, head: [0, 0, 0.02] }),
  ] },
  { name: "show a slide", keys: [
    T(0.9, { ...LEFT_LEG, holo: "slide", right: { ...HAND.sweep, at: [0.25, 0.08, 0.16] }, left: HAND.hangLoose, look: [-0.4, 0.05], head: [0, 0, 0.04] }),
    T([1.3, 1.9], { ...LEFT_LEG, holo: "slide", right: { ...HAND.offer, at: [0.2, -0.05, 0.19] }, left: HAND.hip, spine: [0, -0.1, 0], look: [-0.15, 0], head: [0.02, 0, 0.03] }),
    T([1.2, 1.7], { ...LEFT_LEG, holo: "slide", right: { ...HAND.trace, at: [0.2, 0.05, 0.22] }, left: HAND.hip, spine: [0, -0.12, 0], look: [-0.5, 0], head: [0, 0, 0.06] }),
    T([1.3, 1.9], { ...RIGHT_LEG, holo: "slide", right: { ...HAND.offer, at: [0.21, -0.04, 0.18] }, left: HAND.offerIn, look: [0, 0], head: [0.03, 0, -0.04] }),
  ] },
  { name: "arms folded, one hand out", keys: [
    T([1.2, 1.8], { ...LEFT_LEG, left: HAND.foldUnder, right: HAND.fold, head: [0.02, 0, 0.06] }),
    T([0.9, 1.3], { ...LEFT_LEG, left: HAND.foldUnder, right: HAND.offerIn, head: [-0.01, 0, 0.02] }),
    T([0.8, 1.2], { ...LEFT_LEG, left: HAND.foldUnder, right: HAND.explain, head: [0.04, 0, 0.08] }),
    T([1.2, 1.7], { ...RIGHT_LEG, left: HAND.foldUnder, right: HAND.fold, head: [0.02, 0.04, -0.05] }),
  ] },
  { name: "snap her fingers", keys: [
    T(0.65, { ...LEFT_LEG, right: SNAP, left: HAND.hip, head: [0.03, 0, 0.05] }),
    T(0.16, { ...LEFT_LEG, speed: 2, right: move(SNAP, [0.004, 0.022, 0.012], { curl: [0.1, 0.35, 0.92, 0.95], thumb: 0.3 }), left: HAND.hip, spine: [-0.02, 0, -0.105], head: [-0.01, 0, 0.06] }),
    T([0.7, 1], { ...LEFT_LEG, crack: "right", right: move(HAND.point, [0.02, 0, -0.02]), left: HAND.hip, head: [0.01, 0.03, 0.08], face: { blink: 0.25 } }),
    T([0.6, 0.9], { ...LEFT_LEG, right: HAND.offerIn, left: HAND.hip, head: [0.03, 0, 0.04] }),
  ] },
  { name: "brush it aside", keys: [
    T(0.85, { ...RIGHT_LEG, right: move(HAND.across, [0.09, -0.04, -0.01]), left: HAND.hangLoose, spine: [0.02, 0.14, 0.08], look: [0.15, -0.1], head: [0.04, 0.03, -0.04], follow: 0.6 }),
    T(0.5, { ...RIGHT_LEG, speed: 1.35, right: { ...HAND.sweep, at: [0.24, 0.02, 0.14] }, left: HAND.hangLoose, spine: [0, -0.1, 0.1], look: [-0.3, -0.05], head: [0, -0.05, -0.08], follow: 0.3, face: { blink: 0.55 } }),
    T([0.7, 1.1], { ...RIGHT_LEG, right: HAND.hangLoose, left: HAND.hip, head: [0.01, 0, -0.06], face: { blink: 0.3 } }),
  ] },
  { name: "a thumb over her shoulder", keys: [
    T(0.5, { ...LEFT_LEG, right: move(OVER, [-0.02, -0.04, 0.05]), left: HAND.hip, look: [-0.25, 0.05], head: [0, -0.03, 0.02], follow: 0.4 }),
    T([0.5, 0.7], { ...LEFT_LEG, right: OVER, left: HAND.hip, spine: [-0.02, -0.12, -0.1], look: [-0.5, 0.08], head: [-0.02, -0.06, 0.05], follow: 0.2 }),
    T(0.28, { ...LEFT_LEG, right: move(OVER, [0.012, 0.01, -0.025]), left: HAND.hip, spine: [-0.02, -0.14, -0.1], look: [-0.15, 0.05], head: [-0.03, 0, 0.07], follow: 0.7 }),
    T([0.6, 0.9], { ...LEFT_LEG, right: OVER, left: HAND.hip, spine: [-0.01, -0.1, -0.1], head: [0.01, 0, 0.07] }),
  ] },
  { name: "underline it", keys: [
    T(1, { ...LEFT_LEG, right: { ...INKING, at: [0.0, 0.075, 0.25] }, left: HAND.hip, look: [0, 0.05], head: [0.03, 0.03, 0.03], follow: 0.4 }),
    T(0.7, { ...LEFT_LEG, speed: 1.1, draw: "right", ink: TEAL, right: { ...INKING, at: [0.205, 0.075, 0.24] }, left: HAND.hip, spine: [0, -0.1, -0.105], look: [-0.3, 0.05], head: [0.02, -0.03, 0.04], follow: 0.3 }),
    T([0.8, 1.2], { ...LEFT_LEG, draw: "hold", ink: TEAL, right: move(HAND.offerIn, [0.05, 0.02, -0.02]), left: HAND.hip, head: [0.02, 0, 0.07] }),
    T(0.5, { ...LEFT_LEG, right: HAND.hangLoose, left: HAND.hip }),
  ] },
  { name: "keep it in mind", keys: [
    T(0.7, { ...RIGHT_LEG, right: HAND.temple, left: HAND.foldUnder, head: [0.03, 0, -0.05] }),
    ...[0, 1].flatMap(() => [T(0.16, { ...RIGHT_LEG, speed: 1.6, right: move(HAND.temple, [0.018, 0.004, 0.004]), left: HAND.foldUnder, head: [0.03, 0, -0.05] }), T(0.17, { ...RIGHT_LEG, speed: 1.6, right: move(HAND.temple, [-0.004, 0, 0]), left: HAND.foldUnder, head: [0.045, 0.01, -0.06] })]),
    T([0.8, 1.2], { ...RIGHT_LEG, right: HAND.temple, left: HAND.foldUnder, head: [0.02, 0, -0.08], face: { blink: 0.3 } }),
    T([0.5, 0.8], { ...RIGHT_LEG, right: HAND.offerIn, left: HAND.foldUnder, head: [0.02, 0, -0.03] }),
  ] },
  { name: "her nails meanwhile", keys: [
    T([1.3, 1.8], { ...LEFT_LEG, right: NAILS, left: HAND.foldUnder, look: [-0.12, -0.28], head: [0.07, 0, 0.09], follow: 0, face: { blink: 0.25 } }),
    T([0.8, 1.2], { ...LEFT_LEG, right: move(NAILS, [0.02, 0.01, 0.02]), left: HAND.foldUnder, look: [0, 0.05], head: [0, 0, 0.1], follow: 0.8, face: { blink: 0.2 } }),
    T([1, 1.4], { ...LEFT_LEG, right: { ...NAILS, at: [0.08, 0.04, 0.25], palm: [0, 0, -1], curl: 0.08 }, left: HAND.foldUnder, look: [-0.18, -0.15], head: [0.03, 0, 0.11], follow: 0, face: { blink: 0.3 } }),
  ] },
  { name: "half turned away", keys: [
    T([1.6, 2.2], { ...LEFT_LEG, turn: [0, 0.3, 0.05], spine: [-0.02, 0.36, -0.08], left: HAND.hip, right: HAND.hangLoose, head: [0.02, 0.1, 0.09], face: { blink: 0.3 } }),
    T([1, 1.5], { ...LEFT_LEG, turn: [0, 0.3, 0.05], spine: [-0.01, 0.32, -0.08], left: HAND.hip, right: move(HAND.offerIn, [0.02, -0.02, -0.02]), head: [0, 0.06, 0.05] }),
    T(0.7, { ...LEFT_LEG, left: HAND.hip, right: HAND.hangLoose, speed: 0.85 }),
  ] },
  { name: "a hand to her forehead", keys: [
    T(1, { ...RIGHT_LEG, right: HAND.forehead, left: HAND.foldUnder, spine: [0.05, 0.05, 0.1], look: [0, -0.2], head: [0.11, 0, 0.05], follow: 0.1, face: { blink: 0.9 } }),
    T([1, 1.4], { ...RIGHT_LEG, exhale: 1, right: HAND.forehead, left: HAND.foldUnder, spine: [0.07, 0.05, 0.1], shrug: [-0.05, -0.05], look: [0, -0.25], head: [0.13, -0.05, 0.06], follow: 0, face: { blink: 0.85 } }),
    T([0.8, 1.2], { ...RIGHT_LEG, right: HAND.offer, left: HAND.foldUnder, head: [0.02, 0, -0.05], face: { blink: 0.35 } }),
  ] },
  { name: "at ease", keys: [
    T([1.4, 2.2], { ...LEFT_LEG, left: HAND.hip, right: HAND.low, head: [0, 0.03, 0.06] }),
    T([0.8, 1.2], { ...LEFT_LEG, left: HAND.hip, right: HAND.offerIn, head: [0.02, -0.03, 0.03] }),
  ] },
];
// Between sentences.
export const PAUSE = { ...REST, left: HAND.clasp, right: move(HAND.clasp, [0, 0.02, 0.012]), head: [0.01, 0, 0.04] };

// Left and right exchanged.
const SIDED = ["plug", "target", "view", "deep"];
export const canFlip = (m) => !m.oneSided && !m.keys.some((k) => SIDED.some((name) => k[name]));
export function flip(key) {
  const k = { ...REST, ...key }, other = { left: "right", right: "left" }, turn = ([a, b, c]) => [a, -b, -c], side = (v) => other[v] || v;
  return { ...k, mirror: !k.mirror, hips: [-k.hips[0], k.hips[1], k.hips[2]], turn: turn(k.turn), spine: turn(k.spine), head: turn(k.head), look: [-k.look[0], k.look[1]], shrug: [k.shrug[1], k.shrug[0]],
    left: k.right, right: k.left, leftFoot: k.rightFoot, rightFoot: k.leftFoot, jiggle: side(k.jiggle), draw: side(k.draw), crack: side(k.crack), grab: side(k.grab), duck: side(k.duck), pen: side(k.pen), spinner: side(k.spinner), lighter: side(k.lighter), moon: k.moon && -k.moon, slide: k.slide && -k.slide,
    ghost: k.ghost && { ...flip({ ...k.ghost, mirror: true }), at: [-k.ghost.at[0], k.ghost.at[1], k.ghost.at[2]] },
    ghosts: k.ghosts && k.ghosts.map((g) => g && ({ ...flip({ ...g, mirror: true }), at: [-g.at[0], g.at[1], g.at[2]], yaw: -g.yaw })) };
}

// Her small copies at their posts, see withCrew() in main.js. mirrored: she sent them the other way round.
export const atPosts = (step, mirrored) => (mirrored ? flip({ ghosts: copies(step) }).ghosts : copies(step));

for (const m of STANDBY) m.keys = m.keys.flatMap((k) => (typeof k === "string" ? STANDBY.find((o) => o.name === k).keys : [k]));
export const WORN = STANDBY.find((m) => m.name === "worn out");
export const STATES = { standby: STANDBY, listening: LISTENING, thinking: THINKING, coding: WORKING, speaking: SPEAKING };

const RED = { ...JACK, holo: "alarm", alarm: 1 };
const FLINCH = { ...RED, hold: 0.45, speed: 1.7, hips: [0, 0.01, -0.015], spine: [-0.1, 0, 0], shrug: [0.12, 0.12], left: HAND.guard, right: HAND.guard, face: { surprised: 0.85, oh: 0.35 } };
const HURRY = { type: move(HAND.type, [0, 0.01, 0.015], { work: 1.6, typing: 1.7 }), face: { angry: 0.65, ee: 0.15 } };
const SIGH = [
  { ...RED, hold: 0.8, spine: [-0.07, 0, 0], shrug: [0.17, 0.17], left: HAND.hangLoose, right: HAND.hangLoose, head: [-0.05, 0, 0.03], look: [0, 0.15], face: { blink: 0.55, oh: 0.12 } },
  { ...RED, hold: 1.5, speed: 0.85, exhale: 1, hips: [0, -0.014, 0], spine: [0.13, 0, 0.02], shrug: [-0.09, -0.09], left: HAND.hangLoose, right: HAND.hangLoose, head: [0.2, 0, 0.1], look: [0, -0.3], face: { blink: 0.92, ou: 0.5 } },
];
export const ALARMS = [
  [
    FLINCH, ...SIGH,
    { ...RED, hold: 1.4, speed: 1.2, spine: [0.08, 0, 0], left: HURRY.type, right: HURRY.type, look: [-0.25, -0.1], head: [0.06, 0, 0.04], face: HURRY.face },
    { ...RED, hold: 0.7, speed: 1.3, slide: 1, spine: [0.03, 0.1, 0], left: HURRY.type, right: move(HAND.touch, [-0.1, 0.02, 0.02]), look: [0.3, 0], face: HURRY.face },
    { ...JACK, holo: "desk", hold: 1.2, left: HAND.type, right: HAND.low, spine: [-0.02, 0, 0], head: [-0.02, 0, 0.07] },
  ],
  [
    FLINCH,
    { ...RED, ...LEFT_LEG, hold: 1.1, left: HAND.hangLoose, right: HAND.forehead, spine: [0.07, -0.05, -0.08], head: [0.13, 0, 0.1], look: [0, -0.2], face: { angry: 0.35, blink: 0.75 } },
    { ...SIGH[1], ...LEFT_LEG, spine: [0.13, -0.05, -0.08], right: HAND.forehead },
    { ...RED, hold: 1.5, speed: 1.2, spine: [0.08, 0, 0], left: HURRY.type, right: HURRY.type, look: [0.1, -0.15], head: [0.06, 0, 0], face: HURRY.face },
    { ...JACK, holo: "desk", hold: 1.2, left: HAND.type, right: HAND.type, head: [0, 0, 0.05], face: { think: 0.5 } },
  ],
];

export const JACK_IN = [
  { hold: 0.6, speed: 1.45, right: HAND.deck, look: [0.2, -0.5], head: [0.07, 0, 0.04], spine: [0.05, 0.06, 0], follow: 0 },
  { hold: 0.56, speed: 1.35, plug: "hand", right: move(HAND.port, [0.03, 0, 0.02]), look: [0.15, -0.15], head: [0.04, 0.12, 0.15], follow: 0 },
  { hold: 0.34, speed: 1.8, plug: "in", right: HAND.port, shrug: [0.04, 0.09], spine: [0.05, -0.02, 0.03], head: [0.09, 0.06, 0.16], look: [0.05, -0.2], follow: 0, face: { wince: 0.6 } },
  { hold: 0.5, plug: "in", exhale: 1, right: HAND.port, spine: [0.03, 0, 0.02], head: [0.05, 0, 0.09], look: [0, -0.15], follow: 0, face: { blink: 0.4, angry: 0.2 } },
  { hold: 0.65, plug: "in", holo: "small", left: { ...HAND.touch, at: [0.035, 0.03, 0.225], curl: 0.45 }, right: { ...HAND.touch, at: [0.035, 0.03, 0.225], curl: 0.45 }, head: [0.02, 0, 0], follow: 0, face: { blink: 0.2 } },
  { hold: 1, plug: "in", holo: "wide", left: { ...HAND.touch, at: [0.19, 0.06, 0.18], curl: 0.08 }, right: { ...HAND.touch, at: [0.19, 0.06, 0.18], curl: 0.08 }, spine: [-0.03, 0, 0], look: [0, 0.05], follow: 0 },
];

const ON_ARM = { from: "chest", at: [-0.131, 0.144, 0.089], elbow: [0.46, 0.1, 0.656], fingers: [-0.38, -0.11, -0.92], palm: [0.7, -0.23, -0.67], curl: 0.42, thumb: 0.3, stay: 1 };
const HANGS = { from: "hips", at: [0.218, -0.01, 0.129], elbow: [0.6, 0, -1], fingers: [-0.05, -1, 0.3], palm: [-0.9, 0, -0.3], curl: 0.4 };
const FIST = { curl: [1, 1, 1, 1], thumb: 0.7 };
const ON_SHOULDER = { from: "chest", at: [-0.1, 0.18, 0.12], elbow: [0.7, -0.3, 0.8], fingers: [-0.5, 0.2, -0.83], palm: [0.15, -0.6, -0.45], curl: 0.35, thumb: 0.3, stay: 1 };
const COOL = { follow: 0.4 }, CROSS = { angry: 0.5, blink: 0.2, flat: 1 }, DRY = { angry: 0.35, blink: 0.36, flat: 1 }, GLARE = { angry: 0.65, blink: 0.1, flat: 1 }, FURY = { angry: 0.95, blink: 0.04, flat: 1 };
const LET_GO = { ...COOL, hold: 0.4, speed: 1.15, left: HAND.hangLoose, right: { ...HAND.low, at: [0.06, -0.06, 0.24], elbow: [0.35, -1, 0.05] }, follow: 1, face: DRY };
const HUG_LOW = { from: "chest", at: [-0.035, -0.075, 0.15], elbow: [0.9, -0.5, 0.1], fingers: [-1, -0.05, -0.1], palm: [0, 0, -1], curl: 0.3 };
const ON_DECK = { from: "hips", at: [0.17, 0.13, 0.17], elbow: [0.9, 0.1, -0.4], fingers: [-0.25, -0.9, 0.2], palm: [-0.35, -0.1, -0.95], curl: 0.3 };
// near: the hand on the clicked side. away: turns her head from it.
const GUN = { from: "chest", at: [0.135, 0.13, 0.225], elbow: [0.6, -1, 0], fingers: [0.42, 0.8, 0.35], palm: [-0.8, 0.45, -0.1], curl: [0.02, 0.72, 0.88, 0.92], thumb: 0 };
const BLOW = { from: "head", at: [0.052, -0.125, 0.155], elbow: [0.5, -1, 0.3], fingers: [-0.2, 1, 0.05], palm: [-0.85, 0, -0.5], curl: [0.02, 0.75, 0.88, 0.92], thumb: 0.2 };
const SCOLD = { ...LEFT_LEG, left: HAND.hip, spine: [0.06, -0.04, -0.05], face: { angry: 0.5 } };
export const REACTIONS = {
  wave: [{ hold: 2.2, right: HAND.wave, head: [-0.03, 0, 0.02], follow: 0 }, { hold: 0.5, head: [-0.03, 0, 0], follow: 0 }],
  startle: [
    { hold: 0.3, speed: 1.9, hips: [0, 0.014, -0.012], spine: [-0.1, 0, 0], shrug: [0.13, 0.13], leftFoot: [0, 0, 0, 0.2, 0, 0], rightFoot: [0, 0, 0, 0.2, 0, 0], left: HAND.guard, right: HAND.guard, head: [-0.05, 0, 0], away: 0.1, face: { surprised: 0.75, oh: 0.35 } },
    { hold: 0.55, speed: 1.15, hips: [0, -0.03, -0.015], spine: [0.02, 0, 0], shrug: [0.07, 0.07], left: HAND.guard, right: HAND.guard, away: 0.08, face: { surprised: 0.5, oh: 0.1 } },
    { hold: 1.5, hips: [0, -0.006, 0], spine: [0.02, 0, 0], left: HAND.hangLoose, right: HAND.heart, head: [0.05, 0, 0.06], face: { angry: 0.15 } },
  ],
  startleAgain: [
    { hold: 0.3, speed: 1.6, hips: [0, 0.006, -0.01], spine: [-0.07, 0, 0], shrug: [0.1, 0.1], left: HAND.guard, right: HAND.guard, away: 0.1, face: { surprised: 0.45, angry: 0.2 } },
    { ...SCOLD, hold: 0.75, right: HAND.point, head: [0.04, 0, 0.06] },
    { ...SCOLD, hold: 0.3, right: move(HAND.point, [-0.02, -0.03, 0.02]), head: [0.08, 0, 0.06] },
    { ...SCOLD, hold: 0.32, right: HAND.point, head: [0.04, 0, 0.05] },
    { ...SCOLD, hold: 0.3, right: move(HAND.point, [-0.02, -0.03, 0.02]), head: [0.08, 0, 0.06] },
    { ...SCOLD, hold: 0.9, right: HAND.hip, spine: [0.02, 0, -0.03], head: [0.02, 0, 0.08], face: { angry: 0.35 } },
  ],
  poke: [
    { hold: 0.32, speed: 1.8, spine: [-0.05, 0, 0], shrug: [0.09, 0.09], away: 0.32, head: [-0.03, 0, 0], face: { blink: 0.9, surprised: 0.3 } },
    { hold: 0.9, near: HAND.cheek, spine: [-0.03, 0, 0], away: 0.16, face: { surprised: 0.4 } },
    { hold: 1.7, near: HAND.cheek, spine: [0.03, 0, 0], away: 0.03, head: [0.04, 0, 0], face: { angry: 0.4 } },
  ],
  pokeAgain: [
    { hold: 0.35, speed: 1.7, spine: [-0.05, 0, 0], shrug: [0.1, 0.1], away: 0.34, near: HAND.cheek, face: { blink: 0.9, angry: 0.3 } },
    { ...SCOLD, hold: 0.8, right: HAND.point, head: [0.03, 0, 0.05] },
    { ...SCOLD, hold: 0.32, right: move(HAND.point, [0.03, 0, 0]), head: [0.04, 0.07, 0.03] },
    { ...SCOLD, hold: 0.32, right: move(HAND.point, [-0.03, 0, 0]), head: [0.04, -0.07, 0.05] },
    { ...SCOLD, hold: 0.32, right: move(HAND.point, [0.03, 0, 0]), head: [0.04, 0.07, 0.03] },
    { ...SCOLD, hold: 0.7, right: HAND.hip, head: [0.03, 0, 0.06], face: { angry: 0.35 } },
  ],
  duck: [
    { hold: 0.4, speed: 1.6, hips: [0, -0.055, -0.01], spine: [0.08, 0, 0], shrug: [0.2, 0.2], head: [0.17, 0, 0], follow: 0.2, face: { blink: 0.95 } },
    { hold: 0.8, hips: [0, -0.03, 0], shrug: [0.1, 0.1], head: [0.05, 0, 0.05], look: [0, 0.32], follow: 0.3, face: { blink: 0.1 } },
    { hold: 1.5, near: HAND.hair, head: [0, 0, 0.07], away: 0.06, face: { angry: 0.35 } },
  ],
  step: [
    { hold: 0.55, speed: 1.3, head: [0.2, 0, 0], look: [0, -0.35], follow: 0, spine: [0.05, 0, 0], face: { surprised: 0.35 } },
    { hold: 0.6, hips: [-0.03, -0.012, -0.03], leftFoot: [0.055, 0.02, -0.06, 0.3, 0, 0.1], spine: [0.03, 0, 0.04], left: HAND.hangLoose, right: HAND.hangLoose, face: { angry: 0.2 } },
    { hold: 1.6, left: HAND.hip, right: HAND.hip, spine: [0.03, 0, 0], head: [0.03, 0, 0.07], face: { angry: 0.42 } },
  ],
  shot: [
    { ...LEFT_LEG, target: 1, hold: 0.75, left: HAND.hip, right: { ...HAND.explain, at: [0.13, 0, 0.2] }, look: [-0.4, 0.15], head: [0, -0.05, 0.03], follow: 0, face: { blink: 0.25 } },
    { ...LEFT_LEG, target: 1, hold: 0.7, speed: 1.2, left: HAND.hip, right: GUN, spine: [0, -0.12, -0.1], look: [-0.5, 0.22], head: [0, -0.06, 0.08], follow: 0, face: { wink: 0.9 } },
    { ...LEFT_LEG, target: 1, shot: 1, hold: 0.22, speed: 2.2, left: HAND.hip, right: move(GUN, [0.012, 0.05, -0.035], { fingers: [0.2, 1, 0.12] }), spine: [-0.03, -0.12, -0.1], look: [-0.5, 0.22], head: [-0.02, -0.06, 0.07], follow: 0, face: { blink: 0.4 } },
    { ...LEFT_LEG, hold: 0.55, left: HAND.hip, right: GUN, spine: [0, -0.1, -0.1], look: [-0.45, 0.18], head: [0, -0.05, 0.06], follow: 0, face: { blink: 0.25 } },
    { ...LEFT_LEG, hold: 0.6, left: HAND.hip, right: BLOW, look: [-0.1, -0.15], head: [0.04, -0.05, 0.05], follow: 0, face: { blink: 0.4 } },
    { ...LEFT_LEG, exhale: 1, hold: 0.75, left: HAND.hip, right: BLOW, look: [-0.1, -0.15], head: [0.06, -0.05, 0.05], follow: 0, face: { ou: 0.8, blink: 0.5 } },
    { ...LEFT_LEG, hold: 0.6, left: HAND.hip, right: HAND.hangLoose, head: [0.02, 0, 0.05], follow: 0.5 },
  ],
  chase: [
    { hold: 1.7, speed: 1.9, follow: 1.25, head: [0, 0, 0], face: { blink: 0.05 } },
    { hold: 0.5, follow: 0.4, head: [0.02, 0, 0], face: { blink: 0.8 } },
    { ...LEFT_LEG, hold: 1.9, turn: [0, 0.16, 0.05], spine: [0, 0.2, -0.08], left: HAND.foldUnder, right: HAND.fold, look: [0.6, 0.12], head: [-0.02, 0.12, 0.05], follow: 0, face: { blink: 0.45 } },
    { ...LEFT_LEG, hold: 0.8, left: HAND.foldUnder, right: HAND.fold, look: [0.15, 0], head: [0.01, 0, 0.06], follow: 0.4, face: { blink: 0.35 } },
  ],
  glance: [
    { hold: 0.5, speed: 1.2, follow: 1, look: [0, 0], head: [0.01, 0, 0.02], face: { blink: 0.2 } },
    { hold: 1.4, follow: 1, look: [0, 0], head: [0.01, 0, 0.07], face: { think: 0.85 } },
    { hold: 0.5, follow: 0.7, head: [0.03, 0, 0.04], face: { blink: 0.3 } },
  ],
  sulk: [
    { hold: 2.2, turn: [0, -0.32, 0.03], spine: [0, -0.3, -0.04], left: HAND.foldUnder, right: HAND.fold, head: [-0.03, -0.2, -0.05], look: [-0.45, 0.05], follow: 0, face: { angry: 0.3, blink: 0.35 } },
    { hold: 1.1, turn: [0, -0.32, 0.03], spine: [0, -0.3, -0.04], left: HAND.foldUnder, right: HAND.fold, head: [0, -0.34, -0.04], look: [0.12, 0], follow: 0, face: { angry: 0.2 } },
    { hold: 0.9, turn: [0, -0.3, 0.03], spine: [0, -0.3, -0.04], left: HAND.foldUnder, right: HAND.fold, head: [-0.03, -0.2, -0.05], look: [-0.45, 0.08], follow: 0, face: { angry: 0.25, blink: 0.9 } },
  ],
};

// What she does when touched. again: not the first time; level: after so many touches; still: she does not start; last: that is the end of it;
// one: needs a certain hand, so it is not mirrored.
const again = (times, ...keys) => Array.from({ length: times }, () => keys).flat();
const ON_HEAD = { from: "head", at: [0.14, 0.18, 0.05], stay: 1, elbow: [1, -0.35, 0.45], fingers: [-0.86, 0.46, -0.2], palm: [-0.45, -0.88, -0.1], curl: 0.24, thumb: 0.2 };
const STOP = { from: "chest", at: [0.1, 0.09, 0.31], elbow: [0.6, -1, -0.1], fingers: [-0.05, 1, 0.12], palm: [-0.05, 0, 1], curl: 0.05, thumb: 0.05 };
const SHIELD = { from: "chest", at: [-0.05, 0.13, 0.15], elbow: [0.7, -1, 0.15], fingers: [-0.8, 0.6, -0.05], palm: [0, 0, -1], curl: 0.22, thumb: 0.2 };
const SHIELD_TOO = { ...SHIELD, at: [-0.05, 0.105, 0.185] };
const LAP = { from: "hips", at: [0.06, 0.077, 0.175], elbow: [1, 0.1, -0.5], fingers: [-0.7, -0.75, 0], palm: [0, 0.1, -1], curl: 0.25, thumb: 0.2 };
const LAP_TOO = { ...LAP, at: [0.06, 0.1, 0.205] };
const BACK_OFF = { hips: [-0.022, -0.012, -0.045], leftFoot: [0, 0.01, 0.03, 0.12, 0.08, 0.16], rightFoot: [0, 0.02, -0.045, 0.08, 0.14, 0.04] };
const WARNING = [
  { hold: 0.9, wire: 1, right: { ...HAND.count, at: [0.15, 0.12, 0.2], palm: [0.3, 0, 1], curl: [0.1, 0.35, 0.6, 0.7] }, left: HAND.hip, head: [0.05, 0, 0.05], follow: 1, face: GLARE },
  { hold: 0.6, speed: 1.1, wire: 1, cut: 3, hips: [-0.02, 0.006, -0.01], turn: [0, -0.1, -0.02], right: WIND, left: HAND.low, spine: [-0.05, -0.4, 0.06], shrug: [0, 0.06], head: [0.04, 0.1, 0], follow: 1, face: GLARE },
  { hold: 0.2, speed: 3.2, wire: 1, cut: 1, hips: [0.03, -0.016, 0.02], turn: [0, 0.12, 0.03], spine: [0.07, 0.46, -0.04], right: WHIP, left: HAND.aside, shrug: [0.06, 0], follow: 0.5, face: { angry: 0.6, blink: 0.1, flat: 1 } },
  { hold: 0.45, speed: 1.1, wire: 1, cut: 1, hips: [0.03, -0.014, 0.016], turn: [0, 0.13, 0.03], spine: [0.06, 0.5, -0.04], right: move(WHIP, [0.03, -0.05, -0.03]), left: HAND.aside, shrug: [0.06, 0], follow: 0.5, face: { angry: 0.6, blink: 0.1, flat: 1 } },
  { ...LEFT_LEG, hold: 1.7, speed: 0.85, wire: 1, right: move(HAND.sweep, [-0.06, -0.08, 0.1]), left: HAND.hip, head: [0.02, 0, 0.09], follow: 1, face: { angry: 0.4, blink: 0.15, flat: 1 } },
  { ...LEFT_LEG, hold: 0.7, right: HAND.hangLoose, left: HAND.hip },
];
const NO_NO = (times, more) => again(times, { ...COOL, hold: 0.27, speed: 1.35, right: move(HAND.count, [0.03, 0.03, 0.05]), head: [0.03, 0.05, 0.06], follow: 1, face: GLARE, ...more }, { ...COOL, hold: 0.27, speed: 1.35, right: move(HAND.count, [-0.02, 0.03, 0.05]), head: [0.03, -0.05, 0.05], follow: 1, face: GLARE, ...more });
const START = { surprised: 1, oh: 0.5 };
const HUG_TOO = move(HUG_LOW, [0.005, 0.03, 0.03]);
const TWITCH = (times) => again(times, { hold: 0.19, speed: 1.5, hips: [-0.012, -0.012, -0.045], spine: [0.17, -0.02, 0.06], shrug: [0.06, 0.09], left: HUG_LOW, right: HUG_TOO, head: [0.03, 0, 0.06], look: [0, -0.2], follow: 0 },
  { hold: 0.19, speed: 1.5, hips: [0.004, -0.022, -0.06], spine: [0.24, -0.08, -0.01], shrug: [0.11, 0.07], left: HUG_LOW, right: HUG_TOO, head: [0.05, 0, 0.01], look: [0, -0.2], follow: 0 });
const ON_THIGH = { from: "hips", at: [0.12, 0.05, 0.16], elbow: [1, 0, -0.5], fingers: [-0.25, -0.95, 0.05], palm: [0, 0.05, -1], curl: 0.2, thumb: 0.2 };
const SCORN = { angry: 0.5, blink: 0.34, flat: 1 };
const LOOK_AT_THIS = [
  { ...COOL, hold: 0.75, speed: 0.85, left: HAND.hangLoose, right: HAND.hangLoose, head: [0.12, 0.03, -0.02], look: [0.12, -0.42], follow: 0, face: { blink: 0.35 } },
  { ...LEFT_LEG, hold: 0.8, speed: 0.8, left: HAND.hip, right: HAND.hangLoose, head: [-0.05, -0.05, 0.14], look: [0, 0.05], follow: 0.6, face: { ...SCORN, ih: 0.15 } },
  { ...LEFT_LEG, hold: 0.5, speed: 0.9, left: HAND.hip, right: HAND.hangLoose, head: [0.03, -0.03, 0.12], look: [0, -0.35], follow: 0, face: SCORN },
  { ...LEFT_LEG, hold: 1.3, speed: 0.8, left: HAND.hip, right: HAND.hangLoose, head: [-0.06, 0, 0.1], look: [0, 0.08], follow: 0.7, face: SCORN },
];
const STARE = [
  { ...COOL, hold: [1.7, 2.4], speed: 0.8, turn: [0, -0.1, 0], left: HAND.hangLoose, right: HAND.hangLoose, head: [0.04, 0.1, 0.03], follow: 1, face: { angry: 0.55, blink: 0.34 } },
  { ...COOL, hold: 1, speed: 0.8, left: HAND.hangLoose, right: HAND.hangLoose, head: [0.01, -0.16, 0.02], look: [-0.5, 0.08], follow: 0, face: { blink: 0.5 } },
];
// own, other: the hands that cover the place; start: what the touch does; blow: where the striking hand ends; down: how far she looks down;
// tender: she blushes.
const onBody = ({ own, other, start, tender, blow, down }) => {
  const first = (more) => ({ hold: 0.5, speed: tender ? 1.9 : 1.6, left: own, right: other, look: [0, down], follow: 0, ...start, ...(tender ? { blush: 1, face: START } : { face: CROSS }), ...more });
  const strike = { ...LEFT_LEG, hold: 0.4, speed: tender ? 2.25 : 2.1, spine: [start.spine[0] * 0.5, tender ? -0.3 : -0.18, -0.06], left: { ...HAND.sweep, at: blow }, look: [0.15, down], follow: 0.3, face: GLARE };
  const stands = (face, more) => ({ ...COOL, ...LEFT_LEG, hold: 1.2, speed: 0.95, left: HAND.hip, right: HAND.hangLoose, head: [0.04, 0, 0.06], follow: 1, face, ...more });
  const jab = (hold, face, more) => ({ ...LEFT_LEG, hold, speed: 2.4, hips: [0.03, -0.012, 0.015], spine: [0.17, 0.02, -0.05], right: { ...HAND.point, at: [0.07, 0.05, 0.32] }, head: [0.02, 0, 0.02], follow: 1, face, ...more });
  const same = [
    { name: "cover up", keys: [first(), { ...BACK_OFF, hold: 1.6, speed: 1.1, turn: [0, -0.26, 0], spine: [start.spine[0] * 0.55, -0.1, -0.02], shrug: [0.07, 0.07], left: own, right: other, head: [0.06, 0.18, 0.04], follow: 1, face: tender ? FURY : GLARE }, stands(SCORN, { left: own })] },
    { name: "hands off", keys: [first(), { ...strike, right: other }, ...NO_NO(2, { ...BACK_OFF, left: own, spine: [0.05, 0.05, 0] }), stands(GLARE)] },
    { name: "a cold stare", still: 1, again: 1, keys: STARE },
    { name: "look at this one", still: 1, again: tender, keys: LOOK_AT_THIS },
    { name: "strike it away", still: 1, again: 1, keys: [{ ...strike, right: HAND.hangLoose }, stands(GLARE)] },
  ];
  if (!tender) return [...same,
    { name: "no, no", keys: [first({ right: HAND.guard }), ...NO_NO(3, { ...BACK_OFF, left: own, spine: [0.04, 0.03, 0] }), stands(SCORN, { left: own, right: HAND.hip })] },
    { name: "a hand on it and a look", keys: [first({ right: HAND.hangLoose }), { ...BACK_OFF, hold: 1.9, speed: 0.9, turn: [0, -0.16, 0], spine: [0.02, -0.06, 0], left: own, right: HAND.hangLoose, head: [0.02, 0.1, 0.07], follow: 1, face: SCORN }, stands(DRY)] },
    { name: "tell whoever it is off", keys: [first({ hold: 0.4, right: HAND.guard }), jab(0.45, { angry: 0.6, aa: 0.18, flat: 1 }, { left: HAND.hip, speed: 1.7, spine: [0.1, 0.02, -0.05] }), stands(GLARE, { right: { ...HAND.count, at: [0.11, 0.06, 0.2] } })] },
  ];
  const BLOW = { angry: 1, aa: 0.2, flat: 1 }, clenched = { ...HAND.hangLoose, ...FIST };
  return [...same,
    { name: "slap", keys: [first(),
      { ...BACK_OFF, hold: 0.24, speed: 2.2, spine: [0, -0.4, 0], left: own, right: { ...HAND.whipUp, at: [0.26, 0.2, 0.02], curl: 0.08 }, head: [0.04, 0.2, 0], follow: 0.6, face: FURY },
      { ...LEFT_LEG, hold: 0.42, speed: 3, spine: [0.1, 0.32, -0.04], left: own, right: { ...HAND.across, at: [-0.03, 0.17, 0.33], elbow: [1, 0.2, 0.4], curl: 0.06 }, head: [0.03, -0.2, 0], follow: 0.6, face: BLOW },
      stands(FURY, { hold: 1.5, left: own, right: clenched })] },
    { name: "shove", keys: [first(),
      { hold: 0.36, speed: 1.5, hips: [0, -0.01, -0.015], left: HAND.guard, right: HAND.guard, follow: 1, face: FURY },
      { hold: 0.8, speed: 1.7, hips: [0, -0.012, 0.02], spine: [0.09, 0, 0], left: { ...STOP, at: [0.09, 0.08, 0.32] }, right: { ...STOP, at: [0.09, 0.08, 0.32] }, head: [0, 0, 0.04], follow: 1, face: FURY },
      stands(FURY, { left: clenched, right: clenched })] },
    { name: "a fist", keys: [first(),
      { ...LEFT_LEG, hold: 1.3, speed: 1.9, hips: [0.03, -0.012, 0.02], spine: [0.1, -0.16, -0.05], left: own, right: { ...HAND.whipUp, ...FIST, at: [0.2, 0.17, 0.12], path: [0.004, 0.009, 16] }, head: [0.05, 0.08, 0.03], follow: 1, face: FURY },
      { ...LEFT_LEG, hold: 0.5, speed: 2.6, hips: [0.03, -0.012, 0.04], spine: [0.16, 0.2, -0.05], left: own, right: { ...STOP, ...FIST, at: [0.05, 0.12, 0.33] }, head: [0.02, -0.1, 0.02], follow: 1, face: BLOW },
      stands(FURY, { left: own, right: clenched })] },
    { name: "kick", keys: [first(),
      { ...RIGHT_LEG, hold: 0.36, speed: 1.5, hips: [-0.045, -0.012, -0.015], spine: [0.02, 0, 0.09], left: own, right: HAND.aside, leftFoot: [0.24, 0.02, 0.04, 0.45, 0, 0.05], look: [0, -0.15], follow: 0.4, face: FURY },
      { ...RIGHT_LEG, hold: 0.28, speed: 2.3, hips: [-0.05, -0.01, -0.03], spine: [-0.08, 0, 0.1], left: own, right: HAND.aside, leftFoot: [0.35, 0.02, 0.36, -0.25, 0, 0], look: [0, -0.1], follow: 0.6, face: BLOW },
      { ...RIGHT_LEG, hold: 0.28, speed: 1.6, hips: [-0.045, -0.012, -0.015], spine: [0, 0, 0.09], left: own, right: HAND.aside, leftFoot: [0.2, 0.02, 0.09, 0.3, 0, 0.05], look: [0, -0.1], follow: 0.8, face: FURY },
      { ...RIGHT_LEG, hold: 0.4, speed: 1.1, left: own, right: clenched, follow: 1, face: FURY },
      stands(FURY, { left: own, right: clenched })] },
    { name: "a word of warning", keys: [first(), jab(0.45, { angry: 0.7, aa: 0.18, flat: 1 }, { left: own, speed: 1.7, spine: [0.1, 0.02, -0.05] }), jab(0.8, FURY, { left: own, speed: 1.1, spine: [0.06, -0.02, -0.05], right: { ...HAND.point, at: [0.09, 0.06, 0.27] } }), stands(FURY, { left: own, right: { ...HAND.count, at: [0.11, 0.06, 0.2] } })] },
    { name: "stamp", keys: [first(),
      { ...RIGHT_LEG, hold: 0.32, speed: 1.6, left: own, right: clenched, leftFoot: [0.06, 0.02, 0.03, -0.15, 0, 0], follow: 1, face: FURY },
      { ...RIGHT_LEG, hold: 0.5, speed: 2.2, spine: [0.05, 0.06, 0.09], left: own, right: clenched, leftFoot: [0, 0.03, 0.05, 0, 0.05, 0.1], head: [0.03, 0, 0], follow: 1, face: FURY }, stands(FURY, { left: own })] },
  ];
};
export const TOUCH = {
  hair: [
    { name: "ow", keys: [
      { hold: 0.4, speed: 1.2, spine: [0.03, -0.01, 0.03], shrug: [0.03, 0.02], head: [0.09, 0, 0.08], left: HAND.guard, right: HAND.hangLoose, follow: 0, face: { blink: 0.6 } },
      { ...RIGHT_LEG, hold: 0.8, speed: 1.1, spine: [0.06, 0, 0.12], shrug: [0.06, 0.03], head: [0.12, 0, 0.12], left: ON_HEAD, right: HAND.hangLoose, follow: 0, face: { blink: 0.5 } },
      { ...RIGHT_LEG, hold: 1.5, speed: 0.9, spine: [0.02, 0, 0.1], head: [0.05, 0, 0.09], left: { ...ON_HEAD, path: [0.011, 0.003, 6] }, right: HAND.hangLoose, follow: 1, face: DRY },
      { ...COOL, ...RIGHT_LEG, hold: 1.3, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.04], follow: 1, face: DRY },
    ] },
    { name: "keep off", again: 1, keys: [
      { hold: 0.4, speed: 1.3, hips: [-0.01, -0.01, -0.005], spine: [0.04, -0.03, 0.05], shrug: [0.04, 0.02], head: [0.08, -0.05, 0.09], left: ON_HEAD, right: HAND.guard, follow: 0, face: { blink: 0.6 } },
      { ...RIGHT_LEG, hold: 1.4, speed: 1.1, spine: [0.04, 0.05, 0.1], head: [0.02, 0, 0.1], left: ON_HEAD, right: { ...STOP, at: [0.11, 0.075, 0.27] }, follow: 1, face: { angry: 0.45, blink: 0.25 } },
      { ...RIGHT_LEG, hold: 0.9, speed: 0.9, spine: [0.02, 0, 0.1], head: [0.03, 0, 0.05], left: HAND.hangLoose, right: HAND.offer, follow: 1, face: { blink: 0.2 } },
      { ...COOL, ...RIGHT_LEG, hold: 1.1, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.01, 0, -0.05], follow: 1, face: DRY },
    ] },
    { name: "duck away", keys: REACTIONS.duck.map(({ near, away = 0, ...k }) => ({ ...k, speed: 1.1, hips: (k.hips || [0, 0, 0]).map((v) => v * 0.4), shrug: (k.shrug || [0, 0]).map((v) => v * 0.3), ...(near ? { left: near } : {}), head: [k.head[0] * 0.6, k.head[1] - away, k.head[2] + away * 0.35] })) },
    { name: "enjoy it for a moment", keys: [
      { ...COOL, hold: 1.5, speed: 0.8, spine: [0, 0, -0.04], head: [0.06, 0, -0.14], look: [0.1, -0.1], face: { blink: 0.85 } },
      { ...COOL, hold: 0.45, speed: 1.5, left: move(HAND.hairMid, [0.05, 0.05, 0.04]), head: [0, 0.05, 0.05], look: [0.35, 0.15], face: { blink: 0.2 } },
      { ...COOL, hold: 0.5, speed: 1.4, left: HAND.sweep, head: [0, 0, 0.07], look: [0.2, 0.05], face: CROSS },
      { ...COOL, ...LEFT_LEG, hold: 1.2, left: HAND.hip, head: [0, 0, 0.06], face: CROSS },
    ] },
    { name: "put her hair in order", keys: [
      { ...COOL, hold: 0.4, speed: 1.5, head: [0.02, -0.1, 0.06], look: [0.4, 0.2], face: DRY },
      { ...COOL, hold: 1.7, left: { ...HAND.hairMid, fiddle: 0.7 }, head: [0.05, 0, -0.08], look: [0.35, 0.1], face: { ...DRY, angry: 0.2 } },
      { ...COOL, hold: 0.9, left: { ...HAND.hairTip, fiddle: 0.4 }, head: [0.02, 0.05, -0.05], look: [0, 0], face: DRY },
    ] },
  ],
  face: [
    { name: "her nose", keys: [
      { hold: 0.4, speed: 1.2, spine: [-0.02, 0, 0], head: [-0.035, 0, 0.03], left: HAND.hangLoose, right: HAND.guard, follow: 0, face: { blink: 0.7 } },
      { ...LEFT_LEG, hold: 1.1, head: [0.05, 0, 0.06], left: HAND.hangLoose, right: { ...HAND.nose, path: [0.005, 0.001, 8] }, follow: 0.8, face: { blink: 0.45 } },
      { ...COOL, ...LEFT_LEG, hold: 1.2, speed: 0.9, left: HAND.hip, right: HAND.hangLoose, head: [0.02, 0, 0.07], follow: 1, face: DRY },
    ] },
    { name: "wave it off", again: 1, keys: [
      { hold: 0.36, speed: 1.5, spine: [-0.02, -0.06, 0.03], head: [0, -0.14, 0.07], left: { ...HAND.guard, at: [0.1, 0.12, 0.2] }, right: HAND.hangLoose, follow: 0.2, face: { blink: 0.75, angry: 0.2 } },
      { ...LEFT_LEG, hold: 0.45, speed: 1.7, spine: [0, -0.1, -0.06], head: [0.02, -0.04, 0.02], left: { ...HAND.sweep, at: [0.24, 0.12, 0.17] }, right: HAND.hangLoose, follow: 0.6, face: { angry: 0.35, blink: 0.35 } },
      { ...COOL, ...LEFT_LEG, hold: 1.5, speed: 0.95, left: HAND.hip, right: HAND.hangLoose, head: [0.03, 0, 0.08], follow: 1, face: GLARE },
    ] },
    { name: "lean away", keys: [
      { ...COOL, hold: 0.35, speed: 1.7, spine: [-0.05, -0.08, 0.05], head: [-0.03, -0.24, 0.1], look: [0.5, 0], face: { blink: 0.8 } },
      { ...COOL, hold: 1.5, spine: [-0.04, -0.06, 0.04], head: [0, -0.16, 0.08], look: [0.7, 0], face: DRY },
      { ...COOL, hold: 1, head: [0.02, 0, 0.05], face: CROSS },
    ] },
    { name: "poke back", keys: [
      { ...COOL, hold: 0.45, speed: 1.4, head: [0, -0.1, 0.05], face: { blink: 0.7, angry: 0.2 } },
      { ...COOL, ...LEFT_LEG, hold: 0.55, right: { ...HAND.poke, at: [0.1, 0.12, 0.23] }, left: HAND.hip, spine: [0.08, 0.1, -0.05], head: [0.03, 0, 0.08], face: CROSS },
      ...again(2, { ...COOL, ...LEFT_LEG, hold: 0.2, speed: 1.9, right: { ...HAND.poke, at: [0.06, 0.13, 0.31] }, left: HAND.hip, spine: [0.12, 0.14, -0.05], head: [0.04, 0, 0.08], face: CROSS },
        { ...COOL, ...LEFT_LEG, hold: 0.24, speed: 1.6, right: { ...HAND.poke, at: [0.09, 0.12, 0.25] }, left: HAND.hip, spine: [0.09, 0.11, -0.05], head: [0.03, 0, 0.08], face: CROSS }),
      { ...COOL, ...LEFT_LEG, hold: 1.1, right: HAND.hip, left: HAND.hip, head: [0, 0, 0.1] },
    ] },
    { name: "really?", keys: [
      { ...COOL, hold: 0.7, speed: 0.9, left: HAND.hangLoose, right: HAND.hangLoose, head: [0.02, 0, 0], follow: 1, face: { blink: 0.95 } },
      { ...COOL, hold: 1.7, left: HAND.foldUnder, right: HAND.fold, head: [0.03, 0, 0.09], follow: 1, face: { blink: 0.25 } },
      { ...COOL, hold: 1, left: HAND.foldUnder, right: HAND.fold, head: [0, -0.18, 0.02], look: [-0.6, 0.2], follow: 0, face: { blink: 0.3 } },
    ] },
  ],
  chest: [
    ...onBody({ own: SHIELD, other: SHIELD_TOO, blow: [0.25, 0.05, 0.15], down: -0.25, tender: 1, start: { ...BACK_OFF, spine: [0.07, -0.08, 0], shrug: [0.15, 0.15], head: [0.09, 0.03, 0] } }),
    { name: "stop", keys: [
      { ...BACK_OFF, blush: 1, hold: 0.36, speed: 2.1, spine: [0.02, -0.18, 0], shrug: [0.13, 0.08], left: SHIELD, right: SHIELD_TOO, head: [0.05, 0.07, 0], follow: 1, face: START },
      { ...LEFT_LEG, hold: 1.3, speed: 1.4, hips: [0.03, -0.012, 0.015], spine: [0.06, 0.12, -0.06], left: SHIELD, right: STOP, head: [0.05, -0.04, 0.03], follow: 1 },
      { ...COOL, ...LEFT_LEG, hold: 1.4, speed: 0.9, left: SHIELD, right: HAND.hip, head: [0.03, 0.04, 0.06], follow: 1 },
    ] },
    { name: "catch her breath", keys: [
      { ...BACK_OFF, blush: 1, hold: 0.5, speed: 2.1, spine: [-0.03, -0.05, 0], shrug: [0.17, 0.17], left: SHIELD, right: SHIELD_TOO, head: [-0.02, 0, 0], follow: 1, face: START },
      { ...RIGHT_LEG, hold: 1.1, speed: 0.8, exhale: 1, spine: [0.05, 0, 0.08], shrug: [-0.05, -0.05], left: SHIELD, right: HAND.hangLoose, head: [0.1, 0, 0.03], look: [0, -0.2], follow: 0, face: { blink: 0.9, ou: 0.3 } },
      { ...COOL, ...RIGHT_LEG, hold: 1.2, speed: 0.9, left: SHIELD, right: HAND.hip, head: [0.02, 0, -0.05], follow: 1, face: SCORN },
    ] },
    { name: "the wire comes out", level: 5, last: 1, keys: WARNING },
  ],
  hips: [
    ...onBody({ own: LAP, other: LAP_TOO, blow: [0.25, -0.16, 0.17], down: -0.36, tender: 1, start: { hips: [0, 0.015, -0.1], spine: [0.21, 0, 0], shrug: [0.15, 0.15], leftFoot: [0.02, 0.02, -0.04, 0.4, 0, 0], rightFoot: [0.02, 0.02, -0.06, 0.4, 0, 0], head: [0.05, 0, 0] } }),
    { name: "turn away", keys: [
      { ...BACK_OFF, blush: 1, hold: 0.4, speed: 2.2, hips: [-0.02, -0.01, -0.08], spine: [0.18, 0.1, 0], shrug: [0.13, 0.13], left: LAP, right: LAP_TOO, look: [0, -0.35], follow: 0, face: START },
      { ...RIGHT_LEG, hold: 1.8, speed: 1.1, turn: [0, -0.42, 0], spine: [0.08, -0.04, 0.04], shrug: [0.06, 0.04], left: LAP, right: move(LAP_TOO, [0.05, 0.01, 0.03]), head: [0.03, 0.32, 0.04], follow: 0.8 },
      { ...COOL, ...RIGHT_LEG, hold: 1.2, speed: 0.9, turn: [0, -0.2, 0], left: LAP, right: HAND.hangLoose, head: [0.02, 0.1, 0.03], follow: 1 },
    ] },
    { name: "the wire comes out", level: 5, last: 1, keys: WARNING },
  ],
  shoulder: [
    { name: "hold it", keys: [
      { hold: 0.6, speed: 1.7, turn: [0, 0.1, 0], spine: [0.02, 0.16, 0.02], shrug: [0.06, 0], left: HAND.hangLoose, right: ON_SHOULDER, look: [0.55, -0.1], head: [0.04, 0.08, -0.03], follow: 0, face: CROSS },
      { ...RIGHT_LEG, hold: 1.7, speed: 0.95, turn: [0, 0.12, 0], spine: [0.02, 0.18, 0.08], left: HAND.hangLoose, right: ON_SHOULDER, head: [0.03, -0.14, -0.02], follow: 1, face: GLARE },
      LET_GO,
    ] },
    { name: "dust it off", keys: [
      { ...COOL, hold: 0.75, speed: 1.5, right: ON_SHOULDER, left: HAND.hangLoose, spine: [0.02, 0.06, 0], shrug: [0.03, 0], head: [0.07, 0.12, -0.06], look: [0.6, -0.2], follow: 0, face: DRY },
      ...again(2, { ...COOL, hold: 0.2, speed: 1.7, right: move(ON_SHOULDER, [-0.035, 0.012, 0.035]), left: HAND.hangLoose, spine: [0.02, 0.06, 0], shrug: [0.03, 0], head: [0.07, 0.12, -0.06], look: [0.6, -0.2], follow: 0, face: DRY },
        { ...COOL, hold: 0.2, speed: 1.7, right: ON_SHOULDER, left: HAND.hangLoose, spine: [0.02, 0.06, 0], shrug: [0.03, 0], head: [0.07, 0.12, -0.06], look: [0.6, -0.2], follow: 0, face: DRY }),
      LET_GO,
      { ...COOL, ...LEFT_LEG, hold: 1.1, left: HAND.hip, right: HAND.hangLoose, head: [0, 0, 0.07], follow: 1, face: DRY },
    ] },
    { name: "knock it off", keys: [
      { hold: 0.26, speed: 2.2, spine: [0, 0.12, 0], shrug: [0.05, 0], left: { ...HAND.guard, ...FIST, at: [0.1, 0.13, 0.17] }, right: HAND.hangLoose, look: [0.45, 0], follow: 0, face: CROSS },
      { hold: 0.42, speed: 2.4, spine: [0, -0.16, 0.03], left: { ...HAND.sweep, at: [0.29, 0.13, 0.09] }, right: HAND.hangLoose, look: [0.35, 0], follow: 0.3, face: GLARE },
      { ...COOL, ...LEFT_LEG, hold: 1.4, speed: 0.95, left: HAND.hip, right: HAND.hangLoose, head: [0.03, 0, 0.06], follow: 1, face: GLARE },
    ] },
    { name: "wrench it free", keys: [
      { hold: 0.32, speed: 2.2, turn: [0, 0.16, 0], hips: [-0.03, 0, -0.02], spine: [0.02, 0.36, 0.04], shrug: [0.14, 0], left: HAND.aside, right: HAND.hangLoose, look: [0.5, -0.05], follow: 0, face: CROSS },
      { ...RIGHT_LEG, hold: 1.6, speed: 1, turn: [0, 0.14, 0], spine: [0.02, 0.26, 0.08], left: HAND.aside, right: { ...HAND.point, at: [0.08, 0.07, 0.28] }, head: [0.04, -0.16, 0], follow: 1, face: GLARE },
    ] },
    { name: "shrug it off", keys: [
      { ...COOL, hold: 0.28, speed: 1.9, shrug: [0.24, 0.02], spine: [0, -0.12, 0.06], head: [0, -0.05, 0.04], look: [0.5, 0], face: { blink: 0.5 } },
      { ...COOL, hold: 0.4, speed: 1.4, shrug: [-0.05, 0], spine: [0, -0.1, 0.04], look: [0.6, -0.1], face: DRY },
      { ...COOL, hold: 1.4, left: HAND.hip, look: [0.35, 0.05], head: [-0.02, 0.05, 0.05], face: CROSS },
    ] },
    { name: "look at this one", again: 1, keys: LOOK_AT_THIS },
    { name: "a cold stare", again: 1, keys: STARE },
  ],
  arm: [
    { name: "hold it", keys: [
      { hold: 0.7, speed: 1.6, spine: [0.03, 0.2, 0.03], left: HANGS, right: ON_ARM, look: [0.55, -0.2], head: [0.06, 0.08, -0.04], follow: 0, face: CROSS },
      { ...RIGHT_LEG, hold: 1.1, speed: 0.9, spine: [0.03, 0.23, 0.08], left: HANGS, right: { ...ON_ARM, path: [0.003, 0.012, 5] }, look: [0.45, -0.2], head: [0.06, 0.05, -0.03], follow: 0, face: DRY },
      { ...RIGHT_LEG, hold: 1.2, speed: 0.9, spine: [0.02, 0.2, 0.08], left: HANGS, right: ON_ARM, head: [0.03, -0.12, -0.02], follow: 1, face: GLARE },
      LET_GO,
    ] },
    { name: "pull free", keys: [
      { hold: 0.3, speed: 2.1, turn: [0, 0.12, 0], hips: [-0.03, 0, -0.01], spine: [0.02, 0.26, 0.04], shrug: [0.09, 0], left: { ...HAND.guard, ...FIST, at: [0.15, 0.02, 0.12], palm: [-0.8, 0, -0.3] }, right: HAND.hangLoose, look: [0.5, -0.1], follow: 0, face: CROSS },
      { ...RIGHT_LEG, hold: 1.5, speed: 1, turn: [0, 0.08, 0], spine: [0.02, 0.16, 0.08], left: { ...HAND.guard, ...FIST, at: [0.12, 0.03, 0.15], palm: [-0.8, 0, -0.3] }, right: HAND.hangLoose, head: [0.03, -0.1, -0.02], follow: 1, face: GLARE },
      { ...COOL, ...RIGHT_LEG, hold: 0.9, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.05], follow: 1, face: SCORN },
    ] },
    { name: "throw it off", keys: [
      { hold: 0.28, speed: 2, spine: [0.02, -0.14, 0], shrug: [0.04, 0], left: { ...HAND.low, at: [0.03, 0.02, 0.24] }, right: HAND.hangLoose, look: [0.35, -0.2], follow: 0, face: CROSS },
      { hold: 0.42, speed: 2.4, spine: [0, 0.16, 0.02], left: { ...HAND.sweep, at: [0.28, 0.0, 0.12] }, right: HAND.hangLoose, look: [0.45, -0.1], follow: 0.3, face: GLARE },
      { ...COOL, ...LEFT_LEG, hold: 1.4, speed: 0.95, left: HAND.hip, right: HAND.hangLoose, head: [0.03, 0, 0.06], follow: 1, face: GLARE },
    ] },
    { name: "yes?", keys: [
      { ...COOL, hold: 0.9, turn: [0, 0.14, 0], spine: [0, 0.18, 0], look: [0.7, 0.05], head: [-0.02, 0.06, -0.06], left: HAND.aside, follow: 0.2, face: DRY },
      { ...COOL, ...RIGHT_LEG, hold: 1.3, left: HAND.offer, right: HAND.hip, look: [0.15, 0.05], head: [0, 0, 0.1], follow: 1, face: CROSS },
      { ...COOL, hold: 0.7, left: HAND.hangLoose, right: HAND.hip },
    ] },
    { name: "look at this one", keys: LOOK_AT_THIS },
    { name: "a cold stare", again: 1, keys: STARE },
  ],
  hand: [
    { name: "snatch it away", keys: [
      { hold: 0.36, speed: 2.4, spine: [0.02, -0.1, 0.03], shrug: [0.06, 0], left: { ...HAND.guard, ...FIST, at: [0.07, 0.06, 0.165], palm: [-0.8, 0, -0.3] }, right: HAND.hangLoose, look: [0.3, -0.2], follow: 0, face: CROSS },
      { ...RIGHT_LEG, hold: 1.7, speed: 0.95, turn: [0, 0.08, 0], spine: [0.02, -0.02, 0.08], left: { ...HAND.guard, ...FIST, at: [0.07, 0.05, 0.165], palm: [-0.8, 0, -0.3] }, right: HAND.hangLoose, head: [0.04, -0.06, -0.02], follow: 1, face: GLARE },
    ] },
    { name: "smack it", keys: [
      { hold: 0.3, speed: 2, spine: [0, -0.12, 0], left: HAND.aside, right: { ...HAND.guard, at: [0.12, 0.16, 0.2] }, look: [0.3, -0.25], follow: 0, face: CROSS },
      { hold: 0.34, speed: 2.6, spine: [0.12, 0.12, 0], left: HAND.aside, right: { ...HAND.low, at: [0.075, -0.04, 0.3], palm: [0, -1, 0.1], curl: 0.08 }, look: [0.25, -0.35], head: [0.06, 0, 0], follow: 0, face: GLARE },
      { ...COOL, ...LEFT_LEG, hold: 1.4, speed: 0.95, left: HAND.hangLoose, right: HAND.hip, head: [0.03, 0, 0.06], follow: 1, face: GLARE },
    ] },
    { name: "shake it off", again: 1, keys: [
      { hold: 0.34, speed: 1.7, spine: [-0.01, -0.08, 0.03], shrug: [0.08, 0], left: HAND.guard, right: HAND.hangLoose, look: [0.3, -0.2], follow: 0, face: { blink: 0.6, angry: 0.25 } },
      { ...RIGHT_LEG, hold: 0.7, left: { ...HAND.low, at: [0.16, -0.03, 0.2], fingers: [0, -0.4, 1], curl: 0.12, path: [0.012, 0.006, 19] }, right: HAND.hangLoose, spine: [0.03, 0, 0.1], head: [0.07, 0.04, 0], look: [0.25, -0.3], follow: 0, face: { angry: 0.2, blink: 0.3 } },
      { ...COOL, ...RIGHT_LEG, hold: 1.2, speed: 0.95, left: { ...HAND.count, at: [0.1, 0.02, 0.21], palm: [0, 0, 1], curl: 0.3, fiddle: 0.5 }, right: HAND.hip, head: [0.07, 0, -0.04], look: [0.12, -0.25], follow: 0, face: DRY },
      { ...COOL, ...RIGHT_LEG, hold: 0.9, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.01, 0, -0.05], follow: 1, face: DRY },
    ] },
    { name: "look at her hand", keys: [
      { ...COOL, hold: 0.35, speed: 1.7, left: HAND.aside, look: [0.4, -0.3], head: [0.06, 0.08, 0], follow: 0, face: DRY },
      { ...COOL, hold: 1.4, left: { ...HAND.count, at: [0.09, 0.02, 0.22], palm: [0, 0, 1], curl: 0.25, fiddle: 0.6 }, look: [0.15, -0.3], head: [0.09, 0, -0.05], follow: 0, face: DRY },
      { ...COOL, hold: 1, left: HAND.hip, head: [0, 0, 0.06], follow: 1, face: CROSS },
    ] },
  ],
  belly: [
    ...onBody({ own: HUG_LOW, other: HUG_TOO, blow: [0.25, -0.06, 0.17], down: -0.32, tender: 1, start: { hips: [-0.01, -0.02, -0.06], spine: [0.23, -0.05, 0.04], shrug: [0.1, 0.1], head: [0.04, -0.02, 0.04] } }),
    { name: "ticklish", keys: [
      { blush: 1, hold: 0.36, speed: 2.1, hips: [-0.01, -0.025, -0.07], spine: [0.27, -0.05, 0.05], shrug: [0.11, 0.11], left: HUG_LOW, right: HUG_TOO, head: [0.03, 0, 0.04], look: [0, -0.3], follow: 0, face: START },
      ...TWITCH(2),
      { ...LEFT_LEG, hold: 1, speed: 1, spine: [0.07, -0.08, -0.06], left: HUG_LOW, right: HAND.hangLoose, head: [0.02, 0, 0.06], look: [0, 0.08], follow: 0.6 },
      { ...COOL, ...LEFT_LEG, hold: 1.4, speed: 0.9, left: HAND.hip, right: HAND.hangLoose, head: [0, -0.1, 0.05], look: [-0.45, 0.1], follow: 0 },
    ] },
    { name: "rub it", keys: [
      { hold: 0.4, blush: 1, speed: 2, hips: [-0.01, -0.02, -0.05], spine: [0.2, -0.05, 0.03], shrug: [0.08, 0.08], left: HUG_LOW, right: HUG_TOO, head: [0.05, 0, 0.03], look: [0, -0.32], follow: 0, face: START },
      { ...RIGHT_LEG, hold: 1.5, speed: 0.9, spine: [0.08, 0.02, 0.09], left: { ...HUG_LOW, path: [0.022, 0.014, 5] }, right: HAND.hangLoose, head: [0.13, 0, -0.03], look: [0.05, -0.4], follow: 0, face: { blink: 0.3 } },
      { ...COOL, ...RIGHT_LEG, hold: 1.2, speed: 0.9, left: HUG_LOW, right: HAND.hip, head: [0.02, 0.05, -0.05], follow: 1, face: SCORN },
    ] },
    { name: "the wire comes out", level: 5, last: 1, keys: WARNING },
  ],
  deck: [
    { name: "guard the deck", keys: [
      { ...COOL, hold: 0.4, speed: 1.8, left: ON_DECK, spine: [0.03, 0.06, 0], look: [0.3, -0.4], head: [0.08, 0.05, 0], follow: 0, face: { angry: 0.35 } },
      ...again(2, { ...COOL, hold: 0.28, left: ON_DECK, right: move(HAND.count, [0.03, 0.02, 0.03]), head: [0.03, 0.09, 0.04], follow: 1, face: GLARE }, { ...COOL, hold: 0.28, left: ON_DECK, right: move(HAND.count, [-0.02, 0.02, 0.03]), head: [0.03, -0.09, 0.04], follow: 1, face: GLARE }),
      { ...COOL, hold: 0.9, left: ON_DECK, right: HAND.hip, head: [0.02, 0, 0.06], follow: 1, face: DRY },
    ], one: 1 },
    { name: "access denied", again: 1, keys: [
      { ...COOL, hold: 0.4, speed: 1.6, left: ON_DECK, right: HAND.low, look: [0.3, -0.4], head: [0.08, 0.05, 0], follow: 0, face: { angry: 0.2 } },
      { ...COOL, holo: "denied", alarm: 1, hold: 0.5, speed: 1.6, left: ON_DECK, right: HAND.shove, spine: [0.05, 0.1, 0], follow: 1, face: CROSS },
      { ...COOL, holo: "denied", alarm: 1, hold: 1.8, left: HAND.hip, right: HAND.palmUp, head: [0, 0, 0.09], follow: 1, face: CROSS },
      { ...COOL, hold: 0.7, left: HAND.hip, right: HAND.sweep, face: CROSS },
    ], one: 1 },
  ],
  thigh: [
    ...onBody({ own: ON_THIGH, other: LAP_TOO, blow: [0.27, -0.2, 0.16], down: -0.42, start: { hips: [-0.02, -0.006, -0.05], spine: [0.17, 0.02, 0.04], shrug: [0.05, 0.05], head: [0.07, 0, 0] } }),
    { name: "draw the leg back", keys: [
      { ...RIGHT_LEG, hold: 0.4, speed: 1.8, hips: [-0.045, -0.012, -0.03], spine: [0.15, 0.04, 0.09], left: ON_THIGH, right: HAND.hangLoose, leftFoot: [0, 0.02, -0.07, 0.3, 0.05, 0.1], look: [0.1, -0.42], head: [0.09, 0, 0], follow: 0, face: SCORN },
      { ...RIGHT_LEG, hold: 1.5, speed: 0.9, turn: [0, -0.2, 0], hips: [-0.045, -0.012, -0.02], spine: [0.06, 0.02, 0.09], left: ON_THIGH, right: HAND.hip, leftFoot: [0, 0.02, -0.07, 0.3, 0.05, 0.1], head: [0.03, 0.16, 0], follow: 1, face: SCORN },
    ] },
    { name: "dust it off", still: 1, keys: [
      { ...RIGHT_LEG, hold: 0.6, speed: 1.3, spine: [0.16, 0.04, 0.09], left: ON_THIGH, right: HAND.hip, look: [0.1, -0.45], head: [0.12, 0, -0.02], follow: 0, face: DRY },
      ...again(2, { ...RIGHT_LEG, hold: 0.2, speed: 1.6, spine: [0.16, 0.04, 0.09], left: move(ON_THIGH, [0.05, -0.02, 0.05]), right: HAND.hip, look: [0.1, -0.45], head: [0.12, 0, -0.02], follow: 0, face: DRY }, { ...RIGHT_LEG, hold: 0.2, speed: 1.6, spine: [0.16, 0.04, 0.09], left: ON_THIGH, right: HAND.hip, look: [0.1, -0.45], head: [0.12, 0, -0.02], follow: 0, face: DRY }),
      { ...COOL, ...RIGHT_LEG, hold: 1.2, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.05], follow: 1, face: SCORN },
    ] },
    { name: "the wire comes out", level: 5, last: 1, keys: WARNING },
  ],
  leg: [
    { name: "the sole of her boot", again: 1, keys: [
      { ...RIGHT_LEG, hold: 0.5, speed: 1.3, hips: [-0.045, -0.012, -0.005], spine: [0.03, 0.04, 0.12], left: HAND.hangLoose, right: HAND.hip, leftFoot: [0.1, 0.02, 0.03, 0.2, 0, 0.1], look: [0.05, -0.3], head: [0.1, 0, -0.03], follow: 0, face: DRY },
      { ...RIGHT_LEG, hold: 0.75, speed: 1.4, hips: [-0.05, -0.012, -0.02], spine: [-0.04, 0.02, 0.13], left: HAND.aside, right: HAND.hip, leftFoot: [0.17, 0.03, 0.2, -0.35, 0, 0], look: [0.05, -0.2], head: [0.07, 0, -0.03], follow: 0.3, face: { angry: 0.35, blink: 0.25 } },
      { ...COOL, ...RIGHT_LEG, hold: 1.4, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.06], follow: 1, face: CROSS },
    ] },
    { name: "step back", keys: REACTIONS.step.map((k) => (k.face?.surprised ? { ...k, face: DRY } : k)) },
    { name: "small kick", keys: [
      { ...COOL, hold: 0.4, speed: 1.4, look: [0, -0.35], head: [0.14, 0, 0], follow: 0, face: DRY },
      { ...COOL, hold: 0.42, speed: 1.3, hips: [-0.035, -0.012, -0.01], turn: [0, 0, -0.05], spine: [0.02, 0, 0.07], left: HAND.aside, right: HAND.hip, leftFoot: [0.12, 0.03, -0.09, 0.5, 0, 0.05], look: [0.05, -0.3], follow: 0, face: GLARE },
      { ...COOL, hold: 0.3, speed: 1.9, hips: [-0.04, -0.012, -0.02], turn: [0, 0, -0.05], spine: [0.05, 0, 0.07], left: HAND.aside, right: HAND.hip, leftFoot: [0.13, 0.03, 0.17, -0.1, 0, 0], look: [0.05, -0.2], follow: 0, face: GLARE },
      { ...COOL, hold: 0.36, speed: 1.2, hips: [-0.04, -0.012, -0.01], turn: [0, 0, -0.05], spine: [0.03, 0, 0.08], left: HAND.aside, right: HAND.hip, leftFoot: [0.05, 0.04, 0.06, 0.2, 0, 0.15], look: [0.05, -0.15], follow: 0.4, face: GLARE },
      { ...COOL, ...RIGHT_LEG, hold: 1.3, left: HAND.hip, right: HAND.hip, head: [0.02, 0, -0.06], follow: 1, face: CROSS },
    ] },
    { name: "kick it off", keys: [
      ...again(2, { ...COOL, hold: 0.3, speed: 1.5, hips: [-0.04, -0.012, -0.01], spine: [0.03, 0, 0.08], left: HAND.aside, right: HAND.hip, leftFoot: [0.08, 0.02, -0.03, 0.4, 0, 0.05], look: [0.08, -0.4], head: [0.1, 0, 0], follow: 0, face: SCORN }, { ...COOL, hold: 0.26, speed: 1.9, hips: [-0.045, -0.012, -0.02], spine: [0.04, 0, 0.08], left: HAND.aside, right: HAND.hip, leftFoot: [0.1, 0.03, 0.15, -0.12, 0, 0], look: [0.08, -0.35], head: [0.09, 0, 0], follow: 0, face: SCORN }),
      { ...COOL, hold: 0.34, speed: 1.2, hips: [-0.045, -0.012, -0.01], spine: [0.03, 0, 0.09], left: HAND.aside, right: HAND.hip, leftFoot: [0.04, 0.04, 0.06, 0.18, 0, 0.15], look: [0.08, -0.25], head: [0.06, 0, -0.02], follow: 0.4, face: SCORN },
      { ...COOL, ...RIGHT_LEG, hold: 1.2, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.06], follow: 1, face: DRY },
    ] },
  ],
  foot: [
    { name: "the heel", again: 1, keys: [
      { ...RIGHT_LEG, hold: 0.45, speed: 1.3, left: HAND.hangLoose, right: HAND.hangLoose, leftFoot: [0.07, 0.03, 0.05, -0.2, 0.1, 0.1], look: [0.08, -0.4], head: [0.12, 0, -0.02], follow: 0, face: DRY },
      ...again(2, { ...RIGHT_LEG, hold: 0.26, speed: 1.4, left: HAND.hangLoose, right: HAND.hangLoose, leftFoot: [0, 0.03, 0.06, 0.1, 0.4, 0.1], look: [0.08, -0.4], head: [0.12, 0, -0.02], follow: 0, face: { ...DRY, angry: 0.2 } }, { ...RIGHT_LEG, hold: 0.26, speed: 1.4, left: HAND.hangLoose, right: HAND.hangLoose, leftFoot: [0, 0.03, 0.06, 0.1, -0.15, 0.1], look: [0.08, -0.4], head: [0.12, 0, -0.02], follow: 0, face: { ...DRY, angry: 0.2 } }),
      { ...COOL, ...RIGHT_LEG, hold: 1.4, speed: 0.9, left: HAND.hangLoose, right: HAND.hip, head: [0.02, 0, -0.05], follow: 1, face: DRY },
    ] },
    { name: "tap her foot", keys: [
      { ...COOL, ...LEFT_LEG, hold: 0.6, left: HAND.foldUnder, right: HAND.fold, look: [0, -0.35], head: [0.13, 0, 0], follow: 0, face: DRY },
      ...again(4, { ...COOL, ...LEFT_LEG, hold: 0.14, speed: 1.8, left: HAND.foldUnder, right: HAND.fold, rightFoot: [0.03, 0.05, 0.05, -0.2, 0.12, 0.1], head: [0.02, 0, 0.06], follow: 1, face: GLARE },
        { ...COOL, ...LEFT_LEG, hold: 0.16, speed: 1.8, left: HAND.foldUnder, right: HAND.fold, rightFoot: [0, 0.05, 0.05, 0, 0.12, 0.1], head: [0.02, 0, 0.06], follow: 1, face: GLARE }),
      { ...COOL, ...LEFT_LEG, hold: 0.9, left: HAND.foldUnder, right: HAND.fold, head: [0, 0, 0.08], follow: 1, face: DRY },
    ] },
    { name: "up on her toes", keys: [
      { ...COOL, hold: 0.5, speed: 1.2, hips: [0, 0.012, -0.015], leftFoot: [0, 0, 0, 0.25, 0, 0], rightFoot: [0, 0, 0, 0.25, 0, 0], left: HAND.hangLoose, right: HAND.hangLoose, look: [0, -0.4], head: [0.12, 0, 0], follow: 0, face: DRY },
      { ...COOL, ...LEFT_LEG, hold: 1.5, left: HAND.hip, right: HAND.hangLoose, head: [0.03, 0, 0.06], follow: 1, face: GLARE },
    ] },
  ],
  back: [
    { name: "an elbow", again: 1, keys: [
      { hold: 0.4, speed: 1.5, spine: [0.04, -0.1, 0], left: { ...HAND.guard, at: [0.08, -0.03, 0.19], curl: 0.8 }, right: HAND.hangLoose, follow: 0, face: { blink: 0.5, angry: 0.25 } },
      { hold: 0.42, speed: 1.9, hips: [0.01, -0.01, -0.02], turn: [0, 0.14, 0], spine: [-0.01, 0.24, 0], left: { ...HAND.guard, at: [0.16, -0.02, 0.02], elbow: [0.5, 0, -1], curl: 0.8 }, right: HAND.hangLoose, look: [0.8, 0], head: [0, 0.1, 0], follow: 0, face: { angry: 0.5 } },
      { ...COOL, hold: 1.5, speed: 0.95, turn: [0, 0.24, 0], spine: [0, 0.34, 0], look: [1.1, 0.05], head: [0, 0.14, -0.05], left: HAND.hip, right: HAND.hangLoose, follow: 0, face: DRY },
    ] },
    { name: "who is there", keys: [
      { ...COOL, hold: 0.4, speed: 1.2, spine: [-0.03, 0, 0], shrug: [0.03, 0.03], head: [-0.02, 0, 0], follow: 0, face: DRY },
      { ...COOL, hold: 1.8, turn: [0, 0.3, 0], spine: [0, 0.4, 0], look: [1.2, 0.05], head: [0, 0.16, -0.05], left: HAND.hip, right: HAND.hangLoose, follow: 0, face: GLARE },
      { ...COOL, hold: 0.8, face: DRY },
    ] },
    { name: "wave it away", keys: [
      { ...COOL, hold: 0.6, head: [0.03, 0.06, 0], look: [0.5, 0], follow: 0, face: DRY },
      { ...COOL, hold: 1.6, left: { ...HAND.wave, at: [0.2, -0.06, -0.02], wave: 0.7 }, right: HAND.hip, look: [0.3, 0], head: [0, 0.05, 0.05], follow: 0, face: CROSS },
      { ...COOL, hold: 0.6, left: HAND.hangLoose, right: HAND.hip },
    ] },
  ],
};
for (const a of Object.values(TOUCH).flat()) a.keys = a.keys.map((k) => (k.face === START ? k : { ...k, face: { ...CROSS, ...k.face, flat: 1 } }));

export const ENOUGH = [
  { name: "draw the monowire", keys: WARNING },
];

// [title, [[label, what to ask for], ...]]
const BREAKS = ["flick her lighter", "fidget spinner","blow a bubble", "a braindance", "worn out", "it is late", "glitch", "drink water", "smoke", "squat and smoke", "gaze at the moon", "phone call", "sneeze"];
const LABELS = { cube: "turn the cube", chin: "chin in hand", scratch: "scratch head", scan: "read a page", assemble: "assemble the pieces", globe: "turn the globe", dispatch: "send out windows", type: "type fast", expand: "open a large screen", "jacked in": "work jacked in", neck: "rub neck", ankle: "roll an ankle", twist: "twist the waist", tilt: "tilt head", nails: "look at nails", "squat and smoke": "crouch and smoke", "legs crossed, arms folded": "legs crossed and arms folded",
  "rest with a hand on her hip": "rest with a hand on the hip", "play with her hair": "play with hair", "flick her lighter": "flick the lighter", "go through her notes": "go through notes", "hands on her hips": "hands on hips", "rub her forehead": "rub forehead", "count on her fingers": "count on fingers", "bite her nails": "bite nails", "work with her double": "work with a copy",
  "snap her fingers": "snap fingers", "a thumb over her shoulder": "point back with a thumb", "her nails meanwhile": "look at nails", "a hand to her forehead": "a hand to the forehead",
  "both on hips": "hands on hips", "hands behind": "hands behind the back", "look far": "look into the distance", "over the shoulder": "look over the shoulder", "switch legs": "shift weight", "toe taps": "tap toes",
  "a braindance": "braindance", "it is late": "check the time", "tap and wait": "tap a foot and wait", "a closer look": "look closer", "an idea": "get an idea",
  "compare two": "compare two screens", "study one": "study one screen", "look it over": "look over the screens", "leaf through": "leaf through pages", swipe: "swipe screens", "send her copies": "send out copies", monowire: "cut with the monowire",
  "open right": "right hand open", "open left": "left hand open", "both open": "both hands open", "about me": "hand on the chest", "one thing": "one finger up", "first and second": "count to two", "shape it": "shape it with both hands", "who knows": "shrug", "in quotes": "air quotes", "a secret": "tell a secret", "keep it in mind": "tap the temple", "at ease": "relaxed, hand on hip", "underline it": "underline it in the air" };
const TOUCHED = { "put her hair in order": "tidy hair", "her nose": "nose", "catch her breath": "catch breath", "look at her hand": "look at the hand", "the sole of her boot": "sole of the boot", "tap her foot": "tap foot", "up on her toes": "up on toes",
  "look at this one": "look down at it", "a word of warning": "warn", "tell whoever it is off": "tell off", "a hand on it and a look": "cover and stare", "enjoy it for a moment": "enjoy it", "the wire comes out": "show the monowire", "a fist": "raise a fist", "hold it": "hold the spot", "yes?": "turn and ask" };
const label = (name) => { const text = LABELS[name] || name; return text[0].toUpperCase() + text.slice(1); };
const group = (from, list) => list.filter((m, i) => list.findIndex((o) => o === m || o.keys === m.keys) === i).map((m) => [label(m.name), `${from}/${m.name}`]);
export const MENU = [
  ["Move", group("standby", STANDBY.filter((m) => !BREAKS.includes(m.name)))],
  ["Take a break", [...group("standby", STANDBY.filter((m) => BREAKS.includes(m.name))), ...group("bored", BORED)]],
  ["Think", group("thinking", THINKING)],
  ["Work", [["Plug in the cable", "jack in"], ...group("coding", WORKING)]],
  ["Speak", group("speaking", SPEAKING)],
  ["Listen", group("listening", LISTENING)],
  ["When touched", [["Startled", "reactions/startle"], ["Scold", "reactions/startleAgain"], ["Sulk", "reactions/sulk"], ["Wave", "reactions/wave"], ["Chases the cursor", "reactions/chase"], ["Raises a brow", "reactions/glance"], ...Object.entries({ ...TOUCH, "too often": ENOUGH }).flatMap(([part, all]) => all.map((a, n) => [`${label(part === "hair" ? "head" : part)}: ${TOUCHED[a.name] || a.name}`, `touch/${part}/${n}`]))]],
  ["Something fails", ALARMS.map((_, n) => [n ? "Holds forehead" : "Fights it off", `alarm/${n}`]).concat([["Shoots it", "reactions/shot"]])],
].map(([title, items]) => [title, [...items].sort((a, b) => a[0].localeCompare(b[0]))]);
