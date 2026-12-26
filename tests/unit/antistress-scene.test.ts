import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "../../client/games/antistress/physics.js";
import { createCoop } from "../../client/games/antistress/coop.js";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { PerspectiveCamera, Vector3, type SkinnedMesh } from "three";
import { animateRooster } from "../../client/games/antistress/rooster.js";
const loadHero = () =>
  new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync("client/games/antistress/ilsur.glb")).buffer,
    "",
  );
import { getEventListeners } from "node:events";
import { test, expect, vi, afterEach } from "vitest";

const render = vi.fn();
const dispose = vi.fn();
let frame: ((now: number) => void) | null;
let unavailable = false;
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  WebGLRenderer: class {
    constructor() {
      if (unavailable) throw Error("No WebGL");
    }
    setPixelRatio() {}
    setSize() {}
    setAnimationLoop(callback: typeof frame) {
      frame = callback;
    }
    render = render;
    dispose = dispose;
  },
}));
afterEach(() => vi.unstubAllGlobals());

test("one scene per visible page and no handlers after exit", async () => {
  const browser = Object.assign(new EventTarget(), { performance });
  const button = Object.assign(new EventTarget(), { disabled: true });
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 800,
    clientHeight: 400,
    dataset: { motion: "" },
    hasPointerCapture: () => false,
    setPointerCapture: vi.fn(),
  });
  const panel = { replaceChildren: vi.fn() };
  const effect = {
    style: {},
    textContent: "",
    animate: vi.fn(() => ({ cancel: vi.fn() })),
  };
  const status = { hidden: false };
  vi.stubGlobal("window", browser);
  vi.stubGlobal("devicePixelRatio", 3);
  vi.stubGlobal("document", {
    createElement: () =>
      Object.assign(new EventTarget(), { setAttribute: vi.fn() }),
    querySelector: (name: string) =>
      name === "section"
        ? panel
        : name === "i"
          ? effect
          : name === "button"
            ? button
            : name === "p"
              ? status
              : canvas,
  });
  vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(loadHero);
  await import("../../client/games/antistress/main.js");
  for (const type of [
    "contextmenu",
    "selectstart",
    "dragstart",
    "gesturestart",
    "gesturechange",
  ]) {
    expect(browser.dispatchEvent(new Event(type, { cancelable: true }))).toBe(
      false,
    );
  }
  for (const key of ["Enter", " ", "Tab"]) {
    for (const repeat of [true, false]) {
      const event = Object.assign(new Event("keydown", { cancelable: true }), {
        key,
        repeat,
      });
      expect(browser.dispatchEvent(event)).toBe(!repeat || key === "Tab");
    }
  }
  const show = () => browser.dispatchEvent(new Event("pageshow"));
  const hide = () => browser.dispatchEvent(new Event("pagehide"));
  show();
  hide();
  for (let i = 0; i < 2; i++) {
    show();
    show();
    await vi.waitFor(() => expect(button.disabled).toBe(false));
    expect(getEventListeners(button, "click")).toHaveLength(1);
    expect(getEventListeners(browser, "resize")).toHaveLength(2);
    expect(getEventListeners(browser, "pointermove")).toHaveLength(1);
    expect(getEventListeners(browser, "pointerdown")).toHaveLength(1);
    browser.dispatchEvent(
      Object.assign(new Event("pointermove"), { clientX: 10, clientY: 20 }),
    );
    frame!(performance.now());
    expect(render).toHaveBeenCalledTimes(i * 3 + 1);
    render.mock.lastCall![1].updateMatrixWorld();
    const tapStart = performance.now();
    for (const type of ["pointerdown", "pointerup"]) {
      canvas.dispatchEvent(
        Object.assign(
          Object.defineProperty(new Event(type), "timeStamp", {
            value: tapStart + (type === "pointerdown" ? 0 : 50),
          }),
          {
            clientX: 423,
            clientY: 210,
            pointerId: 1,
            button: 0,
          },
        ),
      );
      frame!(tapStart + (type === "pointerdown" ? 30 : 60));
    }
    expect(canvas.dataset.motion).toBe("tap");
    button.dispatchEvent(new Event("click"));
    expect(canvas.dataset.motion).toBe("idle");
    if (i === 1) {
      const buttons = panel.replaceChildren.mock
        .lastCall! as HTMLButtonElement[];
      for (const [name, icon, duration] of [
        ["Заморозка", "🧊❄️", 1500],
        ["Кулак", "👊💥", 360],
      ] as const) {
        buttons
          .find((b) => b.title === name)!
          .dispatchEvent(new Event("click"));
        canvas.dispatchEvent(
          Object.assign(new Event("pointerdown"), {
            clientX: 423,
            clientY: 210,
            pointerId: 1,
            button: 0,
          }),
        );
        frame!(performance.now());
        expect(effect.textContent).toBe(icon);
        expect(effect.animate).toHaveBeenLastCalledWith(
          expect.any(Array),
          expect.objectContaining({ duration }),
        );
        button.dispatchEvent(new Event("click"));
        expect(effect.textContent).toBe("");
      }
      expect(
        effect.animate.mock.results[0]!.value.cancel,
      ).toHaveBeenCalledOnce();
    }
    hide();
    expect(frame).toBeNull();
    expect(getEventListeners(browser, "pointermove")).toHaveLength(0);
    expect(getEventListeners(browser, "pointerdown")).toHaveLength(0);
    expect(getEventListeners(button, "click")).toHaveLength(0);
    expect(getEventListeners(browser, "resize")).toHaveLength(0);
    expect(dispose).toHaveBeenCalledTimes(i + 1);
  }
  vi.mocked(GLTFLoader.prototype.loadAsync).mockRejectedValueOnce(
    new Error("offline"),
  );
  show();
  hide();
  await new Promise((resolve) => setImmediate(resolve));
  expect(status.hidden).toBe(true);
  unavailable = true;
  show();
  await vi.waitFor(() => expect(status.hidden).toBe(false));
  expect(button.disabled).toBe(true);
});

