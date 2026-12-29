// Screens that hang in the air around her: large ones for work, small ones near her eyes while she thinks or takes a call.
import * as THREE from "three";
import { Turntable } from "./turntable.js";
import { PALETTES } from "./palettes.js";
import { PLANS } from "./plans.js";
import { canvas, facing, position, gain } from "../shared.js";

const BYTES = ["1C", "BD", "55", "E9", "7A", "FF"];
const LOG = ["ssh deck@night.city", "trace route 7/12", "decrypt block 0x3F", "patch daemon.icepick", "mount /net/sub-07", "read 4096 bytes", "sync shard 12", "hash ok 9d1c", "spawn worker x8", "verify checksum", "push buffer", "handshake ok", "scan ports 22-443", "compile module"];

const DOC = ["# icepick", "", "A small daemon that opens", "locked shards and closes", "them again without a trace.", "", "## Install", "", "$ curl -sL get.icepick.sh", "$ make && make install", "", "## Usage", "", "icepick scan --subnet 07", "icepick breach --quiet", "icepick clean --all", "", "## Notes", "", "- never run it twice", "- keep the deck cool", "- burn the logs", ""];
const PATCH = ["fn breach(&mut self) {", "  let key = ice.next()?;", "  self.trace.pause();", "  if key.is_hot() {", "    retry(3).await?;", "  }", "  shard.unlock(key)", "}", "", "impl Drop for Daemon {", "  fn drop(&mut self) {", "    self.logs.burn();", "  }", "}"];
const CODE = ["use deck::{Ice, Port};", "", "async fn main() {", "  let deck = Deck::open()", "    .await.unwrap();", "  for port in scan(7) {", "    if port.is_open() {", "      deck.jack(port);", "    }", "  }", "  deck.sync().await;", "  println!(\"done\");", "}", ""];
const FOUND = [["arasaka subnet map", "nc://wiki/arasaka/net"], ["icebreaker cheatsheet", "git.night.city/ice"], ["trace timing, explained", "blog.bartmoss.io/42"], ["daemon patterns in rust", "docs.netwatch.dev/d"], ["port 7 always answers", "forum.afterlife.bar/7"]];
const ERRORS = ["ERR exit status 1", "ICE detected", "connection reset", "access denied", "trace 87%", "daemon killed", "rollback shard 12", "ERR checksum", "re-routing...", "patching hole"];
const THOUGHTS = ["parse intent", "recall ctx", "weigh paths", "check facts", "plan steps", "hmm...", "what if...", "trace cause"];

