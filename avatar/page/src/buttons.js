// The small buttons beside her legs. The window keeps the mouse to itself, so where it is and what it presses come in through over(), press() and slide().

export const PRIVATE = "#7854bf"; // as in App.swift
const ICONS = { // Lucide (ISC), (c) Lucide Contributors; in part Feather (MIT), (c) Cole Bemis
  talk: ["M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", "M19 10v2a7 7 0 0 1-14 0v-2", "M12 19v3"],
  chat: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z", "M8 12h.01M12 12h.01M16 12h.01"],
  private: ["M8 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", "M14 9.5V11a6 6 0 0 1-12 0V9.5", "M8 17v4", "M15 17h7v5h-7z", "M16.5 17v-2a2 2 0 0 1 4 0v2"], // two of them together
  voice: ["m5 8 6 6", "m4 14 6-6 2-3", "M2 5h12", "M7 2h1", "m22 22-5-10-5 10", "M14 18h6"],
  volume: ["M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z", "M16 9a5 5 0 0 1 0 6", "M19.364 18.364a9 9 0 0 0 0-12.728"],
  speed: ["m12 14 4-4", "M3.34 19a10 10 0 1 1 17.32 0"],
  front: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
  pause: ["M10 2h4", "m12 14 3-3", "M4 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0"],
  fps: ["M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"],
  quality: ["M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"],
  size: ["M15 3h6v6", "m21 3-7 7", "m3 21 7-7", "M9 21H3v-6"],
  hide: ["M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49", "M14.084 14.158a3 3 0 0 1-4.242-4.242", "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143", "m2 2 20 20"],
};
const NAMES = { talk: "Talk", private: "Private talk", chat: "Open private chat log", voice: "Voice language", volume: "Voice volume", speed: "Voice speed", front: "Face front", pause: "Pause before sending", fps: "Frames per second", quality: "Rendering", size: "Size", hide: "Hide" };
const DEFAULTS = { volume: "Medium", speed: "1.0", pause: "3 s", fps: "Auto", quality: "Best", size: "Medium" };
const ABOUT = { voice: "Qwen3-TTS 1.7B (bf16)" }; // as in VOICES, apps/common/speak.py
const NOTES = { talk: "Speak to your session\ninstead of typing", private: "Chat with Lucy alone,\nnot with the session", fps: "Never goes above your\nscreen's refresh rate", pause: "Enter sends at once,\nat any time" };
const CHOICES = { // [value, word, what it is]; columns
  voice: [[["off", "Off"], ["english", "English"], ["english-ja", "English (JP tone)"], ["japanese", "Japanese"], ["korean", "Korean"], ["adaptive", "Adaptive", "language of the reply"]], 1],
  pause: [[[1, "1 s"], [3, "3 s"], [5, "5 s"], [10, "10 s"], [0, "Enter only"]], 2],
  fps: [[[15, "15"], [30, "30"], [60, "60"], [90, "90"], [120, "120"], [-1, "Auto (30–120)"]], 6],
  quality: [[["low", "Low"], ["medium", "Medium"], ["best", "Best"]], 3],
};
const BELOW = { voice: [["adaptive", "Adaptive's English", [["english", "English"], ["english-ja", "JP tone"]]], ["translate", "Translate", [[false, "Off"], [true, "On"]], "To the language of\nyour last request"]] }; // under the choices: name, title, [value, word], note
const SLIDERS = { volume: [0, 1, 1.6], speed: [0.8, 1, 1.2], size: [0.65, 1, 1.9] }; // at the ticks; settings() brings the sizes that fit the screen
const TICKS = ["Small", "Medium", "Large"], NUMBERS = { volume: ["Off", "Medium", "Large"], speed: ["0.8", "1.0", "1.2"] }, MARKS = [0, 0.25, 0.5, 0.75, 1], CATCH = 0.07; // of the slider's length: so near a tick, it is taken
const SIDES = [["talk", "private", "chat", "voice", "volume", "speed"], ["pause", "fps", "quality", "size", "front", "hide"]];
const STAYS = 0.08; // seconds away before they go: or they would blink at the gaps of her hair
const ASIDE = 0.22, TOP = 0.56, EDGE = 14; // metres from her middle and from the floor; points around them that still count
const HIGH = 246, WIDE = 114; // points: a column; at least this far from her middle, or what opens would cover the other column
const STYLE = `#buttons { position: fixed; inset: 0; opacity: 0; transition: var(--fades), opacity 0.2s ease-out; pointer-events: none; font: 700 13px/16px Menlo, monospace; text-shadow: 0 0 3px var(--deep), 0 0 2px var(--deep); }
#buttons.on { opacity: 1; }
#buttons .side { position: absolute; display: flex; flex-direction: column; gap: 6px; width: 36px; height: ${HIGH}px; }
#buttons .one { transition: --state 0.35s; position: relative; width: 36px; height: 36px; box-sizing: border-box; border: 1px solid var(--main); border-radius: 9px; background: color-mix(in srgb, var(--deep) 82%, transparent); color: var(--soft); }
#buttons .one.lit { z-index: 1; border-color: var(--hot); color: var(--hot); box-shadow: 0 0 10px var(--main); }
#buttons svg { position: absolute; inset: 7px; width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
#buttons .more { position: absolute; top: 50%; transform: translateY(-50%); display: none; box-sizing: border-box; width: max-content; padding: 6px; border: 1px solid var(--main); border-radius: 9px; background: color-mix(in srgb, var(--deep) 82%, transparent); color: var(--soft); white-space: nowrap; text-align: center; }
#buttons .one[data-name=voice] .more { font-size: 12px; }
#buttons .one.on { border-color: #fff; background: var(--state); color: #fff; } #buttons .one.reads { border-color: var(--state); color: var(--state); }
#buttons .side:first-child .more { left: 40px; } #buttons .side:last-child .more { right: 40px; }
#buttons .one:last-child .more { top: auto; bottom: -1px; transform: none; }
#buttons .one.lit .more, #buttons .one.open .more { display: block; }
#buttons .more > * { display: none; } #buttons .one.open .more > * { display: grid; }
#buttons .grid { gap: 3px; margin-top: 6px; }
#buttons .grid span { padding: 5px 3px; border-radius: 5px; background: color-mix(in srgb, var(--main) 20%, transparent); color: var(--hot); }
#buttons .grid small { display: block; font-size: 11px; line-height: 13px; }
#buttons .grid span.now { background: color-mix(in srgb, var(--main) 70%, transparent); color: var(--deep); text-shadow: none; } #buttons .grid span.under { outline: 1px solid var(--hot); }
#buttons .default, #buttons .more .note { margin-top: 5px; font-size: 11px; line-height: 14px; white-space: pre; } #buttons .more .note:not(:empty) { display: block; color: var(--hot); }
#buttons .one:not(.open) .more .below { display: none; }
#buttons .slide { position: relative; grid-template-columns: repeat(3, 54px); padding-top: 28px; }
#buttons .rail { position: absolute; left: 27px; right: 27px; top: 15px; height: 4px; border-radius: 2px; background: linear-gradient(var(--main) 0 0) 0 / calc(var(--at) * 100%) 100% no-repeat, color-mix(in srgb, var(--main) 30%, transparent); }
#buttons .rail i { position: absolute; top: -3px; width: 2px; height: 10px; margin-left: -1px; border-radius: 1px; background: var(--soft); }
#buttons .rail i.half { top: -1px; height: 6px; }
#buttons .rail b { position: absolute; left: calc(var(--at) * 100%); top: -5px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--hot); box-shadow: 0 0 6px var(--main); }
#buttons .slide span.now { color: var(--hot); }
#buttons.on .one, #buttons.on .one.open .more { pointer-events: auto; }`;