test("GLB rig tracks input, blinks, reaches the floor and recovers", async () => {
  const mesh = (await loadHero()).scene.getObjectByName("Ilsur") as SkinnedMesh;
  const hero = animateRooster(mesh);
  const joint = (name: string) => mesh.skeleton.getBoneByName(name)!;
  for (const name of ["Tail", "WingL", "WingR", "LegL", "LegR"])
    expect(joint(name).isBone).toBe(true);
  hero.look(-2, -2);
  hero.pose(1.4);
  expect(joint("Head").rotation.y).toBeCloseTo(-0.27);
  expect(joint("Head").rotation.x).toBeCloseTo(-0.5);
  for (const eye of ["EyeL", "EyeR"])
    expect(joint(eye).scale.y).toBeLessThan(0.1);
  hero.look(1, 1);
  hero.pose(3.5);
  mesh.updateMatrixWorld(true);
  const vertex = new Vector3();
  let lowest = Infinity;
  for (let i = 0; i < mesh.geometry.getAttribute("position").count; i++) {
    if (
      mesh.geometry.getAttribute("skinIndex").getX(i) ===
      mesh.skeleton.bones.indexOf(joint("Head"))
    )
      lowest = Math.min(lowest, mesh.getVertexPosition(i, vertex).y);
  }
  expect(lowest).toBeGreaterThanOrEqual(0);
  expect(lowest).toBeLessThan(0.01);
  hero.pose(5);
  expect(joint("Body").rotation.x).toBe(0);
  expect(joint("Head").rotation.y).toBeCloseTo(1.03);
  expect(joint("Head").rotation.x).toBeCloseTo(0.26);
  expect(joint("EyeL").scale.y).toBe(1);
});

