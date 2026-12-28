// Light in her eyes while screens are on: irises that shine from within, a screen mirrored in them, the light they throw on
// her face and hair, and a soft flare that comes and goes.
import * as THREE from "three";
import { PALETTES } from "./palettes.js";

const paper = (w, h, draw) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); draw(c.getContext("2d")); return new THREE.CanvasTexture(c); };
// Pictures of light are drawn on black and used as transparency; faint white on clear would come out speckled.
const glow = (w, h, draw) => paper(w, h, (g) => { g.fillStyle = "#000000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; draw(g); });
const fade = (g, r, x, y, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([at, a]) => f.addColorStop(at, `rgba(255,255,255,${a})`)); g.fillStyle = f; };

export class Eyes {
  constructor(scene, body, screens) {
    this.body = body; this.screens = screens; this.skin = []; this.drawn = -1; this.lit = 0; this.flash = 0; this.dream = 0; this.scheme = "";
    const { iris, tint } = body.character, tinted = tint && new RegExp(tint);
    this.lamp = { lampA: { value: new THREE.Vector3() }, lampB: { value: new THREE.Vector3() }, lampColour: { value: new THREE.Color() }, lampPower: { value: 0 }, lampWide: { value: 0.11 } };
    body.vrm.scene.traverse((o) => {
      for (const m of [o.material].flat()) {
        if (!m?.name) continue;
        if (iris && m.name.startsWith(iris.material) && !this.map) this.paint(m, iris);
        else if (tinted?.test(m.name) && m.color && !this.skin.includes(m)) { this.skin.push(m); m.userData.plain = m.color.clone(); if (m.isMeshBasicMaterial) this.light(m); }
      }
    });
    const halo = glow(64, 64, (g) => { fade(g, 32, 32, 32, [[0, 0.9], [0.3, 0.36], [1, 0]]); g.fillRect(0, 0, 64, 64); });
    const streak = glow(256, 32, (g) => { g.scale(1, 0.125); fade(g, 128, 128, 128, [[0, 1], [0.12, 0.6], [0.5, 0.16], [1, 0]]); g.fillRect(0, 0, 256, 256); });
    const star = glow(64, 64, (g) => {
      for (const turn of [0, Math.PI / 2]) { g.save(); g.translate(32, 32); g.rotate(turn); g.scale(1, 0.1); fade(g, 31, 0, 0, [[0, 1], [0.4, 0.55], [1, 0]]); g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fill(); g.restore(); }
      fade(g, 10, 32, 32, [[0, 1], [1, 0]]); g.fillRect(0, 0, 64, 64);
    });
    const sprite = (map, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ alphaMap: map, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); s.renderOrder = order; scene.add(s); return s; };
    this.eyes = ["leftEye", "rightEye"].map((name, i) => ({ bone: body.vrm.humanoid.getRawBoneNode(name), i, halo: sprite(halo, 8), streak: sprite(streak, 9), star: sprite(star, 9) })).filter((e) => e.bone);
  }

  // Lets a flat material take light from both eyes: the nearer to an eye, the more of its colour.
  light(material) {
    const before = material.userData.finish && material.onBeforeCompile, key = "lamp" + (material.userData.finish ? "finish" : ""); // see finish.js
    material.onBeforeCompile = (shader) => {
      before?.(shader);
      Object.assign(shader.uniforms, this.lamp);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLamp;").replace("#include <project_vertex>", "#include <project_vertex>\nvLamp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLamp; uniform vec3 lampA, lampB, lampColour; uniform float lampPower, lampWide;")
        .replace("#include <opaque_fragment>", `vec3 toA = vLamp - lampA, toB = vLamp - lampB;
          float lamp = lampPower * min(1.0, exp(-dot(toA, toA) / 0.00055) + exp(-dot(toB, toB) / 0.00055) + lampWide * exp(-min(dot(toA, toA), dot(toB, toB)) / 0.003));
          outgoingLight *= mix(vec3(1.0), lampColour * 1.25 + 0.18, lamp); // black lines stay black
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => key; material.needsUpdate = true;
  }

  // The iris texture is copied to a canvas, so that light can be drawn over it.
  paint(material, iris) {
    this.image = material.map.image; this.iris = iris;
    this.map = paper(1024, 1024, (g) => { this.g = g; g.drawImage(this.image, 0, 0, 1024, 1024); });
    this.map.flipY = false; this.map.colorSpace = THREE.SRGBColorSpace; this.map.wrapS = this.map.wrapT = THREE.RepeatWrapping;
    material.map = this.map; if (material.shadeMultiplyTexture) material.shadeMultiplyTexture = this.map;
  }

  draw(time, k, c) {
    const g = this.g; g.globalAlpha = 1; g.drawImage(this.image, 0, 0, 1024, 1024);
    this.iris.discs.forEach(([cx, cy, rx, ry], n) => {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
      g.save(); g.translate(cx, cy); g.scale(rx / 212, ry / 260);
      g.beginPath(); g.ellipse(0, 0, 212, 260, 0, 0, 7); g.clip();
      // Dark at the rim, brightest low down: light that comes from inside.
      g.globalAlpha = k; g.fillStyle = c.deep; g.fillRect(-230, -280, 460, 560);
      const inner = g.createRadialGradient(0, 70, 10, 0, 20, 225);
      inner.addColorStop(0, "#ffffff"); inner.addColorStop(0.2 + 0.07 * pulse, c.hot); inner.addColorStop(0.5, c.soft); inner.addColorStop(0.8, c.main); inner.addColorStop(1, c.main);
      g.fillStyle = inner; g.beginPath(); g.ellipse(0, 6, 176, 218, 0, 0, 7); g.fill();
      g.globalAlpha = 0.85 * k; g.fillStyle = c.deep; g.beginPath(); g.ellipse(0, -20, 44, 60, 0, 0, 7); g.fill(); // pupil
      // A screen mirrored in the eye: a slanted pane with text that slides down across it.
      const at = ((time * 0.34 + n * 0.06) % 1) * 1000 - 500;
      g.save(); g.rotate(-0.38); g.globalAlpha = 0.85 * k; g.fillStyle = "#ffffff"; g.fillRect(-250, at - 60, 500, 84); g.globalAlpha = 0.45 * k; g.fillRect(-250, at + 44, 500, 26);
      g.globalAlpha = 0.8 * k; g.fillStyle = c.main; for (let i = 0; i < 6; i++) g.fillRect(-190 + i * 66, at - 40 + (i % 2) * 26, 44, 14); g.restore();
      // Glitter: small stars that light up one after another in the lower half of the iris.
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 7; i++) {
        const lit = Math.max(0, Math.sin(time * (1.7 + (i % 3) * 0.6) + i * 2.4 + n)) ** 5; if (lit < 0.05) continue;
        const a = 0.35 + i * 0.41, x = Math.cos(a) * (112 + 26 * (i % 2)), y = 22 + Math.sin(a) * (138 + 22 * (i % 2)), r = (15 + 9 * (i % 3)) * (0.5 + 0.5 * lit);
        g.globalAlpha = 0.95 * k * lit; g.beginPath(); for (let j = 0; j < 8; j++) { const b = (j * Math.PI) / 4, far = j % 2 ? r * 0.26 : r * 1.5; g.lineTo(x + Math.cos(b) * far, y + Math.sin(b) * far); } g.closePath(); g.fill();
      }
      // Two still highlights keep the eye wet.
      g.globalAlpha = k; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-78, -112, 50, 64, 0.4, 0, 7); g.fill(); g.globalAlpha = 0.75 * k; g.beginPath(); g.ellipse(88, 116, 26, 32, 0.4, 0, 7); g.fill();
      g.restore();
    });
    this.map.needsUpdate = true;
  }

  update(dt, time, camera, pose) {
    this.dream += ((pose.wreath === 2 ? 1 : 0) - this.dream) * (1 - Math.exp(-dt * 2.2)); if (this.dream < 0.004) this.dream = 0; // in a braindance they shine by themselves
    const away = this.dream > this.screens.level, k = Math.max(this.screens.level, this.dream), c = away ? PALETTES.dream : this.screens.colours, now = away ? "dream" : this.screens.scheme + this.screens.layout;
    if (now !== this.scheme) { if (k > 0.3) this.flash = 1; this.scheme = now; } // new screens light up her eyes for a moment
    this.flash *= Math.exp(-dt * 2.6);
    if (this.map && (k > 0 || this.lit > 0) && (time - this.drawn > 1 / 20 || time < this.drawn)) { this.draw(time, k, c); this.drawn = time; this.lit = k; }
    const breath = 0.78 + 0.16 * Math.sin(time * 2.1) + 0.06 * Math.sin(time * 5.3), light = k * breath;
    for (const m of this.skin) m.color.setRGB(...m.userData.plain.toArray().map((v, i) => v * (1 + (c.tint[i] - 1) * light)));
    const open = 1 - Math.min(1, this.body.vrm.expressionManager.getValue("blink") || 0), turn = this.body.bone("head").getWorldQuaternion(new THREE.Quaternion());
    this.lamp.lampColour.value.set(c.main).lerp(new THREE.Color(c.soft), 0.35); this.lamp.lampPower.value = Math.min(0.8, (0.52 * light + 0.28 * this.flash * k) * open);
    this.lamp.lampWide.value = 0.11 + 0.62 * this.dream; if (away) this.lamp.lampPower.value = 0.6 * this.dream * breath; // the clasps shine on her face as well, also when her eyes are shut
    const towards = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2), seen = Math.max(0, Math.min(1, new THREE.Vector3(0, 0, 1).applyQuaternion(turn).dot(towards) * 2.5 - 0.4)); // a flare belongs to the lens: gone when the eyes face away
    for (const { bone, i, halo, streak, star } of this.eyes) {
      const at = bone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, this.body.character.eyeDepth ?? 0.03).applyQuaternion(turn));
      this.lamp[i ? "lampB" : "lampA"].value.copy(at);
      const on = k > 0.02 && open > 0.05; halo.visible = streak.visible = star.visible = on;
      if (!on) continue;
      const glint = Math.max(0, Math.sin(time * 1.5 + i * 0.5)) ** 8; // a twinkle every few seconds, the two eyes nearly together
      halo.position.copy(at).addScaledVector(towards, 0.034); halo.scale.set(0.088, 0.066, 1); halo.material.color.set(c.main); halo.material.opacity = Math.min(0.7, (0.27 * light + 0.33 * this.flash * k) * open);
      const long = 0.11 + 0.035 * Math.sin(time * 1.3 + 1) + 0.07 * this.flash; streak.position.copy(at).addScaledVector(towards, 0.034); streak.scale.set(long, 0.0085, 1); streak.material.color.set(c.soft); streak.material.opacity = (0.42 + 0.2 * Math.sin(time * 1.3 + 1) + 0.4 * this.flash + 0.3 * glint) * k * open * seen;
      star.position.copy(at).add(new THREE.Vector3(-0.003, 0.002, 0).applyQuaternion(turn)).addScaledVector(towards, 0.034); star.scale.setScalar(0.017 + 0.043 * glint); star.material.opacity = (0.5 + 0.5 * glint) * k * open * seen; star.material.rotation = 0.2 * Math.sin(time * 0.8);
    }
  }
}
