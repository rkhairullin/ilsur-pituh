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

type ArtAtlas = "player" | "player-walk" | "enemies" | "items" | "castles";

const atlasUrls: Record<ArtAtlas, string> = {
  player: new URL("./assets/art/player-atlas.webp", import.meta.url).href,
  "player-walk": new URL("./assets/art/player-walk-atlas.webp", import.meta.url)
    .href,
  enemies: new URL("./assets/art/enemy-atlas.webp", import.meta.url).href,
  items: new URL("./assets/art/item-atlas.webp", import.meta.url).href,
  castles: new URL("./assets/art/castle-atlas.webp", import.meta.url).href,
};
const atlasCache = new Map<ArtAtlas, HTMLImageElement>();
export const MOBILE_CANVAS_OBJECT_POSITION_Y = 0.6;

export function mobileCanvasCameraY(
  sceneWidth: number,
  sceneHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  floorY: number,
  playerTop?: number,
  playerBottom?: number,
  floorMarginPixels = 30,
): number | undefined {
  if (
    sceneWidth <= 0 ||
    sceneHeight <= 0 ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    return undefined;
  }
  const scale = Math.max(sceneWidth / canvasWidth, sceneHeight / canvasHeight);
  const visibleHeight = sceneHeight / scale;
  const verticalOverflow = canvasHeight - visibleHeight;
  if (verticalOverflow <= 0) return undefined;
  const cropTop = verticalOverflow * MOBILE_CANVAS_OBJECT_POSITION_Y;
  const floorMargin = Math.min(floorMarginPixels, sceneHeight * 0.1) / scale;
  const floorCameraY = floorY - cropTop - (visibleHeight - floorMargin);
  if (playerTop !== undefined && playerBottom !== undefined) {
    const topMargin = Math.min(48, sceneHeight * 0.15) / scale;
    const playerScreenTop = playerTop - floorCameraY - cropTop;
    if (playerScreenTop < topMargin) {
      return playerTop - cropTop - topMargin;
    }
    const playerScreenBottom = playerBottom - floorCameraY - cropTop;
    if (playerScreenBottom > visibleHeight - floorMargin) {
      return playerBottom - cropTop - (visibleHeight - floorMargin);
    }
  }
  return floorCameraY;
}

export function canvasCameraY(
  sceneWidth: number,
  sceneHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  floorY: number,
  playerTop: number,
  playerBottom: number,
  currentCameraY: number,
  inSecretRoom: boolean,
): number {
  if (inSecretRoom) return currentCameraY;
  return (
    mobileCanvasCameraY(
      sceneWidth,
      sceneHeight,
      canvasWidth,
      canvasHeight,
      floorY,
      playerTop,
      playerBottom,
    ) ?? 0
  );
}

const atlasContent = {
  player: {
    cellWidth: 256,
    cellHeight: 256,
    bounds: [
      [77, 50, 110, 184],
      [22, 20, 234, 215],
      [0, 20, 177, 215],
      [69, 43, 117, 187],
      [16, 12, 162, 218],
      [15, 13, 199, 218],
    ],
  },
  "player-walk": {
    cellWidth: 256,
    cellHeight: 256,
    bounds: [
      [62, 49, 121, 187],
      [9, 14, 158, 222],
      [0, 14, 197, 222],
      [60, 42, 122, 189],
      [7, 8, 162, 223],
      [2, 10, 193, 222],
    ],
  },
  enemies: {
    cellWidth: 256,
    cellHeight: 512 / 3,
    bounds: [
      [75, 49, 103, 94],
      [42, 43, 154, 103],
      [22, 40, 167, 88],
      [58, 13, 155, 157],
      [40, 13, 144, 96],
      [19, 14, 156, 156],
      [67, 0, 128, 138],
      [0, 0, 256, 161],
      [0, 0, 215, 141],
    ],
  },
} as const;

