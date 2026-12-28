// Screens that hang in the air around her: large ones for work, small ones near her eyes while she thinks or takes a call.
import * as THREE from "three";
import { Turntable } from "./menu.js";
import { PALETTES } from "./palettes.js";
import { PLANS } from "./plans.js";

const BYTES = ["1C", "BD", "55", "E9", "7A", "FF"];
const LOG = ["ssh deck@night.city", "trace route 7/12", "decrypt block 0x3F", "patch daemon.icepick", "mount /net/sub-07", "read 4096 bytes", "sync shard 12", "hash ok 9d1c", "spawn worker x8", "verify checksum", "push buffer", "handshake ok", "scan ports 22-443", "compile module"];

const DOC = ["# icepick", "", "A small daemon that opens", "locked shards and closes", "them again without a trace.", "", "## Install", "", "$ curl -sL get.icepick.sh", "$ make && make install", "", "## Usage", "", "icepick scan --subnet 07", "icepick breach --quiet", "icepick clean --all", "", "## Notes", "", "- never run it twice", "- keep the deck cool", "- burn the logs", ""];
const PATCH = ["fn breach(&mut self) {", "  let key = ice.next()?;", "  self.trace.pause();", "  if key.is_hot() {", "    retry(3).await?;", "  }", "  shard.unlock(key)", "}", "", "impl Drop for Daemon {", "  fn drop(&mut self) {", "    self.logs.burn();", "  }", "}"];
const CODE = ["use deck::{Ice, Port};", "", "async fn main() {", "  let deck = Deck::open()", "    .await.unwrap();", "  for port in scan(7) {", "    if port.is_open() {", "      deck.jack(port);", "    }", "  }", "  deck.sync().await;", "  println!(\"done\");", "}", ""];
const FOUND = [["arasaka subnet map", "nc://wiki/arasaka/net"], ["icebreaker cheatsheet", "git.night.city/ice"], ["trace timing, explained", "blog.bartmoss.io/42"], ["daemon patterns in rust", "docs.netwatch.dev/d"], ["port 7 always answers", "forum.afterlife.bar/7"]];
const ERRORS = ["ERR exit status 1", "ICE detected", "connection reset", "access denied", "trace 87%", "daemon killed", "rollback shard 12", "ERR checksum", "re-routing...", "patching hole"];
const THOUGHTS = ["parse intent", "recall ctx", "weigh paths", "check facts", "plan steps", "hmm...", "what if...", "trace cause"];

const TILT = -0.2; // the near ends of what hangs behind her are higher, as seen from below

