import { afterEach, expect, test, vi } from "vitest";
import type {
  BossPreviewId,
  BossPreviewState,
  PreviewControls,
} from "../../client/games/ilsur-platformer/boss-preview.js";

const neutral: PreviewControls = {
  left: false,
  right: false,
  jump: false,
  crouch: false,
  shoot: false,
};

class FakeElement extends EventTarget {
  dataset: Record<string, string | undefined> = {};
  attributes = new Map<string, string>();
  hidden = false;
  textContent = "";
  max = 0;
  value = 0;

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
}

class FakeCanvas extends FakeElement {
  width = 960;
  height = 540;
  ctx = new FakeContext();

  getContext() {
    return this.ctx as unknown as CanvasRenderingContext2D;
  }
}

class FakeButton extends FakeElement {
  setPointerCapture = vi.fn();

  constructor(dataset: Record<string, string>) {
    super();
    this.dataset = dataset;
  }
}

class FakeContext {
  fillStyle = "";
  strokeStyle = "";
  lineWidth = 0;
  font = "";
  globalAlpha = 1;
  filter = "none";
  save = vi.fn();
  restore = vi.fn();
  scale = vi.fn();
  translate = vi.fn();
  rotate = vi.fn();
  fillRect = vi.fn();
  beginPath = vi.fn();
  moveTo = vi.fn();
  lineTo = vi.fn();
  closePath = vi.fn();
  fill = vi.fn();
  stroke = vi.fn();
  arc = vi.fn();
  drawImage = vi.fn();
  fillText = vi.fn();
  ellipse = vi.fn();
}

class FakeImage {
  static instances: FakeImage[] = [];
  complete = true;
  naturalWidth = 100;
  naturalHeight = 100;
  imageSmoothingEnabled = true;
  src = "";

  constructor() {
    FakeImage.instances.push(this);
  }
}

function makeEvent(type: string, fields: Record<string, unknown> = {}) {
  return Object.assign(new Event(type, { cancelable: true }), fields);
}

function advance(
  api: typeof import("../../client/games/ilsur-platformer/boss-preview.js"),
  state: BossPreviewState,
  count: number,
  controls = neutral,
) {
  for (let index = 0; index < count; index += 1) {
    api.stepBossPreview(state, controls, 0.05);
  }
}

async function mount(search = "") {
  const canvas = new FakeCanvas();
  const selectors = new Map<string, FakeElement>([
    ["#scene", canvas],
    ["#preview-state", new FakeElement()],
    ["#boss-name", new FakeElement()],
    ["#health-bar", new FakeElement()],
    ["#health-value", new FakeElement()],
    ["#boss-message", new FakeElement()],
    ["#fight-result", new FakeElement()],
    ["#result-title", new FakeElement()],
    ["#retry", new FakeButton({})],
  ]);
  const bossButtons = [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "final",
    "unknown",
  ].map((id) => new FakeButton({ boss: id }));
  bossButtons.push(new FakeButton({}));
  const actionButtons = [
    "left",
    "right",
    "jump",
    "crouch",
    "shoot",
    "unknown",
  ].map((action) => new FakeButton({ action }));
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    querySelector: (selector: string) => selectors.get(selector) ?? null,
    querySelectorAll: (selector: string) =>
      selector === "[data-boss]" ? bossButtons : actionButtons,
  });
  const window = new EventTarget();
  const frames: FrameRequestCallback[] = [];
  const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  const replaceState = vi.fn();
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", window);
  vi.stubGlobal("history", { replaceState });
  vi.stubGlobal("location", { search });
  vi.stubGlobal("Image", FakeImage);
  vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
  const api =
    await import("../../client/games/ilsur-platformer/boss-preview.js");
  return {
    api,
    canvas,
    selectors,
    bossButtons,
    actionButtons,
    frames,
    requestAnimationFrame,
    replaceState,
    window,
    document,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("validates boss IDs and creates each fight at the checkpoint", async () => {
  const h = await mount();
  expect(h.api.isBossPreviewId(null)).toBe(false);
  expect(h.api.isBossPreviewId("meadow")).toBe(true);
  expect(h.api.isBossPreviewId("bad")).toBe(false);
  for (const id of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "final",
  ] as const) {
    const state = h.api.createBossPreviewState(id);
    expect(state.player.x).toBe(132);
    expect(state.player.lives).toBe(3);
    expect(state.phase).toBe("intro");
    expect(state.boss.health).toBe(id === "final" ? 9 : 5);
  }
});

