// The stage: renderer (WebGPU, falling back to WebGL2 by itself), camera, the sun and its shadows, the air.
import * as THREE from 'three/webgpu';
import { fog, positionWorld } from 'three/tsl';
import { atm, cloudShade, airTint, airFactor } from '../world/atmosphere.js';

export async function createStage(canvas) {
  const q = new URLSearchParams(location.search);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.has('webgl'), powerPreference: 'high-performance' });
  await renderer.init();
  renderer.toneMapping = THREE.NoToneMapping;                       // the film response in post/pipeline.js does this job
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.6, 190);
  scene.fogNode = fog(airTint(), airFactor());
  // The one light: the sun, with its colour dimmed where a cloud's shadow is passing over the ground.
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.colorNode = atm.sunColor.mul(cloudShade(positionWorld));
  sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.5;
  scene.add(sun); scene.add(sun.target);
  const stage = { renderer, scene, camera, sun, isWebGPU: !!renderer.backend.isWebGPUBackend, dpr: 1, shadowRange: 0 };
  stage.resize = function (dpr) { stage.dpr = dpr; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dpr)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  stage.setShadows = function (size, range) {
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    const c = sun.shadow.camera; c.left = -range; c.right = range; c.top = range; c.bottom = -range; c.near = 1; c.far = 220; c.updateProjectionMatrix(); stage.shadowRange = range; stage.shadowSize = size;
  };
  /* the game's camera (an eye, a target, a zoom) onto the lens */
  stage.aim = function (cam, far) {
    camera.position.set(cam.eye[0], cam.eye[1], cam.eye[2]); camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    camera.fov = 2 * Math.atan(1 / cam.zoom) * 180 / Math.PI; camera.near = cam.near || 0.6; camera.far = far; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  /* keep the shadow map centred a little ahead of her, moving in whole texels so shadow edges do not shimmer as she walks */
  const v = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), d = new THREE.Vector3();
  stage.follow = function (focus) {
    d.copy(atm.sunDir.value); right.set(0, 1, 0).cross(d).normalize(); up.copy(d).cross(right).normalize();
    const texel = (2 * stage.shadowRange) / stage.shadowSize; v.set(focus[0], focus[1], focus[2]);
    const x = Math.round(v.dot(right) / texel) * texel, y = Math.round(v.dot(up) / texel) * texel, z = v.dot(d);
    v.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(d, z);
    sun.target.position.copy(v); sun.position.copy(v).addScaledVector(d, 110); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  };
  return stage;
}
