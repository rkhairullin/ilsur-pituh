import { afterEach, expect, test, vi } from "vitest";
import { GAME_ACTIONS } from "../../client/games/ilsur-platformer/input.js";
import { LEVELS } from "../../client/games/ilsur-platformer/campaign.js";
import { BOSS_DESIGNS } from "../../client/games/ilsur-platformer/bosses.js";

class Element extends EventTarget {
  dataset: Record<string, string | undefined> = {};
  attributes = new Map<string, string>();
  hidden = false;
  disabled = false;
  textContent = "";
  children = new Map<string, Element>();

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }

  querySelector(selector: string) {
    return this.children.get(selector) ?? null;
  }

  querySelectorAll(_selector: string) {
    return [];
  }

  closest(_selector: string): Element | null {
    return null;
  }
}

class Canvas extends Element {
  width = 960;
  height = 540;
  parentElement = {
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
  };
  context = {
    clearRect: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    strokeRect: vi.fn(),
    fillStyle: "",
    fillRect: vi.fn(),
    measureText: () => ({
      actualBoundingBoxAscent: 14,
      actualBoundingBoxDescent: 2,
    }),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    restore: vi.fn(),
  };

  getContext() {
    return this.context as unknown as CanvasRenderingContext2D;
  }
}

class Button extends Element {
  setPointerCapture = vi.fn();

  constructor(action: string) {
    super();
    this.dataset.action = action;
    this.setAttribute("aria-pressed", "false");
  }
}

function fire(target: EventTarget, type: string, fields: object = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), fields);
  target.dispatchEvent(event);
  return event;
}

