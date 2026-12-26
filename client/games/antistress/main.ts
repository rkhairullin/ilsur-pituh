import { createCoop } from "./coop.js";
import { gestures } from "./gestures.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "./ilsur.glb?url";
import { animateRooster } from "./rooster.js";
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "./physics.js";

const canvas = document.querySelector("canvas")!;
const reset = document.querySelector("button")!;
const status = document.querySelector("p")!;
// Keep the whole game surface protected, including controls and loading states.
for (const type of [
  "contextmenu",
  "selectstart",
  "dragstart",
  "gesturestart",
  "gesturechange",
]) {
  window.addEventListener(type, (event) => event.preventDefault(), {
    capture: true,
    passive: false,
  });
}
window.addEventListener("keydown", (event) => {
  if (event.repeat && (event.key === "Enter" || event.key === " "))
    event.preventDefault();
});
const ready = RAPIER.init();

function mount(signal: AbortSignal, hero: THREE.SkinnedMesh) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const physics = createPhysics();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x182448);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xffeddb, 3);
  key.position.set(4, 7, 3);
  scene.add(key, new THREE.HemisphereLight(0xf1f2f5, 0xe4d7cc, 1.8));
  const coop = createCoop(physics.world);
  coop.root.rotation.y = Math.atan2(3.8, 6.3);
  coop.root.position.x = -0.45;
  scene.add(coop.root);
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
  coop.root.add(ball, shadow);
  const rooster = animateRooster(hero);
  hero.position.x = -0.45;
  hero.rotation.y = 0.09;
  ball.position.x = shadow.position.x = 2.2;
  ball.position.z = shadow.position.z = -1.65;
  const shade = shadow.clone();
  shade.material = shadow.material.clone();
  shade.material.opacity = 0.42;
  shade.scale.set(1.9, 2.1, 1);
  shade.position.x = hero.position.x;
  scene.add(hero, shade);
  const controls = gestures(canvas, camera, hero, signal);
  function follow(event: PointerEvent) {
    rooster.look(
      (2 * event.clientX) / canvas.clientWidth - 1,
      (2 * event.clientY) / canvas.clientHeight - 1,
    );
  }
  window.addEventListener("pointermove", follow);
  window.addEventListener("pointerdown", follow);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position
      .set(3.8, 3.6, 6.3)
      .multiplyScalar(Math.max(1.12, 1.28 / camera.aspect));
    camera.lookAt(0, 1.55, 0);
    camera.updateProjectionMatrix();
  }
  let previous = performance.now();
  let elapsed = 0;
  function restart() {
    controls.reset();
    coop.reset();
    physics.reset();
    rooster.look(0, 0);
    elapsed = 0;
  }
  function render(now: number) {
    const delta = Math.max(0, now - previous) / 1000;
    if (!controls.busy) elapsed += delta;
    if (!controls.frozen) rooster.pose(controls.busy ? 0 : elapsed);
    const motion = controls.update(delta, now);
    shade.position.set(-0.45, 0.005, 0).addScaledVector(motion.right, motion.x);
    shade.material.opacity = 0.42 / (1 + motion.height);
    ball.position.y = physics.advance(delta);
    coop.update(motion);
    canvas.dataset.broken = String(coop.broken);
    previous = now;
    shadow.material.opacity = 0.45 / ball.position.y;
    renderer.render(scene, camera);
  }
  signal.addEventListener("abort", () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerdown", follow);
    window.removeEventListener("resize", resize);
    reset.removeEventListener("click", restart);
    coop.dispose();
    for (const mesh of [ball, shadow]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    shade.material.dispose();
    hero.geometry.dispose();
    (hero.material as THREE.Material).dispose();
    hero.skeleton.dispose();
    renderer.dispose();
    physics.dispose();
    reset.disabled = true;
  });
  resize();
  window.addEventListener("resize", resize);
  reset.addEventListener("click", restart);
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
    const [, model] = await Promise.all([
      ready,
      new GLTFLoader().loadAsync(modelUrl),
    ]);
    if (!signal.aborted)
      mount(signal, model.scene.getObjectByName("Ilsur") as THREE.SkinnedMesh);
  } catch {
    if (signal.aborted) return;
    active?.abort();
    status.hidden = false;
    status.textContent =
      "Не удалось открыть сцену. Проверьте загрузку модели и поддержку WebGL 2.";
  }
});
