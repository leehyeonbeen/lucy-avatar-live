// Lucy in Claude Code. A mod has no Node and no setTimeout, so all she does is in beside.mjs, which runs next to it:
// this tells it what happens and does what it asks. Both write one JSON object per line.
// https://code.claude.com/docs/en/plugins/mods/api
const FOCUS = { plugin: "engine", key: "focus" };

let beside = null;
let begun = false;
let over = false; // beside.mjs has ended, or did not start
let focus = "";

function tell($, message) {
  if (beside) void $.process.send({ token: beside, text: JSON.stringify(message) + "\n" }).catch(() => {});
}

async function here($) {
  return { id: await $.session.id(), folder: await $.session.root() };
}

// Only where something is drawn: mods run in claude -p and in the Agent SDK too.
async function begin($, surface) {
  begun = true;
  try {
    const { token } = await $.process.open({ argv: ["/bin/sh", "-c", '. "${0%/*}/paths.sh"; . "${0%/*}/node.sh"; exec "${NODE:-node}" "$0" "$1"', `${$.plugin.root}/beside.mjs`, surface] });
    beside = token;
    tell($, { on: "session", ...(await here($)) });
    let rest = "";
    for (;;) {
      const piece = await $.process.read({ token });
      if (piece.stream === undefined) break;
      if (piece.stream !== "stdout") continue;
      const lines = (rest + piece.text).split("\n");
      rest = lines.pop();
      for (const ask of lines.filter(Boolean).map((line) => JSON.parse(line))) {
        void act($, ask).catch((err) => {
          if (ask.id) tell($, { answer: ask.id, error: String(err) });
          $.ui.log(String(err), { to: "debug" });
        });
      }
    }
  } catch (err) {
    $.ui.toast(`Lucy Avatar: ${(err && err.message) || err}`);
  }
  beside = null;
  over = true;
}

async function act($, ask) {
  if (ask.do === "fill") {
    await $.prompt.fill({ text: ask.text });
  } else if (ask.do === "submit") {
    await submit($, ask.text);
  } else if (ask.do === "fail") {
    $.ui.toast(ask.text);
  } else if (ask.do === "messages") {
    const list = await $.session.messages({ last: ask.most });
    tell($, { answer: ask.id, value: Array.isArray(list) ? list.map((m) => ({ id: m.uuid, user: m.role === "user", text: m.text })) : [] });
  } else if (ask.do === "model") {
    tell($, { answer: ask.id, value: await $.session.model() });
  } else if (ask.do === "agents") {
    tell($, { answer: ask.id, value: (await $.agent.list()).filter((one) => one.status === "running").map((one) => one.id) });
  } else if (ask.do === "words") {
    const got = await $.model.complete({ model: ask.model || (await $.session.model()), prompt: ask.prompt, effort: ask.effort || "low" }).catch((err) => ({ reason: String((err && err.message) || err) }));
    tell($, { answer: ask.id, value: { text: got.text || "", error: got.reason || "No answer" } });
  }
}

// After Esc nothing is taken from a mod until the user sends something: then it stays in the box.
async function submit($, text) {
  const sent = $.prompt.submit({ text, asUser: true, wait: false }).then((got) => !(got && got.drop), () => false);
  if (!(await Promise.race([sent, $.clock.sleep(300).then(() => true)]))) return;
  await $.prompt.fill({ text: "" });
  tell($, { on: "sent", mine: true });
}

export function register(on) {
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "lucy-avatar-toggle", description: "Show or hide Lucy", immediate: true });
    return next(e);
  });

  on("command.run", { command: "lucy-avatar-toggle" }, async ($) => {
    for (let n = 0; n < 30 && !beside && !over; n++) await $.clock.sleep(100); // the command itself may start the session
    if (beside) tell($, { on: "toggle" });
    else $.ui.toast("Lucy is not here: see Plugins in LucyAvatarLive");
    return {};
  });

  // /clear, /resume and /branch go on in another session.
  on("classic.SessionStart", async ($, e, next) => {
    const done = await next(e);
    if (beside) tell($, { on: "session", ...(await here($)), id: e.session_id || (await $.session.id()) });
    return done;
  });

  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (!begun) void begin($, e.surface);
    const { value } = await $.state.get(FOCUS);
    if (value !== focus) {
      focus = value;
      if (value === "focused") tell($, { on: "entered" });
    }
    return next(e);
  });

  // What is typed comes here, all else to prompt.change.
  on("prompt.edit", async ($, e, next) => {
    const done = await next(e);
    tell($, { on: "box", text: done.text });
    return done;
  });

  on("prompt.change", async ($, e, next) => {
    tell($, { on: "box", text: e.text });
    return next(e);
  });

  on("prompt.submit", async ($, e, next) => {
    if (!e.command) tell($, { on: "sent" }); // not raised for what submit() sends
    return next(e);
  });

  on("session.state", async ($, e, next) => {
    tell($, { on: "state", status: e.status });
    return next(e);
  });

  on("session.receive", async ($, e, next) => {
    if (e.origin && e.origin.kind === "task-notification") tell($, { on: "job over", text: e.text });
    return next(e);
  });

  on("turn.start", async ($, e, next) => {
    if (!e.agentId) tell($, { on: "turn" });
    return next(e);
  });

  on("turn.step", async function* ($, e, next) {
    if (e.agentId) return yield* next(e);
    const id = `${e.turnId}:${e.index}`, stream = next(e);
    let kind = "", text = "";
    tell($, { on: "thinking" });
    for (;;) {
      let piece;
      try { piece = await stream.next(); } catch (err) {
        tell($, { on: "wrong" });
        throw err;
      }
      const chunk = piece.done ? { kind: "over" } : piece.value;
      if (text && ["thinking", "tool", "stop", "over"].includes(chunk.kind)) {
        tell($, { on: "wrote", id, text });
        text = "";
      }
      if (piece.done) {
        tell($, { on: "step over", id, why: piece.value.stopReason });
        return piece.value;
      }
      if (chunk.kind === "text") text += chunk.text;
      if (chunk.kind !== kind || chunk.kind === "tool") {
        if (chunk.kind === "text") tell($, { on: "writing", id });
        else if (chunk.kind === "thinking") tell($, { on: "thinking" });
        else if (chunk.kind === "tool") tell($, { on: "tool", name: chunk.name });
        kind = chunk.kind;
      }
      yield piece.value;
    }
  });

  on("tool.call", async ($, e, next) => {
    const got = await next(e);
    if (e.agentId) return got;
    if (got.isError || got.deny) tell($, { on: "wrong" });
    const job = got.result && got.result.backgroundTaskId;
    if (job) tell($, { on: "job", id: job });
    tell($, { on: "tool over" });
    return got;
  });

  on("turn.complete", async ($, e, next) => {
    if (!e.agentId) tell($, { on: "turn over", why: e.reason });
    return next(e);
  });
}