async function mount(
  options: {
    canvas?: Canvas | null;
    output?: Element | null;
    prototype?: Element | null;
    buttons?: Button[];
    e2eTest?: boolean;
    intro?: boolean;
    finale?: boolean;
    finalePreview?: boolean;
    devicePixelRatio?: number;
  } = {},
) {
  const canvas = options.canvas === undefined ? new Canvas() : options.canvas;
  const output = options.output === undefined ? new Element() : options.output;
  const prototype =
    options.prototype === undefined ? new Element() : options.prototype;
  const introRoot = options.intro ? new Element() : null;
  if (introRoot) {
    for (const selector of [
      "#intro-speaker",
      "#intro-line",
      ".intro-dialogue",
      "#intro-next",
      "#intro-skip",
    ]) {
      introRoot.children.set(selector, new Element());
    }
    introRoot.closest = () => prototype;
  }
  const finaleRoot = options.finale ? new Element() : null;
  if (finaleRoot) {
    for (const selector of [
      "#finale-speaker",
      "#finale-line",
      "#finale-score",
      "#finale-catches",
      "#finale-time",
    ]) {
      finaleRoot.children.set(selector, new Element());
    }
    finaleRoot.closest = () => prototype;
  }
  const elements = new Map<string, Element>([
    ["#level-name", new Element()],
    ["#level-time", new Element()],
    ["#lives", new Element()],
    ["#score", new Element()],
    ["#time-bonus", new Element()],
    ["#checkpoint-name", new Element()],
    ["#boss-status", new Element()],
    ["#boss-name", new Element()],
    ["#boss-health", new Element()],
    ["#boss-health-meter", new Element()],
    ["#sound", new Button("sound")],
    ["#music", new Button("music")],
    ["#pause", new Button("pause")],
    ["#campaign-overlay", new Element()],
    ["#overlay-title", new Element()],
    ["#overlay-message", new Element()],
    ["#result-status", new Element()],
    ["#retry-result", new Button("retry-result")],
    ["#resume", new Button("resume")],
    ["#restart", new Button("restart")],
    ["#catalog", new Element()],
    [".game-loading", new Element()],
    ...(introRoot ? ([["#story-intro", introRoot]] as const) : []),
    ...(finaleRoot ? ([["#platformer-finale", finaleRoot]] as const) : []),
  ] as const);
  const buttons =
    options.buttons ?? GAME_ACTIONS.map((action) => new Button(action));
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    querySelector: (selector: string) =>
      selector === "#scene"
        ? canvas
        : selector === "#game-state"
          ? output
          : selector === ".prototype"
            ? prototype
            : (elements.get(selector) ?? null),
    querySelectorAll: () => buttons,
  });
  const resolutionQuery = Object.assign(new EventTarget(), {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  const window = Object.assign(new EventTarget(), {
    devicePixelRatio: options.devicePixelRatio ?? 1,
    matchMedia: vi.fn(() => resolutionQuery),
    ...(options.finalePreview
      ? { location: { search: "?finale-preview=1" } }
      : {}),
  });
  const frames: FrameRequestCallback[] = [];
  const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", window);
  vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
  if (options.e2eTest) vi.stubEnv("VITE_E2E_TEST", "1");
  const app = await import("../../client/games/ilsur-platformer/main.js");
  return {
    canvas: canvas as Canvas,
    output: output as Element,
    prototype: prototype as Element,
    elements,
    buttons,
    document,
    window,
    frames,
    requestAnimationFrame,
    advance: (time: number) => frames.shift()?.(time),
    app,
  };
}

afterEach(() => {
  vi.doUnmock("../../client/games/ilsur-platformer/game.js");
  vi.doUnmock("../../client/games/ilsur-platformer/results.js");
  vi.doUnmock("../../client/games/ilsur-platformer/scene.js");
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("waits for scene artwork before drawing or moving the player", async () => {
  let resolveArtwork!: () => void;
  const artworkPending = new Promise<void>((resolve) => {
    resolveArtwork = resolve;
  });
  vi.doMock("../../client/games/ilsur-platformer/scene.js", async () => ({
    ...(await vi.importActual<
      typeof import("../../client/games/ilsur-platformer/scene.js")
    >("../../client/games/ilsur-platformer/scene.js")),
    preloadSceneArtwork: () => artworkPending,
  }));

  const harness = await mount();
  harness.advance(0);
  expect(harness.output.dataset.sceneArtworkLoaded).toBe("false");
  expect(harness.canvas.context.clearRect).toHaveBeenCalledWith(0, 0, 960, 540);
  const initialX = Number(harness.output.dataset.playerX);
  fire(harness.window, "keydown", { code: "ArrowRight" });
  harness.advance(100);
  expect(Number(harness.output.dataset.playerX)).toBe(initialX);

  resolveArtwork();
  await artworkPending;
  await new Promise((resolve) => setTimeout(resolve, 0));
  harness.advance(200);
  expect(harness.output.dataset.sceneArtworkLoaded).toBe("true");
});

test("runs the frame loop and maps keyboard movement to game state", async () => {
  const harness = await mount({
    buttons: [...GAME_ACTIONS, "unknown"].map((action) => new Button(action)),
  });
  expect(harness.requestAnimationFrame).toHaveBeenCalledOnce();
  harness.advance(0);
  expect(harness.buttons[4]?.disabled).toBe(false);
  expect(harness.output.dataset.playerX).toBe("80");
  expect(harness.output.dataset.playerHeight).toBe("56");
  expect(harness.output.dataset.level).toBe("1");
  expect(harness.output.dataset.lives).toBe("3");
  expect(harness.output.dataset.nextEnemyX).toBe("900");
  expect(harness.output.dataset.nextEnemyId).toBeTruthy();
  expect(Number(harness.output.dataset.enemyCount)).toBeGreaterThanOrEqual(20);
  expect(Number(harness.output.dataset.visibleEnemyCount)).toBeGreaterThan(0);
  expect(Number(harness.output.dataset.visibleEnemyCount)).toBeLessThanOrEqual(
    Number(harness.output.dataset.enemyCount),
  );
  expect(harness.output.dataset.bossHealth).toBe("6");
  expect(harness.output.dataset.bossX).not.toBe("");
  expect(harness.output.dataset.score).toBe("0");
  expect(harness.output.dataset.flagBonus).toBe("0");
  expect(harness.elements.get("#level-time")?.textContent).toBe("07:00");
  expect(harness.canvas?.context.fillRect).toHaveBeenCalled();
  expect(harness.requestAnimationFrame).toHaveBeenCalledTimes(2);
  fire(harness.elements.get("#resume")!, "click");
  expect(harness.output.dataset.status).toBe("playing");
  expect(
    fire(harness.window, "keydown", { code: "Escape", repeat: true })
      .defaultPrevented,
  ).toBe(false);

  const modified = fire(harness.window, "keydown", {
    code: "ArrowRight",
    ctrlKey: true,
  });
  expect(modified.defaultPrevented).toBe(false);
  expect(
    fire(harness.window, "keydown", { code: "Escape" }).defaultPrevented,
  ).toBe(true);
  expect(harness.output.dataset.status).toBe("paused");
  expect(
    fire(harness.window, "keyup", { code: "Escape" }).defaultPrevented,
  ).toBe(false);
  fire(harness.window, "keydown", { code: "Escape" });
  expect(harness.output.dataset.status).toBe("playing");
  harness.advance(0);

  expect(
    fire(harness.window, "keydown", { code: "ArrowRight" }).defaultPrevented,
  ).toBe(true);
  expect(harness.buttons[1]?.getAttribute("aria-pressed")).toBe("true");
  harness.advance(100);
  const movedX = Number(harness.output.dataset.playerX);
  expect(movedX).toBeGreaterThan(80);
  harness.advance(90);
  expect(Number(harness.output.dataset.playerX)).toBe(movedX);
  expect(
    fire(harness.window, "keyup", { code: "ArrowRight" }).defaultPrevented,
  ).toBe(true);
  expect(harness.buttons[1]?.getAttribute("aria-pressed")).toBe("false");
  harness.advance(1000);
  expect(harness.requestAnimationFrame).toHaveBeenCalledTimes(6);
});

test("opens the dedicated finale preview without gameplay", async () => {
  vi.useFakeTimers();
  const harness = await mount({
    finale: true,
    finalePreview: true,
    intro: true,
  });
  expect(harness.output.dataset.status).toBe("complete");
  expect(harness.output.dataset.score).toBe("12345");
  expect(harness.elements.get("#platformer-finale")?.hidden).toBe(false);
  expect(harness.elements.get("#campaign-overlay")?.hidden).toBe(true);
  expect(harness.elements.get("#restart")?.hidden).toBe(true);
  expect(harness.elements.get("#story-intro")?.hidden).toBe(true);
  vi.advanceTimersByTime(18300);
  expect(harness.elements.get("#platformer-finale")?.hidden).toBe(true);
  expect(harness.elements.get("#campaign-overlay")?.hidden).toBe(false);
  expect(harness.elements.get("#restart")?.hidden).toBe(false);
});

test("stabilizes the dungeon golem screenshot with three stalactites", async () => {
  const harness = await mount({ e2eTest: true });
  const e2eWindow = harness.window as EventTarget & {
    __ilsurE2E?: {
      startAtLevel(levelIndex: number, paused?: boolean): Promise<void>;
      prepareGolemSlam(): void;
      stabilizeDungeonSlamScreenshot(): void;
      clearEnemies(): void;
    };
  };
  await e2eWindow.__ilsurE2E!.startAtLevel(1, true);
  e2eWindow.__ilsurE2E!.prepareGolemSlam();
  expect(() =>
    e2eWindow.__ilsurE2E!.stabilizeDungeonSlamScreenshot(),
  ).not.toThrow();
  expect(harness.canvas.context.fillRect).toHaveBeenCalled();
  e2eWindow.__ilsurE2E!.clearEnemies();
  expect(() => e2eWindow.__ilsurE2E!.stabilizeDungeonSlamScreenshot()).toThrow(
    "Dungeon golem is unavailable",
  );
});

test("uses a 2x backing store on Retina without changing game coordinates", async () => {
  const harness = await mount({ devicePixelRatio: 2 });

  expect(harness.canvas.width).toBe(1920);
  expect(harness.canvas.height).toBe(1080);
  expect(harness.canvas.context.setTransform).toHaveBeenCalledWith(
    2,
    0,
    0,
    2,
    0,
    0,
  );
  harness.advance(0);
  expect(harness.output.dataset.playerX).toBe("80");
});

test("falls back to a 1x backing store when the browser reports no pixel ratio", async () => {
  const harness = await mount({ devicePixelRatio: 0 });

  expect(harness.canvas.width).toBe(960);
  expect(harness.canvas.height).toBe(540);
  expect(harness.canvas.context.setTransform).toHaveBeenCalledWith(
    1,
    0,
    0,
    1,
    0,
    0,
  );
});

test("exposes boss checkpoint startup only in the E2E build", async () => {
  vi.stubGlobal("Image", undefined);
  const harness = await mount({ e2eTest: true });
  const e2eWindow = harness.window as EventTarget & {
    __ilsurE2E?: {
      bossArtUrls(): Record<string, string>;
      environmentArtUrls(): Record<string, string>;
      biomeArtUrls(): Record<string, string>;
      themedEnemyArtUrls(): Record<string, string>;
      enemyCounts(): Record<string, number>;
      prepareRatPitFall(): void;
      prepareGolemSlam(): void;
      prepareStalactiteImpact(): void;
      prepareRangedEnemyShot(kind: "cannon" | "dragon"): void;
      prepareExtraLifeAtScoreThreshold(): void;
      resetSoundCueHistory(): void;
      dungeonCombatState(): {
        cameraX: number;
        enemies: Array<{
          kind: string;
          x: number;
          y: number;
          visible: boolean;
          grounded: boolean;
          specialAttackSeconds: number;
        }>;
        stalactites: Array<{ x: number; y: number }>;
      };
      startAtLevel(
        levelIndex: number,
        paused?: boolean,
        cameraX?: number,
        includeBoss?: boolean,
      ): Promise<void>;
      setPlayerSize(size: "small" | "large" | "fire"): void;
      setPlayerPosition(x: number): void;
      setRemainingSeconds(seconds: number): void;
      clearEnemies(): void;
      showBurrowerEmergence(ageSeconds: number): void;
      startOnBoat(levelIndex: number, boatIndex: number): Promise<void>;
      showJellyfishBubbleAtSurface(): void;
      startAtBossCheckpoint(
        levelIndex: number,
        paused?: boolean,
      ): Promise<void>;
      showCompletedBossTaunt(): void;
      showBossPose(
        levelIndex: number,
        pose: "attack" | "dive" | "fire" | "hurt" | "rest" | "defeated",
      ): void;
      freezeSceneAnimations(): void;
      showSnowmanSnowball(): void;
      showPipeFlowerDefeatAtEdge(): void;
      bossArenaContents(): { visibleBricks: number; visiblePipes: number };
    };
  };
  expect(e2eWindow.__ilsurE2E).toBeDefined();
  e2eWindow.__ilsurE2E!.setRemainingSeconds(17);
  expect(harness.output.dataset.time).toBe("17");
  const artUrls = e2eWindow.__ilsurE2E!.bossArtUrls();
  expect(artUrls["meadow-attack"]).toContain("meadow-attack.webp");
  expect(artUrls["final-attack-fire"]).toContain("final-attack-fire.webp");
  expect(artUrls["lightningStrike"]).toContain("lightning-strike.webp");
  const environmentArtUrls = e2eWindow.__ilsurE2E!.environmentArtUrls();
  expect(environmentArtUrls["checkpoint-pole"]).toBeUndefined();
  expect(environmentArtUrls.stalactites).toContain("stalactites.webp");
  expect(environmentArtUrls["violet-crystals"]).toContain(
    "violet-crystals.webp",
  );
  const biomeArtUrls = e2eWindow.__ilsurE2E!.biomeArtUrls();
  expect(biomeArtUrls["meadow-flowers"]).toContain("meadow-flowers.webp");
  expect(biomeArtUrls["water-seaweed-a"]).toContain("water-seaweed-a.webp");
  expect(biomeArtUrls["snow-mountain-a"]).toContain("snow-mountain-a.webp");
  expect(biomeArtUrls["boss-skull"]).toContain("boss-skull.webp");
  const themedEnemyArtUrls = e2eWindow.__ilsurE2E!.themedEnemyArtUrls();
  expect(themedEnemyArtUrls.rat).toContain("rat.webp");
  expect(themedEnemyArtUrls.golem).toContain("dungeon-golem.webp");
  expect(themedEnemyArtUrls.cannon).toContain("sky-cannon.webp");
  expect(themedEnemyArtUrls.spider).toContain("cave-spider.webp");
  expect(themedEnemyArtUrls.bat).toContain("cave-bat.webp");
  expect(themedEnemyArtUrls.dragon).toContain("fire-dragon.webp");
  await e2eWindow.__ilsurE2E!.startAtLevel(1, true);
  expect(() => e2eWindow.__ilsurE2E!.prepareStalactiteImpact()).not.toThrow();
  expect(harness.output.dataset.soundCues).toBeUndefined();
  e2eWindow.__ilsurE2E!.resetSoundCueHistory();
  expect(harness.output.dataset.soundCues).toBe("");
  await e2eWindow.__ilsurE2E!.startAtLevel(5, true);
  expect(() =>
    e2eWindow.__ilsurE2E!.prepareRangedEnemyShot("dragon"),
  ).not.toThrow();
  await e2eWindow.__ilsurE2E!.startAtLevel(4, true);
  expect(() =>
    e2eWindow.__ilsurE2E!.prepareRangedEnemyShot("cannon"),
  ).not.toThrow();
  await e2eWindow.__ilsurE2E!.startAtLevel(0, true);
  expect(() =>
    e2eWindow.__ilsurE2E!.prepareExtraLifeAtScoreThreshold(),
  ).not.toThrow();
  expect(() => e2eWindow.__ilsurE2E!.prepareRangedEnemyShot("cannon")).toThrow(
    "Platformer cannon is unavailable",
  );
  expect(() => e2eWindow.__ilsurE2E!.prepareStalactiteImpact()).toThrow(
    "Dungeon stalactite target is unavailable",
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(1, true);
  expect(e2eWindow.__ilsurE2E!.enemyCounts()).toMatchObject({
    rat: 3,
    golem: 2,
  });
  e2eWindow.__ilsurE2E!.prepareRatPitFall();
  expect(
    e2eWindow
      .__ilsurE2E!.dungeonCombatState()
      .enemies.find(({ kind }) => kind === "rat"),
  ).toMatchObject({ visible: true, grounded: true });
  e2eWindow.__ilsurE2E!.prepareGolemSlam();
  expect(
    e2eWindow
      .__ilsurE2E!.dungeonCombatState()
      .enemies.find(({ kind }) => kind === "golem")?.specialAttackSeconds,
  ).toBe(0);
  expect(e2eWindow.__ilsurE2E!.dungeonCombatState().stalactites).toHaveLength(
    0,
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(5, true);
  expect(e2eWindow.__ilsurE2E!.enemyCounts()).toMatchObject({
    spider: 5,
    bat: 5,
    dragon: 2,
  });
  await e2eWindow.__ilsurE2E!.startAtLevel(0, true);
  e2eWindow.__ilsurE2E!.setPlayerPosition(1200);
  harness.advance(0);
  expect(harness.output.dataset.playerX).toBe("1200");
  expect(harness.output.dataset.status).toBe("playing");
  e2eWindow.__ilsurE2E!.setPlayerSize("fire");
  expect(harness.output.dataset.playerSize).toBe("fire");
  e2eWindow.__ilsurE2E!.setPlayerSize("small");
  expect(harness.output.dataset.playerSize).toBe("small");
  expect(() =>
    e2eWindow.__ilsurE2E!.showPipeFlowerDefeatAtEdge(),
  ).not.toThrow();
  await e2eWindow.__ilsurE2E!.startAtLevel(0, true);
  e2eWindow.__ilsurE2E!.showBurrowerEmergence(0.85);
  expect(harness.output.dataset.enemyCount).toBe("1");
  e2eWindow.__ilsurE2E!.clearEnemies();
  expect(harness.output.dataset.enemyCount).toBe("0");
  expect(() => e2eWindow.__ilsurE2E!.prepareRatPitFall()).toThrow(
    "Dungeon rat is unavailable",
  );
  expect(() => e2eWindow.__ilsurE2E!.prepareGolemSlam()).toThrow(
    "Dungeon golem is unavailable",
  );
  expect(() => e2eWindow.__ilsurE2E!.showBurrowerEmergence(0.85)).toThrow(
    "Крот не найден",
  );
  await expect(e2eWindow.__ilsurE2E!.startOnBoat(0, 99)).rejects.toThrow(
    "Лодка для теста не найдена",
  );
  await e2eWindow.__ilsurE2E!.startOnBoat(0, 0);
  harness.advance(0);
  expect(e2eWindow.__ilsurE2E).toBeDefined();
  e2eWindow.__ilsurE2E!.showCompletedBossTaunt();
  expect(harness.output.dataset.status).toBe("playing");
  expect(Number(harness.output.dataset.playerX)).toBeGreaterThan(0);
  expect(() => e2eWindow.__ilsurE2E!.showJellyfishBubbleAtSurface()).toThrow(
    "Тестовый пузырь доступен только на водном уровне",
  );
  expect(() => e2eWindow.__ilsurE2E!.showSnowmanSnowball()).toThrow(
    "На уровне нет снеговика",
  );
  const mountainLevelIndex = LEVELS.findIndex(
    (level) => level.palette === "mountains",
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(mountainLevelIndex, true, 4900);
  expect(() => e2eWindow.__ilsurE2E!.showSnowmanSnowball()).not.toThrow();
  await expect(e2eWindow.__ilsurE2E!.startAtLevel(99)).rejects.toThrow(
    "Уровень не найден",
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(1, true, 4100);
  harness.advance(0);
  expect(harness.output.dataset.level).toBe("2");
  expect(harness.output.dataset.status).toBe("paused");
  expect(Number(harness.output.dataset.playerX)).toBe(4240);
  await e2eWindow.__ilsurE2E!.startAtLevel(1);
  harness.advance(0);
  expect(harness.output.dataset.status).toBe("playing");
  expect(harness.output.dataset.bossType).toBe("dungeon");
  e2eWindow.__ilsurE2E!.prepareGolemSlam();
  harness.advance(80);
  for (let frame = 0; frame < 9; frame += 1) harness.advance(130 + frame * 50);
  expect(e2eWindow.__ilsurE2E!.dungeonCombatState().stalactites).toHaveLength(
    3,
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(0, true, 12_600, false);
  harness.advance(0);
  expect(harness.output.dataset.bossType).toBe("");
  expect(harness.output.dataset.status).toBe("paused");
  await expect(e2eWindow.__ilsurE2E!.startAtBossCheckpoint(99)).rejects.toThrow(
    "Для уровня нет босса",
  );
  await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(1);
  harness.advance(0);
  expect(harness.output.dataset.level).toBe("2");
  expect(harness.output.dataset.bossType).toBe("dungeon");
  expect(harness.output.dataset.bossHealth).toBe("6");
  expect(harness.output.dataset.checkpoint).toBe("3");
  expect(Number(harness.output.dataset.playerX)).toBeGreaterThan(10000);
  expect(harness.output.dataset.status).toBe("playing");
  await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(1, true);
  e2eWindow.__ilsurE2E!.showCompletedBossTaunt();
  harness.advance(0);
  expect(harness.output.dataset.status).toBe("paused");
  expect(harness.output.dataset.bossIntroVisibleText).toBe(
    BOSS_DESIGNS.dungeon.taunt,
  );
  await e2eWindow.__ilsurE2E!.startAtLevel(2, true, Number.MAX_SAFE_INTEGER);
  harness.advance(0);
  e2eWindow.__ilsurE2E!.showJellyfishBubbleAtSurface();
  expect(harness.output.dataset.enemyProjectileCount).toBe("1");
  expect(harness.output.dataset.status).toBe("playing");
  expect(harness.output.dataset.nextObstacleX).toBe("");
  expect(harness.output.dataset.nextObstacleWidth).toBe("");
  expect(harness.output.dataset.nextObstacleY).toBe("");

  let decodedImages = 0;
  class TestImage {
    src = "";

    decode() {
      decodedImages += 1;
      return decodedImages === 1
        ? Promise.reject(new Error("invalid test image"))
        : Promise.resolve();
    }
  }
  vi.stubGlobal("Image", TestImage);
  await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(1, true);
  expect(decodedImages).toBe(5); // Four shared atlases and the collectible.
  const loadedImageCount = decodedImages;
  await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(1, true);
  expect(decodedImages).toBe(loadedImageCount * 2);

  for (const bossType of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "sky",
    "final",
  ]) {
    const levelIndex = LEVELS.findIndex((level) => level.bossType === bossType);
    expect(
      levelIndex,
      `${bossType} has a campaign level`,
    ).toBeGreaterThanOrEqual(0);
    await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(levelIndex);
    e2eWindow.__ilsurE2E!.freezeSceneAnimations();
    const arenaContents = e2eWindow.__ilsurE2E!.bossArenaContents();
    expect(arenaContents.visibleBricks).toBeGreaterThanOrEqual(0);
    expect(arenaContents.visiblePipes).toBeGreaterThanOrEqual(0);
    if (bossType === "meadow")
      expect(arenaContents).toMatchObject({
        visibleBricks: 0,
        visiblePipes: 0,
        visibleOtherEnemies: 0,
        visibleFlowers: 1,
        visibleMushrooms: 1,
      });
    e2eWindow.__ilsurE2E!.showBossPose(levelIndex, "attack");
    if (bossType === "meadow") {
      expect(e2eWindow.__ilsurE2E!.bossArenaContents()).toMatchObject({
        visibleBricks: 0,
        visiblePipes: 0,
      });
    }
    e2eWindow.__ilsurE2E!.showBossPose(levelIndex, "hurt");
    e2eWindow.__ilsurE2E!.showBossPose(levelIndex, "rest");
    e2eWindow.__ilsurE2E!.showBossPose(levelIndex, "defeated");
  }
  await e2eWindow.__ilsurE2E!.startAtBossCheckpoint(1);
  e2eWindow.__ilsurE2E!.showBossPose(1, "dive");
  e2eWindow.__ilsurE2E!.showBossPose(1, "fire");
  expect(() => e2eWindow.__ilsurE2E!.showBossPose(99, "attack")).toThrow(
    "Босс не найден на текущем чекпоинте",
  );
});

test("wires intro music changes and completion back into the game", async () => {
  const harness = await mount({ intro: true });
  expect(harness.elements.get(".game-loading")!.hidden).toBe(true);
  const root = harness.elements.get("#story-intro")!;
  const next = root.children.get("#intro-next")!;
  const skip = root.children.get("#intro-skip")!;

  harness.advance(0);
  fire(harness.window, "keydown", { code: "Escape", repeat: false });

  for (let beat = 0; beat < 6; beat += 1) {
    next.dispatchEvent(new Event("click"));
    next.dispatchEvent(new Event("click"));
  }

  expect(root.dataset.scene).toBe("threat");
  skip.dispatchEvent(new Event("click"));
  expect(root.hidden).toBe(true);
  expect(harness.prototype.getAttribute("data-intro-active")).toBe("false");
});

test("shows the introduced boss name, health, attack, and vulnerability in the HUD", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const gameModule = await import(gameModulePath);
  const bossGame = gameModule.createGameState();
  const boss = bossGame.enemies.find(
    (enemy: { kind: string }) => enemy.kind === "boss",
  )!;
  boss.health = 4;
  boss.introPlayed = true;
  boss.bossAttackMode = "lightning";
  boss.vulnerableSeconds = 0.7;
  bossGame.bossIntroSeconds = 0.8;
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return { ...actual, createGameState: () => bossGame };
  });

  const harness = await mount();
  harness.advance(0);

  expect(harness.elements.get("#boss-status")?.hidden).toBe(false);
  expect(harness.elements.get("#boss-name")?.textContent).toBe("Травокруш");
  expect(harness.elements.get("#boss-health")?.textContent).toBe("4");
  expect(harness.elements.get("#boss-health-meter")).toMatchObject({
    max: 6,
    value: 4,
  });
  expect(harness.output.dataset.bossType).toBe("meadow");
  expect(harness.output.dataset.bossHomeX).toBe(String(boss.homeX));
  expect(harness.output.dataset.bossAttack).toBe("lightning");
  expect(harness.output.dataset.bossIntroSeconds).toBe("0.8");
  expect(harness.output.dataset.bossVulnerable).toBe("true");
});

test("hides boss HUD fields when a chapter has no living boss", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const gameModule = await import(gameModulePath);
  const bosslessGame = gameModule.createGameState();
  bosslessGame.enemies = [];
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return { ...actual, createGameState: () => bosslessGame };
  });

  const harness = await mount();
  harness.advance(0);

  expect(harness.elements.get("#boss-status")?.hidden).toBe(true);
  expect(harness.elements.get("#boss-name")?.textContent).toBe("");
  expect(harness.elements.get("#boss-health")?.textContent).toBe("0");
  expect(harness.elements.get("#boss-health-meter")).toMatchObject({
    max: 1,
    value: 0,
  });
  expect(harness.output.dataset.bossType).toBe("");
  expect(harness.output.dataset.bossAttack).toBe("");
  expect(harness.output.dataset.bossVulnerable).toBe("false");
});

test("uses the established final-boss name when a boss has no themed type", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const gameModule = await import(gameModulePath);
  const legacyGame = gameModule.createGameState();
  const boss = legacyGame.enemies.find(
    (enemy: { kind: string }) => enemy.kind === "boss",
  )!;
  boss.bossType = undefined;
  boss.introPlayed = true;
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return { ...actual, createGameState: () => legacyGame };
  });

  const harness = await mount();
  harness.advance(0);

  expect(harness.elements.get("#boss-name")?.textContent).toBe("Громослав");
  expect(harness.output.dataset.bossName).toBe("Громослав");
  expect(harness.output.dataset.bossType).toBe("");
});

