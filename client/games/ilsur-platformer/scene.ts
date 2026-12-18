import { drawMovingSprite, swing } from "./enemy-motion.js";
import { heroFrame, heroSheets } from "./hero.js";
import {
  FLAGPOLE_HEIGHT,
  GOLEM_SLAM_IMPACT_SECONDS,
  GOLEM_SLAM_SECONDS,
  PIPE_FLOWER_DEFEAT_ANIMATION_SECONDS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type GameState,
} from "./game.js";
import {
  currentLevel,
  LEVELS,
  levelGoalLayout,
  type PipeDefinition,
} from "./campaign.js";
import type { BossType } from "./campaign.js";
import type { Enemy } from "./game.js";
import { bossIntroVisibleText } from "./bosses.js";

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
  | "scene-boss"
  | "scene-dungeon"
  | "scene-ground-boss"
  | "scene-ground-dungeon"
  | "scene-ground-meadow"
  | "scene-ground-mountains"
  | "scene-ground-water"
  | "scene-meadow-a"
  | "scene-meadow-b"
  | "scene-meadow-c"
  | "scene-rock"
  | "scene-secret"
  | "scene-snowman"
  | "scene-sun"
  | "scene-water-a"
  | "scene-water-b"
  | "scene-water-c"
  | "walker"
  | "thrower"
  | "flyer"
  | "burrower"
  | "armored"
  | "enemy-rat"
  | "dungeon-golem"
  | "sky-cannon"
  | "cave-spider"
  | "cave-bat"
  | "fire-dragon"
  | "fish"
  | "jellyfish"
  | "sky-gust"
  | "sky-cloud-ray"
  | "sky-storm-orb"
  | "sky-electric-orb"
  | "sky-lightning-strike"
  | "sky-cloud-platform"
  | "sky-cloud-mountain"
  | "sky-cloudstone-surface"
  | "pipe-flower"
  | "boss"
  | "boss-meadow"
  | "boss-dungeon"
  | "boss-water"
  | "boss-mountains"
  | "boss-sky"
  | "boss-final"
  | "boss-charge-dust"
  | "boss-electric-bolt"
  | "boss-snowball"
  | "boss-lightning"
  | "boat"
  | "brick"
  | "bubble"
  | "banana"
  | "cracked-brick"
  | "fire-flower"
  | "fireball"
  | "firebar"
  | "mushroom"
  | "pipe"
  | "stone"
  | "hanging-lantern"
  | "wall-lantern"
  | "stalactites"
  | "amber-crystals"
  | "violet-crystals"
  | "cave-mushrooms"
  | "meadow-flowers"
  | "water-seaweed-a"
  | "water-seaweed-b"
  | "water-shells"
  | "snow-tree-a"
  | "snow-tree-b"
  | "snow-mountain-a"
  | "snow-mountain-b"
  | "boss-web"
  | "boss-skull"
  | "boss-brazier"
  | "castle-cavern"
  | "castle-fortress"
  | "castle-ice"
  | "castle-meadow"
  | "castle-water"
  | "castle-sky";

// Choose one set before preloading so phones never fetch both resolutions.
const retinaHero =
  typeof window !== "undefined" &&
  window.devicePixelRatio > 1 &&
  !window.matchMedia?.("(pointer: coarse)")?.matches;
const atlasUrls: Record<ArtAtlas, string> = {
  player: retinaHero
    ? new URL("./assets/art/player-atlas-retina.webp", import.meta.url).href
    : new URL("./assets/art/player-atlas.webp", import.meta.url).href,
  "player-walk": retinaHero
    ? new URL("./assets/art/player-walk-atlas-retina.webp", import.meta.url)
        .href
    : new URL("./assets/art/player-walk-atlas.webp", import.meta.url).href,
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
  sky: new URL("./assets/art/bosses/sky.webp", import.meta.url).href,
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
  sky: {
    attack: new URL(
      "./assets/art/bosses/poses/sky-attack.webp",
      import.meta.url,
    ).href,
    hurt: new URL("./assets/art/bosses/poses/sky-hurt.webp", import.meta.url)
      .href,
    defeated: new URL(
      "./assets/art/bosses/poses/sky-defeated.webp",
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
  skyLightningStrike: new URL(
    "./assets/art/bosses/sky-lightning-strike.webp",
    import.meta.url,
  ).href,
};
const standaloneSpriteUrls: Record<StandaloneSprite, string> = {
  "scene-boss": new URL("./assets/art/scenery/boss.webp", import.meta.url).href,
  "scene-dungeon": new URL("./assets/art/scenery/dungeon.webp", import.meta.url)
    .href,
  "scene-ground-boss": new URL(
    "./assets/art/scenery/ground-boss.webp",
    import.meta.url,
  ).href,
  "scene-ground-dungeon": new URL(
    "./assets/art/scenery/ground-dungeon.webp",
    import.meta.url,
  ).href,
  "scene-ground-meadow": new URL(
    "./assets/art/scenery/ground-meadow.webp",
    import.meta.url,
  ).href,
  "scene-ground-mountains": new URL(
    "./assets/art/scenery/ground-mountains.webp",
    import.meta.url,
  ).href,
  "scene-ground-water": new URL(
    "./assets/art/scenery/ground-water.webp",
    import.meta.url,
  ).href,
  "scene-meadow-a": new URL(
    "./assets/art/scenery/meadow-a.webp",
    import.meta.url,
  ).href,
  "scene-meadow-b": new URL(
    "./assets/art/scenery/meadow-b.webp",
    import.meta.url,
  ).href,
  "scene-meadow-c": new URL(
    "./assets/art/scenery/meadow-c.webp",
    import.meta.url,
  ).href,
  "scene-rock": new URL(
    "./assets/art/scenery/rock.webp?no-inline",
    import.meta.url,
  ).href,
  "scene-secret": new URL("./assets/art/scenery/secret.webp", import.meta.url)
    .href,
  "scene-snowman": new URL("./assets/art/scenery/snowman.webp", import.meta.url)
    .href,
  "scene-sun": new URL("./assets/art/scenery/sun.webp", import.meta.url).href,
  "scene-water-a": new URL("./assets/art/scenery/water-a.webp", import.meta.url)
    .href,
  "scene-water-b": new URL("./assets/art/scenery/water-b.webp", import.meta.url)
    .href,
  "scene-water-c": new URL("./assets/art/scenery/water-c.webp", import.meta.url)
    .href,
  walker: new URL("./assets/art/enemies/round-stomper.webp", import.meta.url)
    .href,
  thrower: new URL("./assets/art/enemies/thrower.webp", import.meta.url).href,
  flyer: new URL("./assets/art/enemies/flyer.webp", import.meta.url).href,
  burrower: new URL("./assets/art/enemies/burrower.webp", import.meta.url).href,
  armored: new URL("./assets/art/enemies/armored-beetle.webp", import.meta.url)
    .href,
  "enemy-rat": new URL("./assets/art/enemies/rat.webp", import.meta.url).href,
  "dungeon-golem": new URL(
    "./assets/art/enemies/dungeon-golem.webp",
    import.meta.url,
  ).href,
  "sky-cannon": new URL("./assets/art/enemies/sky-cannon.webp", import.meta.url)
    .href,
  "cave-spider": new URL(
    "./assets/art/enemies/cave-spider.webp",
    import.meta.url,
  ).href,
  "cave-bat": new URL("./assets/art/enemies/cave-bat.webp", import.meta.url)
    .href,
  "fire-dragon": new URL(
    "./assets/art/enemies/fire-dragon.webp",
    import.meta.url,
  ).href,
  fish: new URL("./assets/art/enemies/fish.webp", import.meta.url).href,
  jellyfish: new URL("./assets/art/enemies/jellyfish.webp", import.meta.url)
    .href,
  "sky-gust": new URL("./assets/art/enemies/gust.webp", import.meta.url).href,
  "sky-cloud-ray": new URL(
    "./assets/art/enemies/cloud-ray.webp",
    import.meta.url,
  ).href,
  "sky-storm-orb": new URL(
    "./assets/art/enemies/storm-orb.webp",
    import.meta.url,
  ).href,
  "sky-electric-orb": new URL(
    "./assets/art/bosses/sky-electric-orb.webp",
    import.meta.url,
  ).href,
  "sky-lightning-strike": BOSS_EFFECT_URLS.skyLightningStrike,
  "sky-cloud-platform": new URL(
    "./assets/art/environment/biomes/sky-cloud-platform.webp",
    import.meta.url,
  ).href,
  "sky-cloud-mountain": new URL(
    "./assets/art/environment/biomes/sky-cloud-mountain.webp",
    import.meta.url,
  ).href,
  "sky-cloudstone-surface": new URL(
    "./assets/art/environment/biomes/sky-cloudstone-surface.webp",
    import.meta.url,
  ).href,
  "pipe-flower": new URL(
    "./assets/art/enemies/pipe-flower.webp",
    import.meta.url,
  ).href,
  boss: BOSS_SPRITE_URLS.final,
  "boss-meadow": BOSS_SPRITE_URLS.meadow,
  "boss-dungeon": BOSS_SPRITE_URLS.dungeon,
  "boss-water": BOSS_SPRITE_URLS.water,
  "boss-mountains": BOSS_SPRITE_URLS.mountains,
  "boss-sky": BOSS_SPRITE_URLS.sky,
  "boss-final": BOSS_SPRITE_URLS.final,
  "boss-charge-dust": BOSS_EFFECT_URLS.chargeDust,
  "boss-electric-bolt": BOSS_EFFECT_URLS.electricBolt,
  "boss-snowball": BOSS_EFFECT_URLS.snowball,
  "boss-lightning": BOSS_EFFECT_URLS.lightningStrike,
  boat: new URL("./assets/art/items/boat.webp", import.meta.url).href,
  brick: new URL("./assets/art/items/brick.webp", import.meta.url).href,
  bubble: new URL("./assets/art/items/bubble.webp", import.meta.url).href,
  banana: new URL("../ilsur-lovit-chleny/assets/banana.webp", import.meta.url)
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
  stone: new URL("./assets/art/items/stone.webp", import.meta.url).href,
  "hanging-lantern": new URL(
    "./assets/art/environment/dungeon/hanging-lantern.webp",
    import.meta.url,
  ).href,
  "wall-lantern": new URL(
    "./assets/art/environment/dungeon/wall-lantern.webp",
    import.meta.url,
  ).href,
  stalactites: new URL(
    "./assets/art/environment/dungeon/stalactites.webp",
    import.meta.url,
  ).href,
  "amber-crystals": new URL(
    "./assets/art/environment/dungeon/amber-crystals.webp",
    import.meta.url,
  ).href,
  "violet-crystals": new URL(
    "./assets/art/environment/dungeon/violet-crystals.webp",
    import.meta.url,
  ).href,
  "cave-mushrooms": new URL(
    "./assets/art/environment/dungeon/mushrooms.webp",
    import.meta.url,
  ).href,
  "meadow-flowers": new URL(
    "./assets/art/environment/biomes/meadow-flowers.webp",
    import.meta.url,
  ).href,
  "water-seaweed-a": new URL(
    "./assets/art/environment/biomes/water-seaweed-a.webp",
    import.meta.url,
  ).href,
  "water-seaweed-b": new URL(
    "./assets/art/environment/biomes/water-seaweed-b.webp",
    import.meta.url,
  ).href,
  "water-shells": new URL(
    "./assets/art/environment/biomes/water-shells.webp",
    import.meta.url,
  ).href,
  "snow-tree-a": new URL(
    "./assets/art/environment/biomes/snow-tree-a.webp",
    import.meta.url,
  ).href,
  "snow-tree-b": new URL(
    "./assets/art/environment/biomes/snow-tree-b.webp",
    import.meta.url,
  ).href,
  "snow-mountain-a": new URL(
    "./assets/art/environment/biomes/snow-mountain-a.webp",
    import.meta.url,
  ).href,
  "snow-mountain-b": new URL(
    "./assets/art/environment/biomes/snow-mountain-b.webp",
    import.meta.url,
  ).href,
  "boss-web": new URL(
    "./assets/art/environment/biomes/boss-web.webp",
    import.meta.url,
  ).href,
  "boss-skull": new URL(
    "./assets/art/environment/biomes/boss-skull.webp",
    import.meta.url,
  ).href,
  "boss-brazier": new URL(
    "./assets/art/environment/biomes/boss-brazier.webp",
    import.meta.url,
  ).href,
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
  "castle-sky": new URL("./assets/art/castles/sky.webp", import.meta.url).href,
};

export const THEMED_ENEMY_ART_URLS = {
  rat: standaloneSpriteUrls["enemy-rat"],
  golem: standaloneSpriteUrls["dungeon-golem"],
  cannon: standaloneSpriteUrls["sky-cannon"],
  spider: standaloneSpriteUrls["cave-spider"],
  bat: standaloneSpriteUrls["cave-bat"],
  dragon: standaloneSpriteUrls["fire-dragon"],
} as const;
export const BIOME_ART_URLS: Record<string, string> = Object.fromEntries(
  [
    "meadow-flowers",
    "water-seaweed-a",
    "water-seaweed-b",
    "water-shells",
    "snow-tree-a",
    "snow-tree-b",
    "snow-mountain-a",
    "snow-mountain-b",
    "boss-web",
    "boss-skull",
    "boss-brazier",
  ].map((name) => [name, standaloneSpriteUrls[name as StandaloneSprite]]),
);
export const DUNGEON_ART_URLS: Record<string, string> = Object.fromEntries(
  [
    "hanging-lantern",
    "wall-lantern",
    "stalactites",
    "amber-crystals",
    "violet-crystals",
    "cave-mushrooms",
  ].map((name) => [name, standaloneSpriteUrls[name as StandaloneSprite]]),
);
const standaloneSpriteCache = new Map<StandaloneSprite, HTMLImageElement>();
const bossPoseSpriteUrls = Object.fromEntries(
  Object.entries(BOSS_POSE_URLS).flatMap(([type, poses]) =>
    Object.entries(poses).map(([pose, url]) => [`${type}-${pose}`, url!]),
  ),
) as Record<string, string>;
const warmedBosses = new Set<BossType>();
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
    "./assets/art/items/pipe-parts/top-left.webp",
    import.meta.url,
  ).href,
  "top-center": new URL(
    "./assets/art/items/pipe-parts/top-center.webp",
    import.meta.url,
  ).href,
  "top-right": new URL(
    "./assets/art/items/pipe-parts/top-right.webp",
    import.meta.url,
  ).href,
  "middle-left": new URL(
    "./assets/art/items/pipe-parts/middle-left.webp",
    import.meta.url,
  ).href,
  "middle-center": new URL(
    "./assets/art/items/pipe-parts/middle-center.webp",
    import.meta.url,
  ).href,
  "middle-right": new URL(
    "./assets/art/items/pipe-parts/middle-right.webp",
    import.meta.url,
  ).href,
  "bottom-left": new URL(
    "./assets/art/items/pipe-parts/bottom-left.webp",
    import.meta.url,
  ).href,
  "bottom-center": new URL(
    "./assets/art/items/pipe-parts/bottom-center.webp",
    import.meta.url,
  ).href,
  "bottom-right": new URL(
    "./assets/art/items/pipe-parts/bottom-right.webp",
    import.meta.url,
  ).href,
};
const pipePartCache = new Map<PipePart, HTMLImageElement>();
export const MOBILE_CANVAS_OBJECT_POSITION_Y = 0.6;

