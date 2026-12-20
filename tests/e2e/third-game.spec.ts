import { expect, test } from "@playwright/test";

const pagesWithGameClock = new WeakSet<import("@playwright/test").Page>();

test("plays one shot cue while fire is held and remembers sound mute", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("ilsur-arcade-sound", "off");
  });
  await page.request.post("/login", {
    form: { nickname: "Игрок звуков", password: "browser-test-password" },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  const sound = page.getByRole("button", { name: "Включить звук" });
  const music = page.getByRole("button", { name: "Выключить музыку" });
  const pause = page.getByRole("button", { name: "Пауза" });
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    const soundBox = await sound.boundingBox();
    const musicBox = await music.boundingBox();
    const pauseBox = await pause.boundingBox();
    expect(soundBox).not.toBeNull();
    expect(musicBox).not.toBeNull();
    expect(pauseBox).not.toBeNull();
    expect(soundBox!.x).toBeGreaterThanOrEqual(0);
    expect(soundBox!.y).toBeGreaterThanOrEqual(0);
    expect(soundBox!.x + soundBox!.width).toBeLessThanOrEqual(viewport.width);
    expect(soundBox!.y + soundBox!.height).toBeLessThanOrEqual(viewport.height);
    expect(musicBox!.x + musicBox!.width).toBeLessThanOrEqual(viewport.width);
    expect(musicBox!.y + musicBox!.height).toBeLessThanOrEqual(viewport.height);
    expect(soundBox!.x + soundBox!.width).toBeLessThan(musicBox!.x);
    expect(musicBox!.x + musicBox!.width).toBeLessThan(pauseBox!.x);
  }
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await expect(state).toHaveAttribute("data-music-track", "meadow");
  await sound.click();
  await expect(
    page.getByRole("button", { name: "Выключить звук" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ilsur-arcade-sound")))
    .toBe("on");

  await page.evaluate(() =>
    window.__ilsurE2E!.startAtLevel(0, false, 0, false),
  );
  await page.evaluate(() => window.__ilsurE2E!.setPlayerSize("fire"));
  await page.evaluate(() => window.__ilsurE2E!.clearEnemies());
  await page.keyboard.down("Space");
  await expect(state).toHaveAttribute("data-last-sound-cue", "jump");
  await page.keyboard.up("Space");
  await expect(state).toHaveAttribute("data-grounded", "true");
  await expect(state).toHaveAttribute("data-last-sound-cue", "landing");

  await page.keyboard.down("KeyX");
  await page.waitForTimeout(300);
  await expect
    .poll(async () => Number(await state.getAttribute("data-shots-fired")))
    .toBeGreaterThan(0);
  await expect(state).toHaveAttribute("data-last-sound-cue", "shot");
  const firstCueCount = Number(
    await state.getAttribute("data-sound-cue-count"),
  );
  const firstShotCount = Number(await state.getAttribute("data-shots-fired"));
  await expect
    .poll(async () => Number(await state.getAttribute("data-shots-fired")), {
      timeout: 1500,
    })
    .toBeGreaterThan(firstShotCount + 1);
  expect(Number(await state.getAttribute("data-sound-cue-count"))).toBe(
    firstCueCount,
  );

  await page.keyboard.up("KeyX");
  await page.waitForTimeout(300);
  await page.keyboard.down("KeyX");
  await expect
    .poll(async () => Number(await state.getAttribute("data-sound-cue-count")))
    .toBe(firstCueCount + 1);
  await expect(state).toHaveAttribute("data-last-sound-cue", "shot");
  await page.keyboard.up("KeyX");

  await page.getByRole("button", { name: "Выключить звук" }).click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ilsur-arcade-sound")))
    .toBe("off");

  await page.getByRole("button", { name: "Выключить музыку" }).click();
  const enableMusic = page.getByRole("button", { name: "Включить музыку" });
  await expect(enableMusic).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ilsur-arcade-music")))
    .toBe("off");
  await enableMusic.click();
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("ilsur-arcade-music")))
    .toBe("on");
});

test("plays sound cues for dungeon impacts, enemy fire, and 25,000 points", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: { nickname: "Проверка звуков", password: "browser-test-password" },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");

  await page.evaluate(() => window.__ilsurE2E!.startAtLevel(0));
  await page.evaluate(() => window.__ilsurE2E!.resetSoundCueHistory());
  await page.evaluate(() =>
    window.__ilsurE2E!.prepareExtraLifeAtScoreThreshold(),
  );
  await page.clock.runFor(80);
  await expect(state).toHaveAttribute("data-score", "25000");
  await expect
    .poll(() => state.getAttribute("data-sound-cues"))
    .toContain("extra-life");

  await page.evaluate(() => window.__ilsurE2E!.startAtLevel(1));
  await page.evaluate(() => window.__ilsurE2E!.resetSoundCueHistory());
  await page.evaluate(() => window.__ilsurE2E!.prepareGolemSlam());
  await page.clock.runFor(900);
  await expect(state).toHaveAttribute("data-last-sound-cue", "golem-slam");

  await page.evaluate(() => window.__ilsurE2E!.prepareStalactiteImpact());
  await page.clock.runFor(120);
  await expect(state).toHaveAttribute(
    "data-last-sound-cue",
    "stalactite-break",
  );

  await page.evaluate(() => window.__ilsurE2E!.startAtLevel(5));
  await page.evaluate(() => window.__ilsurE2E!.resetSoundCueHistory());
  await page.evaluate(() =>
    window.__ilsurE2E!.prepareRangedEnemyShot("dragon"),
  );
  await page.clock.runFor(120);
  await expect(state).toHaveAttribute("data-last-sound-cue", "dragon-fireball");

  await page.evaluate(() => window.__ilsurE2E!.startAtLevel(4));
  await page.evaluate(() => window.__ilsurE2E!.resetSoundCueHistory());
  await page.evaluate(() =>
    window.__ilsurE2E!.prepareRangedEnemyShot("cannon"),
  );
  await page.clock.runFor(120);
  await expect(state).toHaveAttribute("data-last-sound-cue", "sky-enemy-fire");
  await expect
    .poll(() => state.getAttribute("data-sound-cues"))
    .toContain("cannon-fire,sky-enemy-fire");
});

async function seedVisualRandom(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    let seed = 43;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
}

