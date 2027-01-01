import { outfits } from "../../client/games/antistress/progress.js";
import { face } from "../../client/games/antistress/face.js";
import RAPIER from "@dimforge/rapier3d-compat";
import { createPhysics } from "../../client/games/antistress/physics.js";
import { createCoop } from "../../client/games/antistress/coop.js";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  FileLoader,
  PerspectiveCamera,
  Vector3,
  type Scene,
  type SkinnedMesh,
} from "three";
import { animateRooster } from "../../client/games/antistress/rooster.js";
const loadHero = () =>
  new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync("client/games/antistress/ilsur.glb")).buffer,
    "",
  );
import { getEventListeners } from "node:events";
import { test, expect, vi, afterEach } from "vitest";

const finishWall: Array<() => void> = [];
const render = vi.fn();
const dispose = vi.fn();
let frame: ((now: number) => void) | null;
let unavailable = false;
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  TextureLoader: class {
    load(url: string, onLoad: (image: object) => void) {
      expect(url).toContain(".webp");
      const image = { dispose: vi.fn() };
      finishWall.push(() => onLoad(image));
      return image;
    }
  },
  WebGLRenderer: class {
    constructor() {
      if (unavailable) throw Error("No WebGL");
    }
    info = { memory: { textures: 1 } };
    ratio = 1;
    getPixelRatio() {
      return this.ratio;
    }
    setPixelRatio(value: number) {
      this.ratio = value;
    }
    setSize() {}
    setAnimationLoop(callback: typeof frame) {
      frame = callback;
    }
    render = render;
    dispose = dispose;
  },
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// V8 coverage took 76 seconds to raycast and render all 190 tools on the skinned mesh.
test("one scene per visible page and no handlers after exit", async () => {
  const browser = Object.assign(new EventTarget(), {
    performance,
    setInterval,
  });
  const button = Object.assign(new EventTarget(), { disabled: true });
  const canvas = Object.assign(new EventTarget(), {
    width: 1200,
    height: 600,
    clientWidth: 800,
    toDataURL: () => "data:image/png",
    clientHeight: 400,
    dataset: { motion: "" },
    hasPointerCapture: () => false,
    setPointerCapture: vi.fn(),
  });
  const special = Object.assign(new EventTarget(), {
    hidden: true,
    textContent: "",
  });
  const picker = Object.assign(new EventTarget(), {
    replaceChildren: vi.fn(),
    selectedIndex: 1,
  });
  const panel = {
    classList: { toggle: vi.fn() },
    insertBefore: vi.fn(),
    replaceChildren: vi.fn(),
  };
  const status = { hidden: false };
  const observe = vi.fn(),
    disconnect = vi.fn(),
    focus = vi.fn();
  let resized!: () => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  const hints = Object.assign(new EventTarget(), { checked: false });
  const menu = { open: false, focus, querySelector: () => hints };
  let dismiss: () => void = () => {};
  Object.assign(browser, {
    setTimeout: (callback: () => void, delay: number) => {
      if (delay === 750) return 2;
      expect(delay).toBe(3200);
      dismiss = callback;
      return 1;
    },
  });
  const mounted = vi.spyOn(
    await import("../../client/games/antistress/shop.js"),
    "shop",
  );
  const appendBody = vi.fn();
  let quotaExceeded = false;
  let saved = JSON.stringify({ coins: 150000, owned: ["tux"], wearing: "tux" });
  const goods = {
    children: [] as HTMLButtonElement[],
    replaceChildren() {
      this.children = [];
    },
    append(b: HTMLButtonElement) {
      this.children.push(b);
    },
  };
  const controls = Array.from({ length: 5 }, () => ({
    setAttribute: vi.fn(),
    focus: vi.fn(),
    onclick: () => {},
  }));
  const note = { textContent: "" };
  const wallet = vi.fn();
  const dialog = {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
      this.onclose();
    },
    onclose: () => {},
    querySelector: (q: string) =>
      q === ".goods" ? goods : q === "small" ? note : {},
    querySelectorAll: () => controls,
    setAttribute: vi.fn(),
    remove: vi.fn(),
  };
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (key === "antistress.catalog.v1" ? saved : null),
    setItem: (key: string, value: string) => {
      if (quotaExceeded) throw Error("quota");
      if (key === "antistress.catalog.v1") saved = value;
    },
  });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("devicePixelRatio", 3);
  vi.stubGlobal("innerWidth", 800);
  vi.stubGlobal("innerHeight", 400);
  vi.stubGlobal("Path2D", class {});
  const player = { player: "" };
  const save = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ player: 17, version: "", data: null }),
  });
  vi.stubGlobal("fetch", save);
  vi.stubGlobal("location", { search: "?profile" });
  vi.stubEnv("VITE_E2E_TEST", "1");
  const doc = new EventTarget();
  vi.stubGlobal("document", {
    documentElement: { dataset: player },
    addEventListener: doc.addEventListener.bind(doc),
    body: { append: appendBody },
    createElement: (tag: string) =>
      tag === "dialog"
        ? dialog
        : Object.assign(new EventTarget(), {
            setAttribute: vi.fn(),
            focus: vi.fn(),
            replaceWith: wallet,
            querySelector: () => ({ style: {} }),
            append: vi.fn(),
            style: {},
            offsetWidth: 100,
            offsetHeight: 30,
            getContext: () => ({
              save: vi.fn(),
              restore: vi.fn(),
              translate: vi.fn(),
              scale: vi.fn(),
              rotate: vi.fn(),
              fillText: vi.fn(),
              beginPath: vi.fn(),
              ellipse: vi.fn(),
              fill: vi.fn(),
            }),
            prepend: vi.fn(),
            remove: vi.fn(),
            classList: { toggle: vi.fn() },
          }),
    querySelector: (name: string) =>
      name === "#special"
        ? special
        : name === "summary" || name === "details"
          ? menu
          : name === "select"
            ? picker
            : name === "section" || name === "nav"
              ? panel
              : name === "button"
                ? button
                : name === "p"
                  ? status
                  : canvas,
  });
  vi.spyOn(FileLoader.prototype, "loadAsync").mockImplementation(
    async (_, progress) => {
      progress?.({ loaded: 1, total: 0 } as ProgressEvent);
      expect(status).toHaveProperty("textContent", "Загрузка Ильсура…");
      progress?.({ loaded: 1, total: 2 } as ProgressEvent);
      expect(status).toHaveProperty("textContent", "Загрузка Ильсура · 50%");
      progress?.({ loaded: 2, total: 2 } as ProgressEvent);
      expect(status).toHaveProperty("textContent", "Загрузка Ильсура · 99%");
      return Uint8Array.from(readFileSync("client/games/antistress/ilsur.glb"))
        .buffer;
    },
  );
  await import("../../client/games/antistress/boot.js");
  const { start } = await import("../../client/games/antistress/main.js");
  const abort = new AbortController();
  const parsing = start(
    abort.signal,
    Uint8Array.from(readFileSync("client/games/antistress/ilsur.glb")).buffer,
  );
  abort.abort();
  await parsing;
  expect(frame).toBeFalsy();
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
  menu.open = true;
  browser.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  expect(menu.open).toBe(false);
  expect(focus).toHaveBeenCalledOnce();
  const show = () => browser.dispatchEvent(new Event("pageshow"));
  const hide = () => browser.dispatchEvent(new Event("pagehide"));
  vi.mocked(FileLoader.prototype.loadAsync).mockImplementationOnce(
    async (_, progress) => {
      hide();
      progress?.({ loaded: 2, total: 3 } as ProgressEvent);
      return new ArrayBuffer(0);
    },
  );
  show();
  expect(status).toHaveProperty("textContent", "Подготовка модели…");
  for (let i = 0; i < 2; i++) {
    player.player = i === 0 ? "17" : "";
    location.search = i === 0 ? "?profile" : "";
    show();
    show();
    await vi.waitFor(() => expect(frame).toBeTypeOf("function"));
    expect(button.disabled).toBe(true);
    expect(status).not.toHaveProperty("textContent", "100% · Готово!");
    picker.selectedIndex = 1;
    picker.dispatchEvent(new Event("change"));
    finishWall.shift()!();
    expect(canvas.dataset).not.toHaveProperty("location");
    finishWall.shift()!();
    expect(canvas.dataset).toHaveProperty("location", "Хрущёвка");

    expect(getEventListeners(button, "click")).toHaveLength(1);
    expect(getEventListeners(browser, "resize")).toHaveLength(1);
    expect(observe).toHaveBeenCalledWith(canvas);
    expect(getEventListeners(browser, "pointermove")).toHaveLength(1);
    expect(getEventListeners(browser, "pointerdown")).toHaveLength(2);
    browser.dispatchEvent(
      Object.assign(new Event("pointermove"), { clientX: 10, clientY: 20 }),
    );
    frame!(performance.now());
    expect(button.disabled).toBe(false);
    expect(status).toHaveProperty("textContent", "100% · Готово!");
    expect(render).toHaveBeenCalledTimes(i * 3 + 1);
    const scene = render.mock.lastCall![0] as Scene;
    const visibleObjects = () => {
      const objects = new Set();
      scene.traverseVisible((object) => objects.add(object));
      return objects.size;
    };
    expect(special.textContent).toBe("Включить телевизор");
    expect(special.hidden).toBe(false);
    const off = visibleObjects();
    special.dispatchEvent(new Event("click"));
    expect(visibleObjects()).toBe(off - 1);
    button.dispatchEvent(new Event("click"));
    expect(visibleObjects()).toBe(off);
    picker.selectedIndex = 0;
    picker.dispatchEvent(new Event("change"));
    expect(special.hidden).toBe(true);
    if (i === 0)
      expect(canvas.dataset).toHaveProperty(
        "memory",
        JSON.stringify({ textures: 1 }),
      );
    canvas.clientHeight = 0;
    resized();
    canvas.clientHeight = 400;
    canvas.height = 599;
    resized();
    canvas.height = 600;
    const lens = render.mock.lastCall![1] as PerspectiveCamera;
    for (const [width, height] of [
      [400, 800],
      [800, 400],
    ] as const) {
      canvas.clientWidth = width;
      canvas.clientHeight = height;
      resized();
      expect(lens.fov).toBe(width > height ? 36 : 40);
      expect(lens.aspect).toBe(width / height);
      expect(
        lens.projectionMatrix.elements[5] / lens.projectionMatrix.elements[0],
      ).toBeCloseTo(width / height);
    }
    lens.updateMatrixWorld();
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
    // Fill the meter without advancing physics between taps.
    for (let tap = 0; tap < 19; tap++)
      for (const type of ["pointerdown", "pointerup"])
        canvas.dispatchEvent(
          Object.assign(new Event(type), {
            clientX: 423,
            clientY: 190,
            pointerId: 1,
            button: 0,
          }),
        );
    button.dispatchEvent(new Event("click"));
    expect(canvas.dataset.motion).toBe("idle");
    if (i === 0) {
      const click = (label: string) => {
        const card = goods.children.find((b) => b.innerHTML.includes(label))!;
        expect(card.disabled).toBe(false);
        card.onclick!(new Event("click") as PointerEvent);
      };
      const store = mounted.mock.results.at(-1)!.value as ReturnType<
        typeof mounted
      >;
      const toast = appendBody.mock.calls.find(
        (args) => args[0] === dialog,
      )![1];
      store.announce("Лаборатория +15");
      expect(toast.hidden).toBe(false);
      expect(toast.textContent).toContain("+15");
      dismiss();
      expect(toast.hidden).toBe(true);
      wallet.mock.lastCall![0].onclick();
      store.announce("Без антракта +25");
      expect(note.textContent).toContain("+25");
      expect(goods.children[0]!.innerHTML).toContain("Снять");
      click("Смокинг");
      expect(JSON.parse(saved).wearing).toBe("");
      click("Смокинг");
      controls[4]!.onclick();
      expect(
        goods.children.filter((row) => row.innerHTML.includes("Секретное")),
      ).toHaveLength(2);
      controls[2]!.onclick();
      for (const [, name] of outfits.slice(1)) click(name);
      expect(note.textContent).toContain("Каминг-аут");
      click("Прайд пера");
      expect(JSON.parse(saved).wearing).toBe("");
      controls[4]!.onclick();
      expect(goods.children.at(-1)!.innerHTML).toContain("✓");
      controls[1]!.onclick();
      const buttons = panel.replaceChildren.mock
        .lastCall! as HTMLButtonElement[];
      buttons
        .find((b) => b.title === "Стая")!
        .dispatchEvent(new Event("click"));
      expect(dialog.open).toBe(true);
      click("Стая");
      expect(JSON.parse(saved).owned).toContain("flock");
      quotaExceeded = true;
      click("Кубик");
      expect(JSON.parse(saved).owned).not.toContain("dice");
      quotaExceeded = false;
      expect(note.textContent).toContain("Без сохранения");
      controls[0]!.onclick();
      expect(JSON.parse(saved).free).toBe(true);
      controls[1]!.onclick();
    }
    if (i === 1) {
      hints.checked = true;
      hints.dispatchEvent(new Event("change"));
      const buttons = panel.replaceChildren.mock
        .lastCall! as HTMLButtonElement[];
      const data = canvas.dataset as Record<string, string>;
      for (const tool of items) {
        buttons
          .find((b) => b.title === tool.name)!
          .dispatchEvent(new Event("click"));
        const pointer = (type: string) =>
          canvas.dispatchEvent(
            Object.assign(new Event(type), {
              clientX: 390,
              clientY: 205,
              pointerId: 1,
              button: 0,
            }),
          );
        pointer("pointerdown");
        if (!["disco", "mixer"].includes(tool.id)) pointer("pointerup");
        const start = performance.now();
        frame!(start + 30);
        if (
          [
            "acidBath",
            "mixer",
            "mudBath",
            "press",
            "washer",
            "grinder",
            "cryo",
          ].includes(tool.id)
        )
          expect(data.machine).toBe(tool.id);
        else expect(data.effects, tool.name).not.toBe("");
        frame!(start + 180);
        frame!(start + 420);
        frame!(start + 1200);
        if (
          [
            "acidBath",
            "mixer",
            "mudBath",
            "press",
            "washer",
            "grinder",
            "cryo",
          ].includes(tool.id)
        ) {
          const bird = scene.getObjectByName("Ilsur")!;
          frame!(start + 2800);
          expect(bird.visible).toBe(
            ["mudBath", "washer", "press"].includes(tool.id),
          );
          if (tool.id === "press") expect(bird.scale.y).toBeLessThan(0.2);
          if (tool.id === "mixer") pointer("pointerup");
          frame!(start + 4200);
          expect(bird.visible).toBe(true);
          expect(data.machine).toBe(tool.id === "mudBath" ? tool.id : "");
          if (tool.id !== "mudBath")
            expect(bird.scale.toArray()).toEqual([1, 1, 1]);
        } else frame!(start + 3400);
        button.dispatchEvent(new Event("click"));
        expect(data.effects).toBe("");
        frame!(performance.now());
      }
      buttons
        .find((b) => b.title === "Гравипушка")!
        .dispatchEvent(new Event("click"));
      const drag = (type: string, clientX: number, clientY: number) =>
        canvas.dispatchEvent(
          Object.assign(new Event(type), {
            clientX,
            clientY,
            pointerId: 1,
            button: 0,
          }),
        );
      const grabTime = performance.now();
      drag("pointerdown", 535, 245);
      frame!(grabTime + 20);
      drag("pointermove", 395, 202);
      frame!(grabTime + 40);
      drag("pointerup", 395, 202);
      frame!(grabTime + 60);
      frame!(grabTime + 80);
      expect(data.motion).toBe("impact");
      button.dispatchEvent(new Event("click"));
      frame!(performance.now());
      buttons
        .find((b) => b.title === "Граната")!
        .dispatchEvent(new Event("click"));
      canvas.dispatchEvent(
        Object.assign(new Event("pointerdown"), {
          clientX: 480,
          clientY: 287,
          pointerId: 1,
          button: 0,
        }),
      );
      canvas.dispatchEvent(
        Object.assign(new Event("pointerup"), { pointerId: 1 }),
      );
      const now = performance.now();
      frame!(now);
      frame!(now + 500);
      expect(data.effects).toContain("grenade");
      frame!(now + 1600);
      expect(data.effects).toContain("flame");
      expect(
        Number((canvas.dataset as Record<string, string>).broken),
      ).toBeGreaterThan(0);
    }
    hide();
    if (i === 0)
      expect(
        save.mock.calls.some(
          ([, request]) => request.body && JSON.parse(request.body).meters >= 1,
        ),
      ).toBe(true);
    expect(frame).toBeNull();
    expect(getEventListeners(browser, "pointermove")).toHaveLength(0);
    expect(getEventListeners(browser, "pointerdown")).toHaveLength(0);
    expect(getEventListeners(picker, "change")).toHaveLength(0);
    finishWall.shift()!();
    expect(canvas.dataset).not.toHaveProperty("location");
    expect(getEventListeners(button, "click")).toHaveLength(0);
    expect(getEventListeners(browser, "resize")).toHaveLength(0);
    expect(disconnect).toHaveBeenCalledTimes(i + 1);
    expect(dispose).toHaveBeenCalledTimes(i + 1);
  }
  vi.mocked(FileLoader.prototype.loadAsync).mockRejectedValueOnce(
    new Error("offline"),
  );
  show();
  hide();
  await new Promise((resolve) => setImmediate(resolve));
  expect(status.hidden).toBe(true);
  unavailable = true;
  show();
  await vi.waitFor(() =>
    expect(status).toHaveProperty(
      "textContent",
      expect.stringContaining("WebGL"),
    ),
  );
  expect(button.disabled).toBe(true);
}, 150000);

