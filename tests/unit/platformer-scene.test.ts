import { expect, test, vi } from "vitest";
import {
  FLAGPOLE_HEIGHT,
  createGameState,
} from "../../client/games/ilsur-platformer/game.js";
import {
  LEVELS,
  levelGoalLayout,
} from "../../client/games/ilsur-platformer/campaign.js";
import {
  canvasCameraY,
  drawPlatformerScene,
  drawAtlasCell,
  drawTerrainTile,
  mobileCanvasCameraY,
  polygon,
} from "../../client/games/ilsur-platformer/scene.js";
import type { Enemy } from "../../client/games/ilsur-platformer/game.js";

function runtimeEnemy(
  enemy: (typeof LEVELS)[number]["enemies"][number],
): Enemy {
  return {
    ...enemy,
    direction: -1,
    homeX: enemy.x,
    homeY: enemy.y,
    age: 0,
    attackCooldown: enemy.kind === "boss" ? 1.2 : 1.5,
    windupSeconds: 0,
    vulnerableSeconds: 0,
    flashSeconds: 0,
    visible: true,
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
    closePath: vi.fn(),
    fill: vi.fn(),
    ellipse: vi.fn(),
    fillStyle: "",
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn(),
    restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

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
  expect(canvasCameraY(844, 308, 960, 540, 450, 394, 450, 9, true)).toBe(9);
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
  expect(context.restore).toHaveBeenCalledTimes(2);
});