async function driveRouteUntil(
  page: import("@playwright/test").Page,
  state: import("@playwright/test").Locator,
  stop: () => Promise<boolean>,
  skipPitX?: number,
  skipObstacleX?: number,
) {
  if (!pagesWithGameClock.has(page)) {
    await page.clock.install();
    pagesWithGameClock.add(page);
  }
  let handledPit = "";
  let handledBoat = "";
  let handledFirebar = "";
  let handledObstacle = "";
  let airJumpStartedAt: number | null = null;
  let pitJumpStartedAt: number | null = null;
  let usedSecondJump = false;
  let lastBossJumpAt = 0;
  let bossFacingDirection: "left" | "right" | null = null;
  let lastObstacleJumpAt = 0;
  let verifiedBossWave = false;
  let lastSwimStrokeAt = 0;
  let lastEnemyJumpAt = 0;
  let lastEnemyProjectileCount = 0;
  let pendingEnemyProjectileDodge = false;
  let bossFightFrames = 0;
  let bossApproachFrames = 0;
  let routeClockStep = 64;
  let stationaryFrames = 0;
  let lastObservedX = "";
  let lastEnemyId = "";
  const jumpedEnemies = new Set<string>();
  const firebarsReady = new Set<string>();
  let lastLevel = "";
  let lastLives = "";
  let shootingPausedForJump = false;
  const routeActions: string[] = [];
  const tapJump = async (duration: number, pauseShooting = false) => {
    if (pauseShooting) {
      await page.keyboard.up("KeyX");
      shootingPausedForJump = true;
    }
    await page.keyboard.down("Space");
    await page.clock.runFor(duration);
    await page.keyboard.up("Space");
  };
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("KeyX");
  try {
    for (let frame = 0; frame < 20_000; frame += 1) {
      await page.clock.runFor(routeClockStep);
      const now = await page.evaluate(() => Date.now());
      if (await stop()) return routeActions;
      const {
        x,
        y,
        pitX,
        pitWidth,
        enemyX,
        enemyId,
        enemyY,
        level,
        lives,
        bossHealth,
        bossX,
        bossHomeX,
        bossVulnerable,
        bossAttack,
        bossIntroSeconds,
        status,
        ending,
        onBoat,
        onBoatId,
        onBoatX,
        onBoatWidth,
        grounded,
        jumpsUsed,
        enemyProjectileCount,
        pipeFlowerVisible,
        firebarX,
        firebarActive,
        obstacleX,
        obstacleWidth,
        obstacleY,
        movingPlatformCount,
      } = await state.evaluate((element) => {
        const { dataset } = element as HTMLElement;
        return {
          x: dataset.playerX,
          y: dataset.playerY,
          pitX: dataset.nextPitX,
          pitWidth: dataset.nextPitWidth,
          enemyX: dataset.nextEnemyX,
          enemyId: dataset.nextEnemyId,
          enemyY: dataset.nextEnemyY,
          level: dataset.level,
          lives: dataset.lives,
          bossHealth: dataset.bossHealth,
          bossX: dataset.bossX,
          bossHomeX: dataset.bossHomeX,
          bossVulnerable: dataset.bossVulnerable,
          bossAttack: dataset.bossAttack,
          bossIntroSeconds: dataset.bossIntroSeconds,
          status: dataset.status,
          ending: dataset.ending,
          onBoat: dataset.onBoat,
          onBoatId: dataset.onBoatId,
          onBoatX: dataset.onBoatX,
          onBoatWidth: dataset.onBoatWidth,
          grounded: dataset.grounded,
          jumpsUsed: dataset.jumpsUsed,
          enemyProjectileCount: dataset.enemyProjectileCount,
          pipeFlowerVisible: dataset.nextPipeFlowerVisible,
          firebarX: dataset.nextFirebarX,
          firebarActive: dataset.nextFirebarActive,
          obstacleX: dataset.nextObstacleX,
          obstacleWidth: dataset.nextObstacleWidth,
          obstacleY: dataset.nextObstacleY,
          movingPlatformCount: dataset.movingPlatformCount,
        };
      });
      if (enemyId !== lastEnemyId) {
        lastEnemyJumpAt = 0;
        lastEnemyId = enemyId ?? "";
      }
      const projectileCount = Number(enemyProjectileCount ?? 0);
      if (projectileCount > lastEnemyProjectileCount) {
        pendingEnemyProjectileDodge = true;
      }
      lastEnemyProjectileCount = projectileCount;
      if (status === "game-over") {
        if (await stop()) return routeActions;
        throw new Error(
          `Попытки закончились: глава ${level}, x=${x}, жизни=${lives}, босс=${bossX}/${bossHealth}/${bossAttack}/${bossVulnerable}, враг=${enemyX}/${enemyId}, провал ${pitX} (${pitWidth}), препятствие ${obstacleX}, огонь ${firebarX}, grounded=${grounded}, jumps=${jumpsUsed}, чекпоинт ${await state.getAttribute("data-checkpoint")}; маршрут: ${routeActions.slice(-8).join(" | ")}`,
        );
      }
      if (level !== lastLevel || lives !== lastLives) {
        bossFacingDirection = null;
        bossFightFrames = 0;
        if (lastLives && lives !== lastLives) {
          routeActions.push(`life ${lastLives}->${lives} at x=${x}`);
        }
        handledPit = "";
        handledBoat = "";
        handledFirebar = "";
        handledObstacle = "";
        airJumpStartedAt = null;
        pitJumpStartedAt = null;
        usedSecondJump = false;
        lastObstacleJumpAt = 0;
        lastEnemyJumpAt = 0;
        lastEnemyProjectileCount = projectileCount;
        pendingEnemyProjectileDodge = false;
        jumpedEnemies.clear();
        lastSwimStrokeAt = 0;
        lastLevel = level ?? "";
        lastLives = lives ?? "";
        stationaryFrames = 0;
      }
      if (ending === "death" || ending === "defeat") {
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("Space");
        continue;
      }
      await page.keyboard.up("ArrowLeft");
      await page.keyboard.down("ArrowRight");
      const playerX = Number(x);
      const playerY = Number(y);
      stationaryFrames =
        Math.abs(playerX - Number(lastObservedX || playerX)) < 1
          ? stationaryFrames + 1
          : 0;
      lastObservedX = x ?? "";
      if (stationaryFrames > 1000 && ending === "none") {
        throw new Error(
          `Маршрут остановился: уровень ${level}, игрок x=${playerX}, y=${playerY}, grounded=${grounded}, босс=${bossX}/${bossHealth}/${bossAttack}, враг=${enemyId}/${enemyX}, яма=${pitX}/${pitWidth}, препятствие=${obstacleX}/${obstacleWidth}/${obstacleY}, огонь=${firebarX}/${firebarActive}, маршрут=${routeActions.slice(-6).join(" | ")}`,
        );
      }
      const upcomingHazards = [pitX, enemyX, obstacleX, firebarX, bossX]
        .filter((position) => position && Number(position) >= playerX)
        .map((position) => Number(position) - playerX);
      routeClockStep = upcomingHazards.some((distance) => distance <= 700)
        ? 32
        : 64;
      if (
        Number(bossHealth) > 0 &&
        bossX &&
        ["charge", "dive"].includes(bossAttack ?? "") &&
        bossVulnerable !== "true" &&
        Math.abs(playerX - Number(bossX)) < 700 &&
        (!pitX ||
          playerX < Number(pitX) - 300 ||
          playerX > Number(pitX) + Number(pitWidth) + 300)
      ) {
        const isCharge = bossAttack === "charge";
        const isLeftOfBoss = playerX < Number(bossX);
        const dodgeDirection = isCharge
          ? null
          : isLeftOfBoss
            ? "ArrowLeft"
            : "ArrowRight";
        await page.keyboard.up("ArrowLeft");
        await page.keyboard.up("ArrowRight");
        if (dodgeDirection) await page.keyboard.down(dodgeDirection);
        bossFacingDirection = null;
        if (grounded === "true") {
          routeActions.push(
            `boss ${bossAttack} dodge x=${playerX} direction=${dodgeDirection ?? "jump-in-place"}`,
          );
          await tapJump(100);
        } else {
          await page.clock.runFor(64);
        }
        continue;
      }
      bossApproachFrames =
        Number(bossHealth) > 0 &&
        bossHomeX &&
        playerX >= Number(bossHomeX) - 120
          ? bossApproachFrames + 1
          : 0;
      if (bossApproachFrames > 3000) {
        throw new Error(
          `Застрял перед боссом: уровень ${level}, игрок x=${playerX}, y=${playerY}, grounded=${grounded}, шаг=${routeClockStep}, босс=${bossX}/${bossHealth}, атака=${bossAttack}, уязвим=${bossVulnerable}, жизни=${lives}, враг=${enemyId}/${enemyX}, яма=${pitX}/${pitWidth}, препятствие=${obstacleX}/${obstacleWidth}/${obstacleY}, огонь=${firebarX}/${firebarActive}, маршрут=${routeActions.slice(-6).join(" | ")}`,
        );
      }
      if (
        Number(bossHealth) > 0 &&
        bossX &&
        bossHomeX &&
        playerX >= Number(bossHomeX) - 120
      ) {
        const currentBossX = Number(bossX);
        bossFightFrames =
          Math.abs(playerX - currentBossX) <= 340 ? bossFightFrames + 1 : 0;
        if (bossFightFrames > 900) {
          throw new Error(
            `Босс не получает урон: уровень ${level}, игрок x=${playerX}, босс x=${currentBossX}, здоровье=${bossHealth}, атака=${bossAttack}, уязвим=${bossVulnerable}, размер=${await state.getAttribute("data-player-size")}, выстрелы=${await state.getAttribute("data-shots-fired")}, y=${playerY}, grounded=${grounded}, маршрут=${routeActions.slice(-8).join(" | ")}`,
          );
        }
        if (playerX < currentBossX - 260) {
          await page.keyboard.up("ArrowLeft");
          await page.keyboard.down("ArrowRight");
          bossFacingDirection = "right";
          await page.clock.runFor(32);
          continue;
        }
        if (playerX > currentBossX + 80) {
          await page.keyboard.up("ArrowRight");
          await page.keyboard.down("ArrowLeft");
          bossFacingDirection = "left";
          await page.clock.runFor(32);
          continue;
        }
        const desiredBossFacingDirection =
          playerX < currentBossX ? "right" : "left";
        if (bossFacingDirection !== desiredBossFacingDirection) {
          const facingKey =
            desiredBossFacingDirection === "right" ? "ArrowRight" : "ArrowLeft";
          await page.keyboard.up("ArrowRight");
          await page.keyboard.up("ArrowLeft");
          await page.keyboard.down(facingKey);
          await page.clock.runFor(32);
          await page.keyboard.up(facingKey);
          bossFacingDirection = desiredBossFacingDirection;
          continue;
        }
        await page.keyboard.up("ArrowRight");
        await page.keyboard.up("ArrowLeft");
        if (
          bossVulnerable === "true" &&
          grounded === "true" &&
          now - lastBossJumpAt > 450
        ) {
          lastBossJumpAt = now;
          routeActions.push(`boss stomp x=${playerX} health=${bossHealth}`);
          await tapJump(50);
        } else {
          await page.clock.runFor(32);
        }
        continue;
      }
      const nearbyObstacleEnemy =
        obstacleX &&
        enemyX &&
        Math.abs(Number(obstacleX) - Number(enemyX)) <= 80;
      if (
        enemyId?.endsWith("-flower") &&
        level !== "3" &&
        pipeFlowerVisible === "true" &&
        grounded === "true" &&
        playerX >= Number(enemyX) - 260 &&
        playerX < Number(enemyX)
      ) {
        await page.keyboard.up("ArrowRight");
        await page.clock.runFor(32);
        continue;
      }
      if (
        pendingEnemyProjectileDodge &&
        level !== "3" &&
        enemyId?.includes("-thrower-") &&
        playerX >= Number(enemyX) - 500 &&
        playerX < Number(enemyX) + 42 &&
        (!pitX ||
          playerX < Number(pitX) - 250 ||
          playerX > Number(pitX) + Number(pitWidth)) &&
        (grounded === "true" || jumpsUsed === "1")
      ) {
        pendingEnemyProjectileDodge = false;
        routeActions.push(
          `projectile dodge x=${playerX} enemy=${enemyX}/${enemyId}`,
        );
        await tapJump(50);
        continue;
      }
      if (!verifiedBossWave && Number(bossHealth) > 0) {
        await expect(state).toHaveAttribute("data-boss-x", /\d+/);
        await expect(state).toHaveAttribute(
          "data-enemy-count",
          /^(2[0-9]|[3-9][0-9])$/,
        );
        verifiedBossWave = true;
      }
      if (
        enemyId?.includes("-flyer-") &&
        level !== "3" &&
        (!pitX ||
          Number(x) < Number(pitX) - 250 ||
          Number(x) > Number(pitX) + Number(pitWidth) + 180) &&
        playerX >= Number(enemyX) - 180 &&
        playerX < Number(enemyX) + 42
      ) {
        await page.keyboard.up("ArrowRight");
        if (grounded === "true") {
          await page.keyboard.down("ArrowDown");
          await page.keyboard.down("ArrowRight");
          await page.clock.runFor(50);
          await page.keyboard.up("ArrowDown");
        } else {
          await page.clock.runFor(50);
        }
        continue;
      }
      if (
        enemyId?.includes("-burrower-") &&
        level !== "3" &&
        (!pitX ||
          Number(x) < Number(pitX) - 250 ||
          Number(x) > Number(pitX) + Number(pitWidth)) &&
        playerX >= Number(enemyX) - 600 &&
        playerX < Number(enemyX) + 42
      ) {
        const burrowerVisible = Number(enemyY) < 440;
        const closeToBurrower = playerX >= Number(enemyX) - 460;
        if (
          burrowerVisible &&
          closeToBurrower &&
          grounded === "true" &&
          !jumpedEnemies.has(enemyId)
        ) {
          await page.keyboard.up("ArrowRight");
          jumpedEnemies.add(enemyId);
          routeActions.push(
            `burrower jump x=${playerX} enemy=${enemyX}/${enemyId}`,
          );
          await tapJump(50);
          continue;
        }
        if (closeToBurrower && !burrowerVisible) {
          await page.keyboard.up("ArrowRight");
        } else {
          await page.keyboard.down("ArrowRight");
        }
        await page.clock.runFor(50);
        continue;
      }
      const nextPit = Number(pitX);
      const nextPitWidth = Number(pitWidth);
      const pitKey = `${level}:${pitX}`;
      const nextFirebar = Number(firebarX);
      const firebarKey = `${level}:${firebarX}`;
      if (
        firebarX &&
        playerX >= nextFirebar - 320 &&
        playerX < nextFirebar - 150 &&
        handledFirebar !== firebarKey &&
        !firebarsReady.has(firebarKey)
      ) {
        await page.keyboard.up("ArrowRight");
        if (firebarActive === "true") {
          await page.clock.runFor(50);
          continue;
        } else {
          firebarsReady.add(firebarKey);
        }
        await page.clock.runFor(50);
        continue;
      }
      const nextObstacle = Number(obstacleX);
      const obstacleKey = `${level}:${obstacleX}`;
      const widePit = nextPitWidth >= 430;
      const pitLead = widePit ? 250 : 100;
      if (
        pitX &&
        level !== "3" &&
        nextPit !== skipPitX &&
        !widePit &&
        handledPit !== pitKey &&
        grounded === "false" &&
        pitJumpStartedAt === null &&
        playerX >= nextPit - 240 &&
        playerX < nextPit
      ) {
        await page.keyboard.up("ArrowRight");
        await page.clock.runFor(32);
        continue;
      }
      if (grounded === "true") {
        if (shootingPausedForJump) {
          await page.keyboard.down("KeyX");
          shootingPausedForJump = false;
        }
        airJumpStartedAt = null;
        usedSecondJump = false;
        pitJumpStartedAt = null;
        if (
          pitX &&
          level !== "3" &&
          nextPit !== skipPitX &&
          !widePit &&
          playerX >= nextPit - pitLead &&
          playerX < nextPit + nextPitWidth
        ) {
          handledPit = "";
        }
      }
      if (
        pitX &&
        level !== "3" &&
        nextPit !== skipPitX &&
        !widePit &&
        handledPit !== pitKey &&
        grounded === "true" &&
        playerX >= nextPit - pitLead &&
        playerX < nextPit + nextPitWidth
      ) {
        handledPit = pitKey;
        routeActions.push(
          `pit jump x=${playerX} pit=${nextPit} wide=${widePit}`,
        );
        await tapJump(80);
        pitJumpStartedAt = now;
        usedSecondJump = false;
      } else if (
        Number(bossHealth) > 0 &&
        bossVulnerable === "true" &&
        bossX &&
        playerX >= Number(bossX) - 55 &&
        grounded === "true" &&
        now - lastBossJumpAt > 350
      ) {
        lastBossJumpAt = now;
        await tapJump(50);
      } else if (
        pitX &&
        level !== "3" &&
        nextPit !== skipPitX &&
        !widePit &&
        handledPit !== pitKey &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        !usedSecondJump &&
        pitJumpStartedAt !== null &&
        now - pitJumpStartedAt >= 100 &&
        playerX >= nextPit - 220 &&
        playerX < nextPit + nextPitWidth + 180
      ) {
        handledPit = pitKey;
        usedSecondJump = true;
        routeActions.push(`pit midair jump x=${playerX} pit=${nextPit}`);
        await tapJump(80);
      } else if (
        level === "3" &&
        enemyX &&
        enemyY &&
        playerX >= Number(enemyX) - 180 &&
        playerX < Number(enemyX) + 42 &&
        playerY + 60 > Number(enemyY) - 10
      ) {
        await page.keyboard.up("ArrowRight");
        if (now - lastSwimStrokeAt >= 90) {
          lastSwimStrokeAt = now;
          await page.keyboard.down("Space");
          await page.clock.runFor(50);
          await page.keyboard.up("Space");
        }
      } else if (
        level === "3" &&
        obstacleX &&
        obstacleY &&
        playerX >= nextObstacle - 120 &&
        playerX < nextObstacle + Number(obstacleWidth) &&
        playerY + 60 > Number(obstacleY)
      ) {
        await page.keyboard.up("ArrowRight");
        await page.keyboard.down("Space");
        await page.clock.runFor(80);
        await page.keyboard.up("Space");
      } else if (
        enemyX &&
        enemyId &&
        level !== "3" &&
        !nearbyObstacleEnemy &&
        !jumpedEnemies.has(enemyId) &&
        playerX >= Number(enemyX) - (enemyId.includes("-flyer-") ? 140 : 240) &&
        playerX < Number(enemyX) + 50 &&
        grounded === "true" &&
        now - lastEnemyJumpAt > 150 &&
        (!pitX ||
          playerX < nextPit - 250 ||
          playerX > nextPit + nextPitWidth ||
          Number(enemyX) > nextPit + nextPitWidth + 100)
      ) {
        lastEnemyJumpAt = now;
        jumpedEnemies.add(enemyId);
        routeActions.push(`enemy jump x=${playerX} enemy=${enemyX}/${enemyId}`);
        await tapJump(50);
      } else if (
        enemyX &&
        enemyId &&
        level !== "3" &&
        !nearbyObstacleEnemy &&
        !jumpedEnemies.has(enemyId) &&
        playerX >= Number(enemyX) - (enemyId.includes("-flyer-") ? 100 : 180) &&
        playerX < Number(enemyX) + 50 &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        now - lastEnemyJumpAt > 150 &&
        (!pitX ||
          playerX < nextPit - 250 ||
          playerX > nextPit + nextPitWidth ||
          Number(enemyX) > nextPit + nextPitWidth + 100)
      ) {
        lastEnemyJumpAt = now;
        jumpedEnemies.add(enemyId);
        routeActions.push(
          `enemy air jump x=${playerX} enemy=${enemyX}/${enemyId}`,
        );
        await tapJump(50);
      } else if (
        obstacleX &&
        nextObstacle !== skipObstacleX &&
        grounded === "true" &&
        playerX >= nextObstacle - (nearbyObstacleEnemy ? 260 : 160) &&
        playerX < nextObstacle + Number(obstacleWidth) &&
        (handledObstacle !== obstacleKey ||
          (playerX >= nextObstacle - 160 &&
            now - lastObstacleJumpAt > 350 &&
            (!pitX ||
              playerX < nextPit - 200 ||
              playerX > nextPit + nextPitWidth + 200)))
      ) {
        handledObstacle = obstacleKey;
        lastObstacleJumpAt = now;
        routeActions.push(
          `obstacle jump x=${playerX} obstacle=${nextObstacle}`,
        );
        await tapJump(80);
        if (nearbyObstacleEnemy) {
          await page.clock.runFor(180);
          routeActions.push(
            `obstacle double jump x=${playerX} obstacle=${nextObstacle}`,
          );
          await tapJump(80);
          if (enemyId) jumpedEnemies.add(enemyId);
        }
      } else if (
        firebarX &&
        playerX >= nextFirebar - 150 &&
        playerX < nextFirebar + 32 &&
        handledFirebar !== firebarKey
      ) {
        if (firebarActive === "true") {
          await page.keyboard.up("ArrowRight");
          await page.clock.runFor(200);
          await page.keyboard.down("ArrowRight");
        } else {
          handledFirebar = firebarKey;
          routeActions.push(`fire jump x=${playerX} fire=${nextFirebar}`);
          await tapJump(70);
        }
      } else if (
        widePit &&
        level !== "3" &&
        onBoat !== "true" &&
        grounded === "true" &&
        playerX >= nextPit - 80 &&
        playerX < nextPit + 24 &&
        handledPit !== pitKey
      ) {
        handledPit = pitKey;
        routeActions.push(`boat approach jump x=${playerX} pit=${nextPit}`);
        await tapJump(80, true);
        airJumpStartedAt = now;
        usedSecondJump = false;
      } else if (
        widePit &&
        level !== "3" &&
        onBoat === "true" &&
        onBoatId &&
        onBoatX &&
        onBoatWidth &&
        playerX + 42 >= Number(onBoatX) + Number(onBoatWidth) - 20 &&
        handledBoat !== onBoatId
      ) {
        handledBoat = onBoatId;
        routeActions.push(`boat jump x=${playerX} boat=${onBoatId}`);
        await tapJump(80, true);
        airJumpStartedAt = now;
        usedSecondJump = false;
      } else if (
        widePit &&
        Number(movingPlatformCount) === 0 &&
        level !== "3" &&
        onBoat !== "true" &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        airJumpStartedAt !== null &&
        !usedSecondJump &&
        now - airJumpStartedAt >= 200
      ) {
        usedSecondJump = true;
        await tapJump(80, true);
      } else if (
        pitX &&
        level !== "3" &&
        nextPit !== skipPitX &&
        !widePit &&
        playerX >= nextPit - pitLead &&
        playerX < nextPit + nextPitWidth + 24 &&
        handledPit !== pitKey &&
        (widePit || grounded === "true")
      ) {
        handledPit = pitKey;
        routeActions.push(
          `pit jump x=${playerX} pit=${nextPit} wide=${widePit}`,
        );
        await tapJump(80);
        if (widePit) {
          airJumpStartedAt = now;
          usedSecondJump = false;
        } else {
          pitJumpStartedAt = now;
          await page.clock.runFor(180);
          usedSecondJump = true;
          routeActions.push(`pit midair jump x=${playerX} pit=${nextPit}`);
          await tapJump(80);
        }
      } else {
        if (level === "3") {
          await page.keyboard.down("ArrowRight");
          if (now - lastSwimStrokeAt >= 90) {
            lastSwimStrokeAt = now;
            await page.keyboard.down("Space");
            await page.clock.runFor(50);
            await page.keyboard.up("Space");
          }
        } else {
          await page.keyboard.down("ArrowRight");
        }
      }
    }
    throw new Error("Маршрут не достиг ожидаемого игрового состояния");
  } finally {
    if (!page.isClosed()) {
      await Promise.allSettled([
        page.keyboard.up("Space"),
        page.keyboard.up("ArrowRight"),
        page.keyboard.up("KeyX"),
      ]);
      await page.clock.runFor(16);
    }
  }
}

