// Over her head: what she is saying, over that what her voice does, then what the user has said so far, and the name of the session. A click stops what she says or is about to say.
import * as THREE from "three";
import { gain, position } from "../shared.js";
import { PALETTES } from "./palettes.js";

const MAIN = "var(--main)", DEEP = "var(--deep)", HOT = "var(--hot)", tinted = (colour, share) => `color-mix(in srgb, ${colour} ${share}%, transparent)`;
const FONT = `Menlo, "Apple SD Gothic Neo", monospace`;
const SOFT = 0.35; // seconds from one colour to the next
const STYLE = `${["state", "main", "soft", "deep", "hot"].map((name) => `@property --${name} { syntax: "<color>"; inherits: true; initial-value: #12a594; }`).join(" ")}
#caption, #voicing, #session, #hears, #buttons { --fades: --state ${SOFT}s, --main ${SOFT}s, --soft ${SOFT}s, --deep ${SOFT}s, --hot ${SOFT}s; }
#voicing, #hears { --fades: --state 0.12s; } /* as fast as the words: a new one in the old colour looks wrong */
#caption { position: fixed; left: 0; top: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; min-height: 2.5em;
  border: 1.5px solid ${MAIN}; border-radius: 0.9em; color: ${HOT}; font: 700 15px/1.3 ${FONT}; word-spacing: -0.2em; text-align: center; text-shadow: 0 0 0.5em ${tinted(MAIN, 70)};
  background: repeating-linear-gradient(${tinted(MAIN, 11)} 0 1px, transparent 1px 3px), linear-gradient(${tinted(MAIN, 26)}, ${tinted(MAIN, 6)}), ${tinted(DEEP, 82)}; box-shadow: 0 0 0.9em ${tinted(MAIN, 55)}, inset 0 0 1em ${tinted(MAIN, 25)};
  word-break: keep-all; overflow-wrap: anywhere; text-wrap: balance; pointer-events: none; opacity: 0; scale: 0.8; transform-origin: 50% 100%; transition: var(--fades), opacity 0.22s, scale 0.2s cubic-bezier(0.3, 1.5, 0.6, 1); }
#caption.on { opacity: 1; scale: 1; transition: var(--fades), opacity 0.22s, scale 0.2s cubic-bezier(0.3, 1.5, 0.6, 1), width 0.24s ease-out, height 0.24s ease-out; }
#caption span { flex: none; max-width: calc(min(20em, 100vw - 8px) - 1.9em - 3px); }
#caption.on .comes { animation: comes 0.16s ease-out 0.08s both; } #caption .goes { position: absolute; animation: goes 0.09s ease-in both; } @keyframes comes { from { opacity: 0; } } @keyframes goes { to { opacity: 0; } }
#caption .japanese { font-family: Menlo, "Hiragino Sans", monospace; }
#caption::after { content: ""; position: absolute; left: 50%; top: calc(100% + 1px); width: 1.1em; height: 0.6em; margin-left: -0.55em; background: linear-gradient(${tinted(MAIN, 95)}, ${tinted(MAIN, 25)}); clip-path: polygon(0 0, 100% 0, 50% 100%); }
#caption.under::before { content: ""; position: absolute; right: -0.6em; top: -0.6em; width: 1.5em; height: 1.5em; box-sizing: border-box; border: 1.5px solid ${HOT}; border-radius: 50%; background: linear-gradient(#fff 0 0) center / 0.5em 0.5em no-repeat #e5484d; }
#voicing { position: fixed; left: 0; top: 0; z-index: 1; box-sizing: border-box; overflow: hidden; display: flex; align-items: center; gap: 7px; padding: 6px 12px; --glow: 0; border: 1.5px solid color-mix(in srgb, var(--state), #fff calc(52% * var(--glow))); border-radius: 14px; background: color-mix(in srgb, color-mix(in srgb, var(--state) calc(38% + 18% * var(--glow)), #05080c) 66%, transparent);
  box-shadow: 0 0 calc(9px + 13.5px * var(--glow)) calc(2.5px * var(--glow)) color-mix(in srgb, var(--state) calc(55% + 40% * var(--glow)), transparent), inset 0 0 calc(8.5px * var(--glow)) color-mix(in srgb, var(--state) 62%, transparent); color: #fff;
  font: 700 12px/14px ${FONT}; word-spacing: -0.2em; white-space: nowrap; pointer-events: none; opacity: 0; transition: var(--fades), opacity 0.22s; }
