import {
  FLAGPOLE_HEIGHT,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type GameState,
} from "./game.js";
import {
  currentLevel,
  levelGoalLayout,
  type PipeDefinition,
} from "./campaign.js";

function drawPipe(context: CanvasRenderingContext2D, pipe: PipeDefinition) {
  const rimHeight = 14;
  context.fillStyle = "#14562f";
  context.fillRect(
    pipe.x + 4,
    pipe.y + rimHeight,
    pipe.width - 8,
    pipe.height - rimHeight,
  );
  context.fillStyle = "#238443";
  context.fillRect(
    pipe.x + 9,
    pipe.y + rimHeight,
    pipe.width - 18,
    pipe.height - rimHeight,
  );
  context.fillStyle = "#0f4829";
  context.fillRect(pipe.x + 13, pipe.y + rimHeight, 5, pipe.height - rimHeight);
  context.fillStyle = "#55bd52";
  context.fillRect(pipe.x, pipe.y, pipe.width, rimHeight);
  context.fillRect(pipe.x - 5, pipe.y - 6, pipe.width + 10, 8);
  context.fillStyle = "#84df65";
  context.fillRect(pipe.x + 8, pipe.y + 2, pipe.width - 16, 4);
}

function drawPlayer(
  context: CanvasRenderingContext2D,
  state: GameState,
  showDefeatEyes = false,
) {
  const player = state.player;
  const headHeight = player.crouched ? 20 : player.size === "small" ? 24 : 38;
  const bodyColor =
    player.size === "fire"
      ? "#f27b48"
      : player.size === "large"
        ? "#9be56f"
        : "#f4cb62";
  const walking =
    !state.reducedMotion &&
    player.grounded &&
    !player.crouched &&
    Math.abs(player.velocityX) > 10;
  const stride = walking ? Math.sin(state.worldTime * 14) * 5 : 0;
  context.fillStyle = bodyColor;
  context.fillRect(
    player.x + 8,
    player.y + headHeight + 7,
    player.width - 16,
    Math.max(8, player.height - headHeight - 21),
  );
  if (!player.crouched) {
    context.fillRect(
      player.x + 2,
      player.y + headHeight + 9 + stride * 0.45,
      8,
      16,
    );
    context.fillRect(
      player.x + player.width - 10,
      player.y + headHeight + 9 - stride * 0.45,
      8,
      16,
    );
    context.fillRect(
      player.x + 7 + stride,
      player.y + player.height - 18,
      11,
      18,
    );
    context.fillRect(
      player.x + player.width - 18 - stride,
      player.y + player.height - 18,
      11,
      18,
    );
  }
  context.fillStyle = "#f3ecf6";
  context.fillRect(player.x + 5, player.y, player.width - 10, headHeight);
  context.fillStyle = "#dc4c9b";
  context.fillRect(player.x + 8, player.y - 8, 6, 10);
  context.fillRect(player.x + 18, player.y - 12, 6, 14);
  context.fillRect(player.x + 28, player.y - 8, 6, 10);
  context.fillStyle = "#251137";
  const eyeX = player.facing === 1 ? player.x + 28 : player.x + 10;
  context.fillRect(eyeX, player.y + 12, 5, 5);
  if (showDefeatEyes) {
    context.fillStyle = "#f3ecf6";
    context.fillRect(player.x + 8, player.y + 12, 8, 4);
    context.fillRect(player.x + 25, player.y + 12, 8, 4);
  }
}

