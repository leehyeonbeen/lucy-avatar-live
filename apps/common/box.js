// What is said, on its way through the box of an app to its session. An app gives:
//   open(), composing()    whether there is a box; whether a letter is still being put together in it
//   read(), write(text, caret)  its text; caret: where the caret comes, else at its end
//   caret()                where the caret is in its text, if the app can tell: what is said comes there, else behind the text
//   press()                presses send and returns whether it could; null where a plugin may not
//   more()                 whether files are in the box that its text does not name
//   talks(at)              whether Talk is on at the session of this box
//   direct(at, text, back) sends without the box, if the app can; back({ asked, error }) if that fails, see say() in lucy.js
//   byHand(early)          the user sent it, early: before the sentence was over; returns whether Talk was on
//   gone()                 what waited in the box for the user is no longer there
//   sent()                 what was said is on its way: the end of the session comes into view
//   trace(word)            optional: notes what became of a sentence, so that one that is lost can be found
const plain = (text) => text.normalize("NFC").replace(/\s+/g, " ").trim();
const bare = (text) => text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

function talkBox(app) {
  // What Talk alone wrote, and when that was sent.
  const wrote = [];
  const entry = (text) => wrote.find((one) => one.text === plain(text));
  const hers = (text) => !!entry(text);
  // Over SSH the app may still show for a moment what was sent.
  const old = (text) => { const one = entry(text); return !!one && (!one.sent || Date.now() - one.sent < 3000); };
  const justSent = (text) => old(text) && !!entry(text).sent;
  let own = ""; // what stood in the box as the sentence began: it stays, and the sentence comes where its caret was
  let spot = 0; // that place in it
  let typed = "";
  let saying = ""; // of the sentence that is being said
  let kept = ""; // could not be sent and waits for the user, who may have files with it
  let sending = false;
  let submits = 0;

  function put(text, caret) {
    if (app.read() !== text) app.write(text, caret);
    typed = text;
    if (!plain(text) || plain(own)) return;
    if (hers(text)) entry(text).sent = 0;
    else wrote.push({ text: plain(text), sent: 0 });
    if (wrote.length > 40) wrote.shift();
  }

  function type(text) {
    if (!app.open() || sending) return;
    const now = app.read(), untouched = !!typed && plain(now) === plain(typed);
    if (!text) {
      if (untouched) put(own, spot);
      saying = "";
      return;
    }
    if (app.composing() || (saying && !untouched)) return; // the user is writing
    if (!saying) begin(justSent(now) ? "" : now);
    put(...placed(own, text));
    saying = text;
  }

  function begin(text) {
    const at = text && app.caret ? app.caret() : null;
    own = text;
    spot = at == null || at < 0 || at > text.length ? text.length : at;
  }

  // The text with what is said at the caret, and where that ends. A space comes where words would touch.
  function placed(text, said) {
    if (!text.trim()) return [said, said.length];
    const before = text.slice(0, spot).replace(/[ \t]+$/, ""), after = text.slice(spot).replace(/^[ \t]+/, "");
    const first = before + (!before || /\n$/.test(before) ? "" : " ") + said;
    return [first + (after && !/^\n/.test(after) ? " " : "") + after, first.length];
  }
  // What was said in what the user has in the box: once, if it was dictated into the box as well.
  const joined = (text, said) => (bare(said).length > 5 && bare(text).includes(bare(said)) ? text : placed(text, said)[0]);

  // The box with the whole sentence in the place of its beginning, live.
  function whole(said, live) {
    const now = app.read();
    if (typed && plain(now) === plain(typed)) return joined(own, said);
    const at = live ? now.indexOf(live, now.startsWith(own) ? own.length : 0) : -1;
    begin(at >= 0 ? now.slice(0, at) + now.slice(at + live.length) : justSent(now) ? "" : now);
    const all = joined(own, said);
    return at < 0 || all === own ? all : now.slice(0, at) + said + now.slice(at + live.length);
  }

  function gone(text) {
    for (const one of wrote) one.sent ||= Date.now(); // the beginnings of the sentence too: the user may type the same
    typed = own = "";
    spot = 0;
  }

  const holds = (text, said) => {
    const now = app.read();
    return plain(now) === plain(text) || (!!bare(said) && bare(now).includes(bare(said)));
  };

  // So that the files in the box go along. The app refuses while they are being uploaded.
  function through(at, said, live, then, tries = 0) {
    const open = () => app.talks(at) && app.open(), here = () => open() && !app.composing();
    if (open() && !here() && tries < 10) {
      setTimeout(() => through(at, said, live, then, tries + 1), 300);
      return;
    }
    if (!app.press || !here()) return then({ sent: false, text: said, more: false });
    const text = whole(said, live), more = !!plain(own) || app.more(), waits = more || !app.direct; // waits: unsent, it is left to the user
    kept = "";
    put(text);
    sending = true;
    const press = () => { try { return here() && holds(text, said) && app.press(); } catch { return false; } };
    const end = (sent) => { sending = false; then({ sent, text, more, press }); };
    setTimeout(() => { // the box takes a moment to hold it
      const before = submits;
      if (!press() && !more) return end(false);
      const look = (tries) => {
        // Over SSH the app tells late, but the box is empty at once.
        const told = submits > before, sent = told || (open() && !plain(app.read()));
        if (!sent && tries > 0) {
          setTimeout(() => look(tries - 1), 200);
          return;
        }
        if (sent) gone(text);
        if (sent && !told) app.trace?.("the box was empty: taken as sent");
        end(sent);
      };
      setTimeout(() => look(waits ? 3 : 13), 400); // 3 s before it is sent in another way, or it might be sent twice
    }, 120);
  }

  function keep(at, text, press) {
    if (!app.open() || !app.talks(at)) {
      typed = text;
      return;
    }
    if (hers(text)) wrote.splice(wrote.indexOf(entry(text)), 1);
    begin(text); // it is the user's now
    put(text);
    kept = text;
    const look = (tries) => setTimeout(() => {
      if (kept !== text || !app.talks(at) || !app.open()) return;
      if (!plain(app.read())) return app.gone();
      if (press && tries < 30) press();
      look(tries + 1);
    }, 1000);
    look(0);
  }

  // byHand: it only waits in the box, for the user to send it; what is said next comes behind it
  function send(at, said, taken, back, byHand) {
    const live = saying;
    saying = "";
    if (byHand && app.open() && app.talks(at) && !app.composing()) {
      const text = whole(said, live);
      app.trace?.(`${said.length} letters left in the box: the user sends`);
      return back(() => keep(at, text));
    }
    through(at, said, live, ({ sent, text, more, press }) => {
      const here = taken();
      app.trace?.(`${said.length} letters ${sent ? "sent from the box" : !here ? "dropped: Talk is elsewhere now" : more || !app.direct ? "left in the box" : "not sent from the box"}`);
      if (sent) return app.sent();
      if (!here) return;
      if (more || !app.direct) return back(() => keep(at, text, more && press));
      app.direct(at, said, (why) => back(() => keep(at, text), why));
    });
  }

  // The app tells that something was sent from the box.
  function submitted() {
    submits++;
    if (sending || !(saying || kept) || !app.byHand(!!saying)) return;
    gone(typed);
    saying = kept = "";
    app.sent();
  }

  return { type, put, send, keep, submitted, old, hers: (text) => hers(text) || (!!kept && plain(text) === plain(kept)), typed: () => typed, forget: () => { own = typed = saying = kept = ""; spot = 0; } };
}

module.exports = { talkBox, plain };
