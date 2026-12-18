import {
  createGameState,
  GOLEM_SLAM_IMPACT_SECONDS,
  pauseGame,
  restartGame,
  resumeGame,
  startHarderEncore,
  stepGame,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "./game.js";
import { renderCampaignStatus } from "./campaign-ui.js";
import {
  clearInput,
  createInputState,
  isGameAction,
  pressPointer,
  readControls,
  releasePointer,
  updateKeyboardInput,
  touchSpeedScale as getTouchSpeedScale,
} from "./input.js";
import {
  canvasCameraY,
  drawPlatformerScene,
  preloadSceneArtwork,
  BOSS_EFFECT_URLS,
  BOSS_POSE_URLS,
  BOSS_SPRITE_URLS,
  DUNGEON_ART_URLS,
  BIOME_ART_URLS,
  THEMED_ENEMY_ART_URLS,
} from "./scene.js";
import { currentLevel, encoreSpeedMultiplier, LEVELS } from "./campaign.js";
import {
  BOSS_DESIGNS,
  BOSS_INTRO_HOLD_SECONDS,
  bossIntroDuration,
  bossIntroVisibleText,
} from "./bosses.js";
import { PlatformerSound } from "./sound.js";
import { PlatformerMusic, platformerTrackForLevel } from "./music.js";
import { createPlatformerIntro } from "./intro.js";
import { createPlatformerFinale } from "./finale.js";
import {
  createPlatformerSoundEventTracker,
  platformerMusicTransition,
  platformerSoundFrame,
} from "./sound-events.js";
import {
  addCampaignResults,
  createCampaignResultSaver,
  EMPTY_CAMPAIGN_RESULT,
  sendCampaignRound,
} from "./results.js";

declare global {
  interface Window {
    __ilsurE2E?: {
      startAtBossCheckpoint(
        levelIndex: number,
        paused?: boolean,
      ): Promise<void>;
      showCompletedBossTaunt(): void;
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
      showSnowmanSnowball(): void;
      showPipeFlowerDefeatAtEdge(): void;
      showBossPose(
        levelIndex: number,
        pose: "attack" | "dive" | "fire" | "hurt" | "rest" | "defeated",
      ): void;
      freezeSceneAnimations(): void;
      bossArenaContents(): {
        visibleBricks: number;
        visiblePipes: number;
        visibleOtherEnemies: number;
        visibleFlowers: number;
        visibleMushrooms: number;
      };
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
      stabilizeDungeonSlamScreenshot(): void;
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
    };
  }
}

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
const context = canvas?.getContext("2d");
const gameStateOutput =
  document.querySelector<HTMLOutputElement>("#game-state");
const gameSurface = document.querySelector<HTMLElement>(".prototype");
const levelNameOutput = document.querySelector<HTMLElement>("#level-name");
const levelTimeOutput = document.querySelector<HTMLElement>("#level-time");
const livesOutput = document.querySelector<HTMLElement>("#lives");
const scoreOutput = document.querySelector<HTMLElement>("#score");
const timeBonusOutput = document.querySelector<HTMLElement>("#time-bonus");
const checkpointOutput =
  document.querySelector<HTMLElement>("#checkpoint-name");
const bossStatus = document.querySelector<HTMLElement>("#boss-status");
const bossName = document.querySelector<HTMLElement>("#boss-name");
const bossHealth = document.querySelector<HTMLElement>("#boss-health");
const bossHealthMeter =
  document.querySelector<HTMLProgressElement>("#boss-health-meter");
const soundButton = document.querySelector<HTMLButtonElement>("#sound");
const musicButton = document.querySelector<HTMLButtonElement>("#music");
const pauseButton = document.querySelector<HTMLButtonElement>("#pause");
const campaignOverlay =
  document.querySelector<HTMLElement>("#campaign-overlay");
const overlayTitle = document.querySelector<HTMLElement>("#overlay-title");
const overlayMessage = document.querySelector<HTMLElement>("#overlay-message");
const resultStatusOutput =
  document.querySelector<HTMLElement>("#result-status");
const retryResultButton =
  document.querySelector<HTMLButtonElement>("#retry-result");
const resumeButton = document.querySelector<HTMLButtonElement>("#resume");
const restartButton = document.querySelector<HTMLButtonElement>("#restart");
const catalogLink = document.querySelector<HTMLAnchorElement>("#catalog");

if (
  !canvas ||
  !context ||
  !gameStateOutput ||
  !gameSurface ||
  !levelNameOutput ||
  !levelTimeOutput ||
  !livesOutput ||
  !scoreOutput ||
  !timeBonusOutput ||
  !checkpointOutput ||
  !bossStatus ||
  !bossName ||
  !bossHealth ||
  !bossHealthMeter ||
  !soundButton ||
  !musicButton ||
  !pauseButton ||
  !campaignOverlay ||
  !overlayTitle ||
  !overlayMessage ||
  !resultStatusOutput ||
  !retryResultButton ||
  !resumeButton ||
  !restartButton ||
  !catalogLink
) {
  throw new Error("Не удалось подготовить Canvas третьей игры");
}

const gameCanvas = canvas;
const gameContext = context;
const MAX_DESKTOP_PIXEL_RATIO = 3;
let canvasPixelRatio = 1;
let pixelRatioQuery: MediaQueryList | undefined;
function resizeCanvasForPixelRatio() {
  const devicePixelRatio = window.devicePixelRatio || 1;
  // object-fit: cover scales by the larger dimension of the canvas box.
  const highDensityDesktop =
    devicePixelRatio > 1 && !window.matchMedia("(pointer: coarse)").matches;
  const scale = highDensityDesktop
    ? Math.max(
        1,
        (gameCanvas.clientWidth || VIEW_WIDTH) / VIEW_WIDTH,
        (gameCanvas.clientHeight || VIEW_HEIGHT) / VIEW_HEIGHT,
      )
    : 1;
  const nextPixelRatio = Math.min(
    Math.max(devicePixelRatio * scale, 1),
    highDensityDesktop ? MAX_DESKTOP_PIXEL_RATIO : 2,
  );
  const width = Math.round(VIEW_WIDTH * nextPixelRatio);
  const height = Math.round(VIEW_HEIGHT * nextPixelRatio);
  if (gameCanvas.width !== width || gameCanvas.height !== height) {
    gameCanvas.width = width;
    gameCanvas.height = height;
  }
  canvasPixelRatio = nextPixelRatio;
  gameContext.setTransform(canvasPixelRatio, 0, 0, canvasPixelRatio, 0, 0);
  gameContext.imageSmoothingEnabled = false;

  pixelRatioQuery?.removeEventListener("change", resizeCanvasForPixelRatio);
  pixelRatioQuery = window.matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
  pixelRatioQuery.addEventListener("change", resizeCanvasForPixelRatio, {
    once: true,
  });
}
window.addEventListener("resize", resizeCanvasForPixelRatio);
resizeCanvasForPixelRatio();
const statusOutput = gameStateOutput;
const platformerSound = new PlatformerSound(soundButton);
const platformerMusic = new PlatformerMusic(musicButton);
const soundEventTracker = createPlatformerSoundEventTracker();
const interactiveSurface = gameSurface;
const levelLabel = levelNameOutput;
const timeLabel = levelTimeOutput;
const livesLabel = livesOutput;
const scoreLabel = scoreOutput;
const timeBonusLabel = timeBonusOutput;
const checkpointLabel = checkpointOutput;
const bossStatusLabel = bossStatus;
const bossNameLabel = bossName;
const bossHealthLabel = bossHealth;
const pauseControl = pauseButton;
const overlay = campaignOverlay;
const titleLabel = overlayTitle;
const messageLabel = overlayMessage;
const resultStatusLabel = resultStatusOutput;
const retryResultControl = retryResultButton;
const resumeControl = resumeButton;
const restartControl = restartButton;
const catalogControl = catalogLink;
const statusElements = {
  levelName: levelLabel,
  levelTime: timeLabel,
  lives: livesLabel,
  checkpoint: checkpointLabel,
  pause: pauseControl,
  overlay,
  title: titleLabel,
  message: messageLabel,
  resume: resumeControl,
  restart: restartControl,
  catalog: catalogControl,
};
const input = createInputState();
const touchPointers = new Map<number, HTMLButtonElement>();
let game = createGameState();
let sceneArtworkLoaded = false;
const loadingScreen = document.querySelector<HTMLElement>(".game-loading");
const sceneArtworkReady = preloadSceneArtwork().then(() => {
  sceneArtworkLoaded = true;
  if (loadingScreen) loadingScreen.hidden = true;
});
const finalePreviewRequested = new URLSearchParams(
  window.location?.search ?? "",
).has("finale-preview");
const introRoot = document.querySelector<HTMLElement>("#story-intro");
if (finalePreviewRequested && introRoot) introRoot.hidden = true;
const storyIntro =
  introRoot && !finalePreviewRequested
    ? createPlatformerIntro(
        introRoot,
        (track) => platformerMusic.setTrack(track),
        () => {
          clearHeldInput();
          if (loadingScreen) loadingScreen.hidden = sceneArtworkLoaded;
        },
      )
    : { isActive: false, skip: () => undefined };
if (loadingScreen && storyIntro.isActive) loadingScreen.hidden = true;
const finaleRoot = document.querySelector<HTMLElement>("#platformer-finale");
const platformerFinale = finaleRoot
  ? createPlatformerFinale(
      finaleRoot,
      (track) => platformerMusic.setTrack(track),
      () => platformerSound.play("victory"),
      () => updateStatus(),
    )
  : { isActive: false, hasPlayed: false, start: () => false };

function startFinalePreview() {
  game.campaign.levelIndex = LEVELS.length - 1;
  game.campaign.status = "complete";
  game.score = 12345;
  game.enemyDefeats = 27;
  game.elapsedSeconds = 418;
  platformerFinale.start({
    score: game.score,
    catches: game.enemyDefeats,
    elapsedSeconds: game.elapsedSeconds,
  });
  previousFrameTime = null;
  updateStatus();
}

if (import.meta.env.VITE_E2E_TEST === "1") {
  window.__ilsurE2E = {
    bossArtUrls() {
      const bossPoses = Object.fromEntries(
        Object.entries(BOSS_POSE_URLS).flatMap(([boss, poses]) =>
          Object.entries(poses).map(([pose, url]) => [`${boss}-${pose}`, url!]),
        ),
      );
      return {
        ...BOSS_SPRITE_URLS,
        ...BOSS_EFFECT_URLS,
        ...bossPoses,
      };
    },
    environmentArtUrls() {
      return DUNGEON_ART_URLS;
    },
    biomeArtUrls() {
      return BIOME_ART_URLS;
    },
    themedEnemyArtUrls() {
      return THEMED_ENEMY_ART_URLS;
    },
    enemyCounts() {
      return Object.fromEntries(
        [...new Set(game.enemies.map(({ kind }) => kind))].map((kind) => [
          kind,
          game.enemies.filter((enemy) => enemy.kind === kind).length,
        ]),
      );
    },
    prepareRatPitFall() {
      const level = LEVELS[1]!;
      const pit = level.pits[0]!;
      const rat = game.enemies.find((enemy) => enemy.kind === "rat");
      if (!rat) throw new Error("Dungeon rat is unavailable");
      game.cameraX = pit.x - 120;
      game.player.x = 300;
      game.player.y = level.groundY - game.player.height;
      game.player.velocityY = 0;
      game.player.grounded = true;
      rat.x = pit.x + pit.width / 2 - rat.width / 2;
      rat.y = level.groundY - rat.height;
      rat.speed = 0;
      rat.grounded = true;
      rat.velocityY = 0;
    },
    prepareGolemSlam() {
      const golem = game.enemies.find((enemy) => enemy.kind === "golem");
      if (!golem) throw new Error("Dungeon golem is unavailable");
      game.cameraX = Math.max(0, golem.x + golem.width / 2 - VIEW_WIDTH / 2);
      game.player.x = game.cameraX + VIEW_WIDTH * 0.36;
      game.player.y = currentLevel(game.campaign).groundY - game.player.height;
      game.player.velocityY = 0;
      game.player.grounded = true;
      golem.attackCooldown = 0;
      golem.windupSeconds = 0.01;
    },
    prepareStalactiteImpact() {
      const level = currentLevel(game.campaign);
      const surface = [...level.platforms, ...level.solidObstacles].find(
        (candidate) =>
          candidate.y > 0 &&
          candidate.width >= 60 &&
          candidate.x > 200 &&
          candidate.x < level.worldWidth - VIEW_WIDTH / 2,
      );
      if (level.palette !== "dungeon" || !surface)
        throw new Error("Dungeon stalactite target is unavailable");
      game.enemies = [];
      game.cameraX = Math.min(
        Math.max(0, surface.x - 400),
        level.worldWidth - VIEW_WIDTH,
      );
      game.player.x = Math.max(game.cameraX + 140, surface.x - 180);
      game.player.y = surface.y - game.player.height;
      game.player.grounded = true;
      game.enemyProjectiles = [
        {
          x: surface.x + Math.min(20, surface.width / 2),
          y: surface.y - 30,
          velocityX: 0,
          velocityY: 1000,
          kind: "stalactite",
        },
      ];
      previousFrameTime = null;
    },
    prepareRangedEnemyShot(kind) {
      const enemy = game.enemies.find((candidate) => candidate.kind === kind);
      if (!enemy) throw new Error(`Platformer ${kind} is unavailable`);
      game.enemies = [enemy];
      enemy.x = Math.min(
        700,
        currentLevel(game.campaign).worldWidth - enemy.width,
      );
      enemy.homeX = enemy.x;
      enemy.y = currentLevel(game.campaign).groundY - enemy.height;
      enemy.visible = true;
      enemy.attackCooldown = 0;
      enemy.windupSeconds = 0.01;
      game.player.x = 140;
      game.player.y = currentLevel(game.campaign).groundY - game.player.height;
      game.cameraX = 0;
      previousFrameTime = null;
    },
    prepareExtraLifeAtScoreThreshold() {
      game.score = 24_900;
      game.coinPickups = [
        { id: "sound-test-extra-life", x: game.player.x, y: game.player.y },
      ];
      previousFrameTime = null;
    },
    resetSoundCueHistory() {
      statusOutput.dataset.soundCues = "";
    },
    stabilizeDungeonSlamScreenshot() {
      const golem = game.enemies.find((enemy) => enemy.kind === "golem");
      if (!golem) throw new Error("Dungeon golem is unavailable");
      sceneAnimationsFrozen = true;
      game.campaign.status = "paused";
      game.campaign.remainingSeconds = 420;
      game.worldTime = 0;
      game.elapsedSeconds = 0;
      golem.age = 0;
      golem.specialAttackSeconds = 0;
      golem.slamImpactSeconds = GOLEM_SLAM_IMPACT_SECONDS * 0.75;
      game.enemies = [golem];
      game.enemyProjectiles = [150, 480, 810].map((offset) => ({
        x: game.cameraX + offset,
        y: 250,
        velocityX: 0,
        velocityY: 0,
        kind: "stalactite" as const,
      }));
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    dungeonCombatState() {
      return {
        cameraX: game.cameraX,
        enemies: game.enemies
          .filter((enemy) => enemy.kind === "rat" || enemy.kind === "golem")
          .map(({ kind, x, y, visible, grounded, specialAttackSeconds }) => ({
            kind,
            x,
            y,
            visible,
            grounded,
            specialAttackSeconds,
          })),
        stalactites: game.enemyProjectiles
          .filter(({ kind }) => kind === "stalactite")
          .map(({ x, y }) => ({ x, y })),
      };
    },
    async startAtLevel(
      levelIndex,
      paused = false,
      cameraX = 0,
      includeBoss = true,
    ) {
      const level = LEVELS[levelIndex];
      if (!level) throw new Error("Уровень не найден");
      await preloadSceneArtwork();
      game = createGameState(0, { levelIndex, checkpointIndex: 0 });
      if (!includeBoss)
        game.enemies = game.enemies.filter((enemy) => enemy.kind !== "boss");
      game.cameraX = Math.floor(
        Math.max(0, Math.min(cameraX, level.worldWidth - VIEW_WIDTH)),
      );
      game.player.x = game.cameraX + 140;
      if (paused) game.campaign.status = "paused";
      previousFrameTime = null;
      updateStatus();
    },
    setPlayerSize(size) {
      game.player.size = size;
      game.player.height = size === "small" ? 56 : 88;
      game.player.y = currentLevel(game.campaign).groundY - game.player.height;
      game.player.grounded = true;
      previousFrameTime = null;
      updateStatus();
    },
    setPlayerPosition(x) {
      const level = currentLevel(game.campaign);
      game.player.x = x;
      game.player.y = level.groundY - game.player.height;
      game.player.velocityX = 0;
      game.player.velocityY = 0;
      game.player.grounded = true;
      game.player.crouched = false;
      game.player.jumpsUsed = 0;
      game.hurtCooldown = 0;
      game.knockbackSeconds = 0;
      game.stompProtectionSeconds = 0;
      game.cameraX = Math.max(
        0,
        Math.min(x - VIEW_WIDTH * 0.36, level.worldWidth - VIEW_WIDTH),
      );
      game.campaign.status = "playing";
      game.ending = "none";
      game.endingSeconds = 0;
      previousFrameTime = null;
      updateStatus();
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    setRemainingSeconds(seconds) {
      game.campaign.remainingSeconds = seconds;
      updateStatus();
    },
    clearEnemies() {
      game.enemies = [];
      game.enemyProjectiles = [];
      updateStatus();
    },
    showBurrowerEmergence(ageSeconds) {
      const burrower = game.enemies.find((enemy) => enemy.kind === "burrower");
      if (!burrower) throw new Error("Крот не найден");
      burrower.visible = false;
      burrower.age = ageSeconds;
      burrower.windupSeconds = 0.25;
      game.enemies = [burrower];
      game.enemyProjectiles = [];
      const level = currentLevel(game.campaign);
      game.cameraX = Math.floor(
        Math.max(
          0,
          Math.min(burrower.x - VIEW_WIDTH / 2, level.worldWidth - VIEW_WIDTH),
        ),
      );
      game.player.x = game.cameraX + 140;
      updateStatus();
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    async startOnBoat(levelIndex, boatIndex) {
      const level = LEVELS[levelIndex];
      const boat = level?.movingPlatforms[boatIndex];
      if (!level || !boat) throw new Error("Лодка для теста не найдена");
      await preloadSceneArtwork();
      game = createGameState(0, { levelIndex, checkpointIndex: 0 });
      game.enemies = game.enemies.filter((enemy) => enemy.kind !== "boss");
      game.cameraX = Math.floor(
        Math.max(
          0,
          Math.min(boat.x - VIEW_WIDTH / 2, level.worldWidth - VIEW_WIDTH),
        ),
      );
      const currentBoat = game.movingPlatforms[boatIndex]!;
      game.player.x =
        currentBoat.x + currentBoat.width - game.player.width - 15;
      game.player.y = currentBoat.y - game.player.height;
      game.player.grounded = true;
      game.campaign.status = "playing";
      previousFrameTime = null;
      updateStatus();
    },
    showJellyfishBubbleAtSurface() {
      const level = currentLevel(game.campaign);
      if (level.palette !== "water" || level.waterSurfaceY === null)
        throw new Error("Тестовый пузырь доступен только на водном уровне");
      game.campaign.status = "playing";
      game.enemies = [];
      game.enemyProjectiles = [
        {
          x: game.player.x + game.player.width + 40,
          y: level.waterSurfaceY + 60,
          velocityX: 0,
          velocityY: -200,
          kind: "bubble",
        },
      ];
      previousFrameTime = null;
      updateStatus();
    },
    async startAtBossCheckpoint(levelIndex, paused = false) {
      const level = LEVELS[levelIndex];
      if (!level?.bossType) throw new Error("Для уровня нет босса");
      await preloadSceneArtwork();
      game = createGameState(0, {
        levelIndex,
        checkpointIndex: level.checkpoints.length - 1,
      });
      const boss = game.enemies.find((enemy) => enemy.kind === "boss")!;
      const finalCheckpoint = level.checkpoints.at(-1)!;
      game.cameraX = Math.floor(
        Math.min(finalCheckpoint.x + 41, level.worldWidth - VIEW_WIDTH),
      );
      const rightmostBossX = Math.min(
        level.worldWidth - boss.width,
        game.cameraX + VIEW_WIDTH - boss.width - 24,
      );
      boss.x = rightmostBossX;
      boss.homeX = game.cameraX + (VIEW_WIDTH - boss.width) / 2;
      boss.patrolDistance = VIEW_WIDTH - boss.width;
      boss.direction = -1;
      game.player.x = Math.floor(game.cameraX + VIEW_WIDTH * 0.36);
      boss.visible = true;
      boss.introPlayed = true;
      game.bossArenaCameraX = game.cameraX;
      const arenaRight = game.cameraX + VIEW_WIDTH;
      game.enemies = game.enemies.filter(
        (enemy) =>
          enemy.kind === "boss" ||
          enemy.x + enemy.width <= game.cameraX ||
          enemy.x >= arenaRight,
      );
      if (paused) {
        game.campaign.status = "paused";
        game.bossIntroText = BOSS_DESIGNS[level.bossType].taunt;
        game.bossIntroSeconds = bossIntroDuration(game.bossIntroText);
      }
      previousFrameTime = null;
    },
    showCompletedBossTaunt() {
      if (!game.bossIntroText) return;
      game.bossIntroSeconds = BOSS_INTRO_HOLD_SECONDS / 2;
      updateStatus();
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    showSnowmanSnowball() {
      const snowman = game.enemies.find(
        (enemy) =>
          enemy.kind === "snowman" &&
          enemy.x >= game.cameraX &&
          enemy.x <= game.cameraX + VIEW_WIDTH,
      );
      if (!snowman) throw new Error("На уровне нет снеговика");
      game.enemyProjectiles = [
        {
          x: snowman.x - 88,
          y: snowman.y - 28,
          velocityX: -260,
          velocityY: -240,
          kind: "snow",
        },
      ];
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    showPipeFlowerDefeatAtEdge() {
      const flower = game.enemies.find(
        (enemy) => enemy.kind === "pipe-flower",
      )!;
      game.enemies = game.enemies.filter((enemy) => enemy !== flower);
      game.defeatedEnemies = [
        {
          ...flower,
          x: game.cameraX + VIEW_WIDTH - 40,
          y: 210,
          visible: true,
          defeatTimeRemaining: 0.45,
          defeatVelocityX: 190,
          defeatVelocityY: -205,
        },
      ];
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    showBossPose(levelIndex, pose) {
      const level = LEVELS[levelIndex];
      const boss = game.enemies.find(
        (enemy) => enemy.kind === "boss" && enemy.bossType === level?.bossType,
      );
      if (!boss) throw new Error("Босс не найден на текущем чекпоинте");
      game.bossIntroSeconds = 0;
      game.bossIntroText = "";
      game.defeatedEnemies = [];
      if (pose === "defeated") {
        game.enemies = game.enemies.filter((enemy) => enemy !== boss);
        game.defeatedEnemies.push({
          ...boss,
          defeatTimeRemaining: 0.48,
          defeatVelocityX: 0,
          defeatVelocityY: 0,
        });
      } else if (pose === "hurt") {
        // Use the steady vulnerable pose in screenshots; hit-flash opacity
        // intentionally blinks during normal play and is timing sensitive.
        boss.flashSeconds = 0;
        boss.vulnerableSeconds = 5;
        boss.specialAttackSeconds = 0;
        boss.windupSeconds = 0;
      } else if (pose === "rest") {
        boss.flashSeconds = 0;
        boss.specialAttackSeconds = 0;
        boss.windupSeconds = 0;
        boss.bossAttackMode = "none";
        boss.vulnerableSeconds = 2.5;
        boss.age += 0.4;
      } else {
        boss.flashSeconds = 0;
        boss.windupSeconds = 0;
        boss.specialAttackSeconds = 5;
        boss.bossAttackMode =
          pose === "dive"
            ? "dive"
            : pose === "fire"
              ? "fire"
              : boss.bossType === "meadow"
                ? "charge"
                : boss.bossType === "water"
                  ? "electric"
                  : boss.bossType === "mountains"
                    ? "snow"
                    : boss.bossType === "sky"
                      ? "electric"
                      : boss.bossType === "final"
                        ? "lightning"
                        : "fire";
      }
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    freezeSceneAnimations() {
      game.campaign.status = "paused";
      game.worldTime = 0;
      game.elapsedSeconds = 0;
      for (const enemy of [...game.enemies, ...game.defeatedEnemies])
        enemy.age = 0;
      drawPlatformerScene(context, VIEW_WIDTH, VIEW_HEIGHT, game);
    },
    bossArenaContents() {
      const level = currentLevel(game.campaign);
      const left = game.cameraX;
      const right = left + VIEW_WIDTH;
      return {
        visibleBricks: level.bricks.filter(
          (brick) => brick.x < right && brick.x + brick.width > left,
        ).length,
        visiblePipes: level.pipes.filter(
          (pipe) => pipe.x < right && pipe.x + pipe.width > left,
        ).length,
        visibleOtherEnemies: game.enemies.filter(
          (enemy) =>
            enemy.kind !== "boss" &&
            enemy.x < right &&
            enemy.x + enemy.width > left,
        ).length,
        visibleFlowers: level.fireFlowerPickups.filter(
          (pickup) => pickup.x < right && pickup.x + 46 > left,
        ).length,
        visibleMushrooms: level.growthPickups.filter(
          (pickup) => pickup.x < right && pickup.x + 42 > left,
        ).length,
      };
    },
  };
}
const resultSaver = createCampaignResultSaver(sendCampaignRound);
let savedCampaignResult = false;
let currentRunAdded = false;
let seriesResult = { ...EMPTY_CAMPAIGN_RESULT };
const actionButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-action]"),
).flatMap((button) => {
  const action = button.dataset.action;
  return isGameAction(action) ? [{ button, action }] : [];
});

interactiveSurface.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

function syncButtons() {
  const controls = readControls(input);
  for (const { button, action } of actionButtons) {
    button.setAttribute("aria-pressed", String(controls[action]));
  }
}

window.addEventListener("keydown", (event) => {
  activateAudio();
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (!updateKeyboardInput(input, event.code, true)) return;
  event.preventDefault();
  syncButtons();
});

window.addEventListener("keyup", (event) => {
  if (!updateKeyboardInput(input, event.code, false)) return;
  event.preventDefault();
  syncButtons();
});

for (const { button, action } of actionButtons) {
  // Suppress native long-press selection before the browser opens its loupe.
  button.addEventListener("touchstart", (event) => event.preventDefault(), {
    passive: false,
  });
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pressPointer(input, event.pointerId, action);
    if (event.pointerType === "touch")
      touchPointers.set(event.pointerId, button);
    syncButtons();
  });

  button.addEventListener("pointerup", releaseCapturedPointer);
  button.addEventListener("pointercancel", releaseCapturedPointer);
  button.addEventListener("lostpointercapture", releaseCapturedPointer);
}

function releaseCapturedPointer(event: PointerEvent) {
  if (releasePointer(input, event.pointerId)) syncButtons();
  touchPointers.delete(event.pointerId);
}
window.addEventListener("pointerup", releaseCapturedPointer, true);
window.addEventListener("pointercancel", releaseCapturedPointer, true);

// Touch identifiers and pointer IDs are independent. Touch.target stays on
// the original button even when a finger slides outside its bounds.
function reconcileTouches(event: TouchEvent) {
  const held = new Set(Array.from(event.touches, (touch) => touch.target));
  for (const [id, button] of touchPointers) {
    if (held.has(button)) continue;
    touchPointers.delete(id);
    releasePointer(input, id);
  }
  syncButtons();
}
window.addEventListener("touchstart", reconcileTouches, true);
window.addEventListener("touchend", reconcileTouches, true);
window.addEventListener("touchcancel", reconcileTouches, true);

function clearHeldInput() {
  clearInput(input);
  touchPointers.clear();
  syncButtons();
}

function pause() {
  if (storyIntro.isActive || platformerFinale.isActive || !pauseGame(game))
    return;
  platformerMusic.pauseMusic();
  clearHeldInput();
  previousFrameTime = null;
  updateStatus();
}

function resume() {
  if (!resumeGame(game)) return;
  platformerMusic.resumeMusic();
  previousFrameTime = null;
  updateStatus();
}

function togglePause() {
  if (game.campaign.status === "playing") pause();
  else if (game.campaign.status === "paused") resume();
}

pauseControl.addEventListener("click", pause);
resumeControl.addEventListener("pointerup", resume);
resumeControl.addEventListener("click", resume);
function activateRestart() {
  if (game.campaign.status === "complete") {
    if (!startHarderEncore(game)) return;
    resultSaver.continue(game.campaign.encoreLevel);
  } else {
    const wasEncore = game.campaign.encoreLevel > 0;
    restartGame(game);
    if (wasEncore) resultSaver.continue(game.campaign.encoreLevel);
    else {
      seriesResult = { ...EMPTY_CAMPAIGN_RESULT };
      resultSaver.startNew(game.campaign.encoreLevel);
    }
  }
  savedCampaignResult = false;
  currentRunAdded = false;
  resultStatusLabel.hidden = true;
  retryResultControl.hidden = true;
  clearHeldInput();
  previousFrameTime = null;
  updateStatus();
}
let lastRestartPointerActivation = -Infinity;
restartControl.addEventListener("pointerup", (event) => {
  if (event.button !== 0) return;
  lastRestartPointerActivation = performance.now();
  activateRestart();
});
restartControl.addEventListener("click", () => {
  if (performance.now() - lastRestartPointerActivation < 250) return;
  activateRestart();
});

window.addEventListener("keydown", (event) => {
  if (storyIntro.isActive || platformerFinale.isActive) return;
  if (event.code !== "Escape" || event.repeat) return;
  event.preventDefault();
  togglePause();
});

window.addEventListener("blur", () => {
  clearHeldInput();
  pause();
});
function activateAudio() {
  platformerSound.activate(true);
  platformerMusic.activate();
}
window.addEventListener("pointerdown", activateAudio, true);
window.addEventListener("touchend", activateAudio, true);
window.addEventListener("pagehide", () => {
  clearHeldInput();
  platformerSound.stop();
  platformerMusic.stopMusic();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearHeldInput();
    pause();
  }
});

let previousFrameTime: number | null = null;
let sceneAnimationsFrozen = false;

function updateStatus() {
  const musicTrack = platformerTrackForLevel(
    game.campaign.levelIndex,
    game.bossArenaCameraX !== null,
  );
  if (!storyIntro.isActive && !platformerFinale.isActive)
    platformerMusic.setTrack(musicTrack);
  statusOutput.dataset.musicTrack = platformerMusic.currentTrackId;
  renderCampaignStatus(game.campaign, statusElements, statusOutput);
  if (platformerFinale.isActive) {
    overlay.hidden = true;
    restartControl.hidden = true;
  }
  scoreLabel.textContent = String(game.score);
  statusOutput.dataset.score = String(game.score);
  statusOutput.dataset.elapsedSeconds = String(game.elapsedSeconds);
  statusOutput.dataset.worldSpeedMultiplier = String(
    encoreSpeedMultiplier(game.campaign.encoreLevel),
  );
  statusOutput.dataset.flagBonus = String(game.flagBonusPoints);
  statusOutput.dataset.enemyDefeats = String(game.enemyDefeats);
  statusOutput.dataset.timeBonus = String(game.timeBonusPoints);
  statusOutput.dataset.timeBonusActive = String(game.timeBonusActive);
  statusOutput.dataset.ending = game.ending;
  timeBonusLabel.hidden = !game.timeBonusActive && game.ending !== "flag";
  timeBonusLabel.textContent = formatTimeBonusLabel(
    game.ending,
    game.flagBonusPoints,
  );
  statusOutput.dataset.playerSize = game.player.size;
  statusOutput.dataset.playerHeight = String(game.player.height);
  statusOutput.dataset.inSecretRoom = String(game.inSecretRoom);
  statusOutput.dataset.brokenBricks = String(game.brokenBricks.length);
  statusOutput.dataset.coinPickups = String(game.coinPickups.length);
  const boss = game.enemies.find((enemy) => enemy.kind === "boss");
  statusOutput.dataset.enemyCount = String(game.enemies.length);
  statusOutput.dataset.visibleEnemyCount = String(
    game.enemies.filter((enemy) => enemy.visible).length,
  );
  bossStatusLabel.hidden = !boss || !boss.introPlayed;
  bossNameLabel.textContent = boss
    ? BOSS_DESIGNS[boss.bossType ?? "final"].name
    : "";
  bossHealthLabel.textContent = String(boss?.health ?? 0);
  bossHealthMeter!.max = boss?.maxHealth ?? 1;
  bossHealthMeter!.value = boss?.health ?? 0;
  statusOutput.dataset.bossName = boss
    ? BOSS_DESIGNS[boss.bossType ?? "final"].name
    : "";
  statusOutput.dataset.bossType = boss?.bossType ?? "";
  statusOutput.dataset.bossAttack = boss?.bossAttackMode ?? "";
  statusOutput.dataset.bossIntroSeconds = String(game.bossIntroSeconds);
  statusOutput.dataset.sceneArtworkLoaded = String(sceneArtworkLoaded);
  statusOutput.dataset.bossIntroVisibleText = bossIntroVisibleText(
    game.bossIntroText,
    game.bossIntroSeconds,
  );
  statusOutput.dataset.bossVisible = String(Boolean(boss?.visible));
  statusOutput.dataset.bossHealth = String(boss?.health ?? 0);
  statusOutput.dataset.bossX = boss ? String(Math.round(boss.x)) : "";
  statusOutput.dataset.bossHomeX = boss ? String(boss.homeX) : "";
  statusOutput.dataset.bossVulnerable = String(
    Boolean(boss && boss.vulnerableSeconds > 0),
  );
  statusOutput.dataset.enemyProjectileCount = String(
    game.enemyProjectiles.length,
  );
  statusOutput.dataset.enemyKinds = [
    ...new Set(game.enemies.map(({ kind }) => kind)),
  ].join(",");
  statusOutput.dataset.firebarCount = String(
    currentLevel(game.campaign).fireHazards.length,
  );
  statusOutput.dataset.solidObstacleCount = String(
    currentLevel(game.campaign).solidObstacles.length,
  );
  statusOutput.dataset.bonusCoinCount = String(
    currentLevel(game.campaign).bonusCoins.length,
  );
}

export function formatTimeBonusLabel(ending: string, flagBonusPoints: number) {
  return ending === "flag"
    ? `Флаг: +${flagBonusPoints} очков`
    : "−1 секунда → +10 очков";
}

function renderFrame(now: number) {
  const previousStatus = game.campaign.status;
  const elapsedSeconds =
    previousFrameTime === null
      ? 0
      : Math.max((now - previousFrameTime) / 1000, 0);
  previousFrameTime = now;
  const touchActive = touchPointers.size > 0;
  const speedScale = getTouchSpeedScale(touchActive);
  const controls = readControls(input);
  const previousAudioFrame = platformerSoundFrame(game);
  if (!storyIntro.isActive && sceneArtworkLoaded && !sceneAnimationsFrozen)
    stepGame(game, controls, elapsedSeconds, speedScale);
  const currentAudioFrame = platformerSoundFrame(game);
  const musicTransition = platformerMusicTransition(
    previousAudioFrame,
    currentAudioFrame,
  );
  if (musicTransition === "stop") platformerMusic.stopMusic();
  if (musicTransition === "resume") {
    platformerMusic.setTrack(
      platformerTrackForLevel(
        currentAudioFrame.level,
        game.bossArenaCameraX !== null,
      ),
    );
    platformerMusic.startMusic();
  }
  for (const cue of soundEventTracker.update(currentAudioFrame, controls)) {
    platformerSound.play(cue);
    statusOutput.dataset.lastSoundCue = cue;
    if (import.meta.env.VITE_E2E_TEST === "1")
      statusOutput.dataset.soundCues = [statusOutput.dataset.soundCues, cue]
        .filter(Boolean)
        .join(",");
    statusOutput.dataset.soundCueCount = String(
      Number(statusOutput.dataset.soundCueCount ?? 0) + 1,
    );
  }
  const sceneBounds = gameCanvas.parentElement!.getBoundingClientRect();
  game.cameraY = canvasCameraY(
    sceneBounds.width,
    sceneBounds.height,
    VIEW_WIDTH,
    VIEW_HEIGHT,
    currentLevel(game.campaign).groundY,
    game.player.y,
    game.player.y + game.player.height,
    game.cameraY,
    game.inSecretRoom,
  );
  const finished =
    game.campaign.status === "complete" || game.campaign.status === "game-over";
  const wasFinished =
    previousStatus === "complete" || previousStatus === "game-over";
  if (!wasFinished && finished && !savedCampaignResult) {
    savedCampaignResult = true;
    if (game.campaign.status === "complete" && !platformerFinale.hasPlayed) {
      platformerFinale.start({
        score: game.score,
        catches: game.enemyDefeats,
        elapsedSeconds: game.elapsedSeconds,
      });
    }
    void saveCampaignResult();
  }
  if (sceneArtworkLoaded) {
    drawPlatformerScene(gameContext, VIEW_WIDTH, VIEW_HEIGHT, game);
  } else {
    gameContext.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  statusOutput.dataset.playerX = String(Math.round(game.player.x));
  statusOutput.dataset.playerY = String(Math.round(game.player.y));
  statusOutput.dataset.playerVelocityX = String(
    Math.round(game.player.velocityX),
  );
  statusOutput.dataset.playerVelocityY = String(
    Math.round(game.player.velocityY),
  );
  statusOutput.dataset.underwater = String(
    game.player.y + game.player.height / 2 >
      (currentLevel(game.campaign).waterSurfaceY ?? Number.POSITIVE_INFINITY),
  );
  statusOutput.dataset.movingPlatformCount = String(
    currentLevel(game.campaign).movingPlatforms.length,
  );
  statusOutput.dataset.solidObstacleCount = String(
    currentLevel(game.campaign).solidObstacles.length,
  );
  statusOutput.dataset.grounded = String(game.player.grounded);
  statusOutput.dataset.jumpsUsed = String(game.player.jumpsUsed);
  statusOutput.dataset.crouched = String(game.player.crouched);
  statusOutput.dataset.shotsFired = String(game.shotsFired);
  statusOutput.dataset.projectileBounces = String(game.projectileBounces);
  statusOutput.dataset.cameraX = String(Math.round(game.cameraX));
  statusOutput.dataset.cameraY = String(Math.round(game.cameraY));
  const nextObstacle = currentLevel(game.campaign).solidObstacles.find(
    (obstacle) => obstacle.x + obstacle.width > game.player.x,
  );
  statusOutput.dataset.nextObstacleX = nextObstacle
    ? String(nextObstacle.x)
    : "";
  statusOutput.dataset.nextObstacleWidth = nextObstacle
    ? String(nextObstacle.width)
    : "";
  statusOutput.dataset.nextObstacleY = nextObstacle
    ? String(nextObstacle.y)
    : "";
  const nextPit = currentLevel(game.campaign).pits.find(
    (pit) => pit.x + pit.width > game.player.x,
  );
  const nextFirebar = currentLevel(game.campaign).fireHazards.find(
    (hazard) => hazard.x + hazard.length > game.player.x,
  );
  statusOutput.dataset.nextFirebarX = nextFirebar ? String(nextFirebar.x) : "";
  if (nextFirebar) {
    const phase =
      (((game.worldTime + nextFirebar.phaseSeconds) %
        nextFirebar.periodSeconds) +
        nextFirebar.periodSeconds) %
      nextFirebar.periodSeconds;
    statusOutput.dataset.nextFirebarActive = String(
      phase < nextFirebar.activeSeconds,
    );
  } else {
    statusOutput.dataset.nextFirebarActive = "false";
  }
  statusOutput.dataset.nextPitX = nextPit ? String(nextPit.x) : "";
  statusOutput.dataset.nextPitWidth = nextPit ? String(nextPit.width) : "";
  const nextEnemy = game.enemies
    .filter(
      (enemy) =>
        enemy.kind !== "boss" && enemy.x + enemy.width >= game.player.x,
    )
    .reduce<(typeof game.enemies)[number] | undefined>(
      (nearest, enemy) => (!nearest || enemy.x < nearest.x ? enemy : nearest),
      undefined,
    );
  statusOutput.dataset.nextEnemyX = nextEnemy
    ? String(Math.round(nextEnemy.x))
    : "";
  statusOutput.dataset.nextEnemyId = nextEnemy?.id ?? "";
  statusOutput.dataset.nextEnemyKind = nextEnemy?.kind ?? "";
  statusOutput.dataset.nextEnemyY = nextEnemy
    ? String(Math.round(nextEnemy.y))
    : "";
  const nextPipeFlower = game.enemies
    .filter(
      (enemy) =>
        enemy.kind === "pipe-flower" && enemy.x + enemy.width >= game.player.x,
    )
    .reduce<(typeof game.enemies)[number] | undefined>(
      (nearest, enemy) => (!nearest || enemy.x < nearest.x ? enemy : nearest),
      undefined,
    );
  statusOutput.dataset.nextPipeFlowerX = nextPipeFlower
    ? String(Math.round(nextPipeFlower.x))
    : "";
  statusOutput.dataset.nextPipeFlowerVisible = String(
    Boolean(nextPipeFlower?.visible),
  );
  const currentBoat = game.movingPlatforms.find(
    (platform) =>
      game.player.grounded &&
      game.player.x + game.player.width > platform.x &&
      game.player.x < platform.x + platform.width &&
      Math.abs(game.player.y + game.player.height - platform.y) < 2,
  );
  statusOutput.dataset.onBoat = String(Boolean(currentBoat));
  statusOutput.dataset.onBoatId = currentBoat?.id ?? "";
  statusOutput.dataset.onBoatX = currentBoat
    ? String(Math.round(currentBoat.x))
    : "";
  statusOutput.dataset.onBoatWidth = currentBoat
    ? String(currentBoat.width)
    : "";
  updateStatus();
  syncButtons();
  requestAnimationFrame(renderFrame);
}

async function saveCampaignResult() {
  if (!currentRunAdded) {
    seriesResult = addCampaignResults(seriesResult, {
      score: game.score,
      caught: game.enemyDefeats,
      elapsedMs: Math.max(1, Math.round(game.elapsedSeconds * 1000)),
      encoreLevel: game.campaign.encoreLevel,
    });
    currentRunAdded = true;
  }
  retryResultControl.hidden = true;
  resultStatusLabel.hidden = false;
  resultStatusLabel.textContent = "Сохраняем общий результат серии…";
  const saved = await resultSaver.save(seriesResult);
  resultStatusLabel.textContent = saved
    ? "Общий результат серии сохранён"
    : "Результат не подтверждён. Повтори сохранение.";
  retryResultControl.hidden = saved;
}

retryResultControl.addEventListener("click", () => void saveCampaignResult());

if (
  import.meta.env.VITE_E2E_TEST === "1" &&
  new URLSearchParams(window.location?.search ?? "").get("intro") !== "1"
) {
  storyIntro.skip();
}

platformerMusic.startMusic();
if (finalePreviewRequested) void sceneArtworkReady.then(startFinalePreview);

requestAnimationFrame(renderFrame);
