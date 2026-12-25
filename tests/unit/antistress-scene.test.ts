import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Vector3, type SkinnedMesh } from "three";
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
  const status = { hidden: false };
  vi.stubGlobal("window", browser);
  vi.stubGlobal("devicePixelRatio", 3);
  vi.stubGlobal("document", {
    querySelector: (name: string) =>
      name === "button"
        ? button
        : name === "p"
          ? status
          : { clientWidth: 800, clientHeight: 400 },
  });
  vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(loadHero);
  await import("../../client/games/antistress/main.js");
  const show = () => browser.dispatchEvent(new Event("pageshow"));
  const hide = () => browser.dispatchEvent(new Event("pagehide"));
  show();
  hide();
  for (let i = 0; i < 2; i++) {
    show();
    show();
    await vi.waitFor(() => expect(button.disabled).toBe(false));
    expect(getEventListeners(button, "click")).toHaveLength(1);
    expect(getEventListeners(browser, "resize")).toHaveLength(1);
    expect(getEventListeners(browser, "pointermove")).toHaveLength(1);
    expect(getEventListeners(browser, "pointerdown")).toHaveLength(1);
    browser.dispatchEvent(
      Object.assign(new Event("pointermove"), { clientX: 10, clientY: 20 }),
    );
    frame!(performance.now());
    expect(render).toHaveBeenCalledTimes(i + 1);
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
