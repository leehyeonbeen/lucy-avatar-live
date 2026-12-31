// Light on the floor under her feet, in the colours of her rim: without it she seems cut off at her soles.
import * as THREE from "three";
import { position, gain } from "../shared.js";

const VERTEX = "uniform vec3 middle; varying vec2 at; varying float across; void main() { at = uv * 2.0 - 1.0; across = (modelViewMatrix * vec4(position, 1.0)).x - (viewMatrix * vec4(middle, 1.0)).x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FRAGMENT = `uniform vec3 left, right; uniform float level; varying vec2 at; varying float across;
void main() {
  float d = length(at);
  gl_FragColor = vec4(mix(left, right, smoothstep(-0.2, 0.2, across)), level * exp(-d * d * 3.4) * smoothstep(1.0, 0.75, d));
  #include <colorspace_fragment>
}`;

export class Floor {
  constructor(scene, body, { fRimA: left, fRimB: right }) {
    this.body = body; this.middle = { value: new THREE.Vector3() };
    const shape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.feet = ["left", "right"].map((side) => {
      const light = new THREE.Mesh(shape, new THREE.ShaderMaterial({ uniforms: { left, right, middle: this.middle, level: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false }));
      light.renderOrder = -1; light.frustumCulled = false; scene.add(light);
      return { side, light, near: 1, rest: Infinity };
    });
  }

  // A foot in the air has less light under it, and wider.
  update(dt) {
    this.middle.value.set(0, 0, 0);
    for (const foot of this.feet) {
      const ankle = position(this.body.bone(foot.side + "Foot")), toes = position(this.body.bone(foot.side + "Toes")) || ankle, at = ankle.clone().lerp(toes, 0.6);
      foot.rest = Math.min(foot.rest, toes.y);
      foot.near += (Math.exp(-9 * (toes.y - foot.rest)) - foot.near) * gain(dt, 14);
      foot.light.position.set(at.x, 0.001, at.z); foot.light.scale.set(0.6 - 0.2 * foot.near, 1, 0.62);
      foot.light.material.uniforms.level.value = 0.5 * foot.near;
      this.middle.value.addScaledVector(at, 0.5);
    }
  }
}
