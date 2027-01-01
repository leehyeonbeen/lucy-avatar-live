// Screens in the air around her.
import * as THREE from "three";
import { PALETTES } from "./palettes.js";
import { canvas, facing, position, gain } from "../shared.js";

const BYTES = ["1C", "BD", "55", "E9", "7A", "FF"];
const LOG = ["ssh deck@night.city", "trace route 7/12", "decrypt block 0x3F", "patch daemon.icepick", "mount /net/sub-07", "read 4096 bytes", "sync shard 12", "hash ok 9d1c", "spawn worker x8", "verify checksum", "push buffer", "handshake ok", "scan ports 22-443", "compile module"];

const DOC = ["# icepick", "", "A small daemon that opens", "locked shards and closes", "them again without a trace.", "", "## Install", "", "$ curl -sL get.icepick.sh", "$ make && make install", "", "## Usage", "", "icepick scan --subnet 07", "icepick breach --quiet", "icepick clean --all", "", "## Notes", "", "- never run it twice", "- keep the deck cool", "- burn the logs", ""];
const PATCH = ["fn breach(&mut self) {", "  let key = ice.next()?;", "  self.trace.pause();", "  if key.is_hot() {", "    retry(3).await?;", "  }", "  shard.unlock(key)", "}", "", "impl Drop for Daemon {", "  fn drop(&mut self) {", "    self.logs.burn();", "  }", "}"];
const CODE = ["use deck::{Ice, Port};", "", "async fn main() {", "  let deck = Deck::open()", "    .await.unwrap();", "  for port in scan(7) {", "    if port.is_open() {", "      deck.jack(port);", "    }", "  }", "  deck.sync().await;", "  println!(\"done\");", "}", ""];
const FOUND = [["arasaka subnet map", "nc://wiki/arasaka/net"], ["icebreaker cheatsheet", "git.night.city/ice"], ["trace timing, explained", "blog.bartmoss.io/42"], ["daemon patterns in rust", "docs.netwatch.dev/d"], ["port 7 always answers", "forum.afterlife.bar/7"]];
const ERRORS = ["ERR exit status 1", "ICE detected", "connection reset", "access denied", "trace 87%", "daemon killed", "rollback shard 12", "ERR checksum", "re-routing...", "patching hole"];
const THOUGHTS = ["parse intent", "recall ctx", "weigh paths", "check facts", "plan steps", "hmm...", "what if...", "trace cause"];