test("intro pauses movement, the pickups grow and arm Ilsur, and movement clamps", async () => {
  const h = await mount();
  const state = h.api.createBossPreviewState("meadow");
  h.api.stepBossPreview(state, { ...neutral, right: true }, 0.05);
  expect(state.player.x).toBe(132);
  advance(h.api, state, 38);
  advance(h.api, state, 14, { ...neutral, right: true });
  expect(state.pickups.mushroom).toBe(true);
  expect(state.pickups.flower).toBe(true);
  expect(state.player.size).toBe("fire");
  advance(h.api, state, 100, { ...neutral, left: true });
  expect(state.player.x).toBe(48);
  state.player.grounded = true;
  state.player.y = 394;
  advance(h.api, state, 1, { ...neutral, jump: true });
  expect(state.player.grounded).toBe(false);
  expect(state.jumpHeld).toBe(true);
});

test("cycles through each boss attack and returns to recovery", async () => {
  const h = await mount();
  for (const id of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "final",
  ] as const) {
    const state = h.api.createBossPreviewState(id);
    state.player.x = id === "final" ? 360 : 650;
    advance(h.api, state, 38);
    advance(h.api, state, 16);
    expect(state.phase, id).toBe("warning");
    advance(h.api, state, 19);
    expect(state.phase, id).toBe("attack");
    if (id === "dungeon") expect(state.projectiles[0]?.kind).toBe("fire");
    if (id === "water") expect(state.projectiles[0]?.kind).toBe("electric");
    if (id === "mountains") expect(state.projectiles[0]?.kind).toBe("snow");
    advance(h.api, state, 10);
    expect(state.phase, id).toBe("recovery");
    expect(state.boss.x, id).toBe(744);
  }
});

test("boss projectiles hurt the player, preserve the checkpoint, and consume lives", async () => {
  const h = await mount();
  const state = h.api.createBossPreviewState("mountains");
  advance(h.api, state, 38);
  state.player.x = 500;
  state.player.size = "small";
  state.pickups = { mushroom: true, flower: true };
  state.projectiles.push({ x: 520, y: 420, vx: 0, vy: 0, kind: "snow" });
  advance(h.api, state, 1);
  expect(state.player.lives).toBe(2);
  expect(state.player.x).toBe(132);
  expect(state.boss.health).toBe(state.boss.maxHealth);
  expect(state.pickups.mushroom).toBe(false);
  expect(state.message).toContain("Флаг");

  state.player.invulnerable = 0;
  state.player.size = "fire";
  state.projectiles.push({ x: 150, y: 420, vx: 0, vy: 0, kind: "electric" });
  advance(h.api, state, 1);
  expect(state.player.size).toBe("large");
  const livesAfterHit = state.player.lives;
  state.projectiles.push({ x: 150, y: 420, vx: 0, vy: 0, kind: "electric" });
  advance(h.api, state, 1);
  expect(state.player.lives).toBe(livesAfterHit);
  state.player.invulnerable = 0;
  state.projectiles.push({ x: 150, y: 420, vx: 0, vy: 0, kind: "electric" });
  advance(h.api, state, 1);
  expect(state.player.size).toBe("small");
  state.player.invulnerable = 0;
  state.player.lives = 1;
  state.projectiles.push({ x: 150, y: 420, vx: 0, vy: 0, kind: "electric" });
  advance(h.api, state, 1);
  expect(state.status).toBe("lost");
});