function drawCastle(
  context: CanvasRenderingContext2D,
  groundY: number,
  left: number,
  width: number,
  tiers: number,
  wall: string,
  shadow: string,
  trim: string,
  window: string,
  palette: "meadow" | "dungeon" | "water" | "mountains" | "boss",
) {
  const baseHeight = 72;
  const wallTop = groundY - baseHeight;
  context.fillStyle = shadow;
  context.fillRect(left - 5, wallTop - 3, width + 10, baseHeight + 3);
  context.fillStyle = wall;
  context.fillRect(left, wallTop, width, baseHeight);

  for (let row = 1; row < 4; row += 1) {
    const y = wallTop + row * 18;
    context.fillStyle = shadow;
    context.fillRect(left + 4, y, width - 8, 3);
    context.fillStyle = shadow;
    const offset = row % 2 === 0 ? 10 : 24;
    for (let x = left + offset; x < left + width - 8; x += 38) {
      context.fillRect(x, y - 15, 3, 18);
    }
  }

  const sideTowerWidth = 30;
  for (const towerX of [left + 12, left + width - sideTowerWidth - 12]) {
    context.fillStyle = wall;
    context.fillRect(towerX, wallTop - 24, sideTowerWidth, 28);
    context.fillStyle = trim;
    for (let crenel = 0; crenel < 3; crenel += 1) {
      context.fillRect(towerX + crenel * 12, wallTop - 30, 8, 8);
    }
  }

  const towerBaseWidth = Math.min(94, 54 + tiers * 8);
  const towerCenter = left + width * 0.48;
  for (let tier = 0; tier < tiers; tier += 1) {
    const tierWidth = towerBaseWidth - tier * 8;
    const tierX = towerCenter - tierWidth / 2;
    const tierTop = wallTop - (tier + 1) * 27;
    context.fillStyle = shadow;
    context.fillRect(tierX - 3, tierTop - 2, tierWidth + 6, 29);
    context.fillStyle = wall;
    context.fillRect(tierX, tierTop, tierWidth, 27);
    context.fillStyle = trim;
    context.fillRect(tierX, tierTop, tierWidth, 4);
    context.fillRect(tierX + 8, tierTop - 7, 9, 8);
    context.fillRect(tierX + tierWidth - 17, tierTop - 7, 9, 8);
    context.fillStyle = window;
    context.fillRect(towerCenter - 4, tierTop + 12, 8, 11);
  }

  if (palette === "dungeon") {
    context.fillStyle = trim;
    context.fillRect(left + 8, groundY - 7, width - 16, 4);
  } else if (palette === "water") {
    context.fillStyle = trim;
    context.fillRect(left + 8, wallTop + 10, width - 16, 4);
    context.fillRect(left + 18, wallTop + 26, width - 36, 3);
    for (let x = left + 18; x < left + width - 34; x += 42) {
      context.fillRect(x + 7, wallTop + 44, 15, 4);
      context.fillRect(x + 10, wallTop + 39, 9, 5);
      context.fillRect(x + 13, wallTop + 34, 3, 5);
    }
  } else if (palette === "mountains") {
    context.fillStyle = trim;
    context.fillRect(left + 4, wallTop - 3, width - 8, 5);
  }

  const doorX = left + width - 48;
  context.fillStyle = trim;
  context.fillRect(doorX - 3, groundY - 58, 42, 58);
  context.fillStyle = shadow;
  context.fillRect(doorX, groundY - 54, 36, 54);
  context.fillStyle = window;
  context.fillRect(doorX + 25, groundY - 28, 4, 4);
}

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
  const goal = levelGoalLayout(level, state.campaign.levelIndex);
  if (state.pipeSecretRoom) {
    const room = state.pipeSecretRoom;
    const roomColors: Record<typeof level.palette, [string, string, string]> = {
      meadow: ["#101d35", "#273858", "#73b85b"],
      dungeon: ["#100d20", "#302548", "#9e79b3"],
      water: ["#082f4d", "#105b77", "#53c9d2"],
      mountains: ["#211536", "#4c3157", "#d09b68"],
      boss: ["#211331", "#57234e", "#ed5c85"],
    };
    const [sky, wall, floor] = roomColors[level.palette];
    context.fillStyle = sky;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    context.save();
    context.translate(-state.cameraX, -state.cameraY);
    context.fillStyle = wall;
    context.fillRect(0, 0, room.roomWidth, room.floorY + 180);
    context.fillStyle = "rgba(255,255,255,0.08)";
    for (let x = 80; x < room.roomWidth; x += 260) {
      context.fillRect(x, 130 + ((x / 260) % 3) * 34, 78, 6);
      context.fillRect(x + 42, 190 + ((x / 260) % 2) * 28, 36, 5);
    }
    context.fillStyle = floor;
    context.fillRect(0, room.floorY, room.roomWidth, 180);
    context.fillStyle = "#183a3b";
    context.fillRect(0, room.floorY, room.roomWidth, 10);
    for (const platform of room.platforms) {
      context.fillStyle = "#574b65";
      context.fillRect(platform.x, platform.y, platform.width, platform.height);
      context.fillStyle = floor;
      context.fillRect(platform.x, platform.y, platform.width, 7);
    }
    for (const coin of room.coins) {
      context.fillStyle = "#f4cb62";
      context.fillRect(coin.x + 4, coin.y, 12, 24);
      context.fillStyle = "#fff7fc";
      context.fillRect(coin.x + 8, coin.y + 4, 4, 7);
    }
    for (const [id, x] of [
      ["secret-room-entry-pipe", room.entryPipeX],
      ["secret-room-exit-pipe", room.exitPipeX],
    ] as const) {
      drawPipe(context, {
        id,
        kind: "plain",
        x,
        y: room.floorY - room.entryPipeHeight,
        width: room.entryPipeWidth,
        height: room.entryPipeHeight,
      });
    }
    drawPlayer(context, state);
    context.restore();
    context.restore();
    return;
  }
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

  if (level.palette !== "dungeon" && level.palette !== "water") {
    const cloudColor = level.palette === "boss" ? "#76466e" : "#42627a";
    context.fillStyle = cloudColor;
    for (let x = 80; x < level.worldWidth; x += 740) {
      const cloudY = 54 + ((x / 740) % 3) * 18;
      context.fillRect(x, cloudY + 12, 104, 16);
      context.fillRect(x + 18, cloudY, 68, 30);
      context.fillRect(x + 34, cloudY - 8, 34, 10);
    }
  }

  if (level.waterSurfaceY !== null) {
    context.fillStyle = "rgba(127, 224, 235, 0.14)";
    context.fillRect(0, 0, level.worldWidth, level.waterSurfaceY);
    context.fillStyle = "#8be8ed";
    for (let x = 0; x < level.worldWidth; x += 84) {
      const y =
        level.waterSurfaceY + Math.sin((x + state.worldTime * 24) / 55) * 4;
      context.fillRect(x, y, 58, 5);
    }
    context.fillStyle = "rgba(139, 232, 237, 0.28)";
    for (let x = 160; x < level.worldWidth; x += 620) {
      context.fillRect(x, level.waterSurfaceY + 58, 74, 5);
      context.fillRect(x + 120, level.waterSurfaceY + 106, 44, 4);
    }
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

  for (const pipe of level.pipes) drawPipe(context, pipe);

  for (const boat of state.movingPlatforms) {
    context.fillStyle = "#9e6044";
    context.fillRect(boat.x, boat.y, boat.width, 14);
    context.fillStyle = "#e3a45e";
    context.fillRect(boat.x + 8, boat.y + 3, boat.width - 16, 4);
    context.fillStyle = "#5d4565";
    context.fillRect(boat.x + 18, boat.y + 14, 8, 8);
    context.fillRect(boat.x + boat.width - 26, boat.y + 14, 8, 8);
  }

  for (const hazard of level.fireHazards) {
    const phase =
      (((state.worldTime + hazard.phaseSeconds) % hazard.periodSeconds) +
        hazard.periodSeconds) %
      hazard.periodSeconds;
    const active = phase < hazard.activeSeconds;
    const angle = state.worldTime * 2.4 + hazard.phaseSeconds;
    const endX = hazard.x + Math.cos(angle) * hazard.length;
    const endY = hazard.y + Math.sin(angle) * hazard.length;
    context.fillStyle = active ? "#ff7b4c" : "#946f59";
    for (let bead = 1; bead <= 5; bead += 1) {
      const progress = bead / 5;
      context.fillRect(
        hazard.x + (endX - hazard.x) * progress - 7,
        hazard.y + (endY - hazard.y) * progress - 7,
        14,
        14,
      );
    }
    context.fillStyle = "#f4cb62";
    context.fillRect(hazard.x - 8, hazard.y - 8, 16, 16);
  }

  for (const brick of level.bricks) {
    if (state.brokenBricks.includes(brick.id) || brick.x >= goal.flagX) {
      continue;
    }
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

  const showLevelActors = state.ending !== "timeBonus";
  for (const enemy of showLevelActors
    ? [...state.enemies, ...state.defeatedEnemies]
    : []) {
    if (!enemy.visible) {
      if (enemy.kind === "burrower" && enemy.windupSeconds > 0) {
        context.fillStyle = "#d79a58";
        context.fillRect(enemy.x + 3, level.groundY - 8, 14, 8);
        context.fillRect(enemy.x + 24, level.groundY - 12, 14, 12);
        context.fillStyle = "#f4cb62";
        context.fillRect(enemy.x + 18, level.groundY - 18, 5, 5);
      }
      continue;
    }
    const colors = {
      walker: ["#56515e", "#aaa0b2"],
      thrower: ["#5a4665", "#d278a5"],
      flyer: ["#435879", "#f4cb62"],
      burrower: ["#755039", "#d79a58"],
      armored: ["#4e666b", "#62d9dc"],
      fish: ["#316d83", "#67deef"],
      jellyfish: ["#5b467e", "#e98dda"],
      "pipe-flower": ["#43804a", "#ef668e"],
      boss: ["#4e4854", "#aaa0b2"],
    } as const;
    const [body, accent] = colors[enemy.kind];
    context.fillStyle =
      enemy.flashSeconds > 0
        ? "#fff7fc"
        : enemy.kind === "boss" && enemy.vulnerableSeconds > 0
          ? "#ed5c85"
          : body;
    if (enemy.kind === "pipe-flower") {
      const petalLift = state.reducedMotion ? 0 : Math.sin(enemy.age * 7) * 2;
      context.fillStyle = "#238443";
      context.fillRect(enemy.x + 16, enemy.y + 18, 10, 24);
      context.fillStyle = accent;
      context.fillRect(enemy.x + 3, enemy.y + 10 + petalLift, 12, 11);
      context.fillRect(enemy.x + 27, enemy.y + 10 - petalLift, 12, 11);
      context.fillRect(enemy.x + 10, enemy.y + 3 + petalLift, 22, 20);
      context.fillStyle = "#f4cb62";
      context.fillRect(enemy.x + 17, enemy.y + 8, 8, 9);
      context.fillStyle = "#251137";
      context.fillRect(enemy.x + 14, enemy.y + 10, 3, 4);
      context.fillRect(enemy.x + 25, enemy.y + 10, 3, 4);
      continue;
    }
    if (enemy.kind === "fish") {
      const tailWag = state.reducedMotion ? 0 : Math.sin(enemy.age * 12) * 3;
      context.fillRect(enemy.x, enemy.y + 8, enemy.width, enemy.height - 16);
      context.fillRect(
        enemy.direction === 1 ? enemy.x - 10 : enemy.x + enemy.width,
        enemy.y + 12 + tailWag,
        10,
        enemy.height - 24,
      );
    } else if (enemy.kind === "jellyfish") {
      const tentacleWag = state.reducedMotion ? 0 : Math.sin(enemy.age * 8) * 3;
      context.fillRect(enemy.x + 2, enemy.y, enemy.width - 4, 24);
      context.fillRect(
        enemy.x + 4,
        enemy.y + 20 + tentacleWag,
        6,
        enemy.height - 20,
      );
      context.fillRect(enemy.x + 16, enemy.y + 20, 6, enemy.height - 20);
      context.fillRect(
        enemy.x + 28,
        enemy.y + 20 - tentacleWag,
        6,
        enemy.height - 20,
      );
    } else {
      context.fillRect(enemy.x, enemy.y + 10, enemy.width, enemy.height - 10);
    }
    context.fillStyle = accent;
    if (enemy.kind === "armored") {
      context.fillRect(
        enemy.x + 4,
        enemy.y + 4,
        enemy.width - 8,
        enemy.height - 8,
      );
      context.fillStyle = "#e8eef0";
      context.fillRect(enemy.x + 10, enemy.y + 11, 5, 5);
      context.fillRect(enemy.x + 26, enemy.y + 11, 5, 5);
    } else if (enemy.kind === "flyer") {
      const wingLift = state.reducedMotion ? 0 : Math.sin(enemy.age * 14) * 5;
      context.fillRect(enemy.x - 8, enemy.y + 12 + wingLift, 12, 9);
      context.fillRect(
        enemy.x + enemy.width - 4,
        enemy.y + 12 - wingLift,
        12,
        9,
      );
      context.fillRect(enemy.x + 4, enemy.y, enemy.width - 8, 22);
    } else if (enemy.kind !== "fish" && enemy.kind !== "jellyfish") {
      context.fillRect(enemy.x + 4, enemy.y, enemy.width - 8, 22);
    }
    if (!["armored", "fish", "jellyfish"].includes(enemy.kind)) {
      context.fillStyle = "#fff7fc";
      context.fillRect(enemy.x + 9, enemy.y + 11, 7, 7);
      context.fillRect(enemy.x + enemy.width - 16, enemy.y + 11, 7, 7);
      context.fillStyle = "#251137";
      context.fillRect(enemy.x + 11, enemy.y + 13, 3, 4);
      context.fillRect(enemy.x + enemy.width - 14, enemy.y + 13, 3, 4);
    }
    if (["thrower", "jellyfish", "boss"].includes(enemy.kind)) {
      context.fillStyle = enemy.windupSeconds > 0 ? "#f4cb62" : accent;
      context.fillRect(enemy.x + enemy.width / 2 - 4, enemy.y - 7, 8, 7);
    }
    if (enemy.health > 1) {
      context.fillStyle = "#251137";
      context.fillRect(enemy.x + 2, enemy.y - 8, enemy.width - 4, 4);
      context.fillStyle = accent;
      context.fillRect(
        enemy.x + 3,
        enemy.y - 7,
        (enemy.width - 6) * (enemy.health / (enemy.kind === "boss" ? 6 : 3)),
        2,
      );
    }
    if (enemy.kind === "boss") {
      context.fillStyle = "#f4cb62";
      context.fillRect(enemy.x + 12, enemy.y - 8, 12, 10);
      context.fillRect(enemy.x + 38, enemy.y - 14, 14, 16);
      context.fillRect(enemy.x + 68, enemy.y - 8, 12, 10);
      context.fillStyle = "#ed5c64";
      context.fillRect(enemy.x + 42, enemy.y + 30, 8, 28);
    }
    if (
      !state.reducedMotion &&
      ["walker", "thrower", "burrower", "armored", "boss"].includes(enemy.kind)
    ) {
      const step = Math.sin(enemy.age * 12) * 3;
      context.fillStyle = "#251137";
      context.fillRect(enemy.x + 7 + step, enemy.y + enemy.height - 5, 12, 5);
      context.fillRect(
        enemy.x + enemy.width - 19 - step,
        enemy.y + enemy.height - 5,
        12,
        5,
      );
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

  for (const [index, checkpoint] of level.checkpoints.entries()) {
    if (index === 0) continue;
    context.fillStyle =
      index <= state.campaign.checkpointIndex ? "#f4cb62" : "#8c6698";
    context.fillRect(checkpoint.x, level.groundY - 74, 6, 74);
    context.fillRect(checkpoint.x + 6, level.groundY - 74, 36, 20);
  }
  drawCastle(
    context,
    level.groundY,
    goal.castleLeft,
    goal.castle.width,
    goal.castle.tiers,
    goal.castle.wall,
    goal.castle.shadow,
    goal.castle.trim,
    goal.castle.window,
    level.palette,
  );

  context.fillStyle = goal.castle.shadow;
  context.fillRect(goal.flagX - 8, level.groundY - 8, 22, 8);
  context.fillStyle = goal.castle.trim;
  context.fillRect(goal.flagX - 4, level.groundY - 6, 14, 6);
  context.fillStyle = "#438b62";
  context.fillRect(
    goal.flagX,
    level.groundY - FLAGPOLE_HEIGHT,
    7,
    FLAGPOLE_HEIGHT,
  );
  context.fillStyle = goal.castle.trim;
  context.fillRect(goal.flagX - 3, level.groundY - FLAGPOLE_HEIGHT - 7, 13, 8);
  const flagHeight =
    state.ending === "flag" || state.ending === "slide"
      ? state.flagHeight
      : FLAGPOLE_HEIGHT;
  const flagTop = level.groundY - flagHeight - 42;
  const wave =
    state.ending === "flag" && !state.reducedMotion
      ? Math.sin(state.worldTime * 12) * 3
      : 0;
  for (let row = 0; row < 6; row += 1) {
    context.fillStyle = goal.castle.flag;
    context.fillRect(goal.flagX + 7 + wave, flagTop + row * 6, 52 - row * 7, 6);
  }
  context.fillStyle = goal.castle.flagMark;
  context.fillRect(goal.flagX + 20 + wave, flagTop + 13, 10, 10);
  context.fillRect(goal.flagX + 22 + wave, flagTop + 10, 6, 16);

  for (const projectile of showLevelActors ? state.projectiles : []) {
    context.fillStyle = "#f4cb62";
    context.fillRect(projectile.x - 7, projectile.y - 4, 14, 8);
  }

  for (const projectile of showLevelActors ? state.enemyProjectiles : []) {
    context.fillStyle =
      projectile.kind === "fire"
        ? "#ff7b4c"
        : projectile.kind === "bubble"
          ? "#8be8ed"
          : "#f2e6f3";
    context.fillRect(projectile.x - 7, projectile.y - 5, 14, 10);
    context.fillStyle = projectile.kind === "fire" ? "#f4cb62" : "#ffffff";
    context.fillRect(projectile.x - 3, projectile.y - 4, 5, 4);
  }

  for (const bubble of state.airBubbles) {
    context.fillStyle = "rgba(139, 232, 237, 0.72)";
    context.fillRect(
      bubble.x - bubble.size / 2,
      bubble.y,
      bubble.size,
      bubble.size,
    );
    context.fillStyle = "#fff7fc";
    context.fillRect(
      bubble.x - bubble.size / 2 + 1,
      bubble.y + 1,
      Math.max(2, bubble.size / 3),
      2,
    );
  }

  if (state.ending !== "timeBonus") {
    drawPlayer(
      context,
      state,
      state.ending === "death" || state.ending === "defeat",
    );
  }

  if (state.ending === "death" || state.ending === "defeat") {
    const fadeIn = Math.max(
      0,
      1 - state.endingSeconds / (state.reducedMotion ? 0.08 : 0.22),
    );
    context.fillStyle = `rgba(18, 9, 29, ${0.34 * fadeIn})`;
    context.fillRect(state.cameraX, 0, VIEW_WIDTH, VIEW_HEIGHT);
    context.fillStyle = "#fff7fc";
    context.fillRect(state.cameraX + VIEW_WIDTH / 2 - 102, 80, 204, 42);
    context.fillStyle = "#dc4c9b";
    context.fillRect(state.cameraX + VIEW_WIDTH / 2 - 94, 88, 188, 26);
    context.fillStyle = "#fff7fc";
    context.font = "bold 18px sans-serif";
    context.textAlign = "center";
    context.fillText("ЖИЗНЬ ПОТЕРЯНА", state.cameraX + VIEW_WIDTH / 2, 108);
  }

  context.restore();
  context.restore();
}
