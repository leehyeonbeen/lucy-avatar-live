// Lucy beside any app: her window, her voice, Talk, and what she reads aloud. An app calls what is returned at the end, and gives:
//   folder, name, hide     where this is installed, as a shell writes it; the app's name; how to show her again
//   call                   only of the one without an app: how she is called to one
//   icons                  before the name of a session: [{ paths: [[d, colour]], line }], 24 wide; line: drawn as lines
//   called                 what she calls the app when she comes to it: { english, korean, japanese }
//   oneSession             whether it has one session only, which may get another id
//   alone                  whether it has no sessions: all talk is private
//   family                 a word for all apps with the same models
//   spawn(script, heard, ended)   runs a shell script and returns how to write to it; null ends it
//   run(work), fail(text), glance()   work that takes time; an error, also told to her window; called at every change
//   tidy()                 optional: takes back what is in the box and no longer counts
//   position(width, height)   where she first stands
//   active(at), jobs(at)   whether a session is at work, or undefined; its background jobs [{ id, agent }], or null
//   session(at), messages(at, most)   { title, model }, or null; [{ id, user, text }], newest first
//   title(at)              of a session, at once, or ""
//   own(), words(prompt, at, pick)   the model used before there is a session, or null; { text, error } of the one picked, and with none of the session's
//   box(), type(text), forget()   whether there is a box to write in; what is heard, as it is heard; that text counts no more
//   merges(), known(), send(at, text, taken, back)   whether one reply answers two messages; the ids of all sessions; sends what was said
// at: { id, server } of a session. server is the app's own; id is DRAFT before there is one.
const { who, voiceModels, theirs, languageOf, isIn, write, spokenPrompt, talkPrompt } = require("./prompts.js");

const CALM = "#12A594", PRIVATE = "#7854BF"; // while nothing needs a look
// state: [label, colour]
const LOOKS = {
  talk: ["Talk on", CALM],
  loading: ["Initializing", "#D97706"],
  listening: ["Listening", CALM],
  hearing: ["Transcribing", "#E5484D"],
  transcribing: ["Transcribing", "#D97706"],
  working: ["Thinking", "#D97706"],
  typed: ["Listening · Press Enter", CALM],
  writing: ["Writing line", "#D97706"],
  voicing: ["Making voice", "#D97706"],
  speaking: ["Speaking", "#5CB8FF"],
  yields: ["Speaking · Talk to interrupt", "#5CB8FF"],
};
const BREAKS = [ // what she adds when she comes to the private chat
  ["Let's take a breather.", "머리 좀 식히자.", "ちょっと息抜きしましょ。"],
  ["No more work talk.", "일 얘기는 그만하자.", "仕事の話はもう終わり。"],
  ["It's just you and me here.", "여긴 우리 둘뿐이야.", "ここは二人だけよ。"],
  ["The code can wait.", "코드는 잠깐 잊어버려.", "コードは後でいいわ。"],
  ["Got time for a smoke?", "담배 한 대 피울 시간은 있지?", "一服する時間くらいあるでしょ。"],
  ["So, how are you holding up?", "이제 니 얘기 좀 해 봐.", "今度はあんたの話を聞かせて。"],
  ["Stay a while.", "좀 쉬었다 가.", "少し休んでいって。"],
  ["The bugs aren't going anywhere.", "버그는 도망 안 가.", "バグは逃げないわよ。"],
  ["You've been staring at that screen too long.", "화면만 보면 눈 나빠져.", "画面の見すぎよ。"],
  ["Finally, some quiet.", "이제야 좀 조용하네.", "やっと静かになったわ。"],
  ["If it's about work, go back.", "일 가져온 거면 돌아가.", "仕事の話なら帰ってよ。"],
  ["I need a break too.", "나도 좀 쉬자.", "私も休ませて。"],
  ["What, tired of work already?", "왜, 일하기 싫어졌어?", "なに、もう仕事に飽きた？"],
  ["I'm off the clock here.", "여기선 일 안 해.", "ここでは仕事しないわ。"],
  ["Nothing urgent, right?", "급한 건 없지?", "急ぎの用はないでしょ。"],
];
const STARTS = [ // and when she comes to an app
  ["Shall we get to work?", "일 시작해 볼까?", "仕事、始めましょうか。"],
  ["So, where do we start?", "자, 뭐부터 할까?", "さて、何から始める？"],
  ["Break's over.", "쉬는 시간은 끝났어.", "休憩は終わりよ。"],
  ["What's the job this time?", "이번엔 무슨 일이야?", "今度は何の仕事？"],
  ["Let's finish early and rest.", "빨리 끝내고 쉬자.", "早く終わらせて休みましょ。"],
  ["I'm ready when you are.", "난 준비됐어.", "こっちは準備できてるわ。"],
  ["Let's have a look.", "어디 한번 볼까?", "どれ、見てみましょうか。"],
  ["Let's not stay late today.", "오늘은 일찍 끝내자.", "今日は早めに終わりましょ。"],
  ["I hope this one's easy.", "이번 건 쉬우면 좋겠네.", "今度のは楽だといいけど。"],
  ["Not that I'm in the mood.", "일할 기분은 아니지만.", "気分じゃないけどね。"],
  ["Work again.", "또 일이네.", "また仕事ね。"],
  ["I don't work for free, you know.", "이번에도 공짜는 아니야.", "タダじゃないわよ。"],
  ["I'll be right beside you.", "옆에서 보고 있을게.", "隣で見てるわ。"],
  ["Tell me what you need.", "할 일 있으면 말해.", "用があるなら言って。"],
  ["Just don't break anything.", "사고만 치지 마.", "壊さないでよ。"],
];
// Said once when the model picked in LucyAvatarLive does not answer and another writes for her: with a session, and without one.
const FELL = [
  { english: "I can't reach the language model you picked. I'll use the session's model for now.", korean: "골라 준 언어 모델에 연결이 안 돼. 당분간 세션 모델을 쓸게.", japanese: "選んでくれた言語モデルにつながらないわ。しばらくセッションのモデルを使うわ。" },
  { english: "I can't reach the language model you picked. I'll use the usual one for now.", korean: "골라 준 언어 모델에 연결이 안 돼. 당분간 기본 모델을 쓸게.", japanese: "選んでくれた言語モデルにつながらないわ。しばらくいつものモデルを使うわ。" },
];
const RETRY = 300000; // ms until the model picked is asked again
const SHOWN = 5000; // ms its bubble takes to read
const DRAFT = "new";
const TALK_MESSAGES = 40;
const TALK_ROOM = 16000; // letters
const NOTE_WAIT = 20000; // ms; the words of a note take 4 to 7 s
const AHEAD = 500; // ms; what follows the last text comes sooner, a tool 2 s after a note, when its input is written
const AVATAR_W = 236;
const AVATAR_H = 684;