// The screens hang on a circle around her: [degrees to the viewer's right, up from her chest, radius, width, height].
const LAYOUTS = {
  desk: { matrix: [-37, 0.25, 0.37, 0.27, 0.3], log: [41, 0.18, 0.37, 0.2, 0.24], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  // One of them nearer and larger, while she has a good look at it.
  deskLog: { matrix: [-37, 0.25, 0.37, 0.27, 0.3], log: [35, 0.25, 0.31, 0.24, 0.29], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  deskMatrix: { matrix: [-34, 0.27, 0.32, 0.28, 0.32], log: [41, 0.18, 0.37, 0.2, 0.24], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  wall: { matrix: [-37, 0.24, 0.39, 0.27, 0.28], log: [37, 0.24, 0.39, 0.25, 0.28], strip: [0, 0.455, 0.33, 0.3, 0.08] },
  small: { matrix: [0, 0.1, 0.36, 0.13, 0.155], log: [58, 0.32, 0.36, 0.12, 0.14], strip: [-54, 0.36, 0.36, 0.15, 0.04] },
  wide: { matrix: [0, 0.2, 0.39, 0.44, 0.34], net: [68, 0.36, 0.39, 0.18, 0.16], strip: [0, -0.05, 0.39, 0.34, 0.08] },
  orbit: { matrix: [43, 0.2, 0.38, 0.25, 0.24], map: [-62, 0.33, 0.38, 0.22, 0.22], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  breach: { matrix: [-28, 0.27, 0.39, 0.29, 0.33], map: [48, 0.34, 0.38, 0.21, 0.21], strip: [31, 0.07, 0.39, 0.27, 0.064] },
  // Close to her eyes, turning with her head. Up is counted from the head bone.
  mind: { term: [47, 0.085, 0.215, 0.2, 0.137], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindLeft: { status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09] }, // leaves the other side free for her hand
  // Other things on the same places, so that not every thought looks the same: what hangs together, and what is left to do.
  mindB: { nodes: [58, 0.1, 0.215, 0.24, 0.18], todo: [-55, 0.08, 0.21, 0.12, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindC: { trend: [47, 0.1, 0.215, 0.2, 0.085], todo: [50, 0.0, 0.215, 0.11, 0.08], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09] },
  // One of those by her eyes, pulled close and large to be read properly; the others stay where they are.
  mindTerm: { term: [18, 0.0, 0.2, 0.25, 0.17], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindMemo: { term: [47, 0.085, 0.215, 0.2, 0.137], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-18, 0.0, 0.2, 0.17, 0.14], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  // All else hangs on one circle around her, a third of a metre from her middle, and stays there whichever way she turns her head.
  // Her notes in two rows before her. The one she looks at is large; then two of them side by side.
  aroundNotes1: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.19, 0.34, 0.23, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.36, 0.34, 0.121, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes2: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [-2, -0.19, 0.34, 0.149, 0.2], todo: [28, -0.19, 0.34, 0.203, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.36, 0.34, 0.121, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes3: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.18, 0.34, 0.149, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.35, 0.34, 0.189, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes4: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.19, 0.34, 0.149, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-28, -0.35, 0.34, 0.23, 0.2], memo: [2, -0.36, 0.34, 0.108, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundPair: { nodes: [-47, -0.14, 0.34, 0.08, 0.2], term: [-19, -0.27, 0.34, 0.21, 0.2], todo: [47, -0.14, 0.34, 0.08, 0.2], trend: [19, -0.27, 0.34, 0.2, 0.2], memo: [-47, -0.38, 0.34, 0.07, 0.2], status: [47, -0.38, 0.34, 0.09, 0.2] },
  // A call is a small card beside her face, on the viewer's side, with a plot of the voice under it.
  call: { call: [36, 0.08, 0.42, 0.155, 0.194], voice: [36, -0.056, 0.42, 0.155, 0.055] },
  // One layout for each kind of work.
  read: { doc: [-33, 0.17, 0.39, 0.31, 0.42], log: [50, 0.3, 0.39, 0.2, 0.24], strip: [47, 0.08, 0.39, 0.24, 0.062] },
  edit: { diff: [-46, 0.24, 0.39, 0.29, 0.32], doc: [48, 0.24, 0.39, 0.22, 0.3], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  web: { tabs: [-48, 0.24, 0.39, 0.27, 0.27], log: [50, 0.26, 0.39, 0.22, 0.26], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  agents: { matrix: [0, -0.02, 0.4, 0.2, 0.2], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  // Deep in the net: two places to work at, one on each side of her body. Bent around a point far behind her.
  // She has curved screens around her. Her copy has flat ones at several places behind her, right, high and low at her left, high at her right,
  // with small ones about, none of them straight: it flies from one to the next. On a dive some turn red until they are put right, and they flicker.
  // Before her body, one monitor shows her heart.
  dive: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-19.5, 0.14, 1.1, 0.13, 0.15, 0, 0.12], log: [-13, 0.38, 1.1, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.1, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-5, -0.3, 1.1, 0.13, 0.11, 0, -0.08], diff: [15, -0.14, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [2, -0.4, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] },
  // What she shows while she explains.
  slide: { slide: [-42, 0.2, 0.42, 0.31, 0.207] },
  // Her plot hangs before her eyes, where she sees it while she works: over her head it was of no use to her.
  // So much work that she needs a second pair of hands: her own screen before her, and two more behind her, one at each side, for her copy.
  team: { matrix: [0, -0.07, 0.39, 0.44, 0.2], strip: [0, 0.075, 0.39, 0.3, 0.05], tabs: [60, -0.14, 0.39, 0.18, 0.16], doc: [12.5, 0.2, 1.1, 0.15, 0.2, 0, 0.03], net: [14.5, 0.5, 1.1, 0.16, 0.14, 0, -0.05], diff: [21, 0.02, 1.1, 0.14, 0.15, 0, 0.09], code: [3, 0.67, 1.1, 0.14, 0.12, 0, 0.1], log: [-12.5, 0.44, 1.1, 0.15, 0.19, 0, -0.05], map: [-15, 0.06, 1.1, 0.15, 0.15, 0, 0.06], tail: [-21.5, 0.21, 1.1, 0.14, 0.12, 0, -0.08] }, // hers low around her, its own higher: none before another
  denied: { warning: [0, 0.0, 0.42, 0.3, 0.122] },
  // The same deep in the net, and something has found her: a warning hangs over her head.
  danger: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-19.5, 0.14, 1.1, 0.13, 0.15, 0, 0.12], log: [-13, 0.38, 1.1, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.1, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-5, -0.3, 1.1, 0.13, 0.11, 0, -0.08], diff: [15, -0.14, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [2, -0.4, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13], warning: [0, 0.7, 1.1, 0.32, 0.13] },
  // fled: it is on its way home, and they shake and turn red ever more. burst: it is back, and they burst one after the other. after: what is left, her own body.
  fled: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-19.5, 0.14, 1.1, 0.13, 0.15, 0, 0.12], log: [-13, 0.38, 1.1, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.1, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-5, -0.3, 1.1, 0.13, 0.11, 0, -0.08], diff: [15, -0.14, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [2, -0.4, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] , warning: [0, 0.7, 1.1, 0.32, 0.13] },
  burst: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-19.5, 0.14, 1.1, 0.13, 0.15, 0, 0.12], log: [-13, 0.38, 1.1, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.1, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-5, -0.3, 1.1, 0.13, 0.11, 0, -0.08], diff: [15, -0.14, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [2, -0.4, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] , warning: [0, 0.7, 1.1, 0.32, 0.13] },
  after: { vitals: [0, 0.03, 0.34, 0.2, 0.13] },
  alarm: { warning: [0, -0.05, 0.42, 0.34, 0.15], matrix: [-44, 0.27, 0.39, 0.27, 0.3], log: [44, 0.27, 0.39, 0.24, 0.3], strip: [0, 0.455, 0.33, 0.3, 0.08] },
};

// While she waits, the screens she worked at go round behind her as they are and stay there, and one more goes with them: the bar
// that fills. No other screens for the wait: all of them changing at once looked as if she had begun something else.
const BAR = [138, -0.1, 0.4, -0.27, 0.157], rest = (from) => ({ ...Object.fromEntries(Object.entries(LAYOUTS[from]).map(([name, [degrees, ...more]]) => [name, [degrees + 180, ...more]])), waiting: BAR }); // BAR: at her side by her hip; its width is turned round, so it is read from the front once it hangs behind her
LAYOUTS.wait = rest("desk");
// Nothing of hers reaches further to the side than this, in metres. A screen that would is moved round to her front.
const SIDE = 0.325;
// All of her copy's screens hang at one distance, a hand's reach before where it works (z about -0.15, the copy at -0.4): nearer to it, its arms and head came through them.
const BEHIND = { team: ["doc", "log", "map", "net", "code", "tail", "diff"] }, BEFORE = { ...Object.fromEntries(["dive", "danger", "fled", "burst", "after"].map((name) => [name, ["vitals"]])) }; // and these hang before her though the rest is far behind
const FAR = /^(dive|danger|fled|burst|after)$/; // these are bent around a point far behind her
for (const layout of [...Object.entries(LAYOUTS)].filter(([name]) => !/^(call|wait|around)/.test(name) && !FAR.test(name)).map(([, l]) => l)) for (const place of Object.values(layout)) {
  const [degrees, , r, w] = place, half = (w / 2 / r) * (180 / Math.PI), most = r > SIDE ? (Math.asin(SIDE / r) * 180) / Math.PI : 90;
  if (Math.abs(degrees) + half > most && Math.abs(degrees) < 180 - most) place[0] = Math.sign(degrees) * Math.max(0, most - Math.min(half, most));
}
// The plans stand on a turntable around her, see turntable.js; only their size is given here.
LAYOUTS.menu = Object.fromEntries([0, 1, 2, 3, 4].map((n) => ["option" + n, [0, 0, 1, 0.115, 0.146]]));

function frame(g, w, h, c, title, time) {
  g.clearRect(0, 0, w, h);
  g.globalAlpha = 0.34; g.fillStyle = c.main; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.2; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.07; g.fillStyle = c.hot;
  for (let y = (time * 40) % 8; y < h; y += 8) g.fillRect(0, y, w, 2);
  g.globalAlpha = 0.95; g.fillStyle = c.main; g.fillRect(0, 0, w, 34);
  g.fillStyle = c.hot; g.font = "700 20px Menlo, monospace"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(title, 12, 18);
  g.strokeStyle = c.soft; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
}

// Dark glass with a bright edge.
function pane(g, w, h, c) {
  g.clearRect(0, 0, w, h); g.textBaseline = "middle";
  g.globalAlpha = 0.72; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
  g.globalAlpha = 1; g.strokeStyle = c.main; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
}

// What a screen shows changes from motion to motion: each of these may show any of its list, and no two screens of a layout show the same.
// Not where a screen is what the motion is about (the page she reads, the patch she edits, a call, a warning) or where all of them hang at once.
// Only what fits the shape of a screen: lines of writing run over the edge of a low one, and leave a tall one half empty.
const CAST = { log: ["log", "tail", "map", "radar", "net", "code", "diff"], matrix: ["matrix", "map", "radar", "net", "diff"], term: ["term", "nodes", "trend"], nodes: ["nodes", "trend"], trend: ["trend", "nodes"], todo: ["todo", "memo"] };
const AS_IS = /^(read|edit|alarm|denied|team|dive|danger|fled|burst|after|call|wait|menu|slide|around)/;

const rnd = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
// A line that is typed into a screen and what comes back, one command after the other, round and round: it shows that something is being done there.
function typed(g, x, y, wide, lines, time, c, px = 13) {
  const span = 3.4, [ask, answer] = lines[Math.floor(time / span) % lines.length], shown = Math.floor((time % span) * 24), done = shown >= ask.length + 5, text = "> " + ask.slice(0, shown) + (done || Math.sin(time * 12) < 0 ? "" : "_");
  g.globalAlpha = 1; g.font = `700 ${px}px Menlo, monospace`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.hot; g.fillText(text, x, y, wide * 0.66);
  if (done) { g.textAlign = "right"; g.fillStyle = c.soft; g.fillText(answer, x + wide, y, wide * 0.32); }
}
// A small box of numbers beside what they are about; its first line is its name. Returns its width and height.
function readout(g, x, y, rows, c, px = 12) {
  g.font = `700 ${px}px Menlo, monospace`; const wide = Math.max(...rows.map((r) => g.measureText(r).width)) + 10, tall = rows.length * (px + 3) + 7;
  g.globalAlpha = 0.85; g.fillStyle = c.deep; g.fillRect(x, y, wide, tall); g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y + 0.5, wide, tall);
  g.textAlign = "left"; g.textBaseline = "middle"; rows.forEach((r, i) => { g.fillStyle = i ? c.soft : c.hot; g.fillText(r, x + 5, y + 5 + (px + 3) * (i + 0.5)); }); return [wide, tall];
}

// A picture that breaks down, k from 0 to 1, each time a little more of what the last time left: strips of it slip sideways, more and
// further each time, and lines of it drop out, until hardly anything is left to see. Nothing in it grows brighter: turned to its
// negative it flashed, and crumbling away in pieces it looked like a trick and not like a fault.
function ruin(g, w, h, k) {
  const c = g.canvas; g.save(); g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  for (let i = 0; i < 2 + 6 * k; i++) { const y = Math.random() * h, tall = 3 + Math.random() * (0.05 + 0.2 * k) * h; g.drawImage(c, 0, y, w, tall, (Math.random() - 0.5) * w * (0.15 + 0.9 * k), y, w, tall); }
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 3 + 26 * k * k; i++) g.fillRect(0, Math.random() * h, w, 1 + Math.random() * (2 + 10 * k));
  g.restore();
}

// One beat of her heart: a flat line with a small wave, a sharp peak, a dip and a round wave after it.
const pulse = (u) => { const x = u % 1; return x < 0.1 ? 0.12 * Math.sin((x / 0.1) * Math.PI) : x > 0.16 && x < 0.2 ? -0.2 : x >= 0.2 && x < 0.26 ? 1 - (Math.abs(x - 0.23) / 0.03) * 0.2 : x >= 0.26 && x < 0.31 ? -0.35 : x > 0.42 && x < 0.58 ? 0.2 * Math.sin(((x - 0.42) / 0.16) * Math.PI) : 0; };
const DRAW = {
  // Breach protocol: a grid of bytes with a cursor that walks row, column, row, column.
  matrix(g, w, h, c, time) {
    frame(g, w, h, c, "BREACH TIME " + (60 - (time * 1.7) % 60).toFixed(2), time);
    const cols = 6, rows = 5, top = 74, cell = [(w - 40) / cols, 58], step = Math.floor(time * 1.4), col = (step * 5) % cols, row = (step * 3) % rows, across = step % 2 === 0;
    g.globalAlpha = 0.8; g.fillStyle = c.soft; g.font = "600 17px Menlo, monospace"; g.textAlign = "left"; g.fillText("CODE MATRIX", 20, 56);
    g.globalAlpha = 0.3; g.fillStyle = c.hot;
    if (across) g.fillRect(14, top + row * cell[1], w - 28, cell[1] - 6); else g.fillRect(20 + col * cell[0], top, cell[0] - 4, rows * cell[1] - 6);
    g.font = "700 27px Menlo, monospace"; g.textAlign = "center";
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = x === col && y === row, near = across ? y === row : x === col;
      g.globalAlpha = on ? 1 : near ? 0.95 : 0.7; g.fillStyle = on ? "#ffffff" : near ? c.hot : c.soft;
      g.fillText(BYTES[(x * 7 + y * 5 + Math.floor(time * 0.23 + x + y)) % 6], 20 + (x + 0.5) * cell[0], top + (y + 0.45) * cell[1]);
      if (on) { g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.strokeRect(22 + x * cell[0], top + 3 + y * cell[1], cell[0] - 8, cell[1] - 12); }
    }
    const low = top + rows * cell[1] + 14;
    g.globalAlpha = 0.85; g.fillStyle = c.soft; g.font = "600 16px Menlo, monospace"; g.textAlign = "left"; g.fillText("SEQUENCE REQUIRED TO UPLOAD", 20, low);
    for (let i = 0; i < 5; i++) {
      const done = i < step % 6;
      g.globalAlpha = done ? 0.95 : 0.4; g.strokeStyle = c.hot; g.lineWidth = 2; g.strokeRect(20 + i * 62, low + 16, 52, 36);
      g.fillStyle = done ? "#ffffff" : c.soft; g.font = "700 20px Menlo, monospace"; g.fillText(BYTES[(i * 5 + 2) % 6], 33 + i * 62, low + 35);
    }
    const part = (time * 0.11) % 1;
    g.globalAlpha = 0.4; g.fillStyle = c.deep; g.fillRect(20, h - 44, w - 110, 18);
    g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(20, h - 44, (w - 110) * part, 18);
    g.font = "700 20px Menlo, monospace"; g.fillText(Math.floor(part * 100) + "%", w - 78, h - 34);
  },
  log(g, w, h, c, time) {
    const LINES = c === PALETTES.alarm ? ERRORS : LOG;
    frame(g, w, h, c, c === PALETTES.alarm ? "ERROR.LOG" : "SYS.LOG", time);
    g.font = "600 17px Menlo, monospace"; g.textAlign = "left";
    const first = Math.floor(time * 3.2), rows = Math.floor((h - 130) / 25);
    for (let i = 0; i < rows; i++) {
      const line = LINES[(first + i) % LINES.length], last = i === rows - 1;
      g.globalAlpha = last ? 1 : 0.45 + 0.4 * i / rows; g.fillStyle = last ? "#ffffff" : c.soft;
      g.fillText("> " + (last ? line.slice(0, Math.floor(((time * 3.2) % 1) * 1.6 * line.length)) + "_" : line), 14, 58 + i * 25);
    }
    for (let i = 0; i < 16; i++) {
      const v = 0.3 + 0.7 * Math.abs(Math.sin(time * (1.1 + (i % 5) * 0.37) + i));
      g.globalAlpha = 0.85; g.fillStyle = c.hot; g.fillRect(16 + i * (w - 32) / 16, h - 14 - 46 * v, (w - 32) / 16 - 5, 46 * v);
    }
  },
  // Her link to the net: what she sends and what comes back over the last seconds, with the numbers and the packets beside it.
  strip(g, w, h, c, time) {
    frame(g, w, h, c, "UPLINK", time);
    const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, left = 12, right = 322, top = 42, low = h - 10, tall = low - top, t = time * 1.6;
    const down = (x) => { const u = x / 50 + t; return 0.42 + 0.2 * Math.sin(u * 1.3) + 0.14 * Math.sin(u * 3.1 + 1) + 0.16 * (noise(Math.floor(u * 4)) - 0.5); };
    const up = (x) => { const u = x / 50 + t; return Math.min(1, 0.2 + 0.62 * Math.exp(-((((u * 0.62) % 1.5) - 0.75) ** 2) * 60) + 0.1 * noise(Math.floor(u * 9))); };
    g.textAlign = "right"; g.font = "700 15px Menlo, monospace"; g.fillStyle = c.hot; g.globalAlpha = 0.9; g.fillText("CH 07", w - 84, 18); g.globalAlpha = Math.sin(time * 5) > 0 ? 1 : 0.35; g.fillText("\u25CF LIVE", w - 12, 18);
    g.globalAlpha = 0.22; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); // the paper it is written on runs along
    for (let x = right - ((t * 50) % 31); x > left; x -= 31) { g.moveTo(x, top); g.lineTo(x, low); }
    for (let k = 0; k <= 2; k++) { g.moveTo(left, top + (tall * k) / 2); g.lineTo(right, top + (tall * k) / 2); }
    g.stroke();
    g.beginPath(); g.moveTo(left, low); for (let x = left; x <= right; x += 5) g.lineTo(x, low - down(x) * tall); g.lineTo(right, low); g.closePath(); g.globalAlpha = 0.28; g.fillStyle = c.soft; g.fill();
    g.beginPath(); for (let x = left; x <= right; x += 5) g.lineTo(x, low - down(x) * tall); g.globalAlpha = 0.8; g.strokeStyle = c.soft; g.lineWidth = 2; g.stroke();
    g.beginPath(); for (let x = left; x <= right; x += 4) g.lineTo(x, low - up(x) * tall); g.globalAlpha = 0.98; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = c.hot; g.beginPath(); g.arc(right, low - up(right) * tall, 4.5, 0, 7); g.fill(); // now
    g.font = "700 16px Menlo, monospace"; g.globalAlpha = 0.95;
    [["TX", Math.round(180 + 700 * up(right)) + " kb/s", c.hot], ["RX", (0.4 + 2.2 * down(right)).toFixed(1) + " Mb/s", c.soft], ["PING", Math.round(18 + 30 * noise(Math.floor(time * 2))) + " ms", c.soft]].forEach(([name, value, colour], k) => {
      g.fillStyle = colour; g.textAlign = "left"; g.fillText(name, 336, 52 + k * 19); g.textAlign = "right"; g.fillText(value, w - 12, 52 + k * 19);
    });
    for (let k = 0; k < 12; k++) { const level = 0.25 + 0.75 * noise(k * 3.7 + Math.floor(time * 7 + k * 0.4)); g.globalAlpha = 0.85; g.fillStyle = k > 8 ? c.hot : c.main; g.fillRect(336 + k * 11, low - level * 14, 8, level * 14); }
    g.textAlign = "left";
  },
  warning(g, w, h, c, time, info) {
    const lit = Math.sin(time * 14) > -0.35;
    g.clearRect(0, 0, w, h); g.globalAlpha = lit ? 0.72 : 0.4; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.95; g.fillStyle = c.main;
    for (const y of [0, h - 26]) for (let x = -30 + ((time * 60) % 44); x < w + 30; x += 44) { g.beginPath(); g.moveTo(x, y + 26); g.lineTo(x + 22, y + 26); g.lineTo(x + 40, y); g.lineTo(x + 18, y); g.fill(); }
    g.globalAlpha = lit ? 1 : 0.45; g.fillStyle = c.hot; g.strokeStyle = c.hot; g.lineWidth = 9; g.lineJoin = "round";
    g.beginPath(); g.moveTo(78, 52); g.lineTo(126, 142); g.lineTo(30, 142); g.closePath(); g.stroke();
    g.font = "800 60px Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 78, 112);
    g.textAlign = "left"; g.font = "800 72px Menlo, monospace"; const [word, line] = { denied: ["DENIED", "NOT YOUR DECK // LOG OUT"], danger: ["WARNING", "BLACK ICE // PULL OUT"] }[/^(fled|burst)$/.test(info.layout) ? "danger" : info.layout] || ["ERROR", "ICE DETECTED // RETRY"]; g.fillText(word, 160, 88);
    g.font = "600 25px Menlo, monospace"; g.fillStyle = c.soft; g.fillText(line, 162, 140);
  },
  // An amber terminal in which her thoughts are typed out: those she is done with are ticked off, and below it says how far she is.
  term(g, w, h, c, time) {
    pane(g, w, h, c); g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(0, 0, w, 38);
    g.fillStyle = c.deep; for (let i = 0; i < 3; i++) g.fillRect(12 + i * 24, 13, 13, 13);
    g.font = "700 22px Menlo, monospace"; g.textAlign = "right"; g.fillText("~/mind", w - 12, 20);
    const pace = 1.1, first = Math.floor(time * pace), typed = (time * pace) % 1, rows = 5;
    for (let i = 0; i < rows; i++) {
      const line = THOUGHTS[(first + i) % THOUGHTS.length], last = i === rows - 1, y = 66 + i * 36;
      g.font = "600 20px Menlo, monospace"; g.textAlign = "right"; g.globalAlpha = 0.45; g.fillStyle = c.soft; g.fillText(String((first + i) % 97 + 1).padStart(2, "0"), 40, y);
      g.font = "700 27px Menlo, monospace"; g.textAlign = "left"; g.globalAlpha = last ? 1 : 0.5 + i * 0.1; g.fillStyle = last ? c.hot : c.soft;
      g.fillText("> " + (last ? line.slice(0, Math.floor(typed * 1.5 * line.length)) + (Math.sin(time * 12) > 0 ? "\u2588" : "") : line), 52, y);
      if (!last) { g.textAlign = "right"; g.font = "700 20px Menlo, monospace"; g.fillStyle = c.main; g.fillText((first + i) % 5 === 3 ? "??" : "ok", w - 16, y); }
    }
    const part = ((time * pace) % 8) / 8, low = h - 34;
    g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(14, low, w - 150, 16); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(14, low, (w - 150) * part, 16);
    g.font = "700 20px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.soft; g.fillText("step " + (Math.floor(part * 8) + 1) + "/8", w - 124, low + 9);
    for (let i = 0; i < 4; i++) { const v = 0.3 + 0.7 * Math.abs(Math.sin(time * 3 + i * 1.3)); g.fillStyle = c.main; g.fillRect(w - 38 + i * 7, low + 16 - 16 * v, 4, 16 * v); }
  },
  // How her body is doing while she is out of it: her heart, drawn as it beats, and what else keeps her alive. In danger it races and all is red.
  vitals(g, w, h, c, time, info) {
    const bad = info.danger || 0, tone = bad > 0.3 ? { main: "#ff4d5e", hot: "#ffe3e6", soft: "#ff9aa4", deep: "#3a0a10" } : c, rate = Math.round(58 + 86 * bad + 2 * Math.sin(time * 0.23));
    glass(g, w, h, tone, bad > 0.3 ? "VITALS  UNSTABLE" : "VITALS  LUCY.K");
    g.textAlign = "right"; g.fillStyle = tone.hot; g.font = "800 64px Menlo, monospace"; g.globalAlpha = bad > 0.3 && Math.sin(time * 14) > 0 ? 0.55 : 1; g.fillText(String(rate), w - 96, 98); g.font = "700 24px Menlo, monospace"; g.fillText("BPM", w - 26, 108);
    const trace = info.trace || [], low = 96, tall = 60; g.globalAlpha = 1; g.strokeStyle = tone.hot; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath();
    trace.forEach((v, i) => { const x = 252 - (trace.length - 1 - i) * 0.8; if (x < 22) return; g.lineTo(x, low - v * tall); }); g.stroke(); // 80 px a second
    g.fillStyle = tone.hot; g.beginPath(); g.arc(252, low - (trace[trace.length - 1] || 0) * tall, 6, 0, 7); g.fill();
    [["SYNC", 0.92 - 0.5 * bad + 0.03 * Math.sin(time * 2)], ["O2", 0.97 - 0.12 * bad], ["TEMP", 0.45 + 0.4 * bad], ["ICE", 0.1 + 0.85 * bad]].forEach(([name, v], i) => {
      const y = 160 + i * 32; g.font = "700 20px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = tone.soft; g.globalAlpha = 0.9; g.fillText(name, 24, y);
      g.globalAlpha = 0.25; g.fillStyle = tone.main; g.fillRect(96, y - 8, w - 190, 16); g.globalAlpha = 1; g.fillStyle = i > 1 && v > 0.7 ? tone.hot : tone.main; g.fillRect(96, y - 8, (w - 190) * Math.max(0, Math.min(1, v)), 16);
      g.textAlign = "right"; g.fillStyle = tone.hot; g.fillText(Math.round(v * 100) + "%", w - 22, y);
    });
  },
  // Someone is followed through a town: blocks and streets, a point that moves with its trail behind it, others that are not meant, and a
  // box that looks for it, finds it and locks on. Then the picture goes in close and follows it, with what is known of it in a box beside
  // it; a small map shows where in the town that is. After a while it lets go and comes out again. Under it, what is typed to do all this.
  map(g, w, h, c, time) {
    const top = 36, low = h - 46, wide = Math.min(w, low - top), mx = w / 2, my = (top + low) / 2, ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
    const u = time % 11, locked = u > 2.6 && u < 9.8, near = ease((u - 2.9) / 1.1) - ease((u - 9.4) / 1.2), zoom = 1 + 1.9 * near;
    const where = (t, k = 0) => [0.5 + 0.27 * Math.sin(t * 0.37 + k * 2.1) + 0.07 * Math.sin(t * 1.31 + 1 + k), 0.5 + 0.27 * Math.cos(t * 0.29 + 0.6 + k * 1.3) + 0.07 * Math.cos(t * 1.73 + k)], it = where(time), eye = [0.5 + (it[0] - 0.5) * near, 0.5 + (it[1] - 0.5) * near];
    const at = ([x, y]) => [mx + (x - eye[0]) * zoom * wide, my + (y - eye[1]) * zoom * wide];
    frame(g, w, h, c, "TRACK  " + (35.6 + it[1] * 0.08).toFixed(3) + "N " + (139.7 + it[0] * 0.08).toFixed(3) + "E", time);
    g.save(); g.beginPath(); g.rect(4, top, w - 8, low - top); g.clip();
    g.globalAlpha = 0.17; g.fillStyle = c.main; for (let i = 0; i < 46; i++) { const [x, y] = at([rnd(i) * 1.3 - 0.15, rnd(i + 50) * 1.3 - 0.15]), s = zoom * wide; g.fillRect(x, y, (0.04 + 0.08 * rnd(i + 100)) * s, (0.035 + 0.07 * rnd(i + 150)) * s); } // blocks
    g.globalAlpha = 0.3; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.beginPath(); for (let i = -2; i <= 14; i++) { const k = i / 12 + 0.03 * (rnd(i + 200) - 0.5); g.moveTo(...at([k, -0.3])); g.lineTo(...at([k + 0.06 * (rnd(i + 220) - 0.5), 1.3])); g.moveTo(...at([-0.3, k])); g.lineTo(...at([1.3, k + 0.06 * (rnd(i + 240) - 0.5)])); } g.stroke(); // streets
    if (!locked) { const y = top + ((time * 0.7) % 1) * (low - top); g.globalAlpha = 0.5; g.fillStyle = c.hot; g.fillRect(4, y, w - 8, 2); g.globalAlpha = 0.12; g.fillRect(4, y - 26, w - 8, 26); } // it is being looked for
    g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle";
    for (let k = 1; k <= 3; k++) { const [x, y] = at(where(time * 0.8, k)); g.globalAlpha = 0.6; g.fillStyle = c.soft; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.fillText("U" + k, x + 7, y - 6); } // others
    for (let i = 26; i > 0; i--) { const [x, y] = at(where(time - i * 0.11)); g.globalAlpha = 0.75 * (1 - i / 27); g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } // where it has been
    const [x, y] = at(it), ring = (time * 1.5) % 1; g.globalAlpha = 1; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.globalAlpha = 1 - ring; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6 + 16 * ring, 0, 7); g.stroke();
    // The box: it lags behind and wanders while it looks, snaps onto the point when it has it, and is drawn with lines to the edges then.
    const lag = locked ? it : where(time - 0.9), found = ease((u - 2.6) / 0.35), [bx, by] = locked ? [x, y] : at([lag[0] + 0.05 * Math.sin(time * 2.3), lag[1] + 0.05 * Math.cos(time * 1.9)]), half = (34 - 12 * found) * (1 + 0.5 * Math.max(0, 1 - Math.abs(u - 2.75) / 0.2));
    g.globalAlpha = locked ? 1 : 0.6; g.strokeStyle = locked ? c.hot : c.soft; g.lineWidth = locked ? 3 : 2; g.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(bx + sx * half, by + sy * (half - 10)); g.lineTo(bx + sx * half, by + sy * half); g.lineTo(bx + sx * (half - 10), by + sy * half); }
    if (locked) { g.moveTo(4, by); g.lineTo(bx - half, by); g.moveTo(bx + half, by); g.lineTo(w - 4, by); g.moveTo(bx, top); g.lineTo(bx, by - half); g.moveTo(bx, by + half); g.lineTo(bx, low); } g.stroke();
    const next = where(time + 0.3), fast = Math.hypot(next[0] - it[0], next[1] - it[1]) * 900, heading = (Math.atan2(next[0] - it[0], it[1] - next[1]) * 180) / Math.PI;
    if (locked && u > 3.1) { // what is known of it, as it comes in
      const rows = ["ID 3F2A-" + String(Math.floor(time / 11) % 90 + 10), "SPD " + String(Math.round(fast)).padStart(3, " ") + " km/h", "HDG " + String(Math.round((heading + 360) % 360)).padStart(3, "0"), "CONF " + (93 + 6 * rnd(Math.floor(time * 5))).toFixed(1) + "%", "SIG " + (-62 - 9 * rnd(Math.floor(time * 4) + 7)).toFixed(0) + " dBm"].slice(0, 1 + Math.floor((u - 3.1) * 6));
      const right = bx + half + 12 + 108 < w - 6, rx = right ? bx + half + 12 : bx - half - 12 - 108, ry = Math.max(top + 4, Math.min(low - 92, by - half)); g.globalAlpha = 0.8; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx + (right ? half : -half), by - half); g.lineTo(right ? rx : rx + 108, ry + 8); g.stroke(); readout(g, rx, ry, rows, c, 12);
    }
    const small = Math.round(wide * 0.2), sx = w - small - 10, sy = top + 8; // where in the town this is
    g.globalAlpha = 0.85; g.fillStyle = c.deep; g.fillRect(sx, sy, small, small); g.globalAlpha = 1; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.strokeRect(sx + 0.5, sy + 0.5, small, small);
    g.globalAlpha = 0.9; g.strokeStyle = c.hot; g.strokeRect(sx + (eye[0] - 0.5 / zoom) * small, sy + (eye[1] - 0.5 / zoom) * small, small / zoom, small / zoom); g.fillStyle = c.hot; g.beginPath(); g.arc(sx + it[0] * small, sy + it[1] * small, 2.5, 0, 7); g.fill();
    const bar = 0.1 * zoom * wide; g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); g.moveTo(14, low - 12); g.lineTo(14, low - 18); g.moveTo(14, low - 15); g.lineTo(14 + bar, low - 15); g.moveTo(14 + bar, low - 12); g.lineTo(14 + bar, low - 18); g.stroke(); g.fillStyle = c.hot; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillText("100 m", 18 + bar, low - 15);
    g.restore();
    typed(g, 12, h - 33, w - 24, [["trace --id 3F2A --follow", "ok"], ["cam grid 7 --handoff", "4 cams"], ["predict route --t 30s", "p=0.82"]], time, c, 13);
    g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = locked ? c.hot : c.soft; g.fillText(locked ? "TARGET LOCKED" : "SEARCHING" + ".".repeat(Math.floor(time * 3) % 4), 12, h - 13); g.textAlign = "right"; g.fillStyle = c.soft; g.fillText("x" + zoom.toFixed(1) + "  " + Math.round(fast) + " km/h", w - 12, h - 13);
  },
  // What is around her: rings with their distances and the points of the compass, a beam that goes round, and points that light up as
  // it passes them and fade until it comes again. Four of them are marked, with where they are heading and where they have been, and
  // listed beside it with distance and bearing; the nearest is shown as the one to mind. One sector is watched, and the beam stirs up
  // clutter. Under the circle, where a screen is tall enough: what comes back from each bearing, and a list of what has happened.
  // A small map of the sector, and what is typed.
  radar(g, w, h, c, time) {
    const top = 40, side = Math.max(86, Math.round(w * 0.28)), foot = 44, far = Math.max(40, Math.min((w - side - 22) / 2, (h - top - foot - 10) / 2)), mx = 14 + far, my = top + far + 4, beam = (time * 1.9) % 6.283;
    frame(g, w, h, c, "RADAR  2 km  " + String(Math.round((beam * 180) / Math.PI)).padStart(3, "0"), time);
    g.globalAlpha = 0.4; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.beginPath(); for (let k = 1; k <= 4; k++) { g.moveTo(mx + (far * k) / 4, my); g.arc(mx, my, (far * k) / 4, 0, 7); } for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 6; g.moveTo(mx - Math.cos(a) * far, my - Math.sin(a) * far); g.lineTo(mx + Math.cos(a) * far, my + Math.sin(a) * far); } g.stroke();
    g.globalAlpha = 0.8; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < 36; k++) { const a = (k * Math.PI) / 18, long = k % 3 ? 4 : 8; g.moveTo(mx + Math.cos(a) * far, my + Math.sin(a) * far); g.lineTo(mx + Math.cos(a) * (far + long), my + Math.sin(a) * (far + long)); } g.stroke();
    g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; for (let k = 1; k <= 4; k++) g.fillText((k * 0.5).toFixed(1), mx + 3, my - (far * k) / 4 + 6);
    g.textAlign = "center"; g.fillStyle = c.hot; g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.fillText("N", mx, my - far + 12);
    const watch = 0.9 + 0.5 * Math.sin(time * 0.11); g.globalAlpha = 0.14; g.fillStyle = c.hot; g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, far * 0.92, watch, watch + 0.75); g.fill(); // the sector that is watched
    g.globalAlpha = 0.6; g.strokeStyle = c.hot; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(watch) * far * 0.92, my + Math.sin(watch) * far * 0.92); g.moveTo(mx, my); g.lineTo(mx + Math.cos(watch + 0.75) * far * 0.92, my + Math.sin(watch + 0.75) * far * 0.92); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 70; i++) { const a = rnd(i + 300) * 6.283, d = Math.sqrt(rnd(i + 400)) * far, lit = Math.exp(-((beam - a + 62.83) % 6.283) / 0.7); if (lit < 0.05) continue; g.globalAlpha = 0.5 * lit; g.fillStyle = c.soft; g.fillRect(mx + Math.cos(a) * d, my + Math.sin(a) * d, 2, 2); } // clutter
    for (let i = 0; i < 26; i++) { g.globalAlpha = 0.34 * (1 - i / 26) ** 2; g.fillStyle = c.main; g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, far, beam - (i + 1) * 0.05, beam - i * 0.05); g.fill(); } // the beam and its glow behind it
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(beam) * far, my + Math.sin(beam) * far); g.stroke();
    const seen = [];
    for (let i = 0; i < 24; i++) {
      const marked = i < 4, angle = rnd(i) * 6.283 + time * (marked ? 0.09 : 0.05) * (rnd(i + 9) - 0.5), reach = marked ? 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.07 * (1 + i) + i * 2)) : 0.2 + 0.75 * rnd(i + 20), lit = Math.exp(-((((beam - angle) % 6.283) + 6.283) % 6.283) / 1.6), x = mx + Math.cos(angle) * reach * far, y = my + Math.sin(angle) * reach * far;
      g.globalAlpha = marked ? 0.35 + 0.65 * lit : lit; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, marked ? 4.5 : 3, 0, 7); g.fill(); if (!marked) continue;
      const turn = angle + 1.7 + Math.sin(time * 0.3 + i), bearing = Math.round((((angle * 180) / Math.PI + 90) % 360 + 360) % 360); seen.push([Math.round(reach * 2000), bearing, i]);
      g.globalAlpha = 0.5 + 0.5 * lit; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(x - 9, y - 9, 18, 18); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(turn) * 20, y + Math.sin(turn) * 20); g.stroke(); // where it is heading
      for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.4 - 0.1 * k; g.beginPath(); g.arc(x - Math.cos(turn) * 7 * k, y - Math.sin(turn) * 7 * k, 2, 0, 7); g.fill(); } // and where it has been
      g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("T" + (i + 1), x + 12, y - 10);
    }
    const x0 = w - side, nearest = Math.min(...seen.map((s) => s[0])); g.globalAlpha = 1; g.font = "700 12px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("CONTACTS 24", x0, top + 8);
    seen.forEach(([range, bearing, i], n) => { const y = top + 28 + n * 30, hot = range === nearest; g.globalAlpha = hot && Math.sin(time * 9) > 0 ? 1 : 0.85; g.fillStyle = hot ? c.hot : c.soft; g.font = "700 12px Menlo, monospace"; g.fillText("T" + (i + 1) + " " + String(range).padStart(4, "0") + "m", x0, y); g.font = "700 10px Menlo, monospace"; g.fillText(String(bearing).padStart(3, "0") + "  " + (hot ? "CLOSE" : range < 900 ? "WATCH" : "FAR"), x0, y + 13); g.globalAlpha = 0.3; g.fillRect(x0, y + 20, side - 14, 2); g.globalAlpha = 1; g.fillRect(x0, y + 20, (side - 14) * (1 - range / 2000), 2); });
    const small = Math.min(side - 14, h - foot - (top + 28 + 4 * 30) - 8); // the sector she stands in
    if (small > 34) { const sy = h - foot - small - 2; g.globalAlpha = 0.8; g.fillStyle = c.deep; g.fillRect(x0, sy, small, small); g.globalAlpha = 0.9; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.strokeRect(x0 + 0.5, sy + 0.5, small, small); g.globalAlpha = 0.35; g.fillStyle = c.main; for (let i = 0; i < 9; i++) g.fillRect(x0 + 3 + rnd(i + 60) * (small - 16), sy + 3 + rnd(i + 70) * (small - 14), 5 + 8 * rnd(i + 80), 4 + 7 * rnd(i + 90)); g.globalAlpha = 1; g.strokeStyle = c.hot; g.beginPath(); g.arc(x0 + small / 2, sy + small / 2, small * 0.3, 0, 7); g.stroke(); g.fillStyle = c.hot; g.beginPath(); g.arc(x0 + small / 2, sy + small / 2, 2.5, 0, 7); g.fill(); }
    const from = my + far + 16, room = h - foot - from - 4, across = 2 * far; // what is left under the circle
    if (room > 34) {
      const tall = Math.min(46, room - 26), count = 48, now = Math.floor((((beam * 180) / Math.PI + 90) % 360) / (360 / count));
      g.globalAlpha = 1; g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("RETURN / BEARING", 14, from + 4); for (let k = 0; k < 4; k++) g.fillText(String(k * 90).padStart(3, "0"), 14 + (k * across) / 4, from + 19 + tall);
      for (let i = 0; i < count; i++) { const hit = seen.some(([, bearing]) => Math.floor(bearing / (360 / count)) === i), level = Math.min(1, 0.12 + 0.2 * rnd(i + Math.floor(time * 5) * 3) + (hit ? 0.6 : 0)); g.globalAlpha = i === now ? 1 : hit ? 0.9 : 0.45; g.fillStyle = hit || i === now ? c.hot : c.main; g.fillRect(14 + (i * across) / count, from + 12 + tall * (1 - level), across / count - 1.5, tall * level); }
      const lines = Math.floor((room - tall - 30) / 13); // and what has happened, the newest first
      for (let n = 0; n < Math.min(lines, 7); n++) { const k = Math.floor(time / 1.7) - n, one = seen[((k % 4) + 4) % 4], what = ["range " + one[0] + " m", "bearing " + String(one[1]).padStart(3, "0"), "course change", "signal weak", "re-acquired"][((k * 7) % 5 + 5) % 5]; g.globalAlpha = n ? 0.75 - 0.08 * n : 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = n ? c.soft : c.hot; g.fillText(String(((k % 60) + 60) % 60).padStart(2, "0") + ":" + String((((k * 17) % 60) + 60) % 60).padStart(2, "0") + "  T" + (one[2] + 1) + "  " + what, 14, from + 36 + tall + n * 13, across); }
    }
    typed(g, 12, h - 31, w - 24, [["sweep --rate 1.9 --gain 31", "ok"], ["classify T1..T4", "2 hostile"], ["handoff T" + (1 + (Math.floor(time / 10.2) % 4)) + " --to trace", "sent"]], time, c, 13);
    g.globalAlpha = 1; g.font = "700 12px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.soft; g.fillText("PRF 2.4k  NOISE " + (-92 + 3 * rnd(Math.floor(time * 3))).toFixed(0) + " dB  NEAR " + nearest + " m", 12, h - 12, w - 24);
  },
  // A dense net of nodes in layers. A pass runs through it from left to right, gathering speed and slowing down, and lights the nodes it
  // takes and the lines between them; then the error runs back the other way in the softer colour. Which nodes take part changes from
  // pass to pass, while nothing is lit. Under each layer its size; a box at the node that is most lit, with what goes through it; under the
  // net, how the error has fallen so far and where the training stands, and what is typed.
  net(g, w, h, c, time) {
    const layers = [5, 9, 12, 12, 9, 6, 3], last = layers.length - 1, top = 66, foot = Math.min(96, Math.round(h * 0.24)), low = h - foot - 36, long = 1.9, turn = Math.floor(time / long), u = (time / long) % 1, back = turn % 2 === 1;
    const eased = u * u * u * (u * (u * 6 - 15) + 10), front = (back ? 1 - eased : eased) * (last + 2) - 1, strong = Math.sin(Math.PI * u) ** 0.6, step = 1200 + Math.floor(time * 7) % 2800, loss = (s) => 0.9 * Math.exp(-s / 900) + 0.05 + 0.02 * rnd(Math.floor(s / 40)); // out of sight at both ends, where one pass fades into the next
    frame(g, w, h, c, (back ? "MLP  backprop  " : "MLP  forward   ") + "loss " + loss(step).toFixed(3), time);
    const part = (l, n) => 0.3 + 0.7 * rnd(l * 17 + n * 3.1 + Math.floor(turn / 2) * 7.7), at = (l, n) => [30 + (l * (w - 60)) / last, top + ((n + 0.5) * (low - top)) / layers[l]], lit = (x) => Math.exp(-((x - front) ** 2) / 0.55) * strong, tone = back ? c.soft : c.hot;
    g.globalAlpha = 0.13; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath();
    for (let l = 0; l < last; l++) for (let m = 0; m < layers[l]; m++) for (let n = 0; n < layers[l + 1]; n++) { g.moveTo(...at(l, m)); g.lineTo(...at(l + 1, n)); } g.stroke();
    g.strokeStyle = tone;
    for (let l = 0; l < last; l++) { const here = lit(l + 0.5); if (here < 0.04) continue;
      for (let m = 0; m < layers[l]; m++) for (let n = 0; n < layers[l + 1]; n++) { const k = here * part(l, m) * part(l + 1, n); if (k < 0.12) continue; g.globalAlpha = Math.min(0.9, k * 1.5); g.lineWidth = 0.8 + 2.2 * k; g.beginPath(); g.moveTo(...at(l, m)); g.lineTo(...at(l + 1, n)); g.stroke(); } }
    let most = [0, 0, 0];
    for (let l = 0; l <= last; l++) for (let n = 0; n < layers[l]; n++) {
      const k = lit(l) * part(l, n), [x, y] = at(l, n); if (k > most[0]) most = [k, l, n]; g.globalAlpha = 1; g.fillStyle = c.deep; g.strokeStyle = c.main; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke();
      if (k > 0.02) { g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = tone; g.beginPath(); g.arc(x, y, 3 + 4 * Math.min(1, k * 1.4), 0, 7); g.fill(); }
    }
    // Written to it, large enough to be read: what each layer is and how many it has, the size of the weights between two, and which way it runs.
    g.textAlign = "center"; g.textBaseline = "middle"; layers.forEach((count, l) => { const x = at(l, 0)[0], here = lit(l) > 0.3; g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.fillStyle = here ? c.hot : c.soft; g.fillText(l === 0 ? "in" : l === last ? "out" : "h" + l, x, low + 10); g.font = "700 11px Menlo, monospace"; g.globalAlpha = 0.85; g.fillText(count + (w < 400 || l === 0 ? "" : l === last ? " soft" : " relu"), x, low + 25); }); // on a narrow screen the numbers alone
    g.font = "700 11px Menlo, monospace"; for (let l = 0; l < last; l++) { const here = lit(l + 0.5) > 0.3; g.globalAlpha = here ? 1 : 0.6; g.fillStyle = here ? c.hot : c.soft; g.fillText((w < 400 ? "" : "W" + (l + 1) + " ") + layers[l] + "x" + layers[l + 1], (at(l, 0)[0] + at(l + 1, 0)[0]) / 2, 46); }
    if (strong > 0.2) { const x = Math.max(60, Math.min(w - 60, 30 + (front * (w - 60)) / last)); g.globalAlpha = strong; g.font = "700 13px Menlo, monospace"; g.fillStyle = tone; g.fillText(back ? "< grad" : "act >", x, 60); }
    if (most[0] > 0.25) { const [x, y] = at(most[1], most[2]), right = x + 92 < w - 6; g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(x - 10, y - 10, 20, 20); readout(g, right ? x + 14 : x - 14 - 96, Math.max(top, Math.min(low - 54, y - 16)), [(most[1] === 0 ? "in" : most[1] === last ? "out" : "h" + most[1]) + " n" + String(most[2]).padStart(2, "0"), (back ? "grad " : "act ") + (back ? -0.04 * most[0] : most[0]).toFixed(3), "bias " + (rnd(most[1] * 31 + most[2]) - 0.5).toFixed(2)], c, 13); }
    // How the error has fallen: the curve up to the step it is at, and what else is known of the training.
    const py = h - foot + 4, ph = foot - 30, pw = Math.round(w * 0.5), px = 12; g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, pw, ph);
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); for (let s = 0; s <= step; s += 40) g.lineTo(px + (s / 4000) * pw, py + ph - loss(s) * ph); g.stroke(); g.fillStyle = c.hot; g.beginPath(); g.arc(px + (step / 4000) * pw, py + ph - loss(step) * ph, 3.5, 0, 7); g.fill();
    g.font = "700 14px Menlo, monospace"; g.textAlign = "left"; [["STEP " + step + "/4000", c.hot], ["LR 3e-4  B 64", c.soft], ["ACC " + (99 - 60 * loss(step)).toFixed(1) + "%", c.soft], ["PARAMS 463", c.soft]].slice(0, Math.max(1, Math.floor(ph / 16))).forEach(([text, colour], i) => { g.fillStyle = colour; g.fillText(text, px + pw + 12, py + 8 + i * 16, w - pw - 36); }); g.font = "700 11px Menlo, monospace"; g.fillStyle = c.soft; g.fillText("LOSS", px + 5, py + 9);
    typed(g, 12, h - 13, w - 24, [["train --epochs 40 --lr 3e-4", "running"], ["eval --split val", "acc 0.91"], ["ckpt save step_" + (Math.floor(step / 400) * 400), "ok"]], time, c, 12);
  },
  // What is left to do: a list whose boxes are ticked one after the other.
  todo(g, w, h, c, time) {
    pane(g, w, h, c); const done = Math.floor(time * 0.6) % 5, part = (time * 0.6) % 1, filled = Math.min(1, part / 0.8), eased = filled * filled * (3 - 2 * filled); // the one she is at fills up, and is ticked when it is full
    for (let i = 0; i < 4; i++) {
      const y = 34 + i * 50; g.globalAlpha = i < done ? 0.6 : 1; g.strokeStyle = c.main; g.lineWidth = 4; g.strokeRect(18, y - 15, 30, 30);
      if (i < done) { g.strokeStyle = c.hot; g.beginPath(); g.moveTo(24, y); g.lineTo(31, y + 8); g.lineTo(43, y - 9); g.stroke(); }
      const long = (w - 90) * (0.55 + 0.4 * Math.abs(Math.sin(i * 2.3 + 1))), k = i < done ? 1 : i === done ? eased : 0;
      g.globalAlpha = 0.3; g.fillStyle = c.soft; g.fillRect(64, y - 7, long, 14); g.globalAlpha = i < done ? 0.6 : 1; g.fillStyle = i === done ? c.hot : c.soft; g.fillRect(64, y - 7, long * k, 14);
      if (i === done && k < 1) g.fillRect(64 + long * k - 2, y - 12, 4, 24);
    }
  },
  // Thoughts that hang together: points with lines between them, along which something runs.
  // Things that hang together: many small points and thin lines, and thoughts that run along them, several at once, each gathering speed and slowing down.
  nodes(g, w, h, c, time) {
    pane(g, w, h, c); const noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, cols = 6, rows = 4;
    const at = Array.from({ length: cols * rows }, (_, i) => [(((i % cols) + 0.5 + 0.7 * (noise(i) - 0.5)) / cols) * (w - 24) + 12 + 3 * Math.sin(time * 0.5 + i), ((Math.floor(i / cols) + 0.5 + 0.6 * (noise(i + 40) - 0.5)) / rows) * (h - 62) + 24 + 3 * Math.cos(time * 0.4 + i * 2)]);
    const lines = []; for (let i = 0; i < at.length; i++) { if (i % cols < cols - 1 && noise(i + 80) > 0.25) lines.push([i, i + 1]); if (i + cols < at.length && noise(i + 120) > 0.3) lines.push([i, i + cols]); if (i % cols < cols - 1 && i + cols < at.length && noise(i + 160) > 0.72) lines.push([i, i + cols + 1]); }
    const lit = at.map(() => 0), small = Math.max(11, Math.round(w / 27)), names = ["ctx", "plan", "fact", "risk", "goal", "path", "api", "test", "deps", "io", "auth", "cache", "queue", "log", "diff", "spec", "bug", "fix", "doc", "user", "deck", "ice", "net", "mem"]; g.lineCap = "round"; // what each point stands for
    g.globalAlpha = 0.4; g.strokeStyle = c.main; g.lineWidth = 1.5; g.beginPath(); for (const [a, b] of lines) { g.moveTo(...at[a]); g.lineTo(...at[b]); } g.stroke();
    lines.forEach(([a, b], n) => {
      const u = (time * 0.42 + noise(n + 200) * 5) % 2.2; if (u > 1) return; // each runs for a while and rests longer
      const way = noise(n + 300 + Math.floor((time * 0.42 + noise(n + 200) * 5) / 2.2)) > 0.5, s = u * u * (3 - 2 * u), k = way ? s : 1 - s, show = Math.sin(Math.PI * u) ** 0.5, from = Math.max(0, Math.min(1, way ? k - 0.3 : k + 0.3));
      const spot = (f) => [at[a][0] + (at[b][0] - at[a][0]) * f, at[a][1] + (at[b][1] - at[a][1]) * f];
      g.globalAlpha = 0.85 * show; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...spot(from)); g.lineTo(...spot(k)); g.stroke();
      g.globalAlpha = show; g.fillStyle = c.hot; g.beginPath(); g.arc(...spot(k), 3.5, 0, 7); g.fill();
      if (small > 9) { const [x, y] = spot(0.5); g.font = `700 ${small}px Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText((0.3 + 0.69 * noise(n + 600)).toFixed(2), x + 12, y - 8); } // how much goes along it
      lit[a] = Math.max(lit[a], show * (1 - k) ** 2); lit[b] = Math.max(lit[b], show * k ** 2);
    });
    at.forEach(([x, y], i) => { const big = noise(i + 500) > 0.8 ? 7 : 4.5; g.globalAlpha = 1; g.fillStyle = c.deep; g.strokeStyle = c.soft; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, big, 0, 7); g.fill(); g.stroke(); if (lit[i] > 0.03) { g.globalAlpha = lit[i]; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, big + 1.5, 0, 7); g.fill(); }
      g.globalAlpha = 0.5 + 0.5 * Math.min(1, lit[i] * 2); g.font = `700 ${small}px Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = lit[i] > 0.2 ? c.hot : c.soft; g.fillText(names[i % names.length], x, y + big + small * 0.8); });
    // The one that is lit most is looked into: a box around it and what is known of it, where there is room. And what is typed.
    const most = lit.indexOf(Math.max(...lit)), [mx, my] = at[most], links = lines.filter(([a, b]) => a === most || b === most).length;
    if (lit[most] > 0.2) { g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(mx - 11, my - 11, 22, 22); if (h > 170) readout(g, mx + 96 < w ? mx + 15 : mx - 15 - 80, Math.max(6, Math.min(h - 62, my - 16)), [names[most % names.length] + "  n" + String(most).padStart(2, "0"), "deg " + links + "  w " + lit[most].toFixed(2), "rank " + (1 + Math.floor(noise(most + 900) * 6)) + "/24"], c, 11); }
    g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("N " + at.length + "  E " + lines.length, w - 10, 14); g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("RECALL // what hangs together", 10, 14, w - 110);
    typed(g, 10, h - 12, w - 20, [["walk --from " + names[most % names.length], "3 hops"], ["link --min 0.4", lines.length + " edges"], ["rank --by flow", "ok"]], time, c, 12);
  },
  // Where something gathers: a map of heat whose hills drift, grow and sink, with lines of equal height around them. A box follows the
  // highest place, and what is measured there is written beside it; under that, how much of the field is how hot. And what is typed.
  // (A line with a point at its end looked like a tadpole on so small a screen, bars like a toy, and the heat alone said nothing.)
  trend(g, w, h, c, time, info) {
    pane(g, w, h, c); const side = Math.max(100, Math.round(w * 0.3)), foot = 20, left = 8, top = 8, cell = Math.max(7, Math.round((w - side - 18) / 30)), cols = Math.floor((w - side - 18) / cell), rows = Math.floor((h - foot - 14) / cell);
    const hills = [[0.2, 0.4, 0.43, 0.61, 0], [0.75, 0.6, -0.37, 0.47, 2], [0.5, 0.3, 0.49, -0.41, 4], [0.35, 0.75, -0.33, -0.57, 1], [0.88, 0.3, 0.27, 0.39, 3], [0.6, 0.7, -0.51, 0.33, 5]].map(([x, y, a, b, f], i) => [(x + 0.16 * Math.sin(time * a + f)) * cols, (y + 0.28 * Math.cos(time * b + f * 2)) * rows, 0.5 + 0.5 * Math.sin(time * (0.7 + 0.17 * i) + f), (0.085 + 0.03 * Math.sin(time * 0.5 + i)) * cols]); // each drifts about its place, and rises and sinks: now it is a hill, now a hollow is left
    const at = (x, y) => Math.min(1, 0.92 * hills.reduce((sum, [hx, hy, tall, wide]) => sum + tall * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (wide * wide)), 0)), v = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols + 1 }, (_, x) => at(x, y))), share = [0, 0, 0, 0, 0];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const k = (v[y][x] + v[y][x + 1] + v[y + 1][x] + v[y + 1][x + 1]) / 4; share[Math.min(4, Math.floor(k * 5))]++; if (k < 0.06) continue; g.globalAlpha = Math.min(0.95, 0.15 + k); g.fillStyle = k > 0.8 ? c.hot : k > 0.45 ? c.main : c.soft; g.fillRect(left + x * cell + 1, top + y * cell + 1, cell - 2, cell - 2); }
    // Lines of equal height: in each cell, from where the height is crossed on one edge to where it is crossed on another.
    g.globalAlpha = 0.8; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.lineCap = "round"; g.beginPath();
    for (const level of [0.15, 0.3, 0.45, 0.6, 0.75]) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const a = v[y][x], b = v[y][x + 1], d = v[y + 1][x + 1], e = v[y + 1][x]; if (a > level === b > level && b > level === d > level && d > level === e > level) continue; // most cells are crossed by no line
      const cut = (p, q) => (level - p) / (q - p), on = [];
      if (a > level !== b > level) on.push([x + cut(a, b), y]); if (b > level !== d > level) on.push([x + 1, y + cut(b, d)]); if (e > level !== d > level) on.push([x + cut(e, d), y + 1]); if (a > level !== e > level) on.push([x, y + cut(a, e)]);
      for (let i = 0; i + 1 < on.length; i += 2) { g.moveTo(left + on[i][0] * cell, top + on[i][1] * cell); g.lineTo(left + on[i + 1][0] * cell, top + on[i + 1][1] * cell); }
    }
    g.stroke();
    // The box goes to the hottest place, and glides there: it does not jump when another hill grows higher.
    let best = [0, 0, -1]; for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) if (v[y][x] > best[2]) best = [x / cols, y / rows, v[y][x]];
    const probe = (info.probe ||= best.slice(0, 2)); probe[0] += (best[0] - probe[0]) * 0.14; probe[1] += (best[1] - probe[1]) * 0.14; const px = probe[0] * cols, py = probe[1] * rows;
    const X = left + px * cell, Y = top + py * cell, half = 11 + 2 * Math.sin(time * 6), slope = Math.hypot(at(px + 1, py) - at(px - 1, py), at(px, py + 1) - at(px, py - 1)) / 2, x0 = w - side;
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(X + sx * half, Y + sy * (half - 5)); g.lineTo(X + sx * half, Y + sy * half); g.lineTo(X + sx * (half - 5), Y + sy * half); }
    g.moveTo(X - 4, Y); g.lineTo(X + 4, Y); g.moveTo(X, Y - 4); g.lineTo(X, Y + 4); g.stroke();
    g.globalAlpha = 0.45; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(left, Y); g.lineTo(X - half, Y); g.moveTo(X, top + rows * cell); g.lineTo(X, Y + half); g.stroke(); g.setLineDash([]); // down to the scales
    g.globalAlpha = 0.7; g.beginPath(); for (let x = 0; x <= cols; x += 5) { g.moveTo(left + x * cell, top + rows * cell); g.lineTo(left + x * cell, top + rows * cell + 4); } for (let y = 0; y <= rows; y += 5) { g.moveTo(left - 4, top + y * cell); g.lineTo(left, top + y * cell); } g.stroke();
    let next = [0, 0, -1]; for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) if (v[y][x] > next[2] && Math.hypot(x - best[0] * cols, y - best[1] * rows) > cols * 0.22) next = [x, y, v[y][x]]; // the second hottest place, away from the first
    if (next[2] > 0.25) { const [nx, ny] = [left + next[0] * cell, top + next[1] * cell]; g.globalAlpha = 0.75; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.strokeRect(nx - 8, ny - 8, 16, 16); g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("2: " + next[2].toFixed(2), nx + 11, ny - 8); } g.globalAlpha = 0.7; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X + half, Y - half); g.lineTo(x0, 16); g.stroke();
    const [, tall] = readout(g, x0, 8, ["PEAK " + at(px, py).toFixed(3), "X" + String(Math.round(px * 10)).padStart(3, "0") + " Y" + String(Math.round(py * 10)).padStart(3, "0"), "GRAD " + slope.toFixed(3), "SRC " + hills.filter((one) => one[2] > 0.5).length + "/6"], c, 11);
    const most = Math.max(...share.slice(1), 1), base = h - foot - 6, room = base - (8 + tall + 16); // how much of the field is how hot
    if (room > 14) { g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.globalAlpha = 1; g.fillText("DIST", x0, 8 + tall + 8); share.forEach((n, i) => { const wide = (side - 12) / 5; g.globalAlpha = 0.9; g.fillStyle = i > 3 ? c.hot : i > 1 ? c.main : c.soft; const tall = room * Math.min(1, n / most); g.fillRect(x0 + i * wide, base - tall, wide - 3, tall); }); }
    typed(g, 10, h - 12, w - 20, [["scan --field heat", "6 src"], ["fit --gauss --iter 40", "rmse 0.031"], ["track --peak", "locked"]], time, c, 12);
  },
  // How full her head is: pieces fly in and are packed against the last one, and when it is full all of them are pressed together and it
  // begins again. (Lamps in a row that only went on and off said nothing.)
  status(g, w, h, c, time) {
    pane(g, w, h, c); const ease = (u) => u * u * (3 - 2 * u), noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    const span = 7.5, round = Math.floor(time / span), u = (time % span) / span, count = 9, left = 14, wide = w - 28, top = 54, tall = 30, kept = 0.14; // kept: what is left of a round after it is pressed
    const sizes = Array.from({ length: count }, (_, i) => 0.6 + noise(round * 13 + i)), sum = sizes.reduce((x, y) => x + y, 0), step = Math.min(count, (u / 0.84) * count), press = ease(Math.max(0, (u - 0.87) / 0.13));
    g.globalAlpha = 0.22; g.fillStyle = c.main; g.fillRect(left, top, wide, tall);
    const pressed = 1 - press * (1 - kept / 0.96); let x = kept, full = kept; // both as parts of the width
    g.globalAlpha = 0.9; g.fillStyle = c.soft; g.fillRect(left, top, wide * kept * pressed, tall);
    for (let i = 0; i < Math.ceil(step); i++) {
      const long = (sizes[i] / sum) * (0.96 - kept), k = Math.min(1, (step - i) / 0.7), fly = (1 - ease(k)) * (1 - x), hit = Math.max(0, 1 - Math.abs(step - i - 0.8) / 0.5); // hit: it lights up as it meets the others
      if (k < 1) { g.globalAlpha = 0.35 * k; g.fillStyle = c.hot; g.fillRect(left + wide * (x + fly + long), top + tall / 2 - 1.5, wide * Math.min(0.16, fly) * (1 - k), 3); }
      g.globalAlpha = Math.min(1, k * 3); g.fillStyle = hit > 0.05 || press > 0 ? c.hot : i % 3 ? c.main : c.soft;
      const from = left + wide * (x + fly) * pressed, end = Math.min(left + wide, from + Math.max(1, wide * long * pressed - 2)); g.fillRect(from, top - 3 * hit, Math.max(0, end - from), tall + 6 * hit);
      x += long; full += long * ease(k);
    }
    full *= pressed; g.globalAlpha = 1; g.fillStyle = c.hot; g.textBaseline = "middle"; g.font = "700 28px Menlo, monospace"; g.textAlign = "left"; g.fillText("CTX " + Math.round(full * 100) + "%", 14, 28);
    g.font = "700 17px Menlo, monospace"; g.textAlign = "right"; g.fillStyle = press > 0 ? c.hot : c.soft; g.fillText(press > 0 ? "COMPACT" : Math.round(full * 200) + "k/200k", w - 14, 29);
  },
  memo(g, w, h, c, time) {
    pane(g, w, h, c); g.font = "700 30px Menlo, monospace"; g.textAlign = "left";
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
      const on = (x * 7 + y * 3 + Math.floor(time * 2.5)) % 9 === 0;
      g.globalAlpha = on ? 1 : 0.6; g.fillStyle = on ? c.hot : c.soft; g.fillText(BYTES[(x * 5 + y * 7 + Math.floor(time * 0.7 + x)) % 6], 14 + x * 52, 26 + y * 36);
    }
  },
  chip(g, w, h, c, time) {
    pane(g, w, h, c); g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(12, 16, 12, h - 32);
    for (let i = 0; i < 16; i++) { const v = 0.2 + 0.8 * Math.abs(Math.sin(time * 5 + i * 0.9) * Math.sin(time * 1.7 + i)); g.fillStyle = c.hot; g.fillRect(38 + i * 15, h / 2 - 28 * v, 9, 56 * v); }
  },
  // Who is calling; the viewer can read this one. While it rings, frames run outwards from the picture and the receiver shakes.
  call(g, w, h, c, time, info) {
    const ringing = info.phase === 1, over = info.phase !== 1 && info.phase !== 2, size = 200, x = (w - size) / 2, y = 34;
    pane(g, w, h, c); g.lineWidth = 4;
    if (ringing) for (const start of [0, 0.5]) { const run = (time * 1.1 + start) % 1, out = 28 * run; g.globalAlpha = 1 - run; g.strokeRect(x - out, y - out, size + 2 * out, size + 2 * out); }
    g.globalAlpha = over ? 0.45 : 1;
    if (info.picture?.complete && info.picture.naturalWidth) g.drawImage(info.picture, x, y, size, size);
    else {
      g.fillStyle = c.deep; g.fillRect(x, y, size, size); g.fillStyle = c.hot;
      g.beginPath(); g.arc(w / 2, y + 78, 38, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, y + size, 70, 66, 0, Math.PI, 0); g.fill();
    }
    g.strokeRect(x, y, size, size);
    g.save(); g.translate(x + size - 8, y + size - 8); g.fillStyle = c.main; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
    g.rotate(over ? Math.PI : -0.75 * Math.PI + (ringing ? 0.3 * Math.sin(time * 38) * Math.max(0, Math.sin(time * 6)) : 0)); // laid down when it is over
    g.strokeStyle = c.deep; g.lineWidth = 7; g.beginPath(); g.arc(0, 9, 17, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.fillStyle = c.deep; for (const side of [-1, 1]) g.fillRect(side * 15 - 6, 0, 12, 12); g.restore();
    const seconds = Math.max(0, Math.floor(time - info.since));
    g.globalAlpha = 1; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.font = "700 32px 'Avenir Next', sans-serif"; g.fillText(info.name, w / 2, 286, w - 24);
    g.globalAlpha = ringing && Math.sin(time * 9) < -0.2 ? 0.35 : 1; g.fillStyle = c.main; g.font = "800 23px Menlo, monospace";
    g.fillText(ringing ? "INCOMING CALL" : over ? "CALL ENDED" : String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"), w / 2, 322, w - 24);
  },
  // The caller's voice as a plot that runs to the left, only while they talk.
  voice(g, w, h, c, time, info) {
    if (info.phase !== 2) return g.clearRect(0, 0, w, h);
    pane(g, w, h, c); g.fillStyle = c.main; g.globalAlpha = 0.22;
    for (let x = 28; x < w - 10; x += 28) g.fillRect(x, 8, 1.5, h - 16);
    for (const y of [0.27, 0.5, 0.73]) g.fillRect(8, h * y, w - 16, 1.5);
    g.globalAlpha = 1; g.fillStyle = c.soft; const now = Math.floor(time * 20), count = 42;
    for (let i = 0; i < count; i++) {
      const t = (now - count + i) / 20; if (t < info.since) continue;
      const v = 3 + (h - 30) * Math.abs(Math.sin(t * 13.7) * Math.sin(t * 5.1 + 0.4)) * Math.max(0.08, Math.min(1, 0.75 + 0.9 * Math.sin(t * 1.9))); // words, with a breath between them
      g.fillRect(14 + i * 6, (h - v) / 2, 4, v);
    }
  },
};

Object.assign(DRAW, {
  // A page that is read line by line.
  doc(g, w, h, c, time, info) {
    frame(g, w, h, c, "README.md", time); const page = info.finger === undefined ? Math.floor(time / 3.4) : info.pages || 0, at = info.finger === undefined ? ((time / 3.4) % 1) * 15 : info.finger * 15;
    g.textAlign = "left";
    for (let i = 0; i < 15; i++) {
      const y = 62 + i * 27, line = DOC[(i + page * 8) % DOC.length], now = Math.abs(i - at) < 0.8;
      if (now) { g.globalAlpha = 0.4; g.fillStyle = c.hot; g.fillRect(10, y - 13, w - 20, 26); }
      g.globalAlpha = i < at ? 1 : 0.6; g.fillStyle = now ? "#ffffff" : i < at ? c.hot : c.soft; g.font = (line[0] === "#" ? "800" : "600") + " 18px Menlo, monospace"; g.fillText(line, 18, y);
    }
  },
  // Lines taken out and put in.
  diff(g, w, h, c, time) {
    frame(g, w, h, c, "PATCH +" + (12 + Math.floor(time * 2) % 80) + " -" + (4 + Math.floor(time) % 30), time); const first = Math.floor(time * 2.2);
    g.font = "700 22px Menlo, monospace"; g.textAlign = "left";
    for (let i = 0; i < 13; i++) {
      const n = first + i, sort = [0, 1, 1, 0, 2, 1, 0, 0, 2, 1, 1, 1, 0][n % 13], y = 62 + i * 30, colour = sort === 1 ? c.hot : sort === 2 ? "#ff7d86" : c.soft;
      if (sort) { g.globalAlpha = 0.22; g.fillStyle = colour; g.fillRect(8, y - 14, w - 16, 28); }
      g.globalAlpha = sort ? 1 : 0.55; g.fillStyle = colour; g.fillText(sort === 1 ? "+" : sort === 2 ? "-" : " ", 16, y);
      g.font = "600 19px Menlo, monospace"; g.fillText(PATCH[n % PATCH.length], 40, y); g.font = "700 22px Menlo, monospace";
    }
  },
  // Search results.
  tabs(g, w, h, c, time) {
    frame(g, w, h, c, "SEARCH", time); g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 3; g.strokeRect(16, 48, w - 32, 36);
    const query = "how to breach arasaka"; g.fillStyle = c.hot; g.font = "600 19px Menlo, monospace"; g.textAlign = "left"; g.fillText(query.slice(0, Math.floor((time * 7) % (query.length + 14))) + "_", 26, 67);
    for (let i = 0; i < 4; i++) { const y = 104 + i * 62, on = Math.floor(time * 1.1) % 4 === i; g.globalAlpha = on ? 0.42 : 0.16; g.fillStyle = c.main; g.fillRect(16, y, w - 32, 52); g.globalAlpha = on ? 1 : 0.7; const [title, link] = FOUND[(i + Math.floor(time / 6)) % FOUND.length]; g.fillStyle = c.hot; g.font = "700 19px Menlo, monospace"; g.fillText(title, 26, y + 17); g.fillStyle = c.soft; g.font = "500 16px Menlo, monospace"; g.fillText(link, 26, y + 38); }
  },
});
// Glass with a title and corners that stand out, for what hangs behind her.
function glass(g, w, h, c, title) {
  g.clearRect(0, 0, w, h); g.textBaseline = "middle"; g.globalAlpha = 0.5; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
  const light = g.createLinearGradient(0, 0, 0, h); light.addColorStop(0, c.main); light.addColorStop(0.5, "transparent"); g.globalAlpha = 0.2; g.fillStyle = light; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.6; g.strokeStyle = c.main; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.globalAlpha = 1; g.lineWidth = 9; g.beginPath();
  for (const [x, y, a, b] of [[4, 4, 1, 1], [w - 4, 4, -1, 1], [4, h - 4, 1, -1], [w - 4, h - 4, -1, -1]]) { g.moveTo(x + 34 * a, y); g.lineTo(x, y); g.lineTo(x, y + 34 * b); }
  g.stroke(); g.fillStyle = c.main; g.font = "700 24px Menlo, monospace"; g.textAlign = "left"; g.fillText(title, 24, 32);
}
// The bar itself is made of blocks, see bar.js. It never quite gets there by itself; it fills up when the work is really done.
DRAW.waiting = (g, w, h, c, time, info) => {
  const done = info.doneFor > 0 && info.progress > 0.98;
  glass(g, w, h, c, "lucy@deck: ~"); g.globalAlpha = 0.4; g.fillStyle = c.soft; g.fillRect(24, 54, w - 48, 3);
  g.globalAlpha = 1; g.fillStyle = done ? "#5ff09a" : c.hot; g.font = "800 40px Menlo, monospace"; g.fillText(done ? "done" : "waiting" + ".".repeat(Math.floor(time * 2) % 4), 26, h - 152);
  g.font = "800 62px Menlo, monospace"; g.textAlign = "right"; g.fillText(Math.round(info.progress * 100) + "%", w - 26, h - 158);
};
DRAW.code = (g, w, h, c, time) => {
  glass(g, w, h, c, "main.rs");
  g.font = "600 17px Menlo, monospace"; const first = Math.floor(time * 0.7), now = 5;
  for (let i = 0; i < 9; i++) { if (i === now) { g.globalAlpha = 0.25; g.fillStyle = c.hot; g.fillRect(10, 62 + i * 31, w - 20, 26); } g.globalAlpha = i === now ? 1 : 0.7; g.fillStyle = i === now ? "#ffffff" : c.soft; g.fillText(CODE[(first + i) % CODE.length], 16, 76 + i * 31); }
};
DRAW.tail = (g, w, h, c, time) => {
  glass(g, w, h, c, "tail -f log"); g.font = "700 22px Menlo, monospace"; const first = Math.floor(time * 0.8);
  for (let i = 0; i < 8; i++) { g.globalAlpha = 0.4 + i * 0.08; g.fillStyle = i === 7 ? c.hot : c.soft; g.fillText(LOG[(first + i) % LOG.length].slice(0, 17), 20, 78 + i * 35); }
};
// A slide for the viewer: bars that grow, a line over them and some points.
// What she shows while she explains: one of these, another each time. Each builds up over some seconds, holds, and begins anew, with
// numbers that run and a line under it of what is being done. u: how far its round is, 0 to 1; grow(from, to): how far a part that
// comes in between these two is, eased.
const SLIDES = [
  // Bars that grow one after the other, a line over them, their values, and the points she goes through.
  (g, w, h, c, time, u, grow) => {
    const step = Math.floor(time / 4) % 3, base = h - 58; g.font = "700 14px Menlo, monospace"; g.textAlign = "center";
    for (let i = 0; i < 6; i++) { const full = 0.3 + 0.65 * Math.abs(Math.sin(i * 1.7 + step * 2.1)), tall = full * grow(i * 0.07, 0.25 + i * 0.07) * 150; if (tall <= 0) continue; g.globalAlpha = i === step * 2 ? 1 : 0.65; g.fillStyle = i === step * 2 ? c.hot : c.main; g.fillRect(34 + i * 42, base - tall, 28, tall); g.fillStyle = c.hot; g.fillText(Math.round(tall * 0.66), 48 + i * 42, base - tall - 10); }
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 6 * grow(0.3, 0.7); i++) g.lineTo(48 + i * 42, base - 30 - 105 * Math.abs(Math.sin(i * 0.9 + step))); g.stroke();
    g.font = "700 22px Menlo, monospace"; g.textAlign = "left"; ["what", "why", "how", "next"].forEach((word, i) => { const on = i === step; g.globalAlpha = on ? 1 : 0.55; g.fillStyle = on ? c.hot : c.soft; g.fillText((on ? "> " : "- ") + word, 330, 92 + i * 44); });
    return [["plot --by week", "6 bars"], ["trend --fit", "+12.4%"], ["next --plan", "3 steps"]];
  },
  // How it goes through: stages in a row, what moves from one to the next, and the one that is at work with how far it is.
  (g, w, h, c, time, u, grow) => {
    const names = ["input", "parse", "plan", "build", "ship"], wide = 78, gap = (w - 48 - 5 * wide) / 4, y = 96, at = Math.min(4.999, u * 5), now = Math.floor(at);
    names.forEach((name, i) => { const x = 24 + i * (wide + gap), done = i < now, on = i === now; g.globalAlpha = on ? 1 : done ? 0.85 : 0.4; g.fillStyle = on ? c.hot : c.deep; g.strokeStyle = done || on ? c.hot : c.soft; g.lineWidth = 2.5; g.fillRect(x, y, wide, 46); g.strokeRect(x, y, wide, 46); g.fillStyle = on ? c.deep : c.hot; g.font = "700 16px Menlo, monospace"; g.textAlign = "center"; g.fillText(name, x + wide / 2, y + 23);
      if (i < 4) { g.globalAlpha = done ? 1 : 0.4; g.strokeStyle = done ? c.hot : c.soft; g.beginPath(); g.moveTo(x + wide + 4, y + 23); g.lineTo(x + wide + gap - 4, y + 23); g.lineTo(x + wide + gap - 11, y + 17); g.moveTo(x + wide + gap - 4, y + 23); g.lineTo(x + wide + gap - 11, y + 29); g.stroke(); if (on) { g.globalAlpha = 1; g.fillStyle = c.hot; g.beginPath(); g.arc(x + wide + 4 + (gap - 8) * (at % 1), y + 23, 4.5, 0, 7); g.fill(); } } });
    const part = at % 1; g.globalAlpha = 1; g.font = "700 18px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("stage " + (now + 1) + "/5  " + names[now], 24, 178); g.textAlign = "right"; g.fillText(Math.round(part * 100) + "%", w - 24, 178);
    g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(24, 196, w - 48, 14); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(24, 196, (w - 48) * part, 14);
    g.font = "700 14px Menlo, monospace"; g.textAlign = "left"; [["items", Math.round(120 + 800 * u)], ["errors", Math.floor(3 * u)], ["time", (u * 8.4).toFixed(1) + " s"], ["queue", Math.round(40 * (1 - u))]].forEach(([name, value], i) => { g.fillStyle = c.soft; g.fillText(name, 24 + i * 118, 236); g.fillStyle = c.hot; g.fillText(String(value), 24 + i * 118, 256); });
    return [["run pipeline --all", "5 stages"], ["watch --stage " + names[now], "ok"], ["retry --failed", "0 left"]];
  },
  // Before and after: for each thing that is measured a bar that goes from what it was to what it is, the number running with it, and by how much.
  (g, w, h, c, time, u, grow) => {
    const rows = [["latency", 240, 96, "ms"], ["errors", 31, 4, ""], ["memory", 512, 388, "MB"], ["coverage", 62, 91, "%"]], most = 520;
    g.font = "700 15px Menlo, monospace"; g.textAlign = "left"; g.globalAlpha = 0.8; g.fillStyle = c.soft; g.fillText("BEFORE over NOW", 150, 66);
    rows.forEach(([name, was, is, unit], i) => { const y = 96 + i * 44, k = grow(0.1 + i * 0.12, 0.4 + i * 0.12), now = was + (is - was) * k, better = name === "coverage" ? is > was : is < was;
      g.globalAlpha = 1; g.textAlign = "left"; g.font = "700 17px Menlo, monospace"; g.fillStyle = c.hot; g.fillText(name, 24, y + 4); g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(150, y - 9, ((w - 300) * was) / most, 9); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(150, y + 2, ((w - 300) * now) / most, 11);
      g.textAlign = "right"; g.fillText(Math.round(now) + unit, w - 70, y + 4); g.font = "700 14px Menlo, monospace"; g.fillStyle = better ? "#5ff09a" : c.soft; g.globalAlpha = k; g.fillText((is > was ? "+" : "") + Math.round(((is - was) / was) * 100) + "%", w - 16, y + 4); });
    return [["bench --compare main", "4 metrics"], ["diff --stat", "4 better"], ["report --short", "ok"]];
  },
  // The parts of a whole: a ring whose pieces come in one after the other, what each is beside it, and the sum in its middle.
  (g, w, h, c, time, u, grow) => {
    const parts = [["core", 0.42], ["net", 0.27], ["ui", 0.19], ["tests", 0.12]], mx = 132, my = 168, far = 78; let from = -Math.PI / 2, sum = 0;
    parts.forEach(([name, share], i) => { const k = grow(i * 0.14, 0.3 + i * 0.14), to = from + share * 6.283 * k; sum += share * k; if (k > 0.02) { g.globalAlpha = 1 - i * 0.18; g.strokeStyle = i ? c.main : c.hot; g.lineWidth = 26; g.beginPath(); g.arc(mx, my, far, from + 0.02, Math.max(from + 0.03, to - 0.02)); g.stroke(); } from += share * 6.283;
      const y = 100 + i * 42; g.globalAlpha = 0.4 + 0.6 * k; g.fillStyle = i ? c.main : c.hot; g.fillRect(264, y - 9, 18, 18); g.font = "700 18px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText(name, 294, y); g.textAlign = "right"; g.fillText(Math.round(share * k * 100) + "%", w - 24, y); g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(294, y + 13, w - 318, 3); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(294, y + 13, (w - 318) * share * k * 2.2, 3); });
    g.globalAlpha = 1; g.font = "800 30px Menlo, monospace"; g.textAlign = "center"; g.fillStyle = c.hot; g.fillText(Math.round(sum * 1840), mx, my - 4); g.font = "700 13px Menlo, monospace"; g.fillStyle = c.soft; g.fillText("lines", mx, my + 20);
    return [["count --by module", "4 parts"], ["share --top", "core 42%"], ["sum", "1840"]];
  },
  // What is done when: rows of work that fill from left to right as a line of now moves across, with their marks.
  (g, w, h, c, time, u, grow) => {
    const rows = [["scan", 0, 0.3], ["design", 0.15, 0.5], ["build", 0.4, 0.85], ["test", 0.6, 0.95], ["ship", 0.9, 1]], left = 110, wide = w - left - 28, now = left + wide * u;
    g.globalAlpha = 0.25; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 8; k++) { g.moveTo(left + (wide * k) / 8, 62); g.lineTo(left + (wide * k) / 8, 258); } g.stroke();
    rows.forEach(([name, from, to], i) => { const y = 86 + i * 36, done = Math.max(0, Math.min(1, (u - from) / (to - from))); g.globalAlpha = 1; g.font = "700 16px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = done > 0 && done < 1 ? c.hot : c.soft; g.fillText(name, 24, y);
      g.globalAlpha = 0.28; g.fillStyle = c.main; g.fillRect(left + wide * from, y - 9, wide * (to - from), 18); g.globalAlpha = 1; g.fillStyle = done >= 1 ? c.main : c.hot; g.fillRect(left + wide * from, y - 9, wide * (to - from) * done, 18);
      if (done >= 1) { g.fillStyle = c.hot; g.beginPath(); g.moveTo(left + wide * to, y - 12); g.lineTo(left + wide * to + 9, y); g.lineTo(left + wide * to, y + 12); g.lineTo(left + wide * to - 9, y); g.fill(); } });
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(now, 58); g.lineTo(now, 262); g.stroke(); g.font = "700 13px Menlo, monospace"; g.textAlign = "center"; g.fillStyle = c.hot; g.fillText("day " + (1 + Math.floor(u * 13.99)), Math.max(left + 20, Math.min(w - 40, now)), 50);
    return [["plan --weeks 2", "5 tasks"], ["status", Math.round(u * 100) + "% done"], ["risk --list", "1 late"]];
  },
  // What hangs on what: one thing, what it needs, and what those need, drawn in from the top; each leaf is ticked when it is there.
  (g, w, h, c, time, u, grow) => {
    const top = [w / 2, 80], mid = [0, 1, 2].map((i) => [96 + (i * (w - 192)) / 2, 150]), low = [0, 1, 2, 3, 4, 5].map((i) => [52 + (i * (w - 104)) / 5, 224]), line = (a, b, k) => { if (k <= 0) return; g.beginPath(); g.moveTo(a[0], a[1] + 15); g.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + 15 + (b[1] - a[1] - 30) * k); g.stroke(); };
    g.strokeStyle = c.hot; g.lineWidth = 2; g.globalAlpha = 0.9; mid.forEach((m, i) => line(top, m, grow(0.05 + i * 0.05, 0.2 + i * 0.05))); low.forEach((l, i) => line(mid[Math.floor(i / 2)], l, grow(0.3 + i * 0.05, 0.45 + i * 0.05)));
    const box = ([x, y], name, k, hot) => { if (k <= 0) return; g.globalAlpha = k; g.fillStyle = hot ? c.hot : c.deep; g.strokeStyle = c.hot; g.lineWidth = 2; g.fillRect(x - 38, y - 15, 76, 30); g.strokeRect(x - 38, y - 15, 76, 30); g.fillStyle = hot ? c.deep : c.hot; g.font = "700 14px Menlo, monospace"; g.textAlign = "center"; g.fillText(name, x, y); };
    box(top, "release", 1, true); mid.forEach((m, i) => box(m, ["api", "deck", "docs"][i], grow(0.15 + i * 0.05, 0.25 + i * 0.05))); let ready = 0;
    low.forEach((l, i) => { box(l, ["auth", "rate", "ice", "sync", "guide", "notes"][i], grow(0.4 + i * 0.05, 0.5 + i * 0.05)); if (u > 0.62 + i * 0.05) { ready++; g.globalAlpha = 1; g.strokeStyle = "#5ff09a"; g.lineWidth = 3; g.beginPath(); g.moveTo(l[0] + 22, l[1] - 22); g.lineTo(l[0] + 28, l[1] - 16); g.lineTo(l[0] + 38, l[1] - 28); g.stroke(); } });
    g.globalAlpha = 1; g.font = "700 15px Menlo, monospace"; g.textAlign = "right"; g.fillStyle = c.hot; g.fillText(ready + "/6 ready", w - 24, 66);
    return [["deps --tree release", "10 nodes"], ["check --leaves", ready + " ready"], ["order --topo", "ok"]];
  },
  // Many measurements and the line through them: the points come in, the line turns to where it fits, and how well it does is told.
  (g, w, h, c, time, u, grow) => {
    const left = 54, base = h - 66, wide = w - 200, tall = 186, fit = grow(0.35, 0.75), slope = 0.15 + 0.6 * fit, count = Math.round(38 * grow(0, 0.35));
    g.globalAlpha = 0.6; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.beginPath(); g.moveTo(left, base - tall); g.lineTo(left, base); g.lineTo(left + wide, base); for (let k = 1; k <= 4; k++) { g.moveTo(left - 4, base - (tall * k) / 4); g.lineTo(left, base - (tall * k) / 4); g.moveTo(left + (wide * k) / 4, base); g.lineTo(left + (wide * k) / 4, base + 4); } g.stroke();
    for (let i = 0; i < count; i++) { const x = rnd(i + 700), y = 0.12 + 0.75 * x + 0.22 * (rnd(i + 760) - 0.5); g.globalAlpha = 0.85; g.fillStyle = c.main; g.beginPath(); g.arc(left + x * wide, base - Math.max(0.02, Math.min(1, y)) * tall, 3.5, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 3; g.beginPath(); g.moveTo(left, base - (0.5 - slope * 0.5) * tall); g.lineTo(left + wide, base - (0.5 + slope * 0.5) * tall); g.stroke();
    readout(g, w - 132, 70, ["FIT", "n " + count, "slope " + slope.toFixed(2), "R2 " + (0.31 + 0.6 * fit).toFixed(2), "p " + (0.2 * (1 - fit) + 0.001).toFixed(3)], c, 14);
    return [["sample --n 38", "ok"], ["fit --linear", "R2 0.91"], ["predict --x 1.2", "y 1.02"]];
  },
];
DRAW.slide = (g, w, h, c, time, info) => {
  const kind = (info.slide || 0) % SLIDES.length, long = 6.5, u = Math.min(1, ((time % long) / long) * 1.25), grow = (from, to) => { const x = Math.max(0, Math.min(1, (u - from) / (to - from))); return x * x * (3 - 2 * x); };
  // The frame of her other screens: a bar with its name, lines running down it, and a fine grid behind what is shown.
  frame(g, w, h, c, "BRIEF // " + ["overview", "pipeline", "before / after", "breakdown", "schedule", "dependencies", "correlation"][kind], time);
  g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = c.hot; g.fillText(String(kind + 1).padStart(2, "0") + "/" + String(SLIDES.length).padStart(2, "0") + "  T+" + (time % long).toFixed(1), w - 12, 18);
  g.globalAlpha = 0.1; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); for (let x = 24; x < w; x += 24) { g.moveTo(x, 36); g.lineTo(x, h - 38); } for (let y = 60; y < h - 38; y += 24) { g.moveTo(4, y); g.lineTo(w - 4, y); } g.stroke();
  g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.beginPath(); g.moveTo(12, h - 38); g.lineTo(w - 12, h - 38); g.stroke();
  typed(g, 16, h - 20, w - 32, SLIDES[kind](g, w, h, c, time, u, grow), time, c, 14);
};
// An option of the menu: glass with a name. Its model turns before it, see plans.js.
const OPTIONS = [0, 1, 2, 3, 4];
for (const n of OPTIONS) {
  DRAW["option" + n] = (g, w, h, c, time, info) => {
    const seen = info.view === n, picked = seen ? info.picked : 0, green = "#5ff09a";
    g.clearRect(0, 0, w, h); g.textBaseline = "middle"; g.globalAlpha = seen ? 0.36 : 0.5; g.fillStyle = c.deep; g.fillRect(0, 0, w, h); // her finger shows through the one she touches
    const light = g.createRadialGradient(w / 2, 96, 0, w / 2, 96, 120); light.addColorStop(0, c.main); light.addColorStop(1, "transparent"); g.globalAlpha = seen ? 0.4 : 0.16; g.fillStyle = light; g.fillRect(0, 0, w, h);
    g.globalAlpha = 1; g.fillStyle = g.strokeStyle = picked ? green : c.main; g.lineWidth = seen ? 9 : 4; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    g.fillRect(0, h - 50, w, 50); g.fillStyle = c.deep; g.font = "800 23px Menlo, monospace"; g.textAlign = "center"; g.fillText("PLAN " + "ABCDE"[n], w / 2, h - 34); g.font = "700 17px Menlo, monospace"; g.fillText(PLANS[info.plans[n]]?.title || "", w / 2, h - 13);
    if (!picked) return;
    // A ring runs outwards from the finger, then the mark is drawn.
    const ring = Math.min(1, picked / 0.45), mark = Math.min(1, Math.max(0, (picked - 0.12) / 0.25));
    g.globalAlpha = 1 - ring; g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, 160, 16 + 120 * ring, 0, 7); g.stroke();
    g.globalAlpha = mark; g.fillStyle = green; g.beginPath(); g.arc(w / 2, 96, 30 + 24 * mark, 0, 7); g.fill();
    g.globalAlpha = 1; g.strokeStyle = "#10301f"; g.lineWidth = 13; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([90 * mark, 200]); g.beginPath(); g.moveTo(71, 98); g.lineTo(89, 117); g.lineTo(121, 77); g.stroke(); g.setLineDash([]);
  };
}
const SIZES = { matrix: [420, 500], log: [320, 420], strip: [480, 128], warning: [480, 196], vitals: [460, 300], map: [440, 440], net: [460, 400], term: [440, 300], todo: [300, 220], nodes: [320, 240], trend: [360, 150], status: [312, 106], memo: [226, 186], chip: [288, 96], call: [280, 346], voice: [280, 98], doc: [340, 470], diff: [380, 450], tabs: [380, 366], ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, [190, 240]])), slide: [510, 340], waiting: [690, 400], code: [274, 352], tail: [274, 352] };
const RATE = { matrix: 9, log: 12, strip: 15, warning: 20, vitals: 30, map: 24, radar: 24, net: 24, term: 12, todo: 6, nodes: 20, trend: 20, status: 8, memo: 6, chip: 15, call: 24, voice: 20, doc: 12, diff: 8, tabs: 10, ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, 24])), slide: 24, waiting: 10, code: 5, tail: 5 }; // pictures a second

