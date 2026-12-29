// How the parts of her take light. The model is painted flat; here each part gets what an animator would paint on it: a hard
// edge between light and shadow, the gloss of its material, folds, and a rim of coloured light. Her face stays as it was drawn:
// only the shadows of her hair, her chin and her hands fall on it.
import * as THREE from "three";
import { position, gain } from "./shared.js";

// tint: over all of it. shade, deep: what light and dark shadow multiply it with. edge: where shadow begins, -1 (behind) to 1.
// gloss: colour, how narrow, how strong. sheen: a soft second light. fold: how much folds break the edge up, and how close they
// lie. rim: how much of the coloured light it takes. even: a colour and how far what is painted on the part is brought to it.
// dark: its darkest places are the material and shine too, not lines. For hair, gloss is the ring of light around the crown.
// A part is named by its mesh, or by mesh and material as "Head:skin3".
const KINDS = {
  hair: { shade: "#bdb8e4", deep: "#9a94cf", edge: 0.1, gloss: ["#ffffff", 0, 0.6], fold: [0.34, 30], rim: 0.72, hair: 1 },
  face: { face: 1, shade: "#f7cdc5", deep: "#f7cdc5", edge: -3, gloss: ["#ffffff", 2, 0], fold: [0, 1], rim: 0.3 },
  skin: { skin: 1, even: ["#fde5d9", 0.55], warm: "#ffc9b8", shade: "#f5c3ba", deep: "#de9f9e", edge: 0.1, gloss: ["#fff4ea", 0.986, 0.36], sheen: ["#ffd9c9", 0.1], fold: [0, 1], rim: 0.55 },
  suit: { tint: "#b4adbd", shade: "#8f88ab", deep: "#666082", edge: 0.26, gloss: ["#a9a2cf", 0.972, 0.42], sheen: ["#5a5480", 0.22], fold: [0.12, 15], rim: 0.9 },
  tights: { tint: "#d3cbdb", shade: "#aca3c6", deep: "#7f779f", edge: 0.2, gloss: ["#c9c0e4", 0.968, 0.24], sheen: ["#7f77a6", 0.2], fold: [0.07, 8], rim: 0.88 },
  cloth: { shade: "#b9c2ea", deep: "#8f9ad2", edge: 0.22, gloss: ["#ffffff", 0.97, 0.1], fold: [0.62, 15], rim: 0.55 },
  leather: { dark: 1, tint: "#bfc2d6", shade: "#8b8eb2", deep: "#5e6088", edge: 0.26, gloss: ["#b9c2f2", 0.93, 0.34], sheen: ["#4a5290", 0.3], fold: [0.16, 20], rim: 0.9 },
};
// The light stands still while she is turned around, as in a room: from her front, above her right shoulder. A second one
// behind her keeps her back from being all shadow; it throws none itself.
const LIGHT = new THREE.Vector3(-0.46, 0.6, 0.66).normalize(), BACK = new THREE.Vector3(0.6, 0.42, -0.68).normalize();
// The edge of a shadow fades over a little way. Hard, it runs down her arms, legs and body as if drawn with a ruler, since they
// are round and plain. Made to waver as well, it looked stained.
const SOFT = 0.07;
const CASTS = 5; // the layer of what throws shadows; the one after it is the same without her head
const RIMS = ["#5fe6ff", "#ff62b0"]; // left and right, as by night in the city

const DREAM = [new THREE.Color("#c9a0ff"), new THREE.Color("#ff9ae4")]; // in a braindance