// The screens hang on a circle around her: [degrees to the viewer's right, up from her chest, radius, width, height].
const LAYOUTS = {
  desk: { matrix: [-37, 0.25, 0.37, 0.27, 0.3], log: [41, 0.18, 0.37, 0.2, 0.24], strip: [0, 0.53, 0.33, 0.3, 0.075], glyphs: [82, 0.34, 0.37, 0.07, 0.26] },
  wall: { matrix: [-37, 0.24, 0.39, 0.27, 0.28], log: [37, 0.24, 0.39, 0.25, 0.28], strip: [0, 0.53, 0.33, 0.3, 0.08], glyphs: [-86, 0.3, 0.38, 0.07, 0.26] },
  small: { matrix: [0, 0.1, 0.36, 0.13, 0.155], log: [58, 0.32, 0.36, 0.12, 0.14], strip: [-54, 0.36, 0.36, 0.15, 0.04], glyphs: [86, 0.2, 0.36, 0.05, 0.18] },
  wide: { matrix: [0, 0.2, 0.39, 0.5, 0.36], log: [68, 0.34, 0.39, 0.2, 0.24], strip: [0, -0.05, 0.39, 0.34, 0.08], glyphs: [-74, 0.3, 0.39, 0.07, 0.26] },
  orbit: { matrix: [43, 0.2, 0.38, 0.25, 0.24], log: [-62, 0.33, 0.38, 0.22, 0.24], strip: [0, 0.53, 0.33, 0.28, 0.07], glyphs: [94, 0.36, 0.38, 0.07, 0.26] },
  breach: { matrix: [-28, 0.27, 0.39, 0.29, 0.33], log: [48, 0.35, 0.38, 0.21, 0.18], strip: [31, 0.07, 0.39, 0.27, 0.064], glyphs: [-80, 0.36, 0.38, 0.07, 0.28] },
  // Close to her eyes, turning with her head. Up is counted from the head bone.
  mind: { term: [47, 0.085, 0.215, 0.2, 0.137], status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09], chip: [17, 0.122, 0.17, 0.08, 0.027] },
  mindLeft: { status: [-49, 0.14, 0.21, 0.14, 0.048], memo: [-60, 0.03, 0.21, 0.11, 0.09] }, // leaves the other side free for her hand
  // A call wraps around her: a curved card and a wave on the viewer's side, and two rings that turn. After the five usual numbers: tilt.
  call: { ring: [0, -0.135, 0.28, 1.759, 0.046, 0.1, -0.09], halo: [0, -0.215, 0.245, 1.539, 0.02, 0.05, 0.13], call: [30, 0.105, 0.37, 0.36, 0.129], voice: [-42, 0.1, 0.36, 0.24, 0.086] },
  // One layout for each kind of work.
  read: { doc: [-33, 0.17, 0.39, 0.31, 0.42], log: [50, 0.3, 0.39, 0.2, 0.24], strip: [47, 0.08, 0.39, 0.24, 0.062], glyphs: [88, 0.34, 0.37, 0.07, 0.26] },
  edit: { diff: [-46, 0.24, 0.39, 0.29, 0.32], doc: [48, 0.24, 0.39, 0.22, 0.3], strip: [0, 0.53, 0.33, 0.28, 0.07] },
  web: { tabs: [-48, 0.24, 0.39, 0.27, 0.27], log: [50, 0.26, 0.39, 0.22, 0.26], strip: [0, 0.53, 0.33, 0.28, 0.07] },
  agents: { matrix: [0, -0.02, 0.4, 0.2, 0.2], strip: [0, 0.53, 0.33, 0.28, 0.07] },
  // Deep in the net: two places to work at, one on each side of her body. Bent around a point far behind her.
  dive: { matrix: [13.5, 0.12, 1.1, 0.16, 0.19], strip: [9.5, -0.15, 1.1, 0.18, 0.048], doc: [-13.5, 0.14, 1.1, 0.14, 0.194], log: [-9.5, -0.15, 1.1, 0.15, 0.11] },
  // Her double works behind her, and she goes on in front.
  // What she shows while she explains.
  slide: { slide: [-42, 0.2, 0.42, 0.31, 0.207] },
  team: { strip: [0, -0.15, 1.6, 0.3, 0.075], matrix: [13.5, 0.12, 1.1, 0.16, 0.19], doc: [-13.5, 0.14, 1.1, 0.14, 0.194] },
  denied: { warning: [0, 0.0, 0.42, 0.3, 0.122] },
  // The same deep in the net, and something has found her: a warning hangs over her head.
  danger: { matrix: [13.5, 0.12, 1.1, 0.16, 0.19], strip: [9.5, -0.15, 1.1, 0.18, 0.048], doc: [-13.5, 0.14, 1.1, 0.14, 0.194], log: [-9.5, -0.15, 1.1, 0.15, 0.11], warning: [0, 0.6, 1.1, 0.36, 0.146] },
  alarm: { warning: [0, -0.05, 0.42, 0.34, 0.15], matrix: [-44, 0.27, 0.39, 0.27, 0.3], log: [44, 0.27, 0.39, 0.24, 0.3], strip: [0, 0.53, 0.33, 0.3, 0.08], glyphs: [88, 0.34, 0.38, 0.07, 0.26] },
};

