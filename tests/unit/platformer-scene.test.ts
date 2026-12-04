import { expect, test, vi } from "vitest";
import {
  FLAGPOLE_HEIGHT,
  createGameState,
} from "../../client/games/ilsur-platformer/game.js";
import {
  LEVELS,
  levelGoalLayout,
} from "../../client/games/ilsur-platformer/campaign.js";
import { drawPlatformerScene } from "../../client/games/ilsur-platformer/scene.js";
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
    fillStyle: "",
    fillRect: vi.fn(),
    fillText: vi.fn(),
    restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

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
  const playerBody = drawCalls.findIndex(([x, y]) => x === 83 && y === 418);
  expect(playerBody).toBeGreaterThan(entryPipeShaft);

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

test("keeps clouds out of the dungeon and water while retaining outdoor skies", () => {
  const cloudY = 54 + ((80 / 740) % 3) * 18;
  for (const [index] of LEVELS.entries()) {
    const context = makeContext();
    const state = createGameState();
    state.campaign.levelIndex = index;

    drawPlatformerScene(context, 960, 540, state);

    const hasCloud = vi
      .mocked(context.fillRect)
      .mock.calls.some(
        ([x, y, width, height]) =>
          x === 80 && y === cloudY + 12 && width === 104 && height === 16,
      );
    expect(hasCloud).toBe(index !== 1 && index !== 2);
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
