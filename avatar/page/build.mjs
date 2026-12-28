// Builds the page. Usage: node build.mjs OUT [MODELS]
// Each folder in ../../characters is a character: its settings, its .vrm and its pictures. One without a model is left out.
// MODELS: a folder to take the models and pictures from instead, <name>/<name>.vrm, as for one that is being tried out.
import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), characters = join(here, "../../characters"), [out, models = characters] = process.argv.slice(2);
mkdirSync(join(out, "characters"), { recursive: true });
await build({ entryPoints: [join(here, "src/main.js")], bundle: true, minify: !process.env.DEBUG, format: "iife", target: "safari16", loader: { ".webp": "dataurl" }, outfile: join(out, "app.js") });
for (const id of readdirSync(characters)) {
  const settings = join(characters, id, "character.json"), model = join(models, id, id + ".vrm");
  if (!existsSync(settings)) continue;
  if (!existsSync(model)) { console.log(`no model for ${id}: ${model}`); continue; }
  const character = { id, ...JSON.parse(readFileSync(settings)), model: readFileSync(model).toString("base64") };
  for (const caller of character.callers || []) { // pictures lie next to the model; without one the card shows a shape
    const file = caller.picture && join(models, id, caller.picture);
    caller.picture = file && existsSync(file) ? `data:image/${file.endsWith(".png") ? "png" : "jpeg"};base64,` + readFileSync(file).toString("base64") : undefined;
  }
  writeFileSync(join(out, "characters", id + ".js"), `window.CHARACTER=${JSON.stringify(character)};`);
  console.log(`built ${id}`);
}
writeFileSync(join(out, "chat.html"), readFileSync(join(here, "chat.html")));
// Last: the window reloads the page when this file changes. The scripts get a new address each time, or WebKit would run the old ones from its cache.
writeFileSync(join(out, "index.html"), readFileSync(join(here, "index.html"), "utf8").replaceAll("VERSION", Date.now().toString(36)));
