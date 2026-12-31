// Lucy beside Claude Code, for lucy.js: started by hooks/register.js, one for each session.
// Usage: node beside.mjs SURFACE   SURFACE is where Claude Code is drawn: terminal or desktop
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import common from "./lucy.js";
import boxes from "./box.js";
import { MODELS } from "./models.mjs";
import { start, terminal, TERMINAL } from "./program.mjs";

const LOGO = { paths: [["m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z", "#D97757"]] }; // Simple Icons (CC0)
const desktop = process.argv[2] === "desktop";
// Written by install.sh: the CLI and the Mac app read the same folder, and she may be wanted in only one.
const SURFACES = path.join(path.dirname(fileURLToPath(import.meta.url)), "surfaces");
const wanted = () => { try { return fs.readFileSync(SURFACES, "utf8").split("\n").includes(desktop ? "desktop" : "terminal"); } catch { return true; } };
if (!wanted()) process.exit(0);
let now = { id: "", folder: "" };
let running = false;
let asks = false; // a question of Claude Code covers the box
let text = ""; // in the box

const tell = (message) => process.stdout.write(JSON.stringify(message) + "\n");
const waiting = new Map(); // id -> [resolve, reject]
const LATE = 130000; // ms; a model may take two minutes
let asked = 0;
const ask = (message) => new Promise((resolve, reject) => {
  const id = ++asked;
  waiting.set(id, [resolve, reject]);
  setTimeout(() => { if (waiting.delete(id)) reject(new Error("Claude Code: no answer in time")); }, LATE);
  tell({ ...message, id });
});

// The name given by /rename or by Claude Code itself; else that of the folder. No call of a mod tells it.
const sessions = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), "sessions");
function title(at) {
  if (at && away && at.id === away.id) return away.name;
  try {
    const { sessionId, name, nameSource } = JSON.parse(fs.readFileSync(path.join(sessions, `${process.ppid}.json`), "utf8"));
    if (sessionId === now.id && name && nameSource !== "derived") return name;
  } catch {} // not written yet, or just now
  return path.basename(now.folder);
}

// ---- The session on screen in the Mac app --------------------------------------
// A session that is not running has no mod in it to tell. The app writes each change into its log, a form of its own:
// without it she only goes to a session once something is sent in it.
const LOG = path.join(os.homedir(), "Library/Logs/Claude/main.log");
const RECORDS = path.join(os.homedir(), "Library/Application Support/Claude/claude-code-sessions");
let read = 0; // bytes of the log
let mine; // the app's id of this session
let focused; // the app's id of the session; null: a new one
let away = null; // { id, name } of the session on screen, if it is not running
let paused = false; // Talk, while away

function readLog() {
  const { size } = fs.statSync(LOG);
  if (size === read) return;
  const from = Math.max(size < read ? 0 : read, size - 1e6), piece = Buffer.alloc(size - from), file = fs.openSync(LOG);
  fs.readSync(file, piece, 0, piece.length, from);
  fs.closeSync(file);
  const whole = piece.lastIndexOf(10) + 1;
  read = from + whole;
  const last = [...piece.toString("utf8", 0, whole).matchAll(/setFocusedSession: sessionId=(\S+)/g)].at(-1);
  if (last) focused = last[1] === "null" ? null : last[1];
}

function record(id) {
  try {
    return JSON.parse(fs.readFileSync(path.join(RECORDS, fs.readdirSync(RECORDS, { recursive: true }).find((file) => file.endsWith(`${id}.json`))), "utf8"));
  } catch { return {}; } // one of the terminal, or not written yet
}

function runs(id) {
  return !!id && fs.readdirSync(sessions).some((file) => {
    try {
      const one = JSON.parse(fs.readFileSync(path.join(sessions, file), "utf8"));
      return one.sessionId === id && process.kill(one.pid || parseInt(file), 0);
    } catch { return false; }
  });
}

let settled; // what follow() has done last
function follow() {
  try { readLog(); } catch { return; }
  if (focused === undefined || !now.id || settled === `${focused} ${now.id}`) return;
  const { cliSessionId, title: name } = focused ? record(focused) : { title: "New session" };
  if (cliSessionId === now.id) mine = focused;
  if (mine !== undefined && focused === mine) {
    away = null;
    lucy.goTo(now.id);
    lucy.toFront();
    if (paused && lucy.isHere()) lucy.toggleTalk(now.id);
    paused = false;
  } else if (!cliSessionId && /^local_(?!cli_)/.test(focused)) {
    return; // it is about to run
  } else if (!runs(cliSessionId)) {
    if (lucy.talksTo(now.id)) {
      lucy.toggleTalk(now.id);
      paused = true;
    }
    away = { id: focused || "none", name: name || "Claude" };
    lucy.goTo(away.id);
  } // else the mod in it tells
  settled = `${focused} ${now.id}`;
}

const model = async () => ({ providerID: "", id: await ask({ do: "model" }) });