import { gestures } from "../../client/games/antistress/gestures.js";
async function setupGesture(captured = true) {
  vi.stubGlobal("window", new EventTarget());
  const mesh = (await loadHero()).scene.getObjectByName("Ilsur") as SkinnedMesh;
  const camera = new PerspectiveCamera(40, 740 / 360, 0.1, 60);
  camera.position.set(3.8, 3.6, 6.3).multiplyScalar(1.12);
  camera.lookAt(0, 1.55, 0);
  camera.updateMatrixWorld();
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 740,
    clientHeight: 360,
    dataset: {} as Record<string, string>,
    hasPointerCapture: () => captured,
    releasePointerCapture: vi.fn(),
    setPointerCapture: vi.fn(),
  });
  const controls = gestures(
    canvas as unknown as HTMLCanvasElement,
    camera,
    mesh,
    new AbortController().signal,
  );
  animateRooster(mesh).pose(0);
  controls.update(0, 0);
  const send = (
    type: string,
    t: number,
    clientX = 350,
    clientY = 190,
    pointerId = 1,
  ) => {
    const e = Object.assign(new Event(type, { cancelable: true }), {
      clientX,
      clientY,
      pointerId,
      button: 0,
    });
    Object.defineProperty(e, "timeStamp", { value: t });
    return canvas.dispatchEvent(e);
  };
  return { controls, send, data: canvas.dataset, mesh, canvas };
}
test.each([
  [325, 120, "Head"],
  [395, 190, "WingR"],
  [364, 257, "LegR"],
  [409, 143, "Tail"],
] as const)("grab at %i,%i selects %s", async (x, y, part) => {
  const { controls, send, data } = await setupGesture();
  send("pointerdown", 0, x, y);
  expect(data.part).toBe(part);
  controls.update(0.01, 219);
  expect(data.motion).toBe("pressed");
  controls.update(0.01, 220);
  expect(data.motion).toBe("grab");
  send("pointerdown", 240, 350, 190, 2);
  send("pointermove", 250, 200, 190, 2);
  send("pointerup", 260, 200, 190, 2);
  send("pointercancel", 260, 200, 190, 2);
  expect(controls.frozen).toBe(true);
  send("pointermove", 270, x + 30, y - 45);
  expect(controls.update(0.01, 270).height).toBeGreaterThan(0);
  send("pointercancel", 280);
  expect(controls.frozen).toBe(false);
  for (let i = 0; i < 60; i++) controls.update(0.05, 300 + i * 50);
  expect(data.motion).toBe("idle");
});
test("throw follows release speed and settles upright", async () => {
  async function launch(duration: number) {
    const { send, controls, data, mesh } = await setupGesture();
    send("pointerdown", 0);
    send("pointermove", 300);
    send("pointerup", 300 + duration, 365, 170);
    expect(data.motion).toBe("throw");
    const first = controls.update(0.05, 500);
    for (let i = 0; i < 10; i++) controls.update(0.05, 550 + i * 50);
    expect(Math.abs(mesh.rotation.z)).toBeGreaterThan(1);
    for (let i = 0; i < 60; i++) controls.update(0.05, 1100 + i * 50);
    expect(controls.busy).toBe(false);
    expect(mesh.rotation.z).toBeCloseTo(0);
    return first;
  }
  const fast = await launch(40),
    slow = await launch(100);
  expect(fast.height).toBeGreaterThan(slow.height);
  expect(fast.x).toBeGreaterThan(slow.x);
});
test("miss, tap, double, swipe and interrupted drag", async () => {
  const { send, data, controls } = await setupGesture();

  send("pointerdown", 0, 10, 10);
  expect(controls.frozen).toBe(false);
  for (const t of [10, 200]) {
    send("pointerdown", t);
    send("pointerup", t + 20);
    expect(data.motion).toBe(t === 10 ? "tap" : "double");
  }
  send("pointerdown", 300);
  send("pointerup", 400, 200, 190);
  expect(data.motion).toBe("swipe");
  for (let i = 0; i < 80; i++) controls.update(0.05, 450 + i * 50);
  expect(data.motion).toBe("idle");
  window.dispatchEvent(new Event("blur"));
});

test("a single flick after a long hold carries momentum, waiting before release stops it", async () => {
  for (const pause of [0, 200]) {
    const { send, controls } = await setupGesture();
    send("pointerdown", 0);
    controls.update(0.05, 500);
    send("pointermove", 600, 380, 170);
    const held = controls.update(0.01, 600);
    send("pointerup", 600 + pause, 380, 170);
    const flight = controls.update(0.05, 650 + pause);
    if (pause) expect(flight.x).toBeCloseTo(held.x);
    else expect(flight.x).toBeGreaterThan(held.x);
  }
});
test("a swipe begun before the hold threshold remains a swipe", async () => {
  const { send, controls, data } = await setupGesture();
  send("pointerdown", 0);
  send("pointermove", 110, 300);
  controls.update(0.05, 240);
  send("pointerup", 260, 240);
  expect(data.motion).toBe("swipe");
});