// The work she waits for hangs around her back and stays there whatever she does: the window with the progress bar, a wing
// on each side that comes forward, and a faint grid farther away. A negative width: seen from inside of the circle.
LAYOUTS.wait = { grid: [180, 0.47, 0.6, -0.66, 0.33, TILT], waiting: [180, 0.46, 0.5, -0.46, 0.267, TILT], code: [224, 0.46, 0.48, -0.19, 0.244, TILT], tail: [136, 0.46, 0.48, -0.19, 0.244, TILT] };
// Nothing of hers reaches further to the side than this, in metres. A screen that would is moved round to her front.
const SIDE = 0.355;
const FAR = /^(dive|danger|team)$/; // these are bent around a point far behind her
for (const layout of [...Object.entries(LAYOUTS)].filter(([name]) => !/^(call|wait)$/.test(name) && !FAR.test(name)).map(([, l]) => l)) for (const place of Object.values(layout)) {
  const [degrees, , r, w] = place, half = (w / 2 / r) * (180 / Math.PI), most = r > SIDE ? (Math.asin(SIDE / r) * 180) / Math.PI : 90;
  if (Math.abs(degrees) + half > most && Math.abs(degrees) < 180 - most) place[0] = Math.sign(degrees) * Math.max(0, most - Math.min(half, most));
}
// The plans stand on a turntable around her, see menu.js; only their size is given here.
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
    g.textAlign = "left"; g.font = "800 72px Menlo, monospace"; const [word, line] = { denied: ["DENIED", "NOT YOUR DECK // LOG OUT"], danger: ["WARNING", "BLACK ICE // PULL OUT"] }[info.layout] || ["ERROR", "ICE DETECTED // RETRY"]; g.fillText(word, 160, 88);
    g.font = "600 25px Menlo, monospace"; g.fillStyle = c.soft; g.fillText(line, 162, 140);
  },
  glyphs(g, w, h, c, time) {
    g.clearRect(0, 0, w, h);
    g.font = "700 22px Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let x = 0; x < 3; x++) for (let y = 0; y < 18; y++) {
      const fall = (time * (5 + x * 1.7) + x * 7) % 26, gap = (fall - y + 26) % 26;
      g.globalAlpha = Math.max(0, 0.95 - gap * 0.085); g.fillStyle = gap < 1 ? "#ffffff" : c.main;
      g.fillText("01<>[]#/ACF79"[(x * 5 + y * 3 + Math.floor(time * 4 + y)) % 13], w * (x + 0.5) / 3, (y + 0.5) * h / 18);
    }
  },
  // A small amber terminal in which her thoughts are typed out.
  term(g, w, h, c, time) {
    pane(g, w, h, c); g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(0, 0, w, 34);
    g.fillStyle = c.deep; for (let i = 0; i < 3; i++) g.fillRect(12 + i * 24, 11, 13, 13);
    g.font = "700 22px Menlo, monospace"; g.textAlign = "right"; g.fillText("~/mind", w - 12, 18);
    g.font = "700 32px Menlo, monospace"; g.textAlign = "left";
    const pace = 1.1, first = Math.floor(time * pace), typed = (time * pace) % 1;
    for (let i = 0; i < 4; i++) {
      const line = THOUGHTS[(first + i) % THOUGHTS.length], last = i === 3;
      g.globalAlpha = last ? 1 : 0.5 + i * 0.13; g.fillStyle = last ? c.hot : c.soft;
      g.fillText("> " + (last ? line.slice(0, Math.floor(typed * 1.5 * line.length)) + (Math.sin(time * 12) > 0 ? "\u2588" : "") : line), 14, 62 + i * 41);
    }
  },
  status(g, w, h, c, time) {
    pane(g, w, h, c); const part = 0.5 + 0.45 * Math.sin(time * 0.7);
    g.globalAlpha = 1; g.fillStyle = c.hot; g.font = "700 30px Menlo, monospace"; g.textAlign = "left"; g.fillText("CTX " + Math.round(part * 100) + "%", 14, 30);
    for (let i = 0; i < 12; i++) { g.globalAlpha = i / 12 < part ? 1 : 0.25; g.fillStyle = c.main; g.fillRect(14 + i * 24, 56, 18, 26); }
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
  // Rings around her that carry the name of the caller.
  ring(g, w, h, c, time, info) {
    g.clearRect(0, 0, w, h); g.textBaseline = "middle"; g.globalAlpha = 0.62; g.fillStyle = c.deep; g.fillRect(0, 0, w, h);
    g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
    const text = (info.phase === 1 ? "INCOMING CALL" : info.phase === 3 ? "CALL ENDED" : "CONNECTED") + "  " + info.name.toUpperCase(), times = 4;
    g.font = "800 24px Menlo, monospace"; g.textAlign = "left";
    for (let i = 0; i < times; i++) {
      const x = (i * w) / times;
      g.fillStyle = c.main; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 8 + k * 13, 11); g.lineTo(x + 18 + k * 13, h / 2); g.lineTo(x + 8 + k * 13, h - 11); g.closePath(); g.fill(); }
      g.fillStyle = c.hot; g.fillText(text, x + 56, h / 2 + 1, w / times - 66);
    }
  },
  halo(g, w, h, c) {
    g.clearRect(0, 0, w, h); g.fillStyle = c.main; g.globalAlpha = 0.9; g.fillRect(0, h / 2 - 1.5, w, 3);
    for (let i = 0; i < 72; i++) { g.globalAlpha = i % 6 ? 0.55 : 1; g.fillRect((i * w) / 72, i % 6 ? 6 : 0, i % 6 ? 3 : 7, i % 6 ? h - 12 : h); }
  },
  voice(g, w, h, c, time, info) {
    pane(g, w, h, c); g.globalAlpha = 1; g.fillStyle = c.main; g.font = "800 24px Menlo, monospace"; g.textAlign = "left"; g.fillText(info.phase === 2 ? "VOICE LINK" : info.phase === 3 ? "OFFLINE" : "SIGNAL", 16, 26);
    for (let i = 0; i < 27; i++) { const v = info.phase === 2 ? 0.12 + 0.88 * Math.abs(Math.sin(time * 8 + i * 0.7) * Math.sin(time * 2.1 + i * 0.35)) : info.phase === 1 ? (Math.floor(time * 14) % 27 >= i ? 0.6 : 0.1) : 0.06; g.fillStyle = c.hot; g.fillRect(16 + i * 13, h / 2 + 16 - 40 * v, 8, 80 * v); }
  },
  // Who is calling; the viewer can read this one.
  call(g, w, h, c, time, info) {
    pane(g, w, h, c); const ringing = info.phase === 1, over = info.phase === 3, blink = !ringing || Math.sin(time * 9) > -0.2;
    g.globalAlpha = 1; g.fillStyle = c.main; g.fillRect(0, 0, 10, h);
    const size = h - 40;
    if (info.picture?.complete && info.picture.naturalWidth) {
      g.globalAlpha = over ? 0.45 : 1; g.drawImage(info.picture, 24, 20, size, size);
      g.globalAlpha = 0.16; g.fillStyle = c.deep; for (let y = 20 + ((time * 12) % 6); y < h - 20; y += 6) g.fillRect(24, y, size, 2);
    } else {
      g.globalAlpha = 0.35; g.fillRect(24, 20, size, size); g.globalAlpha = 1; g.fillStyle = c.hot;
      g.beginPath(); g.arc(104, 82, 32, 0, 7); g.fill(); g.beginPath(); g.ellipse(104, h - 20, 58, 50, 0, Math.PI, 0); g.fill();
    }
    g.globalAlpha = 1; g.strokeStyle = c.main; g.lineWidth = 4; g.strokeRect(24, 20, size, size);
    const seconds = Math.max(0, Math.floor(time - info.since));
    g.globalAlpha = blink ? 1 : 0.35; g.fillStyle = c.main; g.font = "800 30px Menlo, monospace"; g.textAlign = "left";
    g.fillText(ringing ? "INCOMING CALL" : over ? "CALL ENDED" : "CALL 0" + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"), 204, 44);
    g.globalAlpha = 1; g.fillStyle = "#ffffff"; g.font = "700 46px 'Avenir Next', sans-serif"; g.fillText(info.name, 202, 98, w - 244);
    for (let i = 0; i < 24; i++) { const v = over ? 0.06 : ringing ? 0.12 : 0.15 + 0.85 * Math.abs(Math.sin(time * 7 + i * 1.3) * Math.sin(time * 2.3 + i * 0.4)); g.fillStyle = c.soft; g.fillRect(204 + i * 14, h - 40 - 18 * v, 8, 36 * v); }
  },
};

