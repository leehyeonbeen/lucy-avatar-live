import * as THREE from "three";

// The same at any number of pictures a second.
export const gain = (dt, quick) => 1 - Math.exp(-dt * quick);
export const position = (node) => node?.getWorldPosition(new THREE.Vector3());
export const facing = (node) => node?.getWorldQuaternion(new THREE.Quaternion());
export const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