export function resetSceneArtworkCache() {
  atlasCache.clear();
  standaloneSpriteCache.clear();
  warmedBosses.clear();
  bossPoseSpriteCache.clear();
  meadowSpriteCache.clear();
  pipePartCache.clear();
}

async function preloadArtworkGroup<Name extends string>(
  cache: Map<Name, HTMLImageElement>,
  urls: Partial<Record<Name, string>>,
) {
  await Promise.all(
    (Object.entries(urls) as [Name, string][]).map(async ([name, src]) => {
      const key = name as Name;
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
  // Request the opening landscape without blocking play on its decode.
  for (const name of [
    "scene-ground-meadow",
    "scene-sun",
    "scene-meadow-a",
    "scene-meadow-b",
    "scene-meadow-c",
  ] as const)
    getStandaloneSprite(name);
  await Promise.all([
    preloadArtworkGroup(atlasCache, {
      player: atlasUrls.player,
      "player-walk": atlasUrls["player-walk"],
      enemies: atlasUrls.enemies,
      items: atlasUrls.items,
    }),
    preloadArtworkGroup(standaloneSpriteCache, {
      banana: standaloneSpriteUrls.banana,
    }),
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
  if (inSecretRoom) {
    if (sceneWidth <= 0 || sceneHeight <= 0) return currentCameraY;
    // CSS object-fit: cover crops the room above and below the visible scene.
    const visibleHeight = Math.min(
      canvasHeight,
      (sceneHeight * canvasWidth) / sceneWidth,
    );
    const cropTop =
      (canvasHeight - visibleHeight) * MOBILE_CANVAS_OBJECT_POSITION_Y;
    const spriteTop = playerTop - 12;
    const margin = Math.max(
      0,
      Math.min(32, (visibleHeight - (playerBottom - spriteTop)) / 2),
    );
    const minCamera = playerBottom + margin - visibleHeight - cropTop;
    // Reserve screen pixels for the HUD even when the canvas is scaled down.
    const hudMargin = Math.min(
      (48 * visibleHeight) / sceneHeight,
      visibleHeight - (playerBottom - spriteTop) - margin,
    );
    const maxCamera = spriteTop - Math.max(margin, hudMargin) - cropTop;
    return Math.min(maxCamera, Math.max(minCamera, currentCameraY));
  }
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
  ...heroSheets,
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

// Both collectible types use a 20 × 24 hit area. Only the image moves.
function drawBanana(
  context: CanvasRenderingContext2D,
  coin: { x: number; y: number },
  state: GameState,
) {
  const sprite = getStandaloneSprite("banana");
  if (!sprite || typeof context.drawImage !== "function") return false;
  const phase = state.elapsedSeconds * 4 + coin.x * 0.018;
  const bob = state.reducedMotion ? 0 : Math.sin(phase) * 2;
  context.save();
  context.translate(coin.x + 10, coin.y + 12 + bob);
  context.rotate(Math.PI);
  context.drawImage(sprite, -13, -13, 26, 26);
  context.restore();
  return true;
}

function drawStandaloneSprite(
  context: CanvasRenderingContext2D,
  name: StandaloneSprite,
  x: number,
  y: number,
  width: number,
  height: number,
  anchor: "center" | "bottom" | "top" = "center",
  sizing: "contain" | "stretch" = "contain",
  moving?: Enemy,
): boolean {
  const sprite = getStandaloneSprite(name);
  if (!sprite || typeof context.drawImage !== "function") return false;
  const scale = Math.min(
    width / sprite.naturalWidth,
    height / sprite.naturalHeight,
  );
  const drawWidth = sizing === "stretch" ? width : sprite.naturalWidth * scale;
  const drawHeight =
    sizing === "stretch" ? height : sprite.naturalHeight * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY =
    anchor === "bottom"
      ? y + height - drawHeight
      : anchor === "top"
        ? y
        : y + (height - drawHeight) / 2;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  if (moving)
    drawMovingSprite(
      context,
      sprite,
      drawX,
      drawY,
      drawWidth,
      drawHeight,
      moving,
    );
  else context.drawImage(sprite, drawX, drawY, drawWidth, drawHeight);
  context.imageSmoothingEnabled = wasSmoothingEnabled;
  return true;
}

function getBossPose(type: BossType, pose: string) {
  const key = `${type}-${pose}`;
  const url = bossPoseSpriteUrls[key];
  if (!url || typeof Image === "undefined") return undefined;
  let sprite = bossPoseSpriteCache.get(key);
  if (!sprite) {
    sprite = new Image();
    sprite.src = url;
    bossPoseSpriteCache.set(key, sprite);
  }
  return sprite;
}

function drawBossPose(
  context: CanvasRenderingContext2D,
  type: BossType,
  pose: BossPose,
  x: number,
  y: number,
  width: number,
  height: number,
  moving?: Enemy,
): boolean {
  const sprite = getBossPose(type, pose);
  if (!sprite || !sprite.complete || sprite.naturalWidth <= 0) return false;
  const scale = Math.min(
    width / sprite.naturalWidth,
    height / sprite.naturalHeight,
  );
  const drawWidth = sprite.naturalWidth * scale;
  const drawHeight = sprite.naturalHeight * scale;
  const wasSmoothingEnabled = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  if (moving)
    drawMovingSprite(
      context,
      sprite,
      x + (width - drawWidth) / 2,
      y + height - drawHeight,
      drawWidth,
      drawHeight,
      moving,
    );
  else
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
  context.imageSmoothingEnabled = name === "player" || name === "player-walk";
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
          tileWidth + 1,
          height + 1,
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

function drawPipe(
  context: CanvasRenderingContext2D,
  pipe: PipeDefinition,
  snowCovered = false,
) {
  const drawSnow = (surfaceY = pipe.y) => {
    if (snowCovered)
      drawSnowCap(context, pipe.x - 5, surfaceY, pipe.width + 10);
  };
  if (drawModularPipe(context, pipe)) {
    drawSnow();
    return;
  }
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
    drawSnow();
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
    drawSnow();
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
  drawSnow(pipe.y - 6);
}

function drawPlayer(
  context: CanvasRenderingContext2D,
  state: GameState,
  showDefeatEyes = false,
) {
  const player = state.player;
  const walking =
    !state.reducedMotion &&
    player.grounded &&
    !player.crouched &&
    Math.abs(player.velocityX) > 10;
  const frame = heroFrame(player, state.worldTime, state.reducedMotion);
  context.save();
  if (player.facing === -1) {
    context.translate(player.x * 2 + player.width, 0);
    context.scale(-1, 1);
  }
  const drawn = drawAtlasCell(
    context,
    frame.sheet,
    frame.column,
    frame.row,
    3,
    frame.rows,
    frame.x,
    frame.y,
    frame.width,
    frame.height,
  );
  context.restore();
  if (drawn) {
    if (
      player.size === "fire" &&
      !state.reducedMotion &&
      state.worldTime - state.lastShotTime < 0.06
    ) {
      context.fillStyle = "#ffbe32";
      context.fillRect(frame.muzzle.x - 5, frame.muzzle.y - 2, 10, 4);
      context.fillStyle = "#fffbc0";
      context.fillRect(frame.muzzle.x - 2, frame.muzzle.y - 4, 4, 8);
    }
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
  palette: "meadow" | "dungeon" | "water" | "mountains" | "sky" | "boss",
) {
  const castleSprite = (
    {
      meadow: "castle-meadow",
      dungeon: "castle-cavern",
      mountains: "castle-ice",
      sky: "castle-sky",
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
  } else if (palette === "sky") {
    context.fillStyle = trim;
    context.fillRect(left + 4, wallTop - 4, width - 8, 6);
    context.fillRect(left + 18, wallTop + 12, width - 36, 3);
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

function drawBiomeBrick(
  context: CanvasRenderingContext2D,
  palette: Exclude<LevelPalette, "meadow" | "mountains">,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const colors = {
    dungeon: {
      outline: "#21182e",
      body: "#554363",
      light: "#8c7198",
      seam: "#30243d",
      accent: "#d2bfdc",
    },
    water: {
      outline: "#07394b",
      body: "#237487",
      light: "#6fc5c4",
      seam: "#104c62",
      accent: "#b7d5c5",
    },
    sky: {
      outline: "#315b8a",
      body: "#77aee0",
      light: "#c8e8f7",
      seam: "#4c7eb1",
      accent: "#eff8ff",
    },
    boss: {
      outline: "#201322",
      body: "#49303f",
      light: "#805064",
      seam: "#2e202d",
      accent: "#c64d5d",
    },
  }[palette];
  const unitX = width / 44;
  const unitY = height / 32;
  const pixel = (
    color: string,
    left: number,
    top: number,
    pixelWidth: number,
    pixelHeight: number,
  ) => {
    context.fillStyle = color;
    context.fillRect(
      x + left * unitX,
      y + top * unitY,
      pixelWidth * unitX,
      pixelHeight * unitY,
    );
  };

  pixel(colors.outline, 0, 0, 44, 32);
  pixel(colors.body, 2, 2, 40, 28);
  pixel(colors.light, 3, 3, 38, 2);
  pixel(colors.seam, 2, 15, 40, 2);
  pixel(colors.seam, 14, 5, 2, 10);
  pixel(colors.seam, 29, 17, 2, 11);
  pixel(colors.light, 4, 7, 8, 1);
  pixel(colors.light, 18, 18, 8, 1);
  pixel(colors.light, 33, 25, 6, 1);

  if (palette === "dungeon") {
    // A small web repeats on every dungeon brick, never marking a reward.
    pixel(colors.accent, 30, 4, 11, 2);
    pixel(colors.accent, 30, 4, 2, 10);
    pixel(colors.accent, 32, 6, 2, 2);
    pixel(colors.accent, 35, 8, 2, 2);
    pixel(colors.accent, 38, 10, 3, 2);
    pixel(colors.accent, 32, 4, 2, 2);
    pixel(colors.accent, 34, 6, 2, 2);
    pixel(colors.accent, 37, 8, 2, 2);
    pixel(colors.light, 7, 22, 2, 2);
    pixel(colors.light, 9, 24, 2, 2);
  } else if (palette === "water") {
    // Tiny barnacles and strands of seaweed echo worn ship hulls.
    pixel("#d9c79e", 6, 7, 4, 3);
    pixel("#f5e8c4", 7, 7, 2, 1);
    pixel("#d9c79e", 11, 10, 4, 3);
    pixel("#f5e8c4", 12, 10, 2, 1);
    pixel("#d9c79e", 34, 6, 4, 3);
    pixel("#f5e8c4", 35, 6, 2, 1);
    pixel("#438d54", 35, 18, 3, 4);
    pixel("#438d54", 33, 21, 3, 3);
    pixel("#438d54", 37, 22, 3, 6);
    pixel("#77ad60", 32, 19, 2, 3);
  } else if (palette === "sky") {
    // Pale cloudstone edge and a restrained recurring wind curl.
    pixel(colors.accent, 5, 4, 5, 2);
    pixel(colors.accent, 4, 6, 8, 1);
    pixel(colors.accent, 6, 7, 4, 1);
    pixel(colors.light, 24, 20, 10, 1);
    pixel(colors.light, 30, 18, 1, 2);
    pixel(colors.light, 34, 19, 1, 2);
    pixel(colors.light, 27, 22, 8, 1);
    pixel(colors.light, 24, 21, 1, 1);
  } else {
    // A dark, branching ember seam gives the lair stone a harsher silhouette.
    pixel(colors.accent, 8, 4, 3, 4);
    pixel(colors.accent, 10, 7, 3, 4);
    pixel(colors.accent, 12, 10, 3, 3);
    pixel(colors.accent, 13, 12, 5, 3);
    pixel(colors.accent, 16, 13, 3, 4);
    pixel(colors.accent, 17, 16, 3, 4);
    pixel(colors.accent, 18, 19, 3, 4);
    pixel("#a34255", 6, 25, 5, 2);
    pixel("#a34255", 33, 5, 4, 2);
  }
}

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
  sky: {
    sky: "#82c8ed",
    far: "#9edbf1",
    middle: "#68acd4",
    ground: ["#a5d7ee", "#8bc6e5", "#73b2d7"],
    groundShadow: "#557eaf",
    groundHighlight: "#e7f8ff",
    surface: "#f3fbff",
    surfaceLight: "#ffffff",
    surfaceShadow: "#99bfd8",
    accent: "#f5d777",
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

function drawSnowCap(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
) {
  if (width < 20) return;
  pixel(context, x + 1, y - 2, width - 2, 7, "#435c78");
  pixel(context, x, y - 3, width, 5, "#8fb9d3");
  pixel(context, x + 3, y - 5, width - 6, 4, "#d8eef9");
  pixel(context, x + 7, y - 7, width * 0.38, 3, "#ffffff");
  pixel(context, x + width * 0.63, y - 6, width * 0.24, 2, "#f8fdff");
  pixel(context, x + 4, y + 1, 4, 4, "#bedbeb");
  pixel(context, x + width - 10, y + 1, 5, 3, "#bedbeb");
}

function drawSnowman(
  context: CanvasRenderingContext2D,
  enemy: Enemy,
  reducedMotion: boolean,
) {
  const scale = Math.min(enemy.width / 48, enemy.height / 56);
  context.save();
  context.translate(
    enemy.x + (enemy.width - 48 * scale) / 2,
    enemy.y + enemy.height - 56 * scale,
  );
  context.scale(scale, scale);
  const x = 0;
  const y = 0;
  const width = 48;
  const height = 56;
  const snow = enemy.flashSeconds > 0 ? "#ffffff" : "#f4fbff";
  const shade = enemy.flashSeconds > 0 ? "#ffffff" : "#b8d7e8";
  const outline = "#263852";
  const wobble = reducedMotion ? 0 : Math.sin(enemy.age * 5) * 1.5;
  const headX = x + (width - 28) / 2;
  const sprite = getStandaloneSprite("scene-snowman");
  const reach = reducedMotion ? Number(enemy.windupSeconds > 0) : swing(enemy);
  if (sprite && typeof context.drawImage === "function") {
    // Each outer sixth contains a glove. Keep the feet anchored during the throw.
    const part = sprite.naturalWidth / 6;
    const h = sprite.naturalHeight;
    context.imageSmoothingEnabled = false;
    context.drawImage(sprite, part, 0, 4 * part, h, 8, 0, 32, height);
    for (const side of [-1, 1]) {
      const right = side === 1;
      const pivot = right ? 40 : 8;
      context.save();
      context.translate(pivot, 32);
      context.rotate(-side * reach * (side === enemy.direction ? 0.95 : 0.2));
      context.translate(-pivot, -32);
      context.drawImage(
        sprite,
        right ? 5 * part : 0,
        0,
        part,
        h,
        right ? 40 : 0,
        0,
        8,
        height,
      );
      context.restore();
    }
  } else {
    const bodyX = x + (width - 38) / 2;

    pixel(context, x + 8, y + height - 4, width - 16, 3, "#71869c");

    // The stepped silhouette stays inside the enemy box, so no atlas edge is cropped.
    pixel(context, bodyX + 5, y + 23, 28, 28, outline);
    pixel(context, bodyX + 1, y + 29, 36, 18, outline);
    pixel(context, bodyX + 6, y + 47, 26, 6, outline);
    pixel(context, bodyX + 7, y + 25, 24, 24, snow);
    pixel(context, bodyX + 3, y + 31, 32, 14, snow);
    pixel(context, bodyX + 9, y + 46, 20, 4, snow);
    pixel(context, bodyX + 28, y + 31, 5, 13, shade);
    pixel(context, bodyX + 25, y + 44, 6, 4, shade);

    pixel(context, headX + 5, y + 4 + wobble, 18, 22, outline);
    pixel(context, headX + 1, y + 9 + wobble, 26, 14, outline);
    pixel(context, headX + 7, y + 6 + wobble, 14, 17, snow);
    pixel(context, headX + 3, y + 11 + wobble, 22, 9, snow);
    pixel(context, headX + 20, y + 12 + wobble, 4, 8, shade);

    // A small plum hat, striped scarf, coal eyes and carrot nose give it a clear face.
    pixel(context, headX + 5, y + 1 + wobble, 18, 5, outline);
    pixel(context, headX + 9, y + wobble, 10, 3, outline);
    pixel(context, headX + 7, y + 2 + wobble, 14, 2, "#a64c79");
    pixel(context, headX + 2, y + 18 + wobble, 24, 4, "#7a315f");
    pixel(context, headX + 7, y + 19 + wobble, 14, 2, "#f0bd58");
    pixel(context, headX + 8, y + 12 + wobble, 3, 3, outline);
    pixel(context, headX + 18, y + 12 + wobble, 3, 3, outline);
    pixel(
      context,
      enemy.direction > 0 ? headX + 21 : headX - 2,
      y + 15 + wobble,
      7,
      4,
      "#ed9756",
    );
    pixel(context, x + width / 2 - 2, y + 31, 4, 4, "#40516b");
    pixel(context, x + width / 2 - 2, y + 39, 4, 4, "#40516b");

    for (const side of [-1, 1]) {
      if (reach === 0) {
        pixel(context, 20 + side * 19, 32, 8, 4, "#684735");
        pixel(context, 22 + side * 19, 29, 4, 5, "#684735");
        continue;
      }
      const lift = side === enemy.direction ? reach * 10 : reach * 3;
      for (let i = 0; i < 4; i++) {
        pixel(
          context,
          22 + side * (14 + i * 2),
          32 - Math.round((lift * i) / 3),
          4,
          4,
          "#684735",
        );
      }
      pixel(context, 22 + side * 20, 29 - Math.round(lift), 4, 5, "#684735");
    }
  }
  if (enemy.health > 1) {
    pixel(context, x + 5, y - 7, width - 10, 4, outline);
    pixel(
      context,
      x + 6,
      y - 6,
      (width - 12) * (enemy.health / 3),
      2,
      "#83cde2",
    );
  }
  context.restore();
}

function drawDefeatedPipeFlower(
  context: CanvasRenderingContext2D,
  enemy: Enemy & { defeatTimeRemaining: unknown },
) {
  const remaining = Number(enemy.defeatTimeRemaining);
  const duration = PIPE_FLOWER_DEFEAT_ANIMATION_SECONDS;
  const progress = Math.max(0, Math.min(1, 1 - remaining / duration));
  const width = enemy.width + 12;
  const height = enemy.height + 10;
  const centerX = enemy.x + enemy.width / 2;
  const centerY = enemy.y + enemy.height / 2;

  context.save();
  context.globalAlpha = 1 - progress;
  context.translate(centerX, centerY);
  context.rotate(progress * Math.PI * 2.1);
  const drewFlower = drawStandaloneSprite(
    context,
    "pipe-flower",
    -width / 2,
    -height / 2,
    width,
    height,
    "bottom",
  );
  if (!drewFlower) {
    context.fillStyle = "#238443";
    context.fillRect(-3, 0, 6, 20);
    context.fillStyle = "#ef668e";
    context.fillRect(-20, -12, 14, 14);
    context.fillRect(6, -12, 14, 14);
    context.fillRect(-12, -22, 24, 18);
    context.fillStyle = "#f4cb62";
    context.fillRect(-4, -17, 8, 9);
  }
  context.restore();

  const sparkleFade = Math.max(0, 1 - progress * 1.35);
  if (sparkleFade <= 0) return;
  context.save();
  context.globalAlpha = sparkleFade;
  context.fillStyle = "#f4cb62";
  const drift = progress * 20;
  context.fillRect(centerX - 20 - drift, centerY - 18 - drift, 5, 5);
  context.fillRect(centerX + 14 + drift, centerY - 26 - drift * 0.4, 4, 4);
  context.fillRect(centerX + 22 + drift * 0.5, centerY + 8 + drift, 5, 5);
  context.restore();
}

function drawSnowball(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 24,
) {
  const scale = size / 24;
  const left = Math.round(x - size / 2);
  const top = Math.round(y - size / 2);
  const rows = [
    { y: 0, x: 8, width: 8, color: "#56728e" },
    { y: 4, x: 4, width: 16, color: "#56728e" },
    { y: 8, x: 0, width: 24, color: "#56728e" },
    { y: 12, x: 0, width: 24, color: "#56728e" },
    { y: 16, x: 4, width: 16, color: "#56728e" },
    { y: 20, x: 8, width: 8, color: "#56728e" },
  ];
  for (const row of rows)
    pixel(
      context,
      left + row.x * scale,
      top + row.y * scale,
      row.width * scale,
      4 * scale,
      row.color,
    );
  pixel(
    context,
    left + 8 * scale,
    top + 4 * scale,
    8 * scale,
    4 * scale,
    "#e6f6ff",
  );
  pixel(
    context,
    left + 4 * scale,
    top + 8 * scale,
    16 * scale,
    8 * scale,
    "#c4e7f6",
  );
  pixel(
    context,
    left + 8 * scale,
    top + 16 * scale,
    8 * scale,
    4 * scale,
    "#91c9e2",
  );
  pixel(
    context,
    left + 6 * scale,
    top + 6 * scale,
    5 * scale,
    4 * scale,
    "#ffffff",
  );
  pixel(
    context,
    left + 15 * scale,
    top + 13 * scale,
    3 * scale,
    3 * scale,
    "#f8fdff",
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

function drawBounceCloud(
  context: CanvasRenderingContext2D,
  cloud: {
    x: number;
    y: number;
    width: number;
    height: number;
    pulsePhase: number;
    protectedDuringBossFight?: boolean;
  },
  worldTime: number,
) {
  const pulse = 1 + Math.sin(worldTime * 4.2 + cloud.pulsePhase) * 0.035;
  const width = cloud.width * pulse;
  const height = cloud.height * pulse;
  const x = cloud.x + (cloud.width - width) / 2;
  const y = cloud.y + cloud.height - height;
  if (cloud.protectedDuringBossFight) {
    const tileWidth = height * 3.2;
    for (let tileX = x; tileX < x + width; tileX += tileWidth) {
      if (
        !drawStandaloneSprite(
          context,
          "sky-cloud-platform",
          tileX,
          y,
          Math.min(tileWidth, x + width - tileX),
          height,
          "top",
          "stretch",
        )
      ) {
        drawPixelCloudPlatform(context, x, y, width, height);
        return;
      }
    }
    return;
  }
  if (
    drawStandaloneSprite(
      context,
      "sky-cloud-platform",
      x,
      y,
      width,
      height,
      "bottom",
      "stretch",
    )
  ) {
    return;
  }
  drawPixelCloudPlatform(context, x, y, width, height);
}

function drawPixelCloudPlatform(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = height / 40;
  const unit = 8 * scale;
  const cloudWidth = unit * 11;
  const tileCount = Math.max(1, Math.ceil(width / cloudWidth));
  const stride = (width - cloudWidth) / Math.max(1, tileCount - 1);
  for (let tile = 0; tile < tileCount; tile += 1) {
    drawPixelCloud(context, x - unit + tile * stride, y, scale);
  }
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

function drawMeadowFlowers(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
) {
  const scale = 0.5;
  for (const [offset, height] of [
    [8, 12],
    [30, 18],
    [56, 10],
  ]) {
    const flowerX = x + offset! * scale;
    const stemHeight = height! * scale;
    pixel(context, flowerX + 2, baseY - stemHeight, 2, stemHeight, "#43894f");
    pixel(context, flowerX, baseY - stemHeight - 2, 3, 3, "#fff5da");
    pixel(context, flowerX + 4, baseY - stemHeight - 2, 3, 3, "#fff5da");
    pixel(context, flowerX + 2, baseY - stemHeight - 4, 3, 3, "#fff5da");
    pixel(context, flowerX + 2, baseY - stemHeight - 1, 2, 2, "#f4ca58");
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

function drawMeadowRainbow(context: CanvasRenderingContext2D, centerX: number) {
  const colors = [
    "#e40303",
    "#ff8c00",
    "#ffed00",
    "#008026",
    "#004dff",
    "#750787",
  ];
  const stripeWidth = 18;
  context.save();
  // Overlap adjacent strokes slightly to avoid seams along antialiased edges.
  context.lineWidth = stripeWidth + 1;
  context.lineCap = "butt";
  for (const [index, color] of colors.entries()) {
    context.beginPath();
    const inset = index * stripeWidth;
    context.ellipse(
      centerX,
      450,
      180 - inset,
      232 - inset,
      0,
      Math.PI,
      Math.PI * 2,
    );
    context.strokeStyle = color;
    context.stroke();
  }
  context.restore();
  drawMeadowCloud(context, centerX - 215, 372, 1.15);
  drawMeadowCloud(context, centerX + 54, 372, 1.15, 1);
}

function drawMeadowSun(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
) {
  context.save();
  context.globalAlpha = 0.24;
  context.fillStyle = "#ffe795";
  context.beginPath();
  context.arc(x, y, 42, 0, Math.PI * 2);
  context.fill();

  context.globalAlpha = 0.78;
  context.strokeStyle = "#f4c64a";
  context.lineWidth = 5;
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (ray / 8) * Math.PI * 2;
    context.beginPath();
    context.moveTo(x + Math.cos(angle) * 34, y + Math.sin(angle) * 34);
    context.lineTo(x + Math.cos(angle) * 46, y + Math.sin(angle) * 46);
    context.stroke();
  }

  context.globalAlpha = 0.96;
  context.fillStyle = "#f4c64a";
  context.beginPath();
  context.arc(x, y, 27, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#ffed9a";
  context.beginPath();
  context.arc(x, y, 20, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function isSafeGroundForDecoration(
  level: ReturnType<typeof currentLevel>,
  x: number,
  width: number,
) {
  const levelIndex = LEVELS.indexOf(level);
  const flagX = levelGoalLayout(level, Math.max(0, levelIndex)).flagX;
  const hasFullSupport = level.platforms.some(
    (platform) =>
      Math.abs(platform.y - level.groundY) <= 2 &&
      x >= platform.x &&
      x + width <= platform.x + platform.width,
  );
  return (
    hasFullSupport &&
    x + width <= flagX &&
    !level.pits.some((pit) => x + width > pit.x && x < pit.x + pit.width)
  );
}

function drawAnimatedBrazier(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  worldTime: number,
  reducedMotion: boolean,
) {
  drawStandaloneSprite(context, "boss-brazier", x, y, width, height, "bottom");
  const flicker = reducedMotion ? 0 : Math.sin(worldTime * 16) * 3;
  const sway = reducedMotion ? 0 : Math.sin(worldTime * 11) * 2;
  const flameBaseY = y + height * 0.47;
  for (let flame = 0; flame < 3; flame += 1) {
    const centerX = x + width * (0.34 + flame * 0.16) + sway * (flame - 1);
    const flameHeight = 15 + ((flame * 7 + flicker + 20) % 8);
    polygon(
      context,
      [
        [centerX - 5, flameBaseY],
        [centerX - 3, flameBaseY - flameHeight * 0.6],
        [centerX + sway, flameBaseY - flameHeight - flicker],
        [centerX + 3, flameBaseY - flameHeight * 0.44],
        [centerX + 6, flameBaseY],
      ],
      flame === 1 ? "#ffe06a" : "#ff8b32",
    );
  }
}

// A fixed world-space sequence keeps neighbours distinct in both directions.
const hillOrder = [
  "a",
  "b",
  "c",
  "a",
  "c",
  "b",
  "a",
  "b",
  "c",
  "b",
  "a",
  "c",
] as const;
function drawHills(
  context: CanvasRenderingContext2D,
  palette: "meadow" | "water",
  x: number,
  groundY: number,
) {
  const index =
    (((x / 620) % hillOrder.length) + hillOrder.length) % hillOrder.length;
  const id = hillOrder[index]!;
  const sprite = getStandaloneSprite(`scene-${palette}-${id}`);
  if (!sprite || typeof context.drawImage !== "function") return false;
  const height = palette === "water" ? 172 : id === "b" ? 236 : 180;
  context.save();
  context.globalAlpha = palette === "water" ? 0.65 : 0.83;
  // Tuck adjacent foothills behind the ground. Only taper the lowest
  // corners, leaving the tree canopies and coral silhouettes intact.
  const left = x - 72;
  const right = x + 692;
  const bottom = groundY + 16;
  const top = bottom - height;
  context.beginPath();
  context.moveTo(left, top);
  context.lineTo(left, bottom - 68);
  context.quadraticCurveTo(left + 10, bottom - 18, left + 86, bottom);
  context.lineTo(right - 94, bottom);
  context.quadraticCurveTo(right - 12, bottom - 20, right, bottom - 72);
  context.lineTo(right, top);
  context.closePath();
  context.clip();
  context.drawImage(sprite, left, top, right - left, height);
  context.restore();
  return true;
}

// Reverse alternate panels so the edge pixels meet exactly.
function drawBackdrop(
  context: CanvasRenderingContext2D,
  name: "scene-boss" | "scene-dungeon" | "scene-secret",
  cameraX: number,
  height: number,
) {
  const image = getStandaloneSprite(name);
  if (!image || typeof context.drawImage !== "function") return false;
  const width = name === "scene-secret" ? 1820 : 1240;
  for (
    let panel = Math.floor(cameraX / width);
    panel * width < cameraX + VIEW_WIDTH;
    panel++
  ) {
    context.save();
    const flip = panel % 2 !== 0;
    context.translate((panel + Number(flip)) * width, 0);
    if (flip) context.scale(-1, 1);
    context.drawImage(image, 0, 0, width, height);
    context.restore();
  }
  return true;
}

function drawPixelBackground(
  context: CanvasRenderingContext2D,
  level: ReturnType<typeof currentLevel>,
  state: GameState,
) {
  const colors = environmentPalette[level.palette];
  const firstSegment = Math.floor(state.cameraX / 620) * 620 - 620;
  const lastSegment = state.cameraX + VIEW_WIDTH + 620;

  const backdrop =
    (level.palette === "boss" || level.palette === "dungeon") &&
    drawBackdrop(
      context,
      level.palette === "boss" ? "scene-boss" : "scene-dungeon",
      state.cameraX,
      VIEW_HEIGHT,
    );
  if (level.palette === "meadow") {
    for (let x = firstSegment; x < lastSegment; x += 620) {
      if (!drawHills(context, "meadow", x, level.groundY)) {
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
      }
    }
    const rainbowCenterX = Math.floor(level.worldWidth / 2) + 400;
    if (
      Math.abs(rainbowCenterX - state.cameraX - VIEW_WIDTH / 2) < VIEW_WIDTH
    ) {
      drawMeadowRainbow(context, rainbowCenterX);
    }
  } else if (level.palette === "water") {
    pixel(
      context,
      firstSegment,
      level.waterSurfaceY! + 12,
      lastSegment - firstSegment,
      200,
      "#0c5771",
    );
  }
  for (let x = firstSegment; x < lastSegment; x += 620) {
    const variant = Math.abs(Math.floor(x / 620));
    if (level.palette === "meadow") {
      drawMeadowCloud(context, x + 58, 60 + (variant % 2) * 26, 1.05, variant);
      if (variant % 2 === 0)
        drawMeadowCloud(context, x + 420, 94, 0.75, variant + 1);
      if (isSafeGroundForDecoration(level, x + 50, 190))
        drawMeadowTree(
          context,
          x + 50,
          level.groundY,
          variant % 3 === 0 ? 1.2 : 0.82,
          variant % 2 === 0 ? "a" : "b",
        );
      if (variant % 2 === 1 && isSafeGroundForDecoration(level, x + 416, 110))
        drawMeadowTree(context, x + 416, level.groundY, 0.62, "b");
      if (
        isSafeGroundForDecoration(level, x + 302, 40) &&
        !drawStandaloneSprite(
          context,
          "meadow-flowers",
          x + 302,
          level.groundY - 32,
          31,
          32,
          "bottom",
        )
      )
        drawMeadowFlowers(context, x + 308, level.groundY);
    } else if (level.palette === "dungeon") {
      if (!backdrop) {
        // A continuous, uneven stone roof gives each hanging formation a clear
        // attachment point instead of letting it float against empty sky.
        pixel(context, x, 0, 620, 68, "#382743");
        polygon(
          context,
          [
            [x, 64],
            [x + 46, 68],
            [x + 92, 61],
            [x + 142, 70],
            [x + 198, 62],
            [x + 254, 69],
            [x + 306, 60],
            [x + 366, 70],
            [x + 426, 62],
            [x + 482, 68],
            [x + 538, 60],
            [x + 620, 67],
            [x + 620, 0],
            [x, 0],
          ],
          "#50395d",
        );
        pixel(context, x + 30, 114, 560, 292, colors.far);
        for (let cavern = 0; cavern < 10; cavern += 1) {
          const rockX = x + 26 + cavern * 62;
          const rockY = 166 + ((cavern * 47 + variant * 23) % 192);
          ellipse(context, rockX, rockY, 24, 11, "rgba(119,83,128,0.28)");
          ellipse(
            context,
            rockX - 4,
            rockY - 4,
            10,
            4,
            "rgba(176,127,152,0.22)",
          );
        }
      }
      for (let spike = 0; spike < 6; spike += 1) {
        const spikeX = x + 8 + spike * 104;
        const scale = 0.7 + ((spike + variant) % 3) * 0.08;
        const width = 92 * scale;
        const height = (68 + ((spike + variant) % 3) * 10) * scale;
        const attachY = 50 + ((spike * 5 + variant * 3) % 6);
        if (
          !drawStandaloneSprite(
            context,
            "stalactites",
            spikeX,
            attachY,
            width,
            height,
            "top",
          )
        ) {
          const spikeHeight = 34 + ((spike + variant) % 4) * 8;
          const spikeWidth = 18 + ((spike + variant) % 3) * 6;
          polygon(
            context,
            [
              [spikeX - spikeWidth / 2, attachY],
              [spikeX + spikeWidth / 2, attachY],
              [spikeX + spikeWidth / 3, attachY + spikeHeight * 0.45],
              [spikeX, attachY + spikeHeight],
              [spikeX - spikeWidth / 3, attachY + spikeHeight * 0.45],
            ],
            "#674a70",
          );
        }
      }
      if (
        !drawStandaloneSprite(context, "hanging-lantern", x + 94, 52, 50, 68)
      ) {
        drawPixelLantern(context, x + 104, 68);
      }
      if (!drawStandaloneSprite(context, "wall-lantern", x + 416, 76, 70, 82)) {
        drawPixelLantern(context, x + 438, 92, 0.8);
      }
    } else if (level.palette === "mountains") {
      const mountainHeightA = 300 + ((variant * 67) % 150);
      const mountainHeightB = 250 + (((variant + 2) * 53) % 145);
      const mountainBaseY = level.groundY;
      drawStandaloneSprite(
        context,
        variant % 2 ? "snow-mountain-a" : "snow-mountain-b",
        x - 90,
        mountainBaseY - mountainHeightA,
        640,
        mountainHeightA,
        "bottom",
      );
      drawStandaloneSprite(
        context,
        variant % 2 ? "snow-mountain-b" : "snow-mountain-a",
        x + 300,
        mountainBaseY - mountainHeightB,
        520,
        mountainHeightB,
        "bottom",
      );
      // Terrain drawn afterward covers the mountain artwork at the ground
      // line, without painting over gaps in the playable surface.
      drawMeadowCloud(context, x + 76, 62, 0.72, variant);
      drawMeadowCloud(context, x + 444, 105, 0.6, variant + 1);
      for (const [treeX, treeWidth, treeHeight, treeName] of [
        [x + 55, 90, 106, "snow-tree-a"],
        [x + 406, 75, 82, "snow-tree-b"],
        [x + 324, 60, 66, "snow-tree-a"],
      ] as const) {
        if (!isSafeGroundForDecoration(level, treeX, treeWidth)) continue;
        drawStandaloneSprite(
          context,
          treeName,
          treeX,
          level.groundY - treeHeight,
          treeWidth,
          treeHeight,
          "bottom",
        );
      }
    } else if (level.palette === "sky") {
      drawStandaloneSprite(context, "sky-cloud-mountain", x, 150, 620, 248);
      drawMeadowCloud(context, x + 42, 54 + (variant % 3) * 18, 1.1, variant);
      drawMeadowCloud(context, x + 368, 92, 0.8, variant + 1);
    } else if (level.palette === "water") {
      drawMeadowCloud(context, x + 58, 64, 0.82, variant);
      if (variant % 2 === 0)
        drawMeadowCloud(context, x + 414, 96, 0.62, variant + 1);
      if (!drawHills(context, "water", x, level.groundY)) {
        drawRollingHill(context, x - 40, 374, 360, 128, "#14566f", "#17617a");
        drawRollingHill(context, x + 270, 390, 390, 142, "#164f6e", "#1a6680");
      }
      for (let current = 0; current < 3; current += 1) {
        const y = level.waterSurfaceY! + 62 + current * 56;
        const waveX = x + 42 + ((current * 117 + variant * 29) % 390);
        context.beginPath();
        context.moveTo(waveX, y);
        context.quadraticCurveTo(waveX + 20, y - 5, waveX + 40, y);
        context.quadraticCurveTo(waveX + 60, y + 5, waveX + 80, y);
        context.strokeStyle =
          current % 2 ? "rgba(113,211,211,0.45)" : "rgba(37,139,160,0.7)";
        context.lineWidth = 2;
        context.stroke();
      }
    } else {
      if (!backdrop) {
        pixel(context, x, 0, 620, 420, "#261630");
        pixel(context, x, 0, 620, 54, "#3a1f3b");
        ellipse(context, x + 132, 24, 174, 42, "#4a2948");
        ellipse(context, x + 352, 20, 194, 48, "#4a2948");
        ellipse(context, x + 554, 28, 112, 36, "#4a2948");
        ellipse(context, x + 142, 312, 214, 116, "#48233f");
        ellipse(context, x + 446, 328, 202, 104, "#3e2140");
        pixel(context, x, 376, 620, 44, "#48233f");
        for (let rock = 0; rock < 12; rock += 1) {
          const rockX = x + 26 + rock * 52;
          const rockY = 148 + ((rock * 53 + variant * 19) % 202);
          ellipse(context, rockX, rockY, 22, 10, "rgba(126,62,95,0.32)");
          ellipse(
            context,
            rockX - 3,
            rockY - 4,
            8,
            3,
            "rgba(208,105,107,0.24)",
          );
        }
      }
      drawStandaloneSprite(context, "boss-web", x + 18, 68, 118, 122, "center");
      drawStandaloneSprite(
        context,
        "boss-web",
        x + 455,
        68,
        108,
        112,
        "center",
      );
    }
  }

  if (level.palette === "meadow") {
    context.save();
    context.translate(state.cameraX, state.cameraY);
    if (
      !drawStandaloneSprite(context, "scene-sun", VIEW_WIDTH - 118, 114, 92, 92)
    )
      drawMeadowSun(context, VIEW_WIDTH - 72, 160);
    context.restore();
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
      context.beginPath();
      context.moveTo(x, surfaceY + wave);
      context.quadraticCurveTo(
        x + 28,
        surfaceY + wave - 5,
        x + 56,
        surfaceY + wave,
      );
      context.strokeStyle = "#c6f4e9";
      context.lineWidth = 4;
      context.stroke();
      context.beginPath();
      context.moveTo(x + 48, surfaceY + wave - 6);
      context.quadraticCurveTo(
        x + 74,
        surfaceY + wave - 9,
        x + 98,
        surfaceY + wave - 6,
      );
      context.strokeStyle = "#78d9d7";
      context.lineWidth = 2;
      context.stroke();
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
    } else if (palette === "sky" && variant % 2 === 0) {
      pixel(context, x + width * 0.52, y + 8, 5, 5, "#f4faff");
    } else if (palette === "boss" && variant % 2 === 0) {
      pixel(context, x + width * 0.5, y + height - 7, 6, 2, colors.accent);
    }
  }
}

export const PIT_LIQUID_SURFACE_OFFSET = 6;

type PitLiquidStyle = {
  depth: string;
  surface: string;
  highlight: string;
  effect: "ripples" | "lava-bubbles" | "ice-shards" | "acid-bubbles";
};

const pitLiquidStyles: Partial<Record<LevelPalette, PitLiquidStyle>> = {
  meadow: {
    depth: "#07516d",
    surface: "#38bfc1",
    highlight: "#c4f5e5",
    effect: "ripples",
  },
  dungeon: {
    depth: "#601c2b",
    surface: "#e84b2d",
    highlight: "#ffc34d",
    effect: "lava-bubbles",
  },
  mountains: {
    depth: "#154c78",
    surface: "#48b9df",
    highlight: "#e5fbff",
    effect: "ice-shards",
  },
  boss: {
    depth: "#1e522f",
    surface: "#52bd43",
    highlight: "#c9f66b",
    effect: "acid-bubbles",
  },
};

export function drawPitLiquids(
  context: CanvasRenderingContext2D,
  level: ReturnType<typeof currentLevel>,
  cameraX: number,
  cameraY: number,
  worldTime: number,
  reducedMotion: boolean,
) {
  const style = pitLiquidStyles[level.palette];
  if (!style) return;
  const surfaceY = level.groundY + PIT_LIQUID_SURFACE_OFFSET;
  const bodyY = surfaceY - 2;
  const animationTime = reducedMotion ? 0 : worldTime;

  for (const [pitIndex, pit] of level.pits.entries()) {
    if (pit.width <= 128) continue;
    const left = Math.max(pit.x, cameraX - 8);
    const right = Math.min(pit.x + pit.width, cameraX + VIEW_WIDTH + 8);
    if (left >= right) continue;

    context.fillStyle = style.depth;
    context.fillRect(left, bodyY, right - left, VIEW_HEIGHT + cameraY - bodyY);

    const segmentWidth = 72;
    for (
      let segmentX = Math.floor(left / segmentWidth) * segmentWidth;
      segmentX < right;
      segmentX += segmentWidth
    ) {
      const wave = reducedMotion
        ? 0
        : Math.round(
            Math.sin(animationTime * 2.2 + segmentX * 0.035 + pitIndex) * 2,
          );
      const visibleX = Math.max(left, segmentX);
      const visibleRight = Math.min(right, segmentX + segmentWidth - 3);
      if (visibleRight <= visibleX) continue;
      context.fillStyle = style.surface;
      context.fillRect(visibleX, surfaceY + wave, visibleRight - visibleX, 3);
      context.fillStyle = style.highlight;
      context.fillRect(
        visibleX + Math.min(8, visibleRight - visibleX - 1),
        surfaceY + wave + 3,
        Math.max(1, Math.min(18, visibleRight - visibleX - 9)),
        2,
      );
    }

    if (style.effect === "ripples") {
      for (let ripple = 0; ripple < 3; ripple += 1) {
        const drift = reducedMotion
          ? 0
          : animationTime * 34 + ripple * (pit.width / 3);
        const rippleX = pit.x + (drift % pit.width);
        if (rippleX < left || rippleX + 24 > right) continue;
        context.fillStyle = style.highlight;
        context.fillRect(rippleX, surfaceY + 16 + ripple * 13, 24, 2);
      }
    } else if (style.effect === "ice-shards") {
      for (let shard = 0; shard < 3; shard += 1) {
        const drift = reducedMotion
          ? shard * 84
          : (animationTime * 22 + shard * (pit.width / 3)) % pit.width;
        const centerX = pit.x + drift;
        const shardY = surfaceY + 18 + shard * 22;
        if (centerX < left + 8 || centerX > right - 8) continue;
        polygon(
          context,
          [
            [centerX - 8, shardY + 4],
            [centerX - 3, shardY - 3],
            [centerX + 2, shardY],
            [centerX + 8, shardY + 5],
          ],
          style.highlight,
        );
      }
    } else {
      for (let bubble = 0; bubble < 4; bubble += 1) {
        const verticalRange = VIEW_HEIGHT - surfaceY - 24;
        const rise = reducedMotion
          ? bubble * 42
          : (animationTime * (style.effect === "lava-bubbles" ? 30 : 40) +
              bubble * (verticalRange / 4)) %
            verticalRange;
        const bubbleY = VIEW_HEIGHT - 12 - rise;
        const drift = reducedMotion
          ? bubble * 72
          : (animationTime * 13 + bubble * (pit.width / 4)) % pit.width;
        const bubbleX = pit.x + drift;
        if (bubbleY < surfaceY + 8 || bubbleX < left || bubbleX > right - 6)
          continue;
        context.fillStyle = style.surface;
        context.beginPath();
        context.ellipse(
          bubbleX,
          bubbleY,
          4 + (bubble % 2),
          3 + (bubble % 2),
          0,
          0,
          Math.PI * 2,
        );
        context.fill();
        context.fillStyle = style.highlight;
        context.fillRect(bubbleX - 1, bubbleY - 2, 2, 2);
      }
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
  if (palette === "sky") {
    // The cloudstone image's top contour dips by up to 25 px in its
    // 379 px source. Lift its art by that scaled amount so the flat
    // collision edge never looks detached from the hero's feet.
    const contactOffset = Math.ceil((25 / 379) * platform.height) + 2;
    if (
      drawStandaloneSprite(
        context,
        "sky-cloudstone-surface",
        platform.x,
        platform.y - contactOffset,
        platform.width,
        platform.height + contactOffset,
        "center",
        "stretch",
      )
    ) {
      return;
    }
  }
  if (palette !== "sky") {
    const image = getStandaloneSprite(`scene-ground-${palette}`);
    if (image && typeof context.drawImage === "function") {
      const width = 448;
      const end = Math.min(platform.x + platform.width, cameraX + VIEW_WIDTH);
      const start = Math.max(0, Math.floor((cameraX - platform.x) / width));
      // Crop the last tile and the lower rows of narrow ledges to the collision box.
      const sourceHeight =
        image.naturalHeight * Math.min(1, Math.max(0.48, platform.height / 90));
      for (let i = start; platform.x + i * width < end; i++) {
        const x = platform.x + i * width;
        const w = Math.min(width, platform.x + platform.width - x);
        const sw = (image.naturalWidth * w) / width;
        context.save();
        if (i % 2) {
          context.translate(2 * x + w, 0);
          context.scale(-1, 1);
        }
        context.drawImage(
          image,
          i % 2 ? image.naturalWidth - sw : 0,
          0,
          sw,
          sourceHeight,
          x,
          platform.y,
          w,
          platform.height,
        );
        context.restore();
      }
      return;
    }
  }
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
    } else if (palette === "sky") {
      pixel(
        context,
        tileX + 5,
        platform.y + 7,
        Math.max(3, width * 0.28),
        3,
        "#ffffff",
      );
      pixel(
        context,
        tileX + 14,
        platform.y + 12,
        Math.max(3, width * 0.18),
        2,
        "#78b6d7",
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
  worldTime: number,
  reducedMotion: boolean,
) {
  const start = Math.floor(cameraX / 700) * 700 - 700;
  for (let x = start; x < cameraX + VIEW_WIDTH + 700; x += 700) {
    if (
      level.palette === "meadow" &&
      isSafeGroundForDecoration(level, x + 270, 62)
    ) {
      if (
        !drawStandaloneSprite(
          context,
          "meadow-flowers",
          x + 270,
          level.groundY - 29,
          30,
          29,
          "bottom",
        )
      )
        drawMeadowFlowers(context, x + 275, level.groundY);
    }
    if (level.palette === "dungeon") {
      const variant = Math.abs(Math.floor(x / 700));
      const firstX = x + 48;
      if (isSafeGroundForDecoration(level, firstX, 42)) {
        const crystalDrawn = drawStandaloneSprite(
          context,
          variant % 2 === 0 ? "amber-crystals" : "violet-crystals",
          firstX,
          level.groundY - 42,
          42,
          42,
          "bottom",
        );
        if (!crystalDrawn)
          drawPixelCrystal(
            context,
            firstX + 10,
            level.groundY,
            variant % 2 === 0 ? "#e8a345" : "#c886e5",
            0.34,
          );
      }
      const secondX = x + 280;
      if (variant % 2 === 0 && isSafeGroundForDecoration(level, secondX, 44)) {
        const mushroomsDrawn = drawStandaloneSprite(
          context,
          "cave-mushrooms",
          secondX,
          level.groundY - 38,
          44,
          38,
          "bottom",
        );
        if (!mushroomsDrawn)
          drawPixelMushrooms(context, secondX + 12, level.groundY, 0.28);
      } else {
        const thirdX = x + 468;
        if (isSafeGroundForDecoration(level, thirdX, 36)) {
          const crystalDrawn = drawStandaloneSprite(
            context,
            "amber-crystals",
            thirdX,
            level.groundY - 36,
            36,
            36,
            "bottom",
          );
          if (!crystalDrawn)
            drawPixelCrystal(
              context,
              thirdX + 8,
              level.groundY,
              "#e8a345",
              0.3,
            );
        }
      }
    }
    if (level.palette === "water") {
      const variant = Math.floor(x / 700);
      if (isSafeGroundForDecoration(level, x + 205, 46)) {
        drawStandaloneSprite(
          context,
          variant % 2 ? "water-seaweed-a" : "water-seaweed-b",
          x + 205,
          level.groundY - 74,
          46,
          74,
          "bottom",
        );
      }
      if (isSafeGroundForDecoration(level, x + 416, 48)) {
        if (variant % 2 === 0)
          drawStandaloneSprite(
            context,
            "water-shells",
            x + 416,
            level.groundY - 32,
            48,
            32,
            "bottom",
          );
        else
          drawStandaloneSprite(
            context,
            "water-seaweed-b",
            x + 416,
            level.groundY - 42,
            48,
            42,
            "bottom",
          );
      }
    }
    if (level.palette === "mountains" && Math.floor(x / 700) % 2 === 0) {
      const rockX = x + 380;
      if (
        isSafeGroundForDecoration(level, rockX - 3, 42) &&
        !drawStandaloneSprite(
          context,
          "scene-rock",
          rockX - 3,
          level.groundY - 26,
          42,
          26,
          "bottom",
        )
      ) {
        ellipse(context, rockX + 18, level.groundY - 4, 21, 9, "#596b83");
        ellipse(context, rockX + 17, level.groundY - 9, 17, 8, "#8091a4");
        ellipse(context, rockX + 13, level.groundY - 14, 13, 7, "#dcecf5");
        ellipse(context, rockX + 25, level.groundY - 13, 11, 6, "#ffffff");
      }
    }
    if (level.palette === "boss") {
      const skullX = x + 388;
      if (isSafeGroundForDecoration(level, skullX, 38))
        drawStandaloneSprite(
          context,
          "boss-skull",
          skullX,
          level.groundY - 32,
          38,
          32,
          "bottom",
        );
      const brazierX = x + 504;
      if (isSafeGroundForDecoration(level, brazierX, 48))
        drawAnimatedBrazier(
          context,
          brazierX,
          level.groundY - 70,
          48,
          70,
          worldTime,
          reducedMotion,
        );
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
    sky: "boss-sky",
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
  } else if (enemy.vulnerableSeconds > 0) {
    pose = "hurt";
  } else if (enemy.specialAttackSeconds > 0) {
    if (type === "dungeon" && enemy.bossAttackMode === "dive") {
      pose = "dive";
    } else if (type === "final" && enemy.bossAttackMode === "lightning") {
      pose = "attack-lightning";
    } else if (type === "final" && enemy.bossAttackMode === "fire") {
      pose = "attack-fire";
    } else if (type === "final" && enemy.bossAttackMode === "jump") {
      pose = "attack";
    } else {
      pose = "attack";
    }
  } else if ((enemy.shotRecovery ?? 0) > 0) {
    pose = type === "final" ? "attack-fire" : "attack";
  } else if (enemy.windupSeconds > 0 && type === "dungeon") {
    pose = "windup";
  }
  const widthScale = type === "water" ? 1.62 : type === "meadow" ? 1.3 : 1.2;
  const heightScale = type === "water" ? 0.86 : 1;
  const visualWidth = enemy.width * widthScale;
  const resting = !defeated && enemy.vulnerableSeconds > 0;
  const breathingScale =
    resting && !reducedMotion ? 1 + Math.sin(enemy.age * 1.8) * 0.035 : 1;
  const visualHeight = enemy.height * heightScale * breathingScale;
  const visualX = enemy.x + (enemy.width - visualWidth) / 2;
  const visualY = enemy.y + enemy.height - visualHeight + bob;
  context.save();
  if (enemy.flashSeconds > 0) {
    context.filter = "brightness(2.4)";
    context.globalAlpha =
      Math.floor(enemy.flashSeconds * 18) % 2 === 0 ? 0.18 : 1;
  } else if (type === "meadow" && enemy.vulnerableSeconds <= 0) {
    context.filter = "sepia(1) saturate(8) hue-rotate(315deg) brightness(0.8)";
  }
  if (defeated) {
    context.globalAlpha = Math.max(0.12, defeatedTime / 0.48);
  }
  const mirror = enemy.direction === -1;
  if (mirror) {
    context.translate(enemy.x * 2 + enemy.width, 0);
    context.scale(-1, 1);
  }
  const moving =
    reducedMotion ||
    enemy.age === 0 ||
    resting ||
    defeated ||
    enemy.flashSeconds > 0
      ? undefined
      : enemy;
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
        moving,
      )) ||
    drawStandaloneSprite(
      context,
      spriteName,
      visualX,
      visualY,
      visualWidth,
      visualHeight,
      "bottom",
      "contain",
      moving,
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
  if (resting)
    drawBossRestBreath(
      context,
      enemy,
      visualWidth,
      visualHeight,
      reducedMotion,
    );
  if (mirror) context.scale(-1, 1);
  context.restore();
  return visualY;
}

export function drawBossRestBreath(
  context: CanvasRenderingContext2D,
  enemy: Enemy,
  width: number,
  height: number,
  reducedMotion: boolean,
) {
  const phase = reducedMotion ? 0.45 : (enemy.age * 1.8) % 1;
  const progress = Math.sin(phase * Math.PI);
  const direction = 1;
  const originX = enemy.x + enemy.width / 2 + width * 0.22;
  const originY = enemy.y + height * 0.3;
  const puffX = originX + direction * (14 + progress * 15);
  const puffY = originY - progress * 11;
  const alpha = 0.25 + progress * 0.45;
  context.save();
  context.globalAlpha *= alpha;
  context.fillStyle = "#e8f7ff";
  context.beginPath();
  context.ellipse(
    puffX,
    puffY,
    8 + progress * 3,
    5 + progress * 2,
    0,
    0,
    Math.PI * 2,
  );
  context.ellipse(
    puffX + direction * 6,
    puffY - 3,
    5 + progress * 2,
    4 + progress,
    0,
    0,
    Math.PI * 2,
  );
  context.ellipse(
    puffX - direction * 5,
    puffY - 2,
    4 + progress,
    3 + progress,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  context.restore();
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

function drawRainbowFlag(
  context: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  poleHeight: number,
  flagWidth: number,
  flagHeight: number,
  worldTime: number,
  reducedMotion: boolean,
  active = true,
  flagYOverride?: number,
) {
  const poleX = Math.round(centerX);
  const poleTop = baseY - poleHeight;
  context.fillStyle = "#33243f";
  context.fillRect(poleX - 2, poleTop, 5, poleHeight);
  context.fillStyle = "#d6d8e5";
  context.fillRect(poleX - 1, poleTop + 3, 2, poleHeight - 7);
  context.fillStyle = "#f3d6ff";
  context.beginPath();
  context.arc(poleX, poleTop, 4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#33243f";
  context.beginPath();
  context.ellipse(poleX, baseY - 2, 10, 4, 0, 0, Math.PI * 2);
  context.fill();
  const poleColors = [
    "#ed5864",
    "#f49b45",
    "#f6d45f",
    "#57b86f",
    "#4cb9d0",
    "#8a65bb",
  ];
  for (let stripeY = poleTop + 18; stripeY < baseY - 6; stripeY += 24) {
    const stripeIndex =
      Math.floor((stripeY - poleTop) / 24) % poleColors.length;
    context.fillStyle = active ? poleColors[stripeIndex]! : "#b5a7bf";
    context.fillRect(poleX - 1, stripeY, 3, 13);
  }

  const flagX = poleX + 3;
  const flagY = flagYOverride ?? poleTop + 7;
  const wave = reducedMotion ? 0 : Math.sin(worldTime * 7) * 2;
  context.save();
  context.beginPath();
  context.moveTo(flagX, flagY);
  context.quadraticCurveTo(
    flagX + flagWidth * 0.42,
    flagY + wave,
    flagX + flagWidth,
    flagY + 2 + wave,
  );
  context.lineTo(flagX + flagWidth - 5, flagY + flagHeight * 0.52 + wave);
  context.lineTo(flagX + flagWidth, flagY + flagHeight + wave);
  context.quadraticCurveTo(
    flagX + flagWidth * 0.42,
    flagY + flagHeight - wave,
    flagX,
    flagY + flagHeight,
  );
  context.closePath();
  context.clip();
  const colors = active
    ? poleColors
    : ["#d899a1", "#e8bd91", "#e9dca0", "#a5d1a5", "#a7d4dc", "#c1aed7"];
  const stripeHeight = flagHeight / colors.length;
  for (let stripe = 0; stripe < colors.length; stripe += 1) {
    context.fillStyle = colors[stripe]!;
    context.fillRect(
      flagX,
      flagY + stripe * stripeHeight,
      flagWidth,
      stripeHeight + 1,
    );
  }
  context.restore();
  context.fillStyle = "#fff7fc";
  const starX = flagX + flagWidth * 0.55;
  const starY = flagY + flagHeight * 0.5 + wave;
  polygon(
    context,
    [
      [starX, starY - 4],
      [starX + 1.4, starY - 1.2],
      [starX + 4.5, starY - 1],
      [starX + 2.2, starY + 1.2],
      [starX + 3, starY + 4],
      [starX, starY + 2.2],
      [starX - 3, starY + 4],
      [starX - 2.2, starY + 1.2],
      [starX - 4.5, starY - 1],
      [starX - 1.4, starY - 1.2],
    ],
    "#fff7fc",
  );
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
      sky: ["#1d3557", "#416e97", "#d8f5ff"],
      boss: ["#211331", "#57234e", "#ed5c85"],
    };
    const [sky, wall, floor] = roomColors[level.palette];
    context.fillStyle = sky;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    context.save();
    context.translate(-state.cameraX, -state.cameraY);
    context.fillStyle = wall;
    context.fillRect(0, 0, room.roomWidth, room.floorY + 180);
    if (!drawBackdrop(context, "scene-secret", state.cameraX, room.floorY)) {
      const roomAccent: Record<typeof level.palette, string> = {
        meadow: "#568858",
        dungeon: "#755883",
        water: "#3c9eaa",
        mountains: "#a4c4dc",
        sky: "#a3d5ec",
        boss: "#963f69",
      };
      for (let x = 0; x < room.roomWidth; x += 260) {
        const columnY = 90 + (Math.floor(x / 260) % 3) * 32;
        context.fillStyle = "rgba(0,0,0,0.13)";
        context.fillRect(x + 26, 74, 8, room.floorY - 58);
        context.fillStyle = roomAccent[level.palette];
        context.fillRect(x + 28, columnY, 4, 42 + (x % 2));
        context.fillStyle = "rgba(255,255,255,0.12)";
        context.fillRect(x + 68, 152 + ((x / 260) % 2) * 36, 68, 5);
        context.fillRect(x + 102, 205 + ((x / 260) % 3) * 20, 44, 4);
        ellipse(
          context,
          x + 178,
          270 + ((x / 260) % 2) * 24,
          3,
          3,
          "rgba(255,231,171,0.36)",
        );
      }
      context.fillStyle = "rgba(0,0,0,0.18)";
      context.fillRect(0, room.floorY - 18, room.roomWidth, 18);
      context.fillStyle = roomAccent[level.palette];
      context.fillRect(0, room.floorY - 10, room.roomWidth, 3);
    }
    context.fillStyle = floor;
    drawTerrainPlatform(
      context,
      { x: 0, y: room.floorY, width: room.roomWidth, height: 180 },
      level.palette,
      true,
      state.cameraX,
    );
    for (const platform of room.platforms) {
      drawTerrainPlatform(
        context,
        platform,
        level.palette,
        false,
        state.cameraX,
      );
    }
    for (const coin of room.coins) {
      if (drawBanana(context, coin, state)) continue;
      context.fillStyle = "#f4cb62";
      context.beginPath();
      context.ellipse(coin.x + 12, coin.y + 12, 9, 12, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#fff7fc";
      context.fillRect(coin.x + 9, coin.y + 5, 4, 7);
    }
    if (level.palette === "dungeon") {
      for (let x = 180; x < room.roomWidth; x += 520) {
        drawStandaloneSprite(context, "hanging-lantern", x, 100, 44, 56);
        drawStandaloneSprite(
          context,
          "stalactites",
          x + 240,
          80,
          54,
          62,
          "bottom",
        );
      }
    } else if (level.palette === "boss") {
      for (let x = 130; x < room.roomWidth; x += 560) {
        drawStandaloneSprite(context, "boss-web", x, 72, 96, 98);
        drawAnimatedBrazier(
          context,
          x + 320,
          room.floorY - 74,
          48,
          74,
          state.worldTime,
          state.reducedMotion,
        );
      }
    } else if (level.palette === "mountains") {
      for (let x = 160; x < room.roomWidth; x += 540)
        drawStandaloneSprite(
          context,
          "snow-tree-b",
          x,
          room.floorY - 72,
          48,
          72,
          "bottom",
        );
    } else if (level.palette === "water") {
      for (let x = 160; x < room.roomWidth; x += 480)
        drawStandaloneSprite(
          context,
          "water-seaweed-a",
          x,
          room.floorY - 78,
          42,
          78,
          "bottom",
        );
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
  drawPitLiquids(
    context,
    level,
    state.cameraX,
    state.cameraY,
    state.worldTime,
    state.reducedMotion,
  );
  for (const cloud of level.bounceClouds) {
    if (cloud.id === state.disruptedCloudId) continue;
    if (
      cloud.x + cloud.width < state.cameraX ||
      cloud.x > state.cameraX + VIEW_WIDTH
    )
      continue;
    drawBounceCloud(context, cloud, state.reducedMotion ? 0 : state.worldTime);
  }
  for (const cloud of state.stormClouds) {
    if (
      cloud.x + cloud.width < state.cameraX ||
      cloud.x > state.cameraX + VIEW_WIDTH
    )
      continue;
    drawBounceCloud(context, cloud, state.reducedMotion ? 0 : state.worldTime);
  }
  drawGroundDecorations(
    context,
    level,
    state.cameraX,
    state.worldTime,
    state.reducedMotion,
  );

  for (const pipe of level.pipes)
    drawPipe(context, pipe, level.palette === "mountains");

  for (const boat of state.movingPlatforms) {
    const drewBoat =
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
      );
    if (!drewBoat) {
      context.fillStyle = "#9e6044";
      context.fillRect(boat.x, boat.y, boat.width, 14);
      context.fillStyle = "#e3a45e";
      context.fillRect(boat.x + 8, boat.y + 3, boat.width - 16, 4);
      context.fillStyle = "#5d4565";
      context.fillRect(boat.x + 18, boat.y + 14, 8, 8);
      context.fillRect(boat.x + boat.width - 26, boat.y + 14, 8, 8);
    }
    if (boat.theme === "meadow") {
      context.fillStyle = "#f6d65b";
      context.fillRect(boat.x + 25, boat.y + 4, 8, 8);
      context.fillRect(boat.x + boat.width - 33, boat.y + 4, 8, 8);
      context.fillStyle = "#4b9a54";
      context.fillRect(boat.x + 28, boat.y + 11, 3, 8);
      context.fillRect(boat.x + boat.width - 30, boat.y + 11, 3, 8);
    } else if (boat.theme === "dungeon") {
      context.fillStyle = "#b887e8";
      context.fillRect(boat.x + boat.width / 2 - 5, boat.y + 2, 10, 5);
      context.fillRect(boat.x + boat.width / 2 - 7, boat.y + 7, 14, 5);
      context.fillStyle = "#704d97";
      context.fillRect(boat.x + boat.width / 2 - 5, boat.y + 12, 10, 8);
    } else if (boat.theme === "mountains") {
      context.fillStyle = "#eef7ff";
      context.fillRect(boat.x + 12, boat.y + 2, boat.width - 24, 6);
      context.fillRect(boat.x + 30, boat.y + 8, 15, 4);
      context.fillRect(boat.x + boat.width - 48, boat.y + 8, 10, 3);
    } else if (boat.theme === "boss") {
      const center = boat.x + boat.width / 2;
      context.fillStyle = "#292638";
      context.fillRect(boat.x + 14, boat.y + 3, boat.width - 28, 9);
      context.fillStyle = "#9c344e";
      context.fillRect(center - 12, boat.y + 2, 24, 11);
      context.fillStyle = "#ff9f55";
      context.fillRect(center - 3, boat.y + 4, 6, 5);
      context.fillRect(boat.x + 25, boat.y + 5, 5, 3);
      context.fillRect(boat.x + boat.width - 30, boat.y + 5, 5, 3);
    }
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
    if (
      state.brokenBricks.includes(brick.id) ||
      brick.x + brick.width > goal.flagX
    ) {
      continue;
    }
    if (level.palette === "mountains") {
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
      drawSnowCap(context, brick.x, brick.y, brick.width);
    } else if (level.palette === "meadow") {
      if (
        !drawStandaloneSprite(
          context,
          "brick",
          brick.x,
          brick.y,
          brick.width,
          brick.height,
          "bottom",
        ) &&
        !drawAtlasRegion(
          context,
          "items",
          405,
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
    } else {
      drawBiomeBrick(
        context,
        level.palette,
        brick.x,
        brick.y,
        brick.width,
        brick.height,
      );
    }
  }

  for (const coin of state.coinPickups) {
    if (drawBanana(context, coin, state)) continue;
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
        flower.y,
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
        flower.y,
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
    const moving =
      state.reducedMotion ||
      enemy.age === 0 ||
      "defeatTimeRemaining" in enemy ||
      enemy.x + enemy.width + 60 < state.cameraX ||
      enemy.x - 60 > state.cameraX + VIEW_WIDTH
        ? undefined
        : enemy;

    // Warm only this encounter, with two screens of lead time.
    if (
      enemy.kind === "boss" &&
      enemy.x - state.cameraX < VIEW_WIDTH * 3 &&
      enemy.bossType &&
      !warmedBosses.has(enemy.bossType) &&
      typeof Image !== "undefined"
    ) {
      warmedBosses.add(enemy.bossType);
      getStandaloneSprite(`boss-${enemy.bossType}`);
      for (const pose of Object.keys(BOSS_POSE_URLS[enemy.bossType]))
        getBossPose(enemy.bossType, pose);
    }
    if (!enemy.visible) {
      if (enemy.kind === "burrower" && enemy.windupSeconds > 0) {
        const cycle = enemy.age % 3.8;
        const spriteWidth = enemy.width + 12;
        const spriteHeight = enemy.height + 10;
        const spriteX = enemy.x + enemy.width / 2 - spriteWidth / 2;
        const emergenceProgress = Math.max(0, Math.min(1, (cycle - 0.6) / 0.5));
        const visibleHeight = spriteHeight * emergenceProgress;
        const emergingY = level.groundY - visibleHeight;
        context.save();
        context.beginPath();
        context.rect(spriteX, emergingY, spriteWidth, visibleHeight);
        context.clip();
        drawStandaloneSprite(
          context,
          "burrower",
          spriteX,
          emergingY,
          spriteWidth,
          spriteHeight,
          "bottom",
        );
        context.restore();
        context.fillStyle = "#d79a58";
        context.fillRect(enemy.x + 3, level.groundY - 8, 14, 8);
        context.fillRect(enemy.x + 24, level.groundY - 12, 14, 12);
        context.fillStyle = "#f4cb62";
        context.fillRect(enemy.x + 18, level.groundY - 18, 5, 5);
      }
      continue;
    }
    if (enemy.kind === "snowman") {
      context.save();
      if (enemy.flashSeconds > 0) context.filter = "brightness(1.8)";
      drawSnowman(
        context,
        enemy.windupSeconds > 0
          ? { ...enemy, direction: state.player.x < enemy.x ? -1 : 1 }
          : enemy,
        state.reducedMotion,
      );
      context.restore();
      continue;
    }
    if (enemy.kind === "pipe-flower" && "defeatTimeRemaining" in enemy) {
      drawDefeatedPipeFlower(context, enemy);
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
          enemy.bossType === "sky" ? "sky-lightning-strike" : "boss-lightning",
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
    if (
      enemy.kind === "rat" ||
      enemy.kind === "golem" ||
      enemy.kind === "snowball" ||
      enemy.kind === "cannon" ||
      enemy.kind === "spider" ||
      enemy.kind === "bat" ||
      enemy.kind === "dragon"
    ) {
      if (enemy.kind === "snowball") {
        context.save();
        if (enemy.flashSeconds > 0) context.filter = "brightness(1.8)";
        if (moving) {
          const cx = enemy.x + enemy.width / 2,
            cy = enemy.y + enemy.height / 2;
          context.translate(cx, cy);
          context.rotate((enemy.x - enemy.homeX) / 30);
          context.translate(-cx, -cy);
        }
        drawSnowball(
          context,
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height / 2,
          60,
        );
        context.restore();
        continue;
      }
      const sprite: Record<
        "rat" | "golem" | "cannon" | "spider" | "bat" | "dragon",
        StandaloneSprite
      > = {
        rat: "enemy-rat",
        golem: "dungeon-golem",
        cannon: "sky-cannon",
        spider: "cave-spider",
        bat: "cave-bat",
        dragon: "fire-dragon",
      };
      const sizes = {
        rat: [46, 30],
        golem: [82, 80],
        cannon: [64, 56],
        spider: [50, 42],
        bat: [56, 30],
        dragon: [86, 72],
      } as const;
      const [spriteWidth, spriteHeight] = sizes[enemy.kind];
      if (enemy.kind === "spider") {
        context.strokeStyle = "#e5d9ef";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(enemy.x + enemy.width / 2, 42);
        context.lineTo(enemy.x + enemy.width / 2, enemy.y + 4);
        context.stroke();
      }
      if (enemy.kind === "golem" && enemy.windupSeconds > 0) {
        context.strokeStyle = `rgba(255, 177, 74, ${0.35 + Math.sin(enemy.age * 24) * 0.2})`;
        context.lineWidth = 3;
        context.beginPath();
        context.ellipse(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height - 2,
          38 + Math.sin(enemy.age * 24) * 5,
          8,
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
      }
      const slamProgress =
        enemy.kind === "golem" && enemy.specialAttackSeconds > 0
          ? 1 - enemy.specialAttackSeconds / GOLEM_SLAM_SECONDS
          : 0;
      const slamLift =
        !state.reducedMotion && enemy.specialAttackSeconds > 0
          ? Math.sin(Math.max(0, Math.min(1, slamProgress)) * Math.PI) * 30
          : 0;
      if (enemy.kind === "golem" && enemy.slamImpactSeconds > 0) {
        const impactProgress =
          1 - enemy.slamImpactSeconds / GOLEM_SLAM_IMPACT_SECONDS;
        context.strokeStyle = `rgba(255, 177, 74, ${0.75 - impactProgress * 0.45})`;
        context.lineWidth = 4;
        context.beginPath();
        context.ellipse(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height - 2,
          42 + impactProgress * 18,
          9 + impactProgress * 3,
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
      }
      context.save();
      if (enemy.flashSeconds > 0) context.filter = "brightness(2.4)";
      const facesRight = enemy.kind === "bat" ? enemy.direction > 0 : true;
      const mirror = facesRight ? enemy.direction < 0 : enemy.direction > 0;
      if (mirror) {
        context.translate(enemy.x * 2 + enemy.width, 0);
        context.scale(-1, 1);
      }
      drawStandaloneSprite(
        context,
        sprite[enemy.kind],
        enemy.x + enemy.width / 2 - spriteWidth / 2,
        enemy.y + enemy.height - spriteHeight - slamLift,
        spriteWidth,
        spriteHeight,
        "bottom",
        "contain",
        moving,
      );
      context.restore();
      if (enemy.health > 1) {
        context.fillStyle = "#251137";
        context.fillRect(enemy.x + 2, enemy.y - 8, enemy.width - 4, 4);
        context.fillStyle = enemy.kind === "dragon" ? "#ef7954" : "#e5b45f";
        context.fillRect(
          enemy.x + 3,
          enemy.y - 7,
          (enemy.width - 6) * (enemy.health / enemy.maxHealth),
          2,
        );
      }
      continue;
    }
    if (
      enemy.kind === "gust" ||
      enemy.kind === "cloud-ray" ||
      enemy.kind === "storm-orb"
    ) {
      const bob = state.reducedMotion ? 0 : Math.sin(enemy.age * 8) * 3;
      const sprite =
        enemy.kind === "gust"
          ? "sky-gust"
          : enemy.kind === "cloud-ray"
            ? "sky-cloud-ray"
            : "sky-storm-orb";
      context.save();
      context.translate(enemy.x * 2 + enemy.width, 0);
      context.scale(-1, 1);
      if (enemy.flashSeconds > 0) context.filter = "brightness(2.4)";
      drawStandaloneSprite(
        context,
        sprite,
        enemy.x - 8,
        enemy.y - 6 + bob,
        enemy.width + 16,
        enemy.height + 12,
        "center",
        "contain",
        moving,
      );
      context.restore();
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
    const flowerPipe =
      enemy.kind === "pipe-flower"
        ? level.pipes.find(
            (pipe) => pipe.id === enemy.id.replace(/-flower$/, ""),
          )
        : undefined;
    if (
      ["fish", "jellyfish", "pipe-flower"].includes(enemy.kind) &&
      (enemySpriteLeft < state.cameraX ||
        enemySpriteLeft + enemySpriteWidth > state.cameraX + VIEW_WIDTH)
    ) {
      continue;
    }
    let drewEnemy = false;
    if (flowerPipe) {
      context.save();
      context.beginPath();
      context.rect(flowerPipe.x, 0, flowerPipe.width, flowerPipe.y);
      context.clip();
    }
    const facing =
      enemy.kind === "thrower" &&
      (enemy.windupSeconds > 0 || enemy.shotRecovery)
        ? state.player.x < enemy.x
          ? -1
          : 1
        : enemy.direction;
    const mirrorEnemy = enemy.kind === "fish" ? facing === -1 : facing === 1;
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
      "contain",
      moving,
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
    if (flowerPipe) context.restore();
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
      if (flowerPipe) {
        context.save();
        context.beginPath();
        context.rect(flowerPipe.x, 0, flowerPipe.width, flowerPipe.y);
        context.clip();
      }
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
      if (flowerPipe) context.restore();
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
    const visibleIntroText = bossIntroVisibleText(
      state.bossIntroText,
      state.bossIntroSeconds,
    );
    const boss = state.enemies.find((enemy) => enemy.kind === "boss");
    const rawMouthX = boss
      ? boss.x + boss.width / 2
      : state.cameraX + VIEW_WIDTH / 2;
    const mouthX = Math.max(
      state.cameraX + 16,
      Math.min(rawMouthX, state.cameraX + VIEW_WIDTH - 16),
    );
    const mouthY = boss
      ? Math.max(
          state.cameraY + 54,
          Math.min(
            boss.y + boss.height * 0.36,
            state.cameraY + VIEW_HEIGHT - 64,
          ),
        )
      : state.cameraY + VIEW_HEIGHT * 0.4;
    const bubbleWidth = Math.min(
      274,
      Math.max(164, visibleIntroText.length * 9 + 28),
    );
    const left = Math.max(
      state.cameraX + 12,
      Math.min(
        mouthX - bubbleWidth / 2,
        state.cameraX + VIEW_WIDTH - bubbleWidth - 12,
      ),
    );
    const top = Math.max(
      state.cameraY + 24,
      Math.min(mouthY - 72, state.cameraY + VIEW_HEIGHT - 110),
    );
    context.fillStyle = "rgba(37,17,54,0.96)";
    context.fillRect(left, top, bubbleWidth, 56);
    context.strokeStyle = "#f4cb62";
    context.lineWidth = 3;
    context.strokeRect(left, top, bubbleWidth, 56);
    polygon(
      context,
      [
        [
          Math.max(left + 20, Math.min(mouthX - 9, left + bubbleWidth - 32)),
          top + 53,
        ],
        [
          Math.max(left + 36, Math.min(mouthX + 7, left + bubbleWidth - 16)),
          top + 53,
        ],
        [mouthX, mouthY - 2],
      ],
      "#f4cb62",
    );
    polygon(
      context,
      [
        [
          Math.max(left + 23, Math.min(mouthX - 7, left + bubbleWidth - 30)),
          top + 52,
        ],
        [
          Math.max(left + 34, Math.min(mouthX + 5, left + bubbleWidth - 18)),
          top + 52,
        ],
        [mouthX, mouthY - 5],
      ],
      "rgba(37,17,54,0.96)",
    );
    context.fillStyle = "#fff7fc";
    context.font = "bold 15px system-ui";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      visibleIntroText,
      left + bubbleWidth / 2,
      top + 28,
      bubbleWidth - 18,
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
        pickup.x - 6,
        pickup.y + 1,
        48,
        44,
      ) ||
      drawAtlasCell(
        context,
        "items",
        0,
        2,
        4,
        4,
        pickup.x - 6,
        pickup.y + 1,
        48,
        44,
      )
    ) {
      continue;
    }
    context.fillStyle = "#9be56f";
    context.fillRect(pickup.x - 6, pickup.y + 7, 46, 38);
    context.fillStyle = "#f4cb62";
    context.fillRect(pickup.x + 1, pickup.y - 2, 32, 23);
    context.fillStyle = "#fff7fc";
    context.fillRect(pickup.x + 13, pickup.y + 5, 6, 7);
  }

  for (const [index, checkpoint] of level.checkpoints.entries()) {
    if (index === 0) continue;
    const checkpointActive = index <= state.campaign.checkpointIndex;
    drawRainbowFlag(
      context,
      checkpoint.x,
      level.groundY,
      84,
      38,
      24,
      state.worldTime,
      state.reducedMotion,
      checkpointActive,
    );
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

  const flagHeight =
    state.ending === "flag" || state.ending === "slide"
      ? state.flagHeight
      : FLAGPOLE_HEIGHT;
  const flagTop = Math.min(level.groundY - 42, level.groundY - flagHeight + 16);
  drawRainbowFlag(
    context,
    goal.flagX,
    level.groundY,
    FLAGPOLE_HEIGHT,
    56,
    36,
    state.ending === "flag" ? state.worldTime * 1.7 : state.worldTime,
    state.reducedMotion,
    true,
    flagTop,
  );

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
    if (projectile.kind === "stalactite") {
      const stalactites = getStandaloneSprite("stalactites");
      if (stalactites && typeof context.drawImage === "function") {
        const previousSmoothing = context.imageSmoothingEnabled;
        context.imageSmoothingEnabled = false;
        context.drawImage(
          stalactites,
          38,
          18,
          82,
          190,
          projectile.x - 12,
          projectile.y - 27,
          24,
          54,
        );
        context.imageSmoothingEnabled = previousSmoothing;
      }
      continue;
    }
    if (projectile.kind === "cannonball") {
      context.fillStyle = "#343a4b";
      context.beginPath();
      context.arc(projectile.x, projectile.y, 10, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#9ca8bb";
      context.beginPath();
      context.arc(projectile.x - 3, projectile.y - 4, 3, 0, Math.PI * 2);
      context.fill();
      continue;
    }
    if (projectile.kind === "snow") {
      drawSnowball(context, projectile.x, projectile.y);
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
        level.palette === "sky" ? "sky-electric-orb" : "boss-electric-bolt",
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
    const messageY = state.cameraY + VIEW_HEIGHT - 128;
    context.fillStyle = "#fff7fc";
    context.fillRect(state.cameraX + VIEW_WIDTH / 2 - 102, messageY, 204, 42);
    context.fillStyle = "#dc4c9b";
    context.fillRect(
      state.cameraX + VIEW_WIDTH / 2 - 94,
      messageY + 8,
      188,
      26,
    );
    context.fillStyle = "#fff7fc";
    context.font = "bold 18px sans-serif";
    context.textAlign = "center";
    const message = "ЖИЗНЬ ПОТЕРЯНА";
    context.textBaseline = "alphabetic";
    const { actualBoundingBoxAscent, actualBoundingBoxDescent } =
      context.measureText(message);
    context.fillText(
      message,
      state.cameraX + VIEW_WIDTH / 2,
      messageY + 21 + (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2,
      176,
    );
  }

  context.restore();
  context.restore();
}