Object.assign(DRAW, {
  // A page that is read line by line.
  doc(g, w, h, c, time) {
    frame(g, w, h, c, "README.md", time); const page = Math.floor(time / 3.4), at = ((time / 3.4) % 1) * 15;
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
DRAW.grid = (g, w, h, c, time) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = c.main; g.lineWidth = 2;
  for (let x = 0; x <= 24; x++) { const edge = Math.abs(x / 12 - 1); g.globalAlpha = 0.28 * (1 - edge * 0.75); g.beginPath(); g.moveTo((x * w) / 24, 0); g.lineTo((x * w) / 24, h); g.stroke(); }
  for (let y = 0; y <= 8; y++) { g.globalAlpha = 0.24; g.beginPath(); g.moveTo(0, (y * h) / 8); g.lineTo(w, (y * h) / 8); g.stroke(); }
  for (let i = 0; i < 14; i++) { const on = Math.sin(time * 1.3 + i * 2.7); if (on < 0) continue; g.globalAlpha = 0.3 * on; g.fillRect((((i * 7) % 24) * w) / 24, (((i * 5) % 8) * h) / 8, w / 24, h / 8); }
};
// A slide for the viewer: bars that grow, a line over them and some points.
DRAW.slide = (g, w, h, c, time) => {
  glass(g, w, h, c, "overview"); const step = Math.floor(time / 4) % 3;
  for (let i = 0; i < 6; i++) { const tall = (0.3 + 0.65 * Math.abs(Math.sin(i * 1.7 + step * 2.1))) * Math.min(1, ((time % 4) - i * 0.12) * 1.8) * 150; if (tall <= 0) continue; g.globalAlpha = i === step * 2 ? 1 : 0.65; g.fillStyle = i === step * 2 ? c.hot : c.main; g.fillRect(34 + i * 42, h - 34 - tall, 28, tall); }
  g.globalAlpha = 1; g.strokeStyle = c.hot; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(48 + i * 42, h - 60 - 105 * Math.abs(Math.sin(i * 0.9 + step))); g.stroke();
  g.font = "700 22px Menlo, monospace"; g.textAlign = "left"; ["what", "why", "how", "next"].forEach((word, i) => { const on = i === step; g.globalAlpha = on ? 1 : 0.55; g.fillStyle = on ? c.hot : c.soft; g.fillText((on ? "> " : "- ") + word, 330, 92 + i * 48); });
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
const SIZES = { matrix: [420, 500], log: [320, 420], strip: [480, 128], glyphs: [108, 420], warning: [480, 196], term: [340, 232], status: [312, 106], memo: [226, 186], chip: [288, 96], call: [560, 200], ring: [1536, 40], halo: [1100, 18], voice: [384, 138], doc: [340, 470], diff: [380, 450], tabs: [380, 366], ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, [190, 240]])), slide: [510, 340], waiting: [690, 400], code: [274, 352], tail: [274, 352], grid: [720, 360] };
const RATE = { matrix: 9, log: 12, strip: 15, glyphs: 12, warning: 20, term: 12, status: 8, memo: 6, chip: 15, call: 15, ring: 4, halo: 1, voice: 15, doc: 12, diff: 8, tabs: 10, ...Object.fromEntries(OPTIONS.map((n) => ["option" + n, 24])), slide: 24, waiting: 10, code: 5, tail: 5, grid: 8 }; // pictures a second