export class Screens {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.scheme = "work"; this.layout = "desk"; this.slide = 0; this.waited = 0; this.shown = 0; this.table = new Turntable(scene); this.behind = 1; this.closing = 0; this.shock = 0; this.panels = {}; this.info = { plans: [0, 1, 2, 3, 4], view: -1, picked: 0, doneFor: 0, progress: 0, phase: 0, since: 0, name: "", picture: null };
    this.callers = body.character.callers.map(({ name, picture }) => ({ name, picture: picture ? Object.assign(new Image(), { src: picture }) : null }));
    for (const name in SIZES) { // a screen for each that has a size; a picture without one, like the radar, is only shown on another's screen
      const c = document.createElement("canvas"), texture = new THREE.CanvasTexture(c); [c.width, c.height] = SIZES[name];
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      const readable = /^(warning|call|voice|option.|slide|waiting|code|tail|vitals|map|net)$/.test(name), shape = new THREE.PlaneGeometry(1, 1, 14, 1);
      // She reads the screens, so the viewer sees their writing the wrong way round, except on those meant for the viewer.
      if (!readable) for (let i = 0, uv = shape.attributes.uv; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.panels[name] = { mesh, texture, g: c.getContext("2d"), size: SIZES[name], drawn: -1, at: null };
    }
  }