#voicing.on { opacity: 1; } #voicing.under { border-color: #fff; box-shadow: 0 0 10px var(--state); }
#voicing em { font-style: normal; } #voicing div { position: relative; flex: none; display: flex; align-items: center; justify-content: space-between; width: 14px; height: 14px; }
#voicing i { width: 2px; height: 12px; border-radius: 1px; background: color-mix(in srgb, var(--state) 70%, #fff); }
#voicing.dots i { width: 3.5px; height: 3.5px; border-radius: 50%; } #voicing.dots i:last-child, #voicing.bare div { display: none; } #voicing.dots div { justify-content: space-around; }
#voicing svg { display: none; position: absolute; inset: 0; width: 14px; height: 14px; fill: color-mix(in srgb, var(--state) 70%, #fff); } #voicing.spins i { display: none; } #voicing.spins svg { display: block; }
#voicing b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 7px; visibility: hidden; } #voicing b::before { content: ""; width: 9px; height: 9px; border-radius: 2px; background: #fff; }
#session { position: fixed; left: 0; top: 0; box-sizing: border-box; max-width: min(230px, 100vw - 8px); padding: 3px 10px; border: 1.5px solid ${MAIN}; border-radius: 12.5px; background: color-mix(in srgb, color-mix(in srgb, ${MAIN} 30%, ${DEEP}) 85%, transparent); color: ${HOT}; font: 700 12px/16px ${FONT}; word-spacing: -0.2em; white-space: nowrap; display: flex; align-items: center; gap: 5px; pointer-events: none; transition: var(--fades); } #session:empty { display: none; }
#hears { position: fixed; left: 0; top: 0; box-sizing: border-box; border: 1.5px solid var(--state); border-radius: 12px; background: color-mix(in srgb, color-mix(in srgb, var(--state) 22%, #05080c) 86%, transparent); color: #fff; font: 700 13px/18px ${FONT}; word-spacing: -0.2em; pointer-events: none; opacity: 0; scale: 0.9; transform-origin: 50% 100%; transition: opacity 0.22s ease-in, scale 0.22s ease-in; }
#hears.on { opacity: 1; scale: 1; transition: var(--fades), opacity 0.22s ease-out, scale 0.28s cubic-bezier(0.2, 0.9, 0.3, 1), width 0.28s cubic-bezier(0.2, 0.9, 0.3, 1), height 0.28s cubic-bezier(0.2, 0.9, 0.3, 1); }
#hears div { position: absolute; inset: 4px 10px; overflow: hidden; } #hears p { position: absolute; left: 0; bottom: 0; margin: 0; width: max-content; max-width: min(284px, 100vw - 31px); word-break: keep-all; overflow-wrap: anywhere; }
#hears i { font-style: normal; animation: comes 0.25s ease-out both; }
#session svg { flex: none; width: 13px; height: 13px; } #session span { position: relative; top: 0.5px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
#voicing.under b { visibility: visible; } #voicing.under div, #voicing.under span { visibility: hidden; }`;
const LONG = 16; // letters
const PACE = 0.165; // seconds a Korean syllable takes
const letters = (text) => (text.match(/[가-힣]/g) || []).length + 0.38 * (text.match(/[a-z0-9]/gi) || []).length + 0.8 * (text.match(/[ぁ-ヿ]/g) || []).length + 1.6 * (text.match(/[一-鿿]/g) || []).length;

function parts(text) {
  const out = [];
  for (const part of text.trim().split(/(?<=[.!?…,])\s+|(?<=[。、！？])(?=.)/)) {
    const words = part.split(" "), half = letters(part) / 2; let cut = 0;
    if (letters(part) > LONG && words.length > 1) { let best = 1e9; for (let i = 1, n = 0; i < words.length; i++) { n += letters(words[i - 1]); if (Math.abs(n - half) < best) { best = Math.abs(n - half); cut = i; } } }
    for (const piece of cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [part]) { if (out.length && letters(out[out.length - 1]) < 4) out[out.length - 1] += (/[。、！？]$/.test(out[out.length - 1]) ? "" : " ") + piece; else out.push(piece); }
  }
  return out;
}

// A line of Japanese ends only before a word that is not in hiragana; within what is too long for a line, before any word of two letters.
const WORDS = new Intl.Segmenter("ja", { granularity: "word" });
const lined = (text) => (/[ぁ-ヿ]/.test(text) ? text.split(/(?<=[ぁ-ん])(?=[ァ-ヶ一-鿿])/).map((part) => (part.length > 8 ? [...WORDS.segment(part)].map(({ segment, index }) => (index && segment.length > 1 && part[index - 1] !== "っ" ? "\u200b" : "") + segment).join("") : part)).join("\u200b") : text);