test("formats the flag score and the regular time tally labels", async () => {
  const harness = await mount();
  expect(harness.app.formatTimeBonusLabel("flag", 2000)).toBe(
    "Флаг: +2000 очков",
  );
  expect(harness.app.formatTimeBonusLabel("timeBonus", 0)).toBe(
    "−1 секунда → +10 очков",
  );
});

test("saves a completed campaign result and exposes retry after a network failure", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const resultModulePath = "../../client/games/ilsur-platformer/results.js";
  const send = vi
    .fn<(key: string, body: object) => Promise<boolean>>()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return {
      ...actual,
      stepGame: (state: ReturnType<typeof actual.createGameState>) => {
        state.score = 250;
        state.enemyDefeats = 2;
        state.elapsedSeconds = 12.345;
        state.campaign.status = "complete";
      },
    };
  });
  vi.doMock(resultModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/results.js")
      >();
    return { ...actual, sendCampaignRound: send };
  });

  const harness = await mount();
  harness.advance(0);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send.mock.calls[1]?.[1]).toEqual({
    score: 250,
    caught: 2,
    elapsedMs: 12_345,
    encoreLevel: 0,
  });
  expect(harness.elements.get("#result-status")?.textContent).toBe(
    "Результат не подтверждён. Повтори сохранение.",
  );
  expect(harness.elements.get("#retry-result")?.hidden).toBe(false);
  fire(harness.elements.get("#retry-result")!, "click");
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3));
  expect(send.mock.calls[2]?.[0]).toBe(send.mock.calls[1]?.[0]);
  expect(harness.elements.get("#result-status")?.textContent).toBe(
    "Общий результат серии сохранён",
  );
  expect(harness.elements.get("#retry-result")?.hidden).toBe(true);
});

