import { expect, test, vi } from "vitest";
import {
  FLAGPOLE_HEIGHT,
  VIEW_HEIGHT,
  createGameState,
} from "../../client/games/ilsur-platformer/game.js";
import {
  LEVELS,
  levelGoalLayout,
} from "../../client/games/ilsur-platformer/campaign.js";
import {
  canvasCameraY,
  drawPlatformerScene,
  drawPitLiquids,
  PIT_LIQUID_SURFACE_OFFSET,
  drawBossRestBreath,
  drawAtlasCell,
  drawTerrainTile,
  isSafeGroundForDecoration,
  mobileCanvasCameraY,
  polygon,
  preloadSceneArtwork,
  resetSceneArtworkCache,
} from "../../client/games/ilsur-platformer/scene.js";
import type {
  DefeatedEnemy,
  Enemy,
} from "../../client/games/ilsur-platformer/game.js";

function runtimeEnemy(
  enemy: (typeof LEVELS)[number]["enemies"][number],
): Enemy {
  return {
    ...enemy,
    direction: -1,
    homeX: enemy.x,
    homeY: enemy.y,
    age: 0,
    velocityY: 0,
    grounded: true,
    attackCooldown: enemy.kind === "boss" ? 1.2 : 1.5,
    windupSeconds: 0,
    vulnerableSeconds: 0,
    damagedDuringRecovery: false,
    flashSeconds: 0,
    visible: true,
    maxHealth: enemy.health,
    bossAttackCount: 0,
    bossAttackMode: "none",
    attackTargetX: enemy.x,
    attackTargetY: enemy.y,
    attackStartX: enemy.x,
    slamImpactSeconds: 0,
    specialAttackSeconds: 0,
    attackHit: false,
    introPlayed: true,
  };
}