const VERTEX = "varying vec3 vFacing, vSeen, vCut; uniform mat4 fToLight; uniform float fOut; varying vec4 vLit;\n";
const FRAGMENT = `varying vec3 vFacing, vSeen, vCut;
uniform vec3 fTint, fShade, fDeep, fGloss, fSheen, fLight, fBack, fRimA, fRimB, fCrown; uniform float fSkin; uniform vec4 fHow; uniform vec4 fMore; uniform float fRim;
uniform sampler2D fShadow; uniform float fSize, fSpread, fInk, fSoft; uniform vec4 fEven; uniform mat4 fToLight; uniform vec4 fLamps[4]; uniform vec3 fLampColours[4]; uniform vec3 fWarm; uniform vec3 fCheeks[2]; uniform vec2 fBlush; varying vec4 vLit;
// How much of the light arrives: what lies nearer to it throws a shadow. Read at a few points, so that its edge is clean.
float fArrives(float slope) {
  if (fSize < 1.0) return 1.0; // no shadows are worked out
  vec3 p = vLit.xyz / vLit.w * 0.5 + 0.5; if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 1.0; float open = 0.0, bias = 0.0016 + 0.0060 * (1.0 - slope) * (1.0 - slope);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { // between four points each, or the edge would show their grid
    vec2 q = p.xy * fSize - 0.5 + vec2(i, j) * fSpread * fSize / 2048.0, w = fract(q); q = (floor(q) + 0.5) / fSize; vec2 d = vec2(1.0 / fSize, 0.0);
    vec4 near = vec4(texture2D(fShadow, q).r, texture2D(fShadow, q + d).r, texture2D(fShadow, q + d.yx).r, texture2D(fShadow, q + d.xx).r), free = step(vec4(p.z - bias), near); open += mix(mix(free.x, free.y, w.x), mix(free.z, free.w, w.x), w.y);
  }
  return smoothstep(0.36 - min(0.3, fSoft * 2.0), 0.64 + min(0.3, fSoft * 2.0), open / 9.0);
}
float fHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fHash(i), fHash(i + vec3(1, 0, 0)), f.x), mix(fHash(i + vec3(0, 1, 0)), fHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(fHash(i + vec3(0, 0, 1)), fHash(i + vec3(1, 0, 1)), f.x), mix(fHash(i + vec3(0, 1, 1)), fHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fStep(float at, float x) { float w = max(fwidth(x) * 0.9, 0.004); return smoothstep(at - w, at + w, x); } // a hard edge without steps
float fEdge(float at, float x) { float w = max(max(fwidth(x) * 0.9, 0.004), fSoft); return smoothstep(at - w, at + w, x); } // where light ends: as hard, or as soft as is asked for
`;
// fHow: edge, gloss width, gloss strength, sheen strength. fMore: fold strength, fold closeness, hair, face
const PAINT = `{
  vec3 n = normalize(vFacing) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(vSeen); float light = dot(n, fLight), bent = 0.0, strand = 0.0;
  if (fMore.z > 0.5) { // along the strands
    vec3 c = vCut - fCrown; float a = atan(c.x, c.z); strand = fNoise(vec3(a * fMore.y, c.y * 5.0, 3.0)) - 0.5; strand += 0.5 * (fNoise(vec3(a * fMore.y * 2.3, c.y * 9.0, 7.0)) - 0.5); bent = strand * fMore.x;
  } else if (fMore.x > 0.0) { // ridges that run askew
    vec3 q = vec3(vCut.x * 0.8 + vCut.y * 0.55, vCut.y * 1.25 - abs(vCut.x) * 0.5, vCut.z) * fMore.y; q += 0.7 * vec3(fNoise(q * 0.6 + 4.0), fNoise(q * 0.6 + 9.0), 0.0);
    float a = 1.0 - abs(2.0 * fNoise(q * vec3(0.7, 1.7, 0.7)) - 1.0), b = 1.0 - abs(2.0 * fNoise(q * vec3(1.6, 3.1, 1.6) + 5.0) - 1.0); bent = (0.7 * a + 0.3 * b - 0.62) * fMore.x;
  }
  float slope = clamp(light, 0.0, 1.0), open = fArrives(slope), edge = light + bent, lit = fEdge(fHow.x, edge) * open, dark = fEdge(fHow.x - 0.5, light + bent * 0.8);
  if (fMore.w < 0.5) { float behind = dot(n, fBack) + bent; lit = max(lit, fEdge(fHow.x + 0.1, behind)); dark = max(dark, fEdge(fHow.x - 0.4, behind)); }
  float ink = smoothstep(0.012, 0.05, dot(outgoingLight, vec3(0.3, 0.59, 0.11))); // drawn lines stay lines
  vec3 flat1 = mix(outgoingLight, fEven.rgb, fEven.a * smoothstep(0.25, 0.6, dot(outgoingLight, vec3(0.3, 0.59, 0.11)))); // shadows painted on her skin are in the way of the real ones
  vec3 paint = flat1 * fTint * mix(mix(fDeep, fShade, dark), vec3(1.0), lit); ink = max(ink, fInk); // on black leather the dark is the material
  paint *= mix(vec3(1.0), fWarm, smoothstep(0.34, 0.0, abs(edge - fHow.x - 0.02)) * (0.3 + 0.35 * lit) * open); // light that has gone through the skin glows red where the shadow begins
  if (fMore.w < 0.5) paint *= 0.955 + 0.075 * smoothstep(-0.2, 1.0, light) * lit; // and is not the same all over
  if (fSkin > 0.5) { // skin is round: lighter where it faces the light, deeper and redder where it turns away from the viewer
    paint *= mix(vec3(0.95, 0.925, 0.925), vec3(1.035, 1.02, 1.005), smoothstep(-0.1, 0.95, light) * lit);
    paint *= mix(vec3(1.0), vec3(0.97, 0.83, 0.82), 0.42 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.4));
  }
  if (fBlush.x > 0.0) { // strongest on the cheeks, and fading all the way out over her face, without an edge
    vec3 wide = vec3(0.78, 1.25, 0.7) / fBlush.y, a = (vCut - fCheeks[0]) * wide, b = (vCut - fCheeks[1]) * wide;
    paint *= mix(vec3(1.0), vec3(1.0, 0.7, 0.71), fBlush.x * min(1.0, exp(-dot(a, a)) + exp(-dot(b, b))));
  }
  if (fMore.z > 0.5) {
    float up = n.y + strand * 0.3, face = smoothstep(0.12, 0.3, n.z), ring = fStep(0.36, up) * (1.0 - fStep(0.52 + strand * 0.2, up)) * face * step(-0.12, strand), low = fStep(0.02, up + strand * 0.25) * (1.0 - fStep(0.075, up + strand * 0.25)) * face * step(0.06, strand);
    float hairs = 0.5 + 0.5 * sin(atan(vCut.x - fCrown.x, vCut.z - fCrown.z) * 150.0 + 9.0 * strand); paint *= 1.0 - 0.075 * smoothstep(0.5, 1.0, hairs) * smoothstep(-0.25, 0.3, strand) * (0.4 + 0.6 * lit); paint *= mix(vec3(0.93, 0.93, 1.0), vec3(1.03, 1.0, 1.0), smoothstep(-0.13, 0.06, vCut.y - fCrown.y)); // single hairs; cooler towards the tips
    paint = mix(paint, fGloss, clamp(ring + 0.45 * low, 0.0, 1.0) * fHow.z * open * mix(0.35, 1.0, lit));
  } else {
    float g = dot(n, normalize(fLight + v)) + bent * 0.3, spot = fStep(fHow.y, g) * lit; paint += fGloss * spot * fHow.z * ink;
    paint += fSheen * fHow.w * smoothstep(0.35, 0.95, dot(n, normalize(vec3(0.62, 0.12, 0.72)))) * ink;
  }
  // Light of what shines around her: screens, an ember, the wire, the clasps.
  for (int i = 0; i < 4; i++) { vec3 to = fLamps[i].xyz + vSeen; float far = length(to), reach = fLamps[i].w; if (reach <= 0.0) continue; float falls = pow(clamp(1.0 - far / reach, 0.0, 1.0), 1.6), hits = fStep(0.12, dot(n, to / far) + bent * 0.5) * 0.75 + 0.25 * clamp(dot(n, to / far) * 0.5 + 0.5, 0.0, 1.0); paint += fLampColours[i] * falls * hits * (0.10 + 0.75 * outgoingLight) * ink; }
  float out1 = 1.0 - dot(n, v), rim = smoothstep(0.57, 0.73, out1) * smoothstep(0.22, 0.55, abs(n.x)); vec3 glow = n.x < 0.0 ? fRimA : fRimB;
  outgoingLight = mix(paint, max(paint, vec3(0.0)) * 0.38 + glow * 0.8, rim * fRim * ink);
}
#include <opaque_fragment>`;

