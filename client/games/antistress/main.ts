import { loadProgress } from "./cloud.js";
import { winterIcon } from "./winter-icons.js";
import { bathHint } from "./bath.js";
import { machines } from "./machines.js";
import { trackRanking } from "./ranking.js";
import { shop } from "./shop.js";
import { locations } from "./locations.js";
import firstIcon from "../ilsur-lovit-chleny/assets/banana.webp?url";
import doubleIcon from "../ilsur-lovit-chleny/assets/banana-golden.webp?url";
import { face } from "./face.js";
import { reactions } from "./reactions.js";
import { models } from "./models.js";
import { hud } from "./hud.js";
import { effects } from "./effects.js";
import { items, type Item } from "./items.js";
import { createCoop } from "./coop.js";
import { gestures } from "./gestures.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { animateRooster } from "./rooster.js";
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "./physics.js";

const walls = import.meta.glob<string>("./walls/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const canvas = document.querySelector("canvas")!;
const menu = document.querySelector("details")!;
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
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    document.querySelector("summary")!.focus();
  }
  if (event.repeat && (event.key === "Enter" || event.key === " "))
    event.preventDefault();
});
performance.mark("physics-start");
const ready = RAPIER.init().then(() => {
  performance.measure("physics-init", "physics-start");
});