test("saves a game-over result in the selected encore ranking", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const resultModulePath = "../../client/games/ilsur-platformer/results.js";
  const send = vi
    .fn<(key: string, body: object) => Promise<boolean>>()
    .mockResolvedValue(true);
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return {
      ...actual,
      createGameState: () => actual.createGameState(2),
      stepGame: (state: ReturnType<typeof actual.createGameState>) => {
        state.score = 420;
        state.enemyDefeats = 3;
        state.elapsedSeconds = 25.5;
        state.campaign.encoreLevel = 2;
        state.campaign.status = "game-over";
      },
    };
  });
  vi.doMock(resultModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/results.js")
      >();
    return { ...actual, sendCampaignRound: send };
  });

  const harness = await mount();
  harness.advance(0);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));

  expect(send.mock.calls[1]?.[1]).toEqual({
    score: 420,
    caught: 3,
    elapsedMs: 25_500,
    encoreLevel: 2,
  });
  expect(harness.elements.get("#result-status")?.textContent).toBe(
    "Общий результат серии сохранён",
  );
});

test("adds encore results to the saved regular campaign series", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const resultModulePath = "../../client/games/ilsur-platformer/results.js";
  const send = vi.fn<(key: string, body: object) => Promise<boolean>>(
    async () => true,
  );
  let finishes = 0;
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return {
      ...actual,
      stepGame: (state: ReturnType<typeof actual.createGameState>) => {
        finishes += 1;
        if (finishes === 1) {
          state.score = 2000;
          state.enemyDefeats = 4;
          state.elapsedSeconds = 120;
          state.campaign.levelIndex = LEVELS.length - 1;
          state.campaign.status = "complete";
        } else {
          state.score = 550;
          state.enemyDefeats = 2;
          state.elapsedSeconds = 30;
          state.campaign.status = "game-over";
        }
      },
    };
  });
  vi.doMock(resultModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/results.js")
      >();
    return { ...actual, sendCampaignRound: send };
  });

  const harness = await mount();
  harness.advance(0);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  const seriesKey = send.mock.calls[1]?.[0];
  expect(send.mock.calls[1]?.[1]).toEqual({
    score: 2000,
    caught: 4,
    elapsedMs: 120_000,
    encoreLevel: 0,
  });

  fire(harness.elements.get("#restart")!, "click");
  expect(harness.output.dataset.encore).toBe("1");
  harness.advance(16);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(4));
  expect(send.mock.calls[2]?.[0]).toBe(seriesKey);
  expect(send.mock.calls[3]).toEqual([
    seriesKey,
    { score: 2550, caught: 6, elapsedMs: 150_000, encoreLevel: 1 },
  ]);
  expect(harness.elements.get("#result-status")?.textContent).toBe(
    "Общий результат серии сохранён",
  );
});