function makeContext() {
  return {
    clearRect: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    clip: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    fillStyle: "",
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    drawImage: vi.fn(),
    measureText: () => ({
      actualBoundingBoxAscent: 14,
      actualBoundingBoxDescent: 2,
    }),
    fillText: vi.fn(),
    restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

test("draws a pulsing breath puff while a boss recovers", () => {
  const context = makeContext();
  const boss = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.x = 200;
  boss.y = 160;
  boss.age = 0.2;

  drawBossRestBreath(context, boss, boss.width, boss.height, false);
  const firstPuff = vi.mocked(context.ellipse).mock.calls[0];
  boss.age = 0.7;
  drawBossRestBreath(context, boss, boss.width, boss.height, false);
  const secondPuff = vi.mocked(context.ellipse).mock.calls[3];
  drawBossRestBreath(context, boss, boss.width, boss.height, true);

  expect(context.ellipse).toHaveBeenCalledTimes(9);
  expect(firstPuff).toBeDefined();
  expect(secondPuff).toBeDefined();
  expect(secondPuff?.[0]).not.toBe(firstPuff?.[0]);
  expect(context.fill).toHaveBeenCalledTimes(3);
});

test("keeps the full canvas width and anchors mobile play near the floor", () => {
  expect(mobileCanvasCameraY(844, 308, 960, 540, 450)).toBeCloseTo(20, 0);
  expect(mobileCanvasCameraY(844, 308, 960, 540, 450, 110, 166)).toBeCloseTo(
    -56.4,
    1,
  );
  expect(mobileCanvasCameraY(844, 308, 960, 540, 450, 480, 536)).toBeCloseTo(
    106,
    0,
  );
  expect(mobileCanvasCameraY(1280, 720, 960, 540, 450)).toBeUndefined();
  expect(mobileCanvasCameraY(0, 308, 960, 540, 450)).toBeUndefined();
  expect(
    canvasCameraY(844, 308, 960, 540, 450, 394, 450, 9, false),
  ).toBeCloseTo(20, 0);
  expect(canvasCameraY(1280, 720, 960, 540, 450, 394, 450, 9, false)).toBe(0);
  expect(canvasCameraY(844, 308, 960, 540, 450, 244, 300, 9, true)).toBe(9);
});

test("keeps the entire secret room player visible from the floor through the highest jump", () => {
  expect(canvasCameraY(0, 0, 960, 540, 720, 300, 388, 260, true)).toBe(260);
  for (const { secretRoom: room } of LEVELS) {
    if (!room) continue;
    const highest = Math.min(...room.platforms.map((p) => p.y));
    for (const [w, h] of [
      [1280, 720],
      [1280, 580],
      [844, 308],
      [740, 260],
    ] as const) {
      const visible = Math.min(540, (960 * h) / w);
      const crop = (540 - visible) * 0.6;
      for (const feet of [room.floorY, highest, highest - 114, highest - 228]) {
        for (const height of [56, 88]) {
          const top = feet - height;
          const camera = canvasCameraY(
            w,
            h,
            960,
            540,
            room.floorY,
            top,
            feet,
            260,
            true,
          );
          expect(top - 12 - camera - crop).toBeGreaterThanOrEqual(12);
          expect(feet - camera - crop).toBeLessThanOrEqual(visible - 12);
        }
      }
    }
  }
});

test("draws the world, platforms, player, and projectiles in the camera view", () => {
  const context = makeContext();
  const state = createGameState();
  state.cameraX = 140;
  state.projectiles.push({ x: 220, y: 420, velocityX: 560, velocityY: 160 });
  state.airBubbles.push({
    x: 220,
    y: 420,
    size: 6,
    remainingSeconds: 1,
  });
  drawPlatformerScene(context, 960, 540, state);

  expect(context.clearRect).toHaveBeenCalledWith(0, 0, 960, 540);
  expect(context.translate).toHaveBeenCalledWith(0, 0);
  expect(context.translate).toHaveBeenCalledWith(-140, 0);
  expect(context.scale).toHaveBeenCalledWith(1, 1);
  expect(context.fillRect).toHaveBeenCalledWith(0, 450, 1700, 90);
  expect(context.fillRect).toHaveBeenCalledWith(213, 416, 14, 8);
  expect(context.fillRect).toHaveBeenCalledWith(217, 420, 6, 6);
  expect(context.restore).toHaveBeenCalledTimes(
    vi.mocked(context.save).mock.calls.length,
  );
});

test("draws every themed enemy, its ceiling and slam cues, and new projectiles", () => {
  class ReadyImage {
    complete = true;
    naturalWidth = 320;
    naturalHeight = 240;
    src = "";
  }
  vi.stubGlobal("Image", ReadyImage);
  try {
    resetSceneArtworkCache();
    const context = makeContext();
    const state = createGameState(0, { levelIndex: 1, checkpointIndex: 0 });
    state.reducedMotion = false;
    const themed = [
      "rat",
      "golem",
      "snowball",
      "cannon",
      "spider",
      "bat",
      "dragon",
    ] as const;
    state.enemies = themed.map((kind, index) => {
      const spawn = LEVELS.flatMap((level) => level.enemies).find(
        (enemy) => enemy.kind === kind,
      );
      if (!spawn) throw new Error(`Missing ${kind} test spawn`);
      const enemy = runtimeEnemy(spawn);
      enemy.x = 80 + index * 100;
      enemy.y = kind === "spider" || kind === "bat" ? 120 : 350 - enemy.height;
      enemy.homeY = enemy.y;
      enemy.direction = index % 2 === 0 ? -1 : 1;
      if (kind === "golem") {
        enemy.windupSeconds = 0.2;
        enemy.specialAttackSeconds = 0.2;
      }
      if (kind === "snowball" || kind === "dragon") enemy.flashSeconds = 0.1;
      return enemy;
    });
    state.enemyProjectiles = [
      { kind: "stalactite", x: 500, y: 160, velocityX: 0, velocityY: 40 },
      { kind: "cannonball", x: 540, y: 180, velocityX: -120, velocityY: 0 },
    ];

    drawPlatformerScene(context, 960, 540, state);

    expect(context.drawImage).toHaveBeenCalled();
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.any(ReadyImage),
      38,
      18,
      82,
      190,
      488,
      133,
      24,
      54,
    );
    expect(context.ellipse).toHaveBeenCalled();
    expect(context.stroke).toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("fills each wide route pit with a moving liquid just below the ground", () => {
  for (const [levelIndex, pitX] of [
    [0, 10100],
    [1, 7550],
    [3, 5850],
    [5, 10600],
  ] as const) {
    const level = LEVELS[levelIndex]!;
    const pit = level.pits.find((item) => item.x === pitX)!;
    const surfaceY = level.groundY + PIT_LIQUID_SURFACE_OFFSET;
    const cameraY = 24;
    const drawAt = (worldTime: number, reducedMotion: boolean) => {
      const context = makeContext();
      drawPitLiquids(
        context,
        level,
        pit.x - 80,
        cameraY,
        worldTime,
        reducedMotion,
      );
      return context;
    };

    const firstFrame = drawAt(0.25, false);
    const secondFrame = drawAt(2.1, false);
    const firstWaves = vi
      .mocked(firstFrame.fillRect)
      .mock.calls.filter(
        ([x, y, width, height]) =>
          x >= pit.x &&
          y >= surfaceY - 2 &&
          y <= surfaceY + 2 &&
          width <= 72 &&
          height === 3,
      );
    const secondWaves = vi
      .mocked(secondFrame.fillRect)
      .mock.calls.filter(
        ([x, y, width, height]) =>
          x >= pit.x &&
          y >= surfaceY - 2 &&
          y <= surfaceY + 2 &&
          width <= 72 &&
          height === 3,
      );

    expect(firstFrame.fillRect).toHaveBeenCalledWith(
      pit.x,
      surfaceY - 2,
      pit.width,
      VIEW_HEIGHT + cameraY - surfaceY + 2,
    );
    expect(firstWaves.length).toBeGreaterThan(0);
    expect(secondWaves).not.toEqual(firstWaves);
    expect(firstFrame.ellipse).toHaveBeenCalledTimes(
      level.palette === "dungeon" || level.palette === "boss" ? 4 : 0,
    );
    expect(firstFrame.lineTo).toHaveBeenCalledTimes(
      level.palette === "mountains" ? 6 : 0,
    );

    const reducedFirst = drawAt(0.25, true);
    const reducedSecond = drawAt(2.1, true);
    expect(reducedSecond.fillRect).toHaveBeenCalledWith(
      pit.x,
      surfaceY - 2,
      pit.width,
      VIEW_HEIGHT + cameraY - surfaceY + 2,
    );
    expect(vi.mocked(reducedSecond.fillRect).mock.calls).toEqual(
      vi.mocked(reducedFirst.fillRect).mock.calls,
    );

    if (levelIndex === 0) {
      const edgeContext = makeContext();
      drawPitLiquids(edgeContext, level, pit.x + 58, cameraY, 0, true);
      expect(edgeContext.fillRect).not.toHaveBeenCalledWith(
        pit.x + 572,
        surfaceY + 16,
        24,
        2,
      );
      expect(vi.mocked(edgeContext.fillRect).mock.calls).toEqual(
        expect.arrayContaining([
          expect.arrayContaining([pit.x + 52, expect.any(Number), 69, 3]),
        ]),
      );
    }
  }

  const unsupportedContext = makeContext();
  drawPitLiquids(unsupportedContext, LEVELS[2]!, 0, 0, 1, false);
  expect(unsupportedContext.fillRect).not.toHaveBeenCalled();
});

test("draws cloud-shaped fallbacks and skips clouds outside the camera", () => {
  vi.stubGlobal("Image", undefined);
  try {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 4;
    state.cameraX = 1000;
    state.disruptedCloudId = LEVELS[4]!.bounceClouds[0]!.id;
    state.stormClouds = [
      {
        id: "storm-cloud-visible",
        x: 1200,
        y: 300,
        width: 164,
        height: 30,
        pulsePhase: 0,
        remainingSeconds: 4,
      },
      {
        id: "storm-cloud-offscreen",
        x: 3000,
        y: 300,
        width: 164,
        height: 30,
        pulsePhase: 0,
        remainingSeconds: 4,
      },
    ];
    const gust = runtimeEnemy(
      LEVELS[4]!.enemies.find((enemy) => enemy.kind === "gust")!,
    );
    gust.flashSeconds = 0.1;
    const cloudRay = runtimeEnemy(
      LEVELS[4]!.enemies.find((enemy) => enemy.kind === "cloud-ray")!,
    );
    const stormOrb = runtimeEnemy(
      LEVELS[4]!.enemies.find((enemy) => enemy.kind === "storm-orb")!,
    );
    cloudRay.direction = 1;
    stormOrb.direction = 1;
    state.enemies = [gust, cloudRay, stormOrb];
    state.enemyProjectiles = [
      { x: 1300, y: 300, velocityX: -440, velocityY: 0, kind: "electric" },
    ];

    drawPlatformerScene(context, 960, 540, state);

    expect(context.fillRect).toHaveBeenCalledWith(1200, 318, 66, 12);
    expect(context.fillRect).not.toHaveBeenCalledWith(3000, 318, 66, 12);
    for (const enemy of state.enemies) {
      expect(context.translate).toHaveBeenCalledWith(
        enemy.x * 2 + enemy.width,
        0,
      );
    }
    expect(
      vi
        .mocked(context.scale)
        .mock.calls.filter(([x, y]) => x === -1 && y === 1),
    ).toHaveLength(state.enemies.length + 1);

    state.reducedMotion = true;
    drawPlatformerScene(makeContext(), 960, 540, state);

    state.cameraX = LEVELS[4]!.worldWidth - 960;
    const arenaContext = makeContext();
    drawPlatformerScene(arenaContext, 960, 540, state);
    const arenaCloud = LEVELS[4]!.bounceClouds.find(
      (cloud) => cloud.id === "sky-boss-arena-cloud",
    )!;
    expect(arenaContext.fillRect).toHaveBeenCalledWith(
      arenaCloud.x,
      486,
      132,
      24,
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("tiles the cloud fallback across platforms wider than one cloud", async () => {
  vi.resetModules();
  vi.stubGlobal("Image", undefined);
  const [{ drawPlatformerScene: drawScene }, { LEVELS: sceneLevels }] =
    await Promise.all([
      import("../../client/games/ilsur-platformer/scene.js"),
      import("../../client/games/ilsur-platformer/campaign.js"),
    ]);
  const cloud = sceneLevels[4]!.bounceClouds[0]!;
  const original = { x: cloud.x, width: cloud.width, height: cloud.height };

  try {
    cloud.x = 1200;
    cloud.width = 300;
    cloud.height = 30;
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 4;
    state.cameraX = 1000;
    state.reducedMotion = true;

    drawScene(context, 960, 540, state);

    expect(context.fillRect).toHaveBeenCalledWith(1200, 412, 66, 12);
    expect(context.fillRect).toHaveBeenCalledWith(1259, 412, 66, 12);
  } finally {
    cloud.x = original.x;
    cloud.width = original.width;
    cloud.height = original.height;
    vi.unstubAllGlobals();
  }
});

test("removes rectangular placeholder flecks from the sky background", () => {
  vi.stubGlobal("Image", undefined);
  try {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 4;
    state.reducedMotion = true;
    drawPlatformerScene(context, 960, 540, state);

    for (const [x, y, width, height] of [
      [172, 130, 22, 5],
      [188, 124, 12, 4],
      [476, 226, 34, 7],
      [496, 218, 18, 6],
      [370, 432, 34, 10],
      [377, 426, 20, 8],
      [365, 423, 18, 10],
    ]) {
      expect(context.fillRect).not.toHaveBeenCalledWith(x, y, width, height);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("uses the full cell for an atlas sprite without trim bounds", () => {
  class FakeImage {
    static instances: FakeImage[] = [];
    complete = true;
    naturalWidth = 768;
    naturalHeight = 512;
    set src(_value: string) {}
  }
  vi.stubGlobal("Image", FakeImage);

  try {
    const context = makeContext();
    expect(drawAtlasCell(context, "castles", 2, 1, 3, 2, 10, 20, 30, 40)).toBe(
      true,
    );
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.any(FakeImage),
      512,
      256,
      256,
      256,
      10,
      20,
      30,
      40,
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("ignores polygons that cannot enclose an area", () => {
  const context = makeContext();

  polygon(context, [], "#fff");
  polygon(
    context,
    [
      [0, 0],
      [1, 1],
    ],
    "#fff",
  );

  expect(context.beginPath).not.toHaveBeenCalled();
  expect(context.fill).not.toHaveBeenCalled();
});

test("skips terrain facets on narrow leftover tiles", () => {
  const context = makeContext();

  drawTerrainTile(context, 0, 0, 5, 4, "meadow", 0);

  expect(context.beginPath).not.toHaveBeenCalled();
  expect(context.fill).not.toHaveBeenCalled();
});

test("clips procedural pipe flowers and renders fallback pickups while the banana loads", () => {
  class PendingImage {
    complete = false;
    naturalWidth = 0;
    naturalHeight = 0;
    set src(_value: string) {}
  }
  resetSceneArtworkCache();
  vi.stubGlobal("Image", PendingImage);

  try {
    const flower = runtimeEnemy(
      LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
    );
    const flowerPipe = LEVELS[0]!.pipes.find(
      (pipe) => pipe.id === flower.id.replace(/-flower$/, ""),
    )!;
    flower.x = flowerPipe.x;
    const flowerContext = makeContext();
    const flowerState = createGameState();
    flowerState.campaign.levelIndex = 0;
    flowerState.cameraX = flowerPipe.x - 300;
    flowerState.enemies = [flower];
    flowerState.reducedMotion = true;
    drawPlatformerScene(flowerContext, 960, 540, flowerState);

    expect(flowerContext.clip).toHaveBeenCalled();
    expect(flowerContext.fillRect).toHaveBeenCalledWith(
      flower.x + 16,
      flower.y + 18,
      10,
      24,
    );
    flowerState.reducedMotion = false;
    drawPlatformerScene(flowerContext, 960, 540, flowerState);
    flower.id = "free-standing-flower";
    flower.x = 400;
    flowerState.cameraX = 0;
    drawPlatformerScene(flowerContext, 960, 540, flowerState);

    const roomContext = makeContext();
    const roomState = createGameState();
    roomState.inSecretRoom = true;
    roomState.pipeSecretRoom = {
      phase: "playing",
      phaseSeconds: 0,
      roomWidth: 1100,
      floorY: 720,
      entryPipeX: 110,
      exitPipeX: 950,
      entryPipeWidth: 84,
      entryPipeHeight: 88,
      platforms: [],
      coins: [
        { id: "coin-even", x: 205, y: 570 },
        { id: "coin-odd", x: 250, y: 570 },
      ],
      returnX: 620,
      returnY: 394,
      returnCameraX: 0,
      exitArmed: true,
    };
    drawPlatformerScene(roomContext, 960, 540, roomState);
    expect(roomContext.ellipse).toHaveBeenCalledWith(
      217,
      582,
      9,
      12,
      0,
      0,
      Math.PI * 2,
    );
    expect(roomContext.ellipse).toHaveBeenCalledWith(
      262,
      582,
      9,
      12,
      0,
      0,
      Math.PI * 2,
    );
  } finally {
    resetSceneArtworkCache();
    vi.unstubAllGlobals();
  }
});

test("uses procedural scenery until image assets finish loading", async () => {
  vi.resetModules();
  class PendingImage {
    complete = false;
    naturalWidth = 0;
    naturalHeight = 0;
    set src(_value: string) {}
  }
  vi.stubGlobal("Image", PendingImage);

  try {
    const { drawPlatformerScene: drawPendingScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    const pipeFlower = runtimeEnemy(
      LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
    );
    const flowerPipe = LEVELS[0]!.pipes.find(
      (pipe) => pipe.id === pipeFlower.id.replace(/-flower$/, ""),
    )!;
    pipeFlower.x = flowerPipe.x;
    state.enemies = [pipeFlower];
    state.reducedMotion = true;
    state.cameraX = flowerPipe.x - 300;

    drawPendingScene(context, 960, 540, state);
    expect(context.drawImage).not.toHaveBeenCalled();
    expect(context.ellipse).toHaveBeenCalled();
    expect(context.clip).toHaveBeenCalled();
    expect(context.fillRect).toHaveBeenCalledWith(
      flowerPipe.x + 16,
      pipeFlower.y + 18,
      10,
      24,
    );
    state.cameraX = 0;

    state.inSecretRoom = true;
    state.pipeSecretRoom = {
      phase: "playing",
      phaseSeconds: 0,
      roomWidth: 1100,
      floorY: 720,
      entryPipeX: 110,
      exitPipeX: 950,
      entryPipeWidth: 84,
      entryPipeHeight: 88,
      platforms: [],
      coins: [{ id: "coin-fallback", x: 205, y: 570 }],
      returnX: 620,
      returnY: 394,
      returnCameraX: 0,
      exitArmed: true,
    };
    drawPendingScene(context, 960, 540, state);
    expect(context.ellipse).toHaveBeenCalledWith(
      217,
      582,
      9,
      12,
      0,
      0,
      Math.PI * 2,
    );

    state.reducedMotion = false;
    context.drawImage =
      undefined as unknown as CanvasRenderingContext2D["drawImage"];
    expect(() => drawPendingScene(context, 960, 540, state)).not.toThrow();

    vi.resetModules();
    class LoadedImage {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      set src(_value: string) {}
    }
    vi.stubGlobal("Image", LoadedImage);
    const { drawPlatformerScene: drawWithoutCanvasImages } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const loadedContext = makeContext();
    const loadedState = createGameState();
    loadedState.enemyProjectiles.push({
      x: 180,
      y: 300,
      velocityX: 0,
      velocityY: 0,
      kind: "snow",
    });
    loadedState.enemyProjectiles.push(
      { x: 280, y: 260, velocityX: 440, velocityY: 0, kind: "electric" },
      { x: 380, y: 260, velocityX: -440, velocityY: 0, kind: "electric" },
    );
    expect(() =>
      drawWithoutCanvasImages(loadedContext, 960, 540, loadedState),
    ).not.toThrow();
    expect(loadedContext.drawImage).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("draws approved standalone sprites at their natural aspect ratio", async () => {
  vi.resetModules();
  const images: Array<{
    complete: boolean;
    naturalWidth: number;
    naturalHeight: number;
    src: string;
  }> = [];
  const imageSizes: Record<string, [number, number]> = {
    "pipe-flower.webp": [776, 1212],
    "castle-meadow.webp": [196, 205],
  };
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      private source = "";

      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
        const fileName = value.split("/").at(-1) ?? "";
        [this.naturalWidth, this.naturalHeight] = imageSizes[fileName] ?? [
          128, 128,
        ];
      }

      constructor() {
        images.push(this);
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    state.reducedMotion = true;
    state.enemies = [
      ...new Map(
        LEVELS.flatMap((level) => level.enemies).map((enemy) => [
          enemy.kind,
          enemy,
        ]),
      ).values(),
    ].map((enemy, index) => {
      const result = runtimeEnemy(enemy);
      result.x = 80 + index * 75;
      result.y = 350;
      return result;
    });
    state.projectiles.push({ x: 200, y: 300, velocityX: 80, velocityY: 0 });
    state.enemyProjectiles.push(
      { x: 220, y: 300, velocityX: 0, velocityY: 0, kind: "fire" },
      { x: 240, y: 300, velocityX: 0, velocityY: 0, kind: "bubble" },
    );
    state.coinPickups = [{ id: "asset-coin", x: 500, y: 300 }];
    state.airBubbles.push({
      x: 280,
      y: 300,
      size: 12,
      remainingSeconds: 1,
    });
    state.movingPlatforms = [
      {
        id: "asset-boat",
        x: 300,
        fromX: 300,
        toX: 380,
        y: 428,
        width: 90,
        speed: 76,
        direction: 1,
      },
    ];
    state.particles.push({
      x: 360,
      y: 300,
      velocityX: 1,
      velocityY: -1,
      remainingSeconds: 1,
    });
    state.inSecretRoom = true;
    state.pipeSecretRoom = {
      phase: "playing",
      phaseSeconds: 0,
      roomWidth: 1100,
      floorY: 720,
      entryPipeX: 110,
      exitPipeX: 950,
      entryPipeWidth: 84,
      entryPipeHeight: 88,
      platforms: [],
      coins: [
        { id: "coin-sprite", x: 205, y: 570 },
        { id: "coin-alt-sprite", x: 250, y: 570 },
      ],
      returnX: 620,
      returnY: 394,
      returnCameraX: 0,
      exitArmed: true,
    };
    drawScene(context, 960, 540, state);
    expect(
      vi
        .mocked(context.drawImage)
        .mock.calls.some(([source]) =>
          String((source as { src?: string }).src).includes("banana.webp"),
        ),
    ).toBe(true);
    expect(context.rotate).toHaveBeenCalledWith(Math.PI);
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.objectContaining({ src: expect.stringContaining("banana.webp") }),
      -13,
      -13,
      26,
      26,
    );
    state.inSecretRoom = false;
    state.pipeSecretRoom = null;

    for (let frame = 0; frame < 4; frame += 1) {
      state.elapsedSeconds = frame / 8;
      state.reducedMotion = frame === 3;
      drawScene(context, 960, 540, state);
      expect(context.translate).toHaveBeenCalledWith(
        510,
        312 + (frame === 3 ? 0 : Math.sin(frame / 2 + 9) * 2),
      );
    }
    for (const [levelIndex] of LEVELS.entries()) {
      state.campaign.levelIndex = levelIndex;
      drawScene(context, 960, 540, state);
    }
    const bossPoseCases = [
      [0, "meadow", "charge"],
      [1, "dungeon", "fire"],
      [2, "water", "electric"],
      [3, "mountains", "snow"],
      [4, "final", "lightning"],
    ] as const;
    for (const [levelIndex, type, mode] of bossPoseCases) {
      state.campaign.levelIndex = levelIndex;
      const boss = runtimeEnemy(
        LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
      );
      boss.bossType = type;
      boss.bossAttackMode = mode;
      boss.specialAttackSeconds = 0.4;
      state.enemies = [boss];
      drawScene(context, 960, 540, state);
      if (type === "dungeon") {
        boss.bossAttackMode = "dive";
        drawScene(context, 960, 540, state);
        boss.specialAttackSeconds = 0;
        boss.windupSeconds = 0.5;
        drawScene(context, 960, 540, state);
      }
      if (type === "final") {
        boss.bossAttackMode = "fire";
        drawScene(context, 960, 540, state);
        boss.bossAttackMode = "jump";
        drawScene(context, 960, 540, state);
      }
      boss.specialAttackSeconds = 0;
      boss.flashSeconds = 0.2;
      drawScene(context, 960, 540, state);
      boss.flashSeconds = 0;
      boss.vulnerableSeconds = 1;
      boss.age += 0.2;
      drawScene(context, 960, 540, state);
      boss.vulnerableSeconds = 0;
      state.enemies = [];
      state.defeatedEnemies = [
        {
          ...boss,
          defeatTimeRemaining: 0.24,
          defeatVelocityX: 0,
          defeatVelocityY: 0,
        } as DefeatedEnemy,
      ];
      drawScene(context, 960, 540, state);
    }

    const urls = images.map(({ src }) => src);
    expect(urls.some((src) => src.includes("enemies/final-boss"))).toBe(false);
    for (const asset of [
      "round-stomper.webp",
      "thrower.webp",
      "flyer.webp",
      "burrower.webp",
      "armored-beetle.webp",
      "fish.webp",
      "jellyfish.webp",
      "pipe-flower.webp",
      "bosses/final.webp",
      "boat.webp",
      "brick.webp",
      "bubble.webp",
      "banana.webp",
      "cracked-brick.webp",
      "fire-flower.webp",
      "fireball.webp",
      "firebar.webp",
      "mushroom.webp",
      "stone.webp",
      "cavern.webp",
      "fortress.webp",
      "ice.webp",
      "meadow.webp",
      "water.webp",
      "environment/biomes/meadow-flowers.webp",
      "environment/biomes/water-seaweed-a.webp",
      "environment/biomes/water-seaweed-b.webp",
      "environment/biomes/water-shells.webp",
      "environment/biomes/snow-tree-a.webp",
      "environment/biomes/snow-tree-b.webp",
      "environment/biomes/snow-mountain-a.webp",
      "environment/biomes/snow-mountain-b.webp",
      "environment/biomes/boss-web.webp",
      "environment/biomes/boss-skull.webp",
      "environment/biomes/boss-brazier.webp",
      "meadow-tree-a.webp",
      "meadow-tree-b.webp",
      "poses/meadow-attack.webp",
      "poses/meadow-hurt.webp",
      "poses/meadow-defeated.webp",
      "poses/dungeon-windup.webp",
      "poses/dungeon-attack.webp",
      "poses/dungeon-dive.webp",
      "poses/dungeon-hurt.webp",
      "poses/dungeon-defeated.webp",
      "poses/water-attack.webp",
      "poses/water-hurt.webp",
      "poses/water-defeated.webp",
      "poses/mountains-attack.webp",
      "poses/mountains-hurt.webp",
      "poses/mountains-defeated.webp",
      "poses/final-attack-lightning.webp",
      "poses/final-attack-fire.webp",
      "poses/final-hurt.webp",
      "poses/final-defeated.webp",
    ]) {
      expect(
        urls.some((url) => url.endsWith(asset)),
        `${asset} missing from ${urls.join(", ")}`,
      ).toBe(true);
    }

    const pipeParts = images.filter(({ src }) => src.includes("pipe-parts/"));
    expect(pipeParts).toHaveLength(9);
    const pipeDraws = vi
      .mocked(context.drawImage)
      .mock.calls.filter(([source]) => pipeParts.includes(source as never));
    expect(pipeDraws.length).toBeGreaterThan(0);
    expect(
      pipeDraws.every(
        ([, sourceX, sourceY, sourceWidth, sourceHeight, , , width, height]) =>
          sourceX === 0 &&
          sourceY === 0 &&
          width >= sourceWidth &&
          width <= sourceWidth + 1 &&
          height >= sourceHeight &&
          height <= sourceHeight + 1,
      ),
    ).toBe(true);

    const pipeFlower = images.find(({ src }) =>
      src.endsWith("pipe-flower.webp"),
    )!;
    const pipeFlowerDraw = vi
      .mocked(context.drawImage)
      .mock.calls.find(([source]) => source === pipeFlower);
    expect(pipeFlowerDraw).toHaveLength(5);
    expect(
      Number(pipeFlowerDraw?.[3]) / Number(pipeFlowerDraw?.[4]),
    ).toBeCloseTo(pipeFlower.naturalWidth / pipeFlower.naturalHeight, 5);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("fits sky collision art across the entire cloud and platform bounds", async () => {
  vi.resetModules();
  const images: Array<{
    complete: boolean;
    naturalWidth: number;
    naturalHeight: number;
    src: string;
  }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 2050;
      naturalHeight = 512;
      src = "";
      constructor() {
        images.push(this);
        Object.defineProperties(this, {
          naturalWidth: {
            get: () =>
              this.src.endsWith("sky-cloudstone-surface.webp") ? 2172 : 2050,
          },
          naturalHeight: {
            get: () =>
              this.src.endsWith("sky-cloudstone-surface.webp") ? 379 : 512,
          },
        });
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 4;
    state.reducedMotion = true;
    drawScene(context, 960, 540, state);

    const cloud = LEVELS[4]!.bounceClouds[0]!;
    const cloudImage = images.find(({ src }) =>
      src.endsWith("sky-cloud-platform.webp"),
    );
    const cloudDraw = vi
      .mocked(context.drawImage)
      .mock.calls.find(([source]) => source === cloudImage);
    expect(cloudDraw).toHaveLength(5);
    expect(cloudDraw?.[1]).toBeCloseTo(cloud.x);
    expect(cloudDraw?.[2]).toBeCloseTo(cloud.y);
    expect(cloudDraw?.[3]).toBeCloseTo(cloud.width);
    expect(cloudDraw?.[4]).toBeCloseTo(cloud.height);

    const surfaceImage = images.find(({ src }) =>
      src.endsWith("sky-cloudstone-surface.webp"),
    );
    const ground = LEVELS[4]!.platforms[0]!;
    const surfaceDraw = vi
      .mocked(context.drawImage)
      .mock.calls.find(([source]) => source === surfaceImage);
    expect(surfaceDraw).toHaveLength(5);
    expect(surfaceDraw?.[1]).toBeCloseTo(ground.x);
    expect(surfaceDraw?.[2]).toBeLessThan(ground.y);
    expect(surfaceDraw?.[3]).toBeCloseTo(ground.width);
    expect(surfaceDraw?.[4]).toBeGreaterThan(ground.height);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("draws growth mushrooms touching the ground surface", async () => {
  vi.resetModules();
  const images: Array<{
    complete: boolean;
    naturalWidth: number;
    naturalHeight: number;
    src: string;
  }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      src = "";
      constructor() {
        images.push(this);
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    state.enemies = [];
    drawScene(context, 960, 540, state);

    const pickup = LEVELS[0]!.growthPickups[0]!;
    const mushroom = images.find(({ src }) => src.endsWith("mushroom.webp"));
    const call = vi
      .mocked(context.drawImage)
      .mock.calls.find(([source]) => source === mushroom);
    expect(call).toBeDefined();
    expect(call![2] + call![4]).toBeCloseTo(pickup.y + 45);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("hides aquatic sprites clipped at the game viewport edges", async () => {
  vi.resetModules();
  const images: Array<{ src: string }> = [];
  class FakeImage {
    complete = true;
    naturalWidth = 768;
    naturalHeight = 512;
    private source = "";

    get src() {
      return this.source;
    }

    set src(value: string) {
      this.source = value;
    }

    constructor() {
      images.push(this);
    }
  }
  vi.stubGlobal("Image", FakeImage);

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 2;
    const fish = runtimeEnemy(
      LEVELS[2]!.enemies.find((enemy) => enemy.kind === "fish")!,
    );
    state.enemies = [fish];
    fish.x = state.cameraX + 960 - fish.width / 2;
    drawScene(context, 960, 540, state);
    expect(images.some(({ src }) => src.endsWith("fish.webp"))).toBe(false);

    fish.x = 400;
    const jellyfish = runtimeEnemy(
      LEVELS[2]!.enemies.find((enemy) => enemy.kind === "jellyfish")!,
    );
    jellyfish.x = 500;
    state.enemies = [fish, jellyfish];
    context.drawImage = vi.fn();
    drawScene(context, 960, 540, state);
    const fishSprite = images.find(({ src }) => src.endsWith("fish.webp"));
    const jellyfishSprite = images.find(({ src }) =>
      src.endsWith("jellyfish.webp"),
    );
    expect(fishSprite).toBeDefined();
    expect(jellyfishSprite).toBeDefined();
    expect(context.drawImage).toHaveBeenCalledWith(
      fishSprite,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
    expect(context.drawImage).toHaveBeenCalledWith(
      jellyfishSprite,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("alternates the hero's arms and legs during walking", () => {
  const context = makeContext();
  const state = createGameState();
  const { player } = state;
  player.velocityX = 100;
  player.grounded = true;
  const legPositionsAt = (worldTime: number) => {
    state.worldTime = worldTime;
    context.fillRect = vi.fn();
    drawPlatformerScene(context, 960, 540, state);
    return vi
      .mocked(context.fillRect)
      .mock.calls.filter(
        ([, y, width, height]) =>
          y === player.y + player.height - 18 && width === 11 && height === 18,
      )
      .map(([x]) => x);
  };

  const restPose = legPositionsAt(0);
  const oppositeStep = legPositionsAt(Math.PI / 28);

  expect(restPose).toEqual([player.x + 7, player.x + player.width - 18]);
  expect(oppositeStep).toEqual([player.x + 12, player.x + player.width - 23]);
});

test("keeps character limbs still when reduced motion is enabled", () => {
  const context = makeContext();
  const state = createGameState();
  state.player.velocityX = 100;
  state.player.grounded = true;
  state.reducedMotion = true;
  const legPositionsAt = (worldTime: number) => {
    state.worldTime = worldTime;
    context.fillRect = vi.fn();
    drawPlatformerScene(context, 960, 540, state);
    return vi
      .mocked(context.fillRect)
      .mock.calls.filter(
        ([, y, width, height]) =>
          y === state.player.y + state.player.height - 18 &&
          width === 11 &&
          height === 18,
      )
      .map(([x]) => x);
  };

  expect(legPositionsAt(0)).toEqual(legPositionsAt(Math.PI / 28));
});

test("animates enemy wings and freezes them for reduced motion", () => {
  const context = makeContext();
  const state = createGameState();
  const flyer = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "flyer")!,
  );
  state.enemies = [flyer];
  const wingHeightsAt = (age: number) => {
    flyer.age = age;
    context.fillRect = vi.fn();
    drawPlatformerScene(context, 960, 540, state);
    return vi
      .mocked(context.fillRect)
      .mock.calls.filter(
        ([x, , width, height]) =>
          (x === flyer.x - 8 || x === flyer.x + flyer.width - 4) &&
          width === 12 &&
          height === 9,
      )
      .map(([, y]) => y);
  };

  const wingsAtRest = wingHeightsAt(0);
  const wingsInMotion = wingHeightsAt(Math.PI / 28);
  expect(wingsAtRest).toEqual([flyer.y + 12, flyer.y + 12]);
  expect(wingsInMotion).toEqual([flyer.y + 17, flyer.y + 7]);

  state.reducedMotion = true;
  expect(wingHeightsAt(0)).toEqual(wingHeightsAt(Math.PI / 28));
});

test("renders only the large secret room with its exit pipe and collectible coins", () => {
  const context = makeContext();
  const state = createGameState();
  state.pipeSecretRoom = {
    phase: "playing",
    phaseSeconds: 0,
    roomWidth: 3000,
    floorY: 720,
    entryPipeX: 110,
    exitPipeX: 2800,
    entryPipeWidth: 84,
    entryPipeHeight: 88,
    platforms: [{ x: 400, y: 500, width: 180, height: 22 }],
    coins: [{ id: "coin-one", x: 205, y: 570 }],
    returnX: 620,
    returnY: 394,
    returnCameraX: 0,
    exitArmed: true,
  };
  state.inSecretRoom = true;

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(0, 720, 3000, 180);
  const coinWasRendered =
    vi
      .mocked(context.drawImage)
      .mock.calls.some(([source]) =>
        String((source as { src?: string }).src).includes("banana.webp"),
      ) ||
    vi
      .mocked(context.fillRect)
      .mock.calls.some(
        ([x, y]) => x >= 205 && x <= 225 && y >= 570 && y <= 600,
      );
  expect(coinWasRendered).toBe(true);
  expect(context.fillRect).toHaveBeenCalledWith(110, 632, 84, 14);
  expect(context.fillRect).toHaveBeenCalledWith(2800, 632, 84, 14);
  expect(context.fillRect).not.toHaveBeenCalledWith(120, 374, 190, 70);
  const drawCalls = vi.mocked(context.fillRect).mock.calls;
  const entryPipeShaft = drawCalls.findIndex(
    ([x, y]) => x === 114 && y === 646,
  );
  const playerHead = drawCalls.findIndex(([x, y]) => x === 85 && y === 394);
  expect(playerHead).toBeGreaterThan(entryPipeShaft);

  state.player.velocityX = 200;
  state.player.grounded = true;
  const feetAt = (seconds: number) => {
    state.elapsedSeconds = seconds;
    vi.mocked(context.fillRect).mockClear();
    drawPlatformerScene(context, 960, 540, state);
    return vi
      .mocked(context.fillRect)
      .mock.calls.filter(([, , w, h]) => w === 11 && h === 18);
  };
  expect(feetAt(0)).not.toEqual(feetAt(0.12));

  state.player.size = "large";
  state.player.height = 88;
  state.player.crouched = true;
  state.player.facing = -1;
  drawPlatformerScene(context, 960, 540, state);

  state.player.size = "fire";
  state.player.crouched = false;
  drawPlatformerScene(context, 960, 540, state);
});

test("renders themed secret-room backdrops for every biome", () => {
  for (const [levelIndex] of LEVELS.entries()) {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    state.pipeSecretRoom = {
      phase: "playing",
      phaseSeconds: 0,
      roomWidth: 1100,
      floorY: 720,
      entryPipeX: 110,
      exitPipeX: 950,
      entryPipeWidth: 84,
      entryPipeHeight: 88,
      platforms: [],
      coins: [],
      returnX: 620,
      returnY: 394,
      returnCameraX: 0,
      exitArmed: true,
    };
    drawPlatformerScene(context, 960, 540, state);

    expect(context.fillRect).toHaveBeenCalledWith(0, 720, 1100, 180);
    expect(context.fillRect).toHaveBeenCalledWith(0, 710, 1100, 3);
  }
});

test("centers a scaled viewport and draws the crouched player facing left", () => {
  const context = makeContext();
  const state = createGameState();
  state.player.crouched = true;
  state.player.facing = -1;
  drawPlatformerScene(context, 600, 400, state);

  expect(context.translate).toHaveBeenCalledWith(0, 31.25);
  expect(context.scale).toHaveBeenCalledWith(0.625, 0.625);
  expect(context.fillRect).toHaveBeenCalledWith(90, 406, 5, 5);
  expect(context.restore).toHaveBeenCalledTimes(
    vi.mocked(context.save).mock.calls.length,
  );
});

test("draws activated and pending checkpoints with a visible level exit", () => {
  const context = makeContext();
  const state = createGameState();
  state.campaign.checkpointIndex = 1;
  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(4478, 366, 5, 84);
  expect(context.fillRect).toHaveBeenCalledWith(8958, 366, 5, 84);
  const goal = levelGoalLayout(LEVELS[0]!, 0);
  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX + 3,
    expect.any(Number),
    56,
    7,
  );
  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX - 2,
    LEVELS[0]!.groundY - FLAGPOLE_HEIGHT,
    5,
    FLAGPOLE_HEIGHT,
  );
});

test("keeps cave crystals off pit edges", () => {
  class FakeImage {
    complete = true;
    naturalWidth = 80;
    naturalHeight = 80;
    src = "";
  }
  vi.stubGlobal("Image", FakeImage);
  const cave = LEVELS[1]!;
  const originalPits = [...cave.pits];
  cave.pits.push({ x: 1160, width: 72 });

  try {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 1;
    state.cameraX = 400;
    drawPlatformerScene(context, 960, 540, state);

    const crystalDraws = vi
      .mocked(context.drawImage)
      .mock.calls.filter(([sprite]) =>
        (sprite as FakeImage).src.includes("amber-crystals.webp"),
      );
    expect(crystalDraws.some(([, , , , , x]) => x === 1168)).toBe(false);
  } finally {
    cave.pits.splice(0, cave.pits.length, ...originalPits);
    vi.unstubAllGlobals();
  }
});

test("only places ground decoration on a fully supported, pit-free span", () => {
  const meadow = LEVELS[0]!;
  const sky = LEVELS[4]!;
  const originalPits = [...meadow.pits];
  try {
    expect(isSafeGroundForDecoration(meadow, 100, 40)).toBe(true);
    meadow.pits.push({ x: 110, width: 40 });
    expect(isSafeGroundForDecoration(meadow, 100, 40)).toBe(false);
    expect(isSafeGroundForDecoration(meadow, 90, 20)).toBe(true);
    expect(isSafeGroundForDecoration(meadow, 1680, 40)).toBe(false);
    expect(isSafeGroundForDecoration(sky, 365, 40)).toBe(true);
    expect(isSafeGroundForDecoration(sky, 665, 40)).toBe(false);
  } finally {
    meadow.pits.splice(0, meadow.pits.length, ...originalPits);
  }
});

test("keeps snow rocks off pit edges", () => {
  const mountains = LEVELS[3]!;
  const originalPits = [...mountains.pits];
  mountains.pits.push({ x: 380, width: 72 });

  try {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 3;
    state.cameraX = 0;
    drawPlatformerScene(context, 960, 540, state);
    expect(context.fillRect).not.toHaveBeenCalledWith(
      380,
      mountains.groundY - 14,
      36,
      14,
    );
  } finally {
    mountains.pits.splice(0, mountains.pits.length, ...originalPits);
  }
});

test("keeps a boss taunt visible in a speech bubble when the boss is offscreen", () => {
  const context = makeContext();
  const state = createGameState();
  state.enemies = [];
  state.cameraY = 90;
  state.bossIntroSeconds = 0.1;
  state.bossIntroText = "Добро пожаловать!";

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillText).toHaveBeenCalledWith(
    "Добро пожаловать!",
    480,
    262,
    expect.any(Number),
  );
  expect(context.strokeRect).toHaveBeenCalledWith(
    expect.any(Number),
    234,
    expect.any(Number),
    56,
  );
});

test("keeps the captured flag still when reduced motion is enabled", () => {
  const context = makeContext();
  const state = createGameState();
  const level = LEVELS[0]!;
  const goal = levelGoalLayout(level, 0);
  state.ending = "flag";
  state.flagHeight = 120;
  state.worldTime = 0.1;
  state.reducedMotion = true;

  drawPlatformerScene(context, 960, 540, state);

  expect(context.clip).toHaveBeenCalled();
  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX + 3,
    Math.min(level.groundY - 42, level.groundY - state.flagHeight + 16),
    56,
    7,
  );
});

test("waves the captured flag when motion is allowed", () => {
  const context = makeContext();
  const state = createGameState();
  const level = LEVELS[0]!;
  const goal = levelGoalLayout(level, 0);
  const wave = Math.sin(0.1 * 1.7 * 7) * 2;
  state.ending = "flag";
  state.flagHeight = 120;
  state.worldTime = 0.1;
  state.reducedMotion = false;

  drawPlatformerScene(context, 960, 540, state);

  const flagX = goal.flagX + 3;
  const flagY = Math.min(
    level.groundY - 42,
    level.groundY - state.flagHeight + 16,
  );
  expect(context.quadraticCurveTo).toHaveBeenCalledWith(
    flagX + 56 * 0.42,
    flagY + wave,
    flagX + 56,
    flagY + 2 + wave,
  );
});

test("removes brick clusters beyond the final flagpole across the campaign", () => {
  for (const [levelIndex, level] of LEVELS.entries()) {
    const goal = levelGoalLayout(level, levelIndex);
    const bricksBeyondFlag = level.bricks.filter(
      (brick) => brick.x + brick.width > goal.flagX,
    );
    expect(bricksBeyondFlag, level.name).toEqual([]);
  }
});

test("hides the player and hazards after entering the castle for the time tally", () => {
  const context = makeContext();
  const state = createGameState();
  state.ending = "timeBonus";
  const { player } = state;
  const enemy = runtimeEnemy(LEVELS[0]!.enemies[0]!);
  state.enemies = [enemy];
  state.projectiles.push({ x: 120, y: 300, velocityX: 0, velocityY: 0 });
  state.enemyProjectiles.push({
    x: 180,
    y: 300,
    velocityX: 0,
    velocityY: 0,
    kind: "paper",
  });

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).not.toHaveBeenCalledWith(
    player.x + 3,
    player.y + 24,
    player.width - 6,
    player.height - 24,
  );
  expect(context.fillRect).not.toHaveBeenCalledWith(
    enemy.x + 4,
    enemy.y,
    enemy.width - 8,
    22,
  );
  expect(context.fillRect).not.toHaveBeenCalledWith(113, 296, 14, 8);
  expect(context.fillRect).not.toHaveBeenCalledWith(173, 295, 14, 10);
});

test("renders the hidden room at its lower camera offset and hides broken bricks", () => {
  const context = makeContext();
  const state = createGameState();
  const brick = LEVELS[0]!.bricks[0]!;
  state.cameraY = 170;
  state.inSecretRoom = true;
  state.brokenBricks.push(brick.id);

  drawPlatformerScene(context, 960, 540, state);

  expect(context.translate).toHaveBeenNthCalledWith(2, 0, -170);
  expect(context.fillRect).not.toHaveBeenCalledWith(
    brick.x,
    brick.y,
    brick.width,
    brick.height,
  );
});

test("renders distinct terrain palettes and moving scenery at every location", () => {
  const context = makeContext();
  for (const [index, level] of LEVELS.entries()) {
    const state = createGameState();
    state.campaign.levelIndex = index;
    state.player.size = index === 1 ? "large" : index === 2 ? "fire" : "small";
    state.player.height = index === 1 || index === 2 ? 88 : 56;
    state.player.y = level.groundY - state.player.height;
    if (index === 2) {
      state.collectedFlowers.push(
        ...level.fireFlowerPickups.map(({ id }) => id),
      );
      state.collectedGrowth.push(...level.growthPickups.map(({ id }) => id));
    }
    state.enemies = level.enemies.map(runtimeEnemy);
    if (index === 1) state.worldTime = 1.6;
    state.enemyProjectiles = [
      { x: 180, y: 310, velocityX: 0, velocityY: 0, kind: "paper" },
      { x: 210, y: 310, velocityX: 0, velocityY: 0, kind: "bubble" },
      { x: 240, y: 310, velocityX: 0, velocityY: 0, kind: "fire" },
    ];
    state.particles.push({
      x: 120,
      y: 180,
      velocityX: 20,
      velocityY: -40,
      remainingSeconds: 0.5,
    });
    drawPlatformerScene(context, 960, 540, state);
  }
  expect(context.fillRect).toHaveBeenCalledWith(0, 0, 960, 540);
});

test("marks meadow boss invulnerability red and blinks while hurt", () => {
  const state = createGameState();
  const boss = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  state.enemies = [boss];
  const context = makeContext();
  const alphaValues: number[] = [];
  const filters: string[] = [];
  Object.defineProperty(context, "globalAlpha", {
    configurable: true,
    get: () => 1,
    set: (value: number) => alphaValues.push(value),
  });
  Object.defineProperty(context, "filter", {
    configurable: true,
    set: (value: string) => filters.push(value),
  });

  drawPlatformerScene(context, 960, 540, state);
  expect(filters).toContain(
    "sepia(1) saturate(8) hue-rotate(315deg) brightness(0.8)",
  );

  boss.flashSeconds = 0.55;
  drawPlatformerScene(context, 960, 540, state);
  boss.flashSeconds = 0.45;
  drawPlatformerScene(context, 960, 540, state);

  expect(alphaValues).toContain(1);
  expect(alphaValues).toContain(0.18);
});

test("draws clouds above the meadow, mountain, and water environments", () => {
  for (const [index] of LEVELS.entries()) {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = index;

    drawPlatformerScene(context, 960, 540, state);

    const hasCloud = vi
      .mocked(context.fillRect)
      .mock.calls.some(
        ([x, y, width, height]) =>
          (index === 0 &&
            x === 66 &&
            y === 85 &&
            width === 92 &&
            height === 17) ||
          (index === 2 &&
            x === 65 &&
            y === 84 &&
            width === 72 &&
            height === 13) ||
          (index === 3 &&
            x === 82 &&
            y === 79 &&
            width === 63 &&
            height === 12),
      );
    expect(hasCloud).toBe(index === 0 || index === 2 || index === 3);
  }
});

test("draws one rainbow above the middle of the meadow route", () => {
  const context = makeContext();
  const state = createGameState();
  state.cameraX = 6700;
  state.player.x = state.cameraX + 140;

  const colors: string[] = [];
  vi.mocked(context.stroke).mockImplementation(() => {
    const lastEllipse = vi.mocked(context.ellipse).mock.lastCall;
    if (lastEllipse?.[0] === 7400 && lastEllipse[1] === 450)
      colors.push(String(context.strokeStyle));
  });
  drawPlatformerScene(context, 960, 540, state);

  const rainbowArcs = vi
    .mocked(context.ellipse)
    .mock.calls.filter(([x, y]) => x === 7400 && y === 450);
  expect(colors).toEqual([
    "#e40303",
    "#ff8c00",
    "#ffed00",
    "#008026",
    "#004dff",
    "#750787",
  ]);
  expect(rainbowArcs).toHaveLength(6);
  expect(rainbowArcs.map(([, , rx, ry]) => [rx, ry])).toEqual([
    [232, 232],
    [214, 214],
    [196, 196],
    [178, 178],
    [160, 160],
    [142, 142],
  ]);
  const firebar = LEVELS[0]!.fireHazards.find((hazard) => hazard.x === 6800)!;
  expect(7400 - 242).toBeGreaterThan(firebar.x + firebar.length);

  state.campaign.levelIndex = 2;
  vi.mocked(context.ellipse).mockClear();
  drawPlatformerScene(context, 960, 540, state);
  expect(
    vi
      .mocked(context.ellipse)
      .mock.calls.some(([x, y]) => x === 7400 && y === 450),
  ).toBe(false);
});

test("anchors the meadow sun to the upper-right corner across the route", () => {
  const context = makeContext();
  const state = createGameState();

  for (const cameraX of [0, 6520, 13040]) {
    state.cameraX = cameraX;
    state.player.x = cameraX + 140;
    vi.mocked(context.arc).mockClear();
    vi.mocked(context.translate).mockClear();
    drawPlatformerScene(context, 960, 540, state);

    const sunArcs = vi
      .mocked(context.arc)
      .mock.calls.filter(([x, y]) => x === 888 && y === 160);
    expect(sunArcs.map(([, , radius]) => radius)).toEqual([42, 27, 20]);
    expect(context.translate).toHaveBeenCalledWith(cameraX, state.cameraY);
  }

  state.campaign.levelIndex = 2;
  vi.mocked(context.arc).mockClear();
  drawPlatformerScene(context, 960, 540, state);
  expect(
    vi.mocked(context.arc).mock.calls.some(([x, y]) => x === 888 && y === 160),
  ).toBe(false);
});

test("tiles the sky boss cloud without flattening its art", async () => {
  vi.resetModules();
  const images: Array<{ complete: boolean; src: string }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 2048;
      naturalHeight = 640;
      private source = "";

      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
      }

      constructor() {
        images.push(this);
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState(0, { levelIndex: 4, checkpointIndex: 0 });
    const arenaCloud = LEVELS[4]!.bounceClouds.find(
      (cloud) => cloud.id === "sky-boss-arena-cloud",
    )!;
    state.cameraX = arenaCloud.x - 120;
    state.reducedMotion = false;
    drawScene(context, 960, 540, state);

    const cloudImage = images.find(({ src }) =>
      src.endsWith("sky-cloud-platform.webp"),
    );
    const cloudDraws = vi
      .mocked(context.drawImage)
      .mock.calls.filter(
        ([image, , , , height]) => image === cloudImage && Number(height) > 50,
      );
    expect(cloudImage).toBeDefined();
    expect(cloudDraws.length).toBeGreaterThan(4);
    for (const [, , , width, height] of cloudDraws.slice(0, -1)) {
      expect(Number(width) / Number(height)).toBeCloseTo(3.2, 5);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("anchors meadow flower stems to the ground surface", () => {
  const context = makeContext();
  const state = createGameState();
  drawPlatformerScene(context, 960, 540, state);

  const flowerStems = vi
    .mocked(context.fillRect)
    .mock.calls.filter(
      ([, y, width, height]) => width === 2 && y + height === 450,
    );
  const flowerSprites = vi
    .mocked(context.drawImage)
    .mock.calls.filter(([source]) =>
      String((source as { src?: string }).src).includes("meadow-flowers"),
    );
  if (flowerSprites.length > 0) {
    const [, , y, width, height] = flowerSprites[0]!;
    expect(width).toBeLessThanOrEqual(31);
    expect(height).toBeLessThanOrEqual(32);
    expect(y + height).toBe(450);
  } else {
    expect(flowerStems).toEqual(
      expect.arrayContaining([
        [314, 444, 2, 6],
        [325, 441, 2, 9],
        [338, 445, 2, 5],
      ]),
    );
  }
});

test("keeps visible meadow tree canopies fully inside the first screen", () => {
  const context = makeContext();
  const state = createGameState();

  drawPlatformerScene(context, 960, 540, state);

  const visibleCanopies = vi
    .mocked(context.ellipse)
    .mock.calls.filter(
      ([x, y, radiusX, radiusY]) =>
        y < 400 &&
        radiusX < 60 &&
        radiusY < 60 &&
        x + radiusX > 0 &&
        x - radiusX < 960,
    );
  expect(visibleCanopies.length).toBeGreaterThan(0);
  for (const [x, , radiusX] of visibleCanopies) {
    expect(x - radiusX).toBeGreaterThanOrEqual(0);
    expect(x + radiusX).toBeLessThanOrEqual(960);
  }
});

test("shows a burrow warning and the enemy shots", () => {
  const context = makeContext();
  const state = createGameState();
  const burrower = state.enemies.find((enemy) => enemy.kind === "burrower")!;
  burrower.visible = false;
  burrower.windupSeconds = 0.4;
  state.enemies = [burrower];
  state.enemyProjectiles = [
    { x: 300, y: 250, velocityX: 0, velocityY: 0, kind: "paper" },
    { x: 330, y: 250, velocityX: 0, velocityY: 0, kind: "bubble" },
    { x: 360, y: 250, velocityX: 0, velocityY: 0, kind: "fire" },
  ];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(
    burrower.x + 3,
    LEVELS[0]!.groundY - 8,
    14,
    8,
  );
  expect(context.fillRect).toHaveBeenCalledWith(293, 245, 14, 10);
});

test("clips the emerging burrower sprite before it becomes collidable", async () => {
  class FakeImage {
    complete = true;
    naturalWidth = 100;
    naturalHeight = 100;
    decode = async () => {};
    set src(_value: string) {}
  }
  vi.resetModules();

  try {
    vi.stubGlobal("Image", undefined);
    const withoutImage =
      await import("../../client/games/ilsur-platformer/scene.js");
    await withoutImage.preloadSceneArtwork();

    vi.stubGlobal("Image", FakeImage);
    vi.resetModules();
    const { drawPlatformerScene: drawScene, preloadSceneArtwork } =
      await import("../../client/games/ilsur-platformer/scene.js");
    await preloadSceneArtwork();
    await preloadSceneArtwork();
    const context = makeContext();
    const state = createGameState();
    const burrower = runtimeEnemy(
      LEVELS[0]!.enemies.find((enemy) => enemy.kind === "burrower")!,
    );
    burrower.visible = false;
    burrower.windupSeconds = 0.25;
    state.enemies = [burrower];

    const spriteWidth = burrower.width + 12;
    const spriteHeight = burrower.height + 10;
    const spriteX = burrower.x + burrower.width / 2 - spriteWidth / 2;
    for (const [age, visibleHeight] of [
      [0.1, 0],
      [0.85, spriteHeight / 2],
      [1.2, spriteHeight],
    ]) {
      burrower.age = age!;
      drawScene(context, 960, 540, state);
      expect(context.rect).toHaveBeenLastCalledWith(
        spriteX,
        LEVELS[0]!.groundY - visibleHeight!,
        spriteWidth,
        visibleHeight,
      );
    }

    expect(context.clip).toHaveBeenCalled();
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.any(FakeImage),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
    expect(burrower.visible).toBe(false);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

test("highlights a damaged thrower, a recovering boss, and a right-facing fish", () => {
  const context = makeContext();
  const state = createGameState();
  const thrower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "thrower")!,
  );
  thrower.flashSeconds = 0.1;
  thrower.windupSeconds = 0.2;
  const boss = runtimeEnemy(
    LEVELS[4]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.vulnerableSeconds = 0.5;
  const fish = runtimeEnemy(
    LEVELS[2]!.enemies.find((enemy) => enemy.kind === "fish")!,
  );
  fish.direction = 1;
  fish.x = 300;
  state.enemies = [thrower, boss, fish];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(
    thrower.x,
    thrower.y + 10,
    42,
    32,
  );
  expect(context.fillRect).toHaveBeenCalledWith(
    fish.x - 10,
    fish.y + 12,
    10,
    fish.height - 24,
  );
});

test("draws bounded pixel snowballs and electric bolts as boss projectiles", () => {
  const context = makeContext();
  const state = createGameState();
  state.enemies = [];
  state.enemyProjectiles = [
    { x: 300, y: 250, velocityX: -250, velocityY: -220, kind: "snow" },
    { x: 360, y: 250, velocityX: -440, velocityY: 0, kind: "electric" },
  ];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(288, 246, 24, 4);
  expect(context.fillRect).toHaveBeenCalledWith(355, 238, 10, 8);
  expect(context.fillRect).toHaveBeenCalledWith(350, 259, 10, 8);
});

test("adds snow caps to mountain bricks and pipes and removes brick snow when broken", () => {
  const context = makeContext();
  const state = createGameState();
  state.campaign.levelIndex = 3;
  state.enemies = [];
  const mountain = LEVELS[3]!;
  const brick = mountain.bricks[0]!;
  const pipe = mountain.pipes[0]!;
  const brickSnowEdge = [brick.x + 1, brick.y - 2, brick.width - 2, 7] as const;
  const pipeSnowEdge = (calls: unknown[][]) =>
    calls.some(
      ([x, y, width, height]) =>
        x === pipe.x - 4 &&
        (y === pipe.y - 2 || y === pipe.y - 8) &&
        width === pipe.width + 8 &&
        height === 7,
    );

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(...brickSnowEdge);
  expect(pipeSnowEdge(vi.mocked(context.fillRect).mock.calls)).toBe(true);

  state.brokenBricks = [brick.id];
  vi.mocked(context.fillRect).mockClear();
  drawPlatformerScene(context, 960, 540, state);
  expect(context.fillRect).not.toHaveBeenCalledWith(...brickSnowEdge);
  expect(pipeSnowEdge(vi.mocked(context.fillRect).mock.calls)).toBe(true);

  state.campaign.levelIndex = 0;
  vi.mocked(context.fillRect).mockClear();
  drawPlatformerScene(context, 960, 540, state);
  const meadowBrick = LEVELS[0]!.bricks[0]!;
  expect(context.fillRect).not.toHaveBeenCalledWith(
    meadowBrick.x + 1,
    meadowBrick.y - 2,
    meadowBrick.width - 2,
    7,
  );
});

test("renders identical brick surfaces for coin and empty bricks outside mountains", () => {
  for (const levelIndex of [0, 1, 2, 4, 5]) {
    const level = LEVELS[levelIndex]!;
    const brick = level.bricks[0]!;
    const originalCoins = brick.coins;
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    state.enemies = [];

    try {
      const calls = [0, 2].map((coins) => {
        brick.coins = coins;
        const context = makeContext();
        drawPlatformerScene(context, 960, 540, state);
        return {
          fills: vi.mocked(context.fillRect).mock.calls,
          sprites: vi.mocked(context.drawImage).mock.calls,
        };
      });

      expect(calls[0]).toEqual(calls[1]);
    } finally {
      brick.coins = originalCoins;
    }
  }
});

test("skips a snow cap on a brick that is too narrow to hold one", () => {
  const context = makeContext();
  const state = createGameState();
  state.campaign.levelIndex = 3;
  state.enemies = [];
  const mountain = LEVELS[3]!;
  const originalBrickCount = mountain.bricks.length;
  const narrowBrick = {
    ...mountain.bricks[0]!,
    id: "narrow-snow-cap-test",
    x: 40,
    y: 90,
    width: 18,
  };
  mountain.bricks.push(narrowBrick);

  try {
    drawPlatformerScene(context, 960, 540, state);
    expect(context.fillRect).not.toHaveBeenCalledWith(41, 88, 16, 7);
  } finally {
    mountain.bricks.length = originalBrickCount;
  }
});

test("renders a crisp, grounded snowman silhouette inside its hitbox", () => {
  const context = makeContext();
  const fillRect = vi.spyOn(context, "fillRect");
  const state = createGameState();
  state.campaign.levelIndex = 3;
  const snowman = runtimeEnemy(
    LEVELS[3]!.enemies.find((enemy) => enemy.kind === "snowman")!,
  );
  snowman.x = 300;
  snowman.y = 350;
  snowman.health = 2;
  snowman.maxHealth = 2;
  snowman.direction = 1;
  snowman.windupSeconds = 0.2;
  snowman.flashSeconds = 0.1;
  state.enemies = [snowman];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.translate).toHaveBeenCalledWith(
    snowman.x,
    expect.closeTo(snowman.y + 1 / 3),
  );
  expect(context.scale).toHaveBeenCalledWith(58 / 48, 58 / 48);
  const silhouetteRects = fillRect.mock.calls.filter(
    ([x, y, width, height]) =>
      x >= 0 && x + width <= 48 && y >= 0 && y + height <= 56,
  );
  expect(silhouetteRects.length).toBeGreaterThan(20);
  expect(snowman.width).toBe(58);
  expect(snowman.height).toBe(68);
});

test("animates a defeated pipe flower beyond the pipe and screen edge", () => {
  const context = makeContext();
  Object.defineProperty(context, "drawImage", { value: undefined });
  const state = createGameState();
  const flower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  flower.x = 930;
  flower.y = 180;
  state.enemies = [];
  state.defeatedEnemies = [
    {
      ...flower,
      defeatTimeRemaining: 0.45,
      defeatVelocityX: 190,
      defeatVelocityY: -205,
    },
  ];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.rotate).toHaveBeenCalledWith(
    expect.closeTo((1 - 0.45 / 0.72) * Math.PI * 2.1),
  );
  expect(context.fillRect).toHaveBeenCalledWith(
    expect.closeTo(923.5),
    expect.closeTo(175.5),
    5,
    5,
  );
});

test("fades the pipe flower sparkles before removing the defeated sprite", () => {
  const context = makeContext();
  Object.defineProperty(context, "drawImage", { value: undefined });
  const state = createGameState();
  const flower = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
  );
  state.enemies = [];
  state.defeatedEnemies = [
    {
      ...flower,
      defeatTimeRemaining: 0.1,
      defeatVelocityX: 190,
      defeatVelocityY: -205,
    },
  ];

  drawPlatformerScene(context, 960, 540, state);

  expect(context.rotate).toHaveBeenCalled();
  expect(context.save).toHaveBeenCalled();
});

test("falls back to an axis-aligned firebar when canvas rotation is unavailable", () => {
  const context = makeContext();
  Object.defineProperty(context, "rotate", { value: undefined });

  drawPlatformerScene(context, 960, 540, createGameState());

  expect(context.fillRect).toHaveBeenCalled();
});

test("draws the loaded pipe flower sprite during its defeat animation", async () => {
  vi.resetModules();
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      set src(_value: string) {}
    },
  );
  try {
    const { drawPlatformerScene: drawLoadedScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    const flower = runtimeEnemy(
      LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
    );
    state.enemies = [];
    state.defeatedEnemies = [
      {
        ...flower,
        defeatTimeRemaining: 0.45,
        defeatVelocityX: 190,
        defeatVelocityY: -205,
      },
    ];

    drawLoadedScene(context, 960, 540, state);

    expect(context.drawImage).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("shows the boss taunt and the active lightning strike lane", () => {
  const context = makeContext();
  const state = createGameState();
  const boss = runtimeEnemy(
    LEVELS[4]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  boss.bossAttackMode = "lightning";
  boss.specialAttackSeconds = 0.2;
  boss.attackTargetX = 420;
  state.enemies = [boss];
  state.bossIntroSeconds = 0.1;
  state.bossIntroText = "Ильсур, берегись!";

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(377, 432, 86, 12);
  expect(context.strokeRect).toHaveBeenCalledWith(
    expect.any(Number),
    expect.any(Number),
    expect.any(Number),
    56,
  );
  expect(context.fillText).toHaveBeenCalledWith(
    "Ильсур, берегись!",
    expect.any(Number),
    expect.any(Number),
    expect.any(Number),
  );
  const [, speechX, speechY] = vi
    .mocked(context.fillText)
    .mock.calls.find(([text]) => text === "Ильсур, берегись!")!;
  expect(speechX).toBeGreaterThan(12);
  expect(speechX).toBeLessThan(948);
  expect(speechY).toBeGreaterThanOrEqual(52);
  expect(speechY).toBeLessThan(440);
});

test("types boss taunts at the same pace as the story intro", () => {
  const context = makeContext();
  const state = createGameState();
  state.enemies = [];
  state.bossIntroText = "Пока, босс!";
  state.bossIntroSeconds = state.bossIntroText.length * 0.03 + 0.55 - 0.09;

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillText).toHaveBeenCalledWith(
    state.bossIntroText.slice(0, 3),
    480,
    expect.any(Number),
    expect.any(Number),
  );
});

test("preloads the shared player atlas and falls back while it loads", async () => {
  const images: Array<{ src: string }> = [];
  class FakeImage {
    complete = true;
    naturalWidth = 128;
    naturalHeight = 128;
    private source = "";
    get src() {
      return this.source;
    }
    set src(value: string) {
      this.source = value;
      if (value.endsWith("player-atlas.webp")) {
        this.complete = false;
        this.naturalWidth = 0;
      }
    }
    decode = async () => {};
    constructor() {
      images.push(this);
    }
  }
  vi.stubGlobal("Image", FakeImage);
  resetSceneArtworkCache();
  try {
    await preloadSceneArtwork();
    const context = makeContext();
    const state = createGameState();
    state.player.size = "large";
    state.player.height = 88;
    state.player.y = LEVELS[0]!.groundY - state.player.height;

    drawPlatformerScene(context, 960, 540, state);

    expect(
      images.some((image) => image.src.endsWith("player-atlas.webp")),
    ).toBe(true);
    expect(
      vi
        .mocked(context.drawImage)
        .mock.calls.some(([image]) =>
          String((image as unknown as FakeImage).src).endsWith(
            "player-atlas.webp",
          ),
        ),
    ).toBe(false);
  } finally {
    vi.unstubAllGlobals();
    resetSceneArtworkCache();
  }
});

test("preloads player atlases and defers boss poses until the encounter approaches", async () => {
  const sources: string[] = [];
  class ReadyImage {
    complete = true;
    naturalWidth = 128;
    naturalHeight = 128;
    decode = async () => {};
    set src(value: string) {
      sources.push(value);
    }
  }
  vi.stubGlobal("Image", ReadyImage);
  resetSceneArtworkCache();

  try {
    await preloadSceneArtwork();

    expect(
      sources.some(
        (url) => url.includes("/bosses/") || url.includes("castle-atlas"),
      ),
    ).toBe(false);
    const state = createGameState();
    const boss = state.enemies.find((e) => e.kind === "boss")!;
    const draw = () => drawPlatformerScene(makeContext(), 960, 540, state);
    draw();
    expect(sources.filter((url) => url.includes("/scenery/"))).toHaveLength(5);
    const poses = () => sources.filter((url) => url.includes("/poses/"));
    expect(poses()).toEqual([]);
    expect(
      sources
        .filter((url) => url.includes("/scenery/"))
        .every((url) => /meadow|sun/.test(url)),
    ).toBe(true);
    state.cameraX = boss.x - 960 * 3 + 1;
    draw();
    expect(poses()).toHaveLength(3);
    expect(poses().every((url) => url.includes("meadow-"))).toBe(true);
    draw();
    expect(poses()).toHaveLength(3);
    expect(sources.some((source) => source.endsWith("player-atlas.webp"))).toBe(
      true,
    );
    expect(
      sources.some((source) => source.endsWith("player-walk-atlas.webp")),
    ).toBe(true);
  } finally {
    vi.unstubAllGlobals();
    resetSceneArtworkCache();
  }
});

test("draws every boss wind-up telegraph and the fallen animation", () => {
  const cases = [
    [0, "meadow", "charge"],
    [1, "dungeon", "dive"],
    [2, "water", "electric"],
    [3, "mountains", "snow"],
    [4, "final", "lightning"],
  ] as const;
  for (const [levelIndex, type, mode] of cases) {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    const boss = runtimeEnemy(
      LEVELS[levelIndex]!.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.bossType = type;
    boss.direction = 1;
    boss.flashSeconds = 0.1;
    boss.bossAttackMode = mode;
    boss.attackTargetX = 420;
    boss.attackTargetY = 220;
    boss.windupSeconds = 0.5;
    boss.specialAttackSeconds = mode === "charge" ? 0.5 : 0;
    state.enemies = [boss];
    drawPlatformerScene(context, 960, 540, state);
    expect(context.fillRect).toHaveBeenCalled();
    if (mode === "electric") expect(context.stroke).toHaveBeenCalled();
    if (mode === "dive") {
      expect(context.fillRect).toHaveBeenCalledWith(398, 132, 44, 5);
      expect(context.fillRect).toHaveBeenCalledWith(417, 132, 6, 302);
    }
  }

  const context = makeContext();
  const state = createGameState();
  const fallenBoss = runtimeEnemy(
    LEVELS[0]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  state.enemies = [];
  state.defeatedEnemies = [
    {
      ...fallenBoss,
      defeatTimeRemaining: 0.24,
      defeatVelocityX: 0,
      defeatVelocityY: 0,
    } as DefeatedEnemy,
  ];
  drawPlatformerScene(context, 960, 540, state);

  const legacyContext = makeContext();
  const legacyState = createGameState();
  const legacyBoss = runtimeEnemy(
    LEVELS[4]!.enemies.find((enemy) => enemy.kind === "boss")!,
  );
  legacyBoss.bossType = undefined;
  legacyState.enemies = [legacyBoss];
  drawPlatformerScene(legacyContext, 960, 540, legacyState);
  expect(legacyContext.scale).toHaveBeenCalledWith(-1, 1);
});

test("keeps the boss health bar above each enlarged boss sprite", () => {
  for (const level of LEVELS.filter((candidate) => candidate.bossType)) {
    const context = makeContext();
    const state = createGameState();
    state.reducedMotion = true;
    const boss = runtimeEnemy(
      level.enemies.find((enemy) => enemy.kind === "boss")!,
    );
    boss.health = boss.maxHealth - 1;
    state.enemies = [boss];
    const visualY =
      boss.y +
      boss.height -
      boss.height * (boss.bossType === "water" ? 0.86 : 1);

    drawPlatformerScene(context, 960, 540, state);

    expect(context.fillRect).toHaveBeenCalledWith(
      boss.x + 3,
      visualY - 10,
      boss.width - 6,
      6,
    );
    expect(context.fillRect).toHaveBeenCalledWith(
      boss.x + 4,
      visualY - 9,
      (boss.width - 8) * (boss.health / boss.maxHealth),
      4,
    );
  }
});

test("animates fish tails and jellyfish tentacles unless reduced motion is enabled", () => {
  const context = makeContext();
  const state = createGameState();
  const fish = runtimeEnemy(
    LEVELS[2]!.enemies.find((enemy) => enemy.kind === "fish")!,
  );
  const jellyfish = runtimeEnemy(
    LEVELS[2]!.enemies.find((enemy) => enemy.kind === "jellyfish")!,
  );
  fish.x = 300;
  jellyfish.x = 500;
  state.enemies = [fish, jellyfish];

  const positionsAt = (age: number) => {
    fish.age = age;
    jellyfish.age = age;
    context.fillRect = vi.fn();
    drawPlatformerScene(context, 960, 540, state);
    const calls = vi.mocked(context.fillRect).mock.calls;
    return {
      fishTailY: calls.find(
        ([x, , width, height]) =>
          x === fish.x + fish.width &&
          width === 10 &&
          height === fish.height - 24,
      )?.[1],
      jellyTentacleY: calls.find(
        ([x, , width, height]) =>
          x === jellyfish.x + 4 &&
          width === 6 &&
          height === jellyfish.height - 20,
      )?.[1],
    };
  };

  const restingPositions = positionsAt(0);
  const movingPositions = positionsAt(Math.PI / 24);
  expect(movingPositions.fishTailY).not.toBe(restingPositions.fishTailY);
  expect(movingPositions.jellyTentacleY).not.toBe(
    restingPositions.jellyTentacleY,
  );

  state.reducedMotion = true;
  expect(positionsAt(0)).toEqual(positionsAt(Math.PI / 24));
});

test("draws a revealed coin as a separate pickup", () => {
  const context = makeContext();
  const state = createGameState();
  state.coinPickups.push({ id: "coin-1", x: 5000, y: 160 });

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(5004, 160, 12, 24);
  expect(context.fillRect).toHaveBeenCalledWith(5008, 164, 4, 7);
});

test("animates the waving flag and draws reduced-motion death feedback", () => {
  const context = makeContext();
  const state = createGameState();
  state.ending = "flag";
  state.worldTime = 0.5;
  drawPlatformerScene(context, 960, 540, state);
  const goal = levelGoalLayout(LEVELS[0]!, 0);
  expect(context.clip).toHaveBeenCalled();
  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX + 3,
    Math.min(
      LEVELS[0]!.groundY - 42,
      LEVELS[0]!.groundY - FLAGPOLE_HEIGHT + 16,
    ),
    56,
    7,
  );

  state.ending = "death";
  state.endingSeconds = 0.1;
  state.reducedMotion = true;
  drawPlatformerScene(context, 960, 540, state);
  expect(context.textBaseline).toBe("alphabetic");
  expect(context.fillText).toHaveBeenCalledWith(
    "ЖИЗНЬ ПОТЕРЯНА",
    480,
    439,
    176,
  );
});

test("uses atlas fallbacks while separate art files are pending", async () => {
  vi.resetModules();
  const images: Array<{ complete: boolean; src: string }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = false;
      naturalWidth = 768;
      naturalHeight = 512;
      private source = "";

      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
        this.complete = value.endsWith("atlas.webp");
      }

      constructor() {
        images.push(this);
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    const enemies = new Map(
      LEVELS.flatMap((level) => level.enemies).map((enemy) => [
        enemy.kind,
        enemy,
      ]),
    );
    state.enemies = [...enemies.values()].map((enemy, index) => {
      const result = runtimeEnemy(enemy);
      result.x = 80 + index * 60;
      result.y = 350;
      return result;
    });

    drawScene(context, 960, 540, state);

    expect(images.some(({ src }) => src.endsWith("round-stomper.webp"))).toBe(
      true,
    );
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      75,
      49,
      103,
      94,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      682,
      46,
      64,
      67,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("falls back when canvas images cannot draw and mirrors left-moving shots", async () => {
  vi.resetModules();
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      set src(_value: string) {}
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    context.drawImage =
      undefined as unknown as CanvasRenderingContext2D["drawImage"];
    const state = createGameState();
    state.player.velocityX = 100;
    state.player.grounded = true;
    state.player.facing = -1;
    state.reducedMotion = false;
    state.projectiles.push({
      x: 220,
      y: 300,
      velocityX: -80,
      velocityY: 0,
    });

    expect(() => drawScene(context, 960, 540, state)).not.toThrow();
    expect(context.translate).toHaveBeenCalledWith(440, 0);
    expect(context.translate).toHaveBeenCalledWith(202, 0);
    expect(context.scale).toHaveBeenCalledWith(-1, 1);
    expect(context.fillRect).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("uses the separate pipe image while modular pipe pieces are loading", async () => {
  vi.resetModules();
  const images: Array<{ complete: boolean; src: string }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 128;
      naturalHeight = 128;
      private source = "";

      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
        if (value.includes("/pipe-parts/")) this.complete = false;
        if (value.endsWith("pipe.webp")) {
          this.naturalWidth = 634;
          this.naturalHeight = 1506;
        }
      }

      constructor() {
        images.push(this);
      }
    },
  );

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    drawScene(context, 960, 540, createGameState());

    const pipeSprite = images.find(({ src }) => src.endsWith("pipe.webp"));
    expect(pipeSprite).toBeDefined();
    expect(context.drawImage).toHaveBeenCalledWith(
      pipeSprite,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("draws trimmed atlas art proportionally and handles a short modular pipe", async () => {
  vi.resetModules();
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 768;
      naturalHeight = 512;
      set src(_value: string) {}
    },
  );
  let shortPipe: (typeof LEVELS)[number]["pipes"][number] | undefined;
  let originalPipeHeight = 0;

  try {
    const { LEVELS: freshLevels } =
      await import("../../client/games/ilsur-platformer/campaign.js");
    shortPipe = freshLevels[0]!.pipes[0]!;
    originalPipeHeight = shortPipe.height;
    const { drawAtlasCell: drawCell, drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    expect(drawCell(context, "enemies", 0, 0, 3, 3, 0, 0, 60, 40)).toBe(true);
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      75,
      49,
      103,
      94,
      expect.any(Number),
      0,
      expect.any(Number),
      40,
    );

    expect(drawCell(context, "castles", 0, 0, 3, 2, 10, 20, 30, 40)).toBe(true);
    expect(context.drawImage).toHaveBeenLastCalledWith(
      expect.anything(),
      31,
      30,
      198,
      202,
      10,
      20,
      30,
      40,
    );

    shortPipe.height = 8;
    const state = createGameState();
    state.player.velocityX = 100;
    state.player.grounded = true;
    state.reducedMotion = false;
    drawScene(context, 960, 540, state);
  } finally {
    if (shortPipe) shortPipe.height = originalPipeHeight;
    vi.unstubAllGlobals();
  }
});

test("draws the large walking sprite sharply when moving left", async () => {
  vi.resetModules();
  class PlayerImage {
    complete = false;
    naturalWidth = 211;
    naturalHeight = 220;

    set src(value: string) {
      this.complete =
        value.includes("player-walk-atlas") || value.includes("player-atlas");
    }
  }
  vi.stubGlobal("Image", PlayerImage);

  try {
    const { drawPlatformerScene: drawScene } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const context = makeContext();
    const state = createGameState();
    state.player.size = "large";
    state.player.height = 56;
    state.player.facing = -1;
    state.player.velocityX = 50;
    state.player.grounded = true;

    drawScene(context, 960, 540, state);

    expect(context.translate).toHaveBeenCalledWith(
      state.player.x * 2 + state.player.width,
      0,
    );
    expect(context.scale).toHaveBeenCalledWith(-1, 1);
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.any(PlayerImage),
      211 / 3,
      0,
      314 * (211 / 3 / 432),
      378 * (220 / 7 / 432),
      expect.any(Number),
      state.player.y - 12,
      expect.any(Number),
      68,
    );
    expect(context.imageSmoothingEnabled).toBe(true);
    state.worldTime = 0.3;
    drawScene(context, 960, 540, state);
    state.player.velocityX = 0;
    state.player.facing = 1;
    drawScene(context, 960, 540, state);
    state.player.facing = -1;
    drawScene(context, 960, 540, state);
    expect(context.drawImage).toHaveBeenCalledTimes(4);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a short muzzle flash follows the shot and respects reduced motion", () => {
  class LoadedImage {
    complete = true;
    naturalWidth = 720;
    naturalHeight = 270;
  }
  vi.stubGlobal("Image", LoadedImage);
  resetSceneArtworkCache();
  try {
    const state = createGameState();
    Object.assign(state.player, {
      size: "fire",
      height: 88,
      grounded: true,
      facing: -1,
    });
    state.lastShotTime = 1;
    const x = state.player.x + 21 - (50 * 760) / 849;
    const y = state.player.y - 12 + 100 * (281 / 849);
    for (const [time, reduced, visible] of [
      [1.03, false, true],
      [1.03, true, false],
      [1.07, false, false],
    ] as const) {
      state.worldTime = time;
      state.reducedMotion = reduced;
      const context = makeContext();
      drawPlatformerScene(context, 960, 540, state);
      const flash = vi
        .mocked(context.fillRect)
        .mock.calls.some(
          ([left, top, w, h]) =>
            Math.abs(left - x + 5) < 0.01 &&
            Math.abs(top - y + 2) < 0.01 &&
            w === 10 &&
            h === 4,
        );
      expect(flash).toBe(visible);
    }
  } finally {
    vi.unstubAllGlobals();
    resetSceneArtworkCache();
  }
});

test("the small hero keeps both feet planted throughout the crouch", async () => {
  const { heroFrame } =
    await import("../../client/games/ilsur-platformer/hero.js");
  const { player } = createGameState();
  Object.assign(player, { grounded: true, crouched: true, height: 42 });
  for (const [seconds, height] of [
    [0.01, 54],
    [0.1, 44],
  ] as const) {
    player.crouchSeconds = seconds;
    const frame = heroFrame(player, 0, false);
    expect(frame.height).toBe(height);
    expect(frame.y + frame.height).toBe(player.y + player.height);
  }
});

test("renders moving artwork, rolling snow and boss follow-through until recovery ends", async () => {
  vi.resetModules();
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = 320;
      naturalHeight = 240;
      src = "";
    },
  );
  try {
    const { drawPlatformerScene: draw } =
      await import("../../client/games/ilsur-platformer/scene.js");
    const state = createGameState();
    const ctx = makeContext();
    state.reducedMotion = false;
    const actor = (kind: Enemy["kind"]) => ({
      ...runtimeEnemy(
        LEVELS.flatMap((l) => l.enemies).find((e) => e.kind === kind)!,
      ),
      age: 0.15,
      x: 300,
      homeX: 270,
      visible: true,
    });
    const snow = actor("snowball"),
      thrower = actor("thrower");
    thrower.windupSeconds = 0.1;
    state.player.x = 600;
    state.enemies = [thrower, snow];
    const sprites = (name: string) =>
      vi
        .mocked(ctx.drawImage)
        .mock.calls.filter(([image]) =>
          (image as HTMLImageElement).src.endsWith(name),
        );
    draw(ctx, 960, 540, state);
    expect(ctx.rotate).toHaveBeenCalledWith(1);
    expect(sprites("thrower.webp").length).toBeGreaterThan(1);
    expect(ctx.translate).toHaveBeenCalledWith(600 + thrower.width, 0);
    state.reducedMotion = true;
    vi.clearAllMocks();
    draw(ctx, 960, 540, state);
    expect(ctx.rotate).not.toHaveBeenCalledWith(1);
    expect(sprites("thrower.webp")).toHaveLength(1);
    state.reducedMotion = false;
    for (const [bossType, pose] of [
      ["mountains", "attack"],
      ["final", "attack-fire"],
    ] as const) {
      const boss = { ...actor("boss"), bossType, shotRecovery: 0.2 };
      state.enemies = [boss];
      draw(ctx, 960, 540, state);
      expect(sprites(bossType + "-" + pose + ".webp").length).toBeGreaterThan(
        1,
      );
      vi.clearAllMocks();
      boss.shotRecovery = 0;
      draw(ctx, 960, 540, state);
      expect(sprites(bossType + "-" + pose + ".webp")).toHaveLength(0);
      expect(sprites(bossType + ".webp").length).toBeGreaterThan(1);
    }
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

test("snowman raises the throwing arm on the player's side before release", () => {
  const state = createGameState(0, { levelIndex: 3, checkpointIndex: 0 });
  const snow = state.enemies.find((e) => e.kind === "snowman")!;
  snow.x = 400;
  snow.windupSeconds = 0.084;
  state.enemies = [snow];
  state.reducedMotion = false;
  for (const [playerX, handX] of [
    [200, 2],
    [600, 42],
  ] as const) {
    const ctx = makeContext();
    state.player.x = playerX;
    drawPlatformerScene(ctx, 960, 540, state);
    expect(ctx.fillRect).toHaveBeenCalledWith(handX, 19, 4, 5);
  }
});

test("meadow and reef artwork stays fixed in world space with no consecutive repeats", () => {
  class ReadyImage {
    complete = true;
    naturalWidth = 400;
    naturalHeight = 160;
    src = "";
  }
  vi.stubGlobal("Image", ReadyImage);
  resetSceneArtworkCache();
  try {
    for (const levelIndex of [0, 2]) {
      const state = createGameState(0, { levelIndex, checkpointIndex: 0 });
      const palette = LEVELS[levelIndex]!.palette;
      const seen = new Map<number, string>();
      for (const x of [0, 1860, 3720, 5580, 7440, 5580, 0]) {
        const ctx = makeContext();
        state.cameraX = x;
        drawPlatformerScene(ctx, 960, 540, state);
        for (const [img, left] of vi.mocked(ctx.drawImage).mock.calls) {
          const src = (img as HTMLImageElement).src;
          if (!src?.includes("/scenery/" + palette + "-")) continue;
          if (seen.has(left)) expect(src).toBe(seen.get(left));
          seen.set(left, src);
        }
      }
      expect(new Set(seen.values()).size).toBe(3);
      expect(seen.size).toBeGreaterThan(12);
      for (const [left, src] of seen)
        expect(seen.get(left + 620)).not.toBe(src);
    }
  } finally {
    vi.unstubAllGlobals();
    resetSceneArtworkCache();
  }
});
