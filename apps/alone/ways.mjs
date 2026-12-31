// How the command of an app lists its models and answers a prompt.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import os from "node:os";
import events from "./events.js";
import { MODELS } from "./models.mjs";

const TAKES = 120000; // ms

// The line that tells what is wrong. Claude Code writes it to its output and its warnings elsewhere.
const why = ({ out, wrong, late }) => (late ? "no answer in time" : (out.trim() || wrong.trim()).split("\n").at(-1).slice(0, 300) || "it ended without a word");

const run = (command, args, input = "", takes = TAKES, env = {}) => new Promise((resolve) => {
  let out = "", wrong = "";
  const program = spawn(command, args, { cwd: os.tmpdir(), env: { ...process.env, CLAUDE_CODE_MAX_RETRIES: "2", ...env }, timeout: takes, killSignal: "SIGKILL" });
  program.stdout.setEncoding("utf8").on("data", (text) => (out += text));
  program.stderr.setEncoding("utf8").on("data", (text) => (wrong += text));
  program.stdin.on("error", () => {});
  program.on("error", (err) => resolve({ out: "", wrong: err.code === "ENOENT" ? `${command} is no longer there` : err.message, good: false })).on("close", (code, signal) => resolve({ out, wrong, good: code === 0, late: signal === "SIGKILL" }));
  program.stdin.end(input);
});

// A server of her own, for while OpenCode is not open. It ends with its input, so also when she is killed. The one of `opencode service` would stay for good.
const ownServer = async (command) => {
  const key = { OPENCODE_PASSWORD: randomUUID() };
  const program = spawn(command, ["serve", "--stdio", "--port", "0"], { cwd: os.tmpdir(), env: { ...process.env, ...key }, stdio: ["pipe", "pipe", "ignore"] });
  program.stdin.on("error", () => {});
  const url = await new Promise((resolve) => {
    program.on("error", () => resolve("")).on("close", () => resolve(""));
    program.stdout.setEncoding("utf8").once("data", (text) => { try { resolve(JSON.parse(text).url); } catch { resolve(""); } });
  });
  return { key, at: url ? ["--server", url] : [], good: !!url, end: () => program.stdin.end() };
};

const opencode = (command) => {
  const asked = async (args, own) => {
    const done = await run(command, ["api", ...(own ? own.at : []), ...args], "", TAKES, own?.key);
    try {
      const got = JSON.parse(done.out);
      return { data: got.data, error: `OpenCode: ${got.message || "no answer"}` };
    } catch { return { error: `OpenCode: ${why(done)}` }; }
  };
  const withServer = async (work) => {
    if (!/stopped/.test((await run(command, ["service", "status"], "", 10000)).out)) return work((args) => asked(args));
    const own = await ownServer(command);
    try {
      if (!own.good) return await work(async () => ({ error: "OpenCode: its server did not start" }));
      for (let i = 0; i < 50 && !(await asked(["GET", "/api/model"], own)).data?.length; i++) await new Promise((resolve) => setTimeout(resolve, 200)); // it answers before it has read its models
      return await work((args) => asked(args, own));
    } finally { own.end(); }
  };
  const list = async (ask) => (await ask(["GET", "/api/model"])).data || [];
  return {
    models: () => withServer(async (ask) => {
      const [all, { data: providers = [] }] = await Promise.all([list(ask), ask(["GET", "/api/provider"])]);
      return all.map((m) => ({ id: m.id, providerID: m.providerID, name: m.name || m.id, provider: providers.find((p) => p.id === m.providerID)?.name || m.providerID, variants: (m.variants || []).map((v) => v.id).join(",") }));
    }),
    words: (prompt, pick) => withServer((ask) => {
      const on = (model) => ({ model, list: () => list(ask), ask: async (use) => {
        const { data, error } = await ask(["POST", "/api/experimental/generate/text", "-d", JSON.stringify({ prompt, ...(use ? { model: use } : {}) })]);
        return { text: data?.text || "", error, asleep: /not found/i.test(error || "") };
      } });
      if (pick.model && pick.only) return events.firstWords([on(pick.model)], null, pick.variant).then((got) => ({ ...got, error: got.error === "No answer" ? `OpenCode: ${pick.model.id} is not there` : got.error }));
      return events.firstWords((pick.model ? [pick.model, null] : [null]).map(on), null, pick.variant);
    }),
  };
};

const claude = (command) => ({
  models: async () => MODELS,
  words: async (prompt, pick) => {
    const model = MODELS.find((one) => pick.model && !pick.model.providerID && one.id === pick.model.id) || (pick.only && pick.model);
    const done = await run(command, ["-p", "--tools", "", "--safe-mode", "--no-session-persistence", "--system-prompt", "Do what the message asks, and output only that.", "--effort", (model && pick.variant) || "low", ...(model ? ["--model", model.id] : [])], prompt);
    return { text: done.good ? done.out.trim() : "", error: `Claude: ${why(done)}` };
  },
});

// commands: ["opencode=/path/to/opencode", "claude=/path/to/claude"], one or both. pick: { model, variant }, or {} for the usual one; only: no other answers in its place
export const ways = (commands) => commands.map((one) => {
  const app = one.slice(0, one.indexOf("="));
  return { app, name: { opencode: "OpenCode", claude: "Claude" }[app], ...{ opencode, claude }[app](one.slice(app.length + 1)) };
});