test("pauses the timer with Escape or the pause control and resumes explicitly", async () => {
  const harness = await mount();
  harness.advance(0);
  harness.advance(1000);
  expect(harness.output.dataset.time).toBe("419");

  fire(harness.window, "keydown", { code: "Escape" });
  expect(harness.output.dataset.status).toBe("paused");
  expect(harness.elements.get("#overlay-title")?.textContent).toBe(
    "Антракт, звезда! ✨",
  );
  expect(harness.elements.get("#catalog")?.hidden).toBe(false);
  harness.advance(5000);
  expect(harness.output.dataset.time).toBe("419");

  fire(harness.elements.get("#resume")!, "click");
  expect(harness.output.dataset.status).toBe("playing");
  harness.advance(5000);
  harness.advance(6000);
  expect(harness.output.dataset.time).toBe("418");

  fire(harness.elements.get("#pause")!, "click");
  expect(harness.output.dataset.status).toBe("paused");
});

test("shows game over after three timed lives and restarts a fresh campaign", async () => {
  const harness = await mount();
  harness.advance(0);
  const levelDurationMs = LEVELS[0]!.durationSeconds * 1000;
  harness.advance(levelDurationMs);
  for (let frame = 1; frame <= 70; frame += 1) {
    harness.advance(levelDurationMs + frame * 16);
  }
  expect(harness.output.dataset.lives).toBe("2");
  harness.advance(levelDurationMs * 2 + 2000);
  for (let frame = 1; frame <= 70; frame += 1) {
    harness.advance(levelDurationMs * 2 + 2000 + frame * 16);
  }
  expect(harness.output.dataset.lives).toBe("1");
  harness.advance(levelDurationMs * 3 + 4000);
  for (let frame = 1; frame <= 70; frame += 1) {
    harness.advance(levelDurationMs * 3 + 4000 + frame * 16);
  }

  expect(harness.output.dataset.status).toBe("game-over");
  expect(harness.elements.get("#overlay-title")?.textContent).toBe("Gay over");
  expect(harness.elements.get("#restart")?.hidden).toBe(false);
  expect(harness.elements.get("#restart")?.textContent).toBe("Ещё попытка!");
  expect(harness.elements.get("#catalog")?.hidden).toBe(false);
  fire(harness.window, "keydown", { code: "Escape" });
  expect(harness.output.dataset.status).toBe("game-over");
  const restart = harness.elements.get("#restart")!;
  fire(restart, "pointerup", { button: 1 });
  expect(harness.output.dataset.status).toBe("game-over");
  fire(restart, "pointerup", { button: 0 });
  expect(harness.output.dataset.status).toBe("playing");
  expect(harness.output.dataset.lives).toBe("3");
  harness.elements.get("#level-time")!.textContent = "pointer activation";
  fire(restart, "click");
  expect(harness.elements.get("#level-time")?.textContent).toBe(
    "pointer activation",
  );
});