const part = (kind, inside, name) => { const e = document.createElement(kind); if (name) e.className = name; inside.append(e); return e; };
const inPoints = ([a, b, c], value) => Math.max(0, Math.min(1, value <= b ? (value - a) / (b - a) / 2 : 0.5 + (value - b) / (c - b) / 2)), atPoint = ([a, b, c], at) => (at <= 0.5 ? a + (b - a) * at * 2 : b + (c - b) * (at - 0.5) * 2);

export class Buttons {
  // send: takes the name of a button and the value that was chosen
  constructor(send) {
    this.send = send; this.shown = false; this.open = this.held = null; this.left = null; this.scheme = ""; this.grip = false; this.stops = { ...SLIDERS }; this.stands = this.stood = 0; this.alone = false; this.does = ["", "", false];
    part("style", document.head).textContent = STYLE; this.all = part("div", document.body); this.all.id = "buttons";
    this.sides = SIDES.map((names) => {
      const side = part("div", this.all, "side");
      for (const name of names) {
        const one = part("div", side, "one"), more = part("div", one, "more"); one.dataset.name = name; more.append(NAMES[name]);
        one.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24">${ICONS[name].map((d) => `<path d="${d}"/>`).join("")}</svg>`);
        if (NOTES[name] || name === "hide") part("div", more, "note").textContent = NOTES[name] || ""; // for hide settings() brings it: how to show her again
        if (ABOUT[name]) part("div", more, "default").textContent = ABOUT[name];
        if (CHOICES[name]) this.grid(more, name, ...CHOICES[name]);
        for (const [below, title, list, note] of BELOW[name] || []) { part("div", more, "default").textContent = title; this.grid(more, below, list, 2); if (note) part("div", more, "note below").textContent = note; }
        if (SLIDERS[name]) this.slider(more, NUMBERS[name] || TICKS);
        if (DEFAULTS[name]) part("div", more, "default").textContent = `Default: ${DEFAULTS[name]}`;
      }
      return side;
    });
  }