test("player fire damages only in recovery, and the boss has hurt and defeat phases", async () => {
  const h = await mount();
  const state = h.api.createBossPreviewState("final");
  advance(h.api, state, 38);
  state.phase = "recovery";
  state.phaseTime = 1;
  state.player.size = "fire";
  state.player.x = 680;
  h.api.stepBossPreview(state, { ...neutral, shoot: true }, 0.05);
  expect(state.projectiles).toHaveLength(0);
  expect(state.boss.health).toBe(8);
  expect(state.phase).toBe("hurt");
  advance(h.api, state, 2);
  expect(state.boss.health).toBe(8);
  expect(state.phase).toBe("hurt");
  advance(h.api, state, 5);
  expect(state.phase).toBe("recovery");

  state.phase = "idle";
  state.phaseTime = 1;
  state.player.x = 400;
  state.player.facing = -1;
  state.shootCooldown = 0;
  h.api.stepBossPreview(state, { ...neutral, shoot: true }, 0.05);
  advance(h.api, state, 2);
  expect(state.boss.health).toBe(8);
  expect(state.projectiles[0]?.x).toBeLessThan(400);
  expect(state.projectiles[0]?.vx).toBeLessThan(0);

  state.phase = "recovery";
  state.phaseTime = 1;
  state.boss.health = 1;
  state.player.x = 680;
  state.player.facing = 1;
  state.shootCooldown = 0;
  h.api.stepBossPreview(state, { ...neutral, shoot: true }, 0.05);
  advance(h.api, state, 2);
  expect(state.phase).toBe("defeated");
  advance(h.api, state, 25);
  expect(state.status).toBe("won");
});

test("telegraphed lightning misses when Ilsur moves out or hides behind a pillar", async () => {
  const h = await mount();
  const safe = h.api.createBossPreviewState("final");
  safe.player.x = 360;
  advance(h.api, safe, 38);
  advance(h.api, safe, 16);
  expect(safe.phase).toBe("warning");
  advance(h.api, safe, 19);
  expect(safe.player.lives).toBe(3);
  expect(safe.phase).toBe("attack");

  const dodged = h.api.createBossPreviewState("final");
  advance(h.api, dodged, 38);
  advance(h.api, dodged, 16);
  dodged.player.x = 600;
  advance(h.api, dodged, 19);
  expect(dodged.player.lives).toBe(3);

  const hit = h.api.createBossPreviewState("final");
  advance(h.api, hit, 38);
  advance(h.api, hit, 16);
  hit.player.x = 132;
  advance(h.api, hit, 19);
  expect(hit.player.lives).toBe(2);
});

test("stomps damage a recovering boss, while expired time ends the trial", async () => {
  const h = await mount();
  const state = h.api.createBossPreviewState("dungeon");
  state.phase = "recovery";
  state.phaseTime = 1;
  state.player.x = 705;
  state.player.y = 280;
  state.player.vy = 250;
  h.api.stepBossPreview(state, neutral, 0.05);
  expect(state.boss.health).toBe(4);
  expect(state.phase).toBe("hurt");

  const blocked = h.api.createBossPreviewState("water");
  blocked.phase = "idle";
  blocked.phaseTime = 1;
  blocked.player.x = 710;
  h.api.stepBossPreview(blocked, neutral, 0.05);
  expect(blocked.player.x).toBe(700);

  const charge = h.api.createBossPreviewState("meadow");
  charge.phase = "attack";
  charge.phaseTime = 0.4;
  charge.player.x = 710;
  charge.pickups = { mushroom: true, flower: true };
  h.api.stepBossPreview(charge, neutral, 0.05);
  expect(charge.player.lives).toBe(2);

  const timeout = h.api.createBossPreviewState("water");
  advance(h.api, timeout, 38);
  timeout.timer = 0.02;
  h.api.stepBossPreview(timeout, neutral, 0.05);
  expect(timeout.status).toBe("lost");
  h.api.stepBossPreview(timeout, neutral, 0.05);
  h.api.stepBossPreview(state, neutral, 0);
});

test("draws every boss, attack warning, hit, death, projectile and art direction", async () => {
  const h = await mount();
  for (const id of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "final",
  ] as const) {
    const state = h.api.createBossPreviewState(id);
    state.pickups = { mushroom: true, flower: true };
    state.player.facing = -1;
    state.projectiles = [
      { x: 100, y: 100, vx: 0, vy: 0, kind: "fire" },
      { x: 140, y: 100, vx: 0, vy: 0, kind: "snow" },
      { x: 180, y: 100, vx: 0, vy: 0, kind: "electric" },
    ];
    for (const phase of [
      "idle",
      "warning",
      "attack",
      "hurt",
      "defeated",
    ] as const) {
      state.phase = phase;
      state.phaseTime = 0.5;
      h.api.drawBossPreview(
        h.canvas.ctx as unknown as CanvasRenderingContext2D,
        state,
        960,
        540,
      );
    }
  }
  for (const id of ["meadow", "dungeon", "water", "mountains", "final"]) {
    expect(
      FakeImage.instances.some((image) =>
        image.src.endsWith(`/bosses/${id}.webp`),
      ),
    ).toBe(true);
  }
  expect(h.canvas.ctx.drawImage).toHaveBeenCalled();
  expect(h.canvas.ctx.fillRect).toHaveBeenCalled();
  expect(h.canvas.ctx.rotate).not.toHaveBeenCalled();
});