test("restarts a failed encore in the same result series", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const resultModulePath = "../../client/games/ilsur-platformer/results.js";
  const send = vi.fn<(key: string, body: object) => Promise<boolean>>(
    async () => true,
  );
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    const failedEncore = actual.createGameState(2);
    failedEncore.campaign.status = "game-over";
    let firstState = true;
    return {
      ...actual,
      createGameState: (encoreLevel = 0) => {
        if (firstState) {
          firstState = false;
          return failedEncore;
        }
        return actual.createGameState(encoreLevel);
      },
    };
  });
  vi.doMock(resultModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/results.js")
      >();
    return { ...actual, sendCampaignRound: send };
  });

  const harness = await mount();
  harness.advance(0);
  const originalKey = send.mock.calls[0]?.[0];
  fire(harness.elements.get("#restart")!, "click");

  expect(harness.output.dataset.status).toBe("playing");
  expect(harness.output.dataset.encore).toBe("2");
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send.mock.calls[1]).toEqual([originalKey, { encoreLevel: 2 }]);
});

test("restarts a completed campaign as a harder encore", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const gameModule = await import(gameModulePath);
  const completedGame = gameModule.createGameState();
  completedGame.campaign.levelIndex = LEVELS.length - 1;
  completedGame.campaign.status = "complete";
  completedGame.player.x =
    LEVELS.at(-1)!.worldWidth - completedGame.player.width;
  completedGame.movingPlatforms = [
    {
      id: "test-boat",
      x: completedGame.player.x - 10,
      fromX: completedGame.player.x - 10,
      toX: completedGame.player.x - 10,
      y: completedGame.player.y + completedGame.player.height,
      width: 80,
      speed: 0,
      direction: 1,
    },
  ];
  completedGame.enemies = LEVELS.at(-1)!.enemies.map((enemy) => ({
    ...enemy,
    direction: -1,
    homeX: enemy.x,
  }));
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return {
      ...actual,
      createGameState: (encoreLevel = 0) =>
        encoreLevel === 0 ? completedGame : actual.createGameState(encoreLevel),
    };
  });
  const harness = await mount();
  harness.advance(0);

  expect(harness.output.dataset.status).toBe("complete");
  expect(harness.output.dataset.nextPitX).toBe("");
  expect(harness.output.dataset.nextPitWidth).toBe("");
  expect(harness.output.dataset.nextEnemyX).toBe("");
  expect(harness.output.dataset.nextEnemyId).toBe("");
  expect(harness.output.dataset.onBoat).toBe("true");
  expect(harness.elements.get("#restart")?.textContent).toBe(
    "На бис: сложнее!",
  );
  fire(harness.elements.get("#restart")!, "click");

  expect(harness.output.dataset.status).toBe("playing");
  expect(harness.output.dataset.encore).toBe("1");
  expect(harness.output.dataset.time).toBe("400");
});

