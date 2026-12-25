import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "./physics.js";

const canvas = document.querySelector("canvas")!;
const reset = document.querySelector("button")!;
const status = document.querySelector("p")!;
const ready = RAPIER.init();

function mount(signal: AbortSignal) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const physics = createPhysics();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x182448);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xffeddb, 3);
  key.position.set(4, 7, 3);
  scene.add(key, new THREE.HemisphereLight(0xc3edff, 0xc29cff, 1.8));
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x318caa }),
  );
  platform.position.y = -0.15;
  const grid = new THREE.GridHelper(6, 12, 0x80dadd, 0x53b3cc);
  grid.position.y = 0.002;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0xff622e, roughness: 0.28 }),
  );
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 48),
    new THREE.MeshBasicMaterial({ color: 0x10204c, transparent: true }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  scene.add(platform, grid, ball, shadow);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position
      .set(4, 5, 9)
      .multiplyScalar(Math.max(1.12, 1.28 / camera.aspect));
    camera.lookAt(0, 1.3, 0);
    camera.updateProjectionMatrix();
  }
  let previous = performance.now();
  function render(now: number) {
    ball.position.y = physics.advance(Math.max(0, now - previous) / 1000);
    previous = now;
    shadow.material.opacity = 0.45 / ball.position.y;
    renderer.render(scene, camera);
  }
  signal.addEventListener("abort", () => {
    renderer.setAnimationLoop(null);
    for (const mesh of [platform, grid, ball, shadow]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    renderer.dispose();
    physics.dispose();
    reset.disabled = true;
  });
  resize();
  window.addEventListener("resize", resize, { signal });
  reset.addEventListener("click", physics.reset, { signal });
  renderer.setAnimationLoop(render);
  reset.disabled = false;
  status.hidden = true;
}

let active: AbortController | undefined;
window.addEventListener("pagehide", () => {
  active?.abort();
  active = undefined;
});
window.addEventListener("pageshow", async () => {
  if (active) return;
  active = new AbortController();
  const { signal } = active;
  try {
    await ready;
    if (!signal.aborted) mount(signal);
  } catch {
    active?.abort();
    status.hidden = false;
    status.textContent =
      "Не удалось открыть сцену. Проверьте поддержку WebGL 2.";
  }
});