test("direct private link requires login, catalog opens instructions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/ilsur-platformer/");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Filsur-platformer%2F$/);

  await page.getByLabel("Логин").fill("Игрок третьей игры");
  await page.getByLabel("Пароль").fill("browser-test-password");
  await page.getByRole("button", { name: "Войти" }).click();

  await expect(page).toHaveURL(/\/ilsur-platformer\/$/);
  await expect(page.locator("header")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "В каталог" })).toHaveCount(0);
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#scene")).toHaveAttribute("width", "960");
  await expect(page.locator("#scene")).toHaveAttribute("height", "540");
  await expect(page.locator("[data-action]")).toHaveCount(5);
  await expect(page.locator("#level-name")).toHaveText("Луга");
  await expect(page.locator("#level-time")).toHaveText(/^0[67]:[0-5]\d$/);
  await expect(page.locator("#lives")).toHaveText("3");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-enemy-kinds",
    /walker,thrower,flyer/,
  );
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-firebar-count",
    "6",
  );
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-solid-obstacle-count",
    "5",
  );
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-bonus-coin-count",
    /^[5-9]\d$/,
  );
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-enemy-count",
    /^(2[0-9]|[3-9][0-9])$/,
  );
  await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();

  await page.goto("/");
  await expect(page.locator(".game-card")).toHaveCount(5);
  await expect(page.locator(".game-card h2").nth(2)).toHaveText("Питушарио");
  await expect(page.locator(".game-card").nth(2)).toContainText(
    "маршрут прайд-парада",
  );
  await expect(
    page.locator(".game-card").nth(2).locator(".game-card__preview"),
  ).toHaveAttribute("href", "/ilsur-platformer/instructions");
  await page
    .locator(".game-card")
    .nth(2)
    .getByRole("link", { name: "К игре" })
    .click();
  await expect(page).toHaveURL("/ilsur-platformer/instructions");
  await page.getByRole("link", { name: "Начать петушить" }).click();
  await expect(page).toHaveURL("/ilsur-platformer/");
});

test("renders the game canvas at Retina pixel density", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 2,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок Retina",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    await page.evaluate(() =>
      window.__ilsurE2E!.startAtLevel(0, false, 0, false),
    );
    const urls = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((name) => /player-(walk-)?atlas-/.test(name)),
    );
    expect(urls).toHaveLength(2);
    expect(urls.every((url) => url.includes("atlas-retina-"))).toBe(true);
    await expect(page.locator("#scene")).toHaveAttribute("width", "1920");
    await expect(page.locator("#scene")).toHaveAttribute("height", "1080");
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(page.locator("#scene")).toHaveAttribute("width", "2560");
    await expect(page.locator("#scene")).toHaveAttribute("height", "1440");
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "playing",
    );
  } finally {
    await context.close();
  }
});

test("@visual shows detailed flags and dungeon scenery", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок декора",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1, true));
  await expect(page.locator("#level-name")).toHaveText("Подземелье");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  const art = await page.evaluate(async () => {
    const urls = window.__ilsurE2E?.environmentArtUrls();
    if (!urls) throw new Error("Dungeon artwork URLs are unavailable");
    return Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error(`Canvas unavailable for ${name}`);
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        return {
          name,
          width: image.naturalWidth,
          height: image.naturalHeight,
          transparentCorners: [
            data[3],
            data[(canvas.width - 1) * 4 + 3],
            data[canvas.width * (canvas.height - 1) * 4 + 3],
            data[(canvas.width * canvas.height - 1) * 4 + 3],
          ],
        };
      }),
    );
  });
  expect(art).toHaveLength(6);
  for (const image of art) {
    expect(image.width, `${image.name} must load`).toBeGreaterThan(0);
    expect(image.height, `${image.name} must load`).toBeGreaterThan(0);
    expect(
      image.transparentCorners,
      `${image.name} must have a transparent cutout background`,
    ).toEqual([0, 0, 0, 0]);
  }
  const biomeArt = await page.evaluate(async () => {
    const urls = window.__ilsurE2E?.biomeArtUrls();
    if (!urls) throw new Error("Biome artwork URLs are unavailable");
    return Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error(`Canvas unavailable for ${name}`);
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        return {
          name,
          width: image.naturalWidth,
          height: image.naturalHeight,
          transparentCorners: [
            data[3],
            data[(canvas.width - 1) * 4 + 3],
            data[canvas.width * (canvas.height - 1) * 4 + 3],
            data[(canvas.width * canvas.height - 1) * 4 + 3],
          ],
        };
      }),
    );
  });
  expect(biomeArt).toHaveLength(11);
  for (const image of biomeArt) {
    expect(image.width, `${image.name} must load`).toBeGreaterThan(0);
    expect(image.height, `${image.name} must load`).toBeGreaterThan(0);
    expect(
      image.transparentCorners,
      `${image.name} must have a transparent cutout background`,
    ).toEqual([0, 0, 0, 0]);
  }
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-dungeon-decor.png");
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1, true, 4100));
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-checkpoint-flag.png");
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1, true, 20_000));
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-finish-flag.png",
  );
});

test("loads compact cutout art and places the themed enemies in their biomes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок тематических врагов",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const expectedByLevel = [
    { index: 1, expected: { rat: 3, golem: 2 } },
    { index: 3, expected: { snowball: 3 } },
    { index: 4, expected: { cannon: 3 } },
    { index: 5, expected: { spider: 5, bat: 5, dragon: 2 } },
  ];
  for (const { index, expected } of expectedByLevel) {
    await page.evaluate(
      (levelIndex) => window.__ilsurE2E?.startAtLevel(levelIndex, true),
      index,
    );
    const counts = await page.evaluate(() => window.__ilsurE2E?.enemyCounts());
    for (const [kind, count] of Object.entries(expected)) {
      expect(counts?.[kind], `${kind} count in level ${index}`).toBe(count);
    }
  }

  const art = await page.evaluate(async () => {
    const urls = window.__ilsurE2E?.themedEnemyArtUrls();
    if (!urls) throw new Error("Themed enemy artwork URLs are unavailable");
    return Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const [response, image] = await Promise.all([
          fetch(url),
          (async () => {
            const loaded = new Image();
            loaded.src = url;
            await loaded.decode();
            return loaded;
          })(),
        ]);
        if (!response.ok) throw new Error(`${name} artwork did not load`);
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error(`Canvas unavailable for ${name}`);
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        return {
          name,
          width: image.naturalWidth,
          height: image.naturalHeight,
          bytes: (await response.arrayBuffer()).byteLength,
          transparentCorners: [
            data[3],
            data[(canvas.width - 1) * 4 + 3],
            data[canvas.width * (canvas.height - 1) * 4 + 3],
            data[(canvas.width * canvas.height - 1) * 4 + 3],
          ],
        };
      }),
    );
  });
  expect(art).toHaveLength(6);
  expect(art.reduce((total, image) => total + image.bytes, 0)).toBeLessThan(
    200 * 1024,
  );
  for (const image of art) {
    expect(image.width, `${image.name} width`).toBeLessThanOrEqual(400);
    expect(image.height, `${image.name} height`).toBeLessThanOrEqual(400);
    expect(image.bytes, `${image.name} mobile download size`).toBeLessThan(
      50 * 1024,
    );
    expect(
      image.transparentCorners,
      `${image.name} must have a transparent cutout background`,
    ).toEqual([0, 0, 0, 0]);
  }
});

test("dungeon rats fall into pits and golem slams drop three local stalactites", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок подземелья",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await seedVisualRandom(page);
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1));

  await page.evaluate(() => window.__ilsurE2E?.prepareRatPitFall());
  await page.clock.runFor(900);
  const afterRatFall = await page.evaluate(() =>
    window.__ilsurE2E?.dungeonCombatState(),
  );
  expect(
    afterRatFall?.enemies.find(({ kind }) => kind === "rat")?.visible,
  ).toBe(false);

  await page.evaluate(() => window.__ilsurE2E?.prepareGolemSlam());
  await page.clock.runFor(220);
  const airborneSlam = await page.evaluate(() =>
    window.__ilsurE2E?.dungeonCombatState(),
  );
  const airborneGolem = airborneSlam?.enemies.find(
    ({ kind }) => kind === "golem",
  );
  expect(airborneGolem?.specialAttackSeconds).toBeGreaterThan(0);
  expect(airborneSlam?.stalactites).toHaveLength(0);

  await page.clock.runFor(300);
  const slam = await page.evaluate(() =>
    window.__ilsurE2E?.dungeonCombatState(),
  );
  const golem = slam?.enemies.find(({ kind }) => kind === "golem");
  expect(golem?.specialAttackSeconds).toBe(0);
  expect(slam?.stalactites).toHaveLength(3);
  for (const stalactite of slam?.stalactites ?? []) {
    expect(stalactite.x).toBeGreaterThanOrEqual(slam!.cameraX + 16);
    expect(stalactite.x).toBeLessThan(slam!.cameraX + 960 - 16);
  }
  await page.evaluate(() =>
    window.__ilsurE2E?.stabilizeDungeonSlamScreenshot(),
  );
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-dungeon-golem-slam.png",
  );
  await page.locator("#scene").screenshot({
    path: testInfo.outputPath(
      `dungeon-golem-slam-${testInfo.project.name}.png`,
    ),
  });
});

test("@visual shows mushroom and flower after the first dungeon checkpoint", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await seedVisualRandom(page);
  await page.request.post("/login", {
    form: {
      nickname: "Игрок усилений Подземелья",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1, true, 4300));
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-dungeon-checkpoint-powerups.png",
  );
});

