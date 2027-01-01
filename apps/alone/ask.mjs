// For LucyAvatarLive, through install.sh: the models of all apps, or words from the one chosen, as JSON.
// Usage: node ask.mjs models opencode=/path/to/opencode claude=/path/to/claude
//        echo '{ "app": "claude", "model": { "providerID": "", "id": "haiku" }, "variant": "", "prompt": "hi" }' | node ask.mjs words claude=/path/to/claude
// Without a prompt it writes a line as Lucy would say it.
import { readFileSync } from "node:fs";
import prompts from "./prompts.js";
import { ways } from "./ways.mjs";

const SAMPLE = prompts.spokenPrompt("The login works again: the session ended an hour too soon. All 14 tests pass. It is not deployed yet, so please try it on staging first.", "why do I get logged out").prompt;

const CLAUDE = ["haiku", "sonnet", "opus", "fable"]; // from the smallest; the rest stays as it comes
const rank = (one) => CLAUDE.findIndex((name) => one.id.includes(name));
function inOrder(list) {
  const providers = [...new Set(list.map((one) => one.providerID))], place = (one) => providers.indexOf(one.providerID);
  return [...list].sort((a, b) => place(a) - place(b) || rank(a) - rank(b));
}

const [what, ...commands] = process.argv.slice(2), them = ways(commands);
if (what === "models") {
  const lists = await Promise.all(them.map(async ({ app, name, models }) => inOrder(await models()).map((one) => ({ ...one, app, appName: name }))));
  console.log(JSON.stringify(lists.flat()));
} else {
  const { app, prompt = SAMPLE, ...pick } = JSON.parse(readFileSync(0, "utf8")), way = them.find((one) => one.app === app);
  const { text, error } = way ? await way.words(prompt, { ...pick, only: true }) : { text: "", error: "The app of this model has no plugin any more" };
  console.log(JSON.stringify(text.trim() ? { text } : { text: "", error }));
}