  // name: of what is sent and set
  grid(more, name, list, columns) {
    const grid = part("div", more, "grid"); grid.dataset.name = name; grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    for (const [value, word, what] of list) { const e = part("span", grid); e.textContent = word; e.dataset.value = JSON.stringify(value); if (what) part("small", e).textContent = what; if (columns === 6) e.style.gridColumn = value < 0 ? "span 6" : value > 60 ? "span 3" : "span 2"; if (columns === 2 && list.length % 2 && value === list[list.length - 1][0]) e.style.gridColumn = "span 2"; } // the one left over fills its row
  }

  slider(more, words) {
    const slide = part("div", more, "slide"), rail = part("div", slide, "rail");
    for (const at of MARKS) part("i", rail, at % 0.5 ? "half" : "").style.left = `${at * 100}%`;
    for (const word of words) part("span", slide).textContent = word;
    part("b", rail);
  }

  // scale: points a metre; floor, ground: how far down her soles and the bottom of her box are; tall: how high she is, in points
  place(scale, floor, ground, tall = 0) {
    this.last = [scale, floor, ground, tall];
    if (!this.still) this.spot = [Math.max(WIDE, ASIDE * scale), ground - floor + Math.max(HIGH, TOP * scale)];
    const [aside, high] = this.spot; this.sides.forEach((side, n) => { side.style.left = `${Math.round(window.innerWidth / 2 + (n ? 1 : -1) * aside - 18)}px`; side.style.top = `${Math.round(ground - high + (this.still ? this.stands - this.stood : 0))}px`; });
  }

  // Where the bottom of her box is on the screen, in points: at its upper edge she is pushed down as she grows.
  stand(at) { this.stands = at; if (this.still) this.place(...this.last); }

  // What is chosen now, by the name of the button. sizes: at the ticks
  settings(now) {
    if (now.sizes) this.stops.size = now.sizes;
    if (now.hide !== undefined) this.all.querySelector("[data-name=hide] .note").textContent = now.hide;
    for (const e of this.all.querySelectorAll(".grid span")) e.classList.toggle("now", now[e.closest(".grid").dataset.name] === JSON.parse(e.dataset.value));
    for (const name of Object.keys(SLIDERS)) { const one = this.all.querySelector(`[data-name=${name}]`); if (one !== this.held && now[name] != null) this.knob(one, inPoints(this.stops[name], now[name])); }
  }

  // doing: what Talk does, or "" while it is off
  talks(doing, colour, talk) {
    this.does = [doing, colour, talk];
    for (const name of ["talk", "private"]) {
      const one = this.all.querySelector(`[data-name=${name}]`), its = !!doing && this.alone === (name === "private"); one.classList.toggle("on", its && talk); one.classList.toggle("reads", its && !talk);
      one.style.setProperty("--state", colour);
    }
  }

  // open: the window of the private chat; alone: she is there, with or without it
  inChat(open, alone) {
    this.alone = alone; this.talks(...this.does);
    const one = this.all.querySelector("[data-name=chat]"); one.classList.toggle("on", open); one.style.setProperty("--state", PRIVATE);
    one.querySelector(".more").textContent = open ? "Close private chat log" : NAMES.chat;
  }