test("@visual shows the new themed enemies at their ground and ceiling anchors", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await seedVisualRandom(page);
  await page.request.post("/login", {
    form: {
      nickname: "Игрок новых врагов",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  for (const [levelIndex, cameraX, snapshot] of [
    [1, 1500, "third-game-new-rats.png"],
    [1, 4600, "third-game-new-golem.png"],
    [3, 1500, "third-game-new-snowball.png"],
    [4, 1500, "third-game-new-cannon.png"],
    [5, 1350, "third-game-new-spider.png"],
    [5, 2100, "third-game-new-bat.png"],
    [5, 2500, "third-game-new-dragon.png"],
  ] as const) {
    await page.evaluate(() => {
      let seed = 43;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.evaluate(
      ({ index, x }) => window.__ilsurE2E?.startAtLevel(index, true, x),
      { index: levelIndex, x: cameraX },
    );
    await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
    await expect.soft(page.locator("#scene")).toHaveScreenshot(snapshot);
  }
});

for (const [levelIndex, biome] of [
  "meadow",
  "dungeon",
  "water",
  "mountains",
  "sky",
  "boss",
].entries()) {
  test(`@visual keeps the ${biome} finish zone clear`, async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 540 });
    await page.request.post("/login", {
      form: {
        nickname: `Игрок финиша ${biome}`,
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    await page.goto("/ilsur-platformer/");
    await page.addStyleTag({
      content: "#campaign-overlay { display: none !important; }",
    });
    await page.evaluate(
      (index) => window.__ilsurE2E?.startAtLevel(index, true, 20_000),
      levelIndex,
    );
    await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
    await expect(page.locator("#scene")).toHaveScreenshot(
      `third-game-finish-zone-${biome}.png`,
    );
  });
}

for (const [levelIndex, levelName, theme, pitX] of [
  [0, "Луга", "meadow", 10100],
  [1, "Подземелье", "dungeon", 7550],
  [3, "Горы", "mountains", 5850],
  [5, "Логово босса", "boss", 10600],
] as const) {
  test(`crosses the separated ${levelName} boat route by jumping between boats`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.request.post("/login", {
      form: {
        nickname: "Проверка лодок",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    await page.goto("/ilsur-platformer/");
    // Only runFor should move the boats between key presses.
    await page.clock.pauseAt(
      new Date(await page.evaluate(() => Date.now() + 1000)),
    );
    await page.evaluate((selectedLevel) => {
      return window.__ilsurE2E?.startOnBoat(selectedLevel, 0);
    }, levelIndex);
    await page.clock.runFor(48);

    const state = page.locator("#game-state");
    const startingLives = Number(await state.getAttribute("data-lives"));
    const jumpTo = async (targetBoat: string) => {
      await page.keyboard.down("ArrowRight");
      await page.keyboard.down("Space");
      await page.clock.runFor(80);
      await page.keyboard.up("Space");
      try {
        const horizontalRun =
          targetBoat.endsWith("boat-3") && levelName === "Горы"
            ? 420
            : targetBoat.endsWith("boat-3")
              ? 600
              : 510;
        await page.clock.runFor(horizontalRun);
      } finally {
        await page.keyboard.up("ArrowRight");
      }
      let landed = false;
      for (let frame = 0; frame < 36; frame += 1) {
        await page.clock.runFor(50);
        if ((await state.getAttribute("data-on-boat-id")) === targetBoat) {
          landed = true;
          break;
        }
      }
      expect(landed, `${levelName}: landed on ${targetBoat}`).toBe(true);
    };

    await expect(state).toHaveAttribute(
      "data-on-boat-id",
      `${theme}-pit-${pitX}-boat-1`,
    );
    await jumpTo(`${theme}-pit-${pitX}-boat-2`);
    if (levelName === "Горы") {
      await page.evaluate((selectedLevel) => {
        return window.__ilsurE2E?.startOnBoat(selectedLevel, 1);
      }, levelIndex);
    }
    await jumpTo(`${theme}-pit-${pitX}-boat-3`);
    await expect(state).toHaveAttribute(
      "data-on-boat-id",
      `${theme}-pit-${pitX}-boat-3`,
    );
    expect(Number(await state.getAttribute("data-lives"))).toBe(startingLives);
    await expect(state).toHaveAttribute("data-status", "playing");
  });
}

for (const [viewportName, width, height] of [
  ["desktop", 1280, 720],
  ["landscape-phone", 844, 390],
] as const) {
  for (const [levelIndex, levelName, pitX] of [
    [0, "meadow", 10100],
    [1, "dungeon", 7550],
    [3, "mountains", 5850],
    [5, "boss", 10600],
  ] as const) {
    test(`@visual shows spaced ${levelName} boats on ${viewportName}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await seedVisualRandom(page);
      await page.request.post("/login", {
        form: {
          nickname: "Проверка лодок",
          password: "browser-test-password",
        },
      });
      await page.clock.install();
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/ilsur-platformer/");
      await page.addStyleTag({
        content: "#campaign-overlay { display: none !important; }",
      });
      await page.evaluate(
        ({ selectedLevel, cameraX }) =>
          window.__ilsurE2E?.startAtLevel(selectedLevel, true, cameraX, false),
        { selectedLevel: levelIndex, cameraX: pitX - 450 },
      );
      await expect(page.locator("#game-state")).toHaveAttribute(
        "data-status",
        "paused",
      );
      await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
      await expect(page.locator("#scene")).toHaveScreenshot(
        `third-game-${levelName}-pit-boats-${viewportName}.png`,
        { animations: "disabled" },
      );
    });
  }
}

test("@visual renders the winter range and grounded trees", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок зимы",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(3, true));
  await expect(page.locator("#level-name")).toHaveText("Горы");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-winter-range.png");
  await page.evaluate(() =>
    window.__ilsurE2E?.startAtLevel(3, true, 10800, false),
  );
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-snowmen-on-snow-platforms.png");
  await page.evaluate(() => window.__ilsurE2E?.showSnowmanSnowball());
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-snowman-snowball.png",
  );
});

for (const [viewportName, width, height] of [
  ["desktop", 1280, 720],
  ["landscape-phone", 844, 390],
] as const) {
  test(`@visual shows enlarged mountain snowmen on ${viewportName}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.request.post("/login", {
      form: {
        nickname: "Снеговики на горах",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/ilsur-platformer/");
    await page.addStyleTag({
      content: "#campaign-overlay { display: none !important; }",
    });
    await page.evaluate(() =>
      window.__ilsurE2E?.startAtLevel(3, true, 10800, false),
    );
    await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
    await expect(page.locator("#scene")).toHaveScreenshot(
      `third-game-snowmen-enlarged-${viewportName}.png`,
    );
  });
}

test("@visual shows a pipe flower finishing its defeat at the screen edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Поражение цветка",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(0, true));
  await page.evaluate(() => window.__ilsurE2E?.showPipeFlowerDefeatAtEdge());
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-pipe-flower-defeat-edge.png",
  );
});

test("@visual shows the meadow rainbow on desktop and landscape phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок радуги на лугу",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  const sunCenterPixel = async () =>
    page.locator("#scene").evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Игровой холст недоступен");
      const scale = Math.min(canvas.width / 960, canvas.height / 540);
      const offsetX = (canvas.width - 960 * scale) / 2;
      const offsetY = (canvas.height - 540 * scale) / 2;
      const pixelX = Math.round(offsetX + 888 * scale);
      const pixelY = Math.round(offsetY + 160 * scale);
      return Array.from(context.getImageData(pixelX, pixelY, 1, 1).data);
    });
  for (const cameraX of [0, 6520, 13040]) {
    await page.evaluate(
      (x) => window.__ilsurE2E?.startAtLevel(0, true, x, false),
      cameraX,
    );
    await expect
      .poll(async () => {
        const [red, green, blue] = await sunCenterPixel();
        return red! > 220 && green! > 170 && blue! < 95;
      })
      .toBe(true);
  }
  await page.evaluate(() =>
    window.__ilsurE2E?.startAtLevel(0, true, 6700, false),
  );
  await expect(page.locator("#level-name")).toHaveText("Луга");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-meadow-rainbow-desktop.png");

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-meadow-rainbow-landscape-phone.png",
  );
});

test("@visual shows the sky route above its pulsing clouds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок неба",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(4, true));
  await expect(page.locator("#level-name")).toHaveText("Небо");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-sky-route.png",
  );
});

test("@visual shows a sky flyer facing the hero", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок неба",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(4, true, 3200));
  await expect(page.locator("#level-name")).toHaveText("Небо");
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-sky-flyer-facing-left.png",
  );
});

for (const { index, name, snapshot } of [
  { index: 0, name: "Луга", snapshot: "third-game-bricks-meadow.png" },
  {
    index: 1,
    name: "Подземелье",
    snapshot: "third-game-bricks-dungeon.png",
  },
  { index: 2, name: "Вода", snapshot: "third-game-bricks-water.png" },
  { index: 4, name: "Небо", snapshot: "third-game-bricks-sky.png" },
  {
    index: 5,
    name: "Логово босса",
    snapshot: "third-game-bricks-boss.png",
  },
]) {
  test(`@visual shows matching ${name.toLowerCase()} brick designs`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 960, height: 540 });
    await page.request.post("/login", {
      form: {
        nickname: "Игрок кирпичей",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    await page.goto("/ilsur-platformer/");
    await page.addStyleTag({
      content: "#campaign-overlay { display: none !important; }",
    });
    await page.evaluate((levelIndex) => {
      return window.__ilsurE2E?.startAtLevel(levelIndex, true);
    }, index);
    await page.evaluate(() => {
      const state = document.querySelector<HTMLElement>("#game-state");
      if (state?.dataset.status === "playing")
        document.querySelector<HTMLButtonElement>("#pause")?.click();
    });
    await expect(page.locator("#level-name")).toHaveText(name);
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await expect(page.locator("#scene")).toHaveScreenshot(snapshot);
  });
}

test("@visual shows a sky checkpoint flag on solid ground", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок чекпоинта неба",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(async () => {
    await window.__ilsurE2E?.startAtLevel(4, true, 4955);
  });
  await expect(page.locator("#level-name")).toHaveText("Небо");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-sky-checkpoint.png",
  );
});

test("@visual shows the sky approach gap at a phone landscape size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок подхода к облачной арене",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.evaluate(() =>
    window.__ilsurE2E?.startAtLevel(4, true, 10600, false),
  );
  await expect(page.locator("#level-name")).toHaveText("Небо");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-sky-preboss-gap-phone-landscape.png",
  );
});

test("a dungeon single jump matches the normal jump height", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок потолка",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  const jumpHeight = async (levelIndex: number) => {
    await page.evaluate(
      (index) => window.__ilsurE2E?.startAtLevel(index),
      levelIndex,
    );
    const startY = Number(await state.getAttribute("data-player-y"));
    let highestPoint = startY;
    await page.keyboard.down("Space");
    for (let frame = 0; frame < 60; frame += 1) {
      await page.clock.runFor(1000 / 60);
      highestPoint = Math.min(
        highestPoint,
        Number(await state.getAttribute("data-player-y")),
      );
    }
    await page.keyboard.up("Space");
    return startY - highestPoint;
  };

  const normalJumpHeight = await jumpHeight(0);
  const dungeonJumpHeight = await jumpHeight(1);
  // Heights are read from integer canvas coordinates; allow one extra pixel
  // for WebKit's frame-step rounding.
  expect(Math.abs(dungeonJumpHeight - normalJumpHeight)).toBeLessThanOrEqual(4);
});

test("mountain landing slides only in the direction of a sideways jump", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: {
      nickname: "Игрок гор",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await page.evaluate(() =>
    window.__ilsurE2E?.startAtLevel(3, false, 0, false),
  );

  const jumpAndLand = async (direction?: "ArrowLeft" | "ArrowRight") => {
    if (direction) await page.keyboard.down(direction);
    await page.keyboard.down("Space");
    await page.clock.runFor(1000 / 60);
    await page.keyboard.up("Space");
    if (direction) await page.keyboard.up(direction);
    for (let frame = 0; frame < 100; frame += 1) {
      if ((await state.getAttribute("data-grounded")) === "true") break;
      await page.clock.runFor(1000 / 60);
    }
    await expect(state).toHaveAttribute("data-grounded", "true");
    return Number(await state.getAttribute("data-player-velocity-x"));
  };

  expect(await jumpAndLand()).toBe(0);
  const rightSlide = await jumpAndLand("ArrowRight");
  expect(rightSlide).toBeGreaterThan(0);
  expect(rightSlide).toBeLessThanOrEqual(120);
  const leftSlide = await jumpAndLand("ArrowLeft");
  expect(leftSlide).toBeLessThan(0);
  expect(leftSlide).toBeGreaterThanOrEqual(-120);
});

test("renders every themed boss sprite at its checkpoint", async ({ page }) => {
  // Allow each of the 22 frames its normal comparison deadline when artwork changes.
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 960, height: 540 });
  await seedVisualRandom(page);
  await page.request.post("/login", {
    form: {
      nickname: "Игрок боссов",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ilsur-platformer/");
  const trimmedBossArt = await page.evaluate(async () => {
    const urls = window.__ilsurE2E?.bossArtUrls();
    if (!urls) throw new Error("Boss artwork URLs are unavailable");
    return Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not inspect boss art alpha");
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        let left = canvas.width;
        let top = canvas.height;
        let right = -1;
        let bottom = -1;
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            if (data[(y * canvas.width + x) * 4 + 3]! <= 1) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
          }
        }
        return {
          name,
          width: canvas.width,
          height: canvas.height,
          left,
          top,
          right,
          bottom,
        };
      }),
    );
  });
  const alphaBounds = await Promise.all(trimmedBossArt);
  for (const image of alphaBounds) {
    expect(
      image,
      `${image.name} must be tightly cropped with a transparent safety edge`,
    ).toMatchObject({
      left: 2,
      top: 2,
      right: image.width - 3,
      bottom: image.height - 3,
    });
  }
  const state = page.locator("#game-state");
  const screenshotFailures: string[] = [];
  const captureBossScreenshot = async (name: string) => {
    try {
      await expect(page.locator("#scene")).toHaveScreenshot(name);
    } catch {
      screenshotFailures.push(name);
    }
  };
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  const bosses = ["meadow", "dungeon", "water", "mountains", "sky", "final"];
  for (const [index, bossType] of bosses.entries()) {
    await page.evaluate(
      (levelIndex) =>
        window.__ilsurE2E?.startAtBossCheckpoint(levelIndex, true),
      index,
    );
    await page.evaluate(() => window.__ilsurE2E?.showCompletedBossTaunt());
    await page.clock.runFor(16);
    await expect(state).toHaveAttribute("data-status", "paused");
    // Keep timed attack poses steady across browser scheduling differences.
    await page.clock.pauseAt(
      new Date((await page.evaluate(() => Date.now())) + 1000),
    );
    await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
    await expect(state).toHaveAttribute("data-boss-type", bossType);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const output = document.querySelector("#game-state");
          if (!(output instanceof HTMLElement)) return Number.NaN;
          return Number(output.dataset.bossX) - Number(output.dataset.cameraX);
        }),
      )
      .toBe(960 - 112 - 24);
    await expect(state).toHaveAttribute(
      "data-boss-health",
      index === 5 ? "9" : "6",
    );
    await expect
      .poll(() => page.evaluate(() => window.__ilsurE2E?.bossArenaContents()))
      .toEqual({
        visibleBricks: 0,
        visiblePipes: 0,
        visibleOtherEnemies: 0,
        visibleFlowers: bossType === "final" ? 2 : 1,
        visibleMushrooms: bossType === "final" ? 0 : 1,
      });
    if (bossType !== "sky")
      await captureBossScreenshot(`third-game-boss-${bossType}.png`);
    const screenshotBossPose = async (
      pose: "attack" | "dive" | "fire" | "hurt" | "defeated",
      poseName = pose,
    ) => {
      await page.evaluate(
        ({ index, nextPose }) =>
          window.__ilsurE2E?.showBossPose(index, nextPose),
        { index, nextPose: pose },
      );
      await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
      await expect
        .poll(() => page.evaluate(() => window.__ilsurE2E?.bossArenaContents()))
        .toEqual({
          visibleBricks: 0,
          visiblePipes: 0,
          visibleOtherEnemies: 0,
          visibleFlowers: bossType === "final" ? 2 : 1,
          visibleMushrooms: bossType === "final" ? 0 : 1,
        });
      if (bossType !== "sky")
        await captureBossScreenshot(
          `third-game-boss-${bossType}-${poseName}.png`,
        );
    };
    await screenshotBossPose("attack");
    if (bossType === "dungeon") await screenshotBossPose("dive");
    if (bossType === "final") await screenshotBossPose("fire");
    await screenshotBossPose("hurt");
    await screenshotBossPose("defeated");
  }
  expect(
    screenshotFailures,
    "Review every boss screenshot failure before updating the Linux baselines",
  ).toEqual([]);
});