test("GLB rig tracks input, blinks, reaches the floor and recovers", async () => {
  const mesh = (await loadHero()).scene.getObjectByName("Ilsur") as SkinnedMesh;
  const hero = animateRooster(mesh);
  const joint = (name: string) => mesh.skeleton.getBoneByName(name)!;
  for (const name of ["Tail", "WingL", "WingR", "LegL", "LegR"])
    expect(joint(name).isBone).toBe(true);
  hero.pose(0, 0.12, 0.1, false, true);
  expect(joint("WingL").rotation.x).toBeGreaterThan(1);
  expect(joint("LegL").rotation.x).toBeCloseTo(-joint("LegR").rotation.x);
  hero.pose(0, 0.12, 1, false, false);
  expect(Math.abs(joint("Tail").rotation.y)).toBeGreaterThan(0.1);
  hero.pose(0, 0.12, 2, true, false);
  expect(Math.abs(joint("LegR").rotation.x)).toBeGreaterThan(0.5);
  const neck = joint("Head").position.clone(),
    foot = joint("LegR").position.clone();
  const damage = {
    cutL: 0,
    cutR: 0,
    burn: 0,
    flat: 0,
    head: 30000,
    leg: 30000,
    side: 1,
    wingR: 30000,
    wingL: 0,
  };
  hero.pose(0, 0.4, 3, false, false, 0, 1, damage);
  expect(joint("LegR").position.x).toBeGreaterThan(foot.x + 0.5);
  expect(joint("Head").position.y).toBeGreaterThan(neck.y + 1);
  expect(joint("WingR").scale.y).toBeGreaterThan(joint("WingL").scale.y);
  hero.pose(0, 15, 3, false, false, 0, 1, damage);
  expect(joint("LegR").scale.x).toBeLessThan(0.01);
  hero.pose(0, 30, 3, false, false, 0, 0, damage);
  expect(joint("LegR").position).toEqual(foot);
  expect(joint("LegR").scale.x).toBe(1);
  expect(joint("Head").position).toEqual(neck);
  expect(joint("WingR").scale.y).toBe(1);
  const colors = mesh.geometry.getAttribute("color");
  const original = colors.array.slice();
  Object.assign(damage, { burn: 60000, cutR: 60000, flat: 60000 });
  const shoulder = joint("WingR").position.clone();
  hero.pose(0, 30.4, 3, false, false, 0, 1, damage);
  expect(joint("WingR").position.x).toBeGreaterThan(shoulder.x + 0.7);
  expect(joint("Body").scale.y).toBeLessThan(0.7);
  expect(colors.array.some((v, i) => v !== original[i])).toBe(true);
  hero.pose(0, 45, 3, false, false, 0, 1, damage);
  expect(joint("WingR").scale.x).toBeLessThan(0.01);
  hero.pose(0, 59.3, 3, false, false, 0, 0.7, damage);
  expect(joint("WingR").scale.x).toBeGreaterThan(0.1);
  hero.pose(0, 60, 3, false, false, 0, 0, damage);
  expect(joint("WingR").position).toEqual(shoulder);
  expect(joint("WingR").scale.x).toBe(1);
  expect(joint("Body").scale.y).toBe(1);
  expect(colors.array.every((v, i) => v === original[i])).toBe(true);
  const torso =
    mesh.geometry
      .getAttribute("skinIndex")
      .array.findIndex(
        (v, i) =>
          i % 4 === 0 && v === mesh.skeleton.bones.indexOf(joint("Body")),
      ) / 4;
  colors.setXYZ(torso, 0.25, 0.5, 0.75);
  hero.outfitChanged();
  hero.pose(0, 45, 3, false, false, 0, 1, damage);
  expect(colors.getX(torso)).toBeLessThan(0.25);
  hero.pose(0, 60, 3, false, false, 0, 0, damage);
  expect(colors.getX(torso)).toBe(0.25);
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

import { gestures, flight } from "../../client/games/antistress/gestures.js";
async function setupGesture(captured = true, clock?: () => number) {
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
    clock,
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
test.each(items.filter((t) => t.id !== "grenade"))(
  "$name responds to its gesture and stops on cancellation",
  async (tool) => {
    const { controls, send, data } = await setupGesture();
    controls.select(tool);
    send("pointerdown", 0, 20, 20);
    expect(data.uses).toBe("0");
    send("pointerdown", 1);
    send("pointerdown", 2, 350, 190, 2);
    send("pointercancel", 3, 350, 190, 2);
    const release = ["love", "melon"].includes(tool.id);
    if (release) {
      expect(controls.aiming).toBe(true);
      expect(data.uses).toBe("0");
      send("pointerup", 4);
    }
    const now = performance.now();
    controls.update(0.03, now + 10);
    expect(data.uses).toBe("1");
    controls.update(0.03, now + tool.interval + 1);
    const expected =
      release ||
      [
        "spring",
        "disco",
        "mic",
        "party",
        "pole",
        "alien",
        "clown",
        "acidBath",
        "mudBath",
        "mixer",
        "press",
        "washer",
        "grinder",
        "cryo",
      ].includes(tool.id)
        ? "1"
        : "2";
    expect(data.uses).toBe(expected);
    send("pointercancel", 5);
    controls.update(0.03, now + 3000);
    expect(data.uses).toBe(expected);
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
test("floor charges survive switching, detonate after the fuse and clear on reset", async () => {
  const { controls, send, data } = await setupGesture();
  const grenade = items.find((t) => t.id === "grenade")!;
  controls.select(grenade);
  send("pointerdown", 0, 20, 20);
  send("pointerdown", 1, 25, 270);
  expect(controls.charges).toHaveLength(0);
  send("pointerdown", 2, 430, 259);
  expect(controls.charges).toHaveLength(1);
  const { deadline, point } = controls.charges[0]!;
  expect(point.y).toBeCloseTo(0);
  controls.select(items[0]);
  expect(controls.update(0.03, deadline - 1).height).toBe(0);
  expect(controls.update(0.03, deadline).height).toBeGreaterThan(0);
  expect(data.motion).toBe("blast");
  expect(controls.blasts).toEqual([point]);
  controls.reset();
  controls.select(grenade);
  send("pointerdown", 3);
  controls.update(0.01, performance.now() + 1000);
  expect(controls.charges).toHaveLength(2);
  controls.reset();
  controls.update(0.01, deadline + 5000);
  expect(controls.blasts).toHaveLength(0);
  expect(data.motion).toBe("idle");
});

test("charges are bounded and a nearby blast releases a grab", async () => {
  const { controls, send, canvas } = await setupGesture();
  controls.select(items.find((t) => t.id === "grenade"));
  for (let i = 0; i < 8; i++) {
    send("pointerdown", i * 2, 275, 260);
    send("pointerup", i * 2 + 1);
  }
  expect(controls.charges).toHaveLength(6);
  controls.select();
  send("pointerdown", 30);
  expect(controls.frozen).toBe(true);
  const motion = controls.update(0.03, performance.now() + 1800);
  expect(controls.frozen).toBe(false);
  expect(motion.x).toBeGreaterThan(0);
  expect(canvas.releasePointerCapture).toHaveBeenCalled();
});
test("a distant blast leaves the hero standing", async () => {
  const { controls } = await setupGesture();
  controls.charges.push({ point: new Vector3(3, 0, 2.7), deadline: 1 });
  expect(controls.update(0.05, 2).height).toBe(0);
  expect(controls.blasts).toHaveLength(1);
});

import { effects } from "../../client/games/antistress/effects.js";
test("gravity lifts a crate and a shard, throws toward the bird and restores the room", async () => {
  await RAPIER.init();
  const physics = createPhysics(),
    room = createCoop(physics.world);
  const crate = room.root.getObjectByName("crate")!;
  const origin = crate.position.clone();
  const target = new Vector3(1.2, 1, 0);
  room.lift(origin);
  room.field(target, true, undefined, undefined);
  expect(crate.position.x).toBe(1.2);
  room.field(target, false, undefined, undefined);
  room.update({ x: 0, height: 0, angle: 0 });
  expect(room.advanceThrows(0.03, 0, 0)).toBe(0);
  expect(room.advanceThrows(0.05, 0, 0)).toBe(-5);
  expect(crate.visible).toBe(false);
  room.strike(new Vector3(1.47, 0.29, 0), 0.1);
  room.field(target, false, undefined, target);
  const piece = room.root.children.at(-1)!;
  room.lift(piece.position);
  room.field(target, true, undefined, undefined);
  room.update({ height: 3, x: 0, angle: 0 });
  expect(
    room.root.children.some((o) => o.position.distanceTo(target) < 0.001),
  ).toBe(true);
  room.field(target, false, target, undefined);
  physics.advance(0.05);
  room.update({ height: 3, x: 0, angle: 0 });
  room.field(target, false, undefined, target);
  room.reset();
  expect(crate.position).toEqual(origin);
  room.lift(new Vector3(-2.36, 0.55, 0));
  room.field(new Vector3(-2, 0.35, 0), true, undefined, undefined);
  room.field(target, false, undefined, undefined);
  for (let i = 0; i < 32; i++)
    room.advanceThrows(0.04, -2, 4, new Vector3(0.04, 0, 0));
  expect(room.broken).toBeGreaterThan(0);
  room.dispose();
  physics.dispose();
});

test("a grenade swipe bounces off a wall and the floor before the fuse expires", async () => {
  const { controls, send } = await setupGesture();
  controls.select(items.find((t) => t.id === "grenade"));
  send("pointerdown", 1);
  send("pointerup", 30, 660, 190);
  const now = performance.now();
  const charge = controls.charges[0]!;
  for (let i = 1; i <= 21; i++) controls.update(0.05, now + 50 * i);
  expect(charge.point.y).toBeGreaterThanOrEqual(0);
  expect(charge.velocity!.x).toBeLessThan(0);
  controls.update(0.05, now + 1600);
  expect(controls.blasts).toHaveLength(1);
});

// Repeated raycasts against the skinned mesh can exceed 5s under V8 coverage on CI.
test("drag tools, hit scenery, retain marks, clear active effects and bound repeated shots", async () => {
  await RAPIER.init();
  const { controls, send, canvas, data, mesh } = await setupGesture();
  const physics = createPhysics(),
    room = createCoop(physics.world);
  const fx = effects(
    room,
    controls,
    canvas as unknown as HTMLCanvasElement,
    mesh,
  );
  let now = 1000;
  vi.stubGlobal("performance", { now: () => now });
  function advance(ms: number) {
    now += ms;
    const motion = controls.update(0.03, now);
    fx.update(now, motion, tool);
    return motion;
  }
  let tool = items[0]!;
  function pick(id: string) {
    now = performance.now();
    controls.reset();
    fx.clear();
    tool = items.find((t) => t.id === id)!;
    controls.select(tool);
  }
  pick("gravity");
  send("pointerdown", 0, 490, 220);
  advance(10);
  expect(data.effects).toContain("beam");
  send("pointermove", 1, 365, 177);
  advance(30);
  send("pointerup", 5, 365, 177);
  advance(30);
  const speed = room.advanceThrows(0.02, 0, 0);
  expect(Math.abs(speed)).toBe(5);
  controls.knock(speed);
  expect(data.motion).toBe("impact");
  expect(advance(50).height).toBeGreaterThan(0);
  pick("storm");
  send("pointerdown", 1);
  send("pointermove", 2, 218, 231);
  expect(controls.storm!.x).toBeLessThan(-1);
  send("pointerup", 4, 218, 231);
  advance(3000);
  expect(controls.storm).toBeUndefined();
  pick("storm");
  send("pointerdown", 1, 440, 190);
  send("pointerup", 2, 440, 190);
  expect(controls.storm!.x).toBeGreaterThan(0);
  expect(advance(2300).x).toBeLessThan(0);
  pick("love");
  send("pointerdown", 10, 460, 180);
  advance(10);
  expect(data.effects).toContain("love");
  send("pointermove", 20);
  send("pointerup", 21);
  advance(30);
  expect(data.effects).toContain("love");
  advance(300);
  expect(controls.charmed).toBe(true);
  send("pointermove", 22, 440, 180);
  expect(controls.aim.x).toBeGreaterThan(0);
  pick("disco");
  send("pointerdown", 0);
  send("pointerup", 1);
  expect(controls.dancing).toBe(true);
  send("pointerdown", 2);
  expect(controls.dancing).toBe(true);
  pick("melon");
  send("pointerdown", 1);
  send("pointerup", 2, 260, 265);
  advance(10);
  advance(410);
  expect(data.effects).toContain("slice");
  pick("slipper");
  send("pointerdown", 1);
  send("pointerup", 2, 250, 190);
  advance(250);
  advance(440);
  expect(data.effects).toContain("slipper");
  pick("bolt");
  send("pointerdown", 1, 351, 45);
  advance(50);
  expect(data.effects).toContain("bolt");
  pick("pistol");
  send("pointerdown", 1, 245, 190);
  for (let i = 0; i < 42; i++) {
    send("pointermove", 2, 490, 230);
    advance(180);
  }
  expect(data.effects).toContain("scorch");
  pick("egg");
  for (let i = 0; i < 18; i++) {
    send("pointerdown", 1, 220, 210);
    send("pointerup", 2, 220, 210);
  }
  advance(280);
  expect(controls.puddles).toHaveLength(5);
  expect(data.effects).toContain("yolk");
  advance(1200);
  expect(data.effects).toBe("yolk");
  fx.dispose();
  room.dispose();
  physics.dispose();
}, 20000);

test("a projectile interrupts a grab, distant wind misses, and a full grenade rack cannot be swiped after detonation", async () => {
  const { controls, send, data } = await setupGesture();
  const select = (id: string) =>
    controls.select(items.find((t) => t.id === id));
  select("egg");
  send("pointerdown", 0);
  send("pointerup", 1);
  controls.select();
  send("pointerdown", 2);
  controls.update(0.03, performance.now() + 250);
  expect(data.motion).toBe("egg");
  controls.reset();
  select("storm");
  send("pointerdown", 0, 188, 188);
  send("pointerup", 1, 188, 188);
  expect(controls.storm!.x).toBeLessThan(-2.6);
  const now = performance.now();
  expect(controls.update(0.03, now + 100).height).toBe(0);
  expect(controls.update(0.03, now + 2600).height).toBe(0);
  select("grenade");
  for (let i = 0; i < 6; i++) {
    send("pointerdown", i);
    if (i < 5) send("pointerup", i);
  }
  controls.update(0.03, performance.now() + 1600);
  send("pointerup", 20, 490, 220);
  expect(controls.charges).toHaveLength(0);
  controls.reset();
  select("egg");
  send("pointerdown", 1);
  send("pointerup", 2);
  select("bat");
  send("pointerdown", 3, 475, 220);
  send("pointerup", 4, 427, 220);
  expect(controls.shots.map((s) => s.dir)).toEqual([1, -1]);
});
test.each([
  "wand",
  "cuffs",
  "party",
  "vortex",
  "dream",
  "oil",
  "spa",
  "pole",
  "closet",
])("rainbow %s expires and resets", async (id) => {
  const { controls, send, mesh } = await setupGesture();
  controls.select(items.find((i) => i.id === id));
  send("pointerdown", 0);
  send("pointerup", 1);
  const now = performance.now();
  controls.update(0.03, now + 300);
  expect(controls.hits.at(-1)?.tool.id).toBe(id);
  expect(controls.icy).toBe(false);
  expect(controls.frozen).toBe(id === "cuffs");
  expect(controls.dancing).toBe(id === "party");
  expect(controls.charmed).toBe(id === "dream");
  expect(controls.stunned).toBe(id === "closet");
  expect(!!controls.storm).toBe(id === "vortex");
  expect(mesh.scale.x).toBe(id === "wand" ? 0.55 : 1);
  expect(controls.puddles.length).toBe(id === "oil" ? 1 : 0);
  controls.update(0.03, now + 6500);
  expect(mesh.scale.x).toBe(1);
  expect(
    controls.frozen ||
      controls.charmed ||
      controls.dancing ||
      controls.stunned ||
      !!controls.storm,
  ).toBe(false);
  controls.reset();
  expect(controls.puddles).toHaveLength(0);
});

test("portrait expressions move the intended features and restore the original mesh", async () => {
  const mesh = (await loadHero()).scene.getObjectByName("Ilsur") as SkinnedMesh;
  const pose = face(mesh);
  const p = mesh.geometry.getAttribute("position"),
    c = mesh.geometry.getAttribute("color");
  const original = p.array.slice(),
    colors = c.array.slice();
  function nearest(x: number, y: number) {
    let best = Infinity,
      index = -1;
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) < 1) continue;
      const distance = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2;
      if (distance < best) {
        index = i;
        best = distance;
      }
    }
    return index;
  }
  const cheek = nearest(0.31, 2.45),
    mouth = nearest(0, 2.11),
    corner = nearest(0.24, 2.14),
    brow = nearest(-0.24, 2.79),
    eye = nearest(0.245, 2.685);
  const dy = (i: number) => p.getY(i) - original[i * 3 + 1]!;
  const nose = nearest(0, 2.39);
  pose(0, "", Infinity, false, false, 0, false, 0, 1, 1);
  expect(p.getX(nose)).toBeGreaterThan(original[nose * 3]! + 0.06);
  expect(dy(eye)).toBeLessThan(0);
  pose(0, "kiss", 0.3, false, false, 0, false);
  expect(c.getX(cheek)).toBeGreaterThan(colors[cheek * 3]!);
  expect(dy(corner)).toBeGreaterThan(0.07);
  pose(0, "hand", 0, false, false, 0, false);
  expect(dy(corner)).toBeLessThan(0);
  expect(dy(eye)).toBeLessThan(0);
  pose(0, "", Infinity, false, false, 1, false);
  expect(dy(eye)).toBeGreaterThan(0);
  pose(0, "blast", 0.5, false, false, 0, false);
  expect(p.getX(eye)).toBeGreaterThan(original[eye * 3]!);
  pose(5.6, "", Infinity, false, false, 0, false);
  expect(dy(brow)).toBeGreaterThan(0.05);
  pose(0.6, "disco", 1, false, true, 0, false);
  expect(dy(eye)).toBeLessThan(0);
  expect(dy(corner)).toBeGreaterThan(0.07);
  for (const icy of [false, true]) {
    pose(0, "ice", 1, !icy, false, 0, icy);
    const first = dy(mouth);
    pose(0.03, "ice", 1, !icy, false, 0, icy);
    expect(dy(mouth)).toBeLessThan(first);
  }
  pose(0, "", Infinity, false, false, 0, false);
  expect(p.array.every((v, i) => v === original[i])).toBe(true);
  expect(c.array.every((v, i) => v === colors[i])).toBe(true);
});

test.each([
  "storm",
  "vortex",
  "grenade",
  "shower",
  "bananas",
  "disco",
  "mic",
  "party",
  "spa",
  "love",
  "dream",
  "pole",
  "wand",
  "ice",
  "bolt",
  "prism",
  "gravity",
])("sound follows %s and stops after the effect", async (id) => {
  const { controls, send } = await setupGesture();
  controls.select(items.find((i) => i.id === id));
  send("pointerdown", 0);
  if (id === "love") send("pointerup", 1);
  const now = performance.now();
  controls.update(0.01, now + 300);
  expect(controls.activeSounds(now + 300)).toContain(id);
  send("pointerup", 2);
  if (id === "storm") {
    controls.select(items[0]);
    expect(controls.activeSounds(now + 700)).toContain(id);
  }
  controls.update(0.01, now + 10000);
  expect(controls.activeSounds(now + 10000)).toEqual([]);
  controls.reset();
  expect(controls.activeSounds(now)).toEqual([]);
});

test.each(["kamaz", "ufo", "giant", "mini", "portal", "nitrogen", "clone"])(
  "%s applies on contact and wears off",
  async (id) => {
    const { controls, send, data, mesh } = await setupGesture();
    const tool = items.find((t) => t.id === id)!;
    controls.select(tool);
    send("pointerdown", 1);
    send("pointerup", 2);
    const now = performance.now() + 530;
    let motion = controls.update(0.03, now);
    expect(data.motion).toBe(id);
    if (id === "kamaz") expect(motion.x).toBeGreaterThan(0.3);
    if (id === "portal") expect(motion.x).toBeLessThan(-1);
    if (id === "nitrogen") expect(controls.icy).toBe(true);
    if (id === "giant") expect(mesh.scale.x).toBeGreaterThan(1);
    if (id === "mini") expect(mesh.scale.x).toBeLessThan(1);
    for (let i = 1; i < 120; i++) {
      motion = controls.update(0.05, now + 50 * i);
      if (id === "ufo" && i === 18) expect(motion.height).toBeGreaterThan(1.4);
    }
    expect(controls.icy).toBe(false);
    expect(mesh.scale.x).toBe(1);
    expect(motion.height).toBe(0);
    expect(data.motion).toBe("idle");
  },
);

test("reverse fire, distant impacts and a truck moving to the left", async () => {
  await RAPIER.init();
  const { controls, send, canvas, data, mesh } = await setupGesture();
  const physics = createPhysics(),
    room = createCoop(physics.world);
  const fx = effects(
    room,
    controls,
    canvas as unknown as HTMLCanvasElement,
    mesh,
  );
  const now = performance.now();
  const motion = controls.update(0, now);
  controls.blasts.push(new Vector3(6, 0, 0));
  fx.update(now, motion);
  expect(data.effects).toContain("scorch");
  expect(data.effects).not.toContain("feather");
  fx.clear();
  for (const id of [
    "shotgun",
    "kamaz",
    "piano",
    "closet",
    "unicorn",
    "chopper",
  ]) {
    const tool = items.find((t) => t.id === id)!;
    controls.select(tool);
    send("pointerdown", 0, 505, 190);
    send("pointerup", 1, 505, 190);
    const shot = controls.shots[0]!;
    expect(shot.hero).toBe(false);
    shot.dir = -1;
    fx.update(now, controls.update(0, now), tool);
    expect(data.effects).toContain(id);
    const end = shot.at + 1;
    fx.update(end, controls.update(0.03, end), tool);
    expect(data.motion).toBe("idle");
    if (id === "kamaz" || id === "shotgun")
      expect(data.effects).toContain(id === "kamaz" ? "tread" : "shell");
    if (id === "piano") expect(data.effects).toContain("piano");
    fx.clear();
  }
  controls.reset();
  const helicopter = items.find((t) => t.id === "chopper")!;
  controls.select(helicopter);
  send("pointerdown", 2);
  send("pointerup", 3);
  const incoming = controls.shots[0]!;
  expect(incoming.hero).toBe(true);
  incoming.dir = -1;
  for (const time of [incoming.at - 100, incoming.at + 10]) {
    fx.update(time, controls.update(0.03, time), helicopter);
    expect(data.effects).toContain("chopper");
  }
  fx.dispose();
  room.dispose();
  physics.world.free();
});

test.each(["anvil", "tank", "iceberg", "rock", "robot", "piano"])(
  "%s flattens at floor level, rebounds and resets",
  async (id) => {
    const { controls, send, mesh } = await setupGesture();
    controls.select(items.find((t) => t.id === id));
    send("pointerdown", 1);
    send("pointerup", 2);
    const at = controls.shots[0]!.at;
    controls.update(0.02, at - 1);
    expect(mesh.scale.y).toBe(1);
    expect(controls.framing(at)).toBe(1);
    controls.update(0.02, at);
    for (const ms of [135, 440, 650]) {
      const motion = controls.update(0.05, at + ms);
      expect(motion.height).toBe(0);
      expect(mesh.position.y).toBeCloseTo(0);
      expect(mesh.scale.y).toBeLessThan(0.15);
      expect(mesh.scale.x).toBeGreaterThan(1.6);
    }
    controls.update(0.05, at + 1025);
    expect(mesh.scale.y).toBeGreaterThan(1);
    controls.update(0.05, at + 1200);
    expect(mesh.scale.toArray()).toEqual([1, 1, 1]);
    controls.reset();
    expect(controls.framing(at)).toBe(0);
    expect(mesh.scale.toArray()).toEqual([1, 1, 1]);
  },
);

test("wardrobe pins the bird to the floor, rebounds and releases", async () => {
  const { controls, send, mesh } = await setupGesture();
  controls.select(items.find((t) => t.id === "closet"));
  send("pointerdown", 1);
  send("pointerup", 2);
  const at = controls.shots[0]!.at;
  controls.update(0.02, at);
  expect(controls.update(0.04, at + 310).height).toBe(0);
  expect(mesh.scale.y).toBeCloseTo(0.11);
  expect(mesh.scale.x).toBeGreaterThan(1.6);
  controls.update(0.05, at + 1025);
  expect(mesh.scale.y).toBeGreaterThan(1);
  controls.update(0.05, at + 1200);
  expect(mesh.scale.toArray()).toEqual([1, 1, 1]);
  controls.reset();
  expect(controls.update(0.05, at + 1400).height).toBe(0);
});

test("a knock frees the hero trapped under a wardrobe", async () => {
  const { controls, send, mesh } = await setupGesture();
  controls.select(items.find((t) => t.id === "closet"));
  send("pointerdown", 1);
  send("pointerup", 2);
  const at = controls.shots[0]!.at;
  controls.update(0.02, at);
  controls.update(0.04, at + 310);
  expect(mesh.scale.y).toBeCloseTo(0.11);
  controls.knock(4);
  expect(controls.update(0.04, at + 350).height).toBeGreaterThan(0);
  expect(mesh.scale.y).toBeCloseTo(1);
});

test("absurdity floor rebounds only during the event and reset cancels it", async () => {
  const { controls } = await setupGesture();
  const random = vi.spyOn(Math, "random").mockReturnValue(0.95);
  try {
    const fill = (now: number) => {
      for (let i = 0; i < 20; i++) controls.meter.hit("hand", now);
    };
    fill(0);
    controls.update(0.02, 20);
    expect(controls.update(0.02, 40).height).toBeGreaterThan(0);
    for (let i = 0; i < 30; i++) controls.update(0.05, 15000 + i * 50);
    expect(controls.update(0.05, 17000).height).toBe(0);
    fill(18000);
    expect(controls.meter.rebound).toBeGreaterThan(0);
    controls.reset();
    expect(controls.meter.value).toBe(0);
    expect(controls.meter.rebound).toBe(0);
  } finally {
    random.mockRestore();
  }
});

test("Icebreaker releases a frozen hero and launches him on the second hit", async () => {
  const { controls, send } = await setupGesture();
  let now = 1000;
  vi.stubGlobal("performance", { now: () => now });
  function strike(id: string) {
    controls.select(items.find((t) => t.id === id)!);
    send("pointerdown", now);
    send("pointerup", now + 1);
    now = controls.shots.at(-1)!.at + 1;
    return controls.update(0.03, now);
  }
  strike("ice");
  expect(controls.icy).toBe(true);
  expect(controls.meter.value).toBe(5);
  const motion = strike("hammer");
  expect(controls.icy).toBe(false);
  expect(controls.meter.label(now)).toBe("Ледокол! Абсурд · 30%");
  expect(motion.height).toBeGreaterThan(0.25);
});

test("mill lifts before throwing and reset cancels the pending throw", async () => {
  const { controls } = await setupGesture();
  controls.knock(-10, { vy: 6, mill: true });
  const lift = controls.update(0.05, 50);
  expect(lift.height).toBeGreaterThan(0);
  expect(lift.x).toBe(0);
  for (const t of [100, 150, 200]) controls.update(0.05, t);
  expect(controls.update(0.05, 250).x).toBeLessThan(-0.5);
  controls.knock(-10, { vy: 6, mill: true });
  controls.reset();
  for (const t of [300, 350, 400, 450])
    expect(controls.update(0.05, t).x).toBe(0);
});
test.each(["pistol", "tnt", "grenade", "anvil", "bat", "tank"])(
  "%s breaks the bath once and leaves the stained bird standing",
  async (id) => {
    const { controls, send } = await setupGesture();
    const tap = (name: string, px = 350, py = 190) => {
      controls.select(items.find((i) => i.id === name)!);
      send("pointerdown", 1, px, py);
      send("pointerup", 2, px, py);
    };
    tap("mudBath");
    const start = performance.now();
    controls.update(0.03, start + 600);
    tap("slipper");
    controls.update(0.03, start + 900);
    expect(controls.machine?.id).toBe("mudBath");
    tap("pistol", 510, 114);
    controls.update(0.03, start + 1100);
    expect(controls.machine?.id).toBe("mudBath");
    tap(id);
    const pose = controls.update(0.03, start + 2500);
    expect(controls.machine).toBeUndefined();
    expect(controls.dirty).toBe(true);
    expect(pose).toMatchObject({ height: 0, angle: 0 });
    expect(controls.takeBrokenBath()).toBe(0);
    expect(controls.takeBrokenBath()).toBeUndefined();
    if (id === "pistol") {
      tap("washer");
      expect(controls.machine?.id).toBe("washer");
      expect(controls.dirty).toBe(false);
    }
    controls.reset();
    expect(controls.dirty).toBe(false);
  },
);

test.each(["hand", "fist", "slipper", "slap", "pillow", "egg"])(
  "%s splashes only on contact and keeps the bird seated",
  async (id) => {
    const { controls, send } = await setupGesture();
    const tap = (px: number, py: number) => {
      send("pointerdown", 0, px, py);
      send("pointerup", 30, px, py);
    };
    controls.select(items.find((t) => t.id === "mudBath"));
    tap(350, 190);
    const now = performance.now();
    controls.update(0.03, now + 600);
    controls.select(items.find((t) => t.id === id));
    tap(510, 114);
    controls.update(0.03, now + 900);
    expect(controls.machine?.flinch).toBeUndefined();
    tap(350, 190);
    expect(controls.update(0.03, now + 1300)).toMatchObject({
      x: 0,
      height: 0,
      angle: 0,
    });
    expect(controls.machine?.id).toBe("mudBath");
    expect(controls.machine?.flinch).toBeDefined();
    expect(
      controls.hits.filter((h) => h.bathX !== undefined).map((h) => h.tool.id),
    ).toEqual([id]);
    expect(controls.takeBrokenBath()).toBeUndefined();
    controls.reset();
    expect(controls.machine).toBeUndefined();
  },
);

import { bathRules, bathEffect } from "../../client/games/antistress/bath.js";
test("every catalog tool and hand has exactly one bath rule", () => {
  expect(
    Object.values(bathRules)
      .flatMap(([, ids]) => ids.split(" "))
      .sort(),
  ).toEqual(["hand", ...items.map((i) => i.id)].sort());
});
test("every tool works on the occupied bath", async () => {
  const { controls, send } = await setupGesture();
  const tap = (id: string) => {
    controls.select(items.find((i) => i.id === id));
    send("pointerdown", 0, 350, 190);
    if (id !== "mixer" && bathEffect(id) !== "dance")
      send("pointerup", 30, 350, 190);
  };
  for (const id of ["hand", ...items.map((i) => i.id)]) {
    controls.reset();
    controls.update(0.03, performance.now());
    tap("mudBath");
    controls.update(0.03, performance.now() + 600);
    tap(id);
    const kind = bathEffect(id);
    controls.update(
      0.03,
      performance.now() +
        (id === "grenade" ? 1600 : Math.max(550, flight(id) + 30)),
    );
    const breaks = ["collapse", "break", "blast", "crush"].includes(kind);
    expect(controls.takeBrokenBath(), id).toBe(breaks ? 0 : undefined);
    if (kind === "replace" || kind === "crush")
      expect(controls.machine?.id, id).toBe(id);
    else if (breaks) expect(controls.machine, id).toBeUndefined();
    else {
      expect(controls.machine?.reaction?.kind, id).toBe(kind);
      controls.update(0.03, performance.now() + 6000);
      if (kind === "dance") {
        expect(controls.dancing, id).toBe(true);
        send("pointercancel", 6001);
        expect(controls.dancing, id).toBe(false);
      }
      expect(controls.machine?.id, id).toBe("mudBath");
      expect(controls.machine?.reaction, id).toBeUndefined();
      expect(controls.frozen, id).toBe(false);
    }
  }
}, 30000);

test.each(["disco", "party", "mic", "alien", "clown", "pole", "mixer"])(
  "%s lasts for one uninterrupted hold",
  async (id) => {
    let time = 0;
    const { controls, send, data } = await setupGesture(true, () => time);
    controls.select(items.find((t) => t.id === id));
    send("pointerdown", 0);
    const now = 0;
    controls.update(0.01, now + 600);
    send("pointerup", 1, 350, 190, 2);
    controls.update(0.01, now + 15000);
    expect(data.uses).toBe("1");
    if (id === "mixer") expect(controls.machine?.id).toBe(id);
    else if (id === "pole") expect(controls.danceProp).toBe(id);
    else expect(controls.dancing).toBe(true);
    time = 15000;
    send("pointerup", time);
    controls.update(0.01, time + 240);
    if (id === "mixer") {
      expect(controls.machine?.mixerRelease).toBe(time);
      expect(controls.machine?.end).toBe(time + 2000);
    } else {
      expect(controls.danceWeight(time + 240)).toBeCloseTo(0.5);
      expect(controls.activeSounds(time + 240)).not.toHaveLength(0);
    }
    controls.update(0.01, time + (id === "mixer" ? 2000 : 480));
    expect(data.uses).toBe("1");
    expect(controls.dancing).toBe(false);
    expect(controls.danceProp).toBeUndefined();
    expect(controls.machine).toBeUndefined();
    expect(controls.activeSounds(now + 15001)).toEqual([]);
  },
);

test.each(["disco", "party", "mic", "alien", "clown", "pole", "mixer"])(
  "tap plays the complete %s scene even if released before impact",
  async (id) => {
    const { controls, send, data } = await setupGesture();
    const tool = items.find((t) => t.id === id)!;
    controls.select(tool);
    send("pointerdown", 0);
    send("pointerup", 90);
    const now = performance.now();
    const duration =
      (
        {
          disco: 8000,
          party: 5200,
          mic: 1800,
          pole: 1800,
          mixer: 4000,
        } as Record<string, number>
      )[id] ?? 2 * tool.interval;
    const at = now + (["mixer", "disco"].includes(id) ? 0 : 350);
    controls.update(0.01, at);
    controls.update(0.01, at + duration - 50);
    if (id === "mixer") expect(controls.machine?.id).toBe(id);
    else if (id === "pole") expect(controls.danceProp).toBe(id);
    else expect(controls.dancing).toBe(true);
    expect(data.uses).toBe("1");
    controls.update(0.01, at + duration + 50);
    expect(controls.dancing).toBe(false);
    expect(controls.machine).toBeUndefined();
    expect(controls.danceProp).toBeUndefined();
    expect(controls.activeSounds(at + duration + 50)).toEqual([]);
  },
);