test("page selects bosses from the query, buttons restart at the flag, and touch/keyboard controls work", async () => {
  const h = await mount("?boss=final");
  expect(h.selectors.get("#boss-name")?.textContent).toBe("Директор скуки");
  expect(h.selectors.get("#health-bar")?.max).toBe(9);
  h.bossButtons[2]?.dispatchEvent(new Event("click"));
  expect(h.selectors.get("#boss-name")?.textContent).toBe("Грозокрыл");
  expect(h.replaceState).toHaveBeenCalledWith(null, "", "?boss=water");
  expect(h.requestAnimationFrame).toHaveBeenCalledOnce();
  h.frames.shift()?.(0);
  h.frames.shift()?.(500);
  h.frames.shift()?.(516);
  expect(h.selectors.get("#preview-state")?.dataset.boss).toBe("water");
  const touch = h.actionButtons[4]!;
  touch.dispatchEvent(makeEvent("pointerdown", { pointerId: 8 }));
  expect(touch.attributes.get("aria-pressed")).toBe("true");
  touch.dispatchEvent(makeEvent("pointerup", { pointerId: 8 }));
  touch.dispatchEvent(makeEvent("pointercancel", { pointerId: 9 }));
  touch.dispatchEvent(makeEvent("lostpointercapture", { pointerId: 10 }));
  const keyDown = makeEvent("keydown", { code: "ArrowLeft" });
  h.window.dispatchEvent(keyDown);
  expect(keyDown.defaultPrevented).toBe(true);
  h.window.dispatchEvent(makeEvent("keyup", { code: "ArrowLeft" }));
  const unknownDown = makeEvent("keydown", { code: "KeyZ" });
  h.window.dispatchEvent(unknownDown);
  expect(unknownDown.defaultPrevented).toBe(false);
  const unknownUp = makeEvent("keyup", { code: "KeyZ" });
  h.window.dispatchEvent(unknownUp);
  expect(unknownUp.defaultPrevented).toBe(false);
  h.window.dispatchEvent(new Event("blur"));
  h.window.dispatchEvent(new Event("pagehide"));
  (h.selectors.get("#retry") as FakeButton).dispatchEvent(new Event("click"));
  expect(h.selectors.get("#boss-name")?.textContent).toBe("Грозокрыл");
});

test("falls back to the meadow for an unknown URL boss and rejects a missing canvas", async () => {
  const h = await mount("?boss=not-real");
  expect(h.selectors.get("#boss-name")?.textContent).toBe("Травокруш");
  vi.resetModules();
  const document = Object.assign(new EventTarget(), {
    querySelector: () => null,
    querySelectorAll: () => [],
  });
  vi.stubGlobal("document", document);
  vi.stubGlobal("Image", FakeImage);
  await expect(
    import("../../client/games/ilsur-platformer/boss-preview.js"),
  ).rejects.toThrow("Не удалось открыть прототип боссов");
});