test("spawns every boss at the right side of its arena", async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: "Игрок правого края",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  for (const [levelIndex, bossType] of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "sky",
    "final",
  ].entries()) {
    await page.evaluate(
      (index) => window.__ilsurE2E?.startAtBossCheckpoint(index, true),
      levelIndex,
    );
    await expect(state).toHaveAttribute("data-boss-type", bossType);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const output = document.querySelector("#game-state");
          if (!(output instanceof HTMLElement)) return Number.NaN;
          return Number(output.dataset.bossX) - Number(output.dataset.cameraX);
        }),
      )
      .toBe(960 - 112 - 24);
  }
});

test("types the final boss taunt and keeps its fight free of helpers", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: {
      nickname: "Проверка финального босса",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await page.evaluate(() => window.__ilsurE2E!.startAtBossCheckpoint(5, true));
  const enemyCounts = await page.evaluate(() =>
    window.__ilsurE2E!.enemyCounts(),
  );
  expect(enemyCounts.boss).toBe(1);
  expect(
    Object.keys(enemyCounts).some((kind) => /minion|helper/.test(kind)),
  ).toBe(false);

  await expect(state).toHaveAttribute("data-status", "paused");
  await page.locator("#resume").click();
  await expect(state).toHaveAttribute("data-status", "playing");
  await page.clock.runFor(180);
  const partialTaunt = await state.getAttribute("data-boss-intro-visible-text");
  expect(partialTaunt?.length).toBeGreaterThan(0);
  expect(partialTaunt?.length).toBeLessThan(
    "Ильсур, я прикончу твой выход!".length,
  );
  await page.clock.runFor(1000);
  await expect(state).toHaveAttribute(
    "data-boss-intro-visible-text",
    "Ильсур, я прикончу твой выход!",
  );
});

test("renders a changing rest animation for every boss", async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: "Проверка отдыха боссов",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const canvas = page.locator("#scene");

  for (let levelIndex = 0; levelIndex < 6; levelIndex += 1) {
    await page.evaluate(
      (index) => window.__ilsurE2E?.startAtBossCheckpoint(index, true),
      levelIndex,
    );
    const regularPose = await canvas.screenshot();
    await page.evaluate(
      (index) => window.__ilsurE2E?.showBossPose(index, "rest"),
      levelIndex,
    );
    const firstRestFrame = await canvas.screenshot();
    await page.evaluate(
      (index) => window.__ilsurE2E?.showBossPose(index, "rest"),
      levelIndex,
    );
    const secondRestFrame = await canvas.screenshot();

    expect(firstRestFrame.equals(regularPose)).toBe(false);
    expect(secondRestFrame.equals(firstRestFrame)).toBe(false);
  }
});

test("lets the hero reach the left edge in every boss arena", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок арен боссов",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  for (const [levelIndex, bossType] of [
    "meadow",
    "dungeon",
    "water",
    "mountains",
    "sky",
    "final",
  ].entries()) {
    await page.evaluate(
      (index) => window.__ilsurE2E?.startAtBossCheckpoint(index),
      levelIndex,
    );
    await expect(state).toHaveAttribute("data-boss-type", bossType);
    const lockedCamera = await state.getAttribute("data-camera-x");
    expect(lockedCamera).not.toBe("");
    await page.keyboard.down("ArrowLeft");
    await page.clock.runFor(1800);
    await page.keyboard.up("ArrowLeft");

    await expect(state).toHaveAttribute("data-camera-x", lockedCamera!);
    const playerX = Number(await state.getAttribute("data-player-x"));
    expect(playerX - Number(lockedCamera)).toBeLessThanOrEqual(150);
  }
});

test("@visual shows the continuous cloud under the sky boss", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок облачной арены",
      password: "browser-test-password",
    },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  const state = page.locator("#game-state");
  const screenshotFailures: string[] = [];
  const captureSkyBossScreenshot = async (name: string) => {
    try {
      await expect(page.locator("#scene")).toHaveScreenshot(name);
    } catch {
      screenshotFailures.push(name);
    }
  };
  await page.evaluate(() => window.__ilsurE2E?.startAtBossCheckpoint(4, true));
  await page.evaluate(() => window.__ilsurE2E?.showCompletedBossTaunt());
  await expect(state).toHaveAttribute("data-boss-type", "sky");
  await captureSkyBossScreenshot("third-game-boss-sky.png");
  const screenshotBossPose = async (pose: "attack" | "hurt" | "defeated") => {
    await page.evaluate((nextPose) => {
      window.__ilsurE2E?.showBossPose(4, nextPose);
    }, pose);
    await captureSkyBossScreenshot(`third-game-boss-sky-${pose}.png`);
  };
  await screenshotBossPose("attack");
  await screenshotBossPose("hurt");
  await screenshotBossPose("defeated");
  expect(screenshotFailures).toEqual([]);
});

test("pause and resume stop and restart the level timer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок паузы",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  const pause = page.getByRole("button", { name: "Пауза" });
  await expect(pause).toBeVisible();
  await page.waitForTimeout(1100);
  await pause.click();
  await expect(state).toHaveAttribute("data-status", "paused");
  const pausedTime = await state.getAttribute("data-time");
  await page.waitForTimeout(1200);
  await expect(state).toHaveAttribute("data-time", pausedTime!);
  await page.getByRole("button", { name: "Вернуться на подиум" }).click();
  await expect(state).toHaveAttribute("data-status", "playing");
  await page.waitForTimeout(1200);
  await expect
    .poll(async () => Number(await state.getAttribute("data-time")))
    .toBeLessThan(Number(pausedTime));
});

test("the resume button responds to a phone tap", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL as string,
    viewport: { width: 844, height: 390 },
    isMobile: false,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок с телефона",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await page.getByRole("button", { name: "Пауза" }).click();
  const resume = page.getByRole("button", { name: "Вернуться на подиум" });
  const bounds = await resume.boundingBox();
  expect(bounds).not.toBeNull();
  await page.touchscreen.tap(
    bounds!.x + bounds!.width / 2,
    bounds!.y + bounds!.height / 2,
  );
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "playing",
  );
  await context.close();
});

test("the pause menu returns to the game catalog", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок каталога",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await page.getByRole("button", { name: "Пауза" }).click();

  await expect(
    page.getByRole("heading", { name: "Антракт, звезда! ✨" }),
  ).toBeVisible();
  await page.clock.pauseAt(
    new Date(await page.evaluate(() => Date.now() + 1000)),
  );
  await expect(page).toHaveScreenshot("third-game-pause-1280x720.png");
  await page.getByRole("link", { name: "В каталог" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".game-card")).toHaveCount(5);
});

test("jellyfish bubbles disappear at the water surface", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок пузырей у поверхности",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    pagesWithGameClock.add(page);
    await page.goto("/ilsur-platformer/");
    const state = page.locator("#game-state");
    await page.evaluate(() => window.__ilsurE2E?.startAtLevel(2, true));
    await page.evaluate(() =>
      window.__ilsurE2E?.showJellyfishBubbleAtSurface(),
    );

    await expect(state).toHaveAttribute("data-enemy-projectile-count", "1");
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return state.getAttribute("data-enemy-projectile-count");
      })
      .toBe("0");
  } finally {
    await context.close();
  }
});

test("activates checkpoints, enters the water chapter, and swims with touch", async ({
  browser,
}) => {
  test.setTimeout(360_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      let seed = 43;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.request.post("/login", {
      form: {
        nickname: "Игрок кампании",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    // Advance the moving boats only by the route's explicit clock steps.
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    pagesWithGameClock.add(page);
    await page.goto("/ilsur-platformer/");
    const state = page.locator("#game-state");
    const timeBonus = page.locator("#time-bonus");
    await driveRouteUntil(
      page,
      state,
      async () => (await state.getAttribute("data-checkpoint")) === "3",
    );
    await expect(state).toHaveAttribute("data-checkpoint", "3");
    await page.clock.resume();
    await page.evaluate(() =>
      window.__ilsurE2E?.startAtLevel(0, false, 12_600, false),
    );
    const flagEndingSnapshot: {
      current: { bonus: number; hidden: boolean; label: string } | null;
    } = { current: null };
    await driveRouteUntil(page, state, async () => {
      flagEndingSnapshot.current = await page.evaluate(() => {
        const gameState = document.querySelector<HTMLElement>("#game-state");
        if (gameState?.dataset.ending !== "flag") return null;
        const label = document.querySelector<HTMLElement>("#time-bonus");
        return {
          bonus: Number(gameState.dataset.flagBonus),
          hidden: label?.hidden ?? true,
          label: label?.textContent ?? "",
        };
      });
      return flagEndingSnapshot.current !== null;
    });
    expect(flagEndingSnapshot.current?.hidden).toBe(false);
    expect(flagEndingSnapshot.current?.label).toMatch(/Флаг: \+\d+ очков/);
    expect(flagEndingSnapshot.current?.bonus ?? 0).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Пауза" }).click();
    await page.getByRole("button", { name: "Вернуться на подиум" }).click();
    await driveRouteUntil(
      page,
      state,
      async () =>
        (await state.getAttribute("data-time-bonus-active")) === "true",
    );
    await expect(timeBonus).toBeVisible();
    await expect(state).toHaveAttribute("data-ending", "timeBonus");
    await expect(timeBonus).toHaveText("−1 секунда → +10 очков");
    await page.getByRole("button", { name: "Пауза" }).click();
    const hidePausedOverlay = await page.addStyleTag({
      content: "#campaign-overlay { display: none !important; }",
    });
    await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
    await expect.soft(page).toHaveScreenshot("third-game-castle-entry.png", {
      clip: { x: 975, y: 320, width: 270, height: 285 },
      maxDiffPixels: 60,
    });
    await hidePausedOverlay.evaluate((element) =>
      (element as HTMLElement).remove(),
    );
    await page.getByRole("button", { name: "Вернуться на подиум" }).click();
    const freezeTimeBonusPulse = await page.addStyleTag({
      content:
        "#time-bonus { animation: none !important; background-color: #321744 !important; }",
    });
    await expect
      .soft(timeBonus)
      .toHaveScreenshot("third-game-time-bonus-label.png", {
        maxDiffPixels: 10,
      });
    await freezeTimeBonusPulse.evaluate((element) =>
      (element as HTMLElement).remove(),
    );
    const scoreBeforeBonusTick = Number(await state.getAttribute("data-score"));
    const secondsBeforeBonusTick = Number(
      await state.getAttribute("data-time"),
    );
    await page.clock.runFor(1000);
    await expect
      .poll(async () => Number(await state.getAttribute("data-score")))
      .toBeGreaterThan(scoreBeforeBonusTick);
    await expect
      .poll(async () => Number(await state.getAttribute("data-time")))
      .toBeLessThan(secondsBeforeBonusTick);

    await page.evaluate(() => window.__ilsurE2E?.startAtLevel(1, true));
    await expect(state).toHaveAttribute("data-level", "2");
    await expect(page.locator("#level-time")).toHaveText("07:00");
    await expect(page.locator("#lives")).toHaveText(/^[3-6]$/);
    await expect(state).toHaveAttribute("data-checkpoint", "0");
    await expect(page.locator("#level-name")).toHaveText("Подземелье");
    await page.evaluate(() => window.__ilsurE2E?.startAtBossCheckpoint(1));
    await expect(state).toHaveAttribute("data-boss-type", "dungeon");
    await expect(state).toHaveAttribute("data-boss-health", "6");
    // Start the next chapter directly so the remaining assertions stay
    // focused on underwater controls.
    await page.evaluate(() => window.__ilsurE2E?.startAtLevel(2));
    await expect(state).toHaveAttribute("data-level", "3");
    await expect(page.locator("#level-name")).toHaveText("Вода");
    await expect(page.locator("#level-time")).toHaveText(/06:5\d/);
    await expect(state).toHaveAttribute("data-underwater", "true");
    await expect(state).toHaveAttribute("data-moving-platform-count", "0");
    await expect(state).toHaveAttribute("data-solid-obstacle-count", "7");
    await expect(state).toHaveAttribute("data-firebar-count", "6");
    await expect(state).toHaveAttribute(
      "data-enemy-kinds",
      /^(fish|jellyfish|pipe-flower|boss)(,(fish|jellyfish|pipe-flower|boss))*$/,
    );
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return Number(await state.getAttribute("data-player-velocity-x"));
      })
      .toBe(0);
    await page.getByRole("button", { name: "Пауза" }).click();
    await page.addStyleTag({
      content: "#campaign-overlay, .game-hud { display: none !important; }",
    });
    await expect
      .soft(page.locator("#scene"))
      .toHaveScreenshot("third-game-water-scene.png", {
        maxDiffPixelRatio: 0.035,
      });
    await expect.soft(page).toHaveScreenshot("third-game-water-1280x720.png", {
      clip: { x: 320, y: 365, width: 280, height: 80 },
    });
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.soft(page).toHaveScreenshot("third-game-water-844x390.png", {
      clip: { x: 210, y: 175, width: 180, height: 55 },
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page).toHaveScreenshot("third-game-water-390x844.png");
    await page.setViewportSize({ width: 844, height: 390 });
    await page.keyboard.press("Escape");

    await page.evaluate(() => {
      document
        .querySelectorAll<HTMLButtonElement>("[data-action]")
        .forEach((button) => {
          button.setPointerCapture = () => {};
        });
    });
    const jump = page.getByRole("button", { name: "Прыжок" });
    const touch = (pointerId: number) => ({
      pointerId,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return state.getAttribute("data-grounded");
      })
      .toBe("true");
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return Number(await state.getAttribute("data-player-y"));
      })
      .toBeGreaterThan(195);
    const yBeforeStroke = Number(await state.getAttribute("data-player-y"));
    await jump.dispatchEvent("pointerdown", touch(10));
    await expect(jump).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(async () =>
        page.clock
          .runFor(16)
          .then(() => state.getAttribute("data-player-y"))
          .then(Number),
      )
      .toBeLessThan(yBeforeStroke);
    await jump.dispatchEvent("pointerup", touch(10));
    await expect(jump).toHaveAttribute("aria-pressed", "false");
  } finally {
    await context.close();
  }
});

