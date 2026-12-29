// What she is saying, in a bubble over her head, a few words at a time. It is written by the page, not drawn in her scene, so that
// every script is sharp at every size.
import * as THREE from "three";
import { position } from "../shared.js";

// It looks and floats like the bubble of her thoughts (bubble.js): white with a dark line, over her head, with a point towards her.
const STYLE = `#caption { position: fixed; left: 0; top: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; min-height: 2.5em; padding: 0.5em 0.95em;
  border: 0.17em solid #241522; border-radius: 1.25em; background: #fff; color: #241522; font: 600 14px/1.3 -apple-system, "Apple SD Gothic Neo", sans-serif; text-align: center;
  word-break: keep-all; overflow-wrap: anywhere; text-wrap: balance; pointer-events: none; opacity: 0; scale: 0.8; transform-origin: 50% 100%; transition: opacity 0.14s, scale 0.2s cubic-bezier(0.3, 1.5, 0.6, 1); }
#caption.on { opacity: 1; scale: 1; }
#caption::after { content: ""; position: absolute; left: 50%; bottom: -0.5em; width: 0.75em; height: 0.75em; margin-left: -0.4em; background: #fff; border: solid #241522; border-width: 0 0.17em 0.17em 0; transform: rotate(45deg) skew(12deg, 12deg); border-radius: 0 0 0.2em 0; }`;
const LONG = 16; // letters a part may have before it is cut at a space
const PACE = 0.165; // seconds of voice a Korean syllable takes, measured on her voice; a Latin letter takes 0.38 of that
const letters = (text) => (text.match(/[가-힣]/g) || []).length + 0.38 * (text.match(/[a-z0-9]/gi) || []).length;

// The voice is made in pieces of a sentence or two, which is much to read at once. A piece is cut where she pauses, and a long part
// once more at the space nearest to its middle; a word or two alone goes with what follows.
function parts(text) {
  const out = [];
  for (const part of text.trim().split(/(?<=[.!?…,])\s+/)) {
    const words = part.split(" "), half = letters(part) / 2; let cut = 0;
    if (letters(part) > LONG && words.length > 1) { let best = 1e9; for (let i = 1, n = 0; i < words.length; i++) { n += letters(words[i - 1]); if (Math.abs(n - half) < best) { best = Math.abs(n - half); cut = i; } } }
    for (const piece of cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [part]) { if (out.length && letters(out[out.length - 1]) < 4) out[out.length - 1] += " " + piece; else out.push(piece); }
  }
  return out;
}

const LINGERS = 1.2; // seconds a sentence stays without her voice: it comes a moment before her state does

export class Caption {
  constructor(body) {
    this.body = body; this.text = ""; this.since = 0; this.list = []; this.voiced = 0;
    document.head.append(Object.assign(document.createElement("style"), { textContent: STYLE }));
    this.box = Object.assign(document.createElement("div"), { id: "caption" }); document.body.append(this.box);
  }

  // text: what she begins to say now
  say(text, time) { this.list = parts(text); this.voiced = 0; this.since = time; this.show(0); }

  show(n) { this.at = n; this.text = this.list[n] || ""; if (this.text) this.box.textContent = this.text; }

  // speaking: she has something to say; level: how loud her voice is now, 0 to 1
  update(dt, time, speaking, level, camera) {
    if (level > 0.05) this.voiced += dt; // the next part comes when she has spoken as long as the ones before it take
    let n = 0; for (let said = 0; n < this.list.length - 1 && this.voiced > (said += letters(this.list[n])) * PACE; n++);
    if (n !== this.at && this.list.length) this.show(n);
    if (!speaking && time - this.since > LINGERS) this.text = "";
    this.box.classList.toggle("on", !!this.text); if (!this.text) return;
    // As high as the bubble of her thoughts, in the middle over her head, rising and sinking a little.
    const wide = innerWidth, high = innerHeight, near = position(this.body.bone("head")).add(new THREE.Vector3(0, 0.245 + Math.sin(time * 1.7) * 0.006, 0)).project(camera);
    this.box.style.fontSize = Math.max(11, Math.min(18, high * 0.0185)) + "px"; this.box.style.maxWidth = Math.min(wide - 8, high * 0.36) + "px";
    const w = this.box.offsetWidth, h = this.box.offsetHeight, x = Math.max(4, Math.min(wide - w - 4, ((near.x + 1) / 2) * wide - w / 2)), y = Math.max(4, ((1 - near.y) / 2) * high - h);
    this.box.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