function getAtlas(name: ArtAtlas) {
  if (typeof Image === "undefined") return undefined;
  let atlas = atlasCache.get(name);
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasUrls[name];
    atlasCache.set(name, atlas);
  }
  return atlas.complete && atlas.naturalWidth > 0 ? atlas : undefined;
}

function drawAtlasRegion(
  context: CanvasRenderingContext2D,
  name: ArtAtlas,
  sourceX: number,
  sourceY: number,
  sourceWidth: number,
  sourceHeight: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const atlas = getAtlas(name);
  if (!atlas || typeof context.drawImage !== "function") return false;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  context.drawImage(
    atlas,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
}

function drawAtlasCell(
  context: CanvasRenderingContext2D,
  name: ArtAtlas,
  column: number,
  row: number,
  columns: number,
  rows: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const atlas = getAtlas(name);
  if (!atlas) return false;
  const content =
    name === "player" || name === "player-walk" || name === "enemies"
      ? atlasContent[name]
      : undefined;
  const bounds = content?.bounds[row * columns + column];
  const cellWidth = atlas.naturalWidth / columns;
  const cellHeight = atlas.naturalHeight / rows;
  if (content && bounds) {
    const [left, top, sourceWidth, sourceHeight] = bounds;
    const trimScaleX = cellWidth / content.cellWidth;
    const trimScaleY = cellHeight / content.cellHeight;
    const trimmedWidth = sourceWidth * trimScaleX;
    const trimmedHeight = sourceHeight * trimScaleY;
    const fittedWidth = (trimmedWidth / trimmedHeight) * height;
    return drawAtlasRegion(
      context,
      name,
      cellWidth * column + left * trimScaleX,
      cellHeight * row + top * trimScaleY,
      trimmedWidth,
      trimmedHeight,
      x + (width - fittedWidth) / 2,
      y,
      fittedWidth,
      height,
    );
  }
  return drawAtlasRegion(
    context,
    name,
    cellWidth * column,
    cellHeight * row,
    cellWidth,
    cellHeight,
    x,
    y,
    width,
    height,
  );
}

function drawPipe(context: CanvasRenderingContext2D, pipe: PipeDefinition) {
  if (
    drawAtlasRegion(
      context,
      "items",
      682,
      46,
      64,
      67,
      pipe.x - 5,
      pipe.y,
      pipe.width + 10,
      pipe.height,
    )
  ) {
    return;
  }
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
  const playerColumn =
    player.size === "fire" ? 2 : player.size === "large" ? 1 : 0;
  const playerRow = player.facing === 1 ? 1 : 0;
  const walking =
    !state.reducedMotion &&
    player.grounded &&
    !player.crouched &&
    Math.abs(player.velocityX) > 10;
  if (walking && getAtlas("player-walk")) {
    const walkFrame = Math.floor((state.worldTime * 14) / Math.PI) % 2;
    context.save();
    if (player.facing === -1) {
      context.translate(player.x * 2 + player.width, 0);
      context.scale(-1, 1);
    }
    const drewWalkingPlayer = drawAtlasCell(
      context,
      "player-walk",
      playerColumn,
      walkFrame,
      3,
      2,
      player.x - 9,
      player.y - 12,
      player.width + 18,
      player.height + 12,
    );
    context.restore();
    if (drewWalkingPlayer) return;
  }
  if (
    drawAtlasCell(
      context,
      "player",
      playerColumn,
      playerRow,
      3,
      2,
      player.x - 9,
      player.y -
        (player.crouched ? 2 : 12) +
        (walking ? Math.sin(state.worldTime * 14) * 1.5 : 0),
      player.width + 18,
      player.height + (player.crouched ? 2 : 12),
    )
  ) {
    return;
  }
  const headHeight = player.crouched ? 20 : player.size === "small" ? 24 : 38;
  const bodyColor =
    player.size === "fire"
      ? "#f27b48"
      : player.size === "large"
        ? "#9be56f"
        : "#f4cb62";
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
  height: number,
  tiers: number,
  wall: string,
  shadow: string,
  trim: string,
  window: string,
  palette: "meadow" | "dungeon" | "water" | "mountains" | "boss",
) {
  const castleIndex = {
    meadow: 0,
    dungeon: 1,
    mountains: 2,
    water: 3,
    boss: 4,
  }[palette];
  if (
    drawAtlasCell(
      context,
      "castles",
      castleIndex % 3,
      Math.floor(castleIndex / 3),
      3,
      2,
      left,
      groundY - height,
      width,
      height,
    )
  ) {
    return;
  }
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
    meadow: "#79c6e6",
    dungeon: "#1d172c",
    water: "#0b4961",
    mountains: "#87b8dd",
    boss: "#2d1730",
  };
  context.fillStyle = backgrounds[level.palette];
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  context.save();
  context.translate(
    state.cameraX ? -state.cameraX : 0,
    state.cameraY ? -state.cameraY : 0,
  );

  const scenery: Record<typeof level.palette, string> = {
    meadow: "#7eb08a",
    dungeon: "#3c2c4b",
    water: "#236783",
    mountains: "#5a7294",
    boss: "#4e2448",
  };
  context.fillStyle = scenery[level.palette];
  for (let x = 120; x < level.worldWidth; x += 620) {
    if (level.palette === "mountains") {
      const peakY = 82 + ((x / 620) % 3) * 24;
      for (let row = 0; row < 7; row += 1) {
        context.fillRect(x + row * 18, peakY + row * 19, 250 - row * 36, 20);
      }
      context.fillStyle = "#dcecf5";
      context.fillRect(x + 78, peakY + 28, 32, 8);
      context.fillRect(x + 96, peakY + 36, 44, 8);
      context.fillStyle = scenery[level.palette];
    } else if (level.palette === "meadow") {
      const hillY = 374 + ((x / 620) % 2) * 24;
      context.fillRect(x, hillY + 24, 190, 70);
      context.fillRect(x + 22, hillY, 142, 94);
      context.fillRect(x + 44, hillY - 14, 96, 108);
      context.fillStyle = "#4b8a59";
      context.fillRect(x + 18, hillY + 18, 8, 8);
      context.fillRect(x + 152, hillY + 40, 8, 8);
      context.fillRect(x + 72, hillY + 53, 7, 7);
      context.fillRect(x + 126, hillY + 24, 6, 6);
      context.fillStyle = "#745238";
      context.fillRect(x + 224, 324, 18, 82);
      context.fillStyle = "#396b4b";
      context.fillRect(x + 196, 298, 74, 42);
      context.fillRect(x + 208, 280, 52, 26);
      context.fillStyle = "#57865a";
      context.fillRect(x + 210, 306, 12, 8);
      context.fillRect(x + 242, 290, 10, 7);
      context.fillStyle = scenery[level.palette];
    } else if (level.palette === "water") {
      const waveY = 210 + ((x / 620) % 3) * 38;
      context.fillRect(x, waveY, 190, 8);
      context.fillRect(x + 46, waveY + 20, 140, 6);
      context.fillRect(x + 8, waveY + 38, 92, 6);
      context.fillStyle = "#3d9a85";
      context.fillRect(x + 210, 350, 7, 52);
      context.fillRect(x + 196, 338, 8, 44);
      context.fillRect(x + 222, 328, 8, 48);
      context.fillStyle = "#69b99a";
      context.fillRect(x + 188, 332, 10, 8);
      context.fillRect(x + 220, 320, 10, 8);
      context.fillStyle = scenery[level.palette];
    } else if (level.palette === "dungeon") {
      context.fillRect(x + 16, 210, 26, 192);
      context.fillRect(x + 6, 198, 46, 14);
      context.fillRect(x + 144, 244, 22, 158);
      context.fillRect(x + 136, 232, 38, 12);
      context.fillStyle = "#4c4165";
      context.fillRect(x + 18, 300, 22, 8);
      context.fillRect(x + 146, 332, 18, 8);
      context.fillStyle = "#d79a58";
      context.fillRect(x + 71, 282, 5, 20);
      context.fillRect(x + 154, 310, 4, 14);
      context.fillStyle = "#daa54e";
      context.fillRect(x + 254, 360, 12, 24);
      context.fillRect(x + 248, 368, 22, 16);
      context.fillStyle = scenery[level.palette];
    } else {
      context.fillRect(x + 8, 212, 46, 190);
      context.fillRect(x, 200, 62, 16);
      context.fillRect(x + 130, 256, 50, 146);
      context.fillRect(x + 122, 244, 66, 16);
      context.fillStyle = "#3f6d59";
      context.fillRect(x + 222, 330, 8, 72);
      context.fillRect(x + 206, 344, 12, 8);
      context.fillRect(x + 230, 358, 12, 8);
      context.fillStyle = scenery[level.palette];
    }
  }

  if (level.palette !== "dungeon" && level.palette !== "water") {
    const cloudColor = level.palette === "boss" ? "#76466e" : "#d8edf3";
    context.fillStyle = cloudColor;
    for (let x = 80; x < level.worldWidth; x += 740) {
      const cloudY = 54 + ((x / 740) % 3) * 18;
      context.fillRect(x, cloudY + 12, 104, 16);
      context.fillRect(x + 18, cloudY, 68, 30);
      context.fillRect(x + 34, cloudY - 8, 34, 10);
    }
  }

  if (level.waterSurfaceY !== null) {
    context.fillStyle = "rgba(127, 224, 235, 0.08)";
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
    mountains: "#59677b",
    boss: "#57234e",
  };
  const groundTopColors: Record<typeof level.palette, string> = {
    meadow: "#9be56f",
    dungeon: "#a884b7",
    water: "#62d9dc",
    mountains: "#b8c5d3",
    boss: "#8f456a",
  };
  const platformTopColors: Record<typeof level.palette, string> = {
    meadow: "#91d66c",
    dungeon: "#987da9",
    water: "#5ac5d4",
    mountains: "#a7bacb",
    boss: "#a44f70",
  };
  const platformColors: Record<typeof level.palette, string> = {
    meadow: "#426e4c",
    dungeon: "#453550",
    water: "#226d82",
    mountains: "#536276",
    boss: "#4b2446",
  };
  for (const platform of level.platforms) {
    const isGround = platform.y === level.groundY;
    context.fillStyle = isGround
      ? groundColors[level.palette]
      : platformColors[level.palette];
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle = isGround
      ? groundTopColors[level.palette]
      : platformTopColors[level.palette];
    context.fillRect(platform.x, platform.y, platform.width, 8);
    const firstTile = Math.max(
      platform.x,
      Math.floor((state.cameraX - platform.x) / 28) * 28 + platform.x,
    );
    const lastTile = Math.min(
      platform.x + platform.width,
      state.cameraX + VIEW_WIDTH + 28,
    );
    context.fillStyle = isGround
      ? platformColors[level.palette]
      : groundColors[level.palette];
    for (let x = firstTile + 8; x < lastTile; x += 28) {
      context.fillRect(x, platform.y + 20 + ((x / 28) % 2) * 12, 8, 5);
      context.fillRect(x + 12, platform.y + 36, 5, 4);
    }
  }

  for (const pipe of level.pipes) drawPipe(context, pipe);

  for (const boat of state.movingPlatforms) {
    if (
      drawAtlasCell(
        context,
        "items",
        0,
        0,
        4,
        4,
        boat.x,
        boat.y - 8,
        boat.width,
        32,
      )
    ) {
      continue;
    }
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
    let drewHazard = false;
    if (getAtlas("items")) {
      context.save();
      context.translate(hazard.x, hazard.y);
      context.rotate(angle);
      context.globalAlpha = active ? 1 : 0.48;
      drewHazard = drawAtlasCell(
        context,
        "items",
        1,
        0,
        4,
        4,
        -hazard.length,
        -22,
        hazard.length * 2,
        44,
      );
      context.restore();
    }
    if (drewHazard) continue;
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
    const cracked = brick.coins > 0;
    const brickSourceX = cracked ? 486 : 405;
    if (
      !drawAtlasRegion(
        context,
        "items",
        brickSourceX,
        47,
        69,
        66,
        brick.x,
        brick.y,
        brick.width,
        brick.height,
      )
    ) {
      context.fillStyle = "#ba633f";
      context.fillRect(brick.x, brick.y, brick.width, brick.height);
      context.fillStyle = "#f0a15b";
      context.fillRect(brick.x + 2, brick.y + 3, brick.width - 4, 4);
      context.fillStyle = "#743853";
      context.fillRect(brick.x, brick.y + brick.height - 5, brick.width, 5);
    }
  }

  for (const coin of state.coinPickups) {
    const frame = Math.floor(state.worldTime * 8) % 3;
    if (
      drawAtlasRegion(
        context,
        "items",
        384 + frame * 64,
        128,
        64,
        128,
        coin.x,
        coin.y - 2,
        20,
        28,
      )
    ) {
      continue;
    }
    context.fillStyle = "#f4cb62";
    context.fillRect(coin.x + 4, coin.y, 12, 24);
    context.fillStyle = "#fff7fc";
    context.fillRect(coin.x + 8, coin.y + 4, 4, 7);
  }

  for (const flower of level.fireFlowerPickups) {
    if (state.collectedFlowers.includes(flower.id)) continue;
    if (
      drawAtlasCell(
        context,
        "items",
        1,
        2,
        4,
        4,
        flower.x - 12,
        flower.y - 21,
        58,
        58,
      )
    ) {
      continue;
    }
    context.fillStyle = "#f4cb62";
    context.fillRect(flower.x + 11, flower.y + 17, 12, 20);
    context.fillStyle = "#ed5c64";
    context.fillRect(flower.x - 4, flower.y + 1, 18, 18);
    context.fillRect(flower.x + 20, flower.y + 1, 18, 18);
    context.fillStyle = "#fff7fc";
    context.fillRect(flower.x + 8, flower.y - 7, 18, 18);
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
    const enemyCell = {
      walker: 0,
      thrower: 1,
      flyer: 2,
      burrower: 3,
      armored: 4,
      fish: 5,
      jellyfish: 6,
      "pipe-flower": 7,
      boss: 8,
    }[enemy.kind];
    const enemyBob =
      !state.reducedMotion &&
      (enemy.kind === "flyer" || enemy.kind === "jellyfish")
        ? Math.sin(enemy.age * (enemy.kind === "flyer" ? 14 : 8)) * 3
        : 0;
    const enemySpriteWidth =
      enemy.kind === "boss" ? enemy.width + 28 : enemy.width + 12;
    const enemySpriteHeight =
      enemy.kind === "boss" ? enemy.height + 18 : enemy.height + 10;
    let drewEnemy = false;
    if (getAtlas("enemies")) {
      const mirrorEnemy = enemy.direction === 1;
      if (mirrorEnemy) {
        context.save();
        context.translate(enemy.x * 2 + enemy.width, 0);
        context.scale(-1, 1);
      }
      drewEnemy = drawAtlasCell(
        context,
        "enemies",
        enemyCell % 3,
        Math.floor(enemyCell / 3),
        3,
        3,
        enemy.x + enemy.width / 2 - enemySpriteWidth / 2,
        enemy.y + enemy.height - enemySpriteHeight + enemyBob,
        enemySpriteWidth,
        enemySpriteHeight,
      );
      if (mirrorEnemy) context.restore();
    }
    if (drewEnemy) {
      if (enemy.health > 1) {
        context.fillStyle = "#251137";
        context.fillRect(enemy.x + 2, enemy.y - 8, enemy.width - 4, 4);
        context.fillStyle = enemy.kind === "boss" ? "#e5b45f" : "#8db69a";
        context.fillRect(
          enemy.x + 3,
          enemy.y - 7,
          (enemy.width - 6) * (enemy.health / (enemy.kind === "boss" ? 6 : 3)),
          2,
        );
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
    if (
      drawAtlasCell(
        context,
        "items",
        0,
        2,
        4,
        4,
        pickup.x - 12,
        pickup.y - 21,
        58,
        58,
      )
    ) {
      continue;
    }
    context.fillStyle = "#9be56f";
    context.fillRect(pickup.x - 6, pickup.y + 7, 46, 30);
    context.fillStyle = "#f4cb62";
    context.fillRect(pickup.x + 1, pickup.y - 10, 32, 23);
    context.fillStyle = "#fff7fc";
    context.fillRect(pickup.x + 13, pickup.y - 3, 6, 7);
  }

  for (const [index, checkpoint] of level.checkpoints.entries()) {
    if (index === 0) continue;
    const checkpointActive = index <= state.campaign.checkpointIndex;
    context.fillStyle = checkpointActive ? "#e7bc62" : "#85769a";
    context.fillRect(checkpoint.x, level.groundY - 74, 6, 74);
    context.fillStyle = checkpointActive ? "#536f7b" : "#514d68";
    context.fillRect(checkpoint.x + 6, level.groundY - 74, 38, 24);
    context.fillStyle = "#e7bc62";
    context.fillRect(checkpoint.x + 19, level.groundY - 68, 10, 10);
    context.fillRect(checkpoint.x + 22, level.groundY - 71, 4, 16);
    context.fillRect(checkpoint.x + 16, level.groundY - 65, 16, 4);
  }
  drawCastle(
    context,
    level.groundY,
    goal.castleLeft,
    goal.castle.width,
    goal.castle.height,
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
  const rainbowFlag = level.palette === "boss";
  const finalFlagColors = [
    "#e9605b",
    "#f5a447",
    "#f4d96b",
    "#72b968",
    "#52b8ce",
    "#7865ae",
  ];
  for (let row = 0; row < 6; row += 1) {
    context.fillStyle = rainbowFlag ? finalFlagColors[row]! : goal.castle.flag;
    context.fillRect(goal.flagX + 7 + wave, flagTop + row * 6, 52 - row * 7, 6);
  }
  if (!rainbowFlag) {
    context.fillStyle = goal.castle.flagMark;
    context.fillRect(goal.flagX + 20 + wave, flagTop + 13, 10, 10);
    context.fillRect(goal.flagX + 22 + wave, flagTop + 10, 6, 16);
  }

  for (const projectile of showLevelActors ? state.projectiles : []) {
    let drewProjectile = false;
    if (getAtlas("items")) {
      const mirrorProjectile = projectile.velocityX < 0;
      if (mirrorProjectile) {
        context.save();
        context.translate(projectile.x * 2, 0);
        context.scale(-1, 1);
      }
      drewProjectile = drawAtlasCell(
        context,
        "items",
        2,
        2,
        4,
        4,
        projectile.x - 11,
        projectile.y - 8,
        22,
        16,
      );
      if (mirrorProjectile) context.restore();
    }
    if (drewProjectile) continue;
    context.fillStyle = "#f4cb62";
    context.fillRect(projectile.x - 7, projectile.y - 4, 14, 8);
  }

  for (const projectile of showLevelActors ? state.enemyProjectiles : []) {
    const projectileColumn =
      projectile.kind === "paper" ? 3 : projectile.kind === "bubble" ? 0 : 1;
    const projectileRow = projectile.kind === "paper" ? 2 : 3;
    if (
      drawAtlasCell(
        context,
        "items",
        projectileColumn,
        projectileRow,
        4,
        4,
        projectile.x - 11,
        projectile.y - 9,
        22,
        18,
      )
    ) {
      continue;
    }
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
    if (
      drawAtlasCell(
        context,
        "items",
        0,
        3,
        4,
        4,
        bubble.x - bubble.size / 2,
        bubble.y,
        bubble.size,
        bubble.size,
      )
    ) {
      continue;
    }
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