  get colours() { return PALETTES[this.scheme]; }

  // The monowire goes over a screen: at that moment it is torn along the line in which the wire lies on it. blade: the wire
  strike(p, camera) {
    const v = p.mesh.geometry.attributes.position, uv = p.mesh.geometry.attributes.uv, columns = v.count / 2, at = (i) => new THREE.Vector3().fromBufferAttribute(v, i), flat = (q) => { const s = q.clone().project(camera); return [s.x * camera.aspect, s.y]; };
    const [cx, cy] = flat(p.middle); let wire = this.blade.points.map((n) => flat(n.p)), near = { far: 9 };
    for (let i = 0; i < wire.length - 1; i++) {
      const [ax, ay] = wire[i], dx = wire[i + 1][0] - ax, dy = wire[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1))), x = ax + dx * t, y = ay + dy * t, far = Math.hypot(cx - x, cy - y);
      if (far < near.far) near = { far, x, y, i: i + t, side: Math.sign(dx * (cy - ay) - dy * (cx - ax)) };
    }
    near.wire = wire; const last = p.near; p.near = near; const corner = [at(0), at(columns - 1), at(columns)], [o, u, d] = corner.map(flat), size = Math.max(Math.hypot(u[0] - o[0], u[1] - o[1]), Math.hypot(d[0] - o[0], d[1] - o[1]));
    // Either it has come over the middle, or its tip has been nearly there and goes away again.
    const over = last && last.side !== near.side && near.i < wire.length - 1.05 && near.far < size && last.far < size * 3.5, by = last && last.far < size * 0.36 && near.far > last.far;
    if (!over && !by) return;
    if (last.far < near.far) { near = last; wire = last.wire; }
    // The wire on the picture of the screen, moved a little towards its middle and drawn out over its edges.
    const [ux, uy, dx, dy] = [u[0] - o[0], u[1] - o[1], d[0] - o[0], d[1] - o[1]], det = ux * dy - uy * dx || 1e-6, mirrored = uv.getX(0) > 0.5, [w, h] = p.size, mx = (cx - near.x) * 0.6, my = (cy - near.y) * 0.6;
    const on = wire.map(([x, y]) => { const a = x + mx - o[0], b = y + my - o[1], s = (a * dy - b * dx) / det, t = (ux * b - uy * a) / det; return [(mirrored ? 1 - s : s) * w, t * h]; }), inside = ([x, y]) => x > -w * 0.4 && x < w * 1.4 && y > -h * 0.4 && y < h * 1.4;
    let a = Math.max(0, Math.floor(near.i)), b = Math.min(on.length - 1, a + 1); while (a > 0 && inside(on[a - 1])) a--; while (b < on.length - 1 && inside(on[b + 1])) b++;
    const line = on.slice(a, b + 1), first = line[0], end = line[line.length - 1], long = Math.hypot(end[0] - first[0], end[1] - first[1]) || 1, along = [(end[0] - first[0]) / long, (end[1] - first[1]) / long], reach = 2 * (w + h);
    this.tear(p, [[first[0] - along[0] * reach, first[1] - along[1] * reach], ...line, [end[0] + along[0] * reach, end[1] + along[1] * reach]], [-along[1], along[0]], corner, mirrored);
  }

  // Two pieces with a glowing edge drift apart, turn and fall; the screen itself is gone and comes back after a while.
  tear(p, line, [nx, ny], [o, u, d], mirrored) {
    const [w, h] = p.size, across = u.clone().sub(o).normalize().multiplyScalar(mirrored ? -1 : 1), down = d.clone().sub(o).normalize(), reach = 4 * (w + h);
    p.pieces ||= [0, 1].map(() => {
      const c = canvas(w, h), texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(p.mesh.geometry.clone(), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); mesh.frustumCulled = false; p.mesh.parent.add(mesh); return { mesh, g: c.getContext("2d"), texture, v: new THREE.Vector3(), age: 9 };
    });
    p.pieces.forEach((piece, i) => {
      const { g, mesh } = piece, side = i ? 1 : -1, path = () => line.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))), [a, b] = [line[0], line[line.length - 1]];
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.save(); g.beginPath(); path(); g.lineTo(b[0] + nx * side * reach, b[1] + ny * side * reach); g.lineTo(a[0] + nx * side * reach, a[1] + ny * side * reach); g.closePath(); g.clip(); g.globalAlpha = 1; g.drawImage(p.g.canvas, 0, 0);
      for (const [width, colour] of [[16, "rgba(255,40,60,.45)"], [6, "#ff4a58"], [2.5, "#ffe6e2"]]) { g.lineWidth = width; g.strokeStyle = colour; g.beginPath(); path(); g.stroke(); } g.restore(); piece.texture.needsUpdate = true;
      const from = p.mesh.geometry.attributes.position, to = mesh.geometry.attributes.position; mesh.geometry.attributes.uv.copy(p.mesh.geometry.attributes.uv); mesh.geometry.attributes.uv.needsUpdate = true;
      for (let n = 0; n < from.count; n++) to.setXYZ(n, from.getX(n) - p.middle.x, from.getY(n) - p.middle.y, from.getZ(n) - p.middle.z); to.needsUpdate = true;
      mesh.position.copy(p.middle); mesh.quaternion.identity(); mesh.renderOrder = p.mesh.renderOrder; piece.age = 0;
      piece.v.copy(across).multiplyScalar(nx * side * 0.13).addScaledVector(down, ny * side * 0.13); piece.fall = piece.v.y < 0 ? 1.5 : 0.75; piece.turn = side * (0.35 + Math.random() * 0.3) * (p.middle.x < 0 ? 1 : -1);
    });
    const point = ([x, y]) => o.clone().addScaledVector(u.clone().sub(o), mirrored ? 1 - x / w : x / w).addScaledVector(d.clone().sub(o), y / h), seen = line.slice(1, -1).filter(([x, y]) => x > 0 && x < w && y > 0 && y < h);
    if (seen.length) this.blade.burst(Array.from({ length: 9 }, () => point(seen[Math.floor(Math.random() * seen.length)])));
    p.grow = 0; p.back = 0.85; p.near = null;
  }

  drift(dt, p) {
    for (const piece of p.pieces || []) {
      const { mesh } = piece; piece.age += dt; const clear = piece.age < 0.3 ? 1 : Math.max(0, 1 - (piece.age - 0.3) / 0.5); mesh.visible = clear > 0.01; if (!mesh.visible) continue;
      piece.v.y -= piece.fall * dt; mesh.position.addScaledVector(piece.v, dt); mesh.rotateZ(piece.turn * dt); mesh.material.opacity = 0.92 * clear;
    }
  }

  // She takes a screen out of the air: it is gone from its place, and whoever took it learns how it hung there. After give() a new
  // one opens, in so many seconds.
  take(name) {
    const p = this.panels[name]; if (!p?.mesh.visible || !p.middle || p.grow < 1) return null;
    const at = p.mesh.geometry.attributes.position, columns = at.count / 2, v = (i) => new THREE.Vector3().fromBufferAttribute(at, i), across = v(columns - 1).sub(v(0)), up = v(0).sub(v(columns));
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across.clone().normalize(), up.clone().normalize(), across.clone().cross(up).normalize()));
    p.grow = 0; p.back = Infinity; p.near = null; return { texture: p.texture, middle: p.middle.clone(), wide: across.length(), high: up.length(), turn, clear: p.mesh.material.opacity };
  }

  give(name, after) { const p = this.panels[name]; if (p?.grow === 0) p.back = after; }

  // A plan is a flat card: [x, y, z, yaw, width, height], leaning back a little.
  card([x, y, z, yaw, w, h], across, high, out = 0) {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, yaw, 0, "YXZ"));
    return { place: new THREE.Vector3(across * w, high * h, out).applyQuaternion(turn).add(new THREE.Vector3(x, y, z)), turn };
  }

  // A point of a screen: across and up from its middle as parts of its size, and out of it in metres towards the middle of the circle.
  // frame: the middle and the facing of the circle it hangs on, if not that of the layout
  point([degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], across, high, out = 0, [middle, facing] = [this.middle, this.facing]) {
    const angle = (degrees * Math.PI) / 180 + (across * w) / radius, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(facing);
    const place = new THREE.Vector3(Math.sin(angle) * (radius - out), up + high * h, Math.cos(angle) * (radius - out)).applyQuaternion(turn).add(middle);
    return { place, turn: turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle + (w < 0 ? Math.PI : 0))) };
  }

  // For checking: how much each screen in sight is drawn out against its picture; 1 is not at all.
  shapes() {
    return Object.fromEntries(Object.entries(this.panels).filter(([name, p]) => p.mesh.visible).map(([name, { mesh, size }]) => {
      const v = mesh.geometry.attributes.position, columns = v.count / 2, at = (i) => new THREE.Vector3().fromBufferAttribute(v, i); let wide = 0;
      for (let i = 1; i < columns; i++) wide += at(i).distanceTo(at(i - 1));
      const ratio = wide / at(0).distanceTo(at(columns)) / (size[0] / size[1]); return [name, Math.max(ratio, 1 / ratio)];
    }));
  }

  // Bends a screen around the line through this.middle.
  hang(mesh, [degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], shake) {
    const p = mesh.geometry.attributes.position, columns = p.count / 2, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(this.facing), centre = (degrees * Math.PI) / 180, r = radius;
    let sum = null;
    for (let i = 0; i < p.count; i++) {
      // Around its own middle on the circle: along the circle and towards its centre, by the angle its width takes on a circle of r.
      const a = (((i % columns) / (columns - 1) - 0.5) * w) / r, along = r * Math.sin(a), inward = r * (1 - Math.cos(a));
      const at = new THREE.Vector3(Math.sin(centre) * (radius - inward) + Math.cos(centre) * along + shake, up + (i < columns ? 0.5 : -0.5) * h, Math.cos(centre) * (radius - inward) - Math.sin(centre) * along).applyQuaternion(turn).add(this.middle);
      p.setXYZ(i, at.x, at.y, at.z); sum = sum ? sum.add(at) : at.clone();
    }
    p.needsUpdate = true; return sum.multiplyScalar(1 / p.count); // its middle
  }

  // The line of the page that is lit is the one her finger is at, while a finger is on it; else it runs down by itself. A new page
  // comes when her finger goes back up.
  read(p, pose) {
    const side = ["right", "left"].find((s) => pose[s]?.curl?.[0] < 0.1 && pose[s].curl[1] > 0.5), tip = side && position(this.body.bone(side + "IndexDistal")), info = this.info;
    const row = tip && tip.distanceTo(p.middle) < 0.22 ? Math.max(0, Math.min(1, ((0.5 - (tip.y - p.middle.y) / p.at[4]) * 470 - 62) / (27 * 15) + 0.065)) : undefined;
    if (row !== undefined && info.finger !== undefined && row < info.finger - 0.3) info.pages = (info.pages || 0) + 1;
    info.finger = row;
  }

  // Chooses anew what each screen shows, for the motion that begins. same: all show their own, as the checks need it.
  recast(same) {
    this.cast = {}; const taken = new Set();
    this.info.slide = same ? 0 : Math.floor(Math.random() * SLIDES.length); // and which slide she shows
    if (!same) for (const slot of Object.keys(CAST).sort(() => Math.random() - 0.5)) { const free = CAST[slot].filter((name) => !taken.has(name)), pick = free[Math.floor(Math.random() * free.length)]; if (pick) { this.cast[slot] = pick; taken.add(pick); } }
    for (const p of Object.values(this.panels)) p.drawn = -1;
  }

  // What the screen of this name shows at the moment.
  shows(name) { const other = this.cast?.[name], layout = this.layout === "wait" ? this.prior || "desk" : this.layout; return other && !AS_IS.test(layout) && !(other !== name && other in LAYOUTS[layout]) ? other : name; }

  // Draws a screen again when it is time to.
  paint(name, p, order, time, pose, eye, face) {
    // What is nearer to the viewer is drawn later. The chip hangs right before her eye and must not sink into her hair, but it does not show through her head.
    p.mesh.renderOrder = 10 + Math.max(0, Math.min(1.9, 1 + p.middle.dot(eye))); p.mesh.material.depthTest = name !== "chip" || !face;
    const picture = this.shows(name);
    // A screen that breaks up is not drawn anew: what is left of its picture is broken further, twelve times a second. Drawn anew and
    // broken again in every picture, all of them together took six times as long as she has for one, and she stood still meanwhile.
    if (p.ruin) { if (time - p.drawn < 1 / 12 && time >= p.drawn) return; ruin(p.g, ...p.size, p.ruin); p.texture.needsUpdate = true; p.drawn = time; return; }
    if (time - p.drawn <= 1 / RATE[picture] && !(name === "waiting" && pose.done && this.info.progress < 1) && time >= p.drawn) return;
    const colours = name === "warning" && /^(danger|fled|burst)$/.test(this.layout) ? PALETTES.dive : p.red > time || (this.layout === "after" && this.info.danger > 0.3) ? PALETTES.alarm : this.colours; // her screens keep their colour: only the warning is red
    DRAW[picture](p.g, ...p.size, colours, time, this.info); p.texture.needsUpdate = true; p.drawn = time;
  }

  // A plan goes round on the table. The one she has touched leaves it: it comes to her front, and then goes with the hand that takes it.
  plan(p, n, pose, w, h, dt) {
    const seen = n === this.info.view, picked = this.info.picked, free = seen && picked > 0.5, soft = gain(dt, 6), [x, y, z, yaw, size] = this.table.place(n);
    if (!p.at) { p.big = 0.4; p.clear = 0; p.last = [x, y, z, yaw]; }
    const hand = typeof pose.pick === "string" && position(this.body.bone(pose.pick + "MiddleProximal"));
    if (free) { const goal = hand ? [hand.x, hand.y, hand.z + 0.02, 0] : [x * 1.05, y + 0.03, z + 0.03, yaw * 0.4]; p.last = p.last.map((v, k) => v + (goal[k] - v) * (hand ? gain(dt, 10) : soft)); } else p.last = [x, y, z, yaw];
    p.big += ((hand && seen ? 0.17 : free ? 1.4 : size * (seen ? 1.14 : 1)) - p.big) * soft; p.clear += ((picked && !seen ? 0 : 1) - p.clear) * soft;
    p.at = [...p.last, w * p.big, h * p.big];
    const shape = p.mesh.geometry.attributes.position, columns = shape.count / 2; // each is bent around her
    for (let i = 0; i < shape.count; i++) { const across = (i % columns) / (columns - 1) - 0.5, { place } = this.card(p.at, across, i < columns ? 0.5 : -0.5, -((across * p.at[4]) ** 2) / 0.36); shape.setXYZ(i, place.x, place.y, place.z); }
    shape.needsUpdate = true; p.middle = new THREE.Vector3(...p.at);
  }

  update(dt, time, pose, camera) {
    const on = !!pose.holo, close = pose.holo === "menu" || /^(mind|around)/.test(pose.holo), scheme = pose.alarm ? "alarm" : pose.holo === "call" ? "call" : pose.holo === "slide" ? "talk" : close ? "lens" : "work";
    if (on && /^(danger|burst)$/.test(pose.holo) && this.layout !== pose.holo) this.shock = 1;
    if (on && /^(danger|fled|burst)$/.test(pose.holo) && !/^(danger|fled|burst)$/.test(this.layout)) this.panic = time; // since when something is after her
    this.ruined = on && pose.holo === "burst" ? (this.layout === "burst" ? this.ruined + dt : 0) : undefined; // seconds since all of it broke
    if (on && scheme !== this.scheme) {
      if (scheme === "alarm" || this.scheme === "alarm") { this.level = Math.min(this.level, 0.3); this.shock = 1; } // they drop out and come back in the other colour
      this.scheme = scheme;
    }
    if (pose.holo === "menu" && (this.layout !== "menu" || (this.info.picked && !pose.pick))) this.info.plans = PLANS.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, i]) => i); // another menu each time
    if (on && pose.holo === "wait" && this.layout !== "wait") this.side = pose.mirror ? -1 : 1; // the way she throws them, for all of the wait: what she does meanwhile may be the other way round
    if (on && pose.holo === "wait" && this.layout !== "wait") LAYOUTS.wait = rest(this.prior = AS_IS.test(this.layout) || /^mind/.test(this.layout) ? "desk" : this.layout); // what she worked at
    if (on) this.layout = this.info.layout = pose.holo;
    if (pose.call && pose.call !== this.info.phase) {
      this.info.phase = pose.call; this.info.since = time;
      if (pose.call === 1 || !this.info.name) Object.assign(this.info, this.callers[Math.floor(Math.random() * this.callers.length)]);
    } else if (!pose.call) this.info.phase = 0;
    // How far the wait seems to be: quick at first, then slower and slower.
    const over = this.closing > 0 && this.layout === "wait" && pose.holo !== "wait"; // the full bar is gone and stays so until its screen is off
    const waits = pose.holo === "wait"; if (!waits) this.waited = 0; else this.waited += dt;
    this.info.doneFor = over || (waits && pose.done) ? this.info.doneFor + dt : 0; this.closing = over || (waits && pose.close) ? this.closing + dt : 0;
    if (over) this.info.progress = 1; else if (!waits) this.info.progress = 0; else this.info.progress += ((pose.done ? 1.002 : 0.95 * (1 - Math.exp(-((this.waited + 1.4 * Math.sin(this.waited * 0.7)) * 2.2) / (pose.span || 40)))) - this.info.progress) * gain(dt, pose.done ? 11 : 1.2);
    this.info.progress = Math.max(0, Math.min(1, this.info.progress)); const gone = Math.min(1, this.closing / 0.25);
    if (pose.holo === "menu") { this.info.view = pose.view ?? 2; // without one the table could not tell where to stand, and its plans were gone
      this.info.picked = pose.pick ? this.info.picked + dt : 0; }
    this.info.danger = (this.info.danger || 0) + ((on && /^(danger|fled)$/.test(pose.holo) ? 1 : 0) - (this.info.danger || 0)) * gain(dt, on && /^(burst|after)$/.test(pose.holo) ? 0.3 : 2.5); // it comes down slowly, when she is back in her body // her heart, a hundred times a second
    for (this.tick = Math.min(3, (this.tick || 0) + dt), this.info.trace ||= []; this.tick > 0.01; this.tick -= 0.01) { this.info.beat = (this.info.beat || 0) + (0.01 * (58 + 86 * this.info.danger)) / 60; this.info.trace.push(pulse(this.info.beat)); } this.info.trace.splice(0, this.info.trace.length - 300);
    this.shock *= Math.exp(-dt * 2.2);
    this.level += ((on ? 1 : 0) - this.level) * gain(dt, on ? 3.2 : 5);
    if (!on && this.level < 0.004) this.level = 0;
    // What she swipes goes with her finger, by as much as it goes round her; let go, it glides back.
    if (pose.slide) {
      const tip = position(this.body.bone((pose.slide > 0 ? "right" : "left") + "IndexDistal")), round = (Math.atan2(tip.x, tip.z) * 180) / Math.PI;
      if (this.held !== pose.slide) { this.held = pose.slide; this.from = round - this.slide; }
      this.slide = round - this.from;
    } else { this.held = 0; this.slide -= this.slide * gain(dt, 3); }
    const calls = this.layout === "call", mind = /^mind/.test(this.layout), lens = calls || mind, bone = this.body.bone(lens ? "head" : "chest"), middle = position(bone);
    const faces = mind ? facing(bone) : new THREE.Quaternion(), viewer = calls ? (Math.atan2(camera.position.x, camera.position.z) * 180) / Math.PI : 0;
    // Her screens hang before her or behind her, and swing round by the side of the hand that throws them.
    const wait = waits || over;
    if (wait) {
      const goal = pose.front ? 0 : 1, step = dt / (goal ? 1.6 : 2.1); if (this.aside !== 1) this.behind = goal; // thrown back in 1.6 s, fetched again in 2.1
      if (this.behind === 0 || this.behind === 1) this.thrown = !!goal;
      if (waits) this.behind += Math.max(-step, Math.min(step, goal - this.behind));
    }
    // Thrown, it is off at once and slows down as it gets there; fetched, it gathers speed and slows down again without a jerk.
    const k = this.thrown ? 1 - (1 - this.behind) ** 3 : this.behind ** 3 * (this.behind * (this.behind * 6 - 15) + 10);
    if (wait) { middle.set(0, 1.2, -0.1 * k); faces.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (this.side || 1) * Math.PI * (1 - k) + Math.sin(time * 0.45) * 0.075 * k); } // round by the side of the hand that throws them
    else if (/^around/.test(this.layout)) middle.set(0, 1.5, 0);
    else if (FAR.test(this.layout)) middle.set(0, 1.2, -1.22); // they hang behind her, between her and her copy
    else if (!lens) middle.set(middle.x * 0.5, 1.2 + (middle.y - 1.2) * 0.6, 0);
    // From thinking to work the small screens grow into the large ones.
    const near = gain(dt, lens ? 9 : 5.5), aside = wait ? 1 : this.layout === "menu" ? 2 : FAR.test(this.layout) ? 3 : 0, fresh = !this.middle || this.level < 0.02 || aside !== this.aside || wait; this.aside = aside;
    this.middle = fresh ? middle : this.middle.lerp(middle, near); this.facing = fresh ? faces : this.facing.slerp(faces, near);
    const jumped = aside !== this.was && aside + this.was !== 1; // then the new ones open anew: they hang in another place. Not to and from a wait: they are the same screens
    if (jumped) this.level = Math.min(this.level, 0.3); // new screens open instead of being there at once
    const back = this.was === 1 && aside !== 1, dark = this.level <= 0.01; // back: the wait is over at this moment. dark: nothing is on
    this.was = aside;
    const shown = this.shown = waits ? Math.min(1, this.waited / 0.25) * (1 - gone) : 1 - gone; // the bar's window opens and closes
    this.table.update(dt, this.layout === "menu" && this.level > 0.02, this.info.view, this.colours.main, this.info.picked ? 0 : this.level);
    const eye = camera.position.clone().setY(0).normalize(), face = new THREE.Vector3(0, 0, 1).applyQuaternion(facing(this.body.bone("head"))).dot(eye) > 0.3; // the viewer is on the side of her face
    const layout = LAYOUTS[this.layout], names = Object.keys(layout);
    for (const [name, p] of Object.entries(this.panels)) {
      // One that is no longer wanted fades out where it hangs, and a new one fades in: from motion to motion they do not flick on and off.
      const there = layout[name]; if (there) p.place = there; else if (name.startsWith("option") || dark) p.fade = 0; // what hung there before the screens went off is not shown again when others come on
      p.fade = (p.fade || 0) + ((there ? 1 : 0) - (p.fade || 0)) * gain(dt, 7);
      const place = there || (p.fade > 0.03 ? p.place : null), order = Math.max(0, names.indexOf(name)), its = BEHIND[this.layout]?.includes(name);
      if (p.pieces) this.drift(dt, p);
      if (p.grow < 1 && (p.back -= dt) <= 0) p.grow = Math.min(1, p.grow + dt * 2.4); // a screen that was cut or taken away opens anew
      p.mesh.visible = this.level > 0.01 && !!place && p.grow !== 0;
      if (!p.mesh.visible) { p.at = null; p.clear = undefined; p.red = p.nextRed = p.nextTear = p.mend = undefined; continue; }
      const [degrees, up, radius, w, h, ...tilt] = place, own = calls ? 0 : order, float = lens ? [Math.sin(time * 0.6 + own * 2) * 2.2, Math.sin(time * 0.83 + own * 1.7) * 0.007] : [0, Math.sin(time * 0.9 + order) * 0.006];
      const shape = p.size[0] / p.size[1], tall = w > 0 ? Math.min(w / shape, h * 1.15) : h, broad = w > 0 ? tall * shape : w; // writing is never drawn out: a screen keeps the shape of its picture
      const goal = [(pose.mirror ? -degrees : degrees) + float[0], up + float[1], radius, broad, tall, ...tilt], ease = gain(dt, 5.5);
      const open = (there ? Math.max(0, Math.min(1, this.level * 1.7 - order * Math.min(0.16, 0.7 / names.length))) : 1) * (p.grow ?? 1), flicker = open < 0.98 ? 0.55 + 0.45 * Math.sin(time * 60 + order) : 0.96 + 0.04 * Math.sin(time * 23 + order * 2);
      if (name.startsWith("option")) { this.plan(p, +name.slice(6), pose, w, h, dt); p.mesh.material.opacity = Math.min(1, open * 1.2) * flicker * 0.94 * p.clear; this.paint(name, p, order, time, pose, eye, face); continue; }
      let clear = 1;
      if (wait) goal[0] = (this.side < 0 ? -degrees : degrees) + float[0];
      // After a wait the circle is no longer turned round: each screen takes the turn itself, or it would be behind her for a moment and sweep round.
      if (back && p.at) { p.at[0] += (this.side || 1) * 180 * (1 - k); p.at[0] -= 360 * Math.round((p.at[0] - goal[0]) / 360); }
      if (wait && there) p.at = [goal[0], up, radius * (1 + 0.3 * Math.sin(Math.PI * k)), broad, tall, ...tilt]; // they swing wide around her
      p.clear = p.at && p.clear !== undefined ? p.clear + (clear - p.clear) * ease : clear;
      p.at = p.at ? p.at.map((v, k) => v + (goal[k] - v) * ease) : goal;
      let shake = this.shock > 0.02 ? Math.sin(time * 71 + order * 2) * 0.012 * this.shock : 0, torn = 1;
      // Deep in the net nothing holds for long: now and then one of them turns red until it is put right, and they jump and flicker.
      // On a dive some of them are red at first, and her copy puts them right one after the other: it looks as if it would win. From the
      // warning on it gets worse without a pause (worse: 0 when it comes, 1 seven seconds later): ever more turn red and stay so, and they
      // jump and flicker ever harder.
      const worse = /^(danger|fled|burst)$/.test(this.layout) ? Math.min(1, (time - (this.panic ?? time)) / 7) : 0;
      if (FAR.test(this.layout) && there && !BEFORE[this.layout]?.includes(name) && (name !== "warning" || worse > 0.35)) {
        const calm = this.layout === "dive", often = calm ? 3 : 1 / (1 + 14 * worse * worse + 1.5);
        if (!calm && p.alarmed !== this.panic) { p.alarmed = this.panic; p.nextTear = p.nextRed = undefined; } // from the warning on all of them: one whose next fault was set long before, in the calm, stood untouched for seconds
        if (calm) { if (p.mend === undefined) p.red = p.mend = Math.random() < 0.5 ? time + 1.5 + Math.random() * 5.5 : 0; }
        else if (time > (p.nextRed ??= time + Math.random() * 3.5)) { p.red = worse > 0.45 ? time + 99 : time + 1.4 + Math.random() * 2.2 + 5 * worse; p.nextRed = p.red + (2 + Math.random() * 7) * often; }
        if (time > (p.nextTear ??= time + Math.random() * (calm ? 9 : 1.2))) { p.tear = time + 0.1 + Math.random() * (0.22 + 0.3 * worse); p.nextTear = p.tear + (0.8 + Math.random() * 4) * often; }
        if (p.tear > time) { shake += (Math.random() - 0.5) * (0.07 + 0.1 * worse); torn = 0.35 * (1 - worse) + Math.random() * 0.65; }
        // When it is back, something goes through all of them at once: the faults grow until nothing is left of them, see ruin().
        if (this.layout === "burst") { p.red = time + 9; p.ruin = Math.min(1, (this.ruined || 0) / 1.3); shake += (Math.random() - 0.5) * (0.03 + 0.14 * p.ruin); torn = (Math.random() < 0.15 + 0.6 * p.ruin ? 0.15 + 0.5 * Math.random() : 1) * (1 - THREE.MathUtils.smoothstep(p.ruin, 0.6, 1)); if (p.ruin >= 1) p.gone = true; } // they jump and go dark ever more often, and fade
        else p.ruin = p.gone = undefined;
      } else { p.red = p.nextRed = p.nextTear = p.mend = undefined; if (there) p.ruin = p.gone = undefined; }
      if (p.gone) torn = 0;
      const hers = [this.middle, this.facing]; if (its) [this.middle, this.facing] = [new THREE.Vector3(0, 1.2, -1.22), new THREE.Quaternion()];
      if (BEFORE[this.layout]?.includes(name)) [this.middle, this.facing] = [new THREE.Vector3(0, 1.2, 0), new THREE.Quaternion()];
      if (there) p.frame = [this.middle.clone(), this.facing.clone()]; else if (p.frame) [this.middle, this.facing] = p.frame; // one that goes stays where it hung
      const seen = wait && name !== "waiting" ? 1 : shown, big = there ? 0.75 + 0.25 * seen : 1; // only the bar opens and closes
      p.middle = this.hang(p.mesh, [p.at[0] + viewer + (its ? 0 : this.slide), p.at[1], p.at[2], p.at[3] * big * (0.5 + 0.5 * open), p.at[4] * big * (0.5 + 0.5 * open), ...tilt], shake);
      [this.middle, this.facing] = hers;
      p.mesh.material.opacity = Math.min(1, open * 1.2) * flicker * 0.92 * (there ? seen : 1) * p.clear * p.fade * torn;
      if (name === "doc" && there) this.read(p, pose);
      if (there || p.ruin) this.paint(name, p, order, time, pose, eye, face); // one that goes keeps the picture it had
      this.blade = this.blades?.find((blade) => blade.lash); if (this.blade && open > 0.6) this.strike(p, camera); else p.near = null;
    }
  }
}