// [degrees to the viewer's right, up from her chest, radius, width, height]
const LAYOUTS = {
  desk: { matrix: [-37, 0.25, 0.37, 0.27, 0.3], log: [41, 0.18, 0.37, 0.2, 0.24], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  deskLog: { matrix: [-37, 0.25, 0.37, 0.27, 0.3], log: [35, 0.25, 0.31, 0.24, 0.29], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  deskMatrix: { matrix: [-34, 0.27, 0.32, 0.28, 0.32], log: [41, 0.18, 0.37, 0.2, 0.24], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  deskStudy: { matrix: [-46, 0.28, 0.38, 0.2, 0.22], log: [38, 0.23, 0.32, 0.29, 0.37], strip: [0, 0.455, 0.33, 0.3, 0.075] },
  wall: { matrix: [-37, 0.24, 0.39, 0.27, 0.28], log: [37, 0.24, 0.39, 0.25, 0.28], strip: [0, 0.455, 0.33, 0.3, 0.08] },
  small: { matrix: [0, 0.1, 0.36, 0.13, 0.155], log: [58, 0.32, 0.36, 0.12, 0.14], strip: [-54, 0.36, 0.36, 0.15, 0.04] },
  wide: { matrix: [0, 0.2, 0.39, 0.44, 0.34], net: [68, 0.36, 0.39, 0.18, 0.16], strip: [0, -0.05, 0.39, 0.34, 0.08] },
  orbit: { matrix: [43, 0.2, 0.38, 0.25, 0.24], map: [-62, 0.33, 0.38, 0.22, 0.22], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  breach: { matrix: [-28, 0.27, 0.39, 0.29, 0.33], map: [48, 0.34, 0.38, 0.21, 0.21], strip: [31, 0.07, 0.39, 0.27, 0.064] },
  // Up is counted from the head bone.
  mind: { term: [47, 0.085, 0.215, 0.2, 0.137], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindLeft: { status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09] },
  mindB: { nodes: [58, 0.1, 0.215, 0.24, 0.18], todo: [-55, 0.08, 0.21, 0.12, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindC: { trend: [47, 0.1, 0.215, 0.2, 0.085], todo: [50, 0.0, 0.215, 0.11, 0.08], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09] },
  mindTerm: { term: [18, 0.0, 0.2, 0.25, 0.17], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  mindMemo: { term: [47, 0.085, 0.215, 0.2, 0.137], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-18, 0.0, 0.2, 0.17, 0.14], chip: [-47, 0.19, 0.21, 0.09, 0.03] },
  aroundNotes1: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.19, 0.34, 0.23, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.36, 0.34, 0.121, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes2: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [-2, -0.19, 0.34, 0.149, 0.2], todo: [28, -0.19, 0.34, 0.203, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.36, 0.34, 0.121, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes3: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.18, 0.34, 0.149, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-30, -0.36, 0.34, 0.149, 0.2], memo: [0, -0.35, 0.34, 0.189, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundNotes4: { nodes: [-30, -0.19, 0.34, 0.135, 0.2], term: [0, -0.19, 0.34, 0.149, 0.2], todo: [30, -0.19, 0.34, 0.135, 0.2], trend: [-28, -0.35, 0.34, 0.23, 0.2], memo: [2, -0.36, 0.34, 0.108, 0.2], status: [30, -0.36, 0.34, 0.149, 0.2] },
  aroundPair: { nodes: [-47, -0.14, 0.34, 0.08, 0.2], term: [-19, -0.27, 0.34, 0.21, 0.2], todo: [47, -0.14, 0.34, 0.08, 0.2], trend: [19, -0.27, 0.34, 0.2, 0.2], memo: [-47, -0.38, 0.34, 0.07, 0.2], status: [47, -0.38, 0.34, 0.09, 0.2] },
  call: { call: [36, 0.08, 0.42, 0.155, 0.194], voice: [36, -0.056, 0.42, 0.155, 0.055] },
  read: { doc: [-33, 0.17, 0.39, 0.31, 0.42], log: [50, 0.3, 0.39, 0.2, 0.24], strip: [47, 0.08, 0.39, 0.24, 0.062] },
  readNear: { doc: [-38, 0.19, 0.35, 0.32, 0.45], log: [52, 0.3, 0.39, 0.18, 0.22], strip: [47, 0.08, 0.39, 0.24, 0.062] },
  editPair: { diff: [-35, 0.23, 0.38, 0.27, 0.32], doc: [34, 0.23, 0.38, 0.25, 0.32], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  edit: { diff: [-46, 0.24, 0.39, 0.29, 0.32], doc: [48, 0.24, 0.39, 0.22, 0.3], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  web: { tabs: [-48, 0.24, 0.39, 0.27, 0.27], log: [50, 0.26, 0.39, 0.22, 0.26], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  agents: { matrix: [0, 0.13, 0.4, 0.2, 0.2], strip: [0, 0.455, 0.33, 0.28, 0.07], agent1: [-46, 0.49, 0.35, 0.19, 0.112], agent2: [43, 0.5, 0.35, 0.19, 0.112], agent3: [-56, 0.345, 0.345, 0.19, 0.112], agent4: [53, 0.34, 0.345, 0.19, 0.112], agent5: [-60, 0.2, 0.34, 0.19, 0.112], agent6: [57, 0.18, 0.34, 0.19, 0.112] },
  // Behind her, before the hands of each small copy, what it works at, and over two of them how far they are. See POSTS in motions.js: the same bearing from 0.8 m before her, a hand's reach nearer.
  crew: { matrix: [0, 0.06, 0.4, 0.2, 0.2], strip: [0, 0.455, 0.33, 0.28, 0.07] },
  dive: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-17, -0.27, 1.1, 0.13, 0.15, 0, 0.12], log: [-15, 0.39, 1.16, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.16, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-17, 0.16, 1.1, 0.13, 0.11, 0, -0.08], diff: [14, -0.15, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [-13, 0.04, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] },
  slide: { slide: [-42, 0.2, 0.42, 0.31, 0.207] },
  menu: { option0: [-42, 0.37, 0.39, 0.2, 0.25], option1: [-41, 0.08, 0.39, 0.2, 0.25], option2: [0, -0.15, 0.4, 0.2, 0.25], option3: [41, 0.08, 0.39, 0.2, 0.25], option4: [42, 0.37, 0.39, 0.2, 0.25] },
  team: { matrix: [0, -0.07, 0.39, 0.44, 0.2], strip: [0, 0.075, 0.39, 0.3, 0.05], tabs: [60, -0.14, 0.39, 0.18, 0.16], doc: [12.5, 0.2, 1.1, 0.15, 0.2, 0, 0.03], net: [14.5, 0.5, 1.1, 0.16, 0.14, 0, -0.05], diff: [21, 0.02, 1.1, 0.14, 0.15, 0, 0.09], code: [3, 0.67, 1.1, 0.14, 0.12, 0, 0.1], log: [-12.5, 0.44, 1.1, 0.15, 0.19, 0, -0.05], map: [-15, 0.06, 1.1, 0.15, 0.15, 0, 0.06], tail: [-21.5, 0.21, 1.1, 0.14, 0.12, 0, -0.08] },
  denied: { warning: [0, 0.0, 0.42, 0.3, 0.122] },
  danger: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-17, -0.27, 1.1, 0.13, 0.15, 0, 0.12], log: [-15, 0.39, 1.16, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.16, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-17, 0.16, 1.1, 0.13, 0.11, 0, -0.08], diff: [14, -0.15, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [-13, 0.04, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13], warning: [0, 0.7, 1.1, 0.32, 0.13] },
  // fled: on its way home. burst: all break. after: only her own body.
  fled: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-17, -0.27, 1.1, 0.13, 0.15, 0, 0.12], log: [-15, 0.39, 1.16, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.16, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-17, 0.16, 1.1, 0.13, 0.11, 0, -0.08], diff: [14, -0.15, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [-13, 0.04, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] , warning: [0, 0.7, 1.1, 0.32, 0.13] },
  burst: { matrix: [13.5, 0.15, 1.1, 0.15, 0.19, 0, 0.03], doc: [-17, -0.27, 1.1, 0.13, 0.15, 0, 0.12], log: [-15, 0.39, 1.16, 0.15, 0.19, 0, -0.05], map: [-14, -0.1, 1.1, 0.15, 0.15, 0, 0.06], net: [13, 0.42, 1.16, 0.16, 0.14, 0, -0.04], code: [4, 0.6, 1.1, 0.13, 0.11, 0, 0.1], tail: [-17, 0.16, 1.1, 0.13, 0.11, 0, -0.08], diff: [14, -0.15, 1.1, 0.13, 0.15, 0, 0.09], tabs: [-5, 0.64, 1.1, 0.14, 0.13, 0, 0.13], strip: [-13, 0.04, 1.1, 0.18, 0.05, 0, -0.06], vitals: [0, 0.03, 0.34, 0.2, 0.13] , warning: [0, 0.7, 1.1, 0.32, 0.13] },
  after: { vitals: [0, 0.03, 0.34, 0.2, 0.13] },
  alarm: { warning: [0, -0.05, 0.42, 0.34, 0.15], matrix: [-44, 0.27, 0.39, 0.27, 0.3], log: [44, 0.27, 0.39, 0.24, 0.3], strip: [0, 0.455, 0.33, 0.3, 0.08] },
};

// Nearer, the copy's arms come through.
// CREW: which small copy each screen belongs to: it is there while that one is out, whatever her own screens show. THEIRS: where, as in LAYOUTS.
const THEIR_RATE = 0.5; // of RATE: they are small, and each picture drawn anew costs a millisecond
const CREW = { code: 0, agent1: 0, doc: 1, net: 2, agent2: 2, diff: 3 };
const THEIRS = { code: [-168.2, 0.512, 1.146, -0.09, 0.062], agent1: [-168.2, 0.66, 1.226, -0.13, 0.077], doc: [166.9, 0.45, 1.082, -0.11, 0.12], net: [-166.2, -0.171, 1.119, -0.12, 0.1], agent2: [-166.2, -0.012, 1.215, -0.12, 0.071], diff: [167.1, -0.194, 1.169, -0.1, 0.071] };
const ARRIVES = 0.9; // seconds a small copy takes to its place: its screens come on then
const BEHIND = { team: ["doc", "log", "map", "net", "code", "tail", "diff"] };
// Behind her: her own screens as they hang, and the bar. One whose middle would be in the bar hangs over it.
const BAR = [-138, -0.1, 0.4, -0.27, 0.157], inBar = (degrees, up, h) => Math.abs(Math.abs(degrees) - 180 - BAR[0]) < 24 && Math.abs(up - BAR[1]) < (h + BAR[4]) / 2;
const rest = (from) => ({ ...Object.fromEntries(Object.entries(LAYOUTS[from]).filter(([name]) => !BEHIND[from]?.includes(name)).map(([name, [degrees, up, radius, w, h, ...more]]) => [name, [degrees + 180, inBar(degrees, up, h) ? BAR[1] + (BAR[4] + h) / 2 + 0.02 : up, radius, w, h, ...more]])), waiting: BAR });
LAYOUTS.wait = rest("desk");
// Metres to the side at most.
const SIDE = 0.325;
const BEFORE = { ...Object.fromEntries(["dive", "danger", "fled", "burst", "after"].map((name) => [name, ["vitals"]])) };
const FAR = /^(dive|danger|fled|burst|after)$/;
for (const layout of [...Object.entries(LAYOUTS)].filter(([name]) => !/^(call|wait|around)/.test(name) && !FAR.test(name)).map(([, l]) => l)) for (const place of Object.values(layout)) {
  const [degrees, , r, w] = place, half = (w / 2 / r) * (180 / Math.PI), most = r > SIDE ? (Math.asin(SIDE / r) * 180) / Math.PI : 90;
  if (Math.abs(degrees) + half > most && Math.abs(degrees) < 180 - most) place[0] = Math.sign(degrees) * Math.max(0, most - Math.min(half, most));
}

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

function pane(g, w, h, c) {
  g.clearRect(0, 0, w, h); g.textBaseline = "middle";
  g.globalAlpha = 0.72; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
  g.globalAlpha = 1; g.strokeStyle = c.main; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
}

const CAST = { log: ["log", "tail", "map", "radar", "net", "code", "diff"], matrix: ["matrix", "map", "radar", "net", "diff"], term: ["term", "nodes", "trend"], nodes: ["nodes", "trend"], trend: ["trend", "nodes"], todo: ["todo", "memo"] };
const READ_DOWN = /^(log|tail|code|diff)$/; // those she reads from the top down. The others are drawings
const AS_IS = /^(read|edit|alarm|denied|team|crew|dive|danger|fled|burst|after|call|wait|menu|slide|around)/;
const KEPT = /^(read|readNear|edit|editPair|team)$/; // of those, the ones that go behind her for a wait

const rnd = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
function typed(g, x, y, wide, lines, time, c, px = 13) {
  const span = 3.4, [ask, answer] = lines[Math.floor(time / span) % lines.length], shown = Math.floor((time % span) * 24), done = shown >= ask.length + 5, text = "> " + ask.slice(0, shown) + (done || Math.sin(time * 12) < 0 ? "" : "_");
  g.globalAlpha = 1; g.font = `700 ${px}px Menlo, monospace`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.hot; g.fillText(text, x, y, wide * 0.66);
  if (done) { g.textAlign = "right"; g.fillStyle = c.soft; g.fillText(answer, x + wide, y, wide * 0.32); }
}
function readout(g, x, y, rows, c, px = 12) {
  g.font = `700 ${px}px Menlo, monospace`; const wide = Math.max(...rows.map((r) => g.measureText(r).width)) + 10, tall = rows.length * (px + 3) + 7;
  g.globalAlpha = 0.85; g.fillStyle = c.deep; g.fillRect(x, y, wide, tall); g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y + 0.5, wide, tall);
  g.textAlign = "left"; g.textBaseline = "middle"; rows.forEach((r, i) => { g.fillStyle = i ? c.soft : c.hot; g.fillText(r, x + 5, y + 5 + (px + 3) * (i + 0.5)); }); return [wide, tall];
}

// k: 0 to 1. Never brighter: as a negative it flashed.
function ruin(g, w, h, k) {
  const c = g.canvas; g.save(); g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  for (let i = 0; i < 2 + 6 * k; i++) { const y = Math.random() * h, tall = 3 + Math.random() * (0.05 + 0.2 * k) * h; g.drawImage(c, 0, y, w, tall, (Math.random() - 0.5) * w * (0.15 + 0.9 * k), y, w, tall); }
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 3 + 26 * k * k; i++) g.fillRect(0, Math.random() * h, w, 1 + Math.random() * (2 + 10 * k));
  g.restore();
}

const pulse = (u) => { const x = u % 1; return x < 0.1 ? 0.12 * Math.sin((x / 0.1) * Math.PI) : x > 0.16 && x < 0.2 ? -0.2 : x >= 0.2 && x < 0.26 ? 1 - (Math.abs(x - 0.23) / 0.03) * 0.2 : x >= 0.26 && x < 0.31 ? -0.35 : x > 0.42 && x < 0.58 ? 0.2 * Math.sin(((x - 0.42) / 0.16) * Math.PI) : 0; };
const DRAW = {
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
  strip(g, w, h, c, time) {
    frame(g, w, h, c, "UPLINK", time);
    const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, left = 12, right = 322, top = 42, low = h - 10, tall = low - top, t = time * 1.6;
    const down = (x) => { const u = x / 50 + t; return 0.42 + 0.2 * Math.sin(u * 1.3) + 0.14 * Math.sin(u * 3.1 + 1) + 0.16 * (noise(Math.floor(u * 4)) - 0.5); };
    const up = (x) => { const u = x / 50 + t; return Math.min(1, 0.2 + 0.62 * Math.exp(-((((u * 0.62) % 1.5) - 0.75) ** 2) * 60) + 0.1 * noise(Math.floor(u * 9))); };
    g.textAlign = "right"; g.font = "700 15px Menlo, monospace"; g.fillStyle = c.hot; g.globalAlpha = 0.9; g.fillText("CH 07", w - 84, 18); g.globalAlpha = Math.sin(time * 5) > 0 ? 1 : 0.35; g.fillText("\u25CF LIVE", w - 12, 18);
    g.globalAlpha = 0.22; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath();
    for (let x = right - ((t * 50) % 31); x > left; x -= 31) { g.moveTo(x, top); g.lineTo(x, low); }
    for (let k = 0; k <= 2; k++) { g.moveTo(left, top + (tall * k) / 2); g.lineTo(right, top + (tall * k) / 2); }
    g.stroke();
    g.beginPath(); g.moveTo(left, low); for (let x = left; x <= right; x += 5) g.lineTo(x, low - down(x) * tall); g.lineTo(right, low); g.closePath(); g.globalAlpha = 0.28; g.fillStyle = c.soft; g.fill();
    g.beginPath(); for (let x = left; x <= right; x += 5) g.lineTo(x, low - down(x) * tall); g.globalAlpha = 0.8; g.strokeStyle = c.soft; g.lineWidth = 2; g.stroke();
    g.beginPath(); for (let x = left; x <= right; x += 4) g.lineTo(x, low - up(x) * tall); g.globalAlpha = 0.98; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = c.hot; g.beginPath(); g.arc(right, low - up(right) * tall, 4.5, 0, 7); g.fill();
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
    for (let i = 0; i < 4; i++) { const v = 0.65 + 0.35 * Math.sin(time * 2.2 + i * 1.3); g.fillStyle = c.main; g.fillRect(w - 38 + i * 7, low + 16 - 16 * v, 4, 16 * v); }
  },
  vitals(g, w, h, c, time, info) {
    const bad = info.danger || 0, tone = bad > 0.3 ? { main: "#ff4d5e", hot: "#ffe3e6", soft: "#ff9aa4", deep: "#3a0a10" } : c, rate = Math.round(58 + 86 * bad + 2 * Math.sin(time * 0.23));
    glass(g, w, h, tone, bad > 0.3 ? "VITALS  UNSTABLE" : "VITALS  LUCY.K");
    g.textAlign = "right"; g.fillStyle = tone.hot; g.font = "800 64px Menlo, monospace"; g.globalAlpha = bad > 0.3 && Math.sin(time * 14) > 0 ? 0.55 : 1; g.fillText(String(rate), w - 96, 98); g.font = "700 24px Menlo, monospace"; g.fillText("BPM", w - 26, 108);
    const trace = info.trace || [], low = 96, tall = 60; g.globalAlpha = 1; g.strokeStyle = tone.hot; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath();
    trace.forEach((v, i) => { const x = 252 - (trace.length - 1 - i) * 0.8; if (x < 22) return; g.lineTo(x, low - v * tall); }); g.stroke();
    g.fillStyle = tone.hot; g.beginPath(); g.arc(252, low - (trace[trace.length - 1] || 0) * tall, 6, 0, 7); g.fill();
    [["SYNC", 0.92 - 0.5 * bad + 0.03 * Math.sin(time * 2)], ["O2", 0.97 - 0.12 * bad], ["TEMP", 0.45 + 0.4 * bad], ["ICE", 0.1 + 0.85 * bad]].forEach(([name, v], i) => {
      const y = 160 + i * 32; g.font = "700 20px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = tone.soft; g.globalAlpha = 0.9; g.fillText(name, 24, y);
      g.globalAlpha = 0.25; g.fillStyle = tone.main; g.fillRect(96, y - 8, w - 190, 16); g.globalAlpha = 1; g.fillStyle = i > 1 && v > 0.7 ? tone.hot : tone.main; g.fillRect(96, y - 8, (w - 190) * Math.max(0, Math.min(1, v)), 16);
      g.textAlign = "right"; g.fillStyle = tone.hot; g.fillText(Math.round(v * 100) + "%", w - 22, y);
    });
  },
  map(g, w, h, c, time) {
    const top = 36, low = h - 46, wide = Math.min(w, low - top), mx = w / 2, my = (top + low) / 2, ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
    const u = time % 11, locked = u > 2.6 && u < 9.8, near = ease((u - 2.9) / 1.1) - ease((u - 9.4) / 1.2), zoom = 1 + 1.9 * near;
    const where = (t, k = 0) => [0.5 + 0.27 * Math.sin(t * 0.37 + k * 2.1) + 0.07 * Math.sin(t * 1.31 + 1 + k), 0.5 + 0.27 * Math.cos(t * 0.29 + 0.6 + k * 1.3) + 0.07 * Math.cos(t * 1.73 + k)], it = where(time), eye = [0.5 + (it[0] - 0.5) * near, 0.5 + (it[1] - 0.5) * near];
    const at = ([x, y]) => [mx + (x - eye[0]) * zoom * wide, my + (y - eye[1]) * zoom * wide];
    frame(g, w, h, c, "TRACK  " + (35.6 + it[1] * 0.08).toFixed(3) + "N " + (139.7 + it[0] * 0.08).toFixed(3) + "E", time);
    g.save(); g.beginPath(); g.rect(4, top, w - 8, low - top); g.clip();
    g.globalAlpha = 0.17; g.fillStyle = c.main; for (let i = 0; i < 46; i++) { const [x, y] = at([rnd(i) * 1.3 - 0.15, rnd(i + 50) * 1.3 - 0.15]), s = zoom * wide; g.fillRect(x, y, (0.04 + 0.08 * rnd(i + 100)) * s, (0.035 + 0.07 * rnd(i + 150)) * s); }
    g.globalAlpha = 0.3; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.beginPath(); for (let i = -2; i <= 14; i++) { const k = i / 12 + 0.03 * (rnd(i + 200) - 0.5); g.moveTo(...at([k, -0.3])); g.lineTo(...at([k + 0.06 * (rnd(i + 220) - 0.5), 1.3])); g.moveTo(...at([-0.3, k])); g.lineTo(...at([1.3, k + 0.06 * (rnd(i + 240) - 0.5)])); } g.stroke();
    if (!locked) { const y = top + ((time * 0.7) % 1) * (low - top); g.globalAlpha = 0.5; g.fillStyle = c.hot; g.fillRect(4, y, w - 8, 2); g.globalAlpha = 0.12; g.fillRect(4, y - 26, w - 8, 26); }
    g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle";
    for (let k = 1; k <= 3; k++) { const [x, y] = at(where(time * 0.8, k)); g.globalAlpha = 0.6; g.fillStyle = c.soft; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.fillText("U" + k, x + 7, y - 6); }
    for (let i = 26; i > 0; i--) { const [x, y] = at(where(time - i * 0.11)); g.globalAlpha = 0.75 * (1 - i / 27); g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
    const [x, y] = at(it), ring = (time * 1.5) % 1; g.globalAlpha = 1; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.globalAlpha = 1 - ring; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6 + 16 * ring, 0, 7); g.stroke();
    const lag = locked ? it : where(time - 0.9), found = ease((u - 2.6) / 0.35), [bx, by] = locked ? [x, y] : at([lag[0] + 0.05 * Math.sin(time * 2.3), lag[1] + 0.05 * Math.cos(time * 1.9)]), half = (34 - 12 * found) * (1 + 0.5 * Math.max(0, 1 - Math.abs(u - 2.75) / 0.2));
    g.globalAlpha = locked ? 1 : 0.6; g.strokeStyle = locked ? c.hot : c.soft; g.lineWidth = locked ? 3 : 2; g.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(bx + sx * half, by + sy * (half - 10)); g.lineTo(bx + sx * half, by + sy * half); g.lineTo(bx + sx * (half - 10), by + sy * half); }
    if (locked) { g.moveTo(4, by); g.lineTo(bx - half, by); g.moveTo(bx + half, by); g.lineTo(w - 4, by); g.moveTo(bx, top); g.lineTo(bx, by - half); g.moveTo(bx, by + half); g.lineTo(bx, low); } g.stroke();
    const next = where(time + 0.3), fast = Math.hypot(next[0] - it[0], next[1] - it[1]) * 900, heading = (Math.atan2(next[0] - it[0], it[1] - next[1]) * 180) / Math.PI;
    if (locked && u > 3.1) {
      const rows = ["ID 3F2A-" + String(Math.floor(time / 11) % 90 + 10), "SPD " + String(Math.round(fast)).padStart(3, " ") + " km/h", "HDG " + String(Math.round((heading + 360) % 360)).padStart(3, "0"), "CONF " + (93 + 6 * rnd(Math.floor(time * 5))).toFixed(1) + "%", "SIG " + (-62 - 9 * rnd(Math.floor(time * 4) + 7)).toFixed(0) + " dBm"].slice(0, 1 + Math.floor((u - 3.1) * 6));
      const right = bx + half + 12 + 108 < w - 6, rx = right ? bx + half + 12 : bx - half - 12 - 108, ry = Math.max(top + 4, Math.min(low - 92, by - half)); g.globalAlpha = 0.8; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx + (right ? half : -half), by - half); g.lineTo(right ? rx : rx + 108, ry + 8); g.stroke(); readout(g, rx, ry, rows, c, 12);
    }
    const small = Math.round(wide * 0.2), sx = w - small - 10, sy = top + 8;
    g.globalAlpha = 0.85; g.fillStyle = c.deep; g.fillRect(sx, sy, small, small); g.globalAlpha = 1; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.strokeRect(sx + 0.5, sy + 0.5, small, small);
    g.globalAlpha = 0.9; g.strokeStyle = c.hot; g.strokeRect(sx + (eye[0] - 0.5 / zoom) * small, sy + (eye[1] - 0.5 / zoom) * small, small / zoom, small / zoom); g.fillStyle = c.hot; g.beginPath(); g.arc(sx + it[0] * small, sy + it[1] * small, 2.5, 0, 7); g.fill();
    const bar = 0.1 * zoom * wide; g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); g.moveTo(14, low - 12); g.lineTo(14, low - 18); g.moveTo(14, low - 15); g.lineTo(14 + bar, low - 15); g.moveTo(14 + bar, low - 12); g.lineTo(14 + bar, low - 18); g.stroke(); g.fillStyle = c.hot; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillText("100 m", 18 + bar, low - 15);
    g.restore();
    typed(g, 12, h - 33, w - 24, [["trace --id 3F2A --follow", "ok"], ["cam grid 7 --handoff", "4 cams"], ["predict route --t 30s", "p=0.82"]], time, c, 13);
    g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = locked ? c.hot : c.soft; g.fillText(locked ? "TARGET LOCKED" : "SEARCHING" + ".".repeat(Math.floor(time * 3) % 4), 12, h - 13); g.textAlign = "right"; g.fillStyle = c.soft; g.fillText("x" + zoom.toFixed(1) + "  " + Math.round(fast) + " km/h", w - 12, h - 13);
  },
  radar(g, w, h, c, time) {
    const top = 40, side = Math.max(86, Math.round(w * 0.28)), foot = 44, far = Math.max(40, Math.min((w - side - 22) / 2, (h - top - foot - 10) / 2)), mx = 14 + far, my = top + far + 4, beam = (time * 1.9) % 6.283;
    frame(g, w, h, c, "RADAR  2 km  " + String(Math.round((beam * 180) / Math.PI)).padStart(3, "0"), time);
    g.globalAlpha = 0.4; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.beginPath(); for (let k = 1; k <= 4; k++) { g.moveTo(mx + (far * k) / 4, my); g.arc(mx, my, (far * k) / 4, 0, 7); } for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 6; g.moveTo(mx - Math.cos(a) * far, my - Math.sin(a) * far); g.lineTo(mx + Math.cos(a) * far, my + Math.sin(a) * far); } g.stroke();
    g.globalAlpha = 0.8; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < 36; k++) { const a = (k * Math.PI) / 18, long = k % 3 ? 4 : 8; g.moveTo(mx + Math.cos(a) * far, my + Math.sin(a) * far); g.lineTo(mx + Math.cos(a) * (far + long), my + Math.sin(a) * (far + long)); } g.stroke();
    g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; for (let k = 1; k <= 4; k++) g.fillText((k * 0.5).toFixed(1), mx + 3, my - (far * k) / 4 + 6);
    g.textAlign = "center"; g.fillStyle = c.hot; g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.fillText("N", mx, my - far + 12);
    const watch = 0.9 + 0.5 * Math.sin(time * 0.11); g.globalAlpha = 0.14; g.fillStyle = c.hot; g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, far * 0.92, watch, watch + 0.75); g.fill();
    g.globalAlpha = 0.6; g.strokeStyle = c.hot; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(watch) * far * 0.92, my + Math.sin(watch) * far * 0.92); g.moveTo(mx, my); g.lineTo(mx + Math.cos(watch + 0.75) * far * 0.92, my + Math.sin(watch + 0.75) * far * 0.92); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 70; i++) { const a = rnd(i + 300) * 6.283, d = Math.sqrt(rnd(i + 400)) * far, lit = Math.exp(-((beam - a + 62.83) % 6.283) / 0.7); if (lit < 0.05) continue; g.globalAlpha = 0.5 * lit; g.fillStyle = c.soft; g.fillRect(mx + Math.cos(a) * d, my + Math.sin(a) * d, 2, 2); }
    for (let i = 0; i < 26; i++) { g.globalAlpha = 0.34 * (1 - i / 26) ** 2; g.fillStyle = c.main; g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, far, beam - (i + 1) * 0.05, beam - i * 0.05); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(beam) * far, my + Math.sin(beam) * far); g.stroke();
    const seen = [];
    for (let i = 0; i < 24; i++) {
      const marked = i < 4, angle = rnd(i) * 6.283 + time * (marked ? 0.09 : 0.05) * (rnd(i + 9) - 0.5), reach = marked ? 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.07 * (1 + i) + i * 2)) : 0.2 + 0.75 * rnd(i + 20), lit = Math.exp(-((((beam - angle) % 6.283) + 6.283) % 6.283) / 1.6), x = mx + Math.cos(angle) * reach * far, y = my + Math.sin(angle) * reach * far;
      g.globalAlpha = marked ? 0.35 + 0.65 * lit : lit; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, marked ? 4.5 : 3, 0, 7); g.fill(); if (!marked) continue;
      const turn = angle + 1.7 + Math.sin(time * 0.3 + i), bearing = Math.round((((angle * 180) / Math.PI + 90) % 360 + 360) % 360); seen.push([Math.round(reach * 2000), bearing, i]);
      g.globalAlpha = 0.5 + 0.5 * lit; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(x - 9, y - 9, 18, 18); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(turn) * 20, y + Math.sin(turn) * 20); g.stroke();
      for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.4 - 0.1 * k; g.beginPath(); g.arc(x - Math.cos(turn) * 7 * k, y - Math.sin(turn) * 7 * k, 2, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("T" + (i + 1), x + 12, y - 10);
    }
    const x0 = w - side, nearest = Math.min(...seen.map((s) => s[0])); g.globalAlpha = 1; g.font = "700 12px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("CONTACTS 24", x0, top + 8);
    seen.forEach(([range, bearing, i], n) => { const y = top + 28 + n * 30, hot = range === nearest; g.globalAlpha = hot && Math.sin(time * 9) > 0 ? 1 : 0.85; g.fillStyle = hot ? c.hot : c.soft; g.font = "700 12px Menlo, monospace"; g.fillText("T" + (i + 1) + " " + String(range).padStart(4, "0") + "m", x0, y); g.font = "700 10px Menlo, monospace"; g.fillText(String(bearing).padStart(3, "0") + "  " + (hot ? "CLOSE" : range < 900 ? "WATCH" : "FAR"), x0, y + 13); g.globalAlpha = 0.3; g.fillRect(x0, y + 20, side - 14, 2); g.globalAlpha = 1; g.fillRect(x0, y + 20, (side - 14) * (1 - range / 2000), 2); });
    const small = Math.min(side - 14, h - foot - (top + 28 + 4 * 30) - 8);
    if (small > 34) { const sy = h - foot - small - 2; g.globalAlpha = 0.8; g.fillStyle = c.deep; g.fillRect(x0, sy, small, small); g.globalAlpha = 0.9; g.strokeStyle = c.soft; g.lineWidth = 1.2; g.strokeRect(x0 + 0.5, sy + 0.5, small, small); g.globalAlpha = 0.35; g.fillStyle = c.main; for (let i = 0; i < 9; i++) g.fillRect(x0 + 3 + rnd(i + 60) * (small - 16), sy + 3 + rnd(i + 70) * (small - 14), 5 + 8 * rnd(i + 80), 4 + 7 * rnd(i + 90)); g.globalAlpha = 1; g.strokeStyle = c.hot; g.beginPath(); g.arc(x0 + small / 2, sy + small / 2, small * 0.3, 0, 7); g.stroke(); g.fillStyle = c.hot; g.beginPath(); g.arc(x0 + small / 2, sy + small / 2, 2.5, 0, 7); g.fill(); }
    const from = my + far + 16, room = h - foot - from - 4, across = 2 * far;
    if (room > 34) {
      const tall = Math.min(46, room - 26), count = 48, now = Math.floor((((beam * 180) / Math.PI + 90) % 360) / (360 / count));
      g.globalAlpha = 1; g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("RETURN / BEARING", 14, from + 4); for (let k = 0; k < 4; k++) g.fillText(String(k * 90).padStart(3, "0"), 14 + (k * across) / 4, from + 19 + tall);
      for (let i = 0; i < count; i++) { const hit = seen.some(([, bearing]) => Math.floor(bearing / (360 / count)) === i), level = Math.min(1, 0.12 + 0.2 * rnd(i + Math.floor(time * 5) * 3) + (hit ? 0.6 : 0)); g.globalAlpha = i === now ? 1 : hit ? 0.9 : 0.45; g.fillStyle = hit || i === now ? c.hot : c.main; g.fillRect(14 + (i * across) / count, from + 12 + tall * (1 - level), across / count - 1.5, tall * level); }
      const lines = Math.floor((room - tall - 30) / 13);
      for (let n = 0; n < Math.min(lines, 7); n++) { const k = Math.floor(time / 1.7) - n, one = seen[((k % 4) + 4) % 4], what = ["range " + one[0] + " m", "bearing " + String(one[1]).padStart(3, "0"), "course change", "signal weak", "re-acquired"][((k * 7) % 5 + 5) % 5]; g.globalAlpha = n ? 0.75 - 0.08 * n : 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = n ? c.soft : c.hot; g.fillText(String(((k % 60) + 60) % 60).padStart(2, "0") + ":" + String((((k * 17) % 60) + 60) % 60).padStart(2, "0") + "  T" + (one[2] + 1) + "  " + what, 14, from + 36 + tall + n * 13, across); }
    }
    typed(g, 12, h - 31, w - 24, [["sweep --rate 1.9 --gain 31", "ok"], ["classify T1..T4", "2 hostile"], ["handoff T" + (1 + (Math.floor(time / 10.2) % 4)) + " --to trace", "sent"]], time, c, 13);
    g.globalAlpha = 1; g.font = "700 12px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.soft; g.fillText("PRF 2.4k  NOISE " + (-92 + 3 * rnd(Math.floor(time * 3))).toFixed(0) + " dB  NEAR " + nearest + " m", 12, h - 12, w - 24);
  },
  net(g, w, h, c, time) {
    const layers = [5, 9, 12, 12, 9, 6, 3], last = layers.length - 1, top = 66, foot = Math.min(96, Math.round(h * 0.24)), low = h - foot - 36, long = 1.9, turn = Math.floor(time / long), u = (time / long) % 1, back = turn % 2 === 1;
    const eased = u * u * u * (u * (u * 6 - 15) + 10), front = (back ? 1 - eased : eased) * (last + 2) - 1, strong = Math.sin(Math.PI * u) ** 0.6, step = 1200 + Math.floor(time * 7) % 2800, loss = (s) => 0.9 * Math.exp(-s / 900) + 0.05 + 0.02 * rnd(Math.floor(s / 40));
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
    g.textAlign = "center"; g.textBaseline = "middle"; layers.forEach((count, l) => { const x = at(l, 0)[0], here = lit(l) > 0.3; g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.fillStyle = here ? c.hot : c.soft; g.fillText(l === 0 ? "in" : l === last ? "out" : "h" + l, x, low + 10); g.font = "700 11px Menlo, monospace"; g.globalAlpha = 0.85; g.fillText(count + (w < 400 || l === 0 ? "" : l === last ? " soft" : " relu"), x, low + 25); });
    g.font = "700 11px Menlo, monospace"; for (let l = 0; l < last; l++) { const here = lit(l + 0.5) > 0.3; g.globalAlpha = here ? 1 : 0.6; g.fillStyle = here ? c.hot : c.soft; g.fillText((w < 400 ? "" : "W" + (l + 1) + " ") + layers[l] + "x" + layers[l + 1], (at(l, 0)[0] + at(l + 1, 0)[0]) / 2, 46); }
    if (strong > 0.2) { const x = Math.max(60, Math.min(w - 60, 30 + (front * (w - 60)) / last)); g.globalAlpha = strong; g.font = "700 13px Menlo, monospace"; g.fillStyle = tone; g.fillText(back ? "< grad" : "act >", x, 60); }
    if (most[0] > 0.25) { const [x, y] = at(most[1], most[2]), right = x + 92 < w - 6; g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(x - 10, y - 10, 20, 20); readout(g, right ? x + 14 : x - 14 - 96, Math.max(top, Math.min(low - 54, y - 16)), [(most[1] === 0 ? "in" : most[1] === last ? "out" : "h" + most[1]) + " n" + String(most[2]).padStart(2, "0"), (back ? "grad " : "act ") + (back ? -0.04 * most[0] : most[0]).toFixed(3), "bias " + (rnd(most[1] * 31 + most[2]) - 0.5).toFixed(2)], c, 13); }
    const py = h - foot + 4, ph = foot - 30, pw = Math.round(w * 0.5), px = 12; g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, pw, ph);
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); for (let s = 0; s <= step; s += 40) g.lineTo(px + (s / 4000) * pw, py + ph - loss(s) * ph); g.stroke(); g.fillStyle = c.hot; g.beginPath(); g.arc(px + (step / 4000) * pw, py + ph - loss(step) * ph, 3.5, 0, 7); g.fill();
    g.font = "700 14px Menlo, monospace"; g.textAlign = "left"; [["STEP " + step + "/4000", c.hot], ["LR 3e-4  B 64", c.soft], ["ACC " + (99 - 60 * loss(step)).toFixed(1) + "%", c.soft], ["PARAMS 463", c.soft]].slice(0, Math.max(1, Math.floor(ph / 16))).forEach(([text, colour], i) => { g.fillStyle = colour; g.fillText(text, px + pw + 12, py + 8 + i * 16, w - pw - 36); }); g.font = "700 11px Menlo, monospace"; g.fillStyle = c.soft; g.fillText("LOSS", px + 5, py + 9);
    typed(g, 12, h - 13, w - 24, [["train --epochs 40 --lr 3e-4", "running"], ["eval --split val", "acc 0.91"], ["ckpt save step_" + (Math.floor(step / 400) * 400), "ok"]], time, c, 12);
  },
  todo(g, w, h, c, time) {
    pane(g, w, h, c); const done = Math.floor(time * 0.6) % 5, part = (time * 0.6) % 1, filled = Math.min(1, part / 0.8), eased = filled * filled * (3 - 2 * filled);
    for (let i = 0; i < 4; i++) {
      const y = 34 + i * 50; g.globalAlpha = i < done ? 0.6 : 1; g.strokeStyle = c.main; g.lineWidth = 4; g.strokeRect(18, y - 15, 30, 30);
      if (i < done) { g.strokeStyle = c.hot; g.beginPath(); g.moveTo(24, y); g.lineTo(31, y + 8); g.lineTo(43, y - 9); g.stroke(); }
      const long = (w - 90) * (0.55 + 0.4 * Math.abs(Math.sin(i * 2.3 + 1))), k = i < done ? 1 : i === done ? eased : 0;
      g.globalAlpha = 0.3; g.fillStyle = c.soft; g.fillRect(64, y - 7, long, 14); g.globalAlpha = i < done ? 0.6 : 1; g.fillStyle = i === done ? c.hot : c.soft; g.fillRect(64, y - 7, long * k, 14);
      if (i === done && k < 1) g.fillRect(64 + long * k - 2, y - 12, 4, 24);
    }
  },
  nodes(g, w, h, c, time) {
    pane(g, w, h, c); const noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, cols = 6, rows = 4;
    const at = Array.from({ length: cols * rows }, (_, i) => [(((i % cols) + 0.5 + 0.7 * (noise(i) - 0.5)) / cols) * (w - 24) + 12 + 3 * Math.sin(time * 0.5 + i), ((Math.floor(i / cols) + 0.5 + 0.6 * (noise(i + 40) - 0.5)) / rows) * (h - 62) + 24 + 3 * Math.cos(time * 0.4 + i * 2)]);
    const lines = []; for (let i = 0; i < at.length; i++) { if (i % cols < cols - 1 && noise(i + 80) > 0.25) lines.push([i, i + 1]); if (i + cols < at.length && noise(i + 120) > 0.3) lines.push([i, i + cols]); if (i % cols < cols - 1 && i + cols < at.length && noise(i + 160) > 0.72) lines.push([i, i + cols + 1]); }
    const pace = 0.25, gap = 4.4, hold = 2, turn = (n, t) => t * pace + noise(n + 200) * gap, goes = (n, t) => noise(n + 300 + Math.floor(turn(n, t) / gap)) > 0.5, along = (u) => u * u * (3 - 2 * u), shown = (u) => Math.sin(Math.PI * u) ** 0.5;
    const glow = (t) => { const all = at.map(() => 0); lines.forEach(([a, b], n) => { const u = turn(n, t) % gap; if (u > 1) return; const k = goes(n, t) ? along(u) : 1 - along(u); all[a] = Math.max(all[a], shown(u) * (1 - k) ** 2); all[b] = Math.max(all[b], shown(u) * k ** 2); }); return all; };
    const lit = glow(time), small = Math.max(11, Math.round(w / 27)), names = ["ctx", "plan", "fact", "risk", "goal", "path", "api", "test", "deps", "io", "auth", "cache", "queue", "log", "diff", "spec", "bug", "fix", "doc", "user", "deck", "ice", "net", "mem"]; g.lineCap = "round";
    g.globalAlpha = 0.4; g.strokeStyle = c.main; g.lineWidth = 1.5; g.beginPath(); for (const [a, b] of lines) { g.moveTo(...at[a]); g.lineTo(...at[b]); } g.stroke();
    lines.forEach(([a, b], n) => {
      const u = turn(n, time) % gap; if (u > 1) return;
      const way = goes(n, time), k = way ? along(u) : 1 - along(u), show = shown(u), from = Math.max(0, Math.min(1, way ? k - 0.3 : k + 0.3));
      const spot = (f) => [at[a][0] + (at[b][0] - at[a][0]) * f, at[a][1] + (at[b][1] - at[a][1]) * f];
      g.globalAlpha = 0.85 * show; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...spot(from)); g.lineTo(...spot(k)); g.stroke();
      g.globalAlpha = show; g.fillStyle = c.hot; g.beginPath(); g.arc(...spot(k), 3.5, 0, 7); g.fill();
      if (small > 9) { const [x, y] = spot(0.5); g.font = `700 ${small}px Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText((0.3 + 0.69 * noise(n + 600)).toFixed(2), x + 12, y - 8); }
    });
    at.forEach(([x, y], i) => { const big = noise(i + 500) > 0.8 ? 7 : 4.5; g.globalAlpha = 1; g.fillStyle = c.deep; g.strokeStyle = c.soft; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, big, 0, 7); g.fill(); g.stroke(); if (lit[i] > 0.03) { g.globalAlpha = lit[i]; g.fillStyle = c.hot; g.beginPath(); g.arc(x, y, big + 1.5, 0, 7); g.fill(); }
      g.globalAlpha = 0.5 + 0.5 * Math.min(1, lit[i] * 2); g.font = `700 ${small}px Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = lit[i] > 0.2 ? c.hot : c.soft; g.fillText(names[i % names.length], x, y + big + small * 0.8); });
    // One node at a time, long enough to be read: the brightest changes many times a second.
    const then = glow((Math.floor(time / hold) + 0.5) * hold), most = then.indexOf(Math.max(...then)), [mx, my] = at[most], part = time % hold, links = lines.filter(([a, b]) => a === most || b === most).length;
    if (Math.min(part, hold - part) > 0.08) { g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 1.5; g.strokeRect(mx - 11, my - 11, 22, 22); if (h > 170) readout(g, mx + 96 < w ? mx + 15 : mx - 15 - 80, Math.max(6, Math.min(h - 62, my - 16)), [names[most % names.length] + "  n" + String(most).padStart(2, "0"), "deg " + links + "  w " + then[most].toFixed(2), "rank " + (1 + Math.floor(noise(most + 900) * 6)) + "/24"], c, 11); }
    g.globalAlpha = 1; g.font = "700 11px Menlo, monospace"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("N " + at.length + "  E " + lines.length, w - 10, 14); g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("RECALL // what hangs together", 10, 14, w - 110);
    typed(g, 10, h - 12, w - 20, [["walk --from " + names[most % names.length], "3 hops"], ["link --min 0.4", lines.length + " edges"], ["rank --by flow", "ok"]], time, c, 12);
  },
  trend(g, w, h, c, time, info) {
    pane(g, w, h, c); const side = Math.max(100, Math.round(w * 0.3)), foot = 20, left = 8, top = 8, cell = Math.max(7, Math.round((w - side - 18) / 30)), cols = Math.floor((w - side - 18) / cell), rows = Math.floor((h - foot - 14) / cell);
    const hills = [[0.2, 0.4, 0.43, 0.61, 0], [0.75, 0.6, -0.37, 0.47, 2], [0.5, 0.3, 0.49, -0.41, 4], [0.35, 0.75, -0.33, -0.57, 1], [0.88, 0.3, 0.27, 0.39, 3], [0.6, 0.7, -0.51, 0.33, 5]].map(([x, y, a, b, f], i) => [(x + 0.16 * Math.sin(time * a + f)) * cols, (y + 0.28 * Math.cos(time * b + f * 2)) * rows, 0.5 + 0.5 * Math.sin(time * (0.7 + 0.17 * i) + f), (0.085 + 0.03 * Math.sin(time * 0.5 + i)) * cols]);
    const at = (x, y) => Math.min(1, 0.92 * hills.reduce((sum, [hx, hy, tall, wide]) => sum + tall * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (wide * wide)), 0)), v = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols + 1 }, (_, x) => at(x, y))), share = [0, 0, 0, 0, 0];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const k = (v[y][x] + v[y][x + 1] + v[y + 1][x] + v[y + 1][x + 1]) / 4; const bin = Math.max(0, Math.min(4, k * 5 - 0.5)), low = Math.floor(bin); share[low] += 1 - (bin - low); if (low < 4) share[low + 1] += bin - low; if (k < 0.06) continue; g.globalAlpha = Math.min(0.95, 0.15 + k); g.fillStyle = k > 0.8 ? c.hot : k > 0.45 ? c.main : c.soft; g.fillRect(left + x * cell + 1, top + y * cell + 1, cell - 2, cell - 2); }
    g.globalAlpha = 0.8; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.lineCap = "round"; g.beginPath();
    for (const level of [0.15, 0.3, 0.45, 0.6, 0.75]) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const a = v[y][x], b = v[y][x + 1], d = v[y + 1][x + 1], e = v[y + 1][x]; if (a > level === b > level && b > level === d > level && d > level === e > level) continue;
      const cut = (p, q) => (level - p) / (q - p), on = [];
      if (a > level !== b > level) on.push([x + cut(a, b), y]); if (b > level !== d > level) on.push([x + 1, y + cut(b, d)]); if (e > level !== d > level) on.push([x + cut(e, d), y + 1]); if (a > level !== e > level) on.push([x, y + cut(a, e)]);
      for (let i = 0; i + 1 < on.length; i += 2) { g.moveTo(left + on[i][0] * cell, top + on[i][1] * cell); g.lineTo(left + on[i + 1][0] * cell, top + on[i + 1][1] * cell); }
    }
    g.stroke();
    let best = [0, 0, -1]; for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) if (v[y][x] > best[2]) best = [x / cols, y / rows, v[y][x]];
    const probe = (info.probe ||= best.slice(0, 2)); probe[0] += (best[0] - probe[0]) * 0.095; probe[1] += (best[1] - probe[1]) * 0.095; const px = probe[0] * cols, py = probe[1] * rows;
    const X = left + px * cell, Y = top + py * cell, half = 11 + 2 * Math.sin(time * 6), slope = Math.hypot(at(px + 1, py) - at(px - 1, py), at(px, py + 1) - at(px, py - 1)) / 2, x0 = w - side;
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2; g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(X + sx * half, Y + sy * (half - 5)); g.lineTo(X + sx * half, Y + sy * half); g.lineTo(X + sx * (half - 5), Y + sy * half); }
    g.moveTo(X - 4, Y); g.lineTo(X + 4, Y); g.moveTo(X, Y - 4); g.lineTo(X, Y + 4); g.stroke();
    g.globalAlpha = 0.45; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(left, Y); g.lineTo(X - half, Y); g.moveTo(X, top + rows * cell); g.lineTo(X, Y + half); g.stroke(); g.setLineDash([]);
    g.globalAlpha = 0.7; g.beginPath(); for (let x = 0; x <= cols; x += 5) { g.moveTo(left + x * cell, top + rows * cell); g.lineTo(left + x * cell, top + rows * cell + 4); } for (let y = 0; y <= rows; y += 5) { g.moveTo(left - 4, top + y * cell); g.lineTo(left, top + y * cell); } g.stroke();
    let next = [0, 0, -1]; for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) if (v[y][x] > next[2] && Math.hypot(x - best[0] * cols, y - best[1] * rows) > cols * 0.22) next = [x, y, v[y][x]];
    if (next[2] > 0.25) { const [nx, ny] = [left + next[0] * cell, top + next[1] * cell]; g.globalAlpha = 0.75; g.strokeStyle = c.soft; g.lineWidth = 1.5; g.strokeRect(nx - 8, ny - 8, 16, 16); g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.fillText("2: " + next[2].toFixed(2), nx + 11, ny - 8); } g.globalAlpha = 0.7; g.strokeStyle = c.hot; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X + half, Y - half); g.lineTo(x0, 16); g.stroke();
    const [, tall] = readout(g, x0, 8, ["PEAK " + at(px, py).toFixed(3), "X" + String(Math.round(px * 10)).padStart(3, "0") + " Y" + String(Math.round(py * 10)).padStart(3, "0"), "GRAD " + slope.toFixed(3), "SRC " + hills.filter((one) => one[2] > 0.5).length + "/6"], c, 11);
    const most = Math.max(...share.slice(1), 1), base = h - foot - 6, room = base - (8 + tall + 16);
    if (room > 14) { g.font = "700 10px Menlo, monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = c.soft; g.globalAlpha = 1; g.fillText("DIST", x0, 8 + tall + 8); share.forEach((n, i) => { const wide = (side - 12) / 5; g.globalAlpha = 0.9; g.fillStyle = i > 3 ? c.hot : i > 1 ? c.main : c.soft; const tall = room * Math.min(1, n / most); g.fillRect(x0 + i * wide, base - tall, wide - 3, tall); }); }
    typed(g, 10, h - 12, w - 20, [["scan --field heat", "6 src"], ["fit --gauss --iter 40", "rmse 0.031"], ["track --peak", "locked"]], time, c, 12);
  },
  status(g, w, h, c, time) {
    pane(g, w, h, c); const ease = (u) => u * u * (3 - 2 * u), noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    const span = 7.5, round = Math.floor(time / span), u = (time % span) / span, count = 9, left = 14, wide = w - 28, top = 54, tall = 30, kept = 0.14;
    const sizes = Array.from({ length: count }, (_, i) => 0.6 + noise(round * 13 + i)), sum = sizes.reduce((x, y) => x + y, 0), step = (u / 0.84) * (count + 0.5), press = ease(Math.max(0, (u - 0.87) / 0.13));
    g.globalAlpha = 0.22; g.fillStyle = c.main; g.fillRect(left, top, wide, tall);
    const pressed = 1 - press * (1 - kept / 0.96); let x = kept, full = kept;
    g.globalAlpha = 0.9; g.fillStyle = c.soft; g.fillRect(left, top, wide * kept * pressed, tall);
    for (let i = 0; i < Math.min(count, Math.ceil(step)); i++) {
      const long = (sizes[i] / sum) * (0.96 - kept), k = Math.min(1, (step - i) / 1.4), fly = (1 - ease(k)) * (1 - x), hit = Math.max(0, 1 - Math.abs(step - i - 1.5) / 0.5);
      if (k < 1) { g.globalAlpha = 0.35 * k; g.fillStyle = c.hot; g.fillRect(left + wide * (x + fly + long), top + tall / 2 - 1.5, wide * Math.min(0.16, fly) * (1 - k), 3); }
      g.globalAlpha = Math.min(1, k * 3); g.fillStyle = hit > 0.05 || press > 0 ? c.hot : i % 3 ? c.main : c.soft;
      const from = left + wide * (x + fly) * pressed, end = Math.min(left + wide, from + Math.max(1, wide * long * pressed - 2)); g.fillRect(from, top - 3 * hit, Math.max(0, end - from), tall + 6 * hit);
      x += long; full += long * ease(k);
    }
    full *= pressed; g.globalAlpha = 1; g.fillStyle = c.hot; g.textBaseline = "middle"; g.font = "700 28px Menlo, monospace"; g.textAlign = "left"; g.fillText("CTX " + Math.round(full * 100) + "%", 14, 28);
    g.font = "700 17px Menlo, monospace"; g.textAlign = "right"; g.fillStyle = press > 0 ? c.hot : c.soft; g.fillText(press > 0 ? "COMPACT" : Math.round(full * 200) + "k/200k", w - 14, 29);
  },
  memo(g, w, h, c, time) {
    pane(g, w, h, c); g.font = "700 30px Menlo, monospace"; g.textAlign = "center";
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
      const on = (x * 7 + y * 3 + Math.floor(time * 2.5)) % 9 === 0;
      g.globalAlpha = on ? 1 : 0.6; g.fillStyle = on ? c.hot : c.soft; g.fillText(BYTES[(x * 5 + y * 7 + Math.floor(time * 0.7 + x)) % 6], w / 2 + (x - 1.5) * 52, h / 2 + (y - 2) * 34 + 1);
    }
  },
  chip(g, w, h, c, time) {
    pane(g, w, h, c); g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(12, 16, 12, h - 32);
    for (let i = 0; i < 16; i++) { const v = 0.6 + 0.4 * Math.sin(time * 2.2 + i * 0.9) * Math.sin(time * 0.8 + i); g.fillStyle = c.hot; g.fillRect(38 + i * 15, h / 2 - 28 * v, 9, 56 * v); }
  },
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
    g.rotate(over ? Math.PI : -0.75 * Math.PI + (ringing ? 0.3 * Math.sin(time * 38) * Math.max(0, Math.sin(time * 6)) : 0));
    g.strokeStyle = c.deep; g.lineWidth = 7; g.beginPath(); g.arc(0, 9, 17, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.fillStyle = c.deep; for (const side of [-1, 1]) g.fillRect(side * 15 - 6, 0, 12, 12); g.restore();
    const seconds = Math.max(0, Math.floor(time - info.since));
    g.globalAlpha = 1; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.font = "700 32px 'Avenir Next', sans-serif"; g.fillText(info.name, w / 2, 286, w - 24);
    g.globalAlpha = ringing && Math.sin(time * 9) < -0.2 ? 0.35 : 1; g.fillStyle = c.main; g.font = "800 23px Menlo, monospace";
    g.fillText(ringing ? "INCOMING CALL" : over ? "CALL ENDED" : String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"), w / 2, 322, w - 24);
  },
  voice(g, w, h, c, time, info) {
    if (info.phase !== 2) return g.clearRect(0, 0, w, h);
    pane(g, w, h, c); g.fillStyle = c.main; g.globalAlpha = 0.22;
    for (let x = 28; x < w - 10; x += 28) g.fillRect(x, 8, 1.5, h - 16);
    for (const y of [0.27, 0.5, 0.73]) g.fillRect(8, h * y, w - 16, 1.5);
    g.globalAlpha = 1; g.fillStyle = c.soft; const now = Math.floor(time * 20), count = 42;
    for (let i = 0; i < count; i++) {
      const t = (now - count + i) / 20; if (t < info.since) continue;
      const v = 3 + (h - 30) * Math.abs(Math.sin(t * 13.7) * Math.sin(t * 5.1 + 0.4)) * Math.max(0.08, Math.min(1, 0.75 + 0.9 * Math.sin(t * 1.9)));
      g.fillRect(14 + i * 6, (h - v) / 2, 4, v);
    }
  },
};