function mount(
  signal: AbortSignal,
  hero: THREE.SkinnedMesh,
  progress: Awaited<ReturnType<typeof loadProgress>>,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const physics = createPhysics();
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xffeddb, 3);
  key.position.set(4, 7, 3);
  scene.add(key, new THREE.HemisphereLight(0xf1f2f5, 0xe4d7cc, 1.8));
  const coop = createCoop(physics.world);
  coop.root.rotation.y = Math.atan2(3.8, 6.3);
  coop.root.position.x = -0.45;
  scene.add(coop.root);
  const mural = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5),
    new THREE.MeshBasicMaterial(),
  );
  mural.position.set(0, 2.5, -2.28);
  coop.root.add(mural);
  const loader = new THREE.TextureLoader();
  function backdrop(id: number) {
    mural.visible = false;
    delete canvas.dataset.location;
    const image = loader.load(walls[`./walls/${id}.webp`]!, (loaded) => {
      if (signal.aborted || mural.material.map !== loaded) return;
      mural.visible = true;
      canvas.dataset.location = locations[id]![0];
    });
    image.colorSpace = THREE.SRGBColorSpace;
    mural.material.map?.dispose();
    mural.material.map = image;
    scene.background = new THREE.Color(
      [
        0x351a24, 0x45263b, 0x142338, 0x3e211c, 0x222345, 0x171327, 0x72bcf5,
        0x100b30, 0x0b3048, 0x270619, 0x0f0529,
      ][id]!,
    );
  }
  backdrop(0);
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
  const express = face(hero);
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
  let previous = performance.now(),
    gameTime = previous;
  const clock = () => gameTime + (performance.now() - previous) * ui.rate;
  const response = reactions(hero, signal);
  const controls = gestures(
    canvas,
    camera,
    hero,
    signal,
    clock,
    (id) => {
      store.announce(ui.hit(clock(), false, id));
      stats?.hit(ui.combo);
    },
    (id, spot, combo) => response.hit(id, clock(), spot, combo),
    (id) => ui.cue(id),
    () => {
      if (stats) stats.meters++;
    },
  );
  const gauge = document.createElement("div");
  gauge.setAttribute("aria-live", "polite");
  gauge.className = "absurdity";
  gauge.hidden = true;
  document.body.append(gauge);
  signal.addEventListener("abort", () => gauge.remove());
  const panel = document.querySelector("section")!;
  const caption = document.createElement("aside");
  const previews = models();
  renderer.localClippingEnabled = true;
  const machineFx = machines(scene, hero, previews);
  const thumbnail = document.createElement("img");
  const cache = new Map<string, string>();
  thumbnail.width = thumbnail.height = 96;
  function preview(tool: Item) {
    const cached = cache.get(tool.id);
    if (cached) {
      thumbnail.src = cached;
      caption.prepend(thumbnail);
      return;
    }
    const object = previews.get(tool.id);
    object.rotation.set(0.18, -0.35, 0.12);
    const box = new THREE.Box3().setFromObject(object);
    object.position.sub(box.getCenter(new THREE.Vector3()));
    const size = box.getSize(new THREE.Vector3());
    const r = Math.max(size.x, size.y) * 0.56;
    const lens = new THREE.OrthographicCamera(-r, r, r, -r, 0.01, 50);
    lens.position.z = 10;
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x7795be);
    studio.add(object, key.clone(), new THREE.AmbientLight(0xffffff, 1.8));
    renderer.setSize(96, 96, false);
    renderer.render(studio, lens);
    thumbnail.src = canvas.toDataURL();
    cache.set(tool.id, thumbnail.src);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    caption.prepend(thumbnail);
  }
  const fx = effects(coop, controls, canvas, hero);
  let selected: Item | undefined;
  const hints: Record<string, string> = {
    fist: "Бей или удерживай для серии",
    slipper: "Смахни к стене для отскока",
    pan: "Ударь, чтобы оглушить",
    bat: "Взмахни в сторону броска",
    egg: "Брось в цель или на пол",
    melon: "Прицелься и отпусти",
    pistol: "Веди огонь, удерживая палец",
    grenade: "Положи на пол или смахни",
    bolt: "Веди разряд по комнате",
    ice: "Наведи луч на Ильсура",
    gravity: "Тяни героя или предмет и отпусти",
    spring: "Поставь под героем или рядом",
    storm: "Веди воронку пальцем",
    love: "Прицелься, отпусти и веди",
    disco: "Нажми для танца, удерживай для продолжения",
  };
  const showHints = menu.querySelector("input")!;
  const hintKey = "antistress.hints";
  try {
    showHints.checked = localStorage.getItem(hintKey) === "true";
  } catch {
    // Keep the current session setting if storage is unavailable.
  }
  let inBath = false;
  function updateHint(tool?: Item) {
    caption.hidden = !showHints.checked;
    if (caption.hidden) return;
    caption.textContent = inBath
      ? (tool?.name ?? "Рука") + " · " + bathHint(tool?.id ?? "hand")
      : tool
        ? tool.name + " · " + (tool.hint ?? hints[tool.id])
        : "Рука · Удерживай для захвата";
    if (tool) preview(tool);
  }
  showHints.addEventListener(
    "change",
    () => {
      updateHint(selected);
      try {
        localStorage.setItem(hintKey, String(showHints.checked));
      } catch {
        // The toggle still works for this session.
      }
    },
    { signal },
  );
  function choose(tool?: Item) {
    if (tool && !ui.progress.free && !ui.progress.unlocked(tool.id))
      return store.show(tool.id);
    controls.select(tool);
    selected = tool;
    ui.choose(tool);
    updateHint(tool);
    buttons.forEach((button, index) =>
      button.setAttribute("aria-pressed", String(items[index - 1] === tool)),
    );
  }
  const buttons = [undefined, ...items].map((tool) => {
    const button = document.createElement("button");
    button.title = tool?.name ?? "Рука";
    button.setAttribute("aria-label", button.title);
    const thumb =
      tool?.id === "penis"
        ? firstIcon
        : tool?.id === "dildo"
          ? doubleIcon
          : tool && winterIcon(tool.id);
    if (thumb) {
      const icon = document.createElement("img");
      icon.alt = "";
      icon.src = thumb;
      button.append(icon);
    } else button.textContent = tool?.icon ?? "✋";
    button.addEventListener("click", () => choose(tool), { signal });
    return button;
  });
  const player = Number(document.documentElement?.dataset.player);
  const ui = hud(signal, panel, buttons, choose, player, progress);
  document.body.append(ui.coins);
  signal.addEventListener("abort", () => ui.coins.remove());
  ui.preload();
  const stats = player
    ? trackRanking(
        player,
        ui.progress.earned,
        signal,
        document.querySelector<HTMLAnchorElement>("nav a")!,
      )
    : undefined;
  const santaHat = previews.get("santaHat");
  function syncHat() {
    if (ui.progress.wearing === "santa") {
      santaHat.position.set(0, 0.59, 0.09);
      santaHat.scale.set(1.18, 1.25, 1.42);
      hero.skeleton.getBoneByName("Head")!.add(santaHat);
    } else santaHat.removeFromParent();
  }
  syncHat();
  signal.addEventListener("abort", () => santaHat.removeFromParent());
  const store = shop(signal, ui, hero, restart, () => {
    rooster.outfitChanged();
    syncHat();
  });
  for (const name of ["pointerdown", "pointerup", "touchend", "keydown"]) {
    window.addEventListener(name, ui.unlock, true);
    signal.addEventListener("abort", () =>
      window.removeEventListener(name, ui.unlock, { capture: true }),
    );
  }
  document.addEventListener("visibilitychange", ui.visibility, { signal });
  window.addEventListener("focus", ui.visibility, { signal });
  panel.replaceChildren(
    caption,
    ui.folder,
    ...ui.categories,
    buttons[0]!,
    ui.shopButton,
    ui.empty,
    ...buttons.slice(1),
    ui.more,
  );
  choose();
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
    // Keep the drawing buffer below 2 MP, including high-DPI tablets.
    if (!w || !h) return;
    const ratio = Math.min(
      devicePixelRatio,
      h <= 500 ? 1.5 : 2,
      Math.sqrt(2_000_000 / (w * h)),
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    )
      renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = h <= 500 && camera.aspect >= 1.8 ? 36 : 40;
    home
      .set(3.8, 3.6, 6.3)
      .multiplyScalar(Math.max(1.12, 1.28 / camera.aspect));
    camera.position.copy(home);
    camera.lookAt(0, 1.55, 0);
    camera.updateProjectionMatrix();
  }
  const home = new THREE.Vector3();
  let elapsed = 0;
  const picker = document.querySelector("select")!;
  const special = document.querySelector<HTMLButtonElement>("#special")!;
  special.hidden = true;
  const options = locations.map(([title], i) => {
    const option = document.createElement("option");
    option.textContent =
      i === locations.length - 1 ? "Секретная локация" : title;
    return option;
  });
  picker.replaceChildren(...options);
  picker.addEventListener(
    "change",
    () => {
      const id = picker.selectedIndex;
      const [title, action] = locations[id]!;
      options[id]!.textContent = title;
      ball.visible = shadow.visible = special.hidden = !action;
      special.textContent = action;
      restart();
      coop.select(id);
      backdrop(id);
    },
    { signal },
  );
  special.addEventListener("click", () => coop.activate(), { signal });
  function restart() {
    menu.open = false;
    ui.reset();
    machineFx.clear();
    controls.reset();
    fx.clear();
    response.reset();
    choose();
    coop.reset();
    physics.reset();
    rooster.look(0, 0);
    elapsed = 0;
  }
  let firstFrame = true;
  function render(now: number) {
    const delta = (Math.max(0, now - previous) * ui.rate) / 1000;
    gameTime += (now - previous) * ui.rate;
    ui.update(gameTime);
    camera.position
      .copy(home)
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP, ui.angle);

    // Keep the idle pose on the same timeline as a tap, even after a long spin.
    const machine = controls.machine;
    if (!controls.busy) {
      if (machine?.heldMixer)
        elapsed += THREE.MathUtils.clamp(
          (machine.start + 2000 - gameTime) / 1000 + delta,
          0,
          delta,
        );
      else elapsed += delta;
    }
    if (!controls.frozen)
      rooster.pose(
        controls.busy ? 0 : elapsed,
        gameTime / 1000,
        response.age(gameTime),
        controls.dancing ? controls.danceWeight(gameTime) : 0,
        controls.busy,
        controls.dodge,
        response.plucked(gameTime),
        response.injuries,
      );
    const motion = controls.update(delta, gameTime, now);
    if (inBath !== (controls.machine?.id === "mudBath")) {
      inBath = !inBath;
      updateHint(selected);
    }
    const meter = controls.meter;
    const label = meter.label(gameTime);
    if (label !== gauge.textContent) {
      gauge.hidden = !meter.value;
      gauge.textContent = label;
      gauge.style.backgroundSize = meter.value + "% 100%";
    }
    express(
      gameTime / 1000,
      response.event,
      response.age(gameTime),
      response.speaking(gameTime),
      controls.dancing,
      controls.dodge,
      controls.icy,
      THREE.MathUtils.smoothstep(response.injuries.left - gameTime, 0, 1300),
      THREE.MathUtils.smoothstep(response.injuries.right - gameTime, 0, 1300),
      THREE.MathUtils.smoothstep(response.injuries.nose - gameTime, 0, 1300),
    );
    // Widen the framing for high jumps while keeping the floor in view.
    const rise = Math.max(0, motion.height - 0.18);
    const lift = THREE.MathUtils.smoothstep(
      response.injuries.head - gameTime,
      0,
      1200,
    );
    camera.zoom =
      1 / (1 + 0.24 * lift + rise * 0.21 + controls.framing(gameTime) * 0.16);
    camera.lookAt(0, 1.55 + 0.38 * lift + rise * 0.47, 0);
    camera.updateProjectionMatrix();
    shade.position.set(-0.45, 0.005, 0).addScaledVector(motion.right, motion.x);
    shade.material.opacity = 0.42 / (1 + motion.height);
    ball.position.y = physics.advance(delta);
    for (const blast of controls.blasts) coop.explode(blast);
    const impact = coop.advanceThrows(
      Math.min(delta, 0.05),
      motion.x,
      motion.height,
      controls.spring,
    );
    if (impact) controls.knock(impact);
    const pouring = fx.update(
      gameTime,
      motion,
      selected,
      response.takeShatter(),
    );
    const active = controls.activeSounds(gameTime);
    if (pouring) active.push("pee");
    ui.sync(
      active,
      inBath && (controls.icy || controls.timeStopped)
        ? undefined
        : controls.machine,
      gameTime,
      controls.danceWeight(gameTime),
    );
    key.intensity = controls.dancing
      ? 3 - 2.55 * controls.danceWeight(gameTime)
      : 3;
    const roomHit = coop.tick(delta, motion);
    if (roomHit) controls.knock(roomHit.vx, roomHit);
    coop.update(motion);
    canvas.dataset.broken = String(coop.broken);
    previous = now;
    shadow.material.opacity = 0.45 / ball.position.y;
    camera.updateMatrixWorld();
    response.update(gameTime, camera, gauge.offsetTop + gauge.offsetHeight + 6);
    machineFx.update(
      controls.machine,
      gameTime,
      controls.dirty,
      controls.danceWeight(gameTime),
    );
    canvas.dataset.machine = controls.machine?.id ?? "";
    if (firstFrame) performance.mark("render-start");
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      performance.measure("first-render", "render-start");
      performance.mark("scene-ready");
      status.textContent = "100% · Готово!";
      reset.disabled = false;
    } else if (!status.hidden) {
      status.hidden = true;
    }
    if (import.meta.env.VITE_E2E_TEST && location.search.includes("profile")) {
      canvas.dataset.memory = JSON.stringify(renderer.info.memory);
    }
  }
  signal.addEventListener("abort", () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerdown", follow);
    observer.disconnect();
    reset.removeEventListener("click", restart);

    panel.replaceChildren();
    machineFx.dispose();
    previews.dispose();
    fx.dispose();
    mural.material.map!.dispose();
    mural.material.dispose();
    mural.geometry.dispose();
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
  // Dynamic viewport units may settle after the window resize event.
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reset.addEventListener("click", restart);
  renderer.setAnimationLoop(render);
}

export async function start(signal: AbortSignal, bytes: ArrayBuffer) {
  performance.mark("parse-start");
  const [progress, , model] = await Promise.all([
    loadProgress(Number(document.documentElement.dataset.player), signal).catch(
      (cause) => {
        const error = new Error("Не удалось загрузить прогресс", { cause });
        error.name = "ProgressLoadError";
        throw error;
      },
    ),
    ready,
    new GLTFLoader().parseAsync(bytes, "").then((model) => {
      performance.measure("model-parse", "parse-start");
      return model;
    }),
  ]);
  if (!signal.aborted)
    mount(
      signal,
      model.scene.getObjectByName("Ilsur") as THREE.SkinnedMesh,
      progress,
    );
}