test("does not restart an encore after its timer reaches the minimum", async () => {
  const gameModulePath = "../../client/games/ilsur-platformer/game.js";
  const gameModule = await import(gameModulePath);
  const completedGame = gameModule.createGameState(24);
  completedGame.campaign.levelIndex = LEVELS.length - 1;
  completedGame.campaign.status = "complete";
  vi.doMock(gameModulePath, async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../client/games/ilsur-platformer/game.js")
      >();
    return { ...actual, createGameState: () => completedGame };
  });

  const harness = await mount();
  harness.advance(0);
  fire(harness.elements.get("#restart")!, "click");

  expect(harness.output.dataset.status).toBe("complete");
  expect(harness.output.dataset.encore).toBe("24");
});

test("recovers missing pointer releases without interrupting other touches or keys", async () => {
  const { buttons, window } = await mount();
  const [left, right, jump] = buttons as [Button, Button, Button];
  const touch = (pointerId: number) => ({
    pointerId,
    pointerType: "touch",
    button: 0,
  });
  fire(window, "keydown", { code: "Space" });
  fire(left, "pointerdown", touch(7));
  fire(right, "pointerdown", touch(8));
  fire(window, "touchend", { touches: [{ target: right }] });
  expect(left.getAttribute("aria-pressed")).toBe("false");
  expect(right.getAttribute("aria-pressed")).toBe("true");
  fire(window, "touchcancel", { touches: [] });
  expect(right.getAttribute("aria-pressed")).toBe("false");
  expect(jump.getAttribute("aria-pressed")).toBe("true");
  for (const button of buttons) {
    expect(fire(button, "touchstart").defaultPrevented).toBe(true);
  }
});

