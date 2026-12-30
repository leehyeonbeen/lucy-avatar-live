// What she is saying, and else what her voice does. A click stops what she says or is about to say.
import * as THREE from "three";
import { gain, position } from "../shared.js";
import { PALETTES } from "./palettes.js";

const { main: MAIN, deep: DEEP, hot: HOT } = PALETTES.talk, tinted = (colour, share) => `color-mix(in srgb, ${colour} ${share}%, transparent)`;
const FONT = `Menlo, "Apple SD Gothic Neo", monospace`;
const STYLE = `#caption { position: fixed; left: 0; top: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; min-height: 2.5em; padding: 0.5em 0.95em;
  border: 1.5px solid ${MAIN}; border-radius: 0.9em; color: ${HOT}; font: 700 14px/1.3 ${FONT}; word-spacing: -0.2em; text-align: center; text-shadow: 0 0 0.5em ${tinted(MAIN, 70)};
  background: repeating-linear-gradient(${tinted(MAIN, 11)} 0 1px, transparent 1px 3px), linear-gradient(${tinted(MAIN, 26)}, ${tinted(MAIN, 6)}), ${tinted(DEEP, 82)}; box-shadow: 0 0 0.9em ${tinted(MAIN, 55)}, inset 0 0 1em ${tinted(MAIN, 25)};
  word-break: keep-all; overflow-wrap: anywhere; text-wrap: balance; pointer-events: none; opacity: 0; scale: 0.8; transform-origin: 50% 100%; transition: opacity 0.14s, scale 0.2s cubic-bezier(0.3, 1.5, 0.6, 1); }
#caption.on { opacity: 1; scale: 1; }
#caption::after { content: ""; position: absolute; left: 50%; top: calc(100% + 1px); width: 1.1em; height: 0.6em; margin-left: -0.55em; background: linear-gradient(${tinted(MAIN, 95)}, ${tinted(MAIN, 25)}); clip-path: polygon(0 0, 100% 0, 50% 100%); }
#caption.under::before { content: ""; position: absolute; right: -0.6em; top: -0.6em; width: 1.5em; height: 1.5em; box-sizing: border-box; border: 1.5px solid ${HOT}; border-radius: 50%; background: linear-gradient(#fff 0 0) center / 0.5em 0.5em no-repeat #e5484d; }
#voicing { position: fixed; left: 0; top: 0; display: flex; align-items: center; gap: 7px; padding: 6px 12px; border: 1.5px solid var(--state); border-radius: 14px; background: color-mix(in srgb, color-mix(in srgb, var(--state) 38%, #05080c) 66%, transparent); box-shadow: 0 0 9px color-mix(in srgb, var(--state) 55%, transparent); color: #fff;
  font: 700 11px/14px ${FONT}; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.14s, background-color 0.2s, border-color 0.2s; }
#voicing.on { opacity: 1; } #voicing.under { border-color: #fff; box-shadow: 0 0 10px var(--state); }
#voicing div { position: relative; display: flex; align-items: center; justify-content: space-between; width: 14px; height: 14px; }
#voicing i { width: 2px; height: 12px; border-radius: 1px; background: color-mix(in srgb, var(--state) 70%, #fff); }
#voicing b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 7px; visibility: hidden; } #voicing b::before { content: ""; width: 9px; height: 9px; border-radius: 2px; background: #fff; }
#voicing.under b { visibility: visible; } #voicing.under div, #voicing.under span { visibility: hidden; }`;
const LONG = 16; // letters
const PACE = 0.165; // seconds a Korean syllable takes
const letters = (text) => (text.match(/[가-힣]/g) || []).length + 0.38 * (text.match(/[a-z0-9]/gi) || []).length;

function parts(text) {
  const out = [];
  for (const part of text.trim().split(/(?<=[.!?…,])\s+/)) {
    const words = part.split(" "), half = letters(part) / 2; let cut = 0;
    if (letters(part) > LONG && words.length > 1) { let best = 1e9; for (let i = 1, n = 0; i < words.length; i++) { n += letters(words[i - 1]); if (Math.abs(n - half) < best) { best = Math.abs(n - half); cut = i; } } }
    for (const piece of cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [part]) { if (out.length && letters(out[out.length - 1]) < 4) out[out.length - 1] += " " + piece; else out.push(piece); }
  }
  return out;
}

