// The server of OpenCode, for lucy.js: the same for Desktop and the CLI.
// on(name, take): take(data, type) at every event of that name, or at all that begin with it if it ends with a dot
function hears(lucy, on) {
  const at = (name, take) => on(name, (data, type) => { if (data && data.sessionID) take(data.sessionID, data, type); });

  at("session.step.started", (id) => lucy.works(id, "thinking"));
  at("session.reasoning.started", (id) => { lucy.works(id, "thinking"); lucy.goesOn(id); });
  at("session.text.started", (id, data) => { lucy.works(id, "coding", "write"); lucy.goesOn(id, data.assistantMessageID); });
  at("session.tool.input.started", (id, data) => { lucy.works(id, "coding", lucy.kindOf(data.name)); lucy.goesOn(id); });
  at("session.tool.called", (id) => { lucy.works(id); lucy.goesOn(id); });
  // A command that fails still counts as a success, with its exit code in the metadata. A subagent runs on after its tool: its session is in there.
  at("session.tool.success", (id, data) => {
    const told = data.metadata || {};
    if (told.exit > 0) lucy.wentWrong(id);
    if (told.sessionID && told.status === "running") lucy.jobBegins(told.sessionID, id, true);
    lucy.works(id);
  });
  for (const name of ["session.tool.failed", "session.step.failed", "session.retry.scheduled"]) at(name, (id) => { lucy.wentWrong(id); lucy.works(id); });
  at("session.text.delta", (id, data) => lucy.writes(id, data.assistantMessageID, data.delta));
  at("session.text.ended", (id, data) => lucy.wrote(id, data.assistantMessageID));
  at("session.step.ended", (id, data) => lucy.stepEnds(id, data.assistantMessageID, data.finish));
  at("session.execution.", (id, data, type) => {
    if (type === "session.execution.started") return lucy.turnBegins(id);
    if (type === "session.execution.failed") lucy.wentWrong(id);
    lucy.turnEnds(id, type === "session.execution.succeeded");
  });

  at("session.renamed", () => lucy.renamed());
  at("session.inbox.enqueued", (id, data) => { if (data.item && data.item.type === "user") lucy.moveOn(id); });

  for (const name of ["shell.created", "session.shell.started"]) {
    on(name, (data = {}) => {
      const info = data.info || data.shell, id = data.sessionID || (info && info.metadata && info.metadata.sessionID);
      if (id && info && info.status === "running") lucy.jobBegins(info.id, id);
    });
  }
  for (const name of ["shell.exited", "shell.deleted", "session.shell.ended"]) on(name, (data = {}) => lucy.jobEnds(data.shell ? data.shell.id : data.id));
  on("experimental.job.updated", (data = {}) => { if (data.info && data.info.status !== "running") lucy.jobEnds(data.info.id); }); // it tells the end of a job, never its start
}

const written = (m) => (m.type === "user" ? m.text : m.type === "assistant" ? (m.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n") : "") || "";
const asMessages = (list) => list.map((m) => ({ id: m.id, user: m.type === "user", text: written(m) }));
const asJobs = (list) => list.map((job) => ({ id: job.id, agent: job.kind === "subagent" }));

// The model with the variant asked for, else the one with the least effort. list: of the server, or it returns null if it is not there
function tuned(model, list, variant) {
  const found = list.find((m) => m.id === model.id && m.providerID === model.providerID), efforts = (found && found.variants) || [];
  if (list.length && !found) return null;
  const effort = efforts.find((v) => v.id === variant) || efforts[0];
  return { id: model.id, providerID: model.providerID, ...(effort ? { variant: effort.id } : {}) };
}

// Asks each way in turn and returns { text, error } of the first that answers.
// ways: [{ model, list, ask }], best first; list(): the models there; ask(model): { text, error, asleep }
async function firstWords(ways, own, variant) {
  let got = { text: "", error: "No answer" };
  // The server drops its settings when it rests. Asked just then it does not know the models yet (2.7.0).
  for (let tries = 0; tries < 2; tries++) {
    for (const { model, list, ask } of ways) {
      const use = model && tuned(model, await list(), variant);
      if (model !== own && !use) continue;
      got = await ask(use || model);
      if (got.text.trim()) return got;
    }
    if (!got.asleep) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return got;
}

const LOGO = { paths: [["M14 10H6v8h8z", "#5A5858"], ["M18 22H2V2h16zM14 6H6v12h8z", "#FFFFFF"]] }; // https://opencode.ai/favicon.svg, smaller and to the left: so solid, it looks too near to the name

module.exports = { LOGO, hears, asMessages, asJobs, firstWords };