Object.assign(DRAW, {
  doc(g, w, h, c, time, info) {
    frame(g, w, h, c, "README.md", time); const page = info.finger === undefined ? Math.floor(time / 3.4) : info.pages || 0, at = info.finger === undefined ? ((time / 3.4) % 1) * 15 : info.finger * 15;
    g.textAlign = "left";
    for (let i = 0; i < 15; i++) {
      const y = 62 + i * 27, line = DOC[(i + page * 8) % DOC.length], now = Math.abs(i - at) < 0.8;
      if (now) { g.globalAlpha = 0.4; g.fillStyle = c.hot; g.fillRect(10, y - 13, w - 20, 26); }
      g.globalAlpha = i < at ? 1 : 0.6; g.fillStyle = now ? "#ffffff" : i < at ? c.hot : c.soft; g.font = (line[0] === "#" ? "800" : "600") + " 18px Menlo, monospace"; g.fillText(line, 18, y);
    }
  },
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
  tabs(g, w, h, c, time) {
    frame(g, w, h, c, "SEARCH", time); g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 3; g.strokeRect(16, 48, w - 32, 36);
    const query = "how to breach arasaka"; g.fillStyle = c.hot; g.font = "600 19px Menlo, monospace"; g.textAlign = "left"; g.fillText(query.slice(0, Math.floor((time * 7) % (query.length + 14))) + "_", 26, 67);
    for (let i = 0; i < 4; i++) { const y = 104 + i * 62, on = Math.floor(time * 1.1) % 4 === i; g.globalAlpha = on ? 0.42 : 0.16; g.fillStyle = c.main; g.fillRect(16, y, w - 32, 52); g.globalAlpha = on ? 1 : 0.7; const [title, link] = FOUND[(i + Math.floor(time / 6)) % FOUND.length]; g.fillStyle = c.hot; g.font = "700 19px Menlo, monospace"; g.fillText(title, 26, y + 17); g.fillStyle = c.soft; g.font = "500 16px Menlo, monospace"; g.fillText(link, 26, y + 38); }
  },
});
function glass(g, w, h, c, title) {
  g.clearRect(0, 0, w, h); g.textBaseline = "middle"; g.globalAlpha = 0.5; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
  const light = g.createLinearGradient(0, 0, 0, h); light.addColorStop(0, c.main); light.addColorStop(0.5, "transparent"); g.globalAlpha = 0.2; g.fillStyle = light; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.6; g.strokeStyle = c.main; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.globalAlpha = 1; g.lineWidth = 9; g.beginPath();
  for (const [x, y, a, b] of [[4, 4, 1, 1], [w - 4, 4, -1, 1], [4, h - 4, 1, -1], [w - 4, h - 4, -1, -1]]) { g.moveTo(x + 34 * a, y); g.lineTo(x, y); g.lineTo(x, y + 34 * b); }
  g.stroke(); g.fillStyle = c.main; g.font = "700 24px Menlo, monospace"; g.textAlign = "left"; g.fillText(title, 24, 32);
}
// The commands above the progress bar: each is typed, then moves up a row.
function shell(g, w, c, time, done) {
  const span = 1.7, n = Math.floor(time / span), u = (time % span) / span, up = Math.min(1, u / 0.25), moved = up * up * (3 - 2 * up), row = 36;
  g.save(); g.beginPath(); g.rect(0, 59, w, 149); g.clip(); g.font = "700 26px Menlo, monospace";
  for (let k = 0; k < 5; k++) {
    const last = k === 4, end = last && done, line = LOG[(n + k) % LOG.length], y = 76 + (k - moved) * row, text = end ? "exit 0" : last ? line.slice(0, Math.floor(Math.max(0, (u - 0.25) / 0.5) * line.length)) : line;
    g.globalAlpha = k ? (last ? moved : 0.45 + 0.13 * k) : 0.5 * (1 - moved); g.fillStyle = end ? "#5ff09a" : last ? c.hot : c.soft; g.textAlign = "left";
    g.fillText("> " + text + (last && !end && (u < 0.75 || time % 0.8 < 0.5) ? "\u2588" : ""), 26, y);
    if (!last) { g.textAlign = "right"; g.fillStyle = c.main; g.fillText("ok", w - 26, y); }
  }
  g.restore();
}
DRAW.waiting = (g, w, h, c, time, info) => {
  const done = info.doneFor > 0 && info.progress > 0.98;
  glass(g, w, h, c, "lucy@deck: ~"); g.globalAlpha = 0.4; g.fillStyle = c.soft; g.fillRect(24, 54, w - 48, 3);
  shell(g, w, c, time, done);
  g.globalAlpha = 1; g.fillStyle = done ? "#5ff09a" : c.hot; g.font = "800 40px Menlo, monospace"; g.fillText(done ? "done" : "waiting" + ".".repeat(Math.floor(time * 2) % 4), 26, h - 152);
  g.font = "800 62px Menlo, monospace"; g.textAlign = "right"; g.fillText(Math.round(info.progress * 100) + "%", w - 26, h - 158);
};
DRAW.code = (g, w, h, c, time) => {
  frame(g, w, h, c, "main.rs", time);
  g.font = "600 17px Menlo, monospace"; const first = Math.floor(time * 0.7), now = 5;
  for (let i = 0; i < 9; i++) { if (i === now) { g.globalAlpha = 0.25; g.fillStyle = c.hot; g.fillRect(10, 62 + i * 31, w - 20, 26); } g.globalAlpha = i === now ? 1 : 0.7; g.fillStyle = i === now ? "#ffffff" : c.soft; g.fillText(CODE[(first + i) % CODE.length], 16, 76 + i * 31); }
};
DRAW.tail = (g, w, h, c, time) => {
  frame(g, w, h, c, "tail -f log", time); g.font = "700 22px Menlo, monospace"; const first = Math.floor(time * 0.8);
  for (let i = 0; i < 8; i++) { g.globalAlpha = 0.4 + i * 0.08; g.fillStyle = i === 7 ? c.hot : c.soft; g.fillText(LOG[(first + i) % LOG.length].slice(0, 17), 20, 78 + i * 35); }
};
const SLIDES = [
  (g, w, h, c, time, u, grow) => {
    const step = Math.floor(time / 4) % 3, base = h - 58; g.font = "700 14px Menlo, monospace"; g.textAlign = "center";
    for (let i = 0; i < 6; i++) { const full = 0.3 + 0.65 * Math.abs(Math.sin(i * 1.7 + step * 2.1)), tall = full * grow(i * 0.07, 0.25 + i * 0.07) * 150; if (tall <= 0) continue; g.globalAlpha = i === step * 2 ? 1 : 0.65; g.fillStyle = i === step * 2 ? c.hot : c.main; g.fillRect(34 + i * 42, base - tall, 28, tall); g.fillStyle = c.hot; g.fillText(Math.round(tall * 0.66), 48 + i * 42, base - tall - 10); }
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 6 * grow(0.3, 0.7); i++) g.lineTo(48 + i * 42, base - 30 - 105 * Math.abs(Math.sin(i * 0.9 + step))); g.stroke();
    g.font = "700 22px Menlo, monospace"; g.textAlign = "left"; ["what", "why", "how", "next"].forEach((word, i) => { const on = i === step; g.globalAlpha = on ? 1 : 0.55; g.fillStyle = on ? c.hot : c.soft; g.fillText((on ? "> " : "- ") + word, 330, 92 + i * 44); });
    return [["plot --by week", "6 bars"], ["trend --fit", "+12.4%"], ["next --plan", "3 steps"]];
  },
  (g, w, h, c, time, u, grow) => {
    const names = ["input", "parse", "plan", "build", "ship"], wide = 78, gap = (w - 48 - 5 * wide) / 4, y = 96, at = Math.min(4.999, u * 5), now = Math.floor(at);
    names.forEach((name, i) => { const x = 24 + i * (wide + gap), done = i < now, on = i === now; g.globalAlpha = on ? 1 : done ? 0.85 : 0.4; g.fillStyle = on ? c.hot : c.deep; g.strokeStyle = done || on ? c.hot : c.soft; g.lineWidth = 2.5; g.fillRect(x, y, wide, 46); g.strokeRect(x, y, wide, 46); g.fillStyle = on ? c.deep : c.hot; g.font = "700 16px Menlo, monospace"; g.textAlign = "center"; g.fillText(name, x + wide / 2, y + 23);
      if (i < 4) { g.globalAlpha = done ? 1 : 0.4; g.strokeStyle = done ? c.hot : c.soft; g.beginPath(); g.moveTo(x + wide + 4, y + 23); g.lineTo(x + wide + gap - 4, y + 23); g.lineTo(x + wide + gap - 11, y + 17); g.moveTo(x + wide + gap - 4, y + 23); g.lineTo(x + wide + gap - 11, y + 29); g.stroke(); if (on) { g.globalAlpha = 1; g.fillStyle = c.hot; g.beginPath(); g.arc(x + wide + 4 + (gap - 8) * (at % 1), y + 23, 4.5, 0, 7); g.fill(); } } });
    const part = at % 1; g.globalAlpha = 1; g.font = "700 18px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText("stage " + (now + 1) + "/5  " + names[now], 24, 178); g.textAlign = "right"; g.fillText(Math.round(part * 100) + "%", w - 24, 178);
    g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(24, 196, w - 48, 14); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(24, 196, (w - 48) * part, 14);
    g.font = "700 14px Menlo, monospace"; g.textAlign = "left"; [["items", Math.round(120 + 800 * u)], ["errors", Math.floor(3 * u)], ["time", (u * 8.4).toFixed(1) + " s"], ["queue", Math.round(40 * (1 - u))]].forEach(([name, value], i) => { g.fillStyle = c.soft; g.fillText(name, 24 + i * 118, 236); g.fillStyle = c.hot; g.fillText(String(value), 24 + i * 118, 256); });
    return [["run pipeline --all", "5 stages"], ["watch --stage " + names[now], "ok"], ["retry --failed", "0 left"]];
  },
  (g, w, h, c, time, u, grow) => {
    const rows = [["latency", 240, 96, "ms"], ["errors", 31, 4, ""], ["memory", 512, 388, "MB"], ["coverage", 62, 91, "%"]], most = 520;
    g.font = "700 15px Menlo, monospace"; g.textAlign = "left"; g.globalAlpha = 0.8; g.fillStyle = c.soft; g.fillText("BEFORE over NOW", 150, 66);
    rows.forEach(([name, was, is, unit], i) => { const y = 96 + i * 44, k = grow(0.1 + i * 0.12, 0.4 + i * 0.12), now = was + (is - was) * k, better = name === "coverage" ? is > was : is < was;
      g.globalAlpha = 1; g.textAlign = "left"; g.font = "700 17px Menlo, monospace"; g.fillStyle = c.hot; g.fillText(name, 24, y + 4); g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(150, y - 9, ((w - 300) * was) / most, 9); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(150, y + 2, ((w - 300) * now) / most, 11);
      g.textAlign = "right"; g.fillText(Math.round(now) + unit, w - 70, y + 4); g.font = "700 14px Menlo, monospace"; g.fillStyle = better ? "#5ff09a" : c.soft; g.globalAlpha = k; g.fillText((is > was ? "+" : "") + Math.round(((is - was) / was) * 100) + "%", w - 16, y + 4); });
    return [["bench --compare main", "4 metrics"], ["diff --stat", "4 better"], ["report --short", "ok"]];
  },
  (g, w, h, c, time, u, grow) => {
    const parts = [["core", 0.42], ["net", 0.27], ["ui", 0.19], ["tests", 0.12]], mx = 132, my = 168, far = 78; let from = -Math.PI / 2, sum = 0;
    parts.forEach(([name, share], i) => { const k = grow(i * 0.14, 0.3 + i * 0.14), to = from + share * 6.283 * k; sum += share * k; if (k > 0.02) { g.globalAlpha = 1 - i * 0.18; g.strokeStyle = i ? c.main : c.hot; g.lineWidth = 26; g.beginPath(); g.arc(mx, my, far, from + 0.02, Math.max(from + 0.03, to - 0.02)); g.stroke(); } from += share * 6.283;
      const y = 100 + i * 42; g.globalAlpha = 0.4 + 0.6 * k; g.fillStyle = i ? c.main : c.hot; g.fillRect(264, y - 9, 18, 18); g.font = "700 18px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = c.hot; g.fillText(name, 294, y); g.textAlign = "right"; g.fillText(Math.round(share * k * 100) + "%", w - 24, y); g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(294, y + 13, w - 318, 3); g.globalAlpha = 1; g.fillStyle = c.hot; g.fillRect(294, y + 13, (w - 318) * share * k * 2.2, 3); });
    g.globalAlpha = 1; g.font = "800 30px Menlo, monospace"; g.textAlign = "center"; g.fillStyle = c.hot; g.fillText(Math.round(sum * 1840), mx, my - 4); g.font = "700 13px Menlo, monospace"; g.fillStyle = c.soft; g.fillText("lines", mx, my + 20);
    return [["count --by module", "4 parts"], ["share --top", "core 42%"], ["sum", "1840"]];
  },
  (g, w, h, c, time, u, grow) => {
    const rows = [["scan", 0, 0.3], ["design", 0.15, 0.5], ["build", 0.4, 0.85], ["test", 0.6, 0.95], ["ship", 0.9, 1]], left = 110, wide = w - left - 28, now = left + wide * u;
    g.globalAlpha = 0.25; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 8; k++) { g.moveTo(left + (wide * k) / 8, 62); g.lineTo(left + (wide * k) / 8, 258); } g.stroke();
    rows.forEach(([name, from, to], i) => { const y = 86 + i * 36, done = Math.max(0, Math.min(1, (u - from) / (to - from))); g.globalAlpha = 1; g.font = "700 16px Menlo, monospace"; g.textAlign = "left"; g.fillStyle = done > 0 && done < 1 ? c.hot : c.soft; g.fillText(name, 24, y);
      g.globalAlpha = 0.28; g.fillStyle = c.main; g.fillRect(left + wide * from, y - 9, wide * (to - from), 18); g.globalAlpha = 1; g.fillStyle = done >= 1 ? c.main : c.hot; g.fillRect(left + wide * from, y - 9, wide * (to - from) * done, 18);
      if (done >= 1) { g.fillStyle = c.hot; g.beginPath(); g.moveTo(left + wide * to, y - 12); g.lineTo(left + wide * to + 9, y); g.lineTo(left + wide * to, y + 12); g.lineTo(left + wide * to - 9, y); g.fill(); } });
    g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 2.5; g.beginPath(); g.moveTo(now, 58); g.lineTo(now, 262); g.stroke(); g.font = "700 13px Menlo, monospace"; g.textAlign = "center"; g.fillStyle = c.hot; g.fillText("day " + (1 + Math.floor(u * 13.99)), Math.max(left + 20, Math.min(w - 40, now)), 50);
    return [["plan --weeks 2", "5 tasks"], ["status", Math.round(u * 100) + "% done"], ["risk --list", "1 late"]];
  },
  (g, w, h, c, time, u, grow) => {
    const top = [w / 2, 80], mid = [0, 1, 2].map((i) => [96 + (i * (w - 192)) / 2, 150]), low = [0, 1, 2, 3, 4, 5].map((i) => [52 + (i * (w - 104)) / 5, 224]), line = (a, b, k) => { if (k <= 0) return; g.beginPath(); g.moveTo(a[0], a[1] + 15); g.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + 15 + (b[1] - a[1] - 30) * k); g.stroke(); };
    g.strokeStyle = c.hot; g.lineWidth = 2; g.globalAlpha = 0.9; mid.forEach((m, i) => line(top, m, grow(0.05 + i * 0.05, 0.2 + i * 0.05))); low.forEach((l, i) => line(mid[Math.floor(i / 2)], l, grow(0.3 + i * 0.05, 0.45 + i * 0.05)));
    const box = ([x, y], name, k, hot) => { if (k <= 0) return; g.globalAlpha = k; g.fillStyle = hot ? c.hot : c.deep; g.strokeStyle = c.hot; g.lineWidth = 2; g.fillRect(x - 38, y - 15, 76, 30); g.strokeRect(x - 38, y - 15, 76, 30); g.fillStyle = hot ? c.deep : c.hot; g.font = "700 14px Menlo, monospace"; g.textAlign = "center"; g.fillText(name, x, y); };
    box(top, "release", 1, true); mid.forEach((m, i) => box(m, ["api", "deck", "docs"][i], grow(0.15 + i * 0.05, 0.25 + i * 0.05))); let ready = 0;
    low.forEach((l, i) => { box(l, ["auth", "rate", "ice", "sync", "guide", "notes"][i], grow(0.4 + i * 0.05, 0.5 + i * 0.05)); if (u > 0.62 + i * 0.05) { ready++; g.globalAlpha = 1; g.strokeStyle = "#5ff09a"; g.lineWidth = 3; g.beginPath(); g.moveTo(l[0] + 22, l[1] - 22); g.lineTo(l[0] + 28, l[1] - 16); g.lineTo(l[0] + 38, l[1] - 28); g.stroke(); } });
    g.globalAlpha = 1; g.font = "700 15px Menlo, monospace"; g.textAlign = "right"; g.fillStyle = c.hot; g.fillText(ready + "/6 ready", w - 24, 66);
    return [["deps --tree release", "10 nodes"], ["check --leaves", ready + " ready"], ["order --topo", "ok"]];
  },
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
  frame(g, w, h, c, "BRIEF // " + ["overview", "pipeline", "before / after", "breakdown", "schedule", "dependencies", "correlation"][kind], time);
  g.globalAlpha = 1; g.font = "700 14px Menlo, monospace"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = c.hot; g.fillText(String(kind + 1).padStart(2, "0") + "/" + String(SLIDES.length).padStart(2, "0") + "  T+" + (time % long).toFixed(1), w - 12, 18);
  g.globalAlpha = 0.1; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); for (let x = 24; x < w; x += 24) { g.moveTo(x, 36); g.lineTo(x, h - 38); } for (let y = 60; y < h - 38; y += 24) { g.moveTo(4, y); g.lineTo(w - 4, y); } g.stroke();
  g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.beginPath(); g.moveTo(12, h - 38); g.lineTo(w - 12, h - 38); g.stroke();
  typed(g, 16, h - 20, w - 32, SLIDES[kind](g, w, h, c, time, u, grow), time, c, 14);
};
const OPTIONS = [0, 1, 2, 3, 4];
// lit: from 0 to 1
const slab = (g, c, x, y, w, h, lit, text) => {
  g.globalAlpha = 0.28; g.fillStyle = c.main; g.fillRect(x, y, w, h); g.globalAlpha = 0.95 * lit; g.fillStyle = c.hot; g.fillRect(x, y, w, h); g.globalAlpha = 1; g.strokeStyle = c.soft; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  if (text) { g.fillStyle = lit > 0.5 ? c.deep : c.hot; g.font = "700 13px Menlo, monospace"; g.textAlign = "center"; g.fillText(text, x + w / 2, y + h / 2 + 1); }
};
const trail = (g, c, points, lit) => {
  const line = () => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.lineWidth = 2; line(); g.globalAlpha = lit; g.strokeStyle = c.hot; g.lineWidth = 3; line(); g.globalAlpha = 1;
};
const knot = (g, c, x, y, r, lit) => { g.globalAlpha = 1; g.fillStyle = c.deep; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = c.soft; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = lit; g.fillStyle = c.hot; g.fill(); g.globalAlpha = 1; };
// [title, steps, its drawing in a box W by H]. on(i): how far step i is lit, as they come on one after another; at: how many have begun.
const PLANS = [
  ["step by step", 5, (g, c, W, H, on) => { for (let i = 0; i < 5; i++) { const x = (i * W) / 5, y = H - 36 - i * 34, wide = W / 5 - 8; if (i) trail(g, c, [[x - W / 5 + wide / 2, y + 34], [x - W / 5 + wide / 2, y + 18], [x, y + 18]], on(i)); slab(g, c, x, y, wide, 36, on(i), String(i + 1)); } }],
  ["in parallel", 5, (g, c, W, H, on) => {
    for (let i = 0; i < 4; i++) { const x = (W * (i + 0.5)) / 4, part = on(1 + i * 0.25, 2.5), tall = H - 84; trail(g, c, [[W / 2, 26], [x, 42]], on(0.5)); trail(g, c, [[x, H - 42], [W / 2, H - 26]], on(4.2)); slab(g, c, x - 15, 42, 30, tall, 0); g.globalAlpha = 0.9; g.fillStyle = c.hot; g.fillRect(x - 15, 42 + tall * (1 - part), 30, tall * part); g.globalAlpha = 1; }
    slab(g, c, W / 2 - 44, 0, 88, 26, on(0), "split"); slab(g, c, W / 2 - 44, H - 26, 88, 26, on(4.4), "join");
  }],
  ["map it first", 7, (g, c, W, H, on) => {
    const dots = [[0.5, 0.5], [0.1, 0.22], [0.9, 0.2], [0.18, 0.86], [0.84, 0.84], [0.5, 0.07], [0.52, 0.95]].map(([x, y]) => [x * W, y * H]);
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 5], [2, 4], [3, 6]]) trail(g, c, [dots[a], dots[b]], Math.min(on(a), on(b)));
    dots.forEach(([x, y], i) => knot(g, c, x, y, i ? 11 : 16, on(i)));
  }],
  ["layer by layer", 4, (g, c, W, H, on) => { ["data", "core", "api", "ui"].forEach((name, i) => { const y = H - 38 - i * 45; if (i) trail(g, c, [[W / 2, y + 45], [W / 2, y + 36]], on(i)); slab(g, c, i * 20, y, W - i * 40, 36, on(i), name); }); }],
  ["rebuild", 9, (g, c, W, H, on) => {
    g.setLineDash([7, 5]); slab(g, c, 0, H / 2 - 48, 96, 96, 0, ""); trail(g, c, [[8, H / 2 - 40], [88, H / 2 + 40]], 0); trail(g, c, [[88, H / 2 - 40], [8, H / 2 + 40]], 0); g.setLineDash([]);
    trail(g, c, [[108, H / 2], [150, H / 2]], 1); trail(g, c, [[140, H / 2 - 9], [150, H / 2], [140, H / 2 + 9]], 1);
    for (let k = 0; k < 9; k++) slab(g, c, W - 138 + (k % 3) * 47, H / 2 - 69 + Math.floor(k / 3) * 47, 41, 41, on(k));
  }],
  ["iterate", 8, (g, c, W, H, on, at) => {
    g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, 68, 0, 7); g.stroke();
    g.globalAlpha = on(0); g.strokeStyle = c.hot; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, 68, -Math.PI / 2, -Math.PI / 2 + (Math.max(0.001, Math.min(7, at)) * Math.PI) / 4); g.stroke(); g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2; knot(g, c, W / 2 + Math.cos(a) * 68, H / 2 + Math.sin(a) * 68, 10, on(i)); }
    g.globalAlpha = Math.sin(Math.PI * (at % 1)) ** 0.5; g.fillStyle = c.hot; g.font = "700 20px Menlo, monospace"; g.textAlign = "center"; g.fillText(["test", "fix"][Math.floor(at) % 2], W / 2, H / 2 + 1); g.globalAlpha = 1;
  }],
  ["split it up", 7, (g, c, W, H, on) => {
    const at2 = [0.25, 0.75].map((x) => [x * W, H / 2]), at3 = [0.1, 0.37, 0.63, 0.9].map((x) => [x * W, H - 15]);
    at2.forEach(([x, y], i) => trail(g, c, [[W / 2, 28], [x, y - 14]], on(i + 1))); at3.forEach(([x, y], i) => trail(g, c, [[at2[i >> 1][0], H / 2 + 14], [x, y - 13]], on(i + 3)));
    slab(g, c, W / 2 - 38, 0, 76, 28, on(0), "task"); at2.forEach(([x, y], i) => slab(g, c, x - 34, y - 14, 68, 28, on(i + 1), "part " + (i + 1))); at3.forEach(([x, y], i) => slab(g, c, x - 24, y - 13, 48, 26, on(i + 3), "1.1 1.2 2.1 2.2".split(" ")[i]));
  }],
  ["bottom up", 10, (g, c, W, H, on) => { for (let row = 0, k = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++, k++) slab(g, c, (W - ((4 - row) * 70 - 8)) / 2 + i * 70, H - 38 - row * 44, 62, 36, on(k)); }],
  ["two tracks", 5, (g, c, W, H, on) => {
    const x = (i) => 18 + (i * (W - 36)) / 4, up = H * 0.3, down = H * 0.74;
    trail(g, c, [[x(0), up], [x(4), up]], 0); trail(g, c, [[x(0), down], [x(4), down]], 0); g.setLineDash([5, 5]); for (let i = 0; i < 4; i++) trail(g, c, [[x(i), up], [x(i + 1), down]], on(i + 1)); g.setLineDash([]);
    for (let i = 0; i < 5; i++) { knot(g, c, x(i), up, 11, on(i)); knot(g, c, x(i), down, 11, on(i + 0.5)); }
    g.fillStyle = c.soft; g.font = "700 13px Menlo, monospace"; g.textAlign = "left"; g.fillText("build", x(0) - 10, up - 26); g.fillText("verify", x(0) - 10, down + 28);
  }],
  ["merge", 5, (g, c, W, H, on) => {
    [0.14, 0.5, 0.86].forEach((y, i) => { trail(g, c, [[8, y * H], [W * 0.5, y * H], [W * 0.7, H / 2]], on(2)); knot(g, c, W * 0.1, y * H, 10, on(0)); knot(g, c, W * 0.34, y * H, 10, on(1)); });
    trail(g, c, [[W * 0.7, H / 2], [W - 8, H / 2]], on(4)); knot(g, c, W * 0.7, H / 2, 15, on(3)); knot(g, c, W * 0.93, H / 2, 10, on(4));
  }],
];
for (const n of OPTIONS) {
  DRAW["option" + n] = (g, w, h, c, time, info) => {
    const seen = info.view === n, picked = seen ? info.picked : 0, green = "#5ff09a", plan = info.plans[n], [title, steps, drawing] = PLANS[plan], rate = (k) => 0.2 + 0.75 * Math.abs(Math.sin(plan * 2.7 + k * 1.9 + 0.6));
    frame(g, w, h, c, "PLAN " + "ABCDE"[n], time);
    if (picked) { g.fillStyle = green; g.fillRect(0, 0, w, 34); g.fillStyle = "#10301f"; g.fillText("PLAN " + "ABCDE"[n], 12, 18); }
    g.textAlign = "right"; g.font = "700 14px Menlo, monospace"; g.fillStyle = picked ? "#10301f" : c.hot; g.fillText("fit " + Math.round(rate(3) * 100) + "%", w - 12, 18);
    g.strokeStyle = picked ? green : seen ? c.hot : c.soft; g.lineWidth = seen ? 6 : 3; g.strokeRect(seen ? 3 : 1.5, seen ? 3 : 1.5, w - (seen ? 6 : 3), h - (seen ? 6 : 3));
    g.textAlign = "center"; g.font = "700 23px Menlo, monospace"; g.fillStyle = seen ? c.hot : c.soft; g.fillText(title, w / 2, 62);
    const at = (time * 1.2 + n * 1.3) % (steps + 3), ease = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); }, out = 1 - ease(at - steps - 2);
    g.save(); g.translate(16, 92); drawing(g, c, w - 32, 178, (i, long = 1) => ease((at - i) / long) * out, at); g.restore();
    ["effort", "risk", "gain"].forEach((name, k) => {
      const y = 302 + k * 27, part = rate(k);
      g.globalAlpha = 1; g.textAlign = "left"; g.font = "700 14px Menlo, monospace"; g.fillStyle = c.soft; g.fillText(name, 16, y); g.textAlign = "right"; g.fillStyle = c.hot; g.fillText(Math.round(part * 100) + "%", w - 16, y);
      g.globalAlpha = 0.3; g.fillStyle = c.main; g.fillRect(84, y - 6, w - 148, 12); g.globalAlpha = 0.95; g.fillStyle = k === 1 && part > 0.6 ? "#ff6a5a" : c.hot; g.fillRect(84, y - 6, (w - 148) * part, 12);
    });
    g.globalAlpha = 0.5; g.strokeStyle = c.soft; g.lineWidth = 1; g.beginPath(); g.moveTo(12, h - 42); g.lineTo(w - 12, h - 42); g.stroke();
    g.globalAlpha = 1; g.textAlign = "center"; g.font = "700 13px Menlo, monospace"; g.fillStyle = c.soft; g.fillText(`${steps} steps  ${2 + ((plan * 3) % 7)} files  ~${5 + ((plan * 7) % 26)} min`, w / 2, h - 22);
    if (!picked) return;
    const ring = Math.min(1, picked / 0.45), mark = Math.min(1, Math.max(0, (picked - 0.12) / 0.25));
    g.save(); g.translate(w, 0); g.scale(-1, 1); // the mark is for the viewer, the writing for her
    g.globalAlpha = 1 - ring; g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.beginPath(); g.arc(w / 2, 182, 28 + 215 * ring, 0, 7); g.stroke();
    g.globalAlpha = mark; g.fillStyle = green; g.beginPath(); g.arc(w / 2, 182, 54 + 43 * mark, 0, 7); g.fill();
    g.globalAlpha = 1; g.strokeStyle = "#10301f"; g.lineWidth = 22; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([160 * mark, 400]); g.beginPath(); g.moveTo(127, 186); g.lineTo(159, 220); g.lineTo(217, 148); g.stroke(); g.setLineDash([]); g.lineCap = "butt"; g.lineJoin = "miter"; g.restore();
  };
}
// The windows she sends out to subagents: what each does, and how far it is. Each does another kind of work.
const AGENTS = [1, 2, 3, 4, 5, 6];
const NOTE = "600 12px Menlo, monospace", TESTS = ["test_trace_route", "test_ice_depth", "test_daemon_sync", "test_shard_hash", "test_port_scan"], HOSTS = ["wiki", "git", "blog", "docs", "api"];
const WORK = [
  ["search", (g, w, h, c, time, part) => {
    const found = Math.ceil(part * 4);
    g.globalAlpha = 0.8; g.fillStyle = c.soft; g.font = NOTE; g.fillText("> find \"icepick\" net/ wiki/", 12, 48, w - 24);
    FOUND.slice(0, 4).forEach(([title], i) => {
      const y = 70 + i * 22, got = i < found;
      g.globalAlpha = got ? 1 : 0.3; g.fillStyle = got ? c.hot : c.soft; g.font = "600 13px Menlo, monospace"; g.textAlign = "left"; g.fillText((got ? "+ " : "  ") + title, 12, y, w - 84);
      g.globalAlpha = got ? 0.75 : 0.25; g.fillStyle = c.soft; g.font = NOTE; g.textAlign = "right"; g.fillText(got ? 3 + Math.floor(rnd(i + 3) * 14) + " hits" : "...", w - 12, y);
    });
    g.textAlign = "left";
    if (part < 1) { g.globalAlpha = 0.3; g.fillStyle = c.hot; g.fillRect(8, 58 + ((time * 0.9) % 1) * 86, w - 16, 5); }
  }],
  ["read", (g, w, h, c, time, part) => {
    const page = Math.min(2, Math.floor(part * 3)), row = part < 1 ? Math.floor(((part * 3) % 1) * 9) : -1;
    for (let i = 0; i < 9; i++) { g.globalAlpha = i === row ? 1 : i < row || part >= 1 ? 0.6 : 0.3; g.fillStyle = i === row ? c.hot : c.soft; g.fillRect(12, 44 + i * 12.5, (w - 120) * (i % 4 === 3 ? 0.45 : 0.6 + 0.4 * rnd(i + page * 7 + 1)), 6); }
    for (let p = 0; p < 3; p++) {
      const x = w - 96 + p * 29; g.globalAlpha = p === page ? 1 : p < page ? 0.6 : 0.25; g.strokeStyle = g.fillStyle = p === page ? c.hot : c.soft; g.lineWidth = 1.5; g.strokeRect(x + 0.5, 44.5, 23, 31);
      for (let l = 0; l < 4; l++) g.fillRect(x + 4, 50 + l * 6, 9 + 7 * rnd(p * 5 + l), 2);
    }
    g.globalAlpha = 1; g.fillStyle = c.soft; g.font = NOTE; g.textAlign = "right"; g.fillText("p." + (page + 1) + "/3", w - 12, 94); g.fillText((part * 6.4).toFixed(1) + "k tok", w - 12, 112);
    g.fillStyle = c.hot; g.fillText(Math.floor(part * 7) + " notes", w - 12, 130); g.textAlign = "left";
  }],
  ["test", (g, w, h, c, time, part) => {
    const ran = Math.floor(part * 32), failed = ran > 13 ? 1 : 0;
    for (let k = 0; k < 32; k++) {
      const x = 13 + (k % 8) * 24, y = 44 + Math.floor(k / 8) * 21, bad = k === 13 && k < ran;
      g.globalAlpha = bad ? 0.6 + 0.4 * Math.sin(time * 9) : k < ran ? 0.9 : k === ran ? 0.5 : 0.18; g.fillStyle = bad ? c.hot : c.main; g.fillRect(x, y, 20, 17);
    }
    g.font = NOTE; g.textAlign = "right"; g.globalAlpha = 1; g.fillStyle = c.soft; g.fillText("pass " + (ran - failed), w - 12, 52);
    g.globalAlpha = failed ? 1 : 0.5; g.fillStyle = failed ? c.hot : c.soft; g.fillText("fail " + failed, w - 12, 70);
    g.globalAlpha = 0.5; g.fillStyle = c.soft; g.fillText("skip 0", w - 12, 88); g.fillText((part * 41).toFixed(1) + " s", w - 12, 106); g.textAlign = "left";
    g.globalAlpha = 0.8; g.fillText(part < 1 ? "> " + TESTS[ran % TESTS.length] : "> 31 passed, 1 failed", 12, 144, w - 24);
  }],
  ["write", (g, w, h, c, time, part) => {
    const lines = CODE.slice(2, 8); let left = Math.floor(part * lines.join("").length), added = 0; g.font = "600 13px Menlo, monospace";
    lines.forEach((line, i) => {
      const y = 50 + i * 17, last = left > 0 && left <= line.length && part < 1;
      g.globalAlpha = 0.5; g.fillStyle = c.soft; g.fillText(String(41 + i), 12, y);
      if (left > 0) { g.globalAlpha = 0.9; g.fillText("+", 34, y); added++; }
      g.globalAlpha = 1; g.fillStyle = c.hot; g.fillText(line.slice(0, left) + (last && Math.sin(time * 12) > 0 ? "_" : ""), 48, y, w - 60); left = Math.max(0, left - line.length);
    });
    g.globalAlpha = 0.8; g.fillStyle = c.soft; g.font = NOTE; g.fillText("src/deck.rs", 12, 151); g.textAlign = "right"; g.fillStyle = c.hot; g.fillText("+" + added * 3 + " -" + Math.floor(added / 2), w - 12, 151); g.textAlign = "left";
  }],
  ["fetch", (g, w, h, c, time, part) => {
    const at = (i) => [w / 2 + 104 * Math.cos(i * 1.257 + 0.4), 93 + 36 * Math.sin(i * 1.257 + 0.4)];
    for (let i = 0; i < 5; i++) {
      const [x, y] = at(i), k = Math.max(0, Math.min(1, part * 5 - i));
      g.globalAlpha = k ? 0.9 : 0.25; g.strokeStyle = c.soft; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 93); g.lineTo(x, y); g.stroke();
      if (k > 0 && k < 1) { g.globalAlpha = 1; g.fillStyle = c.hot; g.beginPath(); g.arc(x + (w / 2 - x) * k, y + (93 - y) * k, 4, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = k >= 1 ? c.hot : c.deep; g.strokeStyle = c.main; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke();
      g.globalAlpha = k ? 0.9 : 0.4; g.fillStyle = c.soft; g.font = "600 11px Menlo, monospace"; g.textAlign = "center"; g.fillText(HOSTS[i] + (k >= 1 ? " " + Math.round(120 + 400 * rnd(i + 2)) + "k" : ""), Math.max(40, Math.min(w - 40, x)), y - 15);
    }
    g.globalAlpha = 1; g.fillStyle = c.main; g.beginPath(); g.arc(w / 2, 93, 10, 0, 7); g.fill();
    g.globalAlpha = 0.8; g.fillStyle = c.soft; g.font = NOTE; g.textAlign = "left"; g.fillText(Math.min(5, Math.floor(part * 5)) + "/5 hosts", 12, 151); g.textAlign = "right"; g.fillStyle = c.hot; g.fillText((part * 1.8).toFixed(1) + " MB", w - 12, 151); g.textAlign = "left";
  }],
  ["bench", (g, w, h, c, time, part) => {
    const x = (s) => 42 + s * (w - 58), y = (s, top) => 138 - top * (1 - Math.exp(-s * 3.2)) * (0.93 + 0.07 * rnd(Math.floor(s * 40) + top)), now = Math.round(120 * (1 - Math.exp(-part * 3.2)));
    g.font = "600 11px Menlo, monospace"; g.textAlign = "right"; g.lineWidth = 1; g.strokeStyle = g.fillStyle = c.soft;
    for (const speed of [0, 60, 120]) { const at = 138 - speed * 0.72; g.globalAlpha = 0.7; g.fillText(String(speed), 36, at); g.globalAlpha = 0.25; g.beginPath(); g.moveTo(42, at + 0.5); g.lineTo(w - 16, at + 0.5); g.stroke(); }
    g.globalAlpha = 0.45; g.lineWidth = 1.5; g.beginPath(); for (let s = 0; s <= 1.001; s += 0.025) g.lineTo(x(s), y(s, 58)); g.stroke(); g.fillText("base", w - 18, y(1, 58) + 11);
    g.globalAlpha = 1; g.strokeStyle = g.fillStyle = c.hot; g.lineWidth = 2.5; g.lineJoin = "round"; g.beginPath(); for (let s = 0; s < part; s += 0.025) g.lineTo(x(s), y(s, 86)); g.lineTo(x(part), y(part, 86)); g.stroke();
    g.beginPath(); g.arc(x(part), y(part, 86), 4, 0, 7); g.fill();
    g.font = NOTE; g.textAlign = "left"; g.fillText(now + " it/s", 12, 151); g.textAlign = "right"; g.fillText(now > 80 ? "+" + Math.round((now / 80 - 1) * 100) + "% vs base" : "warming up", w - 12, 151); g.textAlign = "left";
  }],
];
for (const n of AGENTS) {
  DRAW["agent" + n] = (g, w, h, c, time, info) => {
    const part = Math.min(1, Math.max(0, (time - (info.agents[n] ?? time) - 0.6) / (5 + n * 1.3))), [name, work] = WORK[n - 1];
    frame(g, w, h, c, "AGENT 0" + n + " " + name, time);
    g.globalAlpha = 1; g.fillStyle = c.hot; g.font = "700 16px Menlo, monospace"; g.textAlign = "right"; g.fillText(part < 1 ? Math.round(part * 100) + "%" : "done", w - 12, 18); g.textAlign = "left";
    work(g, w, h, c, time, part);
    g.fillStyle = c.main; g.globalAlpha = 0.25; g.fillRect(12, h - 15, w - 24, 6); g.globalAlpha = 1; g.fillRect(12, h - 15, (w - 24) * part, 6);
  };
}
const SIZES = { matrix: [420, 500], log: [320, 420], strip: [480, 128], warning: [480, 196], vitals: [460, 300], map: [440, 440], net: [460, 400], term: [440, 300], todo: [300, 220], nodes: [320, 240], trend: [360, 150], status: [312, 106], memo: [226, 186], chip: [288, 96], call: [280, 346], voice: [280, 98], doc: [340, 470], diff: [380, 450], tabs: [380, 366], ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, [340, 430]])), ...Object.fromEntries(AGENTS.map((n) => ["agent" + n, [300, 177]])), slide: [510, 340], waiting: [690, 400], code: [274, 352], tail: [274, 352] };
const RATE = { matrix: 9, log: 12, strip: 15, warning: 20, vitals: 30, map: 24, radar: 24, net: 24, term: 30, todo: 30, nodes: 30, trend: 30, status: 30, memo: 6, chip: 30, call: 24, voice: 20, doc: 12, diff: 8, tabs: 10, ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, 30])), ...Object.fromEntries(AGENTS.map((n) => ["agent" + n, 10])), slide: 24, waiting: 30, code: 5, tail: 5 }; // pictures a second
for (const name in CREW) SIZES["crew" + name] = SIZES[name];

