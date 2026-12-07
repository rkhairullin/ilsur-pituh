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
import type { BossType } from "./campaign.js";
import type { Enemy } from "./game.js";

type ArtAtlas = "player" | "player-walk" | "enemies" | "items" | "castles";
type MeadowSprite = "tree-a" | "tree-b" | "cloud-a" | "cloud-b";
type PipePart =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";
type StandaloneSprite =
  | "walker"
  | "thrower"
  | "flyer"
  | "burrower"
  | "armored"
  | "fish"
  | "jellyfish"
  | "pipe-flower"
  | "boss"
  | "boss-meadow"
  | "boss-dungeon"
  | "boss-water"
  | "boss-mountains"
  | "boss-final"
  | "boss-charge-dust"
  | "boss-electric-bolt"
  | "boss-snowball"
  | "boss-lightning"
  | "boat"
  | "brick"
  | "bubble"
  | "coin"
  | "coin-front"
  | "coin-front-alt"
  | "coin-side"
  | "cracked-brick"
  | "fire-flower"
  | "fireball"
  | "firebar"
  | "mushroom"
  | "pipe"
  | "star-medallion"
  | "stone"
  | "castle-cavern"
  | "castle-fortress"
  | "castle-ice"
  | "castle-meadow"
  | "castle-water";

const atlasUrls: Record<ArtAtlas, string> = {
  player: new URL("./assets/art/player-atlas.webp", import.meta.url).href,
  "player-walk": new URL("./assets/art/player-walk-atlas.webp", import.meta.url)
    .href,
  enemies: new URL("./assets/art/enemy-atlas.webp", import.meta.url).href,
  items: new URL("./assets/art/item-atlas.webp", import.meta.url).href,
  castles: new URL("./assets/art/castle-atlas.webp", import.meta.url).href,
};
const atlasCache = new Map<ArtAtlas, HTMLImageElement>();
export const BOSS_SPRITE_URLS: Record<BossType, string> = {
  meadow: new URL("./assets/art/bosses/meadow.webp", import.meta.url).href,
  dungeon: new URL("./assets/art/bosses/dungeon.webp", import.meta.url).href,
  water: new URL("./assets/art/bosses/water.webp", import.meta.url).href,
  mountains: new URL("./assets/art/bosses/mountains.webp", import.meta.url)
    .href,
  final: new URL("./assets/art/bosses/final.webp", import.meta.url).href,
};
export type BossPose =
  | "windup"
  | "attack"
  | "dive"
  | "hurt"
  | "defeated"
  | "attack-lightning"
  | "attack-fire";
export const BOSS_POSE_URLS: Record<
  BossType,
  Partial<Record<BossPose, string>>
> = {
  meadow: {
    attack: new URL(
      "./assets/art/bosses/poses/meadow-attack.webp",
      import.meta.url,
    ).href,
    hurt: new URL("./assets/art/bosses/poses/meadow-hurt.webp", import.meta.url)
      .href,
    defeated: new URL(
      "./assets/art/bosses/poses/meadow-defeated.webp",
      import.meta.url,
    ).href,
  },
  dungeon: {
    windup: new URL(
      "./assets/art/bosses/poses/dungeon-windup.webp",
      import.meta.url,
    ).href,
    attack: new URL(
      "./assets/art/bosses/poses/dungeon-attack.webp",
      import.meta.url,
    ).href,
    dive: new URL(
      "./assets/art/bosses/poses/dungeon-dive.webp",
      import.meta.url,
    ).href,
    hurt: new URL(
      "./assets/art/bosses/poses/dungeon-hurt.webp",
      import.meta.url,
    ).href,
    defeated: new URL(
      "./assets/art/bosses/poses/dungeon-defeated.webp",
      import.meta.url,
    ).href,
  },
  water: {
    attack: new URL(
      "./assets/art/bosses/poses/water-attack.webp",
      import.meta.url,
    ).href,
    hurt: new URL("./assets/art/bosses/poses/water-hurt.webp", import.meta.url)
      .href,
    defeated: new URL(
      "./assets/art/bosses/poses/water-defeated.webp",
      import.meta.url,
    ).href,
  },
  mountains: {
    attack: new URL(
      "./assets/art/bosses/poses/mountains-attack.webp",
      import.meta.url,
    ).href,
    hurt: new URL(
      "./assets/art/bosses/poses/mountains-hurt.webp",
      import.meta.url,
    ).href,
    defeated: new URL(
      "./assets/art/bosses/poses/mountains-defeated.webp",
      import.meta.url,
    ).href,
  },
  final: {
    "attack-lightning": new URL(
      "./assets/art/bosses/poses/final-attack-lightning.webp",
      import.meta.url,
    ).href,
    "attack-fire": new URL(
      "./assets/art/bosses/poses/final-attack-fire.webp",
      import.meta.url,
    ).href,
    hurt: new URL("./assets/art/bosses/poses/final-hurt.webp", import.meta.url)
      .href,
    defeated: new URL(
      "./assets/art/bosses/poses/final-defeated.webp",
      import.meta.url,
    ).href,
  },
};
export const BOSS_EFFECT_URLS = {
  chargeDust: new URL("./assets/art/bosses/charge-dust.webp", import.meta.url)
    .href,
  electricBolt: new URL(
    "./assets/art/bosses/electric-bolt.webp",
    import.meta.url,
  ).href,
  snowball: new URL("./assets/art/bosses/snowball.webp", import.meta.url).href,
  lightningStrike: new URL(
    "./assets/art/bosses/lightning-strike.webp",
    import.meta.url,
  ).href,
};
const standaloneSpriteUrls: Record<StandaloneSprite, string> = {
  walker: new URL("./assets/art/enemies/round-stomper.webp", import.meta.url)
    .href,
  thrower: new URL("./assets/art/enemies/thrower.webp", import.meta.url).href,
  flyer: new URL("./assets/art/enemies/flyer.webp", import.meta.url).href,
  burrower: new URL("./assets/art/enemies/burrower.webp", import.meta.url).href,
  armored: new URL("./assets/art/enemies/armored-beetle.webp", import.meta.url)
    .href,
  fish: new URL("./assets/art/enemies/fish.webp", import.meta.url).href,
  jellyfish: new URL("./assets/art/enemies/jellyfish.webp", import.meta.url)
    .href,
  "pipe-flower": new URL(
    "./assets/art/enemies/pipe-flower.webp",
    import.meta.url,
  ).href,
  boss: new URL("./assets/art/enemies/final-boss.webp", import.meta.url).href,
  "boss-meadow": BOSS_SPRITE_URLS.meadow,
  "boss-dungeon": BOSS_SPRITE_URLS.dungeon,
  "boss-water": BOSS_SPRITE_URLS.water,
  "boss-mountains": BOSS_SPRITE_URLS.mountains,
  "boss-final": BOSS_SPRITE_URLS.final,
  "boss-charge-dust": BOSS_EFFECT_URLS.chargeDust,
  "boss-electric-bolt": BOSS_EFFECT_URLS.electricBolt,
  "boss-snowball": BOSS_EFFECT_URLS.snowball,
  "boss-lightning": BOSS_EFFECT_URLS.lightningStrike,
  boat: new URL("./assets/art/items/boat.webp", import.meta.url).href,
  brick: new URL("./assets/art/items/brick.webp", import.meta.url).href,
  bubble: new URL("./assets/art/items/bubble.webp", import.meta.url).href,
  coin: new URL("./assets/art/items/coin.webp", import.meta.url).href,
  "coin-front": new URL("./assets/art/items/coin-front.webp", import.meta.url)
    .href,
  "coin-front-alt": new URL(
    "./assets/art/items/coin-front-alt.webp",
    import.meta.url,
  ).href,
  "coin-side": new URL("./assets/art/items/coin-side.webp", import.meta.url)
    .href,
  "cracked-brick": new URL(
    "./assets/art/items/cracked-brick.webp",
    import.meta.url,
  ).href,
  "fire-flower": new URL("./assets/art/items/fire-flower.webp", import.meta.url)
    .href,
  fireball: new URL("./assets/art/items/fireball.webp", import.meta.url).href,
  firebar: new URL("./assets/art/items/firebar.webp", import.meta.url).href,
  mushroom: new URL("./assets/art/items/mushroom.webp", import.meta.url).href,
  pipe: new URL("./assets/art/items/pipe.webp", import.meta.url).href,
  "star-medallion": new URL(
    "./assets/art/items/star-medallion.webp",
    import.meta.url,
  ).href,
  stone: new URL("./assets/art/items/stone.webp", import.meta.url).href,
  "castle-cavern": new URL("./assets/art/castles/cavern.webp", import.meta.url)
    .href,
  "castle-fortress": new URL(
    "./assets/art/castles/fortress.webp",
    import.meta.url,
  ).href,
  "castle-ice": new URL("./assets/art/castles/ice.webp", import.meta.url).href,
  "castle-meadow": new URL("./assets/art/castles/meadow.webp", import.meta.url)
    .href,
  "castle-water": new URL("./assets/art/castles/water.webp", import.meta.url)
    .href,
};
const standaloneSpriteCache = new Map<StandaloneSprite, HTMLImageElement>();
const bossPoseSpriteUrls = Object.fromEntries(
  Object.entries(BOSS_POSE_URLS).flatMap(([type, poses]) =>
    Object.entries(poses).map(([pose, url]) => [`${type}-${pose}`, url!]),
  ),
) as Record<string, string>;
const bossPoseSpriteCache = new Map<string, HTMLImageElement>();
const meadowSpriteUrls: Record<MeadowSprite, string> = {
  "tree-a": new URL(
    "./assets/art/environment/tree-candidates/meadow-tree-a.webp",
    import.meta.url,
  ).href,
  "tree-b": new URL(
    "./assets/art/environment/tree-candidates/meadow-tree-b.webp",
    import.meta.url,
  ).href,
  "cloud-a": new URL(
    "./assets/art/environment/meadow-cloud-a.webp",
    import.meta.url,
  ).href,
  "cloud-b": new URL(
    "./assets/art/environment/meadow-cloud-b.webp",
    import.meta.url,
  ).href,
};
const meadowSpriteCache = new Map<MeadowSprite, HTMLImageElement>();
const pipePartUrls: Record<PipePart, string> = {
  "top-left": new URL(
    "./assets/art/items/pipe-parts/top-left.png",
    import.meta.url,
  ).href,
  "top-center": new URL(
    "./assets/art/items/pipe-parts/top-center.png",
    import.meta.url,
  ).href,
  "top-right": new URL(
    "./assets/art/items/pipe-parts/top-right.png",
    import.meta.url,
  ).href,
  "middle-left": new URL(
    "./assets/art/items/pipe-parts/middle-left.png",
    import.meta.url,
  ).href,
  "middle-center": new URL(
    "./assets/art/items/pipe-parts/middle-center.png",
    import.meta.url,
  ).href,
  "middle-right": new URL(
    "./assets/art/items/pipe-parts/middle-right.png",
    import.meta.url,
  ).href,
  "bottom-left": new URL(
    "./assets/art/items/pipe-parts/bottom-left.png",
    import.meta.url,
  ).href,
  "bottom-center": new URL(
    "./assets/art/items/pipe-parts/bottom-center.png",
    import.meta.url,
  ).href,
  "bottom-right": new URL(
    "./assets/art/items/pipe-parts/bottom-right.png",
    import.meta.url,
  ).href,
};
const pipePartCache = new Map<PipePart, HTMLImageElement>();
export const MOBILE_CANVAS_OBJECT_POSITION_Y = 0.6;