const LINGERS = 1.2; // seconds beyond those it takes to say: it is read to its end
const HAIR = 0.231; // metres from the bone of her head to the top of it
const ABOVE = 9, SAID = 16; // points over that at any size of her: the sign, and what she says with its point below
const STOPS = ["writing", "voicing", "speaking"], STILL = ["listening", "transcribing", "typed"]; // states
const DOTS = ["working"], BARE = ["waiting"], SPINS = ["coding"]; // states with three dots that hop for bars, as what she thinks has them, with nothing, and with five dots that run round after each other, close at the top and apart on the way (the owner chose them over spokes, a ring and three dots)
const ROUND = 1.65, APART = 0.11; // the seconds of a round (1.5 was too fast, 1.8 a little slow), and how far behind the one before it each dot runs, in rounds: 0.075 was too close

const SVG = "http://www.w3.org/2000/svg", put = (what, all) => { for (const name in all) what.setAttribute(name, all[name]); return what; };
function icon({ paths, line }) {
  const drawn = put(document.createElementNS(SVG, "svg"), { viewBox: "0 0 24 24", fill: "none", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  drawn.append(...paths.map(([d, colour]) => put(document.createElementNS(SVG, "path"), { d, [line ? "stroke" : "fill"]: colour }))); return drawn;
}

const paint = (box, colours) => { for (const name of ["main", "deep", "hot"]) box.style.setProperty("--" + name, colours[name]); };

export class Caption {
  constructor(body) {
    this.body = body; this.text = ""; this.since = 0; this.list = []; this.voiced = 0; this.stays = LINGERS;
    document.head.append(Object.assign(document.createElement("style"), { textContent: STYLE }));
    this.box = Object.assign(document.createElement("div"), { id: "caption" }); document.body.append(this.box); this.words = document.createElement("span");
    this.put = this.was = null; this.rise = 0; // rise: how far the sign is over its place, for what she says; was: where that place was
    this.doing = ""; this.sign = Object.assign(document.createElement("div"), { id: "voicing", innerHTML: `<div><svg viewBox="-7 -7 14 14">${"<circle/>".repeat(5)}</svg><i></i><i></i><i></i><i></i></div><span></span><b>Stop</b>` }); document.body.append(this.sign);
    this.heard = Object.assign(document.createElement("div"), { id: "hears", innerHTML: "<div><p></p></div>" }); document.body.append(this.heard); this.room = 0; this.hearing = -1; // room: what it takes over the sign
    this.title = Object.assign(document.createElement("div"), { id: "session" }); this.lift = 0; document.body.append(this.title);
  }

  // Where what is read stands, each [left, top, width, height, radius of its corners] in points: the window blurs what is under it there.
  read() {
    return [this.box, this.sign, this.heard, this.title].map((one) => [one, getComputedStyle(one)]).filter(([one, style]) => one.offsetWidth && style.opacity > 0.5)
      .map(([one, style]) => { const at = one.getBoundingClientRect(); return [at.left, at.top, at.width, at.height, parseFloat(style.borderTopLeftRadius) || 0].map((n) => Math.round(n * 2) / 2); });
  }

  // silent: timed as if she spoke; her voice tells each part when it comes
  // alarm: it tells of something wrong
  say(text, time, silent = false, alarm = false) { this.alarm = alarm; this.list = silent ? parts(text) : [text.trim()]; this.voiced = 0; this.since = time; this.silent = silent; this.stays = Math.max(2, letters(text) * PACE + LINGERS); this.show(0); }

  named(name, icons) {
    const now = JSON.stringify([name, icons]); if (now === this.titled) return;
    this.titled = now; this.title.replaceChildren(...(name ? [...icons.map(icon), Object.assign(document.createElement("span"), { textContent: name })] : []));
  }

  // Its last two lines are seen.
  // What stays as it was does not move: the box grows to the right size about it, a new line pushes the others up, and only new words fade in.
  hears(text) {
    const box = this.heard, words = box.querySelector("p"), there = box.classList.contains("on"), was = there ? words.textContent : ""; if (!text) return box.classList.remove("on"); if (text === was) return;
    let same = 0; while (same < was.length && was[same] === text[same]) same++;
    const high = words.offsetHeight; words.replaceChildren(text.slice(0, same), Object.assign(document.createElement("i"), { textContent: text.slice(same) }));
    // As wide as the two lines that are seen: a text that was broken into lines leaves room beside them.
    const range = document.createRange(); range.selectNodeContents(words);
    const all = words.getBoundingClientRect(), scale = all.width / words.offsetWidth, wide = Math.max(...[...range.getClientRects()].filter((line) => line.bottom > all.bottom - 30 * scale).map((line) => line.right - all.left)) / scale;
    box.style.width = `${Math.ceil(wide) + 23}px`; box.style.height = `${Math.min(36, words.offsetHeight) + 11}px`;
    if (!there) { void box.offsetWidth; box.classList.add("on"); }
    else if (words.offsetHeight !== high) words.animate([{ transform: `translateY(${words.offsetHeight - high}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
  }

  // text: what her voice is doing, or what the session is; name: of the session, always there; talk: whether Talk is on
  voicing(text, name = "", state = "", colour = "", icons = [], talk = false) { this.doing = text && state; this.talk = talk; this.named(name, icons); if (!["hearing", "transcribing"].includes(state)) this.hears(""); else if (!this.silent) this.text = ""; // the user speaks
    if (!text) return;
    const words = this.sign.querySelector("span"), was = this.sign.offsetWidth, there = this.sign.classList.contains("on"); for (const one of [this.sign, this.heard]) one.style.setProperty("--state", colour); this.sign.classList.toggle("dots", DOTS.includes(state)); this.sign.classList.toggle("bare", BARE.includes(state)); this.sign.classList.toggle("spins", SPINS.includes(state)); if (words.textContent === text) return;
    const old = words.textContent, more = Object.assign(document.createElement("em"), { textContent: text.startsWith(old) ? text.slice(old.length) : old.startsWith(text) ? "" : text }); // what was there already stays as it is
    this.grows?.cancel(); words.replaceChildren(text.slice(0, text.length - more.textContent.length), more); if (!there) return;
    this.grows = this.sign.animate([{ width: `${was}px` }, { width: `${this.sign.offsetWidth}px` }], { duration: 150, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" }); more.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 110, easing: "ease-out" });
  }

  // Returns whether what can be stopped is there.
  over(x, y) {
    const inside = (e) => { const r = e.getBoundingClientRect(); return x > r.left - 4 && x < r.right + 4 && y > r.top - 4 && y < r.bottom + 4; }, there = STOPS.includes(this.doing) && [this.text && this.box, this.sign].find((e) => e && inside(e));
    for (const e of [this.box, this.sign]) e.classList.toggle("under", e === there); return !!there;
  }

  // What was there fades while the box takes its new size.
  show(n) {
    this.at = n; const was = this.text; this.text = this.list[n] || ""; if (!this.text || this.text === was) return;
    this.box.querySelector(".goes")?.remove();
    if (was) { const old = this.words; old.className = `${old.classList.contains("japanese") ? "japanese " : ""}goes`; old.addEventListener("animationend", () => old.remove()); } else this.words.remove();
    this.words = Object.assign(document.createElement("span"), { textContent: lined(this.text), className: `${was ? "comes" : ""}${/[ぁ-ヿ]/.test(this.text) ? " japanese" : ""}` }); this.box.append(this.words);
  }

  // Text in two lines leaves a box as wide as it may get.
  fit() {
    this.words.style.width = "";
    const words = document.createRange(); words.selectNodeContents(this.words);
    const scale = this.words.getBoundingClientRect().width / this.words.offsetWidth, wide = Math.ceil(words.getBoundingClientRect().width / scale) + 1;
    this.words.style.width = `${wide}px`;
    this.box.style.width = `calc(${wide}px + 1.9em + 3px)`; this.box.style.height = `calc(${this.words.offsetHeight}px + 1em + 3px)`; // with its border
    void this.box.offsetWidth; // or a box that was away would grow out of its last size
  }

  // colours: of what she works with; none: those of talk, or of the private chat if she is in it (alone); around: those of the name
  update(dt, time, speaking, level, camera, bubble, colours, around) {
    const c = this.alarm ? PALETTES.alarm : colours || (this.alone ? PALETTES.private : PALETTES.talk); if (c !== this.colours) { this.colours = c; paint(this.box, c); }
    if (around !== this.around) { this.around = around; paint(this.title, around); }
    if (this.silent || level > 0.05) this.voiced += dt;
    let n = 0; for (let said = 0; n < this.list.length - 1 && this.voiced > (said += letters(this.list[n])) * PACE; n++);
    if (n !== this.at && this.list.length) this.show(n);
    if (!speaking && time - this.since > this.stays) this.text = "";
    if (!this.text) this.alarm = false;
    if (this.text) {
      const fits = `${innerWidth} ${innerHeight} ${this.text}`; if (fits !== this.fits) { this.fits = fits; this.fit(); }
    }
    const title = this.title.textContent;
    this.box.classList.toggle("on", !!this.text); this.sign.classList.toggle("on", !!this.doing); if (!this.text && !this.doing && !title) { this.put = this.was = null; this.rise = this.lift = this.room = 0; return; }
    // Talk is on: it glows, slowly, over the name too. It never goes dark between two swells, and comes and goes softly with Talk.
    const swell = 0.5 - 0.5 * Math.cos(time * 2.1); this.lit = (this.lit || 0) + ((this.talk && this.doing ? 1 : 0) - (this.lit || 0)) * (1 - Math.exp(-dt * 3));
    const glow = (this.lit * (0.3 + 0.7 * swell * swell * (3 - 2 * swell))).toFixed(3); if (glow !== this.glow) { this.glow = glow; this.sign.style.setProperty("--glow", glow); }
    if (SPINS.includes(this.doing)) {
      this.sign.querySelectorAll("circle").forEach((dot, n) => {
        const part = (((time / ROUND - n * APART) % 1) + 1) % 1, turn = 2 * Math.PI * (0.3 * part + 0.7 * part * part * (3 - 2 * part));
        dot.setAttribute("cx", (5.25 * Math.sin(turn)).toFixed(2)); dot.setAttribute("cy", (-5.25 * Math.cos(turn)).toFixed(2)); dot.setAttribute("r", 1.75); dot.style.opacity = (1 - 0.55 * n / 4).toFixed(2); // as large as the dots of thinking, in the same 14 points: dots that got smaller looked small beside the other icons, and 18 points took too much room
      });
    }
    else if (this.doing) { const dots = DOTS.includes(this.doing); this.sign.querySelectorAll("i").forEach((bar, n) => { bar.style.scale = dots ? "" : `1 ${STILL.includes(this.doing) ? 0.3 : (0.6 + 0.4 * Math.sin(time * 7 - n * 1.3)).toFixed(2)}`; const hop = dots ? Math.max(0, Math.sin(time * 4.2 - n * 0.85)) ** 1.6 : 0; bar.style.translate = dots ? `0 ${(-3 * hop).toFixed(1)}px` : ""; bar.style.opacity = dots ? (0.5 + 0.5 * hop).toFixed(2) : ""; }); } // as the dots of what she thinks, in bubble.js
    const wide = innerWidth, high = innerHeight, head = position(this.body.bone("head")).add(new THREE.Vector3(0, HAIR, 0)), up = head.clone().setY(head.y + 1).project(camera), near = head.project(camera);
    const w = Math.max(this.text ? this.box.offsetWidth : 0, this.doing ? this.sign.offsetWidth : 0), low = this.text ? this.box.offsetHeight + 5 : 0, h = low + (this.doing ? this.sign.offsetHeight + 5 : 0), long = title ? this.title.offsetWidth : 0, tall = title ? this.title.offsetHeight + 5 : 0, hears = this.heard.classList.contains("on"), half = Math.max(w, long, hears ? this.heard.offsetWidth : 0) / 2;
    if (hears) this.hearing = time; // the name comes down when the box has faded
    this.room += ((time - this.hearing < 0.15 ? this.heard.offsetHeight + 5 : 0) - this.room) * gain(dt, 14);
    let x = Math.max(4 + half, Math.min(wide - half - 4, ((near.x + 1) / 2) * wide)), y = ((1 - near.y) / 2) * high - (this.text ? SAID : ABOVE); // the middle of its lower edge
    if (this.text) this.put = null;
    else { // slow to follow her head, but at once when it rises under what she thinks
      const [atX, atY, was] = this.put || [], k = was === wide ? gain(dt, 2.5) : 1; if (k < 1) { x = atX + (x - atX) * k; y = bubble.high ? Math.min(y, atY + (y - atY) * k) : atY + (y - atY) * k; }
      this.put = [x, y, wide]; y -= bubble.high * ((up.y - near.y) / 2) * high;
    }
    y = Math.max(1 + tall + this.room + Math.max(0, h - 5), y);
    if (!this.text !== this.bare) { this.bare = !this.text; if (this.was != null) { this.rise += y - this.was; this.lift += y - this.was; } } // what she says comes or goes: the rest stays where it is and glides from there
    this.was = y; this.rise += (low - this.rise) * gain(dt, 12); this.lift += (h - this.lift) * gain(dt, 12);
    const put = (one, low) => { one.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${low.toFixed(1)}px - 100%)`; }; // of its own size, which offsetWidth rounds; as a transform it would shrink with the box
    if (this.text) put(this.box, y);
    if (this.doing) put(this.sign, y - this.rise);
    if (title) this.title.style.transform = `translate(${x.toFixed(1)}px, ${(y - this.lift - this.room - tall + 5).toFixed(1)}px) translateX(-50%)`;
    put(this.heard, y - this.lift);
  }
}