export class Screens {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.scheme = "work"; this.layout = "desk"; this.slide = 0; this.waited = 0; this.shown = 0; this.behind = 1; this.closing = 0; this.shock = 0; this.panels = {}; this.sent = 0; this.info = { plans: [0, 1, 2, 3, 4], view: -1, picked: 0, doneFor: 0, progress: 0, phase: 0, since: 0, name: "", picture: null, agents: [] }; // agents: when each got its window
    this.callers = body.character.callers.map(({ name, picture }) => ({ name, picture: picture ? Object.assign(new Image(), { src: picture }) : null }));
    for (const name in SIZES) {
      const c = document.createElement("canvas"), texture = new THREE.CanvasTexture(c); [c.width, c.height] = SIZES[name];
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      const readable = /^(warning|call|voice|slide|waiting|code|tail|vitals|map|net)$/.test(name), shape = new THREE.PlaneGeometry(1, 1, 14, 1);
      // The viewer sees the writing the wrong way round.
      if (!readable) for (let i = 0, uv = shape.attributes.uv; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.panels[name] = { mesh, texture, g: c.getContext("2d"), size: SIZES[name], drawn: -1, at: null };
    }
  }

  // alone: she is in the private chat
  get colours() { return PALETTES[this.alone && !/^(alarm|call)$/.test(this.scheme) ? "private" : this.scheme]; }
  // Of her buttons and the name of the session.
  get around() { return PALETTES[this.alone ? "private" : this.level > 0.05 && this.scheme !== "call" ? this.scheme : "work"]; }

