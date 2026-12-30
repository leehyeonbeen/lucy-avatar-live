// The small buttons beside her legs. The window keeps the mouse to itself, so where it is and what it presses come in through over(), press() and slide().

const ICONS = { // Lucide (ISC), (c) Lucide Contributors; in part Feather (MIT), (c) Cole Bemis
  talk: ["M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", "M19 10v2a7 7 0 0 1-14 0v-2", "M12 19v3"],
  chat: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z", "M8 12h.01M12 12h.01M16 12h.01"],
  voice: ["m5 8 6 6", "m4 14 6-6 2-3", "M2 5h12", "M7 2h1", "m22 22-5-10-5 10", "M14 18h6"],
  volume: ["M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z", "M16 9a5 5 0 0 1 0 6", "M19.364 18.364a9 9 0 0 0 0-12.728"],
  speed: ["m12 14 4-4", "M3.34 19a10 10 0 1 1 17.32 0"],
  front: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
  fps: ["M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"],
  quality: ["M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"],
  size: ["M15 3h6v6", "m21 3-7 7", "m3 21 7-7", "M9 21H3v-6"],
  hide: ["M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49", "M14.084 14.158a3 3 0 0 1-4.242-4.242", "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143", "m2 2 20 20"],
};
const NAMES = { talk: "Talk", chat: "Private chat", voice: "Voice mode", volume: "Voice volume", speed: "Voice speed", front: "Face front", fps: "Frames per second", quality: "Quality", size: "Size", hide: "Hide" };
const NOTES = { hide: "Type /lucy-avatar\nto show her again" }; // the command is in plugin/init.js
const DEFAULTS = { voice: "Off", volume: "Medium", speed: "1.1", fps: "60", quality: "Medium", size: "Medium" };
const CHOICES = { // [value, word, what it is]; columns
  voice: [[["off", "Off"], ["english", "English", "Qwen3-TTS 1.7B (8-bit)"], ["korean", "Korean", "Qwen3-TTS 0.6B (bf16)"], ["adaptive", "Adaptive", "language of the reply"]], 1], // as in VOICES, plugin/speak.py
  speed: [[[0.8, "0.8"], [0.9, "0.9"], [1, "1.0"], [1.1, "1.1"], [1.2, "1.2"]], 5],
  fps: [[[15, "15"], [30, "30"], [60, "60"], [90, "90"], [120, "120"], [-1, "Auto (30–120)"]], 6],
  quality: [[["low", "Low"], ["medium", "Medium"], ["best", "Best"]], 3],
};
const SLIDERS = { volume: [0.5, 1, 1.6], size: [0.65, 1, 1.9] }; // at the ticks; settings() brings the sizes that fit the screen
const TICKS = ["Small", "Medium", "Large"], MARKS = [0, 0.25, 0.5, 0.75, 1], CATCH = 0.07; // of the slider's length: so near a tick, it is taken
const SIDES = [["talk", "chat", "voice", "volume", "speed"], ["fps", "quality", "size", "front", "hide"]];
const COMES = 0.4, STAYS = 0.6; // seconds over her before they come, and away before they go
const ASIDE = 0.22, TOP = 0.56, EDGE = 14; // metres from her middle and from the floor; points around them that still count
const HIGH = 184, WIDE = 98; // points: a column; at least this far from her middle, or what opens would cover the other column
const STYLE = `#buttons { position: fixed; inset: 0; opacity: 0; transition: opacity 0.18s; pointer-events: none; font: 700 11px/13px Menlo, monospace; text-shadow: 0 0 3px var(--deep), 0 0 2px var(--deep); }
#buttons.on { opacity: 1; }
#buttons .side { position: absolute; display: flex; flex-direction: column; gap: 6px; width: 32px; height: ${HIGH}px; }
#buttons .one { position: relative; width: 32px; height: 32px; box-sizing: border-box; border: 1px solid var(--main); border-radius: 9px; background: color-mix(in srgb, var(--deep) 60%, transparent); color: var(--soft); }
#buttons .one.lit { z-index: 1; border-color: var(--hot); color: var(--hot); box-shadow: 0 0 10px var(--main); }
#buttons svg { position: absolute; inset: 6px; width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
#buttons .more { position: absolute; top: 50%; transform: translateY(-50%); display: none; box-sizing: border-box; width: max-content; padding: 6px; border: 1px solid var(--main); border-radius: 9px; background: color-mix(in srgb, var(--deep) 45%, transparent); color: var(--soft); white-space: nowrap; text-align: center; }
#buttons .one.on { border-color: #fff; background: var(--state); color: #fff; }
#buttons .side:first-child .more { left: 36px; } #buttons .side:last-child .more { right: 36px; }
#buttons .one.lit .more { display: block; }
#buttons .more > * { display: none; } #buttons .one.open .more > * { display: grid; }
#buttons .grid { gap: 3px; margin-top: 6px; }
#buttons .grid span { padding: 5px 3px; border-radius: 5px; background: color-mix(in srgb, var(--main) 20%, transparent); color: var(--hot); }
#buttons .grid small { display: block; font-size: 9px; line-height: 11px; }
#buttons .grid span.now { background: color-mix(in srgb, var(--main) 70%, transparent); color: var(--deep); text-shadow: none; } #buttons .grid span.under { outline: 1px solid var(--hot); }
#buttons .default, #buttons .more .note { margin-top: 5px; font-size: 9px; line-height: 12px; white-space: pre; } #buttons .more .note { display: block; color: var(--hot); }
#buttons .slide { position: relative; grid-template-columns: repeat(3, 48px); padding-top: 28px; }
#buttons .rail { position: absolute; left: 24px; right: 24px; top: 15px; height: 4px; border-radius: 2px; background: linear-gradient(var(--main) 0 0) 0 / calc(var(--at) * 100%) 100% no-repeat, color-mix(in srgb, var(--main) 30%, transparent); }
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
    this.send = send; this.shown = false; this.open = this.held = null; this.came = this.left = null; this.scheme = ""; this.grip = false; this.stops = { ...SLIDERS }; this.stands = this.stood = 0;
    part("style", document.head).textContent = STYLE; this.all = part("div", document.body); this.all.id = "buttons";
    this.sides = SIDES.map((names) => {
      const side = part("div", this.all, "side");
      for (const name of names) {
        const one = part("div", side, "one"), more = part("div", one, "more"); one.dataset.name = name; more.append(NAMES[name]);
        one.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24">${ICONS[name].map((d) => `<path d="${d}"/>`).join("")}</svg>`);
        if (NOTES[name]) part("div", more, "note").textContent = NOTES[name];
        if (CHOICES[name]) this.grid(more, ...CHOICES[name]);
        if (SLIDERS[name]) this.slider(more);
        if (DEFAULTS[name]) part("div", more, "default").textContent = `Default: ${DEFAULTS[name]}`;
      }
      return side;
    });
  }

  grid(more, list, columns) {
    const grid = part("div", more, "grid"); grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    for (const [value, word, what] of list) { const e = part("span", grid); e.textContent = word; e.dataset.value = JSON.stringify(value); if (what) part("small", e).textContent = what; if (columns === 6) e.style.gridColumn = value < 0 ? "span 6" : value > 60 ? "span 3" : "span 2"; }
  }

  slider(more) {
    const slide = part("div", more, "slide"), rail = part("div", slide, "rail");
    for (const at of MARKS) part("i", rail, at % 0.5 ? "half" : "").style.left = `${at * 100}%`;
    for (const word of TICKS) part("span", slide).textContent = word;
    part("b", rail);
  }

  // scale: points a metre; floor, ground: how far down her soles and the bottom of her box are
  place(scale, floor, ground) {
    this.last = [scale, floor, ground];
    if (!this.still) this.spot = [Math.max(WIDE, ASIDE * scale), ground - floor + Math.max(HIGH, TOP * scale)];
    const [aside, high] = this.spot; this.sides.forEach((side, n) => { side.style.left = `${Math.round(window.innerWidth / 2 + (n ? 1 : -1) * aside - 16)}px`; side.style.top = `${Math.round(ground - high + (this.still ? this.stands - this.stood : 0))}px`; });
  }

  // Where the bottom of her box is on the screen, in points: at its upper edge she is pushed down as she grows.
  stand(at) { this.stands = at; if (this.still) this.place(...this.last); }

  // What is chosen now, by the name of the button. sizes: at the ticks
  settings(now) {
    if (now.sizes) this.stops.size = now.sizes;
    for (const e of this.all.querySelectorAll(".grid span")) e.classList.toggle("now", now[e.closest(".one").dataset.name] === JSON.parse(e.dataset.value));
    for (const name of Object.keys(SLIDERS)) { const one = this.all.querySelector(`[data-name=${name}]`); if (one !== this.held && now[name]) this.knob(one, inPoints(this.stops[name], now[name])); }
  }

  // doing: what Talk does, or "" while it is off
  talks(doing, colour) {
    const one = this.all.querySelector("[data-name=talk]"); one.classList.toggle("on", !!doing);
    one.style.setProperty("--state", colour); one.querySelector(".more").textContent = doing || NAMES.talk;
  }

  knob(one, at) {
    one.style.setProperty("--at", at); one.querySelectorAll(".slide span").forEach((e, n) => e.classList.toggle("now", Math.abs(at - n / 2) < 0.02));
  }

  // Returns whether a button is there. her: whether she is under the mouse
  over(x, y, her, now, colours) {
    const at = this.shown ? document.elementFromPoint(x, y) : null, under = at?.closest("#buttons .one") || this.held;
    const [a, b] = this.sides.map((side) => side.getBoundingClientRect()), near = this.shown && x > a.left - EDGE && x < b.right + EDGE && y > a.top - EDGE && y < a.bottom + EDGE;
    if (her || under || near) { this.left = null; this.came ??= now; if (now - this.came > COMES) this.show(true); } else { this.came = null; this.left ??= now; if (now - this.left > STAYS) this.show(false); }
    this.grip = !!at?.closest("#buttons .slide"); if (!this.shown) return false;
    if (colours !== this.scheme) { this.scheme = colours; for (const name of ["main", "soft", "deep", "hot"]) this.all.style.setProperty("--" + name, colours[name]); }
    const one = this.held || under, choice = at?.closest("#buttons .grid span");
    if (one && this.open && one !== this.open) this.unfold(null);
    for (const e of this.all.querySelectorAll(".one")) e.classList.toggle("lit", e === one || e === this.open);
    for (const e of this.all.querySelectorAll(".grid span")) e.classList.toggle("under", e === choice);
    return !!under;
  }

  show(on) { if (on === this.shown) return; this.shown = on; this.all.classList.toggle("on", on); if (on) { this.still = false; this.place(...this.last); this.send("settings", null); } else this.unfold(null); }

  unfold(one) { this.open?.classList.remove("open"); this.open = one; one?.classList.add("open"); }

  // Returns whether a button was pressed.
  press(x, y) {
    if (!this.shown) return false;
    const at = document.elementFromPoint(x, y), one = at?.closest("#buttons .one"), choice = at?.closest("#buttons .grid span");
    if (!one) { this.unfold(null); return false; }
    const name = one.dataset.name;
    if (choice) this.send(name, JSON.parse(choice.dataset.value)); else if (at.closest(".more")) return true; else if (DEFAULTS[name]) this.unfold(this.open === one ? null : one); else this.send(name, null);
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