test("uses the full cell for an atlas sprite without trim bounds", () => {
  class FakeImage {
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
    pipeFlower.x = 400;
    state.enemies = [pipeFlower];
    state.reducedMotion = true;

    drawPendingScene(context, 960, 540, state);
    expect(context.drawImage).not.toHaveBeenCalled();
    expect(context.ellipse).toHaveBeenCalled();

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
    expect(() =>
      drawWithoutCanvasImages(context, 960, 540, state),
    ).not.toThrow();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("keeps art atlas crops complete and grounds pickups and castles", () => {
  class FakeImage {
    complete = true;
    naturalWidth = 768;
    naturalHeight = 512;
    set src(_value: string) {}
  }
  vi.stubGlobal("Image", FakeImage);

  try {
    const context = makeContext();
    const state = createGameState();
    state.reducedMotion = true;
    const pipeFlower = runtimeEnemy(
      LEVELS[0]!.enemies.find((enemy) => enemy.kind === "pipe-flower")!,
    );
    pipeFlower.x = 400;
    state.enemies = [pipeFlower];
    drawPlatformerScene(context, 960, 540, state);

    const drawCalls = vi.mocked(context.drawImage).mock.calls;
    const hasSource = (
      sourceX: number,
      sourceY: number,
      sourceWidth: number,
      sourceHeight: number,
    ) =>
      drawCalls.some(
        ([, x, y, width, height]) =>
          x === sourceX &&
          y === sourceY &&
          width === sourceWidth &&
          height === sourceHeight,
      );

    expect(hasSource(273, (512 / 3) * 2, 239, 143)).toBe(true);
    expect(hasSource(229, 16, 116, 107)).toBe(true);
    expect(hasSource(47, 256 + 20, 98, 86)).toBe(true);
    expect(hasSource(192 + 48, 256 + 15, 95, 95)).toBe(true);
    const pipeFlowerDraw = drawCalls.find(
      ([, sourceX, sourceY, sourceWidth, sourceHeight]) =>
        sourceX === 273 &&
        sourceY === (512 / 3) * 2 &&
        sourceWidth === 239 &&
        sourceHeight === 143,
    );
    expect(Number(pipeFlowerDraw?.[6]) + Number(pipeFlowerDraw?.[8])).toBe(
      pipeFlower.y + pipeFlower.height,
    );

    const goal = levelGoalLayout(LEVELS[0]!, 0);
    expect(
      drawCalls.some(
        ([
          ,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          x,
          y,
          width,
          height,
        ]) =>
          sourceX === 31 &&
          sourceY === 30 &&
          sourceWidth === 198 &&
          sourceHeight === 202 &&
          x === goal.castleLeft &&
          y === LEVELS[0]!.groundY - goal.castle.height &&
          width === goal.castle.width &&
          height === goal.castle.height,
      ),
    ).toBe(true);

    for (const [levelIndex, level] of LEVELS.entries()) {
      state.campaign.levelIndex = levelIndex;
      context.drawImage = vi.fn();
      drawPlatformerScene(context, 960, 540, state);
      const castle = levelGoalLayout(level, levelIndex);
      const castleCell = [0, 1, 3, 2, 4][levelIndex]!;
      const castleBounds = [
        [31, 30, 198, 202],
        [14, 54, 227, 178],
        [40, 7, 177, 226],
        [24, 19, 209, 216],
        [13, 12, 231, 221],
      ][castleCell]!;
      expect(
        vi
          .mocked(context.drawImage)
          .mock.calls.some(
            ([
              ,
              sourceX,
              sourceY,
              sourceWidth,
              sourceHeight,
              x,
              y,
              width,
              height,
            ]) =>
              sourceX === (castleCell % 3) * 256 + castleBounds[0]! &&
              sourceY === Math.floor(castleCell / 3) * 256 + castleBounds[1]! &&
              sourceWidth === castleBounds[2] &&
              sourceHeight === castleBounds[3] &&
              x === castle.castleLeft &&
              y === level.groundY - castle.castle.height &&
              width === castle.castle.width &&
              height === castle.castle.height,
          ),
        `castle for level ${levelIndex + 1} should touch its ground line`,
      ).toBe(true);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("hides actors that would be clipped at the game viewport edges", () => {
  class FakeImage {
    complete = true;
    naturalWidth = 768;
    naturalHeight = 512;
    set src(_value: string) {}
  }
  vi.stubGlobal("Image", FakeImage);

  try {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = 2;
    const fish = runtimeEnemy(
      LEVELS[2]!.enemies.find((enemy) => enemy.kind === "fish")!,
    );
    state.enemies = [fish];
    fish.x = state.cameraX + 960 - fish.width / 2;
    drawPlatformerScene(context, 960, 540, state);
    expect(context.drawImage).not.toHaveBeenCalledWith(
      expect.anything(),
      512 + 19,
      512 / 3 + 14,
      156,
      156,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );

    fish.x = 400;
    const jellyfish = runtimeEnemy(
      LEVELS[2]!.enemies.find((enemy) => enemy.kind === "jellyfish")!,
    );
    jellyfish.x = 500;
    state.enemies = [fish, jellyfish];
    context.drawImage = vi.fn();
    drawPlatformerScene(context, 960, 540, state);
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      512 + 19,
      512 / 3 + 14,
      156,
      156,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
    );
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      67,
      (512 / 3) * 2,
      128,
      138,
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
  expect(context.fillRect).toHaveBeenCalledWith(209, 570, 12, 24);
  expect(context.fillRect).toHaveBeenCalledWith(110, 632, 84, 14);
  expect(context.fillRect).toHaveBeenCalledWith(2800, 632, 84, 14);
  expect(context.fillRect).not.toHaveBeenCalledWith(120, 374, 190, 70);
  const drawCalls = vi.mocked(context.fillRect).mock.calls;
  const entryPipeShaft = drawCalls.findIndex(
    ([x, y]) => x === 114 && y === 646,
  );
  const playerHead = drawCalls.findIndex(([x, y]) => x === 85 && y === 394);
  expect(playerHead).toBeGreaterThan(entryPipeShaft);

  state.player.size = "large";
  state.player.height = 88;
  state.player.crouched = true;
  state.player.facing = -1;
  drawPlatformerScene(context, 960, 540, state);

  state.player.size = "fire";
  state.player.crouched = false;
  drawPlatformerScene(context, 960, 540, state);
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
  expect(context.restore).toHaveBeenCalledTimes(2);
});

test("draws activated and pending checkpoints with a visible level exit", () => {
  const context = makeContext();
  const state = createGameState();
  state.campaign.checkpointIndex = 1;
  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(4160, 376, 6, 74);
  expect(context.fillRect).toHaveBeenCalledWith(8320, 376, 6, 74);
  const goal = levelGoalLayout(LEVELS[0]!, 0);
  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX,
    LEVELS[0]!.groundY - FLAGPOLE_HEIGHT,
    7,
    FLAGPOLE_HEIGHT,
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

  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX + 7,
    level.groundY - state.flagHeight - 42,
    52,
    6,
  );
});

test("waves the captured flag when motion is allowed", () => {
  const context = makeContext();
  const state = createGameState();
  const level = LEVELS[0]!;
  const goal = levelGoalLayout(level, 0);
  const wave = Math.sin(0.1 * 12) * 3;
  state.ending = "flag";
  state.flagHeight = 120;
  state.worldTime = 0.1;
  state.reducedMotion = false;

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(
    goal.flagX + 7 + wave,
    level.groundY - state.flagHeight - 42,
    52,
    6,
  );
});

test("hides brick clusters beyond the final flagpole across the campaign", () => {
  let hiddenBricks = 0;
  for (const [levelIndex, level] of LEVELS.entries()) {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = levelIndex;
    const goal = levelGoalLayout(level, levelIndex);
    const bricksBeyondFlag = level.bricks.filter(
      (brick) => brick.x >= goal.flagX,
    );

    drawPlatformerScene(context, 960, 540, state);

    for (const brick of bricksBeyondFlag) {
      hiddenBricks += 1;
      expect(context.fillRect).not.toHaveBeenCalledWith(
        brick.x,
        brick.y,
        brick.width,
        brick.height,
      );
    }
  }
  expect(hiddenBricks).toBeGreaterThan(0);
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
            x === 93 &&
            y === 75 &&
            width === 55 &&
            height === 10) ||
          (index === 3 &&
            x === 82 &&
            y === 79 &&
            width === 63 &&
            height === 12),
      );
    expect(hasCloud).toBe(index === 0 || index === 2 || index === 3);
  }
});

test("anchors meadow flower stems to the ground surface", () => {
  const context = makeContext();
  drawPlatformerScene(context, 960, 540, createGameState());

  expect(context.fillRect).toHaveBeenCalledWith(313, 438, 3, 12);
  expect(context.fillRect).toHaveBeenCalledWith(335, 432, 3, 18);
  expect(context.fillRect).toHaveBeenCalledWith(361, 440, 3, 10);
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
  expect(context.fillRect).toHaveBeenCalledWith(
    expect.closeTo(goal.flagX + 7 + Math.sin(6) * 3, 8),
    LEVELS[0]!.groundY - FLAGPOLE_HEIGHT - 42,
    52,
    6,
  );

  state.ending = "death";
  state.endingSeconds = 0.1;
  state.reducedMotion = true;
  drawPlatformerScene(context, 960, 540, state);
  expect(context.fillText).toHaveBeenCalledWith("ЖИЗНЬ ПОТЕРЯНА", 480, 108);
});

test("draws the optimized art atlases for the hero, actors, objects, and castles", () => {
  const images: Array<{ complete: boolean }> = [];
  vi.stubGlobal(
    "Image",
    class {
      complete = false;
      naturalWidth = 768;
      naturalHeight = 512;
      src = "";

      constructor() {
        images.push(this);
      }
    },
  );
  const context = makeContext();
  const drawImage = context.drawImage;
  const state = createGameState();
  state.player.size = "fire";
  state.player.velocityX = 100;
  state.player.grounded = true;
  state.worldTime = 0.4;
  drawPlatformerScene(context, 960, 540, state);
  expect(images.length).toBeGreaterThan(0);
  images.forEach((image) => {
    image.complete = true;
  });
  const enemiesByKind = new Map(
    LEVELS.flatMap((level) => level.enemies).map((enemy) => [
      enemy.kind,
      enemy,
    ]),
  );
  state.enemies = [...enemiesByKind.values()].map(runtimeEnemy);
  state.enemies.forEach((enemy, index) => {
    enemy.x = 80 + index * 90;
    enemy.y = 350;
  });
  state.enemies[0]!.direction = 1;
  state.projectiles.push(
    { x: 220, y: 420, velocityX: -560, velocityY: 160 },
    { x: 250, y: 420, velocityX: 560, velocityY: 160 },
  );
  state.enemyProjectiles.push(
    { x: 220, y: 420, velocityX: -100, velocityY: 0, kind: "paper" },
    { x: 240, y: 420, velocityX: -100, velocityY: 0, kind: "bubble" },
    { x: 260, y: 420, velocityX: -100, velocityY: 0, kind: "fire" },
  );
  state.coinPickups = [{ id: "atlas-coin", x: 500, y: 300 }];
  state.airBubbles.push({
    x: 280,
    y: 410,
    size: 8,
    remainingSeconds: 1,
  });
  state.movingPlatforms = [
    {
      id: "test-boat",
      x: 300,
      fromX: 300,
      toX: 380,
      y: 428,
      width: 90,
      speed: 76,
      direction: 1,
    },
  ];
  drawPlatformerScene(context, 960, 540, state);
  state.player.facing = -1;
  drawPlatformerScene(context, 960, 540, state);
  state.player.velocityX = 0;
  drawPlatformerScene(context, 960, 540, state);
  state.player.facing = 1;
  state.player.velocityX = 100;
  context.drawImage = drawImage;
  drawPlatformerScene(context, 960, 540, state);
  context.drawImage =
    undefined as unknown as CanvasRenderingContext2D["drawImage"];
  drawPlatformerScene(context, 960, 540, state);
  context.drawImage = drawImage;
  for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex += 1) {
    state.campaign.levelIndex = levelIndex;
    drawPlatformerScene(context, 960, 540, state);
  }

  const atlasDraws = vi.mocked(context.drawImage).mock.calls;
  expect(atlasDraws.length).toBeGreaterThan(0);
  const hasAtlasSource = (
    sourceX: number,
    sourceY: number,
    sourceWidth: number,
    sourceHeight: number,
  ) =>
    atlasDraws.some(
      ([, x, y, width, height]) =>
        x === sourceX &&
        y === sourceY &&
        width === sourceWidth &&
        height === sourceHeight,
    );
  for (const [sourceX, sourceY, sourceWidth, sourceHeight] of [
    [75, 49, 103, 94],
    [298, 43, 154, 103],
    [534, 40, 167, 88],
    [58, 512 / 3 + 13, 155, 157],
    [296, 512 / 3 + 15, 144, 155],
    [531, 512 / 3 + 14, 156, 156],
    [67, (512 / 3) * 2, 128, 138],
    [273, (512 / 3) * 2, 239, 143],
    [512, (512 / 3) * 2, 215, 141],
  ]) {
    expect(
      hasAtlasSource(sourceX!, sourceY!, sourceWidth!, sourceHeight!),
    ).toBe(true);
  }
  for (const [sourceX, sourceY, sourceWidth, sourceHeight] of [
    [36, 63, 129, 43],
    [416, 291, 115, 55],
    [628, 280, 88, 79],
    [58, 409, 77, 76],
    [224, 416, 111, 64],
  ]) {
    expect(
      hasAtlasSource(sourceX!, sourceY!, sourceWidth!, sourceHeight!),
    ).toBe(true);
  }
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 47 &&
        sourceY === 276 &&
        sourceWidth === 98 &&
        sourceHeight === 86 &&
        y === LEVELS[0]!.groundY - 48 &&
        height === 48,
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 240 &&
        sourceY === 271 &&
        sourceWidth === 95 &&
        sourceHeight === 95 &&
        y === LEVELS[0]!.groundY - 42 &&
        height === 42,
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight]) =>
        sourceX === 514 &&
        sourceY === 266 &&
        sourceWidth === 193 &&
        sourceHeight === 222,
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height]) =>
        sourceX === 405 &&
        sourceY === 47 &&
        sourceWidth === 69 &&
        sourceHeight === 66 &&
        LEVELS[0]!.bricks.some(
          (brick) =>
            brick.coins === 0 &&
            x === brick.x &&
            y === brick.y &&
            width === brick.width &&
            height === brick.height,
        ),
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height]) =>
        sourceX === 486 &&
        sourceY === 47 &&
        sourceWidth === 69 &&
        sourceHeight === 66 &&
        LEVELS[0]!.bricks.some(
          (brick) =>
            brick.coins > 0 &&
            x === brick.x &&
            y === brick.y &&
            width === brick.width &&
            height === brick.height,
        ),
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 296 &&
        sourceY === 512 / 3 + 15 &&
        sourceWidth === 144 &&
        sourceHeight === 155 &&
        state.enemies.some(
          (enemy) =>
            enemy.kind === "armored" &&
            enemy.health === 3 &&
            y + height === enemy.y + enemy.height,
        ),
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 273 &&
        sourceY === (512 / 3) * 2 &&
        sourceWidth === 239 &&
        sourceHeight === 143 &&
        state.enemies.some(
          (enemy) =>
            enemy.kind === "pipe-flower" &&
            y + height === enemy.y + enemy.height,
        ),
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height]) =>
        sourceX === 384 &&
        sourceY === 128 &&
        sourceWidth === 64 &&
        sourceHeight === 128 &&
        x === 500 &&
        y === 298 &&
        width === 20 &&
        height === 28,
    ),
  ).toBe(true);
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 682 &&
        sourceY === 46 &&
        sourceWidth === 64 &&
        sourceHeight === 67 &&
        LEVELS.some((level) =>
          level.pipes.some((pipe) => y === pipe.y && height === pipe.height),
        ),
    ),
  ).toBe(true);
  const walker = state.enemies.find(({ kind }) => kind === "walker")!;
  expect(
    atlasDraws.some(
      ([, sourceX, sourceY, sourceWidth, sourceHeight, , y, , height]) =>
        sourceX === 75 &&
        sourceY === 49 &&
        sourceWidth === 103 &&
        sourceHeight === 94 &&
        y + height === walker.y + walker.height,
    ),
  ).toBe(true);
  expect(context.rotate).toHaveBeenCalled();
  vi.unstubAllGlobals();
});