test("landscape touch controls perform both jumps in a jump sequence", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок прыжка через яму",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    await page.evaluate(() => {
      document
        .querySelectorAll<HTMLButtonElement>("[data-action]")
        .forEach((button) => {
          button.setPointerCapture = () => {};
        });
    });
    const state = page.locator("#game-state");
    const jump = page.getByRole("button", { name: "Прыжок" });
    const touch = (pointerId: number) => ({
      pointerId,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    await jump.dispatchEvent("pointerdown", touch(3));
    await expect(state).toHaveAttribute("data-jumps-used", "1");
    await expect(state).toHaveAttribute("data-grounded", "false");
    await jump.dispatchEvent("pointerup", touch(3));
    await page.waitForTimeout(100);
    await jump.dispatchEvent("pointerdown", touch(4));
    await expect(state).toHaveAttribute("data-jumps-used", "2");
    await expect(state).toHaveAttribute("data-grounded", "false");
    await jump.dispatchEvent("pointerup", touch(4));
    await page.waitForTimeout(800);
    await expect(state).toHaveAttribute("data-grounded", "true");
    await expect(state).toHaveAttribute("data-lives", "3");
    await expect(state).toHaveAttribute("data-grounded", "true");
  } finally {
    await context.close();
  }
});

test("a growth pickup enlarges the player without awarding score", async ({
  page,
}) => {
  test.setTimeout(35_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок кирпичей",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          performance
            .getEntriesByType("resource")
            .filter((entry) => /\/banana-[^/]+\.webp$/.test(entry.name)).length,
      ),
    )
    .toBe(1);
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-player-size")) === "large",
  );
  await expect(page.getByRole("button", { name: "Стрелять" })).toBeEnabled();
  expect(Number(await state.getAttribute("data-player-x"))).toBeLessThanOrEqual(
    500,
  );
  await expect(state).toHaveAttribute("data-score", "0");
  expect(Number(await state.getAttribute("data-coin-pickups"))).toBeGreaterThan(
    0,
  );
});

test("the retry button starts a fresh run after three pit falls", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await seedVisualRandom(page);
  await page.request.post("/login", {
    form: {
      nickname: "Игрок новой попытки",
      password: "browser-test-password",
    },
  });
  let failedSave = false;
  const resultKeys: string[] = [];
  await page.route("**/api/games/ilsur-platformer/rounds/*", async (route) => {
    const body = route.request().postDataJSON();
    if (body.elapsedMs === undefined) return route.continue();
    resultKeys.push(route.request().url().split("/").at(-1)!);
    if (!failedSave) {
      failedSave = true;
      return route.fulfill({ status: 503, body: "offline" });
    }
    return route.continue();
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await page.evaluate(() => window.__ilsurE2E?.clearEnemies());
  const pitX = Number(await state.getAttribute("data-next-pit-x"));
  expect(Number.isFinite(pitX)).toBe(true);
  for (let fall = 0; fall < 3; fall += 1) {
    const livesBeforeFall = Number(await state.getAttribute("data-lives"));
    await page.evaluate(
      (x) => window.__ilsurE2E?.setPlayerPosition(x),
      pitX - 40,
    );
    await page.keyboard.down("ArrowRight");
    for (let frame = 0; frame < 80; frame += 1) {
      await page.clock.runFor(50);
      if (
        (await state.getAttribute("data-status")) === "game-over" ||
        Number(await state.getAttribute("data-lives")) < livesBeforeFall
      ) {
        break;
      }
    }
    await page.keyboard.up("ArrowRight");
    await expect(state).not.toHaveAttribute(
      "data-lives",
      String(livesBeforeFall),
    );
  }
  await expect(state).toHaveAttribute("data-status", "game-over");

  await expect(page.getByRole("status")).toHaveText(
    "Результат не подтверждён. Повтори сохранение.",
  );
  await expect(
    page.getByRole("button", { name: "Повторить сохранение" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Повторить сохранение" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Общий результат серии сохранён",
  );
  expect(resultKeys).toHaveLength(2);
  expect(resultKeys[0]).toBe(resultKeys[1]);

  await page.getByRole("button", { name: "Ещё попытка!" }).click();

  await expect(state).toHaveAttribute("data-status", "playing");
  await expect(state).toHaveAttribute("data-lives", "3");
  await expect(state).toHaveAttribute("data-time", /^4\d\d$/);
  await expect(state).toHaveAttribute("data-player-size", "small");
});

test("mobile portrait asks the player to rotate the phone", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок вертикального экрана",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    await expect(page.locator(".game-loading")).toBeHidden();
    await expect(page.getByRole("status")).toHaveText(
      "Поверните телефон горизонтально",
    );
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-grounded",
      "true",
    );
    await expect.soft(page).toHaveScreenshot("third-game-mobile-portrait.png");
    await expect(
      page.getByRole("navigation", { name: "Управление игрой" }),
    ).toBeHidden();
    await expect(page.locator(".scene")).toBeHidden();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.getByRole("status")).toBeHidden();
    await expect(page.getByRole("button", { name: "Влево" })).toBeVisible();
    const scene = await page.locator(".scene").boundingBox();
    const controls = await page
      .getByRole("navigation", { name: "Управление игрой" })
      .boundingBox();
    const leftControls = await page
      .locator(".control-cluster--movement")
      .boundingBox();
    const jump = await page
      .getByRole("button", { name: "Прыжок" })
      .boundingBox();
    const left = await page
      .getByRole("button", { name: "Влево" })
      .boundingBox();
    const crouchButton = page.getByRole("button", { name: "Присесть" });
    const crouch = await crouchButton.boundingBox();
    expect(scene).not.toBeNull();
    expect(controls).not.toBeNull();
    expect(leftControls).not.toBeNull();
    expect(left).not.toBeNull();
    expect(crouch).not.toBeNull();
    expect(jump).not.toBeNull();
    expect(scene!.y + scene!.height).toBeLessThanOrEqual(controls!.y);
    expect(crouch!.width).toBe(left!.width);
    await expect(crouchButton).toHaveText("▼");
    await expect(page.getByRole("button", { name: "Стрелять" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Стрелять" })).toHaveText(
      "■",
    );
    await expect(page.getByRole("button", { name: "Прыжок" })).toHaveText("✕");
    expect(leftControls!.x).toBeLessThan(100);
    expect(jump!.x + jump!.width).toBeGreaterThan(744);
    await page.getByRole("button", { name: "Пауза" }).click();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await expect(page).toHaveScreenshot("third-game-mobile-landscape.png");
  } finally {
    await context.close();
  }
});

test("@visual anchors the pixel hero to the ground on a phone", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок мобильной сцены",
        password: "browser-test-password",
      },
    });
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.goto("/ilsur-platformer/");
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-scene-artwork-loaded",
      "true",
    );
    await page.getByRole("button", { name: "Пауза" }).click();
    const state = page.locator("#game-state");
    await expect(state).toHaveAttribute("data-status", "paused");
    const responsiveFit = await page.locator("#scene").evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const scene = canvas.parentElement!.getBoundingClientRect();
      const scale = Math.max(
        scene.width / canvas.width,
        scene.height / canvas.height,
      );
      const visibleHeight = scene.height / scale;
      const cropTop =
        ((canvas.height - visibleHeight) *
          Number.parseFloat(
            getComputedStyle(canvas).objectPosition.split(" ")[1]!,
          )) /
        100;
      const { dataset } = document.querySelector<HTMLElement>("#game-state")!;
      const playerBottom =
        Number(dataset.playerY) +
        Number(dataset.playerHeight) -
        Number(dataset.cameraY);
      const playerBottomOnScreen = (playerBottom - cropTop) * scale;
      return {
        fit: getComputedStyle(canvas).objectFit,
        cameraY: Number(dataset.cameraY),
        bottomGap: scene.height - playerBottomOnScreen,
      };
    });
    expect(responsiveFit.fit).toBe("cover");
    expect(responsiveFit.cameraY).toBeGreaterThan(0);
    expect(responsiveFit.bottomGap).toBeCloseTo(30, 0);
    await page.waitForFunction(() => {
      const resourceNames = performance
        .getEntriesByType("resource")
        .map(({ name }) => name);
      return ["player-atlas-", "enemy-atlas-", "item-atlas-"].every((prefix) =>
        resourceNames.some((name) => name.includes(prefix)),
      );
    });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    await expect(state).toHaveAttribute("data-grounded", "true");
    const groundContact = await page.locator("#scene").evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const gameState = document.querySelector<HTMLElement>("#game-state")!;
      const { dataset } = gameState;
      const bottom = Math.floor(
        Number(dataset.playerY) +
          Number(dataset.playerHeight) -
          Number(dataset.cameraY) -
          1,
      );
      const countNonSkyPixels = (x: number) => {
        const left = Math.max(0, Math.floor(x));
        const width = Math.min(90, canvas.width - left);
        const pixels = canvas
          .getContext("2d")!
          .getImageData(left, bottom, width, 1).data;
        let count = 0;
        for (let index = 0; index < pixels.length; index += 4) {
          if (
            pixels[index] !== 121 ||
            pixels[index + 1] !== 198 ||
            pixels[index + 2] !== 230
          ) {
            count += 1;
          }
        }
        return count;
      };
      return {
        playerPixels: countNonSkyPixels(
          Number(dataset.playerX) - Number(dataset.cameraX) - 24,
        ),
        enemyPixels: countNonSkyPixels(
          Number(dataset.nextEnemyX) - Number(dataset.cameraX) - 20,
        ),
        scaleX: canvas.getBoundingClientRect().width / canvas.width,
        scaleY: canvas.getBoundingClientRect().height / canvas.height,
      };
    });
    expect(groundContact.playerPixels).toBeGreaterThan(0);
    expect(groundContact.enemyPixels).toBeGreaterThan(0);
    await page.locator("#campaign-overlay").evaluate((element) => {
      element.remove();
    });
    await page.locator(".game-hud").evaluate((element) => {
      element.remove();
    });
    await page.locator("#scene").evaluate((element) => {
      const source = element as HTMLCanvasElement;
      const crop = document.createElement("canvas");
      crop.id = "scene-pickups-crop";
      crop.width = 360;
      crop.height = 100;
      crop.style.cssText =
        "position:fixed;inset:auto;left:0;top:0;width:360px;height:100px;z-index:99;image-rendering:pixelated";
      const context = crop.getContext("2d")!;
      context.imageSmoothingEnabled = false;
      context.drawImage(source, 360, 360, 360, 100, 0, 0, 360, 100);
      document.body.append(crop);
    });
    await expect
      .soft(page.locator("#scene-pickups-crop"))
      .toHaveScreenshot("third-game-mobile-pickups-landscape.png");
    await page.locator("#scene").evaluate(
      (element, scale) => {
        const source = element as HTMLCanvasElement;
        const crop = document.createElement("canvas");
        crop.id = "scene-player-crop";
        const cropSource = { x: 30, y: 330, width: 160, height: 140 };
        crop.width = Math.round(cropSource.width * scale.x);
        crop.height = Math.round(cropSource.height * scale.y);
        const cropContext = crop.getContext("2d")!;
        cropContext.imageSmoothingEnabled = false;
        cropContext.drawImage(
          source,
          cropSource.x,
          cropSource.y,
          cropSource.width,
          cropSource.height,
          0,
          0,
          crop.width,
          crop.height,
        );
        crop.style.cssText = `position:fixed;left:0;top:0;z-index:99;image-rendering:pixelated;width:${crop.width}px;height:${crop.height}px`;
        document.body.append(crop);
      },
      {
        x: groundContact.scaleX,
        y: groundContact.scaleY,
      },
    );
    await expect(page.locator("#scene-player-crop")).toHaveScreenshot(
      "third-game-mobile-landscape-readable.png",
      { maxDiffPixels: 4 },
    );
  } finally {
    await context.close();
  }
});

test("pipe flowers emerge and hide on a deterministic cycle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок цветка из трубы",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await expect(state).toHaveAttribute("data-next-pipe-flower-x", /^[0-9]+$/);

  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return state.getAttribute("data-next-pipe-flower-visible");
    })
    .toBe("false");
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return state.getAttribute("data-next-pipe-flower-visible");
    })
    .toBe("true");

  for (let frame = 0; frame < 55; frame += 1) await page.clock.runFor(50);
  await expect(state).toHaveAttribute("data-next-pipe-flower-visible", "false");
  for (let frame = 0; frame < 35; frame += 1) await page.clock.runFor(50);
  await expect(state).toHaveAttribute("data-next-pipe-flower-visible", "true");
});

test("@visual shows the mole emerging from underground", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок крота",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await page.evaluate(() => window.__ilsurE2E?.startAtLevel(0, true, 0, false));
  await page.clock.runFor(16);
  await page.addStyleTag({
    content: "#campaign-overlay { display: none !important; }",
  });
  await page.clock.pauseAt(
    new Date(await page.evaluate(() => Date.now() + 1000)),
  );
  await page.evaluate(() => window.__ilsurE2E?.freezeSceneAnimations());
  await page.evaluate(() => window.__ilsurE2E?.showBurrowerEmergence(1));
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-burrower-emerging.png",
  );
});

