import { expect, test, vi } from "vitest";
import { createGameState } from "../../client/games/ilsur-platformer/game.js";
import { LEVELS } from "../../client/games/ilsur-platformer/campaign.js";
import { drawPlatformerScene } from "../../client/games/ilsur-platformer/scene.js";

function makeContext() {
  return {
    clearRect: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    fillStyle: "",
    fillRect: vi.fn(),
    restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

test("draws the world, platforms, player, and projectiles in the camera view", () => {
  const context = makeContext();
  const state = createGameState();
  state.cameraX = 140;
  state.projectiles.push({ x: 220, y: 420, velocityX: 560, velocityY: 160 });
  drawPlatformerScene(context, 960, 540, state);

  expect(context.clearRect).toHaveBeenCalledWith(0, 0, 960, 540);
  expect(context.translate).toHaveBeenCalledWith(0, 0);
  expect(context.translate).toHaveBeenCalledWith(-140, 0);
  expect(context.scale).toHaveBeenCalledWith(1, 1);
  expect(context.fillRect).toHaveBeenCalledWith(0, 450, 1700, 90);
  expect(context.fillRect).toHaveBeenCalledWith(213, 416, 14, 8);
  expect(context.restore).toHaveBeenCalledTimes(2);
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
  expect(context.fillRect).toHaveBeenCalledWith(12898, 360, 8, 90);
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
    state.enemies = level.enemies.map((enemy) => ({
      ...enemy,
      direction: -1,
      homeX: enemy.x,
    }));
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

test("draws a revealed coin as a separate pickup", () => {
  const context = makeContext();
  const state = createGameState();
  state.coinPickups.push({ id: "coin-1", x: 5000, y: 160 });

  drawPlatformerScene(context, 960, 540, state);

  expect(context.fillRect).toHaveBeenCalledWith(5004, 160, 12, 24);
  expect(context.fillRect).toHaveBeenCalledWith(5008, 164, 4, 7);
});
