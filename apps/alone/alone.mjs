// Lucy with no app around her: all talk is private, and the command of an app she is a plugin of answers.
// Started by LucyAvatarLive through install.sh --alone, and ends with its input.
// Usage: node alone.mjs opencode=/path/to/opencode claude=/path/to/claude   one or both, best first
import path from "node:path";
import { fileURLToPath } from "node:url";
import common from "./lucy.js";
import { start } from "./program.mjs";
import { ways } from "./ways.mjs";

const them = ways(process.argv.slice(2));

const lucy = common.lucy({
  folder: path.dirname(fileURLToPath(import.meta.url)),
  name: "", // no app
  alone: true,
  hide: "Open LucyAvatarLive\nto show Lucy again",
  call: "I'm not in any session right now. Type /lucy-avatar-toggle to attach me to one.",
  family: them[0].app,
  icons: [],
  called: {},
  spawn: start,
  run: (work) => void Promise.resolve().then(work).catch((err) => console.error("Lucy Avatar", err)),
  fail: () => {}, // her window shows it
  glance: () => {},
  position: () => ({ x: -1e5, y: -1e5 }), // off every screen: she looks for a place herself
  active: async () => undefined,
  jobs: async () => null,
  session: async () => null,
  title: () => "",
  messages: async () => [],
  own: async () => null,
  words: async (prompt, at, pick) => {
    const errors = [];
    for (const way of pick.model ? them.filter((one) => one.app === pick.app) : them) {
      const got = await way.words(prompt, { ...pick, only: !!pick.model });
      if (got.text.trim()) return got;
      errors.push(got.error);
    }
    return { text: "", error: errors.join("\n") };
  },
  box: () => false,
  type: () => {},
  forget: () => {},
  merges: () => false,
  known: () => new Set(),
  send: () => {},
});

process.stdin.resume().on("end", () => {
  lucy.end();
  process.exit(0);
});
lucy.begin();