test("lands the mobile hero directly on visible brick surfaces", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок на кирпичах",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-scene-artwork-loaded",
    "true",
  );
  const state = page.locator("#game-state");
  await expect(state).toHaveAttribute("data-grounded", "true");

  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("Space");
  await expect(page.getByRole("button", { name: "Вправо" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Прыжок" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.clock.runFor(100);
  await page.keyboard.up("Space");
  await page.clock.runFor(50);
  await page.keyboard.down("Space");
  await page.clock.runFor(500);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Space");
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return state.getAttribute("data-grounded");
    })
    .toBe("true");
  await expect
    .poll(async () => {
      const { playerY, playerHeight } = await state.evaluate((element) => {
        const { dataset } = element as HTMLElement;
        return {
          playerY: Number(dataset.playerY),
          playerHeight: Number(dataset.playerHeight),
        };
      });
      return playerY + playerHeight;
    })
    .toBe(314);

  const contactRows = await page.locator("#scene").evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const { dataset } = document.querySelector<HTMLElement>("#game-state")!;
    const contactLeft = Math.floor(
      Number(dataset.playerX) - Number(dataset.cameraX) - 8,
    );
    const surfaceY =
      Number(dataset.playerY) +
      Number(dataset.playerHeight) -
      Number(dataset.cameraY);
    const countVisiblePixels = (y: number) => {
      const pixels = canvas
        .getContext("2d")!
        .getImageData(contactLeft, y, 58, 1).data;
      let count = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (
          pixels[index] !== 121 ||
          pixels[index + 1] !== 198 ||
          pixels[index + 2] !== 230
        ) {
          count += 1;
        }
      }
      return count;
    };
    return {
      hero: countVisiblePixels(Math.floor(surfaceY) - 1),
      brick: countVisiblePixels(Math.floor(surfaceY)),
      // Check the outline across both shoes, including subpixel shifts.
      sole: Array.from(
        canvas
          .getContext("2d")!
          .getImageData(contactLeft + 8, Math.floor(surfaceY) - 1, 42, 1).data,
      ),
    };
  });
  expect(contactRows.hero).toBeGreaterThan(0);
  expect(contactRows.brick).toBeGreaterThan(0);
  const darkSolePixels = contactRows.sole.filter(
    (_, i, row) =>
      i % 4 === 0 && row[i]! < 80 && row[i + 1]! < 80 && row[i + 2]! < 80,
  );
  expect(darkSolePixels.length).toBeGreaterThanOrEqual(2);
});

test("down on the unmarked secret pipe opens its coin room and returns in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок тайной трубы",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await expect
    .poll(async () => {
      const value = await state.getAttribute("data-next-obstacle-x");
      return value && Number(value) > 0 ? value : null;
    })
    .not.toBeNull();
  const pipeX = Number(await state.getAttribute("data-next-obstacle-x"));
  await driveRouteUntil(
    page,
    state,
    async () =>
      Number(await state.getAttribute("data-player-x")) >= pipeX - 132 &&
      (await state.getAttribute("data-grounded")) === "true",
    undefined,
    pipeX,
  );

  await page.keyboard.up("Space");
  await page.clock.runFor(50);
  const approachX = Number(await state.getAttribute("data-player-x"));
  const targetPipeWidth = Number(
    await state.getAttribute("data-next-obstacle-width"),
  );
  const targetPipeX = pipeX + (targetPipeWidth - 42) / 2;
  await page.keyboard.down("Space");
  if (approachX < targetPipeX) await page.keyboard.down("ArrowRight");
  await page.clock.runFor(
    Math.max(50, Math.round(((targetPipeX - approachX) / 260) * 1000)),
  );
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Space");
  let standingOnPipe = false;
  let lastLandingState = "not sampled";
  for (let frame = 0; frame < 100; frame += 1) {
    await page.clock.runFor(50);
    const [playerX, playerY, size, grounded] = await Promise.all([
      state.getAttribute("data-player-x").then(Number),
      state.getAttribute("data-player-y").then(Number),
      state.getAttribute("data-player-size"),
      state.getAttribute("data-grounded"),
    ]);
    const playerHeight = size === "small" ? 56 : 88;
    const obstacleY = Number(await state.getAttribute("data-next-obstacle-y"));
    const obstacleWidth = Number(
      await state.getAttribute("data-next-obstacle-width"),
    );
    lastLandingState = JSON.stringify({
      approachX,
      targetPipeX,
      pipeX,
      playerX,
      playerY,
      playerHeight,
      grounded,
      obstacleY,
      obstacleWidth,
    });
    if (
      grounded === "true" &&
      Math.abs(playerY + playerHeight - obstacleY) < 2 &&
      playerX + 42 > pipeX &&
      playerX < pipeX + obstacleWidth
    ) {
      standingOnPipe = true;
      break;
    }
  }
  expect(
    standingOnPipe,
    `Герой не приземлился на трубу: ${lastLandingState}`,
  ).toBe(true);

  const returnX = Number(await state.getAttribute("data-player-x"));
  const scoreBeforePipeEntry = Number(await state.getAttribute("data-score"));
  await page.keyboard.down("ArrowDown");
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return state.getAttribute("data-in-secret-room");
    })
    .toBe("true");
  await page.keyboard.up("ArrowDown");
  await page.clock.runFor(1000);
  await expect
    .poll(async () => Number(await state.getAttribute("data-player-y")))
    .toBeLessThanOrEqual(576);
  const playerSize = await state.getAttribute("data-player-size");
  const scoreBeforeRoomMovement = Number(
    await state.getAttribute("data-score"),
  );
  expect(scoreBeforeRoomMovement).toBeGreaterThanOrEqual(scoreBeforePipeEntry);
  await expect(state).toHaveAttribute(
    "data-player-height",
    playerSize === "small" ? "56" : "88",
  );
  const playerPaletteSize = await page
    .locator("#scene")
    .evaluate((canvas: HTMLCanvasElement) => {
      const gameState = document.querySelector("#game-state")!;
      const height = Number(gameState.getAttribute("data-player-height"));
      const playerY = Number(gameState.getAttribute("data-player-y"));
      const playerX = Number(gameState.getAttribute("data-player-x"));
      const cameraX = Number(gameState.getAttribute("data-camera-x"));
      const cameraY = Number(gameState.getAttribute("data-camera-y"));
      const image = canvas
        .getContext("2d")!
        .getImageData(
          Math.floor(playerX - cameraX - 9),
          Math.floor(playerY - cameraY - 12),
          60,
          height + 12,
        ).data;
      const colors = new Set<string>();
      for (let index = 0; index < image.length; index += 4) {
        colors.add(`${image[index]},${image[index + 1]},${image[index + 2]}`);
      }
      return colors.size;
    });
  expect(playerPaletteSize).toBeGreaterThan(12);
  await expect(state).toHaveAttribute("data-camera-x", "0");
  await expect
    .soft(page.locator("#scene"))
    .toHaveScreenshot("third-game-secret-pipe-room.png", {
      maxDiffPixelRatio: 0.02,
    });
  // Double jump from the entry pipe, then resize while near the apex.
  for (let jump = 0; jump < 2; jump++) {
    await page.keyboard.down("Space");
    await page.clock.runFor(300);
    await page.keyboard.up("Space");
    await page.clock.runFor(40);
  }
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.clock.runFor(32);
    const clearance = await page.locator("#scene").evaluate((canvas) => {
      const { width, height, top } = canvas.getBoundingClientRect();
      const hudBottom = document
        .querySelector(".game-hud")!
        .getBoundingClientRect().bottom;
      const scale = Math.max(width / 960, height / 540);
      const { playerY, cameraY } =
        document.querySelector<HTMLElement>("#game-state")!.dataset;
      return (
        (Number(playerY) - 12 - Number(cameraY)) * scale -
        (540 * scale - height) * 0.6 +
        top -
        hudBottom
      );
    });
    expect(clearance).toBeGreaterThan(0);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.runFor(1000);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(300);
  await page.keyboard.up("ArrowRight");
  await expect
    .poll(async () => Number(await state.getAttribute("data-score")))
    .toBeGreaterThan(scoreBeforeRoomMovement);
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(14000);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("Space");
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(350);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Space");
  await page.clock.runFor(600);
  await expect
    .poll(async () => {
      const [playerX, playerY, grounded] = await Promise.all([
        state.getAttribute("data-player-x").then(Number),
        state.getAttribute("data-player-y").then(Number),
        state.getAttribute("data-grounded"),
      ]);
      return grounded === "true" && playerX + 42 > 2800 && playerY < 632;
    })
    .toBe(true);
  await page.keyboard.down("ArrowDown");
  await page.clock.runFor(50);
  await page.keyboard.up("ArrowDown");
  await page.clock.runFor(700);
  await expect(state).toHaveAttribute("data-in-secret-room", "false");
  const scoreAfterReturn = Number(await state.getAttribute("data-score"));
  await page.keyboard.down("ArrowDown");
  await page.clock.runFor(100);
  await page.keyboard.up("ArrowDown");
  await expect(state).toHaveAttribute("data-in-secret-room", "false");
  expect(Number(await state.getAttribute("data-score"))).toBe(scoreAfterReturn);
  await expect(state).toHaveAttribute("data-player-x", String(returnX));
});

test("mouse and keyboard control movement, crouching, jumping, and shooting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок клавиатуры",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  const right = page.getByRole("button", { name: "Вправо" });
  await right.hover();
  await page.mouse.down();
  await expect(right).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(async () => Number(await state.getAttribute("data-player-x")))
    .toBeGreaterThan(80);
  await page.mouse.up();
  await expect(right).toHaveAttribute("aria-pressed", "false");

  await page.keyboard.down("ArrowLeft");
  await expect
    .poll(async () => Number(await state.getAttribute("data-player-x")))
    .toBeLessThan(120);
  await page.keyboard.up("ArrowLeft");

  await page.keyboard.down("ArrowDown");
  await expect(state).toHaveAttribute("data-crouched", "true");
  await page.keyboard.up("ArrowDown");
  await expect(state).toHaveAttribute("data-crouched", "false");

  await page.keyboard.down("Space");
  await expect(state).toHaveAttribute("data-grounded", "false");
  await page.keyboard.up("Space");
  await expect(state).toHaveAttribute("data-grounded", "true");

  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-player-size")) === "fire",
  );
  await expect(page.getByRole("button", { name: "Стрелять" })).toBeEnabled();

  const shotsBefore = Number(await state.getAttribute("data-shots-fired"));
  await page.keyboard.down("x");
  await expect
    .poll(async () => {
      await page.clock.runFor(16);
      return Number(await state.getAttribute("data-shots-fired"));
    })
    .toBeGreaterThan(shotsBefore);
  await page.keyboard.up("x");
  await expect
    .poll(async () => {
      await page.clock.runFor(16);
      return Number(await state.getAttribute("data-projectile-bounces"));
    })
    .toBeGreaterThan(0);

  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => {
      await page.clock.runFor(16);
      return Number(await state.getAttribute("data-camera-x"));
    })
    .toBeGreaterThan(0);
  await page.keyboard.up("ArrowRight");
});

test("allows a second jump in the air but not a third", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок двойного прыжка",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");

  await page.keyboard.down("Space");
  await expect(state).toHaveAttribute("data-jumps-used", "1");
  await page.keyboard.up("Space");
  const firstJumpY = Number(await state.getAttribute("data-player-y"));

  await page.waitForTimeout(100);
  await page.keyboard.down("Space");
  await expect(state).toHaveAttribute("data-jumps-used", "2");
  await page.keyboard.up("Space");
  await expect
    .poll(async () => Number(await state.getAttribute("data-player-y")))
    .toBeLessThan(firstJumpY);

  await page.waitForTimeout(50);
  await page.keyboard.down("Space");
  await page.waitForTimeout(50);
  await expect(state).toHaveAttribute("data-jumps-used", "2");
  await page.keyboard.up("Space");
});

test("supports two simultaneous touch actions and releases a cancelled pointer", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок сенсорного управления",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    const state = page.locator("#game-state");
    await driveRouteUntil(
      page,
      state,
      async () => (await state.getAttribute("data-player-size")) === "fire",
    );
    await page.evaluate(() => {
      document
        .querySelectorAll<HTMLButtonElement>("[data-action]")
        .forEach((button) => {
          button.setPointerCapture = () => {};
        });
    });
    const left = page.getByRole("button", { name: "Влево" });
    const shoot = page.getByRole("button", { name: "Стрелять" });
    const pointer = (pointerId: number) => ({
      pointerId,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    await left.dispatchEvent("pointerdown", pointer(1));
    await shoot.dispatchEvent("pointerdown", pointer(2));
    await expect(left).toHaveAttribute("aria-pressed", "true");
    await expect(shoot).toHaveAttribute("aria-pressed", "true");
    const xBeforeMovingLeft = Number(await state.getAttribute("data-player-x"));
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return Number(await state.getAttribute("data-shots-fired"));
      })
      .toBeGreaterThan(0);
    await expect
      .poll(async () => {
        await page.clock.runFor(16);
        return Number(await state.getAttribute("data-player-x"));
      })
      .toBeLessThan(xBeforeMovingLeft - 20);

    await left.dispatchEvent("pointercancel", pointer(1));
    await expect(left).toHaveAttribute("aria-pressed", "false");
    await expect(shoot).toHaveAttribute("aria-pressed", "true");
    await shoot.dispatchEvent("pointerup", pointer(2));
    await expect(shoot).toHaveAttribute("aria-pressed", "false");
  } finally {
    await context.close();
  }
});

test("long presses suppress browser gestures and recover without pointerup", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: { nickname: "Игрок удержания", password: "browser-test-password" },
    });
    await page.goto("/ilsur-platformer/");
    await page.clock.install();
    const buttons = page.locator("[data-action]");
    await expect(buttons).toHaveCount(5);
    for (const button of await buttons.all()) {
      await button.evaluate((target: HTMLElement) => {
        target.addEventListener(
          "touchstart",
          (event) => {
            target.dataset.gestureBlocked = String(event.defaultPrevented);
            target.dataset.pressedOnTouch =
              target.getAttribute("aria-pressed")!;
          },
          { once: true },
        );
      });
      await button.tap();
      await expect(button).toHaveAttribute("data-gesture-blocked", "true");
      await expect(button).toHaveAttribute("data-pressed-on-touch", "true");
      await expect(button).toHaveAttribute("aria-pressed", "false");

      // Simulate a browser delivering touchend without pointerup.
      await button.evaluate((target: HTMLElement) => {
        target.setPointerCapture = () => {};
      });
      await button.dispatchEvent("pointerdown", {
        pointerId: 3,
        pointerType: "touch",
        button: 0,
      });
      await page.clock.runFor(700);
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await page.evaluate(() => {
        window.dispatchEvent(
          Object.assign(new Event("touchend"), { touches: [] }),
        );
      });
      await expect(button).toHaveAttribute("aria-pressed", "false");
    }
  } finally {
    await context.close();
  }
});