const ROUND = /^(ring|halo)$/;

export class Screens {
  constructor(scene, body) {
    this.body = body; this.level = 0; this.scheme = "work"; this.layout = "desk"; this.slide = 0; this.waited = 0; this.shown = 0; this.table = new Turntable(scene); this.behind = 1; this.closing = 0; this.shock = 0; this.panels = {}; this.info = { plans: [0, 1, 2, 3, 4], view: -1, picked: 0, doneFor: 0, progress: 0, phase: 0, since: 0, name: "", picture: null };
    this.callers = body.character.callers.map(({ name, picture }) => ({ name, picture: picture ? Object.assign(new Image(), { src: picture }) : null }));
    for (const name in DRAW) {
      const c = document.createElement("canvas"), texture = new THREE.CanvasTexture(c); [c.width, c.height] = SIZES[name];
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      const readable = /^(warning|call|voice|ring|halo|option.|slide|waiting|code|tail|grid)$/.test(name), shape = new THREE.PlaneGeometry(1, 1, ROUND.test(name) ? 72 : 14, 1);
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
      const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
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
  point([degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], across, high, out = 0) {
    const angle = (degrees * Math.PI) / 180 + (across * w) / radius, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(this.facing);
    const place = new THREE.Vector3(Math.sin(angle) * (radius - out), up + high * h, Math.cos(angle) * (radius - out)).applyQuaternion(turn).add(this.middle);
    return { place, turn: turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle + (w < 0 ? Math.PI : 0))) };
  }