  // Torn along the line of the wire.
  strike(p, camera) {
    const v = p.mesh.geometry.attributes.position, uv = p.mesh.geometry.attributes.uv, columns = v.count / 2, at = (i) => new THREE.Vector3().fromBufferAttribute(v, i), flat = (q) => { const s = q.clone().project(camera); return [s.x * camera.aspect, s.y]; };
    const [cx, cy] = flat(p.middle); let wire = this.blade.points.map((n) => flat(n.p)), near = { far: 9 };
    for (let i = 0; i < wire.length - 1; i++) {
      const [ax, ay] = wire[i], dx = wire[i + 1][0] - ax, dy = wire[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1))), x = ax + dx * t, y = ay + dy * t, far = Math.hypot(cx - x, cy - y);
      if (far < near.far) near = { far, x, y, i: i + t, side: Math.sign(dx * (cy - ay) - dy * (cx - ax)) };
    }
    near.wire = wire; const last = p.near; p.near = near; const corner = [at(0), at(columns - 1), at(columns)], [o, u, d] = corner.map(flat), size = Math.max(Math.hypot(u[0] - o[0], u[1] - o[1]), Math.hypot(d[0] - o[0], d[1] - o[1]));
    const over = last && last.side !== near.side && near.i < wire.length - 1.05 && near.far < size && last.far < size * 3.5, by = last && last.far < size * 0.36 && near.far > last.far;
    if (!over && !by) return;
    if (last.far < near.far) { near = last; wire = last.wire; }
    const [ux, uy, dx, dy] = [u[0] - o[0], u[1] - o[1], d[0] - o[0], d[1] - o[1]], det = ux * dy - uy * dx || 1e-6, mirrored = uv.getX(0) > 0.5, [w, h] = p.size, mx = (cx - near.x) * 0.6, my = (cy - near.y) * 0.6;
    const on = wire.map(([x, y]) => { const a = x + mx - o[0], b = y + my - o[1], s = (a * dy - b * dx) / det, t = (ux * b - uy * a) / det; return [(mirrored ? 1 - s : s) * w, t * h]; }), inside = ([x, y]) => x > -w * 0.4 && x < w * 1.4 && y > -h * 0.4 && y < h * 1.4;
    let a = Math.max(0, Math.floor(near.i)), b = Math.min(on.length - 1, a + 1); while (a > 0 && inside(on[a - 1])) a--; while (b < on.length - 1 && inside(on[b + 1])) b++;
    const line = on.slice(a, b + 1), first = line[0], end = line[line.length - 1], long = Math.hypot(end[0] - first[0], end[1] - first[1]) || 1, along = [(end[0] - first[0]) / long, (end[1] - first[1]) / long], reach = 2 * (w + h);
    this.tear(p, [[first[0] - along[0] * reach, first[1] - along[1] * reach], ...line, [end[0] + along[0] * reach, end[1] + along[1] * reach]], [-along[1], along[0]], corner, mirrored);
  }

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

  take(name) {
    const p = this.panels[name]; if (!p?.mesh.visible || !p.middle || p.grow < 1) return null;
    const at = p.mesh.geometry.attributes.position, columns = at.count / 2, v = (i) => new THREE.Vector3().fromBufferAttribute(at, i), across = v(columns - 1).sub(v(0)), up = v(0).sub(v(columns));
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across.clone().normalize(), up.clone().normalize(), across.clone().cross(up).normalize()));
    p.grow = 0; p.back = Infinity; p.near = null; return { texture: p.texture, middle: p.middle.clone(), wide: across.length(), high: up.length(), turn, clear: p.mesh.material.opacity };
  }

  give(name, after) { const p = this.panels[name]; if (p?.grow === 0) p.back = after; }

  // across, high: parts of its size; out: metres
  point([degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], across, high, out = 0, [middle, facing] = [this.middle, this.facing]) {
    const angle = (degrees * Math.PI) / 180 + (across * w) / radius, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(facing);
    const place = new THREE.Vector3(Math.sin(angle) * (radius - out), up + high * h, Math.cos(angle) * (radius - out)).applyQuaternion(turn).add(middle);
    return { place, turn: turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle + (w < 0 ? Math.PI : 0))) };
  }

  shapes() {
    return Object.fromEntries(Object.entries(this.panels).filter(([name, p]) => p.mesh.visible).map(([name, { mesh, size }]) => {
      const v = mesh.geometry.attributes.position, columns = v.count / 2, at = (i) => new THREE.Vector3().fromBufferAttribute(v, i); let wide = 0;
      for (let i = 1; i < columns; i++) wide += at(i).distanceTo(at(i - 1));
      const ratio = wide / at(0).distanceTo(at(columns)) / (size[0] / size[1]); return [name, Math.max(ratio, 1 / ratio)];
    }));
  }

  hang(mesh, [degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], shake) {
    const p = mesh.geometry.attributes.position, columns = p.count / 2, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(this.facing), centre = (degrees * Math.PI) / 180, r = radius;
    let sum = null;
    for (let i = 0; i < p.count; i++) {
      const a = (((i % columns) / (columns - 1) - 0.5) * w) / r, along = r * Math.sin(a), inward = r * (1 - Math.cos(a));
      const at = new THREE.Vector3(Math.sin(centre) * (radius - inward) + Math.cos(centre) * along + shake, up + (i < columns ? 0.5 : -0.5) * h, Math.cos(centre) * (radius - inward) - Math.sin(centre) * along).applyQuaternion(turn).add(this.middle);
      p.setXYZ(i, at.x, at.y, at.z); sum = sum ? sum.add(at) : at.clone();
    }
    p.needsUpdate = true; return sum.multiplyScalar(1 / p.count);
  }

  read(p, pose) {
    const tip = ["right", "left"].filter((s) => pose[s]?.curl?.[0] < 0.1 && pose[s].curl[1] > 0.5).map((s) => position(this.body.bone(s + "IndexDistal"))).find((at) => at.distanceTo(p.middle) < 0.22), info = this.info;
    const row = tip ? Math.max(0, Math.min(1, ((0.5 - (tip.y - p.middle.y) / p.at[4]) * 470 - 62) / (27 * 15) + 0.065)) : undefined;
    if (row !== undefined && info.finger !== undefined && row < info.finger - 0.3) info.pages = (info.pages || 0) + 1;
    info.finger = row;
  }

  // same: for the checks. lines, drawing: the screen that has to show lines, or a drawing, for the motion
  recast(same, { lines, drawing } = {}) {
    this.cast = {}; const taken = new Set(), fits = (slot, name) => (slot === lines ? READ_DOWN.test(name) : slot !== drawing || !READ_DOWN.test(name));
    this.info.slide = same ? 0 : Math.floor(Math.random() * SLIDES.length);
    if (same && drawing) this.cast[drawing] = CAST[drawing].find((name) => fits(drawing, name));
    if (!same) for (const slot of Object.keys(CAST).sort(() => Math.random() - 0.5)) { const free = CAST[slot].filter((name) => !taken.has(name) && fits(slot, name)), pick = free[Math.floor(Math.random() * free.length)]; if (pick) { this.cast[slot] = pick; taken.add(pick); } }
    for (const p of Object.values(this.panels)) p.drawn = -1;
  }

  shows(name) { const other = this.cast?.[name], layout = this.layout === "wait" ? this.prior || "desk" : this.layout; return other && !AS_IS.test(layout) && !(other !== name && other in LAYOUTS[layout]) ? other : name; }

  paint(name, p, order, time, pose, eye, face) {
    // What is nearer is drawn later.
    p.mesh.renderOrder = 10 + Math.max(0, Math.min(1.9, 1 + p.middle.dot(eye))); p.mesh.material.depthTest = name !== "chip" || !face;
    const picture = p.picture || this.shows(name);
    // Drawing it anew was six times as slow.
    if (p.ruin) { if (time - p.drawn < 1 / 12 && time >= p.drawn) return; ruin(p.g, ...p.size, p.ruin); p.texture.needsUpdate = true; p.drawn = time; return; }
    if (time - p.drawn <= 1 / (RATE[picture] * (name.startsWith("crew") ? THEIR_RATE : 1)) && !(name === "waiting" && pose.done && this.info.progress < 1) && time >= p.drawn) return;
    const colours = name === "warning" && /^(danger|fled|burst)$/.test(this.layout) ? PALETTES.dive : p.red > time || (this.layout === "after" && this.info.danger > 0.3) ? PALETTES.alarm : this.colours;
    DRAW[picture](p.g, ...p.size, colours, time, this.info); p.texture.needsUpdate = true; p.drawn = time;
  }

  update(dt, time, pose, camera) {
    const on = !!pose.holo, close = pose.holo === "menu" || /^(mind|around)/.test(pose.holo), scheme = pose.alarm ? "alarm" : pose.holo === "call" ? "call" : pose.holo === "slide" ? "talk" : close ? "lens" : "work";
    if (on && /^(danger|burst)$/.test(pose.holo) && this.layout !== pose.holo) this.shock = 1;
    if (on && /^(danger|fled|burst)$/.test(pose.holo) && !/^(danger|fled|burst)$/.test(this.layout)) this.panic = time;
    this.ruined = on && pose.holo === "burst" ? (this.layout === "burst" ? this.ruined + dt : 0) : undefined; // seconds
    if (on && scheme !== this.scheme) {
      if (scheme === "alarm" || this.scheme === "alarm") { this.level = Math.min(this.level, 0.3); this.shock = 1; }
      this.scheme = scheme;
    }
    if (pose.holo === "menu" && (this.layout !== "menu" || (this.info.picked && !pose.pick))) this.info.plans = PLANS.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, i]) => i);
    if (pose.holo !== "wait") this.turned = !!pose.mirror;
    if (on && pose.holo === "wait" && this.layout !== "wait") this.side = pose.mirror ? -1 : 1;
    if (on && pose.holo === "wait" && this.layout !== "wait") LAYOUTS.wait = rest(this.prior = !KEPT.test(this.layout) && (AS_IS.test(this.layout) || /^mind/.test(this.layout)) ? "desk" : this.layout);
    if (on) this.layout = this.info.layout = pose.holo;
    if (/^(agents|crew)$/.test(this.layout)) this.sent = pose.send || 0;
    if (pose.call && pose.call !== this.info.phase) {
      this.info.phase = pose.call; this.info.since = time;
      if (pose.call === 1 || !this.info.name) Object.assign(this.info, this.callers[Math.floor(Math.random() * this.callers.length)]);
    } else if (!pose.call) this.info.phase = 0;
    const over = this.closing > 0 && this.layout === "wait" && pose.holo !== "wait";
    const waits = pose.holo === "wait"; if (!waits) this.waited = 0; else this.waited += dt;
    this.info.doneFor = over || (waits && pose.done) ? this.info.doneFor + dt : 0; this.closing = over || (waits && pose.close) ? this.closing + dt : 0;
    if (over) this.info.progress = 1; else if (!waits) this.info.progress = 0; else this.info.progress += ((pose.done ? 1.002 : 0.95 * (1 - Math.exp(-((this.waited + 1.4 * Math.sin(this.waited * 0.7)) * 2.2) / (pose.span || 40)))) - this.info.progress) * gain(dt, pose.done ? 11 : 1.2);
    this.info.progress = Math.max(0, Math.min(1, this.info.progress)); const gone = Math.min(1, this.closing / 0.25);
    if (pose.holo === "menu") { this.info.view = pose.view ?? 2;
      this.info.picked = pose.pick ? this.info.picked + dt : 0; }
    // Her heart: up in about two seconds, and down as soon as her copy is home.
    const scared = on && (/^(danger|fled)$/.test(pose.holo) || (pose.holo === "burst" && this.info.out)), heart = this.info.danger || 0;
    this.info.danger = scared ? heart + Math.min(0.5 * dt, (1 - heart) * gain(dt, 2.5)) : heart * (1 - gain(dt, 1.2));
    for (this.tick = Math.min(3, (this.tick || 0) + dt), this.info.trace ||= []; this.tick > 0.01; this.tick -= 0.01) { this.info.beat = (this.info.beat || 0) + (0.01 * (58 + 86 * this.info.danger)) / 60; this.info.trace.push(pulse(this.info.beat)); } this.info.trace.splice(0, this.info.trace.length - 300);
    this.shock *= Math.exp(-dt * 2.2);
    this.level += ((on ? 1 : 0) - this.level) * gain(dt, on ? 3.2 : 5);
    if (!on && this.level < 0.004) this.level = 0;
    if (pose.slide) {
      const tip = position(this.body.bone((pose.slide > 0 ? "right" : "left") + "IndexDistal")), round = (Math.atan2(tip.x, tip.z) * 180) / Math.PI;
      if (this.held !== pose.slide) { this.held = pose.slide; this.from = round - this.slide; }
      this.slide = round - this.from;
    } else { this.held = 0; this.slide -= this.slide * gain(dt, 3); }
    const calls = this.layout === "call", mind = /^mind/.test(this.layout), lens = calls || mind, bone = this.body.bone(lens ? "head" : "chest"), middle = position(bone);
    const faces = mind ? facing(bone) : new THREE.Quaternion(), viewer = calls ? (Math.atan2(camera.position.x, camera.position.z) * 180) / Math.PI : 0;
    const wait = waits || over;
    if (wait) {
      const goal = pose.front ? 0 : 1, step = dt / (goal ? 1.6 : 2.1); if (this.aside !== 1) this.behind = goal;
      if (this.behind === 0 || this.behind === 1) this.thrown = !!goal;
      if (waits) this.behind += Math.max(-step, Math.min(step, goal - this.behind));
    }
    const k = this.thrown ? 1 - (1 - this.behind) ** 3 : this.behind ** 3 * (this.behind * (this.behind * 6 - 15) + 10);
    if (wait) { middle.set(0, 1.2, -0.1 * k); faces.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (this.side || 1) * Math.PI * (1 - k) + Math.sin(time * 0.45) * 0.075 * k); }
    else if (/^around/.test(this.layout)) middle.set(0, 1.5, 0);
    else if (FAR.test(this.layout)) middle.set(0, 1.2, -1.22);
    else if (!lens) middle.set(middle.x * 0.5, 1.2 + (middle.y - 1.2) * 0.6, 0);
    const near = gain(dt, lens ? 9 : 5.5), aside = wait ? 1 : this.layout === "menu" ? 2 : FAR.test(this.layout) ? 3 : 0, fresh = !this.middle || this.level < 0.02 || aside !== this.aside || wait; this.aside = aside;
    this.middle = fresh ? middle : this.middle.lerp(middle, near); this.facing = fresh ? faces : this.facing.slerp(faces, near);
    const jumped = aside !== this.was && aside + this.was !== 1;
    if (jumped) this.level = Math.min(this.level, 0.3);
    const back = this.was === 1 && aside !== 1, dark = this.level <= 0.01;
    this.was = aside;
    const shown = this.shown = waits ? Math.min(1, this.waited / 0.25) * (1 - gone) : 1 - gone;
    const eye = camera.position.clone().setY(0).normalize(), face = new THREE.Vector3(0, 0, 1).applyQuaternion(facing(this.body.bone("head"))).dot(eye) > 0.3;
    const layout = LAYOUTS[this.layout], names = Object.keys(layout);
    // Open only while the copy is clear of them, or its head goes through.
    this.arrived = pose.ghosts ? [0, 1, 2, 3].map((i) => (pose.ghosts[i] ? (this.arrived?.[i] || 0) + dt : 0)) : null;
    const leaves = pose.ghost && this.layout !== "fled" && this.copy?.z > -0.32, returns = pose.ghost && pose.ghost.at[2] > -0.3;
    for (const [name, p] of Object.entries(this.panels)) {
      const theirs = name.startsWith("crew") ? name.slice(4) : ""; // of a small copy
      const itsOwn = FAR.test(this.layout) ? !BEFORE[this.layout]?.includes(name) : BEHIND[this.layout]?.includes(name), agent = name.startsWith("agent") && +name[5];
      const there = theirs ? (this.arrived?.[CREW[theirs]] > ARRIVES ? THEIRS[theirs] : null) : (itsOwn && (leaves || (returns && (this.layout === "team" || /^(code|net)$/.test(name))))) || agent > this.sent ? null : layout[name]; if (there) p.place = there; else if (name.startsWith("option") || (dark && !theirs)) p.fade = 0;
      p.fade = (p.fade || 0) + ((there ? 1 : 0) - (p.fade || 0)) * gain(dt, returns && itsOwn ? 20 : 7);
      const place = there || (p.fade > 0.03 ? p.place : null), order = theirs ? CREW[theirs] : Math.max(0, names.indexOf(name)), its = !!theirs || BEHIND[this.layout]?.includes(name);
      if (p.pieces) this.drift(dt, p);
      if (p.grow < 1 && (p.back -= dt) <= 0) p.grow = Math.min(1, p.grow + dt * 2.4);
      p.mesh.visible = (!!theirs || this.level > 0.01) && !!place && p.grow !== 0;
      if (!p.mesh.visible) { p.at = null; p.clear = p.picture = p.tuned = undefined; p.red = p.nextRed = p.nextTear = p.mend = undefined; continue; }
      const [degrees, up, radius, w, h, ...tilt] = place, own = calls ? 0 : order, float = lens ? [Math.sin(time * 0.6 + own * 2) * 2.2, Math.sin(time * 0.83 + own * 1.7) * 0.007] : [0, Math.sin(time * 0.9 + order) * 0.006];
      const shape = p.size[0] / p.size[1], tall = w > 0 ? Math.min(w / shape, h * 1.15) : h, broad = w > 0 ? tall * shape : w;
      const goal = [((theirs ? pose.flipped ?? pose.mirror : pose.mirror) ? -degrees : degrees) + float[0], up + float[1], radius, broad, tall, ...tilt], ease = gain(dt, 5.5);
      const open = (there && !theirs ? Math.max(0, Math.min(1, this.level * 1.7 - order * Math.min(0.16, 0.7 / names.length))) : 1) * (p.grow ?? 1), flicker = open < 0.98 ? 0.55 + 0.45 * Math.sin(time * 60 + order) : 0.96 + 0.04 * Math.sin(time * 23 + order * 2);
      let clear = 1;
      if (name.startsWith("option")) { const seen = +name.slice(6) === this.info.view; if (this.info.picked && !seen) clear = 0; if (seen) { goal[3] *= 1.1; goal[4] *= 1.1; } }
      if (wait) goal[0] = ((name === "waiting" ? this.side < 0 : this.turned) ? -degrees : degrees) + float[0];
      if (back && p.at) { p.at[0] += (this.side || 1) * 180 * (1 - k); p.at[0] -= 360 * Math.round((p.at[0] - goal[0]) / 360); }
      if (wait && there) p.at = [goal[0], up, radius * (1 + 0.3 * Math.sin(Math.PI * k)), broad, tall, ...tilt];
      if (agent && !p.at && its) this.info.agents[agent] = time;
      if (theirs.startsWith("agent") && !p.at) this.info.agents[+theirs[5]] = time;
      if (agent && !p.at && !wait && !its) { // it leaves the hand that sends it
        const side = goal[0] < 0 ? "right" : "left", hand = position(this.body.bone(side + "MiddleProximal") || this.body.bone(side + "Hand")).sub(this.middle);
        p.at = [(Math.atan2(hand.x, hand.z) * 180) / Math.PI, hand.y, Math.hypot(hand.x, hand.z), broad * 0.25, tall * 0.25, ...tilt]; this.info.agents[agent] = time; p.round = true;
      }
      // To her other side it goes out where it is and comes on there, never through her. Back from behind her it comes round.
      const far = !!p.at && Math.abs(goal[0] - p.at[0]) > 45; if (wait || back) p.round = true; else if (!far) p.round = false;
      const across = far && !!there && !p.round, next = there ? theirs || this.shows(name) : p.picture;
      if (across) clear = 0;
      p.clear = p.at && p.clear !== undefined ? p.clear + (clear - p.clear) * gain(dt, 16) : clear;
      if (across && p.clear < 0.05) p.at = goal;
      p.at = !p.at ? goal : across ? p.at : p.at.map((v, k) => v + (goal[k] - v) * ease);
      // Another picture comes on with a flicker.
      if (p.picture !== next) { p.tuned = p.picture ? 0 : 1; p.picture = next; }
      p.tuned = Math.min(1, (p.tuned ?? 1) + dt * 4);
      let shake = this.shock > 0.02 ? Math.sin(time * 71 + order * 2) * 0.012 * this.shock : 0, torn = 1;
      const worse = /^(danger|fled|burst)$/.test(this.layout) ? Math.min(1, (time - (this.panic ?? time)) / 7) : 0;
      if (FAR.test(this.layout) && there && !theirs && !BEFORE[this.layout]?.includes(name) && (name !== "warning" || worse > 0.35)) {
        const calm = this.layout === "dive", often = calm ? 3 : 1 / (1 + 14 * worse * worse + 1.5);
        if (!calm && p.alarmed !== this.panic) { p.alarmed = this.panic; p.nextTear = p.nextRed = undefined; }
        if (calm) { if (p.mend === undefined) p.red = p.mend = Math.random() < 0.5 ? time + 1.5 + Math.random() * 5.5 : 0; }
        else if (time > (p.nextRed ??= time + Math.random() * 3.5)) { p.red = worse > 0.45 ? time + 99 : time + 1.4 + Math.random() * 2.2 + 5 * worse; p.nextRed = p.red + (2 + Math.random() * 7) * often; }
        if (time > (p.nextTear ??= time + Math.random() * (calm ? 9 : 1.2))) { p.tear = time + 0.1 + Math.random() * (0.22 + 0.3 * worse); p.nextTear = p.tear + (0.8 + Math.random() * 4) * often; }
        if (p.tear > time) { shake += (Math.random() - 0.5) * (0.07 + 0.1 * worse); torn = 0.35 * (1 - worse) + Math.random() * 0.65; }
        if (this.layout === "burst") { p.red = time + 9; p.ruin = Math.min(1, (this.ruined || 0) / 1.3); shake += (Math.random() - 0.5) * (0.03 + 0.14 * p.ruin); torn = (Math.random() < 0.15 + 0.6 * p.ruin ? 0.15 + 0.5 * Math.random() : 1) * (1 - THREE.MathUtils.smoothstep(p.ruin, 0.6, 1)); if (p.ruin >= 1) p.gone = true; }
        else p.ruin = p.gone = undefined;
      } else { p.red = p.nextRed = p.nextTear = p.mend = undefined; if (there) p.ruin = p.gone = undefined; }
      if (p.gone) torn = 0;
      const hers = [this.middle, this.facing]; if (its) [this.middle, this.facing] = [new THREE.Vector3(0, 1.2, theirs ? 0.8 : -1.22), new THREE.Quaternion()]; // the small copies stand in a ring round a point before her, the big one before a far wall
      if (BEFORE[this.layout]?.includes(name)) [this.middle, this.facing] = [new THREE.Vector3(0, 1.2, 0), new THREE.Quaternion()];
      if (there) p.frame = [this.middle.clone(), this.facing.clone()]; else if (p.frame) [this.middle, this.facing] = p.frame;
      const seen = theirs || (wait && name !== "waiting") ? 1 : shown, big = there ? 0.75 + 0.25 * seen : 1;
      p.middle = this.hang(p.mesh, [p.at[0] + viewer + (its ? 0 : this.slide), p.at[1], p.at[2], p.at[3] * big * (0.5 + 0.5 * open), p.at[4] * big * (0.5 + 0.5 * open), ...tilt], shake);
      [this.middle, this.facing] = hers;
      p.mesh.material.opacity = Math.min(1, open * 1.2) * flicker * 0.92 * (there ? seen : 1) * p.clear * (0.4 + 0.6 * p.tuned) * p.fade * torn;
      if (name === "doc" && there) this.read(p, pose);
      if (there || p.ruin) this.paint(name, p, order, time, pose, eye, face);
      this.blade = this.blades?.find((blade) => blade.lash); if (this.blade && open > 0.6) this.strike(p, camera); else p.near = null;
    }
  }
}