function lucy(app) {
  const FOUND = `D="${app.folder}"; . "$D/paths.sh"; `;
  const START = FOUND + '. "$VOICE_HOME/env.sh"; export HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1 PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:/Applications/Hex.app/Contents/MacOS:$HOME/Applications/Hex.app/Contents/MacOS"; exec python "$D/voice.py"';
  const HAS_VOICE = FOUND + '[ -x "$VOICE_HOME/.venv/bin/python" ] && echo voice';

  let voice = false; // whether her voice hears this app, see Voice in Overlay.swift
  let speed = 1, volume = 1;
  let voiceThere = false;
  let state = "ready";
  let sound = "ready"; // what the voice program told last
  // For all that is not told by it: what is heard goes first, or she works on while she speaks.
  const settle = (next) => { state = ["speaking", "remark", "hearing", "loading"].includes(sound) ? sound : next; };
  let yields = false; // the user may break in on what she says
  let inBoxStill = false; // what was said waits there for the user, while she listens on
  let onScreen = null;
  let onServer;
  // The session she is with: the one the command was typed in. She stays there, whatever is on screen. null: a new one.
  let hers = null;
  let hersServer;
  let before = null; // with a new one: the sessions there were, to tell the one it becomes
  let chat = null; // waiting: replies still due
  let reading = null;
  let on = false; // voice mode: she reads the replies of the session she is with
  const aloud = () => voiceThere && on; // else she only shows what she would say
  let pick = { app: "", model: null, variant: "" }; // in LucyAvatarLive

  const avatar = {
    helper: null,
    helperReady: false,
    visible: true,
    front: true, // of all apps that show her
    called: true, // by the user, to this app; else she came by herself
    talking: false,
    inChat: !!app.alone,
    current: "standby",
    sessions: new Map(), // id -> { doing, kind, at: time of its last event }
  };

  // What her window and the sign over her head show.
  // making: a line for a click. It is no reply, so she does not begin to think (replying).
  const doing = () => (state === "making" ? "voicing" : (chat || reading) && ["ready", "listening", "working"].includes(state) && waiting + unsaid + ((chat || reading).her ? answers : 0) > 0 ? (unsaid > 0 ? "voicing" : "writing") : (chat || reading) && state === "remark" ? "speaking" : state);
  const replying = () => replies > 0 || state === "voicing"; // not for a note: she works on
  let drawn = "";

  function redraw() {
    drawn = doing();
    app.tidy?.();
    herSync();
  }

  // JSON per line; what arrives may end in the middle of one.
  function eachMessage(take) {
    let rest = "";
    return (text) => {
      const lines = (rest + text).split("\n");
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("{")) continue;
        try { take(JSON.parse(line)); } catch (err) { console.warn("Lucy Avatar", err); }
      }
    };
  }

  // ---- Her window ------------------------------------------------------------
  function avatarSend(payload) {
    if (!avatar.helper || !avatar.helperReady) return false;
    try {
      avatar.helper(JSON.stringify(payload) + "\n");
      return true;
    } catch {
      return false;
    }
  }

  function fail(text) {
    app.fail(text);
    avatarSend({ type: "wrong", text });
  }

  function avatarShow(name, restart) {
    const at = avatar.sessions.get(focus()), kind = name === "coding" ? (at && at.doing === "coding" ? at.kind || "" : agentRuns(focus()) && !shellRuns(focus()) ? "agent" : "shell") : name === "thinking" && replying() && voiceHere() ? "voice" : "";
    const out = kind === "agent" || agentRuns(focus()); // her copies are out until the last subagent is back
    if (avatar.current === name && avatar.kind === kind && avatar.out === out && !restart) return;
    avatar.current = name;
    avatar.kind = kind;
    avatar.out = out;
    avatarSend({ type: "show", clip: name, kind, agents: out });
    if (name !== "speaking") avatarSend({ type: "lip", level: 0 });
  }

  function avatarWanted() {
    if (state === "speaking") return "speaking";
    if (voiceHere() && state === "hearing") return "listening";
    if (voiceHere() && (state === "transcribing" || replying())) return "thinking";
    const doing = avatarDoing();
    if (doing) return doing;
    if (state === "working" && voiceHere()) return "thinking";
    return "standby";
  }

  const looks = (now, her) => LOOKS[now]?.map((one) => (her && one === CALM ? PRIVATE : one));

  function avatarSync() {
    app.glance();
    const wanted = avatarWanted();
    // Taken elsewhere, she begins nothing new before she has said so: the line broke it off a second later.
    if (!(onWay || greets) || wanted === "speaking" || wanted === "listening") avatarShow(wanted, false);
    const now = doing(), held = chat || reading, [word, colour] = (held && looks(now === "speaking" && chat && yields ? "yields" : now, held.her)) || [""], sign = word && now === "loading" ? "Initializing voice" : word;
    const name = named(chat || reading || (avatar.inChat ? { her: true } : { id: hers, server: hersServer })), told = [sign, now, colour, !!chat, name].join("|"); // two states may share a word
    if (told !== avatar.told && avatarSend({ type: "voicing", text: sign, state: now, colour, talk: !!chat, name, icons: name === "Private chat" ? [] : app.icons })) avatar.told = told;
    if ((chat || reading) && doing() !== drawn) redraw();
  }

  // The app tells the title only of a session it holds: with another one on screen hers may be gone from it. Then the last one told stays, or the server is asked once.
  const titles = new Map();
  function titled(at) {
    const told = app.title(at), key = `${at.server || ""}/${at.id}`;
    if (told) titles.set(key, told);
    else if (!titles.has(key)) {
      titles.set(key, "");
      app.run(async () => {
        const info = await app.session(at);
        if (info && info.title && !titles.get(key)) { titles.set(key, info.title); avatarSync(); }
      });
    }
    return titles.get(key);
  }
  const named = (at) => (at.her ? "Private chat" : at.id === DRAFT ? "New session" : at.id ? titled(at) : "");
  const focus = () => (avatar.inChat ? null : hers);
  const voiceHere = () => { const held = chat || reading; return !!held && (held.her ? avatar.inChat : held.id === DRAFT ? !hers && !avatar.inChat : held.id === focus()); };
  // Background work counts once its own turn is over.
  const shells = new Map(); // id -> session
  const shellRuns = (id) => !!id && [...shells.values()].includes(id);
  const agents = new Map(); // id -> session
  const agentRuns = (id) => !!id && [...agents.values()].includes(id);
  const avatarDoing = () => avatar.sessions.get(focus())?.doing || (shellRuns(focus()) || agentRuns(focus()) ? "coding" : undefined);

  // Events can be missed; the app knows.
  async function avatarCheck() {
    const id = focus(), at = { id, server: hersServer };
    if (!id || !avatar.helperReady || !avatar.visible) return;
    const active = await app.active(at);
    if (active === undefined || id !== focus()) return;
    const one = avatar.sessions.get(id);
    if (!active && one && Date.now() - one.at > 3000) avatar.sessions.delete(id);
    if (active && !one) avatar.sessions.set(id, { doing: "thinking", at: Date.now() });
    const running = await app.jobs(at);
    if (running) {
      if (!active) for (const [shell, session] of [...shells]) if (session === id) shells.delete(shell);
      for (const [agent, session] of [...agents]) if (session === id) agents.delete(agent);
      for (const job of running) (job.agent ? agents : shells).set(job.id, id);
    }
    avatarSync();
  }

  // The kind of work a tool does, by its name.
  const kindOf = (name = "") =>
    /agent|task|session/i.test(name) ? "agent" : /web|fetch|browser|search$/i.test(name) && !/(file|code)[_-]?search/i.test(name) ? "web"
    : /edit|write|patch|notebook/i.test(name) ? "edit" : /read|grep|glob|list|^ls$|lsp|skill/i.test(name) ? "read" : "shell";

  // doing: "thinking" or "coding", or nothing when it only goes on
  function works(id, doing, kind) {
    const known = avatar.sessions.get(id);
    if (!known && !doing) return;
    avatar.sessions.set(id, { doing: doing || known.doing, kind: kind || (known && known.kind), at: Date.now() });
    avatarSync();
  }

  function wentWrong(id) {
    if (avatar.sessions.has(id) && id === focus()) avatarSend({ type: "alarm" });
  }

  // agent: it is a subagent, else a command
  function jobBegins(job, id, agent) {
    (agent ? agents : shells).set(job, id);
    avatarSync();
  }

  function jobEnds(job) {
    const shell = shells.delete(job), agent = agents.delete(job);
    if (shell || agent) avatarSync();
  }

  function avatarFromHelper(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "ready") {
      avatar.helperReady = true;
      avatar.visible = true;
      avatarSend({ type: "app", name: app.name, hide: app.hide, call: app.call, models: app.family, session: app.oneSession ? onScreen || "" : "" });
      avatarShow(avatarWanted(), true);
      avatar.told = "";
      avatarSync();
      herSync();
      for (const message of early.splice(0)) avatarSend(message);
      if (calling) {
        noCall();
        avatar.called = false; // so that she comes, and is not let go
        avatarToggle();
      }
      return;
    }
    if (msg.type === "error") {
      fail(String(msg.message || "").split("\n")[0].slice(0, 200));
      return;
    }
    if (msg.type === "voice") {
      if (voice) receive(msg.told);
    } else if (msg.type === "voice_over") {
      if (msg.wrong) fail(`The voice stopped: ${msg.wrong}`);
      if (voice) voiceOver();
    } else if (msg.type === "front") {
      avatar.front = !!msg.on;
      avatar.called = msg.called !== false;
      if (avatar.front) avatarSend({ type: "fell", text: fell }); // each app knows it for itself
      if (avatar.front && app.oneSession) avatarSend({ type: "session", id: hers || "", server: "" });
      // Her window tells where she was, as after a Reload. If it does not know, it is the session on screen.
      if (avatar.front && !app.oneSession && (msg.session ? msg.session !== hers : !hers && !before)) pin(msg.session || onScreen, msg.session ? msg.server || undefined : onServer, !msg.session);
      if (avatar.front) readHere();
      else {
        if (reading) leaveOff();
        if (!app.oneSession) hers = before = null; // she is with none here
      }
    } else if (msg.type === "visibility") {
      avatar.visible = !!msg.visible;
      if (avatar.visible) readHere();
      else endVoice();
    } else if (msg.type === "voice_speed") {
      speed = msg.value;
      tellVoice();
    } else if (msg.type === "voice_volume") {
      volume = msg.value;
      if (voice) tell({ do: "volume", value: volume });
    } else if (msg.type === "voice_models") {
      const was = on;
      voiceModels.mode = msg.mode;
      voiceModels.tone = !!msg.tone;
      voiceModels.translate = !!msg.translate;
      lately = msg.language || lately;
      on = !!msg.on;
      tellVoice();
      if (on) readHere();
      else {
        if (was) {
          passOver();
          endVoice();
        }
        readHere();
      }
    } else if (msg.type === "language") {
      lately = msg.value;
    } else if (msg.type === "voice_stop") {
      stopSaying();
    } else if (msg.type === "session_model") {
      app.run(tellOwn);
    } else if (msg.type === "written") {
      prompts.get(msg.id)?.({ text: msg.text || "", error: msg.error });
    } else if (msg.type === "model") {
      const next = { app: msg.app || "", model: msg.model || null, variant: msg.variant || "" };
      if (JSON.stringify(next) !== JSON.stringify(pick)) [pick, fell] = [next, ""]; // told again as it is, she does not say again that it gave way
      retry = 0;
    } else if (msg.type === "character") {
      Object.assign(who, { name: msg.name || "", personality: (msg.personality || "").trim() });
    } else if (msg.type === "chat_open") {
      // While Talk is on in the private chat she is there, and in no session.
      const was = avatar.talking;
      avatar.talking = !!msg.open;
      avatar.inChat = avatar.talking || !!app.alone;
      const moved = msg.open ? !was && !msg.still && !app.alone : was && avatar.front && !avatar.inChat && !msg.ended;
      if (moved) onWay = true;
      voiceFollows();
      if (msg.open) {
        if (moved) app.run(() => arrive(true));
        app.run(() => talkAbout());
        herSync();
      } else {
        if (!chat) rest();
        if (moved) app.run(() => arrive(false));
      }
      avatarSync();
    } else if (msg.type === "talk") {
      pressTalk();
    } else if (msg.type === "arrived") {
      onWay = true;
      app.run(() => arrive(avatar.inChat));
    } else if (msg.type === "chat") {
      app.run(() => talkReply(msg));
    } else if (msg.type === "remark") {
      app.run(() => remark(msg, !!msg.must));
    }
  }

  function avatarSpawn() {
    if (avatar.helper) return;
    const pos = app.position(AVATAR_W, AVATAR_H);
    try {
      const helper = app.spawn(`${FOUND}exec "$AVATAR_HOME/avatar-overlay" ${pos.x} ${pos.y} ${AVATAR_W} "$AVATAR_HOME" one`, eachMessage(avatarFromHelper), () => {
        if (avatar.helper !== helper) return;
        avatar.helper = null;
        avatar.helperReady = false;
        early.length = 0;
        if (voice) voiceOver();
        if (calling) noWindow();
      });
      avatar.helper = helper;
      avatar.helperReady = false;
      avatar.front = true;
    } catch (err) {
      console.warn("avatar helper failed", err);
    }
  }

  const toFront = () => avatarSend({ type: "front", here: true, session: onScreen || "", server: onServer || "" });

  // tells: her window keeps it over a Reload
  function pin(id, server, tells = true) {
    hers = id;
    hersServer = server;
    before = id ? null : app.known();
    if (tells) avatarSend({ type: "session", id: id || "", server: server || "" });
    voiceFollows();
    app.run(avatarCheck);
    app.run(async () => {
      avatarSync();
      if (avatar.talking) await talkAbout();
    });
  }

  // Called before her window is there, as by a command that starts the session it is typed in, she comes once it is.
  let calling = 0;
  function noCall() {
    clearTimeout(calling);
    calling = 0;
  }

  function noWindow() {
    noCall();
    fail("Open the app LucyAvatarLive first");
  }

  // The command takes her to the session on screen; typed where she is, it lets her go. Showing and hiding her is the app's.
  function avatarToggle() {
    if (!avatar.helper) avatarSpawn();
    if (!avatar.helperReady) {
      calling = calling || setTimeout(noWindow, 8000);
      return;
    }
    if (avatar.front && avatar.called && !avatar.inChat && hers === onScreen) return avatarSend({ type: "front", here: false });
    toFront();
    pin(onScreen, onServer);
    avatar.called = true;
  }

  let greets = false; // where she came to, not heard yet
  let onWay = false; // taken there, and not clear yet whether she says so
  let arriving = null; // called from the private chat, she is told of both
  async function arrive(alone) {
    if (arriving?.alone === alone) return;
    const mine = (arriving = { alone });
    try {
      await arrived(mine);
    } finally {
      if (arriving === mine) {
        arriving = null;
        onWay = false;
        avatarSync();
      }
    }
  }

  const added = {}; // the last of BREAKS and of STARTS
  async function arrived(mine) {
    const { english, korean, japanese } = app.called, here = () => arriving === mine && avatar.front && avatar.visible && avatar.inChat === mine.alone;
    // With the voice off she is silent, unless Talk is on: it comes right after. With it on she says it at once.
    for (let n = 0; n < 15 && !(here() && (aloud() || chat || n > 0)); n++) await new Promise((go) => setTimeout(go, 200));
    if (!here()) return;
    if (mine.alone && (answers || ["typed", "working"].includes(state))) return; // the user talks to her already
    const others = (mine.alone ? BREAKS : STARTS).filter((one) => one !== added[mine.alone]);
    const [en, ko, ja] = (added[mine.alone] = others[Math.floor(Math.random() * others.length)]);
    await remark({ ...(mine.alone ? { english: `We're in private chat now. ${en}`, korean: `프라이빗 챗으로 넘어왔어. ${ko}`, japanese: `プライベートチャットに来たわ。${ja}` }
      : { english: `I'm with ${english} now. ${en}`, korean: `${korean}로 넘어왔어. ${ko}`, japanese: `${japanese}に来たわ。${ja}` }), greeting: true }, true);
  }

  // Returns whether her motions now come in a fixed order.
  function showOrder() {
    avatar.show = !avatar.show;
    avatarSend({ type: "show_order", on: avatar.show });
    return avatar.show;
  }

  // ---- Talking with her in her own window ------------------------------------
  const IN = { Korean: "가", Japanese: "あ", English: "a" };
  let lately = ""; // the language of the last reply in any app
  function wasIn(lang) {
    if (lang !== lately) avatarSend({ type: "language", value: (lately = lang) });
  }

  // must: it waits for its turn, as what she reads; else it is said at once or not at all. shown: what her bubble says, if not the same.
  // alarm: it tells of something wrong, in a red bubble. greeting: it tells where she came to. Returns whether it was only shown.
  async function remark({ english, korean, japanese, shown, alarm, greeting }, must = false) {
    const heard = () => aloud() || (voiceThere && !!chat), free = () => !heard() || (voice && ["ready", "listening"].includes(doing()));
    if (!free() && !must) return;
    const id = focus(), last = id && (await app.messages({ id, server: hersServer }, TALK_MESSAGES)).find((m) => !m.user && m.text.trim()), reply = last ? last.text : IN[lately] || "";
    if (last) wasIn(theirs(reply));
    const says = { English: english, Korean: korean, Japanese: japanese || english }, own = says[theirs(reply)], text = says[languageOf(reply)];
    const caption = shown || (voiceModels.translate && reply && own !== text ? own : "");
    const red = alarm ? { alarm: true } : {};
    if (!heard()) return !!avatarSend({ type: "caption", text: shown || own, silent: true, ...red });
    if (must) {
      if (greeting) {
        // Where she is now goes before all else: what she is about to say is dropped for it, an older one of these too. What she says goes on until it is ready: the voice cuts it off then.
        passOver();
        greets = true;
      }
      send({ do: "read", text, note: true, ...(greeting ? { firm: true } : {}), ...(caption ? { caption } : {}), ...red });
    } else if (free()) send({ do: "remark", text, ...(caption ? { caption } : {}), ...red });
  }

  async function sessionNow(withText) {
    const at = { id: hers, server: hersServer };
    if (!at.id) return null;
    const info = await app.session(at);
    if (!info) return null;
    const now = { ...at, title: (info.title || "").replace(/["\n]/g, " "), model: info.model, running: !!avatarDoing(), text: "" };
    if (!withText) return now;
    const lines = [];
    let room = TALK_ROOM;
    for (const { user, text } of await app.messages(at, TALK_MESSAGES)) {
      if (!text.trim()) continue;
      const line = `${user ? "they" : "you"}: ${text.trim().slice(0, 2500)}`;
      if ((room -= line.length) < 0) break;
      lines.unshift(line);
    }
    now.text = lines.join("\n\n");
    return now;
  }

  async function talkAbout(now) {
    now ||= await sessionNow(false);
    avatarSend({ type: "chat_about", title: now ? now.title : "" });
  }

  async function tellOwn() {
    const now = await sessionNow(false), own = (now && now.model) || (await app.own());
    avatarSend({ type: "session_model", model: own ? `${own.providerID}/${own.id}` : "" });
  }

  function herSync() {
    const [text, colour] = looks(doing(), true) || looks("talk", true);
    avatarSend({ type: "chat_voice", talk: !!(chat && chat.her), text, colour, there: voiceThere });
  }

  function ensureVoiceOn() {
    if (on) return;
    if (reading) {
      passOver();
      stopRead();
    }
    on = true;
    avatarSend({ type: "voice_language", value: voiceModels.mode });
    tellVoice();
  }

  function talkHer() {
    if (!voiceThere) return;
    const here = !!(chat && chat.her);
    if (!here) ensureVoiceOn();
    talkAt(here, on && reading && reading.her ? reading : null, { her: true, id: "her", message: "", text: "", waiting: false });
  }

  // held: what she reads there now. In voice mode she says it to the end, whether Talk begins or ends.
  function talkAt(here, held, fresh) {
    if (here) {
      arriving = null;
      onWay = false;
      if (greets) leaveOff();
    }
    if (here && on) {
      type("");
      reading = Object.assign(chat, { waiting: 0 });
      chat = null;
      send({ do: "deaf" });
      redraw();
      avatarSync();
      return;
    }
    if (chat) stopTalk();
    if (reading && !held) stopRead();
    if (here) return rest();
    chat = held ? Object.assign(held, { waiting: 0 }) : fresh;
    reading = null;
    state = sound;
    send({ do: "talk" });
    send({ do: "turns", on: !!chat.her });
    redraw();
    avatarSync();
  }

  async function talkReply({ id, text, history }) {
    const spoken = aloud() && !!(chat || reading)?.her;
    const at = round;
    let got = {}, wrong;
    if (spoken) answers++;
    avatarSync();
    try {
      const now = await sessionNow(true);
      if (now) talkAbout(now);
      let voiced;
      do {
        voiced = JSON.stringify(voiceModels);
        got = await line(talkPrompt(text, history || [], now, spoken), now || { server: hersServer, model: null });
      } while (spoken && voiced !== JSON.stringify(voiceModels));
      if (!got.written) wrong = got.error;
    } catch (err) {
      wrong = String((err && err.message) || err);
    }
    if (spoken && at === round) answers--;
    const where = reading || chat;
    const now = spoken && at === round && where && where.her;
    avatarSend(got.written ? { type: "chat", id, text: got.written, voiced: !!(now && got.spoken) } : { type: "chat", id, error: wrong || "No answer" });
    if (!got.written) avatarSend({ type: "wrong", text: wrong || "No answer" });
    if (!now) return avatarSync();
    if (chat) chat.waiting = false;
    if (got.spoken) send(readFor(got));
    else if (chat) send({ do: "done" });
    avatarSync();
  }

  const prompts = new Map(); // at the model of another app: LucyAvatarLive asks it
  let prompted = 0;
  const askElsewhere = (prompt) => new Promise((resolve) => {
    const id = ++prompted, late = setTimeout(() => done({ text: "", error: "No answer in time" }), 130000);
    const done = (got) => { clearTimeout(late); prompts.delete(id); resolve(got); };
    prompts.set(id, done);
    if (!avatarSend({ type: "write", id, prompt })) done({ text: "", error: "LucyAvatarLive is not open" });
  });

  let fell = "", retry = 0; // why the model picked gave way; when it is asked again
  async function ask(prompt, at) {
    const usual = () => app.words(prompt, at, { ...pick, model: null });
    if (!pick.model || Date.now() < retry) return usual();
    const mine = pick; // another may be picked before this one answers
    const got = await (pick.app !== app.family ? askElsewhere(prompt) : app.words(prompt, at, pick)).catch((err) => ({ text: "", error: String((err && err.message) || err) }));
    if (got.text.trim()) {
      if (fell && mine === pick) avatarSend({ type: "fell", text: (fell = "") });
      return got;
    }
    const other = await usual();
    if (!other.text.trim() || mine !== pick) return other.text.trim() ? other : got;
    retry = Date.now() + RETRY;
    const first = !fell;
    avatarSend({ type: "fell", text: (fell = got.error || "No answer") });
    // Before the answer: she says it first. Only shown, the answer's bubble would take its place at once.
    if (first && (await remark({ ...FELL[app.alone ? 1 : 0], alarm: true }, true).catch(() => false))) await new Promise((go) => setTimeout(go, SHOWN));
    return other;
  }
  const line = (ready, at) => write(ready, (prompt) => ask(prompt, at));

  function readFor({ written, spoken, lang }, note = false) {
    const caption = voiceModels.translate && !isIn(written, lang) ? written : "";
    return { do: "read", text: spoken, ...(caption ? { caption } : {}), ...(note ? { note: true } : {}) };
  }

  // ---- Her voice -------------------------------------------------------------
  function tellVoice() {
    if (!voice) return;
    tell({ do: "speed", value: speed });
    tell({ do: "volume", value: volume });
    tell({ do: "models", mode: voiceModels.mode === "adaptive" && voiceModels.tone ? "adaptive-ja" : voiceModels.mode });
  }

  const early = []; // before her window is there
  const toVoice = (message) => { if (!avatarSend(message)) early.push(message); };
  const tell = (command) => toVoice({ type: "voice", say: command });
  const trace = (word) => { if (voice) tell({ do: "trace", word }); }; // into the log of the voice, beside what it heard

  function start() {
    state = sound = "loading";
    voice = true;
    yields = false;
    toVoice({ type: "voice_start", script: START });
    tellVoice();
  }

  // It ended, or another app has it now.
  function voiceOver() {
    inBoxStill = false;
    voice = false;
    chat = reading = null;
    unsaid = late = 0;
    greets = false;
    state = sound = "ready";
    redraw();
    avatarSync();
  }

  function endVoice() {
    if (chat) stopTalk();
    if (reading) stopRead();
    if (!voice) return;
    tell({ do: "leave" });
    voice = false;
    unsaid = late = 0;
    greets = false;
    state = sound = "ready";
    avatarSync();
  }

  function send(command) {
    if (!voice) start();
    if (command.do === "read") {
      unsaid++;
      noted = !!command.note;
    }
    else if (!["done", "talk", "deaf", "turns", "drop", "remark", "pass", "due"].includes(command.do)) unsaid = late = 0;
    tell(command);
  }

  function receive(message) {
    if (message.lip !== undefined) {
      if (state === "speaking" || state === "remark") avatarSend({ type: "lip", level: message.lip, wide: message.wide, round: message.round });
      return;
    }
    if (message.hearing !== undefined || message.said) hereNow();
    if (message.hearing !== undefined) {
      avatarSend({ type: "hearing", text: message.hearing });
      if (chat && chat.her) avatarSend({ type: "chat_hearing", text: message.hearing });
      else type(message.hearing);
      return;
    }
    if (message.caption !== undefined) {
      avatarSend({ type: "caption", text: message.caption, ...(message.alarm ? { alarm: true } : {}) });
      return;
    }
    if (message.begun) {
      const old = late > 0; // a line that was left out: the one about her place is still to come
      if (old) late--;
      else unsaid = Math.max(0, unsaid - 1);
      avatarSync(); // before greets: that she speaks is told right after this
      if (!old) greets = false;
      return;
    }
    if (message.cut) { // what was to be heard before the line about her place is not said any more
      late = 0;
      avatarSync();
      return;
    }
    if (message.yields !== undefined) {
      yields = message.yields;
      avatarSync();
      return;
    }
    if (message.broke) {
      greets = false;
      unsaid = late = 0;
      state = sound = "listening";
      avatarSync();
      return;
    }
    if (message.status) {
      sound = message.status;
      state = inBoxStill && sound === "listening" ? "typed" : sound;
    } else if (message.warning) {
      fail(message.warning);
      type("");
    } else if (message.error) {
      fail(message.error);
      type("");
      chat = null;
      inBoxStill = false;
      rest(); // she reads on
    } else if (message.said && chat) {
      say(message.said);
    } else if (message.said) {
      trace("dropped: Talk is off here");
    }
    if (chat || reading) redraw();
    else herSync();
    avatarSync();
  }

  // ---- What was said, on its way to the session ------------------------------
  function hereNow() {
    if (!chat || chat.her || chat.id === DRAFT || hers || !app.box()) return;
    Object.assign(chat, { id: DRAFT, server: undefined, message: "", text: "", asked: null, waiting: 0, replied: false });
    app.forget();
  }

  function type(text) {
    if (chat && chat.id === (onScreen || DRAFT)) app.type(text);
  }

  function say(text) {
    const now = chat;
    if (now.her) {
      now.waiting = true;
      settle("working");
      redraw();
      avatarSync();
      avatarSend({ type: "chat_heard", text });
      return;
    }
    passOver();
    inBoxStill = false;
    const merges = now.waiting > 0 && app.merges();
    now.waiting = (now.waiting || 0) + 1;
    now.replied = false;
    if (now.id === DRAFT) now.known = app.known();
    // Returns whether Talk is still there.
    const taken = () => {
      if (merges) now.waiting--;
      return chat === now;
    };
    // It waits in the box after all. asked: whether a reply to it is due once the user sends it
    const back = (keep, { asked = false, error } = {}) => {
      if (!asked) now.waiting = Math.max(0, now.waiting - 1);
      if (error) {
        fail(error);
        if (voice) send({ do: "done" });
      }
      if (chat === now) inBox(now.id, keep);
    };
    app.send(now, text, taken, back);
  }

  function inBox(id, keep) {
    if (!chat || chat.id !== id) return;
    keep();
    inBoxStill = true;
    settle("typed");
    redraw();
    avatarSync();
  }

  function outOfBox() {
    inBoxStill = false;
    if (state !== "typed") return;
    settle(sound);
    redraw();
    avatarSync();
  }

  // early: before the sentence was over, so it is not sent again. Returns whether Talk was on.
  function sentByHand(early) {
    if (!chat || chat.her) return false;
    if (chat.id !== DRAFT || !chat.waiting) chat.waiting = (chat.waiting || 0) + 1;
    chat.replied = false;
    if (early) send({ do: "drop" });
    outOfBox();
    return true;
  }

  // ---- What she reads aloud --------------------------------------------------
  // Without voice mode Talk answers only what was said to it.
  const unasked = () => chat && !chat.waiting && !on;
  const heardAt = (id) => { const where = chat || reading; return where && where.id === id && !unasked() && (chat || avatar.front) ? where : null; };

  function writes(id, message, delta) {
    const where = heardAt(id);
    if (!where) return;
    if (where.message !== message) where.text = "";
    where.message = message;
    where.text += delta;
  }

  // A text before a tool is a note, the last one the reply. What comes next tells which; over SSH that may take a while.
  // Its words are written meanwhile, but not said before it is known to be a note.
  let over = null;
  function wrote(id, message) {
    const where = heardAt(id);
    if (!where || where.message !== message) return;
    forgo();
    const mine = (over = { where, text: where.text });
    mine.timer = setTimeout(() => {
      if (heardAt(id) === where && mine.text.trim()) speakNote(where, mine.text, mine);
    }, AHEAD);
  }

  // Leaves out a text that is no note.
  function forgo() {
    if (!over) return;
    clearTimeout(over.timer);
    over.leave?.();
    over = null;
  }

  // message: of the text that begins, if it is one
  function goesOn(id, message) {
    const here = chat || reading;
    if (message && here && here.id === id) here.from = message;
    if (!over || over.where.id !== id) return;
    const { where, text, sure } = over;
    if ((chat || reading) !== where || !text.trim() || !where.text.startsWith(text)) return forgo();
    clearTimeout(over.timer);
    over = null;
    where.text = where.text.slice(text.length);
    if (sure) sure();
    else speakNote(where, text);
  }

  // Background work may go on for long. how: "stop" or "tool-calls", or it is not read
  function stepEnds(id, message, how) {
    if (how === "tool-calls") goesOn(id);
    const where = heardAt(id);
    if (!where) return;
    forgo();
    if (!["stop", "tool-calls"].includes(how) || where.message !== message || !where.text.trim()) return;
    const { text } = where;
    where.text = "";
    if (how === "tool-calls") {
      speakNote(where, text);
      return;
    }
    if (chat) {
      chat.waiting = Math.max(0, chat.waiting - 1);
      chat.replied = true;
    }
    speakPoint(where, where.from === message ? text : whole(where, message, text));
  }

  function turnBegins(id) {
    works(id, "thinking");
    if (over?.where.id === id) forgo();
    const where = heardAt(id);
    if (where) Object.assign(where, { text: "", asked: null });
  }

  function turnEnds(id, well) {
    avatar.sessions.delete(id);
    if (over?.where.id === id) forgo();
    app.run(avatarCheck);
    avatarSync();
    const where = heardAt(id);
    if (!where) return;
    if (chat) {
      if (!chat.replied) chat.waiting = Math.max(0, chat.waiting - 1);
      chat.replied = false;
    }
    if (well && where.text.trim()) speakPoint(where, where.text);
    else if (chat) send({ do: "done" });
  }

  const notes = new Set();
  let turn = Promise.resolve();
  let waiting = 0; // texts whose words are not there yet
  let answers = 0; // the same in the private chat, where the answer itself is what she says
  let replies = 0;
  let unsaid = 0;
  let late = 0; // left out, but her voice has yet to tell
  let noted = false; // whether the last text her voice got is a note
  let round = 0; // what was asked for before a stop is not said
  const silent = () => !chat && !aloud();
  const manner = () => JSON.stringify([voiceModels, silent()]);
  const toSay = (got) => (silent() ? got.written : got.spoken);
  const tellThem = (got, note) => (silent() ? avatarSend({ type: "caption", text: got.written, silent: true }) : send(readFor(got, note)));

  // prompt: makes it; once more if the voice is changed before she says it
  // early: a text that may be no note. It gets sure(), to say it, and leave(), to leave it out
  function inTurn(where, prompt, say, reply = false, early = null) {
    const before = turn;
    let done;
    turn = new Promise((resolve) => (done = resolve));
    waiting++;
    if (reply) replies++;
    avatarSync();
    const mine = { left: false }, at = round, earlier = [...notes];
    const left = new Promise((resolve) => (mine.leave = () => { mine.left = true; notes.delete(mine); resolve(); }));
    const known = early && new Promise((resolve) => Object.assign(early, { sure: resolve, leave: mine.leave }));
    if (!reply) notes.add(mine);
    else {
      for (const note of earlier) note.leave();
      if (noted && unsaid > 0) send({ do: "due" });
    }
    app.run(async () => {
      try {
        let there = false;
        const words = (ready) => line(ready, where.her ? { id: hers, server: hersServer } : { id: where.id, server: where.server });
        let voiced;
        const ask = () => {
          voiced = manner();
          return Promise.resolve().then(prompt).then(words).catch((err) => ({ written: "", spoken: "", error: String((err && err.message) || err) }));
        };
        const asked = ask().then((res) => {
          there = true;
          if (toSay(res) && !mine.left) for (const note of earlier) note.leave();
          return res;
        });
        if (!reply) setTimeout(() => there || mine.leave(), NOTE_WAIT);
        await before;
        let got = await Promise.race([asked, left]);
        await Promise.race([known, left]);
        while (!mine.left && at === round && voiced !== manner()) got = await Promise.race([ask(), left]);
        if (!mine.left && at === round && (chat || reading) === where) say(got);
      } finally {
        notes.delete(mine);
        if (at === round) waiting--;
        if (reply && at === round) replies--;
        done();
        avatarSync();
      }
    });
  }

  // What waits to be said is not said.
  function passOver() {
    greets = false;
    round++;
    late += unsaid;
    replies = waiting = answers = unsaid = 0;
    for (const note of [...notes]) note.leave();
  }

  // The user wrote something new: she ends her sentence and leaves out the rest.
  function moveOn(id) {
    const held = chat || reading;
    if (held && held.id === id) leaveOff();
  }

  function leaveOff() {
    passOver();
    if (voice) send({ do: "pass" });
    avatarSync();
  }

  // Only what she says now; the next reply is read again.
  function stopSaying() {
    if (!["writing", "voicing", "speaking"].includes(doing())) return;
    passOver();
    if (voice) send({ do: "stop" });
    state = chat ? "listening" : "ready";
    redraw();
    avatarSync();
  }

  // Who comes in the middle of a reply has only its end.
  async function whole(where, id, end) {
    const found = (await app.messages(where, TALK_MESSAGES)).find((message) => message.id === id);
    return (found && found.text.trim()) || end;
  }

  // What the user wrote last. A long turn may have pushed it out of the messages read; the notes before it knew.
  function lastAsked(where) {
    const before = where.asked;
    return (where.asked = app.messages(where, TALK_MESSAGES).then((list) => list.find((message) => message.user && message.text.trim())?.text.trim() || before || "").catch(() => before || ""));
  }

  function speakPoint(where, reply) {
    const most = replies > 0 || unsaid > (noted ? 1 : 0) ? 12 : 25;
    inTurn(where, () => Promise.all([reply, lastAsked(where)]).then(([text, asked]) => {
      wasIn(theirs(text, asked));
      return spokenPrompt(text, asked, most, false, silent());
    }), (got) => {
      if (toSay(got)) {
        tellThem(got);
        return;
      }
      if (chat) send({ do: "done" });
      fail(got.error);
    }, true);
  }

  function speakNote(where, text, early) {
    const most = waiting + unsaid > 1 ? 8 : 18;
    inTurn(where, () => (where.asked || lastAsked(where)).then((asked) => spokenPrompt(text, asked, most, true, silent())), (got) => {
      if (toSay(got)) tellThem(got, true);
    }, false, early);
  }

  // ---- Where Talk and reading are --------------------------------------------
  function stopTalk() {
    inBoxStill = false;
    type("");
    chat = null;
    redraw();
    if (voice) send({ do: "quiet" });
    avatarSync();
  }

  function stopRead() {
    reading = null;
    redraw();
    if (voice) send({ do: "stop" });
    avatarSync();
  }

  function voiceFollows() {
    const held = chat || reading;
    if (!held) return;
    const to = avatar.inChat ? { her: true, id: "her", server: undefined } : hers ? { her: false, id: hers, server: hersServer }
      : held.her || (!held.waiting && (!chat || app.box())) ? { her: false, id: DRAFT, server: undefined } : null; // a reply that is due is still read
    if (!to || held.id === to.id) return;
    forgo();
    // The draft that was sent.
    const sent = held.id === DRAFT && held.waiting && !to.her && !held.known?.has(to.id), left = held.waiting && !sent;
    Object.assign(held, to, { message: "", text: "", asked: null, waiting: sent ? 1 : 0, replied: false });
    app.forget();
    if (chat) send({ do: "turns", on: chat.her });
    inBoxStill = false;
    if (left || state === "typed") settle(sound);
    if (left && voice) send({ do: "done" });
    redraw();
    avatarSync();
  }

  const onAt = (held, id) => !!held && (held.id === id || (id === DRAFT && !held.her && !hers));

  function toggleTalk(id, server) {
    const here = onAt(chat, id);
    if (!here) ensureVoiceOn();
    talkAt(here, on && onAt(reading, id) ? reading : null, { id, server, message: "", text: "", waiting: false });
  }

  function pressTalk() {
    if (!voiceThere) fail("Talk needs the voice: see Status in LucyAvatarLive");
    else if (avatar.inChat) talkHer();
    else toggleTalk(hers || DRAFT, hers ? hersServer : undefined);
  }

  function readHere() {
    if (chat || (reading && (voice || !aloud())) || !avatar.front || !avatar.visible) return;
    reading ||= { ...(avatar.inChat ? { her: true, id: "her", waiting: false } : { id: hers || DRAFT, server: hers ? hersServer : undefined }), message: "", text: "" };
    if (voice) state = sound;
    else if (aloud()) start();
    redraw();
    avatarSync();
  }

  // After Talk.
  function rest() {
    if (!on) endVoice();
    readHere();
  }

  // id: of the session that is on screen now, or null. She does not go along: only the new session she is with gets its id here.
  function goTo(id, server) {
    onScreen = id;
    onServer = server;
    if (app.oneSession || (!hers && (before ? id && !before.has(id) : avatar.front))) pin(id, server); // or she has none yet
  }

  let watch;
  function end() {
    clearInterval(watch);
    noCall();
    if (chat && voice) tell({ do: "quits" });
    endVoice();
    avatar.helper?.(null);
    avatar.helper = null;
  }

  function begin() {
    try {
      app.spawn(HAS_VOICE, (text) => {
        if (!/voice/.test(text)) return;
        voiceThere = true;
        redraw();
        herSync();
        readHere();
      }, () => {});
    } catch {}
    avatarSpawn();
    watch = setInterval(() => {
      if (!avatar.helper) avatarSpawn();
      app.run(avatarCheck);
    }, 5000);
  }

  return {
    begin, end, goTo, toggle: avatarToggle, showOrder,
    isHere: () => avatar.front && avatar.visible,
    renamed: () => setTimeout(avatarSync, 100), // the app knows it by then
    talksTo: (id) => onAt(chat, id), toggleTalk,
    // what a session does
    works, wentWrong, kindOf, jobBegins, jobEnds, turnBegins, turnEnds,
    // what it writes
    writes, wrote, goesOn, stepEnds, moveOn,
    // what the user said and has in the box
    talksAt: (at) => chat === at && at.id === (onScreen || DRAFT), type, inBox, sentByHand, outOfBox, trace,
  };
}

module.exports = { lucy, DRAFT };