  // For checking: how much each screen in sight is drawn out against its picture; 1 is not at all.
  shapes() {
    return Object.fromEntries(Object.entries(this.panels).filter(([name, p]) => p.mesh.visible && !ROUND.test(name)).map(([name, { mesh, size }]) => {
      const v = mesh.geometry.attributes.position, columns = v.count / 2, at = (i) => new THREE.Vector3().fromBufferAttribute(v, i); let wide = 0;
      for (let i = 1; i < columns; i++) wide += at(i).distanceTo(at(i - 1));
      const ratio = wide / at(0).distanceTo(at(columns)) / (size[0] / size[1]); return [name, Math.max(ratio, 1 / ratio)];
    }));
  }

  // Bends a screen around the line through this.middle.
  hang(mesh, [degrees, up, radius, w, h, tiltX = 0, tiltZ = 0], shake) {
    const p = mesh.geometry.attributes.position, columns = p.count / 2, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ)).premultiply(this.facing), centre = (degrees * Math.PI) / 180;
    let sum = null;
    for (let i = 0; i < p.count; i++) {
      const angle = centre + (((i % columns) / (columns - 1) - 0.5) * w) / radius;
      const at = new THREE.Vector3(Math.sin(angle) * radius + shake, up + (i < columns ? 0.5 : -0.5) * h, Math.cos(angle) * radius).applyQuaternion(turn).add(this.middle);
      p.setXYZ(i, at.x, at.y, at.z); sum = sum ? sum.add(at) : at.clone();
    }
    p.needsUpdate = true; return sum.multiplyScalar(1 / p.count); // its middle
  }

  // Draws a screen again when it is time to.
  paint(name, p, order, time, pose, eye, face) {
    // What is nearer to the viewer is drawn later. The chip hangs right before her eye and must not sink into her hair, but it does not show through her head.
    p.mesh.renderOrder = name === "grid" ? 5 : 10 + Math.max(0, Math.min(1.9, 1 + p.middle.dot(eye))); p.mesh.material.depthTest = name !== "chip" || !face;
    if (time - p.drawn <= 1 / RATE[name] && !(name === "waiting" && pose.done) && time >= p.drawn) return;
    const colours = name === "warning" && this.layout === "danger" ? PALETTES.dive : this.colours; // her screens keep their colour: only the warning is red
    DRAW[name](p.g, ...p.size, colours, time, this.info); p.texture.needsUpdate = true; p.drawn = time;
  }

  // A plan goes round on the table. The one she has touched leaves it: it comes to her front, and then goes with the hand that takes it.
  plan(p, n, pose, w, h, dt) {
    const seen = n === this.info.view, picked = this.info.picked, free = seen && picked > 0.5, soft = 1 - Math.exp(-dt * 6), [x, y, z, yaw, size] = this.table.place(n);
    if (!p.at) { p.big = 0.4; p.clear = 0; p.last = [x, y, z, yaw]; }
    const hand = typeof pose.pick === "string" && this.body.bone(pose.pick + "MiddleProximal")?.getWorldPosition(new THREE.Vector3());
    if (free) { const goal = hand ? [hand.x, hand.y, hand.z + 0.02, 0] : [x * 1.05, y + 0.03, z + 0.03, yaw * 0.4]; p.last = p.last.map((v, k) => v + (goal[k] - v) * (hand ? 1 - Math.exp(-dt * 10) : soft)); } else p.last = [x, y, z, yaw];
    p.big += ((hand && seen ? 0.17 : free ? 1.4 : size * (seen ? 1.14 : 1)) - p.big) * soft; p.clear += ((picked && !seen ? 0 : 1) - p.clear) * soft;
    p.at = [...p.last, w * p.big, h * p.big];
    const shape = p.mesh.geometry.attributes.position, columns = shape.count / 2;
    for (let i = 0; i < shape.count; i++) { const { place } = this.card(p.at, (i % columns) / (columns - 1) - 0.5, i < columns ? 0.5 : -0.5); shape.setXYZ(i, place.x, place.y, place.z); }
    shape.needsUpdate = true; p.middle = new THREE.Vector3(...p.at);
  }

  update(dt, time, pose, camera) {
    const on = !!pose.holo, close = pose.holo === "menu" || /^mind/.test(pose.holo) || pose.holo === "call", scheme = pose.alarm ? "alarm" : close ? "lens" : "work";
    if (on && pose.holo === "danger" && this.layout !== "danger") this.shock = 1;
    if (on && scheme !== this.scheme) {
      if (scheme === "alarm" || this.scheme === "alarm") { this.level = Math.min(this.level, 0.3); this.shock = 1; } // they drop out and come back in the other colour
      this.scheme = scheme;
    }
    if (pose.holo === "menu" && (this.layout !== "menu" || (this.info.picked && !pose.pick))) this.info.plans = PLANS.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, i]) => i); // another menu each time
    if (on) this.layout = this.info.layout = pose.holo;
    if (pose.call && pose.call !== this.info.phase) {
      this.info.phase = pose.call; this.info.since = time;
      if (pose.call === 1 || !this.info.name) Object.assign(this.info, this.callers[Math.floor(Math.random() * this.callers.length)]);
    } else if (!pose.call) this.info.phase = 0;
    // How far the wait seems to be: quick at first, then slower and slower.
    const over = this.closing > 0 && this.layout === "wait" && pose.holo !== "wait"; // the full bar is gone and stays so until its screen is off
    const waits = pose.holo === "wait"; if (!waits) this.waited = 0; else this.waited += dt;
    this.info.doneFor = over || (waits && pose.done) ? this.info.doneFor + dt : 0; this.closing = over || (waits && pose.close) ? this.closing + dt : 0;
    if (over) this.info.progress = 1; else if (!waits) this.info.progress = 0; else this.info.progress += ((pose.done ? 1.002 : 0.95 * (1 - Math.exp(-((this.waited + 1.4 * Math.sin(this.waited * 0.7)) * 2.2) / (pose.span || 40)))) - this.info.progress) * (1 - Math.exp(-dt * (pose.done ? 11 : 1.2)));
    this.info.progress = Math.max(0, Math.min(1, this.info.progress)); const gone = Math.min(1, this.closing / 0.25);
    if (pose.holo === "menu") { this.info.view = pose.view ?? 2; // without one the table could not tell where to stand, and its plans were gone
      this.info.picked = pose.pick ? this.info.picked + dt : 0; }
    this.shock *= Math.exp(-dt * 2.2);
    this.level += ((on ? 1 : 0) - this.level) * (1 - Math.exp(-dt * (on ? 3.2 : 5)));
    if (!on && this.level < 0.004) this.level = 0;
    this.slide += ((pose.slide || 0) * 26 - this.slide) * (1 - Math.exp(-dt * 5));
    const calls = this.layout === "call", mind = /^mind/.test(this.layout), lens = calls || mind, bone = this.body.bone(lens ? "head" : "chest"), middle = bone.getWorldPosition(new THREE.Vector3());
    const facing = mind ? bone.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(), viewer = calls ? (Math.atan2(camera.position.x, camera.position.z) * 180) / Math.PI : 0;
    // It hangs before her or behind her, and swings round by the viewer's left. She reads it from inside of the circle.
    const wait = waits || over;
    if (wait) {
      const goal = pose.front ? 0 : 1, step = dt / 1.6; if (this.aside !== 1) this.behind = goal;
      if (waits) this.behind += Math.max(-step, Math.min(step, goal - this.behind));
    }
    const k = this.behind ** 3 * (this.behind * (this.behind * 6 - 15) + 10); // gathers speed and slows down again without a jerk
    if (wait) { middle.set(0, 1.2 - 0.3 * (1 - k), 0.12 - 0.24 * (1 - k)); facing.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * (1 - k) + Math.sin(time * 0.45) * 0.075 * k); }
    else if (FAR.test(this.layout)) middle.set(0, 1.2, -1.22); // they hang behind her, between her and her copy
    else if (!lens) middle.set(middle.x * 0.5, 1.2 + (middle.y - 1.2) * 0.6, 0);
    // From thinking to work the small screens grow into the large ones.
    const near = 1 - Math.exp(-dt * (lens ? 9 : 5.5)), aside = wait ? 1 : this.layout === "menu" ? 2 : FAR.test(this.layout) ? 3 : 0, fresh = !this.middle || this.level < 0.02 || aside !== this.aside || wait; this.aside = aside;
    this.middle = fresh ? middle : this.middle.lerp(middle, near); this.facing = fresh ? facing : this.facing.slerp(facing, near);
    if (aside !== this.was) { this.level = Math.min(this.level, 0.3); this.was = aside; } // new screens open instead of being there at once
    const shown = this.shown = waits ? Math.min(1, this.waited / 0.25) * (1 - gone) : 1 - gone, size = 0.75 + 0.25 * shown; // the terminal window opens and closes
    this.table.update(dt, this.layout === "menu" && this.level > 0.02, this.info.view, this.colours.main, this.info.picked ? 0 : this.level);
    const eye = camera.position.clone().setY(0).normalize(), face = new THREE.Vector3(0, 0, 1).applyQuaternion(this.body.bone("head").getWorldQuaternion(new THREE.Quaternion())).dot(eye) > 0.3; // the viewer is on the side of her face
    const layout = LAYOUTS[this.layout], names = Object.keys(layout);
    for (const [name, p] of Object.entries(this.panels)) {
      const place = layout[name], order = names.indexOf(name);
      if (p.pieces) this.drift(dt, p);
      if (p.grow < 1 && (p.back -= dt) <= 0) p.grow = Math.min(1, p.grow + dt * 2.4); // a screen that was cut or taken away opens anew
      p.mesh.visible = this.level > 0.01 && !!place && p.grow !== 0;
      if (!p.mesh.visible) { p.at = null; p.clear = undefined; continue; }
      const [degrees, up, radius, w, h, ...tilt] = place, round = ROUND.test(name), float = lens && !round ? [Math.sin(time * 0.6 + order * 2) * 2.2, Math.sin(time * 0.83 + order * 1.7) * 0.007] : [0, Math.sin(time * 0.9 + order) * 0.006];
      const shape = p.size[0] / p.size[1], tall = w > 0 && !round ? Math.min(w / shape, h * 1.15) : h, broad = w > 0 && !round ? tall * shape : w; // writing is never drawn out: a screen keeps the shape of its picture
      const goal = [degrees + float[0] + this.slide * (name === "glyphs" ? 0.4 : 1), up + float[1], radius, broad, tall, ...tilt], ease = 1 - Math.exp(-dt * 5.5);
      const open = Math.max(0, Math.min(1, this.level * 1.7 - order * Math.min(0.16, 0.7 / names.length))) * (p.grow ?? 1), flicker = open < 0.98 ? 0.55 + 0.45 * Math.sin(time * 60 + order) : 0.96 + 0.04 * Math.sin(time * 23 + order * 2);
      if (name.startsWith("option")) { this.plan(p, +name.slice(6), pose, w, h, dt); p.mesh.material.opacity = Math.min(1, open * 1.2) * flicker * 0.94 * p.clear; this.paint(name, p, order, time, pose, eye, face); continue; }
      let clear = 1;
      if (wait) { const size = 0.84 + 0.16 * k; p.at = [degrees, up, radius * (0.88 + 0.12 * k) * (1 - 0.42 * Math.sin(Math.PI * k)), w * size, h * size, ...tilt]; if (name === "grid") p.clear = clear = k; }
      p.clear = p.at && p.clear !== undefined ? p.clear + (clear - p.clear) * ease : clear;
      p.at = p.at ? p.at.map((v, k) => v + (goal[k] - v) * ease) : goal;
      const shake = this.shock > 0.02 ? Math.sin(time * 71 + order * 2) * 0.012 * this.shock : 0;
      if (round) { const wide = 0.55 + 0.45 * open; p.middle = this.hang(p.mesh, [time * ({ ring: 24, halo: -40 })[name], p.at[1], p.at[2] * wide, p.at[3] * wide, p.at[4], ...tilt], 0); }
      else p.middle = this.hang(p.mesh, [p.at[0] + viewer, p.at[1], p.at[2], p.at[3] * size * (0.5 + 0.5 * open), p.at[4] * size * (0.5 + 0.5 * open), ...tilt], shake);
      p.mesh.material.opacity = Math.min(1, open * 1.2) * flicker * 0.92 * shown * p.clear;
      this.paint(name, p, order, time, pose, eye, face);
      if (this.blade?.lash && !round && open > 0.6) this.strike(p, camera); else p.near = null;
    }
  }
}