test("the touch shoot control accelerates small and large heroes", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const page = await context.newPage();
    await page.request.post("/login", {
      form: {
        nickname: "Игрок ускорения без огня",
        password: "browser-test-password",
      },
    });
    await page.clock.install();
    pagesWithGameClock.add(page);
    await page.goto("/ilsur-platformer/");
    await page.evaluate(() => {
      document
        .querySelectorAll<HTMLButtonElement>("[data-action]")
        .forEach((button) => {
          button.setPointerCapture = () => {};
        });
    });

    const state = page.locator("#game-state");
    const right = page.getByRole("button", { name: "Вправо" });
    const shoot = page.getByRole("button", { name: "Стрелять" });
    const pointer = (pointerId: number) => ({
      pointerId,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    const checkSprint = async (firstPointerId: number, size: string) => {
      await expect(state).toHaveAttribute("data-player-size", size);
      await expect(shoot).toBeEnabled();
      const shotsBefore = Number(await state.getAttribute("data-shots-fired"));
      await right.dispatchEvent("pointerdown", pointer(firstPointerId));
      await shoot.dispatchEvent("pointerdown", pointer(firstPointerId + 1));
      await expect(right).toHaveAttribute("aria-pressed", "true");
      await expect(shoot).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(async () => {
          await page.clock.runFor(16);
          return Number(await state.getAttribute("data-player-velocity-x"));
        })
        .toBe(197);
      expect(Number(await state.getAttribute("data-shots-fired"))).toBe(
        shotsBefore,
      );
      await right.dispatchEvent("pointerup", pointer(firstPointerId));
      await shoot.dispatchEvent("pointerup", pointer(firstPointerId + 1));
      await page.clock.runFor(16);
      await expect(right).toHaveAttribute("aria-pressed", "false");
      await expect(shoot).toHaveAttribute("aria-pressed", "false");
    };

    await checkSprint(20, "small");
    await driveRouteUntil(
      page,
      state,
      async () => (await state.getAttribute("data-player-size")) === "large",
    );
    await checkSprint(22, "large");
  } finally {
    await context.close();
  }
});

test("slows touch movement again while keeping keyboard speed unchanged", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок клавиатурной скорости",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const desktopState = page.locator("#game-state");
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(16);
  await expect(desktopState).toHaveAttribute("data-player-velocity-x", "260");
  await page.keyboard.up("ArrowRight");

  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const touchPage = await context.newPage();
    await touchPage.clock.install();
    await touchPage.request.post("/login", {
      form: {
        nickname: "Игрок сенсорной скорости",
        password: "browser-test-password",
      },
    });
    await touchPage.goto("/ilsur-platformer/");
    await touchPage.evaluate(() => {
      document
        .querySelectorAll<HTMLButtonElement>("[data-action]")
        .forEach((button) => {
          button.setPointerCapture = () => {};
        });
    });
    const right = touchPage.getByRole("button", { name: "Вправо" });
    await right.dispatchEvent("pointerdown", {
      pointerId: 41,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    await touchPage.clock.runFor(16);
    await expect(touchPage.locator("#game-state")).toHaveAttribute(
      "data-player-velocity-x",
      "146",
    );
    await right.dispatchEvent("pointerup", {
      pointerId: 41,
      pointerType: "touch",
      button: 0,
      bubbles: true,
      cancelable: true,
    });
  } finally {
    await context.close();
  }
});

test("@visual shows the hero's walking cycle", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    let seed = 43;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок анимации шага",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-scene-artwork-loaded",
    "true",
  );
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(350);
  await page.keyboard.up("ArrowRight");
  await page.clock.runFor(50);
  await page.getByRole("button", { name: "Пауза" }).click();
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "paused",
  );
  await page.locator("#campaign-overlay").evaluate((overlay) => {
    (overlay as HTMLElement).style.display = "none";
  });
  await page.clock.pauseAt(
    new Date(await page.evaluate(() => Date.now() + 1000)),
  );
  await expect(page.locator("#scene")).toHaveScreenshot(
    "third-game-walking-cycle.png",
    { maxDiffPixelRatio: 0.035 },
  );
});

test("pauses the campaign after defeating an enemy", async ({ page }) => {
  test.setTimeout(35_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    let seed = 43;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок анимации врага",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => Number(await state.getAttribute("data-enemy-defeats")) >= 3,
  );
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("KeyX");
  await page.keyboard.press("Escape");
  await expect(state).toHaveAttribute("data-status", "paused");
  await expect(state).toHaveAttribute("data-enemy-defeats", /^[3-9][0-9]*$/);
  await expect(state).toHaveAttribute("data-lives", "3");
});

test("@visual centers the life loss message", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок рамки",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await page.evaluate(() => window.__ilsurE2E!.startAtBossCheckpoint(0));
  await expect.poll(() => state.getAttribute("data-checkpoint")).not.toBe("0");
  await page.evaluate(() => window.__ilsurE2E!.setRemainingSeconds(0.05));
  await page.clock.runFor(150);
  await expect(state).toHaveAttribute("data-lives", "2");
  const banner = await page.locator("#scene").evaluate((scene) => {
    const crop = document.createElement("canvas");
    crop.width = 204;
    crop.height = 42;
    const context = crop.getContext("2d")!;
    context.drawImage(scene as HTMLCanvasElement, -378, -412);
    const pixels = context.getImageData(8, 8, 188, 26).data;
    const rows = Array.from({ length: 26 }, (_, y) =>
      pixels
        .subarray(y * 188 * 4, (y + 1) * 188 * 4)
        .some((value, i) => i % 4 === 1 && value > 155),
    );
    return {
      top: rows.indexOf(true),
      bottom: 25 - rows.lastIndexOf(true),
      png: crop.toDataURL().split(",")[1]!,
    };
  });
  expect.soft(banner.top).toBeGreaterThan(0);
  expect.soft(Math.abs(banner.top - banner.bottom)).toBeLessThanOrEqual(1);
  expect
    .soft(Buffer.from(banner.png, "base64"))
    .toMatchSnapshot("life-lost.png");
});

test("timer expiry returns the player from a late checkpoint to level start", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.clock.install();
  await page.request.post("/login", {
    form: {
      nickname: "Игрок таймера уровня",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await page.evaluate(() => window.__ilsurE2E!.startAtBossCheckpoint(0));
  await expect.poll(() => state.getAttribute("data-checkpoint")).not.toBe("0");
  await page.evaluate(() => window.__ilsurE2E!.setRemainingSeconds(0.05));
  await page.clock.runFor(150);
  await expect(state).toHaveAttribute("data-lives", "2");
  await page.clock.runFor(1100);
  await expect(state).toHaveAttribute("data-status", "playing");
  await expect(state).toHaveAttribute("data-checkpoint", "0");
  expect(Number(await state.getAttribute("data-player-x"))).toBeLessThan(200);
  await expect(state).toHaveAttribute("data-time", "420");
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test(`@visual third game ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.clock.install();
    pagesWithGameClock.add(page);
    await page.request.post("/login", {
      form: {
        nickname: `Игрок ${viewport.width}`,
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    await expect(page.locator("#scene")).toBeVisible();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-grounded",
      "true",
    );
    if (viewport.height < viewport.width) {
      const state = page.locator("#game-state");
      await driveRouteUntil(
        page,
        state,
        async () => Number(await state.getAttribute("data-player-x")) >= 1120,
      );
      if (viewport.width === 844) {
        const visiblePlayerTop = await page
          .locator("#scene")
          .evaluate((element) => {
            const canvas = element as HTMLCanvasElement;
            const scene = canvas.parentElement!.getBoundingClientRect();
            const scale = Math.max(
              scene.width / canvas.width,
              scene.height / canvas.height,
            );
            const cropTop = (canvas.height - scene.height / scale) * 0.6;
            const { dataset } =
              document.querySelector<HTMLElement>("#game-state")!;
            return (
              (Number(dataset.playerY) - Number(dataset.cameraY) - cropTop) *
              scale
            );
          });
        expect(visiblePlayerTop).toBeGreaterThanOrEqual(45);
      }
    }
    await page.getByRole("button", { name: "Пауза" }).click();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await page.clock.pauseAt(
      new Date(await page.evaluate(() => Date.now() + 1000)),
    );
    await expect(page).toHaveScreenshot(
      `third-game-${viewport.width}x${viewport.height}.png`,
    );
  });
}

test.describe("high density phone", () => {
  test.use({ hasTouch: true, deviceScaleFactor: 2 });
  test("mobile hero sheets stay within budget and render all three forms", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.request.post("/login", {
      form: { nickname: "Проверка героя", password: "browser-test-password" },
    });
    await page.goto("/ilsur-platformer/");
    await page.evaluate(() => {
      window.__ilsurE2E!.startAtLevel(0, false, 0, false);
      window.__ilsurE2E!.clearEnemies();
    });
    const scene = page.locator("#scene");
    const images = new Set<string>();
    for (const size of ["small", "large", "fire"] as const) {
      await page.evaluate((s) => window.__ilsurE2E!.setPlayerSize(s), size);
      for (const down of [false, true]) {
        if (down) await page.keyboard.down("ArrowDown");
        await expect(page.locator("#game-state")).toHaveAttribute(
          "data-crouched",
          String(down),
        );
        await page.waitForTimeout(150);
        images.add(
          await scene.evaluate((el) =>
            (el as HTMLCanvasElement)
              .getContext("2d")!
              .getImageData(180, 700, 260, 210)
              .data.join(","),
          ),
        );
        if (down) await page.keyboard.up("ArrowDown");
      }
    }
    expect(images.size).toBe(6);
    const sheets = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => /player-(walk-)?atlas-/.test(e.name))
        .map((e) => (e as PerformanceResourceTiming).decodedBodySize),
    );
    expect(sheets).toHaveLength(2);
    expect(sheets.every((n) => n > 0)).toBe(true);
    expect(sheets[0]! + sheets[1]!).toBeLessThan(250000);
  });
});

test("cannon barrel recoils at release and returns to its full length", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.request.post("/login", {
    form: { nickname: "Анимация пушки", password: "browser-test-password" },
  });
  await page.clock.install();
  await page.goto("/ilsur-platformer/");
  await page.evaluate(async () => {
    await window.__ilsurE2E!.startAtLevel(4);
    window.__ilsurE2E!.prepareRangedEnemyShot("cannon");
    const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage = new Proxy(ctx.drawImage, {
      apply(draw, target, args) {
        const [sprite, sx] = args;
        if (
          sprite instanceof HTMLImageElement &&
          sprite.src.includes("sky-cannon") &&
          args.length === 9 &&
          sx > 0
        ) {
          canvas.dataset.barrel = String(args[7]);
        }
        return Reflect.apply(draw, target, args);
      },
    });
  });
  await page.clock.runFor(96);
  const scene = page.locator("#scene");
  const recoil = Number(await scene.getAttribute("data-barrel"));
  expect(recoil).toBeGreaterThan(0);
  await page.clock.runFor(320);
  expect(Number(await scene.getAttribute("data-barrel"))).toBeGreaterThan(
    recoil + 1,
  );
});

test("landscape phone loads scenery by level and reuses the hills", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const images: string[] = [];
  page.on("response", (response) => {
    const filename = response.url().split("/").pop()!;
    if (filename.endsWith(".webp") && response.ok()) images.push(filename);
  });
  await page.request.post("/login", {
    form: { nickname: "Игрок холмов", password: "browser-test-password" },
  });
  await page.goto("/ilsur-platformer/");
  const start = async (level: number) =>
    page.evaluate(
      (i) => window.__ilsurE2E!.startAtLevel(i, true, 0, false),
      level,
    );
  await start(0);
  const hills = () => images.filter((name) => /^meadow-[abc]-/.test(name));
  await expect
    .poll(() => new Set(hills().map((name) => name.slice(0, 8))).size)
    .toBe(3);
  expect(
    images.some((name) =>
      /^(ground-(dungeon|water|mountains|boss)|water-[abc]|secret|snowman|rainbow)-|-(attack|hurt|defeated)-/.test(
        name,
      ),
    ),
  ).toBe(false);
  await start(2);
  await expect
    .poll(() => images.filter((name) => /^water-[abc]-/.test(name)).length)
    .toBe(3);
  await start(0);
  await expect(page.locator("#level-name")).toHaveText("Луга");
  expect(hills()).toHaveLength(3);
});

test("water checkpoint pipe opens and walking cycles through sprite frames inside", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.install();
  await page.request.post("/login", {
    form: { nickname: "Игрок водной трубы", password: "browser-test-password" },
  });
  await page.goto("/ilsur-platformer/");
  await page.waitForFunction(() => !!window.__ilsurE2E);
  await page.evaluate(async () => {
    const api = window.__ilsurE2E!;
    const random = Math.random;
    try {
      // Select the third of seven pipes.
      Math.random = () => 2.5 / 7;
      await api.startAtLevel(2, false, 4140, false);
    } finally {
      Math.random = random;
    }
    api.clearEnemies();
    api.setPlayerPosition(4491, 260);
  });
  const state = page.locator("#game-state");
  await page.clock.runFor(900);
  await expect(state).toHaveAttribute("data-player-y", "230");
  await page.keyboard.down("ArrowDown");
  await page.clock.runFor(80);
  await page.keyboard.up("ArrowDown");
  await page.clock.runFor(900);
  await expect(state).toHaveAttribute("data-in-secret-room", "true");
  const frames = await page.evaluateHandle(() => {
    const rows = new Set<number>();
    const ctx = document
      .querySelector<HTMLCanvasElement>("#scene")!
      .getContext("2d")!;
    ctx.drawImage = new Proxy(ctx.drawImage, {
      apply(draw, target, args) {
        if (args[0].src?.includes("player-walk")) rows.add(args[2]);
        return Reflect.apply(draw, target, args);
      },
    });
    return rows;
  });
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(200);
  await page.keyboard.up("ArrowRight");
  expect(await frames.evaluate((rows) => rows.size)).toBeGreaterThan(1);
});