test("handles pointer controls, cancellation, blur, and hidden documents", async () => {
  const harness = await mount();
  fire(harness.window, "pointerdown");
  const contextMenu = fire(harness.prototype, "contextmenu");
  expect(contextMenu.defaultPrevented).toBe(true);
  const left = harness.buttons[0]!;
  const right = harness.buttons[1]!;
  expect(
    fire(left, "pointerdown", { button: 2, pointerId: 1 }).defaultPrevented,
  ).toBe(false);
  expect(left.getAttribute("aria-pressed")).toBe("false");

  fire(left, "pointerdown", { button: 0, pointerId: 1 });
  expect(left.setPointerCapture).toHaveBeenCalledWith(1);
  expect(left.getAttribute("aria-pressed")).toBe("true");
  fire(harness.window, "keydown", { code: "ArrowLeft" });
  fire(left, "pointercancel", { pointerId: 1 });
  expect(left.getAttribute("aria-pressed")).toBe("true");
  fire(harness.window, "keyup", { code: "ArrowLeft" });
  expect(left.getAttribute("aria-pressed")).toBe("false");

  fire(right, "pointerdown", {
    button: 0,
    pointerId: 2,
    pointerType: "touch",
  });
  fire(harness.window, "pointerup", { pointerId: 2 });
  expect(right.getAttribute("aria-pressed")).toBe("false");
  fire(harness.window, "pointerup", { pointerId: 2 });
  fire(right, "pointerdown", { button: 0, pointerId: 3 });
  fire(right, "lostpointercapture", { pointerId: 3 });
  expect(right.getAttribute("aria-pressed")).toBe("false");

  fire(left, "pointerdown", { button: 0, pointerId: 4 });
  fire(harness.window, "blur");
  expect(left.getAttribute("aria-pressed")).toBe("false");
  fire(right, "pointerdown", { button: 0, pointerId: 5 });
  fire(harness.document, "visibilitychange");
  expect(right.getAttribute("aria-pressed")).toBe("true");
  harness.document.hidden = true;
  fire(harness.document, "visibilitychange");
  expect(right.getAttribute("aria-pressed")).toBe("false");
  expect(harness.output.dataset.status).toBe("paused");

  fire(left, "pointerdown", { button: 0, pointerId: 6 });
  fire(harness.window, "pagehide");
  expect(left.getAttribute("aria-pressed")).toBe("false");
});

test("applies the touch speed scale only while a touch pointer is held", async () => {
  const harness = await mount();
  const right = harness.buttons[1]!;
  fire(right, "pointerdown", {
    button: 0,
    pointerId: 9,
    pointerType: "touch",
  });
  expect(right.getAttribute("aria-pressed")).toBe("true");
  harness.advance(16);
  expect(harness.output.dataset.playerVelocityX).toBe("146");
  fire(harness.window, "pointerup", { pointerId: 9, pointerType: "touch" });
  expect(right.getAttribute("aria-pressed")).toBe("false");
});

test("reports when the Canvas, drawing context, or game status is missing", async () => {
  await expect(mount({ canvas: null })).rejects.toThrow(
    "Не удалось подготовить Canvas третьей игры",
  );
  await expect(mount({ output: null })).rejects.toThrow(
    "Не удалось подготовить Canvas третьей игры",
  );
  await expect(mount({ prototype: null })).rejects.toThrow(
    "Не удалось подготовить Canvas третьей игры",
  );

  const canvas = new Canvas();
  canvas.getContext = () => null as unknown as CanvasRenderingContext2D;
  await expect(mount({ canvas })).rejects.toThrow(
    "Не удалось подготовить Canvas третьей игры",
  );
});
