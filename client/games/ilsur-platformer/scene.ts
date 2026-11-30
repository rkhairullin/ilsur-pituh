import { VIEW_HEIGHT, VIEW_WIDTH, type GameState } from "./game.js";
import { currentLevel } from "./campaign.js";

export function drawPlatformerScene(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GameState,
) {
  const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
  const offsetX = (width - VIEW_WIDTH * scale) / 2;
  const offsetY = (height - VIEW_HEIGHT * scale) / 2;

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(offsetX, offsetY);
  context.scale(scale, scale);
  const level = currentLevel(state.campaign);
  const backgrounds: Record<typeof level.palette, string> = {
    meadow: "#28485d",
    dungeon: "#241b3d",
    water: "#174c68",
    mountains: "#51375d",
    boss: "#421d45",
  };
  context.fillStyle = backgrounds[level.palette];
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  context.save();
  context.translate(
    state.cameraX ? -state.cameraX : 0,
    state.cameraY ? -state.cameraY : 0,
  );

  const scenery: Record<typeof level.palette, string> = {
    meadow: "#397064",
    dungeon: "#392e52",
    water: "#236783",
    mountains: "#684e73",
    boss: "#5a2b55",
  };
  context.fillStyle = scenery[level.palette];
  for (let x = 120; x < level.worldWidth; x += 620) {
    if (level.palette === "mountains") {
      const peakY = 82 + ((x / 620) % 3) * 24;
      for (let row = 0; row < 7; row += 1) {
        context.fillRect(x + row * 18, peakY + row * 19, 250 - row * 36, 20);
      }
    } else if (level.palette === "meadow") {
      const hillY = 374 + ((x / 620) % 2) * 24;
      context.fillRect(x, hillY + 24, 190, 70);
      context.fillRect(x + 22, hillY, 142, 94);
      context.fillRect(x + 44, hillY - 14, 96, 108);
      context.fillStyle = "#4b8a59";
      context.fillRect(x + 18, hillY + 18, 8, 8);
      context.fillRect(x + 152, hillY + 40, 8, 8);
      context.fillStyle = scenery[level.palette];
    } else if (level.palette === "water") {
      const waveY = 210 + ((x / 620) % 3) * 38;
      context.fillRect(x, waveY, 190, 8);
      context.fillRect(x + 46, waveY + 20, 140, 6);
      context.fillRect(x + 8, waveY + 38, 92, 6);
    } else if (level.palette === "dungeon") {
      context.fillRect(x + 16, 210, 26, 192);
      context.fillRect(x + 6, 198, 46, 14);
      context.fillRect(x + 144, 244, 22, 158);
      context.fillRect(x + 136, 232, 38, 12);
      context.fillStyle = "#4c4165";
      context.fillRect(x + 18, 300, 22, 8);
      context.fillRect(x + 146, 332, 18, 8);
      context.fillStyle = scenery[level.palette];
    } else {
      context.fillRect(x + 8, 212, 46, 190);
      context.fillRect(x, 200, 62, 16);
      context.fillRect(x + 130, 256, 50, 146);
      context.fillRect(x + 122, 244, 66, 16);
    }
  }

  const cloudColor = level.palette === "boss" ? "#76466e" : "#42627a";
  context.fillStyle = cloudColor;
  for (let x = 80; x < level.worldWidth; x += 740) {
    const cloudY = 54 + ((x / 740) % 3) * 18;
    context.fillRect(x, cloudY + 12, 104, 16);
    context.fillRect(x + 18, cloudY, 68, 30);
    context.fillRect(x + 34, cloudY - 8, 34, 10);
  }

  const groundColors: Record<typeof level.palette, string> = {
    meadow: "#417c4e",
    dungeon: "#38284e",
    water: "#1b6179",
    mountains: "#65436e",
    boss: "#57234e",
  };
  const groundTopColors: Record<typeof level.palette, string> = {
    meadow: "#9be56f",
    dungeon: "#a884b7",
    water: "#62d9dc",
    mountains: "#d79b6b",
    boss: "#ed5c85",
  };
  for (const platform of level.platforms) {
    context.fillStyle =
      platform.y === level.groundY ? groundColors[level.palette] : "#62d9dc";
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle =
      platform.y === level.groundY ? groundTopColors[level.palette] : "#f4cb62";
    context.fillRect(platform.x, platform.y, platform.width, 8);
  }

  for (const boat of state.movingPlatforms) {
    context.fillStyle = "#9e6044";
    context.fillRect(boat.x, boat.y, boat.width, 14);
    context.fillStyle = "#e3a45e";
    context.fillRect(boat.x + 8, boat.y + 3, boat.width - 16, 4);
    context.fillStyle = "#5d4565";
    context.fillRect(boat.x + 18, boat.y + 14, 8, 8);
    context.fillRect(boat.x + boat.width - 26, boat.y + 14, 8, 8);
  }

  for (const brick of level.bricks) {
    if (state.brokenBricks.includes(brick.id)) continue;
    context.fillStyle = "#ba633f";
    context.fillRect(brick.x, brick.y, brick.width, brick.height);
    context.fillStyle = "#f0a15b";
    context.fillRect(brick.x + 2, brick.y + 3, brick.width - 4, 4);
    context.fillStyle = "#743853";
    context.fillRect(brick.x, brick.y + brick.height - 5, brick.width, 5);
  }

  for (const coin of state.coinPickups) {
    context.fillStyle = "#f4cb62";
    context.fillRect(coin.x + 4, coin.y, 12, 24);
    context.fillStyle = "#fff7fc";
    context.fillRect(coin.x + 8, coin.y + 4, 4, 7);
  }

  for (const flower of level.fireFlowerPickups) {
    if (state.collectedFlowers.includes(flower.id)) continue;
    context.fillStyle = "#f4cb62";
    context.fillRect(flower.x + 12, flower.y + 12, 12, 20);
    context.fillStyle = "#ed5c64";
    context.fillRect(flower.x + 2, flower.y + 4, 12, 12);
    context.fillRect(flower.x + 22, flower.y + 4, 12, 12);
    context.fillStyle = "#fff7fc";
    context.fillRect(flower.x + 12, flower.y, 12, 12);
  }

  for (const enemy of state.enemies) {
    context.fillStyle = enemy.kind === "boss" ? "#8e3855" : "#8d5b39";
    context.fillRect(enemy.x, enemy.y + 10, enemy.width, enemy.height - 10);
    context.fillStyle = enemy.kind === "boss" ? "#d55a6a" : "#c78652";
    context.fillRect(enemy.x + 4, enemy.y, enemy.width - 8, 22);
    context.fillStyle = "#fff7fc";
    context.fillRect(enemy.x + 9, enemy.y + 11, 7, 7);
    context.fillRect(enemy.x + enemy.width - 16, enemy.y + 11, 7, 7);
    context.fillStyle = "#251137";
    context.fillRect(enemy.x + 11, enemy.y + 13, 3, 4);
    context.fillRect(enemy.x + enemy.width - 14, enemy.y + 13, 3, 4);
    if (enemy.kind === "boss") {
      context.fillStyle = "#f4cb62";
      context.fillRect(enemy.x + 12, enemy.y - 8, 12, 10);
      context.fillRect(enemy.x + 38, enemy.y - 14, 14, 16);
      context.fillRect(enemy.x + 68, enemy.y - 8, 12, 10);
      context.fillStyle = "#251137";
      context.fillRect(enemy.x + 4, enemy.y - 24, 84, 6);
      context.fillStyle = "#ed5c64";
      context.fillRect(enemy.x + 6, enemy.y - 22, 80 * (enemy.health / 6), 2);
    }
  }

  for (const particle of state.particles) {
    context.fillStyle = "#df8451";
    context.fillRect(particle.x - 6, particle.y - 6, 12, 12);
    context.fillStyle = "#f4cb62";
    context.fillRect(particle.x - 4, particle.y - 4, 8, 3);
  }

  for (const pickup of level.growthPickups) {
    if (state.collectedGrowth.includes(pickup.id)) continue;
    context.fillStyle = "#9be56f";
    context.fillRect(pickup.x, pickup.y + 10, 30, 24);
    context.fillStyle = "#f4cb62";
    context.fillRect(pickup.x + 6, pickup.y, 18, 16);
    context.fillStyle = "#fff7fc";
    context.fillRect(pickup.x + 12, pickup.y + 5, 4, 5);
  }

  if (level.secretRoom) {
    const room = level.secretRoom;
    context.fillStyle = "#171327";
    context.fillRect(
      room.entryX,
      room.floorY + 24,
      room.exitX - room.entryX,
      150,
    );
    context.fillStyle = "#62d9dc";
    context.fillRect(
      room.entryX,
      room.floorY + 24,
      room.exitX - room.entryX,
      6,
    );
    for (let x = room.entryX + 70; x < room.exitX - 25; x += 90) {
      context.fillStyle = "#f4cb62";
      context.fillRect(x - 9, room.floorY, 18, 18);
      context.fillStyle = "#fff7fc";
      context.fillRect(x - 3, room.floorY + 4, 6, 6);
    }
  }

  for (const [index, checkpoint] of level.checkpoints.entries()) {
    if (index === 0) continue;
    context.fillStyle =
      index <= state.campaign.checkpointIndex ? "#f4cb62" : "#8c6698";
    context.fillRect(checkpoint.x, level.groundY - 74, 6, 74);
    context.fillRect(checkpoint.x + 6, level.groundY - 74, 36, 20);
  }
  context.fillStyle = "#62d9dc";
  context.fillRect(level.exitX - 60, level.groundY - 90, 8, 90);
  context.fillRect(level.exitX - 52, level.groundY - 90, 50, 32);

  for (const projectile of state.projectiles) {
    context.fillStyle = "#f4cb62";
    context.fillRect(projectile.x - 7, projectile.y - 4, 14, 8);
  }

  const player = state.player;
  const headHeight = player.crouched ? 20 : player.size === "small" ? 24 : 38;
  const bodyTop = player.y + headHeight;
  context.fillStyle =
    player.size === "fire"
      ? "#f27b48"
      : player.size === "large"
        ? "#9be56f"
        : "#f4cb62";
  context.fillRect(
    player.x + 3,
    bodyTop,
    player.width - 6,
    player.height - headHeight,
  );
  context.fillStyle = "#f3ecf6";
  context.fillRect(player.x + 5, player.y, player.width - 10, headHeight);
  context.fillStyle = "#dc4c9b";
  context.fillRect(player.x + 8, player.y - 8, 6, 10);
  context.fillRect(player.x + 18, player.y - 12, 6, 14);
  context.fillRect(player.x + 28, player.y - 8, 6, 10);
  context.fillStyle = "#251137";
  const eyeX = player.facing === 1 ? player.x + 28 : player.x + 10;
  context.fillRect(eyeX, player.y + 12, 5, 5);

  context.restore();
  context.restore();
}