test("draws simple fallback figures while sprite images are still loading", async () => {
  const h = await mount();
  FakeImage.instances.forEach((image) => {
    image.complete = false;
    image.naturalWidth = 0;
  });
  const context = h.canvas.ctx as unknown as CanvasRenderingContext2D;
  for (const id of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "final",
  ] as const) {
    for (const phase of ["idle", "hurt", "defeated"] as const) {
      const state = h.api.createBossPreviewState(id);
      state.phase = phase;
      state.phaseTime = 0.5;
      h.api.drawBossPreview(context, state, 960, 540);
    }
    const flashing = h.api.createBossPreviewState(id);
    flashing.phase = "warning";
    flashing.boss.flash = 0.2;
    h.api.drawBossPreview(context, flashing, 960, 540);
  }

  for (const id of ["water", "final"] as const) {
    const state = h.api.createBossPreviewState(id);
    state.phase = "warning";
    h.api.drawBossPreview(context, state, 960, 540);
  }

  for (const id of ["meadow", "water", "final"] as const) {
    const state = h.api.createBossPreviewState(id);
    state.phase = "attack";
    h.api.drawBossPreview(context, state, 960, 540);
  }

  const state = h.api.createBossPreviewState("mountains");
  state.projectiles = [
    { x: 120, y: 160, vx: 0, vy: 0, kind: "snow" },
    { x: 220, y: 260, vx: 0, vy: 0, kind: "electric" },
    { x: 320, y: 360, vx: 0, vy: 0, kind: "fire" },
  ];
  h.api.drawBossPreview(context, state, 960, 540);

  expect(h.canvas.ctx.fillRect).toHaveBeenCalled();
  expect(h.canvas.ctx.beginPath).toHaveBeenCalled();
  expect(h.canvas.ctx.arc).toHaveBeenCalled();
  expect(h.canvas.ctx.ellipse).toHaveBeenCalled();
  expect(h.canvas.ctx.stroke).toHaveBeenCalled();
  expect(h.canvas.ctx.drawImage).not.toHaveBeenCalled();
});

test("loads cropped boss poses and draws the matching attack, hurt, and defeat art", async () => {
  const h = await mount();
  const poses = [
    ["meadow", "meadow-attack", "attack"],
    ["dungeon", "dungeon-attack", "attack"],
    ["water", "water-attack", "attack"],
    ["mountains", "mountains-attack", "attack"],
    ["final", "final-attack-lightning", "attack"],
    ["meadow", "meadow-hurt", "hurt"],
    ["dungeon", "dungeon-hurt", "hurt"],
    ["water", "water-hurt", "hurt"],
    ["mountains", "mountains-hurt", "hurt"],
    ["final", "final-hurt", "hurt"],
    ["meadow", "meadow-defeated", "defeated"],
    ["dungeon", "dungeon-defeated", "defeated"],
    ["water", "water-defeated", "defeated"],
    ["mountains", "mountains-defeated", "defeated"],
    ["final", "final-defeated", "defeated"],
  ] as const;

  for (const [id, asset, phase] of poses) {
    const image = FakeImage.instances
      .filter((candidate) => candidate.src.includes(`/poses/${asset}.webp`))
      .at(-1);
    expect(image, `${asset} should be loaded for the preview`).toBeDefined();
    const state = h.api.createBossPreviewState(id);
    state.phase = phase;
    h.canvas.ctx.drawImage.mockClear();
    h.api.drawBossPreview(
      h.canvas.ctx as unknown as CanvasRenderingContext2D,
      state,
      960,
      540,
    );
    expect(h.canvas.ctx.drawImage).toHaveBeenCalledWith(
      image,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
  }
});

test("draws small and invulnerable player states and shows both fight results", async () => {
  const h = await mount();
  const state = h.api.createBossPreviewState("meadow");
  state.player.size = "small";
  state.player.facing = -1;
  state.player.invulnerable = 1;
  state.age = 0.01;
  h.api.drawBossPreview(
    h.canvas.ctx as unknown as CanvasRenderingContext2D,
    state,
    960,
    540,
  );
  expect(h.canvas.ctx.globalAlpha).toBe(0.45);
  state.age = 0.07;
  h.api.drawBossPreview(
    h.canvas.ctx as unknown as CanvasRenderingContext2D,
    state,
    960,
    540,
  );
  expect(h.canvas.ctx.globalAlpha).toBe(1);
  state.player.size = "large";
  h.api.drawBossPreview(
    h.canvas.ctx as unknown as CanvasRenderingContext2D,
    state,
    960,
    540,
  );

  const panel = new FakeElement();
  const title = new FakeElement();
  h.api.renderFightResult(
    panel as unknown as HTMLElement,
    title as unknown as HTMLElement,
    "won",
  );
  expect(panel.hidden).toBe(false);
  expect(title.textContent).toBe("Победа!");
  h.api.renderFightResult(
    panel as unknown as HTMLElement,
    title as unknown as HTMLElement,
    "lost",
  );
  expect(panel.hidden).toBe(false);
  expect(title.textContent).toBe("Поражение");
});