export class Finish {
  constructor(body) {
    this.body = body; this.level = 0; this.away = 0; const rules = Object.entries(body.character.finish || {}).map(([kind, names]) => [kind, new RegExp(names)]), colour = (c) => ({ value: new THREE.Color(c || "#000000") });
    this.shared = { fLight: { value: LIGHT.clone() }, fRimA: colour(RIMS[0]), fRimB: colour(RIMS[1]), fBack: { value: new THREE.Vector3() }, fShadow: { value: null }, fSize: { value: 2048 }, fSpread: { value: 2.6 }, fSoft: { value: SOFT }, fToLight: { value: new THREE.Matrix4() }, fLamps: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, fLampColours: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, fCrown: { value: new THREE.Vector3() } };
    this.onFace = { fShadow: { value: null }, fSize: { value: 1024 }, fSpread: { value: 15 }, fToLight: { value: new THREE.Matrix4() } }; // her face takes no shadows of itself: its nose and lips would stain it
    const cheeks = body.character.blush; this.warmth = this.blush = 0; // [left, up, ahead, size]
    this.shared.fCheeks = { value: [new THREE.Vector3(), new THREE.Vector3()] }; this.shared.fBlush = { value: new THREE.Vector2() }; this.onFace.fBlush = { value: new THREE.Vector2(0, cheeks?.[3] || 1) };
    this.points = 2048;
    this.plain = RIMS.map((c) => new THREE.Color(c)); const head = body.vrm.humanoid.getRawBoneNode("head"); this.head = head; const crown = new THREE.Vector3(); let seen = 0;
    body.vrm.scene.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.normal) return; const names = [o.name, o.parent.name, o.name + ":" + o.material.name, o.parent.name + ":" + o.material.name], kind = rules.find(([, r]) => names.some((n) => r.test(n)))?.[0]; if (!kind || !o.material.isMeshBasicMaterial) return;
      if (KINDS[kind].face && cheeks && o.isSkinnedMesh) { // where they are on the mesh as it was modelled, before the bones move it
        const n = o.skeleton.bones.indexOf(head), back = new THREE.Matrix4().multiplyMatrices(head.matrixWorld, o.skeleton.boneInverses[n]).multiply(o.bindMatrix).invert();
        this.shared.fCheeks.value.forEach((v, i) => body.bone("head").localToWorld(v.set(i ? -cheeks[0] : cheeks[0], cheeks[1], cheeks[2])).applyMatrix4(back));
      }
      const k = KINDS[kind]; o.material = o.material.clone(); o.material.userData.finish = kind;
      if (k.hair) { o.geometry.computeBoundingBox(); crown.add(o.geometry.boundingBox.getCenter(new THREE.Vector3())); seen++; }
      const own = { ...this.shared, ...(k.face ? this.onFace : {}), fOut: { value: k.face ? 0.002 : 0.011 }, fTint: colour(k.tint || "#ffffff"), fShade: colour(k.shade), fDeep: colour(k.deep), fGloss: colour(k.gloss[0]), fSheen: colour(k.sheen?.[0]), fRim: { value: k.rim }, fInk: { value: k.dark || 0 }, fEven: { value: new THREE.Vector4(...(k.even ? [...new THREE.Color(k.even[0]).toArray(), k.even[1]] : [0, 0, 0, 0])) }, fSkin: { value: k.skin || 0 }, fWarm: colour(k.warm || "#ffffff"),
        fHow: { value: new THREE.Vector4(k.edge, k.gloss[1], k.gloss[2], k.sheen?.[1] || 0) }, fMore: { value: new THREE.Vector4(k.fold[0], k.fold[1], k.hair || 0, k.face || 0) } };
      o.material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, own);
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n" + VERTEX).replace("#include <project_vertex>", "#include <project_vertex>\nvFacing = transformedNormal; vSeen = -mvPosition.xyz; vCut = position; vLit = fToLight * vec4(mvPosition.xyz + normalize(transformedNormal) * fOut, 1.0);");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAGMENT).replace("#include <opaque_fragment>", PAINT);
      };
      o.material.customProgramCacheKey = () => "finish"; o.material.needsUpdate = true;
    });
    if (seen) this.shared.fCrown.value.copy(crown.divideScalar(seen));
  }

  // What the light sees of her, drawn before the picture itself: only how near everything is.
  // How fine the shadows are that her parts throw on each other: the points along one side of what the light sees of her, or 0 for none.
  // How wide the edge of a shadow fades, 0 for hard.
  edge(soft) { this.shared.fSoft.value = soft; }

  detail(points) { this.points = points; this.shared.fSize.value = points; this.onFace.fSize.value = points / 2; }

  shade(renderer, scene, camera) {
    if (!this.points) return;
    if (this.made !== this.points && this.eye) { this.far.dispose(); this.farFace.dispose(); this.eye = null; this.drawn = false; }
    this.made = this.points;
    if (!this.eye) {
      this.eye = new THREE.OrthographicCamera(-0.62, 0.62, 1.0, -1.0, 0.1, 4); this.eye.layers.set(CASTS); this.near = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
      const map = (n) => new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); this.far = map(this.points); this.shared.fShadow.value = this.far.depthTexture;
      this.faceEye = new THREE.OrthographicCamera(-0.24, 0.24, 0.24, -0.24, 0.1, 4); this.faceEye.layers.set(CASTS + 1); this.farFace = map(this.points / 2); this.onFace.fShadow.value = this.farFace.depthTexture;
      this.body.vrm.scene.traverse((o) => { if (!o.isMesh || /line/.test([o.material].flat()[0].name) || /eye|Eyebrow|teeth|mouth/i.test(o.name + o.parent.name)) return; o.layers.enable(CASTS); if (!/^Head/.test(o.name) && !/^Head/.test(o.parent.name)) o.layers.enable(CASTS + 1); });
    }
    // One of the two is drawn anew in each picture, in turn; she does not move far in a sixtieth of a second.
    const { overrideMaterial } = scene, draw = (eye, middle, to) => { eye.position.copy(middle).addScaledVector(LIGHT, 2); eye.lookAt(middle); eye.updateMatrixWorld(); scene.overrideMaterial = this.near; renderer.setRenderTarget(to); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(null); scene.overrideMaterial = overrideMaterial; };
    this.turn = !this.turn; const first = !this.drawn; this.drawn = true;
    if (this.turn || first) { const hips = position(this.body.bone("hips")); draw(this.eye, new THREE.Vector3(hips.x, 0.9, hips.z), this.far); }
    if (!this.turn || first) draw(this.faceEye, position(this.body.bone("head")).add(new THREE.Vector3(0, 0.05, 0)), this.farFace);
    for (const [to, eye] of [[this.shared.fToLight, this.eye], [this.onFace.fToLight, this.faceEye]]) to.value.copy(eye.projectionMatrix).multiply(eye.matrixWorldInverse).multiply(camera.matrixWorld);
  }

  // lamps: [place, colour, how far it reaches in metres] of what shines around her
  lamps(list, camera) {
    for (let i = 0; i < 4; i++) { const [at, colour, reach] = list[i] || []; const v = this.shared.fLamps.value[i]; if (!at) { v.w = 0; continue; } const p = at.clone().applyMatrix4(camera.matrixWorldInverse); v.set(p.x, p.y, p.z, reach); this.shared.fLampColours.value[i].copy(colour); }
  }

  // Screens that are open colour the rims.
  update(dt, pose, camera, screens) {
    this.shared.fLight.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse); this.shared.fBack.value.copy(BACK).transformDirection(camera.matrixWorldInverse);
    const blush = pose.blush || 0; this.warmth += (blush - this.warmth) * gain(dt, blush > this.warmth ? 14 : 2.6); this.blush += (this.warmth - this.blush) * gain(dt, 8); // comes and goes softly
    this.onFace.fBlush.value.x = this.blush < 0.01 ? 0 : this.blush;
    this.away += ((pose.wreath === 2 ? 1 : 0) - this.away) * gain(dt, 1.5);
    this.level += ((pose.holo ? 1 : 0) - this.level) * gain(dt, 3); const main = new THREE.Color(screens.colours.main);
    this.shared.fRimA.value.copy(this.plain[0]).lerp(main, this.level * 0.85).lerp(DREAM[0], this.away); this.shared.fRimB.value.copy(this.plain[1]).lerp(main, this.level * 0.7).lerp(DREAM[1], this.away);
  }
}
