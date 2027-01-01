// Lucy in OpenCode Desktop: its events, its server, and its box, for lucy.js.
const plugin = require("@opencode/plugin");
const { lucy: beside, DRAFT } = require("./lucy.js");
const { talkBox, plain } = require("./box.js");
const { LOGO, hears, asMessages, asJobs, firstWords } = require("./events.js");

const GENERATE = "/api/experimental/generate/text";

module.exports = plugin.defineWindow((ctx) => {
  const Process = ctx.GetService("Process");
  const Server = ctx.GetService("Server");
  const Toast = ctx.GetService("Toast");
  const Composer = ctx.GetService("Composer");
  const Windows = ctx.GetService("Windows");
  const Sessions = ctx.GetService("Sessions");
  const Commands = ctx.GetService("Commands");
  const Tabs = ctx.GetService("Tabs");
  const Timeline = ctx.GetService("Timeline");
  let onScreen = null;
  let onServer;

  const target = (server) => (server ? { server } : undefined);
  const fail = (description) => Toast.Show({ title: "Lucy Avatar error", description });
  const part = (res) => res.ok && res.json && (res.json.data || res.json);

  // ---- The server ------------------------------------------------------------
  function drafted() {
    try {
      const m = Composer.Model();
      return m ? { id: m.modelId, providerID: m.providerId } : null;
    } catch { return null; }
  }

  async function modelsAt(to, where) {
    const list = part(await Server.RequestAsync("GET", to + "/api/model", null, where));
    return Array.isArray(list) ? list : [];
  }

  const session = async (at) => part(await Server.RequestAsync("GET", `/api/session/${at.id}`, null, target(at.server)));

  const title = (at) => { try { return Sessions.Get(at.id, at.server)?.title || ""; } catch { return ""; } };

  async function words(prompt, at, pick) {
    const info = "model" in at ? at : at.id && at.id !== DRAFT && (await session(at));
    const own = (info && info.model) || drafted(), where = target(at.server);
    const on = (to, model) => ({ model, list: () => modelsAt(to, where), ask: async (use) => {
      const res = await Server.RequestAsync("POST", to + GENERATE, { prompt, ...(use ? { model: use } : {}) }, { ...where, timeout: 120 }), out = part(res);
      return { text: (out && out.text) || "", error: res.error || `The server answered ${res.status}`, asleep: res.status === 404 };
    } });
    return firstWords(pick.model ? [on("", pick.model), on("local:", pick.model)] : [on("", own)], own, pick.variant);
  }

  async function messages(at, most) {
    const list = part(await Server.RequestAsync("GET", `/api/session/${at.id}/message?limit=${most}&order=desc`, null, target(at.server))) || [];
    return asMessages(list);
  }

  async function active(at) {
    const all = part(await Server.RequestAsync("GET", "/api/session/active", null, target(at.server)));
    return all ? !!all[at.id] : undefined;
  }

  async function jobs(at) {
    const res = await Server.RequestAsync("GET", `/api/experimental/job?sessionID=${at.id}&status=running`, null, target(at.server)), list = res.ok && res.json && res.json.data;
    return Array.isArray(list) ? asJobs(list) : null;
  }

  // ---- The box ---------------------------------------------------------------
  // "steer" or "queue", known only while a session is at work.
  let followUp = "";
  function follow() {
    let now = "";
    try { now = Composer.Delivery(); } catch {}
    if (now === "steer" || now === "queue") followUp = now;
    return followUp;
  }

  // OpenCode stays where it is when a message has to wait for its turn (2.7.0, `if queue` in session/inbox/send.rs).
  // One message past the last is the end, which it then follows.
  function toEnd() {
    const id = onScreen;
    setTimeout(() => {
      if (!id || id !== onScreen) return;
      try {
        const last = Timeline.Turns(id).filter((turn) => turn.role === "user").pop();
        if (last && Timeline.ScrollToMessage(id, last.messageId)) Commands.Run("message.next");
      } catch {}
    }, 600); // its own way down is over by then
  }

  let putAt = 0, putIn = "";
  const box = talkBox({
    open: () => Composer.Active(),
    composing: () => Composer.Composing(),
    read: () => Composer.Text(),
    caret: () => { try { return Composer.Selection().stop; } catch { return null; } },
    write: (text, caret) => {
      Composer.SetText(text);
      if (caret != null && caret < text.length) try { Composer.SetSelection(caret, caret); } catch {}
      putAt = Date.now();
      putIn = onScreen || DRAFT;
    },
    press: Commands && (() => Commands.Run("prompt.submit") === true),
    more: () => { try { return !Composer.Text() && !Composer.IsEmpty(); } catch { return false; } },
    talks: (at) => lucy.talksAt(at),
    byHand: (early) => lucy.sentByHand(early),
    gone: () => lucy.outOfBox(),
    sent: toEnd,
    trace: (word) => lucy.trace(word),
    direct: (at, text, back) => {
      if (at.id === DRAFT) {
        task.spawn(async () => { if (!(await begun(text))) back({ asked: true }); });
        return;
      }
      lucy.type("");
      task.spawn(async () => {
        lucy.trace(`asking the server to take it${follow() ? ", " + follow() : ""}`);
        const res = await Server.RequestAsync("POST", `/api/session/${at.id}/prompt`, { text, ...(follow() ? { delivery: follow() } : {}) }, target(at.server));
        lucy.trace(res.ok ? "the server took it" : `the server did not take it: ${res.error || res.status}`);
        if (res.ok) toEnd();
        else back({ error: res.error || `The server answered ${res.status}` });
      });
    },
  });
  try { Composer.Submitted.Connect(box.submitted); } catch {}

  function emptied() {
    if (!Composer.Active() || Composer.Composing()) return false;
    const now = Composer.Text();
    if (!plain(now) || !box.old(now) || plain(now) === plain(box.typed())) return false;
    Composer.SetText("");
    return true;
  }

  // It may still answer with the old text.
  function tidy() {
    if (!box.typed() || Date.now() - putAt >= 300 || putIn !== (onScreen || DRAFT)) emptied();
  }

  // When a plugin may not press send.
  async function begun(text) {
    if (!Tabs || onScreen || !Composer.Active() || (plain(Composer.Text()) && !box.hers(Composer.Text()))) return false;
    let directory = "", model = null, agent = null;
    try { directory = Composer.Directory(); } catch {}
    try { const m = Composer.Model(); if (m) model = { id: m.modelId, providerID: m.providerId, ...(m.variant ? { variant: m.variant } : {}) }; } catch {}
    try { agent = Composer.Agent(); } catch {}
    if (!directory) return false;
    const made = part(await Server.RequestAsync("POST", "/api/session", { location: { directory }, ...(model ? { model } : {}), ...(agent ? { agent } : {}) }));
    if (!made || !made.id) return false;
    const res = await Server.RequestAsync("POST", `/api/session/${made.id}/prompt`, { text });
    if (Composer.Active() && !onScreen) box.put("");
    try { Tabs.Open({ sessionId: made.id }); } catch { if (!res.ok) return false; }
    if (!res.ok) {
      // Or sending would make a second session.
      fail(res.error || `The server answered ${res.status}`);
      setTimeout(() => lucy.inBox(made.id, () => box.keep({ id: made.id }, text)), 700);
    }
    return true;
  }

  // ---- The window ------------------------------------------------------------
  function parent() {
    try { return (Windows.ParentBounds && Windows.ParentBounds()) || null; } catch { return null; }
  }

  function position(width, height) {
    const displays = Windows.Displays ? Windows.Displays() : [], at = parent(), px = at && at.x + 40, py = at && at.y + 40;
    const d = (at && displays.find((x) => px >= x.x && px <= x.x + x.width && py >= x.y && py <= x.y + x.height)) || displays.find((x) => x.primary) || displays[0];
    if (!d) return { x: 200, y: 200 };
    return { x: Math.round(d.workX + d.workWidth - width - 90), y: Math.round(d.workY + Math.max(24, (d.workHeight - height) / 2)) };
  }

  const lucy = beside({
    // OpenCode's own rule.
    folder: "${OPENCODE_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/opencode}/plugins/opencode-lucy-avatar",
    name: "OpenCode",
    called: { english: "OpenCode", korean: "오픈코드", japanese: "オープンコード" },
    hide: "Open LucyAvatarLive\nto show Lucy again",
    family: "opencode",
    icons: [LOGO],
    spawn: (script, heard, ended) => {
      const program = Process.Spawn({ program: "/bin/sh", args: ["-c", script], keepStdin: true });
      program.Output.Connect((stream, text) => heard(text));
      program.Exited.Connect(ended);
      return (text) => program.Write(text);
    },
    run: (work) => task.spawn(work),
    glance: follow,
    box: () => Composer.Active(),
    forget: box.forget,
    merges: () => follow() !== "queue",
    known: () => { try { return new Set(Sessions.List({ server: "*" }).map((s) => s.id)); } catch { return new Set(); } },
    fail, tidy, position, active, jobs, session, title, messages, own: drafted, words, type: box.type, send: box.send,
  });

  // ---- What the sessions do --------------------------------------------------
  hears(lucy, (name, take) => Server.OnEvent(name, { server: "*" }).Connect((event) => take(event.data, event.type)));

  // On the home screen the composer still names the last session.
  function routed(session) {
    const id = session ? session.id : null;
    if (id === onScreen) return;
    onScreen = id;
    if (session) onServer = session.serverId;
    lucy.goTo(id, onServer);
    emptied();
    setTimeout(emptied, 600);
  }

  // ---- The commands ----------------------------------------------------------
  lucy.begin();
  Sessions.RoutedChanged.Connect(routed);
  routed(Sessions.Routed());
  ctx.AddCommand({
    id: "avatar-show",
    title: "Lucy Avatar: Show order on or off",
    run: () => Toast.Show({ title: "Lucy Avatar", description: lucy.showOrder() ? "Show order on: motions come in a fixed order." : "Show order off." }),
  });
  ctx.AddCommand({
    id: "avatar",
    title: "Lucy Avatar: Toggle avatar",
    slash: { name: "lucy-avatar-toggle" },
    run: () => lucy.toggle(),
  });
});