test.each([-1, 1])(
  "strong throw toward side %i stays inside the coop",
  async (side) => {
    const { controls, send, mesh } = await setupGesture();
    await RAPIER.init();
    const physics = createPhysics();
    const coop = createCoop(physics.world);
    send("pointerdown", 0);
    send("pointermove", 300, 350 + side * 600, -300);
    send("pointerup", 310, 350 + side * 630, -330);
    for (let frame = 0; frame < 55; frame++) {
      const motion = controls.update(0.05, 310 + frame * 50);
      coop.update(motion);
      const { height, right } = motion;
      expect(height).toBeLessThanOrEqual(2.6);
      expect(height).toBeGreaterThanOrEqual(0);
      mesh.updateMatrixWorld(true);
      const point = new Vector3();
      let extent = 0;
      for (let i = 0; i < mesh.geometry.attributes.position!.count; i += 5) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        point.x += 0.45;
        extent = Math.max(extent, Math.abs(point.dot(right)));
      }
      expect(extent).toBeLessThan(3.53);
    }
    expect(
      coop.root.children.some((o) => o.name === "wall" && !o.visible),
    ).toBe(true);
    coop.dispose();
    physics.dispose();
    controls.reset();
    expect(controls.update(0.05, 4000)).toMatchObject({
      x: 0,
      height: 0,
      angle: 0,
    });
  },
);

test.each([true, false])(
  "reset during grab with capture %s cancels release",
  async (captured) => {
    const { controls, send, canvas } = await setupGesture(captured);
    send("pointerdown", 0);
    send("pointermove", 300, 600, 40);
    expect(controls.frozen).toBe(true);
    controls.reset();
    expect(canvas.releasePointerCapture).toHaveBeenCalledTimes(
      captured ? 1 : 0,
    );
    send("pointerup", 310, 680, 50);
    expect(controls.busy).toBe(false);
    expect(controls.update(0.05, 350)).toMatchObject({
      x: 0,
      height: 0,
      angle: 0,
    });
  },
);

import { items } from "../../client/games/antistress/items.js";
test.each(items)(
  "$name hits only the hero, repeats and stops on cancellation",
  async (tool) => {
    const { controls, send, data } = await setupGesture();
    controls.select(tool);
    send("pointerdown", 0, 20, 20);
    expect(data.uses).toBe("0");
    send("pointerdown", 1);
    const now = performance.now();
    expect(data.motion).toBe(tool.id);
    send("pointerdown", 2, 350, 190, 2);
    send("pointercancel", 3, 350, 190, 2);
    const motion = controls.update(0.03, now + 10);
    expect(data.uses).toBe("1");
    expect(motion.height).toBeCloseTo(Math.max(0, tool.lift - 0.45) * 0.03);
    controls.update(0.03, now + tool.interval + 1);
    expect(data.uses).toBe("2");
    send("pointercancel", 5);
    controls.update(0.03, now + 3000);
    expect(data.uses).toBe("2");
    controls.reset();
    expect(controls.update(0.03, now + 4000).height).toBe(0);
    expect(data.motion).toBe("idle");
  },
);

test.each(["release", "switch", "reset"])(
  "%s stops a held freeze",
  async (mode) => {
    const { controls, send, data, canvas } = await setupGesture();
    controls.select(items.find((tool) => tool.id === "ice"));
    send("pointerdown", 0);
    expect(controls.frozen).toBe(true);
    if (mode === "release") send("pointerup", 5);
    else if (mode === "switch") controls.select(items[0]);
    else controls.reset();
    expect(canvas.releasePointerCapture).toHaveBeenCalledWith(1);
    controls.update(0.05, performance.now() + 2000);
    expect(controls.frozen).toBe(false);
    expect(data.uses).toBe(mode === "release" ? "1" : "0");
  },
);

test("a second fist hit pushes the displaced hero back toward the centre", async () => {
  const { controls, send } = await setupGesture();
  controls.select(items[0]);
  send("pointerdown", 0);
  send("pointerup", 1);
  const now = performance.now();
  const first = controls.update(0.03, now);
  expect(first.x).toBeGreaterThan(0);
  send("pointerdown", 2);
  expect(controls.update(0.03, now + 30).x).toBeLessThan(first.x);
});