  knob(one, at) {
    one.style.setProperty("--at", at); one.querySelectorAll(".slide span").forEach((e, n) => e.classList.toggle("now", Math.abs(at - n / 2) < 0.02));
  }

  // Returns whether a button is there. her: whether she is under the mouse. They come where she stands, from one column to the other and from her head to the floor.
  over(x, y, her, now, colours) {
    const at = this.shown ? document.elementFromPoint(x, y) : null, under = at?.closest("#buttons .one") || this.held;
    const [a, b] = this.sides.map((side) => side.getBoundingClientRect()), [, floor, ground, tall] = this.last, near = x > a.left - EDGE && x < b.right + EDGE && y > Math.min(a.top - EDGE, floor - tall) && y < Math.max(a.bottom + EDGE, ground);
    if (her || under || near) { this.left = null; this.show(true); } else { this.left ??= now; if (now - this.left > STAYS) this.show(false); }
    this.grip = !!at?.closest("#buttons .slide"); if (!this.shown) return false;
    if (colours !== this.scheme) { this.scheme = colours; for (const name of ["main", "soft", "deep", "hot"]) this.all.style.setProperty("--" + name, colours[name]); }
    const one = this.held || under, choice = at?.closest("#buttons .grid span");
    if (one && this.open && one !== this.open) this.unfold(null);
    for (const e of this.all.querySelectorAll(".one")) e.classList.toggle("lit", e === one || e === this.open);
    for (const e of this.all.querySelectorAll(".grid span")) e.classList.toggle("under", e === choice);
    return !!under || this.beside(x, y);
  }

  // Whether it is in a column, the gaps between the buttons too: a click there would go to what is behind.
  beside(x, y) { return this.shown && this.sides.some((side) => { const r = side.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); }

  show(on) { if (on === this.shown) return; this.shown = on; this.all.classList.toggle("on", on); if (on) { this.unfold(null); this.still = false; this.place(...this.last); this.send("settings", null); } }

  unfold(one) { if (this.open) { this.open.classList.remove("open"); this.open.querySelector(".more").style.marginTop = ""; } this.open = one; one?.classList.add("open"); if (one) this.fit(one.querySelector(".more")); }

  // What opens is moved until all of it is in the window, and none of it under the last button of its column.
  fit(more) {
    more.style.marginTop = ""; const { top, bottom } = more.getBoundingClientRect(), floor = Math.min(window.innerHeight - 4, more.closest(".side").getBoundingClientRect().bottom);
    more.style.marginTop = `${Math.max(4 - top, Math.min(0, floor - bottom))}px`;
  }

  // Returns whether a button was pressed.
  press(x, y) {
    if (!this.shown) return false;
    const at = document.elementFromPoint(x, y), one = at?.closest("#buttons .one"), choice = at?.closest("#buttons .grid span");
    if (!one) { this.unfold(null); return this.beside(x, y); }
    const name = one.dataset.name;
    if (choice) this.send(choice.closest(".grid").dataset.name, JSON.parse(choice.dataset.value)); else if (at.closest(".more")) return true; else if (CHOICES[name] || SLIDERS[name]) this.unfold(this.open === one ? null : one); else this.send(name, null);
    return true;
  }

  // done: whether the knob is let go. She grows about her feet: the columns keep their distance to them, or the slider would leave the mouse.
  slide(x, y, done) {
    this.held ||= document.elementFromPoint(x, y)?.closest("#buttons .slide")?.closest(".one"); if (!this.held) return;
    const one = this.held, name = one.dataset.name, r = one.querySelector(".rail").getBoundingClientRect(); let at = Math.max(0, Math.min(1, (x - r.left) / r.width));
    for (const tick of MARKS) if (Math.abs(at - tick) < CATCH) at = tick;
    if (name === "size" && !this.still) { this.still = true; this.stood = this.stands; } const value = Math.round(atPoint(this.stops[name], at) * 100) / 100, sent = this.sent; this.knob(one, at);
    if (done) { this.held = this.sent = null; this.send(name, value); } else if (value !== sent) { this.sent = value; this.send(name, value); }
  }
}