const LINGERS = 1.2; // seconds
const ABOVE = 0.272, SAID = 0.285; // metres over the bone of her head: the sign, and what she says with its point below
const STOPS = ["Making voice", "Speaking"], STILL = ["Listening", "Transcribing", "Press Enter"];
const COLOURS = { Listening: "#12A594", "Hearing you": "#E5484D", Speaking: "#0090FF" }, BUSY = "#D97706"; // of the Talk button, LOOKS in plugin/init.js
export const colourOf = (doing) => COLOURS[doing] || BUSY;

export class Caption {
  constructor(body) {
    this.body = body; this.text = ""; this.since = 0; this.list = []; this.voiced = 0; this.stays = LINGERS;
    document.head.append(Object.assign(document.createElement("style"), { textContent: STYLE }));
    this.box = Object.assign(document.createElement("div"), { id: "caption" }); document.body.append(this.box);
    this.put = null;
    this.doing = ""; this.sign = Object.assign(document.createElement("div"), { id: "voicing", innerHTML: "<div><i></i><i></i><i></i><i></i></div><span></span><b>Stop</b>" }); document.body.append(this.sign);
  }

  // silent: timed as if she spoke
  say(text, time, silent = false) { this.list = parts(text); this.voiced = 0; this.since = time; this.silent = silent; this.stays = silent ? Math.max(2, letters(text) * PACE + LINGERS) : LINGERS; this.show(0); }

  // text: what her voice is doing, or ""
  voicing(text) { this.doing = text; if (!text) return; this.sign.querySelector("span").textContent = text; this.sign.style.setProperty("--state", colourOf(text)); }

  get busy() { return !!(this.text || this.doing); }

  // Returns whether what can be stopped is there.
  over(x, y) {
    const e = this.text ? this.box : this.sign, r = e.getBoundingClientRect(), there = STOPS.includes(this.doing) && x > r.left - 4 && x < r.right + 4 && y > r.top - 4 && y < r.bottom + 4;
    this.box.classList.toggle("under", there && e === this.box); this.sign.classList.toggle("under", there && e === this.sign); return there;
  }

  show(n) { this.at = n; this.text = this.list[n] || ""; if (this.text) this.box.textContent = this.text; }

  // Text in two lines leaves a box as wide as it may get.
  fit() {
    this.box.style.width = "";
    const words = document.createRange(); words.selectNodeContents(this.box);
    const scale = this.box.getBoundingClientRect().width / this.box.offsetWidth;
    this.box.style.width = `calc(${Math.ceil(words.getBoundingClientRect().width / scale) + 1}px + 1.9em + 3px)`; // with its padding and border
  }

  update(dt, time, speaking, level, camera, bubble) {
    if (this.silent || level > 0.05) this.voiced += dt;
    let n = 0; for (let said = 0; n < this.list.length - 1 && this.voiced > (said += letters(this.list[n])) * PACE; n++);
    if (n !== this.at && this.list.length) this.show(n);
    if (!speaking && time - this.since > this.stays) this.text = "";
    const e = this.text ? this.box : this.sign; this.box.classList.toggle("on", !!this.text); this.sign.classList.toggle("on", !this.text && !!this.doing); if (e === this.box || !this.doing) this.put = null; if (!this.busy) return;
    if (e === this.sign) { e.querySelectorAll("i").forEach((bar, n) => { bar.style.scale = `1 ${STILL.includes(this.doing) ? 0.3 : (0.6 + 0.4 * Math.sin(time * 7 - n * 1.3)).toFixed(2)}`; }); }
    const wide = innerWidth, high = innerHeight, head = position(this.body.bone("head")).add(new THREE.Vector3(0, this.text ? SAID : ABOVE, 0)), up = head.clone().setY(head.y + 1).project(camera), near = head.project(camera);
    this.box.style.fontSize = Math.max(11, Math.min(18, high * 0.0185)) + "px"; this.box.style.maxWidth = Math.min(wide - 8, high * 0.36) + "px";
    const fits = `${wide} ${high} ${this.text}`; if (this.text && fits !== this.fits) { this.fits = fits; this.fit(); }
    const w = e.offsetWidth, h = e.offsetHeight; let x = Math.max(4, Math.min(wide - w - 4, ((near.x + 1) / 2) * wide - w / 2)), y = Math.max(4, ((1 - near.y) / 2) * high - h);
    if (e === this.sign) { // slow to follow her head, and over what she thinks
      const [atX, atY, was] = this.put || [], k = was === wide ? gain(dt, 2.5) : 1; if (k < 1) { x = atX + (x - atX) * k; y = atY + (y - atY) * k; }
      this.put = [x, y, wide]; y = Math.max(4, y - bubble.high * ((up.y - near.y) / 2) * high);
    }
    e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
