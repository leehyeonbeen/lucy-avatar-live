// Lucy in the OpenCode CLI, for lucy.js. install.sh joins this and what it needs into one tui.js, the only file the CLI loads.
import { Plugin } from "@opencode/plugin/tui";
import { lucy as beside, DRAFT } from "../common/lucy.js";
import { talkBox } from "../common/box.js";
import { start, terminal, TERMINAL } from "../common/program.mjs";
import { LOGO, hears, asMessages, asJobs, firstWords } from "../opencode/events.js";

const LOOK = 250; // ms

const reason = (err) => String((err && err.message) || err);

function setup(context) {
  if (process.platform !== "darwin") return;
  const { client, data, ui, keymap, renderer } = context;
  let onScreen = null;
  let delivery = "";
  let last = ""; // the session that last got a message
  let editor = null;

  const fail = (message) => ui.toast.show({ title: "Lucy Avatar error", message, variant: "error" });
  const run = (work) => void Promise.resolve().then(work).catch((err) => console.warn("Lucy Avatar", err));

  // ---- The server ------------------------------------------------------------
  const session = async (at) => data.session.get(at.id) || client.session.get({ sessionID: at.id }).catch(() => null);
  const title = (at) => data.session.get(at.id)?.title || "";
  const messages = async (at, most) => client.message.list({ sessionID: at.id, limit: most, order: "desc" }).then(({ data }) => asMessages(data), () => []);
  const active = (at) => client.session.active().then((all) => !!all[at.id], () => undefined);
  const jobs = (at) => client.experimental.job.list({ sessionID: at.id, status: "running" }).then(asJobs, () => null);

  function chosen() {
    const model = ui.model.current();
    return model ? { id: model.modelID, providerID: model.providerID } : null;
  }

  async function known() {
    if (!data.location.model.list()) await data.location.model.sync();
    return data.location.model.list() || [];
  }

  async function words(prompt, at, pick) {
    const info = "model" in at ? at : at.id && at.id !== DRAFT ? await session(at) : null;
    const own = (info && info.model) || chosen();
    const on = (model) => ({ model, list: known, ask: async (use) => {
      try {
        const { text } = await client.experimental.generate.text({ prompt, ...(use ? { model: use } : {}) }, { signal: AbortSignal.timeout(120000) });
        return { text, error: "No answer" };
      } catch (err) { return { text: "", error: reason(err), asleep: /not found/i.test(reason(err)) }; }
    } });
    return firstWords((pick.model ? [pick.model, own] : [own]).map(on), own, pick.variant);
  }

  // ---- The box ---------------------------------------------------------------
  // Dialogs have boxes too, but not in this mode.
  const free = () => keymap.mode.current() === "base";
  function prompt() {
    if (free() && renderer.currentFocusedEditor) editor = renderer.currentFocusedEditor;
    return editor && !editor.isDestroyed ? editor : null;
  }

  const box = talkBox({
    open: () => !!prompt(),
    composing: () => false, // the terminal does that
    read: () => prompt().plainText,
    // setText() drops what was pasted, of which the box only shows a name: what is there stays.
    write: (text) => {
      const at = prompt(), now = at.plainText;
      let same = 0;
      while (same < now.length && now[same] === text[same]) same++;
      at.gotoBufferEnd(); // with something selected, this only lets go of it
      at.gotoBufferEnd();
      if (same) {
        for (let tries = now.length; at.plainText.length > same && tries > 0; tries--) at.deleteCharBackward();
        at.insertText(text.slice(at.plainText.length));
      } else {
        at.setText(text);
        at.gotoBufferEnd();
      }
    },
    press: () => {
      if (!free()) return false;
      keymap.dispatch("prompt.submit");
      return true;
    },
    more: () => false,
    talks: (at) => lucy.talksAt(at),
    byHand: (early) => lucy.sentByHand(early),
    gone: () => lucy.outOfBox(),
    sent: () => {}, // it goes there by itself
    direct: (at, text, back) => {
      if (at.id === DRAFT) return back();
      lucy.type("");
      client.session.prompt({ sessionID: at.id, text, ...(delivery ? { delivery } : {}) }).catch((err) => back({ error: reason(err) }));
    },
  });

  const lucy = beside({
    folder: import.meta.dirname,
    name: terminal(),
    called: { english: "OpenCode CLI", korean: "오픈코드 CLI", japanese: "オープンコードのCLI" },
    hide: "Type /lucy-avatar-toggle\nto show Lucy again",
    family: "opencode",
    icons: [LOGO, TERMINAL],
    spawn: start,
    glance: () => {},
    position: () => ({ x: -1e5, y: -1e5 }), // off every screen: she looks for a place herself
    box: () => !!prompt(),
    forget: box.forget,
    merges: () => delivery !== "queue",
    known: () => new Set(data.session.list().map((s) => s.id)),
    fail, run, active, jobs, session, title, messages, own: chosen, words, type: box.type, send: box.send,
  });

  // ---- What the sessions do --------------------------------------------------
  const takes = [];
  hears(lucy, (name, take) => takes.push([name, take]));
  const deaf = data.listen(({ details: { type, data: told } }) => {
    if (type === "session.inbox.enqueued" && told.item.type === "user") {
      last = told.sessionID;
      delivery = told.item.delivery || delivery;
      if (last === onScreen) lucy.toFront();
      // Others send to sessions too; what was sent from here is no longer in the box.
      if (box.hers(told.item.payload.text) || ((last === onScreen || !onScreen) && prompt() && !prompt().plainText.trim())) box.submitted();
    }
    for (const [name, take] of takes) if (name === type || (name.endsWith(".") && type.startsWith(name))) take(told, type);
  });

  function look() {
    const route = ui.router.current(), id = route.type === "session" ? route.sessionID : null;
    if (route.type === "plugin" || id === onScreen) return;
    onScreen = id;
    lucy.goTo(id);
    if (id && id === last) lucy.toFront();
  }

  keymap.layer(() => ({
    mode: "global",
    commands: [
      { id: "lucy.avatar", title: "Lucy Avatar: Toggle avatar", group: "Lucy Avatar", palette: true, slash: { name: "lucy-avatar-toggle" }, run: () => lucy.toggle() },
    ],
  }));

  const entered = () => lucy.toFront();

  lucy.begin();
  look();
  renderer.on("focus", entered);
  const looking = setInterval(look, LOOK);
  return () => {
    clearInterval(looking);
    renderer.off("focus", entered);
    deaf();
    lucy.end();
  };
}

export default Plugin.define({ id: "lucy-avatar", setup });