const box = boxes.talkBox({
  open: () => !asks && !away,
  composing: () => false,
  read: () => text,
  write: (to) => { tell({ do: "fill", text: (text = to) }); },
  // A mod cannot send what the box shows only the name of.
  press: () => !named() && (tell({ do: "submit", text }), true),
  more: named,
  talks: (at) => lucy.talksAt(at),
  byHand: (early) => lucy.sentByHand(early),
  gone: () => lucy.outOfBox(),
  sent: () => {},
  direct: (at, said, back) => back(),
});
function named() { return /\[(Image|Pasted text|\.\.\.Truncated text) #\d+/.test(text); }

const lucy = common.lucy({
  folder: path.dirname(fileURLToPath(import.meta.url)),
  name: desktop ? "Claude" : terminal(),
  called: desktop ? { english: "Claude", korean: "클로드", japanese: "クロード" } : { english: "Claude Code CLI", korean: "클로드 코드 CLI", japanese: "クロードコードのCLI" },
  hide: "Type /lucy-avatar-toggle\nto show Lucy again",
  family: "claude",
  oneWindow: desktop,
  icons: desktop ? [LOGO] : [LOGO, TERMINAL],
  spawn: start,
  run: (work) => void Promise.resolve().then(work).catch((err) => console.error("Lucy Avatar", err)),
  fail: (wrong) => tell({ do: "fail", text: wrong }),
  glance: () => {},
  position: () => ({ x: -1e5, y: -1e5 }), // off every screen: she looks for a place herself
  active: async (at) => at.id === now.id && running,
  jobs: async (at) => at.id !== now.id ? [] : ask({ do: "agents" }).then((list) => list.map((id) => ({ id, agent: true })).concat([...jobs].map((id) => ({ id })))),
  session: async (at) => ({ title: title(at), model: await model() }),
  title,
  messages: async (at, most) => at.id !== now.id ? [] : ask({ do: "messages", most }).then((list) => list.reverse()),
  own: model,
  words: (prompt, at, pick) => {
    const own = !pick.model || !MODELS.some((one) => one.id === pick.model.id);
    return ask({ do: "words", prompt, ...(own ? {} : { model: pick.model.id, effort: pick.variant }) });
  },
  box: () => !asks && !away,
  type: box.type,
  forget: box.forget,
  merges: () => running,
  known: () => new Set(),
  send: box.send,
});

// ---- What happens in Claude Code ---------------------------------------------
const jobs = new Set();
const hears = {
  session: ({ id, folder }) => {
    now = { id, folder };
    lucy.goTo(id);
    lucy.renamed(); // its name is written a moment later
  },
  toggle: () => lucy.toggle(),
  entered: () => lucy.toFront(),
  box: (told) => { text = told.text; },
  state: ({ status }) => { asks = status === "waiting"; },
  sent: ({ mine }) => {
    text = "";
    lucy.toFront();
    lucy.moveOn(now.id);
    if (!mine) box.submitted();
  },
  turn: () => { running = true; lucy.turnBegins(now.id); },
  thinking: () => { lucy.works(now.id, "thinking"); lucy.goesOn(now.id); },
  writing: ({ id }) => { lucy.works(now.id, "coding", "write"); lucy.goesOn(now.id, id); },
  wrote: ({ id, text }) => { lucy.writes(now.id, id, text); lucy.wrote(now.id, id); },
  tool: ({ name }) => { lucy.works(now.id, "coding", lucy.kindOf(name)); lucy.goesOn(now.id); },
  "tool over": () => { lucy.works(now.id); lucy.goesOn(now.id); },
  wrong: () => lucy.wentWrong(now.id),
  "step over": ({ id, why }) => lucy.stepEnds(now.id, id, why === "tool_use" ? "tool-calls" : why === "end_turn" || why === "stop_sequence" ? "stop" : ""),
  "turn over": ({ why }) => {
    running = false;
    if (why === "error") lucy.wentWrong(now.id);
    lucy.turnEnds(now.id, why === "answer");
  },
  job: ({ id }) => { jobs.add(id); lucy.jobBegins(id, now.id); },
  "job over": ({ text }) => { for (const id of jobs) if (text.includes(id)) { jobs.delete(id); lucy.jobEnds(id); } },
};

createInterface({ input: process.stdin }).on("line", (line) => {
  const told = JSON.parse(line);
  if (told.answer) {
    const [resolve, reject] = waiting.get(told.answer) || [];
    waiting.delete(told.answer);
    if (told.error) reject?.(new Error(told.error));
    else resolve?.(told.value);
  } else hears[told.on]?.(told);
}).on("close", () => {
  lucy.end();
  process.exit(0);
});
lucy.begin();
if (desktop) setInterval(follow, 300);
fs.watchFile(SURFACES, { interval: 2000 }, (file, was) => {
  if (wanted() && (file.mtimeMs || !was.mtimeMs)) return; // it goes with the whole folder, when she is removed from Claude
  lucy.end();
  process.exit(0);
});