async function preloadArtworkGroup<Name extends string>(
  cache: Map<Name, HTMLImageElement>,
  urls: Record<Name, string>,
) {
  await Promise.all(
    Object.keys(urls).map(async (name) => {
      const key = name as Name;
      const src = urls[key];
      let image = cache.get(key);
      if (!image) {
        image = new Image();
        image.src = src;
        cache.set(key, image);
      }
      await image.decode().catch(() => undefined);
    }),
  );
}

export async function preloadSceneArtwork() {
  if (typeof Image === "undefined") return;
  await Promise.all([
    preloadArtworkGroup(atlasCache, atlasUrls),
    preloadArtworkGroup(standaloneSpriteCache, standaloneSpriteUrls),
    preloadArtworkGroup(bossPoseSpriteCache, bossPoseSpriteUrls),
    preloadArtworkGroup(meadowSpriteCache, meadowSpriteUrls),
    preloadArtworkGroup(pipePartCache, pipePartUrls),
  ]);
}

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
      [70, 18, 115, 238],
      [59, 18, 138, 238],
      [30, 18, 196, 238],
      [66, 18, 123, 238],
      [52, 18, 152, 238],
      [20, 18, 215, 238],
    ],
  },
  "player-walk": {
    cellWidth: 256,
    cellHeight: 256,
    bounds: [
      [57, 18, 141, 238],
      [49, 18, 157, 238],
      [22, 18, 211, 238],
      [53, 18, 149, 238],
      [45, 18, 165, 238],
      [25, 18, 206, 238],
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
      [40, 15, 144, 155],
      [19, 14, 156, 156],
      [67, 0, 128, 138],
      [17, 0, 239, 143],
      [0, 0, 215, 141],
    ],
  },
  items: {
    cellWidth: 192,
    cellHeight: 128,
    bounds: [
      [36, 63, 129, 43],
      [37, 16, 116, 107],
      [21, 47, 150, 66],
      [15, 46, 155, 67],
      [25, 35, 146, 67],
      [26, 25, 147, 88],
      [18, 38, 157, 55],
      [52, 23, 89, 87],
      [47, 20, 98, 86],
      [48, 15, 95, 95],
      [32, 35, 115, 55],
      [52, 24, 88, 79],
      [58, 25, 77, 76],
      [32, 32, 111, 64],
      [25, 30, 136, 54],
      [18, 19, 153, 89],
    ],
  },
  castles: {
    cellWidth: 256,
    cellHeight: 256,
    bounds: [
      [31, 30, 198, 202],
      [14, 54, 227, 178],
      [40, 7, 177, 226],
      [24, 19, 209, 216],
      [13, 12, 231, 221],
      undefined,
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

function getStandaloneSprite(name: StandaloneSprite) {
  if (typeof Image === "undefined") return undefined;
  let sprite = standaloneSpriteCache.get(name);
  if (!sprite) {
    sprite = new Image();
    sprite.src = standaloneSpriteUrls[name];
    standaloneSpriteCache.set(name, sprite);
  }
  return sprite.complete && sprite.naturalWidth > 0 ? sprite : undefined;
}

function drawStandaloneSprite(
  context: CanvasRenderingContext2D,
  name: StandaloneSprite,
  x: number,
  y: number,
  width: number,
  height: number,
  anchor: "center" | "bottom" = "center",
): boolean {
  const sprite = getStandaloneSprite(name);
  if (!sprite || typeof context.drawImage !== "function") return false;
  const scale = Math.min(
    width / sprite.naturalWidth,
    height / sprite.naturalHeight,
  );
  const drawWidth = sprite.naturalWidth * scale;
  const drawHeight = sprite.naturalHeight * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY =
    anchor === "bottom"
      ? y + height - drawHeight
      : y + (height - drawHeight) / 2;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  context.drawImage(sprite, drawX, drawY, drawWidth, drawHeight);
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
}

function drawBossPose(
  context: CanvasRenderingContext2D,
  type: BossType,
  pose: BossPose,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  const key = `${type}-${pose}`;
  const url = bossPoseSpriteUrls[key];
  if (!url || typeof Image === "undefined") return false;
  let sprite = bossPoseSpriteCache.get(key);
  if (!sprite) {
    sprite = new Image();
    sprite.src = url;
    bossPoseSpriteCache.set(key, sprite);
  }
  if (!sprite.complete || sprite.naturalWidth <= 0) return false;
  const scale = Math.min(
    width / sprite.naturalWidth,
    height / sprite.naturalHeight,
  );
  const drawWidth = sprite.naturalWidth * scale;
  const drawHeight = sprite.naturalHeight * scale;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  context.drawImage(
    sprite,
    x + (width - drawWidth) / 2,
    y + height - drawHeight,
    drawWidth,
    drawHeight,
  );
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
}

function getMeadowSprite(name: MeadowSprite) {
  if (typeof Image === "undefined") return undefined;
  let sprite = meadowSpriteCache.get(name);
  if (!sprite) {
    sprite = new Image();
    sprite.src = meadowSpriteUrls[name];
    meadowSpriteCache.set(name, sprite);
  }
  return sprite.complete && sprite.naturalWidth > 0 ? sprite : undefined;
}

function getPipePart(name: PipePart) {
  if (typeof Image === "undefined") return undefined;
  let sprite = pipePartCache.get(name);
  if (!sprite) {
    sprite = new Image();
    sprite.src = pipePartUrls[name];
    pipePartCache.set(name, sprite);
  }
  return sprite.complete && sprite.naturalWidth > 0 ? sprite : undefined;
}

function drawMeadowSprite(
  context: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  if (typeof context.drawImage !== "function") return false;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  context.drawImage(sprite, x, y, width, height);
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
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

export function drawAtlasCell(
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
  const content = atlasContent[name];
  const bounds = content.bounds[row * columns + column];
  const cellWidth = atlas.naturalWidth / columns;
  const cellHeight = atlas.naturalHeight / rows;
  if (bounds) {
    const [left, top, sourceWidth, sourceHeight] = bounds;
    const trimScaleX = cellWidth / content.cellWidth;
    const trimScaleY = cellHeight / content.cellHeight;
    const trimmedWidth = sourceWidth * trimScaleX;
    const trimmedHeight = sourceHeight * trimScaleY;
    const fittedWidth =
      name === "castles" ? width : (trimmedWidth / trimmedHeight) * height;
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

function drawModularPipe(
  context: CanvasRenderingContext2D,
  pipe: PipeDefinition,
): boolean {
  if (typeof context.drawImage !== "function") return false;
  const parts = {} as Record<PipePart, HTMLImageElement | undefined>;
  for (const name of Object.keys(pipePartUrls) as PipePart[]) {
    parts[name] = getPipePart(name);
  }
  if (Object.values(parts).some((part) => !part)) return false;

  const drawHorizontalRow = (
    left: PipePart,
    center: PipePart,
    right: PipePart,
    y: number,
    height: number,
  ) => {
    const drawRepeated = (partName: PipePart, x: number, width: number) => {
      const sprite = parts[partName]!;
      for (let offset = 0; offset < width; offset += 8) {
        const tileWidth = Math.min(8, width - offset);
        context.drawImage(
          sprite,
          0,
          0,
          tileWidth,
          height,
          x + offset,
          y,
          tileWidth,
          height,
        );
      }
    };
    drawRepeated(left, pipe.x, Math.min(8, pipe.width));
    drawRepeated(center, pipe.x + 8, Math.max(0, pipe.width - 16));
    drawRepeated(
      right,
      pipe.x + Math.max(0, pipe.width - 8),
      Math.min(8, pipe.width),
    );
  };

  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  drawHorizontalRow("top-left", "top-center", "top-right", pipe.y, 35);
  const middleHeight = Math.max(0, pipe.height - 35 - 16);
  for (let offset = 0; offset < middleHeight; offset += 16) {
    drawHorizontalRow(
      "middle-left",
      "middle-center",
      "middle-right",
      pipe.y + 35 + offset,
      Math.min(16, middleHeight - offset),
    );
  }
  if (pipe.height >= 16) {
    drawHorizontalRow(
      "bottom-left",
      "bottom-center",
      "bottom-right",
      pipe.y + pipe.height - 16,
      16,
    );
  }
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
}

function drawPipe(context: CanvasRenderingContext2D, pipe: PipeDefinition) {
  if (drawModularPipe(context, pipe)) return;
  if (
    drawStandaloneSprite(
      context,
      "pipe",
      pipe.x - 5,
      pipe.y,
      pipe.width + 10,
      pipe.height,
      "bottom",
    )
  ) {
    return;
  }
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
  const castleSprite = (
    {
      meadow: "castle-meadow",
      dungeon: "castle-cavern",
      mountains: "castle-ice",
      water: "castle-water",
      boss: "castle-fortress",
    } as const
  )[palette];
  if (
    drawStandaloneSprite(
      context,
      castleSprite,
      left,
      groundY - height,
      width,
      height,
      "bottom",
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

type LevelPalette = ReturnType<typeof currentLevel>["palette"];

const environmentPalette: Record<
  LevelPalette,
  {
    sky: string;
    far: string;
    middle: string;
    ground: string[];
    groundShadow: string;
    groundHighlight: string;
    surface: string;
    surfaceLight: string;
    surfaceShadow: string;
    accent: string;
  }
> = {
  meadow: {
    sky: "#79c6e6",
    far: "#91c4a4",
    middle: "#6b9b77",
    ground: ["#526f4d", "#637f55", "#748a5d"],
    groundShadow: "#344e3e",
    groundHighlight: "#91a769",
    surface: "#81c94f",
    surfaceLight: "#b3e86b",
    surfaceShadow: "#477a48",
    accent: "#3e8c51",
  },
  dungeon: {
    sky: "#20182e",
    far: "#382942",
    middle: "#302238",
    ground: ["#493653", "#594364", "#694e70"],
    groundShadow: "#2c2038",
    groundHighlight: "#91729b",
    surface: "#72577f",
    surfaceLight: "#ad8bb4",
    surfaceShadow: "#3d2c4c",
    accent: "#f2aa55",
  },
  water: {
    sky: "#0b4961",
    far: "#246987",
    middle: "#165c76",
    ground: ["#286b7c", "#337e8b", "#438d94"],
    groundShadow: "#16495b",
    groundHighlight: "#67aaa5",
    surface: "#3fa2a7",
    surfaceLight: "#9ce8d7",
    surfaceShadow: "#1c5a70",
    accent: "#54c6ad",
  },
  mountains: {
    sky: "#8bbadd",
    far: "#9abbd8",
    middle: "#718daa",
    ground: ["#626d82", "#748095", "#8792a2"],
    groundShadow: "#424e63",
    groundHighlight: "#a8b7c4",
    surface: "#cfdeea",
    surfaceLight: "#f6fbff",
    surfaceShadow: "#8495a9",
    accent: "#5a7896",
  },
  boss: {
    sky: "#261b36",
    far: "#4b294b",
    middle: "#392342",
    ground: ["#452b49", "#57304f", "#673653"],
    groundShadow: "#25192e",
    groundHighlight: "#8b4865",
    surface: "#813e5c",
    surfaceLight: "#c65a67",
    surfaceShadow: "#3b203f",
    accent: "#f09a48",
  },
};

function pixel(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
) {
  context.fillStyle = color;
  context.fillRect(
    Math.round(x),
    Math.round(y),
    Math.max(1, Math.round(width)),
    Math.max(1, Math.round(height)),
  );
}

export function polygon(
  context: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  color: string,
) {
  const [first, ...rest] = points;
  if (!first || rest.length < 2) return;
  context.beginPath();
  context.moveTo(Math.round(first[0]), Math.round(first[1]));
  for (const [x, y] of rest) context.lineTo(Math.round(x), Math.round(y));
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function ellipse(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  color: string,
) {
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function drawPixelCloud(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
) {
  const unit = 8 * scale;
  pixel(context, x + unit, y + unit * 3, unit * 11, unit * 2, "#9ec9df");
  pixel(context, x + unit * 2, y + unit * 2, unit * 9, unit * 3, "#b7d7e9");
  pixel(context, x + unit * 4, y + unit, unit * 5, unit * 4, "#c7e2ef");
  pixel(context, x + unit * 6, y, unit * 3, unit * 4, "#d8edf5");
  pixel(context, x + unit * 2, y + unit * 2, unit * 8, unit * 2, "#f8fbff");
  pixel(context, x + unit * 5, y + unit, unit * 5, unit * 3, "#ffffff");
  pixel(context, x + unit * 2, y + unit * 2, unit * 3, unit, "#ffffff");
  pixel(context, x + unit * 8, y + unit * 2, unit * 2, unit, "#eaf5fb");
}

function drawMeadowCloud(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  variant = 0,
) {
  const name: MeadowSprite = variant % 2 === 0 ? "cloud-a" : "cloud-b";
  const width = 140 * scale;
  const sprite = getMeadowSprite(name);
  if (sprite) {
    const height = width * (sprite.naturalHeight / sprite.naturalWidth);
    if (drawMeadowSprite(context, sprite, x, y, width, height)) return;
  }
  drawPixelCloud(context, x, y, scale);
}

function drawMeadowTree(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale = 1,
  variant: "a" | "b" = "a",
) {
  const spriteName: MeadowSprite = variant === "a" ? "tree-a" : "tree-b";
  const sprite = getMeadowSprite(spriteName);
  if (sprite) {
    const height = 170 * scale;
    const width = height * (sprite.naturalWidth / sprite.naturalHeight);
    if (drawMeadowSprite(context, sprite, x, baseY - height, width, height))
      return;
  }
  const u = 8 * scale;
  polygon(
    context,
    [
      [x + u * 5, baseY],
      [x + u * 5, baseY - u * 8],
      [x + u, baseY - u * 10],
      [x + u * 2, baseY - u * 14],
      [x + u * 6, baseY - u * 18],
      [x + u * 11, baseY - u * 16],
      [x + u * 14, baseY - u * 12],
      [x + u * 12, baseY - u * 8],
      [x + u * 12, baseY],
    ],
    "#67462f",
  );
  polygon(
    context,
    [
      [x + u * 6, baseY],
      [x + u * 6, baseY - u * 9],
      [x + u * 4, baseY - u * 12],
      [x + u * 7, baseY - u * 15],
      [x + u * 10, baseY - u * 12],
      [x + u * 9, baseY],
    ],
    "#95603b",
  );
  const clusters: Array<[number, number, number, number]> = [
    [x + u * 1, baseY - u * 13, u * 5, u * 5],
    [x + u * 4, baseY - u * 17, u * 6, u * 6],
    [x + u * 8, baseY - u * 16, u * 6, u * 6],
    [x + u * 10, baseY - u * 12, u * 5, u * 5],
    [x + u * 3, baseY - u * 10, u * 7, u * 5],
    [x + u * 7, baseY - u * 10, u * 6, u * 5],
  ];
  for (const [clusterX, clusterY, radiusX, radiusY] of clusters) {
    ellipse(context, clusterX, clusterY, radiusX, radiusY, "#245841");
    ellipse(
      context,
      clusterX - u * 0.2,
      clusterY - u * 0.35,
      radiusX - u * 0.6,
      radiusY - u * 0.7,
      "#56a74f",
    );
    ellipse(
      context,
      clusterX - u * 1.1,
      clusterY - u * 1.2,
      radiusX * 0.38,
      radiusY * 0.28,
      "#a6d952",
    );
  }
}

function drawPineTree(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale = 1,
) {
  const u = 8 * scale;
  pixel(context, x + u * 4, baseY - u * 4, u * 2, u * 4, "#684f48");
  for (let tier = 0; tier < 4; tier += 1) {
    const tierY = baseY - (tier + 2) * u * 2;
    const tierWidth = (8 - tier * 1.5) * u;
    const left = x + (6 * u - tierWidth / 2);
    pixel(context, left, tierY + u, tierWidth, u * 2, "#174f58");
    pixel(context, left + u, tierY, tierWidth - u * 2, u * 2, "#247b68");
    pixel(context, left + u * 2, tierY + u, tierWidth - u * 4, u, "#32906e");
    pixel(context, left + u, tierY, tierWidth - u * 2, u / 2, "#eff8ff");
    pixel(
      context,
      left + u * 2,
      tierY + u / 2,
      tierWidth - u * 4,
      u / 2,
      "#c9e2f2",
    );
  }
}

function drawPixelLantern(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
) {
  const u = 4 * scale;
  pixel(context, x + u * 4, y, u, u * 4, "#5a3f52");
  pixel(context, x + u * 2, y + u * 4, u * 5, u, "#34233e");
  pixel(context, x + u, y + u * 5, u * 7, u * 7, "#38233f");
  pixel(context, x + u * 2, y + u * 6, u * 5, u * 5, "#d77c45");
  pixel(context, x + u * 3, y + u * 7, u * 3, u * 3, "#ffd06b");
  pixel(context, x, y + u * 12, u * 9, u, "#5a3f52");
  pixel(context, x + u * 2, y + u * 13, u * 5, u, "#30213a");
}

function drawPixelCrystal(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  color: string,
  scale = 1,
) {
  const u = 6 * scale;
  for (let row = 0; row < 5; row += 1) {
    const width = (row < 2 ? row + 1 : 5 - row) * u;
    pixel(context, x - width / 2, baseY - (5 - row) * u, width, u, color);
  }
  pixel(context, x - u / 2, baseY - u * 4, u, u * 3, "#ffe08b");
  pixel(context, x - u * 1.5, baseY - u * 2, u, u, "#fff2c3");
}

function drawPixelMushrooms(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale = 1,
) {
  const u = 6 * scale;
  for (const [offset, size] of [
    [0, 4],
    [u * 4, 3],
  ]) {
    const mushroomX = x + offset!;
    const width = size! * u;
    pixel(
      context,
      mushroomX + width / 2 - u,
      baseY - u * 3,
      u * 2,
      u * 3,
      "#eee2cf",
    );
    pixel(context, mushroomX, baseY - u * 4, width, u * 2, "#cf5962");
    pixel(context, mushroomX + u, baseY - u * 5, width - u * 2, u, "#ed8171");
    pixel(context, mushroomX + u, baseY - u * 3, u, u, "#fff3df");
    pixel(context, mushroomX + width - u * 2, baseY - u * 4, u, u, "#fff3df");
  }
}

function drawSeaweed(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  variant: number,
) {
  const color = variant % 2 === 0 ? "#35a777" : "#4abc87";
  const shadow = "#176c72";
  for (let stem = 0; stem < 3; stem += 1) {
    const stemX = x + stem * 12;
    const stemHeight = height - stem * 9;
    const topY = baseY - stemHeight;
    polygon(
      context,
      [
        [stemX, baseY],
        [stemX + 6, baseY],
        [stemX + 3, topY + stemHeight * 0.55],
        [stemX + 10, topY + stemHeight * 0.32],
        [stemX + 8, topY + stemHeight * 0.15],
        [stemX + 4, topY + stemHeight * 0.41],
        [stemX + 6, topY],
        [stemX + 2, topY + stemHeight * 0.25],
      ],
      shadow,
    );
    polygon(
      context,
      [
        [stemX + 2, baseY],
        [stemX + 5, baseY],
        [stemX + 4, topY + stemHeight * 0.48],
        [stemX + 7, topY + stemHeight * 0.26],
        [stemX + 5, topY + stemHeight * 0.16],
        [stemX + 3, topY + stemHeight * 0.37],
      ],
      color,
    );
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const leafY = topY + 16 + leaf * 16;
      const direction = (leaf + stem + variant) % 2 === 0 ? -1 : 1;
      const rootX = stemX + (direction < 0 ? 3 : 6);
      const tipX = rootX + direction * 18;
      polygon(
        context,
        [
          [rootX, leafY + 4],
          [rootX + direction * 8, leafY],
          [tipX, leafY - 7],
          [tipX - direction * 2, leafY + 3],
          [rootX + direction * 5, leafY + 7],
        ],
        shadow,
      );
      polygon(
        context,
        [
          [rootX + direction * 2, leafY + 3],
          [rootX + direction * 8, leafY + 1],
          [tipX - direction * 3, leafY - 4],
          [rootX + direction * 6, leafY + 5],
        ],
        color,
      );
    }
  }
}

function drawMeadowFlowers(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
) {
  for (const [offset, height] of [
    [8, 12],
    [30, 18],
    [56, 10],
  ]) {
    const flowerX = x + offset!;
    pixel(context, flowerX + 5, baseY - height!, 3, height!, "#43894f");
    pixel(context, flowerX, baseY - height! - 4, 6, 6, "#fff5da");
    pixel(context, flowerX + 8, baseY - height! - 4, 6, 6, "#fff5da");
    pixel(context, flowerX + 4, baseY - height! - 8, 6, 6, "#fff5da");
    pixel(context, flowerX + 5, baseY - height! - 3, 4, 4, "#f4ca58");
  }
}

function drawSteppedMountain(
  context: CanvasRenderingContext2D,
  x: number,
  peakY: number,
  width: number,
  height: number,
  body: string,
  snow = false,
) {
  const peakX = x + width * 0.48;
  polygon(
    context,
    [
      [x, peakY + height],
      [x + width * 0.1, peakY + height * 0.58],
      [peakX - width * 0.09, peakY + height * 0.12],
      [peakX, peakY],
      [peakX + width * 0.1, peakY + height * 0.22],
      [x + width * 0.78, peakY + height * 0.56],
      [x + width, peakY + height],
    ],
    body,
  );
  polygon(
    context,
    [
      [peakX, peakY],
      [peakX + width * 0.1, peakY + height * 0.22],
      [x + width * 0.78, peakY + height * 0.56],
      [x + width, peakY + height],
      [peakX + width * 0.22, peakY + height],
    ],
    snow ? "#597b9b" : "#164f70",
  );
  if (snow) {
    polygon(
      context,
      [
        [peakX, peakY],
        [peakX + width * 0.1, peakY + height * 0.22],
        [peakX + width * 0.04, peakY + height * 0.19],
        [peakX, peakY + height * 0.34],
        [peakX - width * 0.07, peakY + height * 0.21],
        [peakX - width * 0.15, peakY + height * 0.37],
        [peakX - width * 0.1, peakY + height * 0.16],
      ],
      "#ffffff",
    );
    polygon(
      context,
      [
        [peakX - width * 0.1, peakY + height * 0.29],
        [peakX - width * 0.31, peakY + height * 0.58],
        [peakX - width * 0.22, peakY + height * 0.53],
        [peakX - width * 0.16, peakY + height * 0.66],
        [peakX - width * 0.04, peakY + height * 0.43],
      ],
      "#dcecf5",
    );
  }
}

function drawRollingHill(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  width: number,
  height: number,
  color: string,
  highlight: string,
) {
  ellipse(context, x + width / 2, baseY, width / 2, height, color);
  ellipse(
    context,
    x + width * 0.39,
    baseY - height * 0.44,
    width * 0.23,
    height * 0.29,
    highlight,
  );
  ellipse(
    context,
    x + width * 0.66,
    baseY - height * 0.27,
    width * 0.17,
    height * 0.18,
    color,
  );
}

function drawBossPillar(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
) {
  polygon(
    context,
    [
      [x - 8, baseY],
      [x + 70, baseY],
      [x + 62, baseY - 16],
      [x + 55, baseY - 20],
      [x + 55, baseY - 184],
      [x + 68, baseY - 200],
      [x - 4, baseY - 200],
      [x + 10, baseY - 184],
      [x + 10, baseY - 20],
      [x + 2, baseY - 16],
    ],
    "#241a32",
  );
  polygon(
    context,
    [
      [x + 17, baseY - 20],
      [x + 48, baseY - 20],
      [x + 48, baseY - 183],
      [x + 56, baseY - 194],
      [x + 7, baseY - 194],
      [x + 17, baseY - 183],
    ],
    "#482747",
  );
  polygon(
    context,
    [
      [x + 20, baseY - 28],
      [x + 25, baseY - 28],
      [x + 25, baseY - 177],
      [x + 31, baseY - 188],
      [x + 17, baseY - 188],
      [x + 20, baseY - 177],
    ],
    "#71405a",
  );
  pixel(context, x - 8, baseY - 208, 78, 16, "#9c4763");
  pixel(context, x - 2, baseY - 212, 66, 5, "#c65a67");
  pixel(context, x - 10, baseY - 16, 82, 12, "#63334f");
  pixel(context, x - 4, baseY - 4, 70, 4, "#a6465d");
  pixel(context, x + 34, baseY - 148, 5, 28, "#f09a48");
  pixel(context, x + 35, baseY - 140, 3, 9, "#ffd06b");
}

function drawPixelBackground(
  context: CanvasRenderingContext2D,
  level: ReturnType<typeof currentLevel>,
  state: GameState,
) {
  const colors = environmentPalette[level.palette];
  const firstSegment = Math.floor(state.cameraX / 620) * 620 - 620;
  const lastSegment = state.cameraX + VIEW_WIDTH + 620;

  for (let x = firstSegment; x < lastSegment; x += 620) {
    const variant = Math.abs(Math.floor(x / 620));
    if (level.palette === "meadow") {
      drawRollingHill(context, x - 90, 408, 510, 190, colors.far, "#abd1a2");
      drawRollingHill(
        context,
        x + 188,
        424,
        390,
        150,
        colors.middle,
        "#84b98a",
      );
      drawMeadowCloud(context, x + 58, 60 + (variant % 2) * 26, 1.05, variant);
      if (variant % 2 === 0)
        drawMeadowCloud(context, x + 420, 94, 0.75, variant + 1);
      drawMeadowTree(
        context,
        x + 50,
        level.groundY,
        variant % 3 === 0 ? 1.2 : 0.82,
        variant % 2 === 0 ? "a" : "b",
      );
      if (variant % 2 === 1)
        drawMeadowTree(context, x + 416, level.groundY, 0.62, "b");
      drawMeadowFlowers(context, x + 300, level.groundY);
    } else if (level.palette === "dungeon") {
      pixel(context, x + 30, 114, 430, 292, colors.far);
      for (let arch = 0; arch < 3; arch += 1) {
        const archX = x + 52 + arch * 190;
        ellipse(context, archX + 72, 244, 77, 112, "#50395d");
        pixel(context, archX - 5, 244, 154, 164, "#50395d");
        ellipse(context, archX + 72, 244, 43, 78, "#251a31");
        pixel(context, archX + 29, 244, 86, 164, "#251a31");
        pixel(context, archX - 3, 242, 10, 164, "#694d73");
        pixel(context, archX + 137, 242, 10, 164, "#38263f");
      }
      for (let spike = 0; spike < 6; spike += 1) {
        const spikeX = x + 14 + spike * 104;
        const spikeHeight = 22 + ((spike + variant) % 4) * 12;
        const spikeWidth = 18 + ((spike + variant) % 3) * 6;
        pixel(context, spikeX, 0, spikeWidth, spikeHeight, "#674a70");
        pixel(context, spikeX + 3, spikeHeight, spikeWidth - 6, 12, "#674a70");
        pixel(
          context,
          spikeX + 7,
          spikeHeight + 12,
          spikeWidth - 12,
          9,
          "#543b63",
        );
        pixel(
          context,
          spikeX + 3,
          3,
          4,
          Math.max(4, spikeHeight - 5),
          "#806086",
        );
      }
      drawPixelLantern(context, x + 104, 68);
      drawPixelLantern(context, x + 438, 92, 0.8);
      drawPixelCrystal(context, x + 42, 420, "#e7a64d", 0.9);
      drawPixelCrystal(context, x + 378, 421, "#f2b347", 0.75);
      drawPixelMushrooms(context, x + 228, 425, 1.1);
    } else if (level.palette === "mountains") {
      drawSteppedMountain(
        context,
        x,
        72 + (variant % 2) * 15,
        330,
        276,
        "#668bad",
        true,
      );
      drawSteppedMountain(
        context,
        x + 250,
        104 + ((variant + 1) % 2) * 12,
        330,
        238,
        "#7899b8",
        true,
      );
      drawMeadowCloud(context, x + 76, 62, 0.72, variant);
      drawMeadowCloud(context, x + 444, 105, 0.6, variant + 1);
      drawPineTree(context, x + 76, 425, 1.05);
      drawPineTree(context, x + 424, 420, 0.72);
      drawPineTree(context, x + 336, 420, 0.5);
    } else if (level.palette === "water") {
      drawSteppedMountain(context, x + 8, 94, 255, 136, "#1a5e7c");
      drawSteppedMountain(context, x + 324, 70, 300, 160, "#1c6682");
      drawMeadowCloud(context, x + 88, 60, 0.62, variant);
      pixel(context, x, level.waterSurfaceY! + 16, 620, 200, "#0c5771");
      for (let current = 0; current < 3; current += 1) {
        const y = level.waterSurfaceY! + 62 + current * 56;
        pixel(context, x + 24 + (variant % 2) * 28, y, 188, 6, "#267c91");
        pixel(context, x + 270, y + 18, 118, 5, "#1c6e86");
        pixel(context, x + 430, y - 11, 146, 7, "#237b8e");
      }
      drawSeaweed(context, x + 74, level.groundY + 8, 82, variant);
      drawSeaweed(context, x + 490, level.groundY + 12, 64, variant + 1);
    } else {
      polygon(
        context,
        [
          [x, 406],
          [x, 146],
          [x + 62, 132],
          [x + 116, 145],
          [x + 188, 112],
          [x + 260, 132],
          [x + 338, 98],
          [x + 410, 130],
          [x + 504, 116],
          [x + 620, 144],
          [x + 620, 406],
        ],
        colors.far,
      );
      polygon(
        context,
        [
          [x + 98, 152],
          [x + 152, 132],
          [x + 208, 151],
          [x + 275, 125],
          [x + 354, 152],
          [x + 426, 128],
          [x + 530, 155],
          [x + 530, 190],
          [x + 98, 190],
        ],
        "#592d50",
      );
      for (let seam = 0; seam < 4; seam += 1) {
        const seamX = x + 104 + seam * 142;
        polygon(
          context,
          [
            [seamX, 154],
            [seamX + 13, 165],
            [seamX + 5, 182],
            [seamX + 19, 198],
            [seamX + 9, 224],
            [seamX - 1, 203],
            [seamX + 4, 184],
          ],
          seam % 2 === 0 ? "#74384f" : "#66324b",
        );
        pixel(context, seamX + 4, 179, 4, 12, "#f09a48");
      }
      for (let column = 0; column < 4; column += 1) {
        drawBossPillar(context, x + 34 + column * 170, 406);
      }
      drawPixelCrystal(context, x + 112, 410, "#e85e55", 1.1);
      drawPixelCrystal(context, x + 502, 414, "#f2a448", 0.9);
      for (let ember = 0; ember < 6; ember += 1) {
        const emberX = x + 56 + ((ember * 79 + variant * 23) % 500);
        const emberY = 110 + ((ember * 47 + variant * 19) % 250);
        pixel(
          context,
          emberX,
          emberY,
          5,
          5,
          ember % 2 === 0 ? "#f2a448" : "#c4525e",
        );
      }
    }
  }

  if (level.palette === "water") {
    const surfaceY = level.waterSurfaceY!;
    pixel(context, 0, surfaceY - 14, level.worldWidth, 7, "#164e70");
    pixel(context, 0, surfaceY - 7, level.worldWidth, 4, "#2f8ca0");
    for (
      let x = Math.floor(state.cameraX / 112) * 112 - 112;
      x < lastSegment;
      x += 112
    ) {
      const wave = Math.round(Math.sin((x + state.worldTime * 22) / 44) * 4);
      pixel(context, x, surfaceY + wave, 66, 5, "#c6f4e9");
      pixel(context, x + 42, surfaceY + wave - 4, 28, 4, "#78d9d7");
    }
  }
}

export function drawTerrainTile(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: LevelPalette,
  variant: number,
) {
  const colors = environmentPalette[palette];
  const body = colors.ground[variant % colors.ground.length]!;
  if (height > 4 && width > 6) {
    polygon(
      context,
      [
        [x + 3, y],
        [x + width - 6, y + 1],
        [x + width, y + 6],
        [x + width - 1, y + height - 5],
        [x + width - 6, y + height],
        [x + 4, y + height - 1],
        [x, y + height - 6],
        [x + 1, y + 5],
      ],
      colors.groundShadow,
    );
    polygon(
      context,
      [
        [x + 5, y + 2],
        [x + width - 8, y + 3],
        [x + width - 3, y + 7],
        [x + width - 4, y + height - 7],
        [x + width - 8, y + height - 3],
        [x + 6, y + height - 4],
        [x + 3, y + height - 8],
        [x + 4, y + 6],
      ],
      body,
    );
    polygon(
      context,
      [
        [x + 5, y + 3],
        [x + width * 0.62, y + 3],
        [x + width * 0.46, y + height * 0.42],
        [x + 4, y + height * 0.58],
      ],
      colors.groundHighlight,
    );
    polygon(
      context,
      [
        [x + width * 0.57, y + height * 0.48],
        [x + width - 4, y + height * 0.3],
        [x + width - 5, y + height - 7],
        [x + width * 0.62, y + height - 5],
      ],
      colors.groundShadow,
    );
    if (palette === "meadow" && variant % 3 === 0) {
      pixel(context, x + width * 0.52, y + 8, 3, 3, colors.accent);
      pixel(context, x + width * 0.57, y + 8, 6, 2, colors.surfaceLight);
    } else if (palette === "dungeon" && variant % 2 === 0) {
      pixel(context, x + width * 0.48, y + 7, 3, 5, colors.accent);
    } else if (palette === "water" && variant % 2 === 0) {
      pixel(context, x + width * 0.52, y + 7, 4, 5, colors.accent);
    } else if (palette === "mountains" && variant % 2 === 1) {
      pixel(context, x + width * 0.55, y + 8, 4, 4, "#dcecf5");
    } else if (palette === "boss" && variant % 2 === 0) {
      pixel(context, x + width * 0.5, y + height - 7, 6, 2, colors.accent);
    }
  }
}

function drawTerrainPlatform(
  context: CanvasRenderingContext2D,
  platform: { x: number; y: number; width: number; height: number },
  palette: LevelPalette,
  isGround: boolean,
  cameraX: number,
) {
  const colors = environmentPalette[palette];
  const tileWidth = 40;
  const tileHeight = 24;
  pixel(
    context,
    platform.x,
    platform.y,
    platform.width,
    platform.height,
    colors.groundShadow,
  );
  const firstTile = Math.max(
    platform.x,
    Math.floor((cameraX - platform.x) / tileWidth) * tileWidth + platform.x,
  );
  const lastTile = Math.min(
    platform.x + platform.width,
    cameraX + VIEW_WIDTH + tileWidth,
  );
  for (let tileX = firstTile; tileX < lastTile; tileX += tileWidth) {
    const width = Math.min(tileWidth, platform.x + platform.width - tileX);
    pixel(
      context,
      tileX + 1,
      platform.y + 9,
      width - 2,
      Math.max(0, platform.height - 9),
      colors.ground[1]!,
    );
    const rowOffset =
      Math.floor((platform.y + tileX / tileWidth) / tileHeight) % 2 === 0
        ? 0
        : tileWidth / 2;
    for (
      let rowY = platform.y + 10;
      rowY < platform.y + platform.height;
      rowY += tileHeight
    ) {
      const tileXOffset = tileX + rowOffset;
      if (tileXOffset >= platform.x + platform.width) continue;
      drawTerrainTile(
        context,
        tileXOffset,
        rowY,
        Math.min(tileWidth - 2, platform.x + platform.width - tileXOffset),
        Math.min(tileHeight, platform.y + platform.height - rowY),
        palette,
        Math.abs(
          Math.floor(tileXOffset / tileWidth) + Math.floor(rowY / tileHeight),
        ),
      );
    }
    pixel(
      context,
      tileX,
      platform.y,
      width,
      isGround ? 11 : 8,
      colors.surfaceShadow,
    );
    pixel(
      context,
      tileX + 1,
      platform.y,
      Math.max(1, width - 2),
      6,
      colors.surface,
    );
    pixel(
      context,
      tileX + 4,
      platform.y + 1,
      Math.max(2, width * 0.44),
      3,
      colors.surfaceLight,
    );
    if (palette === "meadow") {
      pixel(
        context,
        tileX + 2,
        platform.y + 6,
        Math.max(2, width - 4),
        4,
        colors.surface,
      );
      if (isGround && Math.floor(tileX / tileWidth) % 2 === 0) {
        pixel(context, tileX + 10, platform.y + 8, 8, 4, colors.accent);
        pixel(context, tileX + 18, platform.y + 9, 9, 3, colors.surface);
      }
    } else if (palette === "mountains") {
      pixel(
        context,
        tileX + width * 0.55,
        platform.y + 1,
        Math.max(3, width * 0.28),
        3,
        "#ffffff",
      );
      pixel(
        context,
        tileX + width * 0.7,
        platform.y + 5,
        Math.max(3, width * 0.2),
        3,
        "#dcecf5",
      );
    } else if (palette === "water") {
      pixel(
        context,
        tileX + 6,
        platform.y + 7,
        Math.max(3, width * 0.22),
        2,
        "#b0ece0",
      );
    } else if (
      palette === "boss" &&
      isGround &&
      Math.floor(tileX / tileWidth) % 3 === 0
    ) {
      pixel(context, tileX + 8, platform.y + 9, 13, 3, colors.accent);
      pixel(context, tileX + 13, platform.y + 12, 7, 2, "#d95753");
    }
  }
}

function drawGroundDecorations(
  context: CanvasRenderingContext2D,
  level: ReturnType<typeof currentLevel>,
  cameraX: number,
) {
  const start = Math.floor(cameraX / 700) * 700 - 700;
  for (let x = start; x < cameraX + VIEW_WIDTH + 700; x += 700) {
    if (level.palette === "meadow")
      drawMeadowFlowers(context, x + 275, level.groundY);
    if (level.palette === "dungeon") {
      if (Math.floor(x / 700) % 2 === 0)
        drawPixelMushrooms(context, x + 310, level.groundY, 0.6);
      drawPixelCrystal(context, x + 64, level.groundY, "#e8a345", 0.68);
    }
    if (level.palette === "water") {
      drawSeaweed(context, x + 220, level.groundY, 54, Math.floor(x / 700));
      if (Math.floor(x / 700) % 2 === 0) {
        pixel(context, x + 426, level.groundY - 12, 22, 12, "#cfbda0");
        pixel(context, x + 430, level.groundY - 16, 15, 6, "#e5d4b4");
        pixel(context, x + 434, level.groundY - 10, 7, 8, "#8f806d");
      }
    }
    if (level.palette === "mountains" && Math.floor(x / 700) % 2 === 0) {
      pixel(context, x + 380, level.groundY - 24, 36, 15, "#f2f8fc");
      pixel(context, x + 388, level.groundY - 30, 22, 7, "#ffffff");
      pixel(context, x + 396, level.groundY - 10, 16, 10, "#8292a4");
    }
    if (level.palette === "boss" && Math.floor(x / 700) % 2 === 0) {
      pixel(context, x + 388, level.groundY - 5, 25, 5, "#f09a48");
      pixel(context, x + 394, level.groundY - 10, 15, 5, "#c95355");
    }
  }
}

function drawStyledBoss(
  context: CanvasRenderingContext2D,
  enemy: Enemy,
  reducedMotion: boolean,
): number {
  const type: BossType = enemy.bossType ?? "final";
  const bossSprites: Record<BossType, StandaloneSprite> = {
    meadow: "boss-meadow",
    dungeon: "boss-dungeon",
    water: "boss-water",
    mountains: "boss-mountains",
    final: "boss-final",
  };
  const spriteName = bossSprites[type];
  const defeated = "defeatTimeRemaining" in enemy;
  const defeatedTime = defeated ? Number(enemy.defeatTimeRemaining) : 0.48;
  const bob = reducedMotion ? 0 : Math.sin(enemy.age * 4) * 2;
  let pose: BossPose | undefined;
  if (defeated) {
    pose = "defeated";
  } else if (enemy.flashSeconds > 0) {
    pose = "hurt";
  } else if (enemy.specialAttackSeconds > 0) {
    if (type === "dungeon" && enemy.bossAttackMode === "dive") {
      pose = "dive";
    } else if (type === "final" && enemy.bossAttackMode === "lightning") {
      pose = "attack-lightning";
    } else if (type === "final" && enemy.bossAttackMode === "fire") {
      pose = "attack-fire";
    } else {
      pose = "attack";
    }
  } else if (enemy.windupSeconds > 0 && type === "dungeon") {
    pose = "windup";
  }
  const widthScale = type === "water" ? 1.62 : type === "meadow" ? 1.3 : 1.2;
  const heightScale = type === "water" ? 0.86 : 1;
  const visualWidth = enemy.width * widthScale;
  const visualHeight = enemy.height * heightScale;
  const visualX = enemy.x + (enemy.width - visualWidth) / 2;
  const visualY = enemy.y + enemy.height - visualHeight + bob;
  context.save();
  if (enemy.flashSeconds > 0) context.filter = "brightness(2.4)";
  if (defeated) {
    context.globalAlpha = Math.max(0.12, defeatedTime / 0.48);
  }
  const mirror = enemy.direction === -1;
  if (mirror) {
    context.translate(enemy.x * 2 + enemy.width, 0);
    context.scale(-1, 1);
  }
  const drawn =
    (pose !== undefined &&
      drawBossPose(
        context,
        type,
        pose,
        visualX,
        visualY,
        visualWidth,
        visualHeight,
      )) ||
    drawStandaloneSprite(
      context,
      spriteName,
      visualX,
      visualY,
      visualWidth,
      visualHeight,
      "bottom",
    );
  if (!drawn) {
    drawStandaloneSprite(
      context,
      "boss",
      enemy.x - 14,
      enemy.y - 8 + bob,
      enemy.width + 28,
      enemy.height + 18,
      "bottom",
    );
  }
  if (mirror) context.scale(-1, 1);
  context.restore();
  return visualY;
}

function drawBossAttackTelegraph(
  context: CanvasRenderingContext2D,
  enemy: Enemy,
  groundY: number,
) {
  if (enemy.kind !== "boss" || enemy.windupSeconds <= 0) return;
  const targetX = enemy.attackTargetX;
  if (enemy.bossAttackMode === "lightning") {
    context.fillStyle = "rgba(244,203,98,0.22)";
    context.fillRect(targetX - 34, 0, 68, groundY - 8);
    context.fillStyle = "#f4cb62";
    context.fillRect(targetX - 42, groundY - 12, 84, 8);
    context.fillStyle = "#fff7fc";
    context.fillRect(targetX - 3, 0, 6, groundY - 16);
  } else if (enemy.bossAttackMode === "electric") {
    context.strokeStyle = "#f4cb62";
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(enemy.x + enemy.width / 2, enemy.attackTargetY);
    context.lineTo(targetX, enemy.attackTargetY);
    context.stroke();
    context.strokeStyle = "#fff7fc";
    context.lineWidth = 3;
    context.stroke();
  } else {
    const start =
      enemy.bossAttackMode === "charge" ? enemy.x + enemy.width / 2 : targetX;
    const left = Math.min(start, targetX) - 34;
    const width = Math.max(68, Math.abs(targetX - start) + 68);
    context.fillStyle = enemy.bossAttackMode === "snow" ? "#d9f3ff" : "#f4cb62";
    context.fillRect(left, groundY - 11, width, 7);
    context.fillStyle = "#fff7fc";
    context.fillRect(targetX - 4, groundY - 16, 8, 15);
    if (enemy.bossAttackMode === "dive") {
      context.fillRect(targetX - 22, 132, 44, 5);
      context.fillRect(targetX - 3, 132, 6, groundY - 148);
    }
  }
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
  const colors = environmentPalette[level.palette];
  context.fillStyle = colors.sky;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  context.save();
  context.translate(
    state.cameraX ? -state.cameraX : 0,
    state.cameraY ? -state.cameraY : 0,
  );
  drawPixelBackground(context, level, state);

  for (const platform of level.platforms) {
    const isGround = platform.y === level.groundY;
    drawTerrainPlatform(
      context,
      platform,
      level.palette,
      isGround,
      state.cameraX,
    );
  }
  drawGroundDecorations(context, level, state.cameraX);

  for (const pipe of level.pipes) drawPipe(context, pipe);

  for (const boat of state.movingPlatforms) {
    if (
      drawStandaloneSprite(
        context,
        "boat",
        boat.x,
        boat.y - 8,
        boat.width,
        32,
      ) ||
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
    if (typeof context.rotate === "function") {
      context.save();
      context.translate(hazard.x, hazard.y);
      context.rotate(angle);
      context.globalAlpha = active ? 1 : 0.48;
      drewHazard = drawStandaloneSprite(
        context,
        "firebar",
        -hazard.length,
        -68,
        hazard.length * 2,
        136,
      );
      if (!drewHazard) {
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
          136,
        );
      }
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
      !drawStandaloneSprite(
        context,
        cracked ? "cracked-brick" : "brick",
        brick.x,
        brick.y,
        brick.width,
        brick.height,
        "bottom",
      ) &&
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
    const frame = Math.floor(state.worldTime * 8);
    const coinSprite: StandaloneSprite =
      level.palette === "boss"
        ? "star-medallion"
        : (["coin-side", "coin", "coin-front-alt", "coin-front"] as const)[
            frame % 4
          ]!;
    if (drawStandaloneSprite(context, coinSprite, coin.x, coin.y - 2, 20, 28)) {
      continue;
    }
    if (
      drawAtlasRegion(
        context,
        "items",
        384 + (frame % 3) * 64,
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
      drawStandaloneSprite(
        context,
        "fire-flower",
        flower.x - 4,
        level.groundY - 42,
        42,
        42,
        "bottom",
      ) ||
      drawAtlasCell(
        context,
        "items",
        1,
        2,
        4,
        4,
        flower.x - 4,
        level.groundY - 42,
        42,
        42,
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
    if (enemy.kind === "boss") {
      drawBossAttackTelegraph(context, enemy, level.groundY);
      if (
        enemy.bossAttackMode === "lightning" &&
        enemy.specialAttackSeconds > 0
      ) {
        drawStandaloneSprite(
          context,
          "boss-lightning",
          enemy.attackTargetX - 48,
          0,
          96,
          level.groundY - 6,
          "bottom",
        );
        context.fillStyle = "#f4cb62";
        context.fillRect(enemy.attackTargetX - 43, level.groundY - 18, 86, 12);
      }
      if (enemy.bossAttackMode === "charge" && enemy.specialAttackSeconds > 0) {
        const dustX =
          enemy.direction === -1 ? enemy.x + enemy.width - 2 : enemy.x - 34;
        drawStandaloneSprite(
          context,
          "boss-charge-dust",
          dustX,
          level.groundY - 28,
          34,
          26,
          "bottom",
        );
      }
      const bossVisualY = drawStyledBoss(context, enemy, state.reducedMotion);
      if (enemy.health > 0 && !("defeatTimeRemaining" in enemy)) {
        context.fillStyle = "#251137";
        context.fillRect(enemy.x + 3, bossVisualY - 10, enemy.width - 6, 6);
        context.fillStyle = "#e5b45f";
        context.fillRect(
          enemy.x + 4,
          bossVisualY - 9,
          (enemy.width - 8) * (enemy.health / enemy.maxHealth),
          4,
        );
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
    }[enemy.kind];
    const enemySpriteName = (
      {
        walker: "walker",
        thrower: "thrower",
        flyer: "flyer",
        burrower: "burrower",
        armored: "armored",
        fish: "fish",
        jellyfish: "jellyfish",
        "pipe-flower": "pipe-flower",
      } as const
    )[enemy.kind];
    const enemyBob =
      !state.reducedMotion &&
      (enemy.kind === "flyer" || enemy.kind === "jellyfish")
        ? Math.sin(enemy.age * (enemy.kind === "flyer" ? 14 : 8)) * 3
        : 0;
    const enemySpriteWidth = enemy.width + 12;
    const enemySpriteHeight = enemy.height + 10;
    const enemySpriteLeft = enemy.x + enemy.width / 2 - enemySpriteWidth / 2;
    if (
      ["fish", "jellyfish", "pipe-flower"].includes(enemy.kind) &&
      (enemySpriteLeft < state.cameraX ||
        enemySpriteLeft + enemySpriteWidth > state.cameraX + VIEW_WIDTH)
    ) {
      continue;
    }
    let drewEnemy = false;
    const mirrorEnemy = enemy.direction === 1;
    if (mirrorEnemy) {
      context.save();
      context.translate(enemy.x * 2 + enemy.width, 0);
      context.scale(-1, 1);
    }
    drewEnemy = drawStandaloneSprite(
      context,
      enemySpriteName,
      enemy.x + enemy.width / 2 - enemySpriteWidth / 2,
      enemy.y + enemy.height - enemySpriteHeight + enemyBob,
      enemySpriteWidth,
      enemySpriteHeight,
      "bottom",
    );
    if (!drewEnemy && getAtlas("enemies")) {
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
    }
    if (mirrorEnemy) context.restore();
    if (drewEnemy) {
      if (enemy.health > 1) {
        context.fillStyle = "#251137";
        context.fillRect(enemy.x + 2, enemy.y - 8, enemy.width - 4, 4);
        context.fillStyle = "#8db69a";
        context.fillRect(
          enemy.x + 3,
          enemy.y - 7,
          (enemy.width - 6) * (enemy.health / 3),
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
    } as const;
    const [body, accent] = colors[enemy.kind];
    context.fillStyle = enemy.flashSeconds > 0 ? "#fff7fc" : body;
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
    if (["thrower", "jellyfish"].includes(enemy.kind)) {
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
        (enemy.width - 6) * (enemy.health / 3),
        2,
      );
    }
    if (
      !state.reducedMotion &&
      ["walker", "thrower", "burrower", "armored"].includes(enemy.kind)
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

  if (state.bossIntroSeconds > 0 && state.bossIntroText) {
    const left = state.cameraX + 44;
    context.fillStyle = "rgba(37,17,54,0.94)";
    context.fillRect(left, 66, VIEW_WIDTH - 88, 76);
    context.strokeStyle = "#f4cb62";
    context.lineWidth = 3;
    context.strokeRect(left, 66, VIEW_WIDTH - 88, 76);
    context.fillStyle = "#fff7fc";
    context.font = "bold 20px system-ui";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      state.bossIntroText,
      state.cameraX + VIEW_WIDTH / 2,
      104,
      VIEW_WIDTH - 116,
    );
    context.textAlign = "start";
    context.textBaseline = "alphabetic";
  }

  for (const particle of state.particles) {
    if (
      !drawStandaloneSprite(
        context,
        "stone",
        particle.x - 6,
        particle.y - 6,
        12,
        12,
      )
    ) {
      context.fillStyle = "#df8451";
      context.fillRect(particle.x - 6, particle.y - 6, 12, 12);
      context.fillStyle = "#f4cb62";
      context.fillRect(particle.x - 4, particle.y - 4, 8, 3);
    }
  }

  for (const pickup of level.growthPickups) {
    if (state.collectedGrowth.includes(pickup.id)) continue;
    if (
      drawStandaloneSprite(
        context,
        "mushroom",
        pickup.x - 14,
        pickup.y - 3,
        58,
        48,
      ) ||
      drawAtlasCell(
        context,
        "items",
        0,
        2,
        4,
        4,
        pickup.x - 14,
        pickup.y - 3,
        58,
        48,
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
    const mirrorProjectile = projectile.velocityX < 0;
    if (mirrorProjectile) {
      context.save();
      context.translate(projectile.x * 2, 0);
      context.scale(-1, 1);
    }
    drewProjectile = drawStandaloneSprite(
      context,
      "fireball",
      projectile.x - 11,
      projectile.y - 8,
      22,
      16,
    );
    if (!drewProjectile) {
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
    }
    if (mirrorProjectile) context.restore();
    if (drewProjectile) continue;
    context.fillStyle = "#f4cb62";
    context.fillRect(projectile.x - 7, projectile.y - 4, 14, 8);
  }

  for (const projectile of showLevelActors ? state.enemyProjectiles : []) {
    if (projectile.kind === "snow") {
      if (
        drawStandaloneSprite(
          context,
          "boss-snowball",
          projectile.x - 12,
          projectile.y - 12,
          24,
          24,
        )
      ) {
        continue;
      }
      context.fillStyle = "#8ccce8";
      context.fillRect(projectile.x - 11, projectile.y - 8, 22, 16);
      context.fillStyle = "#e9f9ff";
      context.fillRect(projectile.x - 8, projectile.y - 11, 16, 18);
      context.fillRect(projectile.x - 12, projectile.y - 3, 24, 8);
      context.fillStyle = "#ffffff";
      context.fillRect(projectile.x - 5, projectile.y - 7, 5, 4);
      context.fillRect(projectile.x + 3, projectile.y + 4, 4, 3);
      continue;
    }
    if (projectile.kind === "electric") {
      const mirrorElectric = projectile.velocityX < 0;
      if (mirrorElectric) {
        context.save();
        context.translate(projectile.x * 2, 0);
        context.scale(-1, 1);
      }
      const drewElectric = drawStandaloneSprite(
        context,
        "boss-electric-bolt",
        projectile.x - 18,
        projectile.y - 8,
        36,
        16,
      );
      if (mirrorElectric) context.restore();
      if (drewElectric) continue;
      context.fillStyle = "#57e8ed";
      context.fillRect(projectile.x - 5, projectile.y - 12, 10, 8);
      context.fillRect(projectile.x, projectile.y - 5, 8, 8);
      context.fillRect(projectile.x - 5, projectile.y + 2, 10, 8);
      context.fillRect(projectile.x - 10, projectile.y + 9, 10, 8);
      context.fillStyle = "#fff7fc";
      context.fillRect(projectile.x - 2, projectile.y - 9, 4, 7);
      context.fillRect(projectile.x + 1, projectile.y - 2, 4, 7);
      context.fillRect(projectile.x - 3, projectile.y + 5, 4, 7);
      continue;
    }
    const projectileColumn =
      projectile.kind === "paper" ? 3 : projectile.kind === "bubble" ? 0 : 1;
    const projectileRow = projectile.kind === "paper" ? 2 : 3;
    const projectileSprite =
      projectile.kind === "fire"
        ? drawStandaloneSprite(
            context,
            "fireball",
            projectile.x - 11,
            projectile.y - 9,
            22,
            18,
          )
        : projectile.kind === "bubble"
          ? drawStandaloneSprite(
              context,
              "bubble",
              projectile.x - 11,
              projectile.y - 9,
              22,
              18,
            )
          : false;
    if (
      projectileSprite ||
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
      drawStandaloneSprite(
        context,
        "bubble",
        bubble.x - bubble.size / 2,
        bubble.y,
        bubble.size,
        bubble.size,
      ) ||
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
