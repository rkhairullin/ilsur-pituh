import { expect, test } from "@playwright/test";

async function driveRouteUntil(
  page: import("@playwright/test").Page,
  state: import("@playwright/test").Locator,
  stop: () => Promise<boolean>,
  skipPitX?: number,
  waitForEnemyLanding = true,
) {
  let handledPit = "";
  let handledEnemy = "";
  let handledBoat = "";
  let handledFirebar = "";
  let handledObstacle = "";
  let airJumpStartedAt: number | null = null;
  let pitJumpStartedAt: number | null = null;
  let usedSecondJump = false;
  let lastBossJumpAt = 0;
  let lastObstacleJumpAt = 0;
  let waitedAtBoss = false;
  let verifiedBossWave = false;
  let lastSwimStrokeAt = 0;
  let waitedWaterEnemy = "";
  let waterEnemyWaitStartedAt = 0;
  let armoredStompTarget = "";
  let armoredStompStartedAt = 0;
  let lastLevel = "";
  let lastLives = "";
  const routeActions: string[] = [];
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("KeyX");
  try {
    for (let frame = 0; frame < 30_000; frame += 1) {
      if (await stop()) return;
      const {
        x,
        pitX,
        pitWidth,
        enemyX,
        enemyId,
        enemyKind,
        level,
        lives,
        bossHealth,
        bossX,
        bossVulnerable,
        status,
        onBoat,
        onBoatId,
        onBoatX,
        onBoatWidth,
        grounded,
        jumpsUsed,
        firebarX,
        firebarActive,
        obstacleX,
        obstacleWidth,
      } = await state.evaluate((element) => {
        const { dataset } = element as HTMLElement;
        return {
          x: dataset.playerX,
          pitX: dataset.nextPitX,
          pitWidth: dataset.nextPitWidth,
          enemyX: dataset.nextEnemyX,
          enemyId: dataset.nextEnemyId,
          enemyKind: dataset.nextEnemyKind,
          level: dataset.level,
          lives: dataset.lives,
          bossHealth: dataset.bossHealth,
          bossX: dataset.bossX,
          bossVulnerable: dataset.bossVulnerable,
          status: dataset.status,
          onBoat: dataset.onBoat,
          onBoatId: dataset.onBoatId,
          onBoatX: dataset.onBoatX,
          onBoatWidth: dataset.onBoatWidth,
          grounded: dataset.grounded,
          jumpsUsed: dataset.jumpsUsed,
          firebarX: dataset.nextFirebarX,
          firebarActive: dataset.nextFirebarActive,
          obstacleX: dataset.nextObstacleX,
          obstacleWidth: dataset.nextObstacleWidth,
        };
      });
      if (status === "game-over") {
        if (await stop()) return;
        throw new Error(
          `Попытки закончились: глава ${level}, x=${x}, жизни=${lives}, враг=${enemyX}/${enemyId}, провал ${pitX} (${pitWidth}), препятствие ${obstacleX}, огонь ${firebarX}, grounded=${grounded}, jumps=${jumpsUsed}, чекпоинт ${await state.getAttribute("data-checkpoint")}; маршрут: ${routeActions.slice(-8).join(" | ")}`,
        );
      }
      if (level !== lastLevel || lives !== lastLives) {
        handledPit = "";
        handledEnemy = "";
        handledBoat = "";
        handledFirebar = "";
        handledObstacle = "";
        airJumpStartedAt = null;
        pitJumpStartedAt = null;
        usedSecondJump = false;
        lastObstacleJumpAt = 0;
        lastSwimStrokeAt = 0;
        waitedWaterEnemy = "";
        waterEnemyWaitStartedAt = 0;
        armoredStompTarget = "";
        armoredStompStartedAt = 0;
        lastLevel = level ?? "";
        lastLives = lives ?? "";
      }
      const playerX = Number(x);
      if (armoredStompTarget && enemyId !== armoredStompTarget) {
        armoredStompTarget = "";
        armoredStompStartedAt = 0;
      }
      if (!verifiedBossWave && Number(bossHealth) > 0) {
        await expect(state).toHaveAttribute("data-boss-x", /\d+/);
        await expect(state).toHaveAttribute(
          "data-enemy-count",
          /^(2[0-9]|[3-9][0-9])$/,
        );
        verifiedBossWave = true;
      }
      if (Number(bossHealth) > 0 && playerX >= 10800 && !waitedAtBoss) {
        waitedAtBoss = true;
        await page.keyboard.up("ArrowRight");
        await page.waitForTimeout(2200);
        await page.keyboard.down("ArrowRight");
        continue;
      }
      const nextPit = Number(pitX);
      const nextPitWidth = Number(pitWidth);
      const pitKey = `${level}:${pitX}`;
      const nextFirebar = Number(firebarX);
      const firebarKey = `${level}:${firebarX}`;
      const nextObstacle = Number(obstacleX);
      const obstacleKey = `${level}:${obstacleX}`;
      const widePit = nextPitWidth >= 430;
      const pitLead = widePit ? 250 : 50;
      if (grounded === "true") {
        airJumpStartedAt = null;
        usedSecondJump = false;
        pitJumpStartedAt = null;
      }
      if (
        Number(bossHealth) > 0 &&
        bossVulnerable === "true" &&
        bossX &&
        playerX >= Number(bossX) - 180 &&
        grounded === "true" &&
        Date.now() - lastBossJumpAt > 350
      ) {
        lastBossJumpAt = Date.now();
        await page.keyboard.down("Space");
        await page.waitForTimeout(50);
        await page.keyboard.up("Space");
      } else if (
        pitX &&
        nextPit !== skipPitX &&
        !widePit &&
        handledPit !== pitKey &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        !usedSecondJump &&
        playerX >= nextPit - pitLead &&
        playerX < nextPit + nextPitWidth + 24
      ) {
        handledPit = pitKey;
        usedSecondJump = true;
        routeActions.push(`pit midair jump x=${playerX} pit=${nextPit}`);
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
      } else if (
        pitX &&
        nextPit !== skipPitX &&
        !widePit &&
        handledPit === pitKey &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        nextPitWidth >= 184 &&
        !usedSecondJump &&
        pitJumpStartedAt !== null &&
        Date.now() - pitJumpStartedAt >= 400 &&
        playerX < nextPit + nextPitWidth + 24
      ) {
        usedSecondJump = true;
        routeActions.push(`pit second jump x=${playerX} pit=${nextPit}`);
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
        pitJumpStartedAt = Date.now();
      } else if (
        armoredStompTarget &&
        enemyId === armoredStompTarget &&
        enemyX &&
        playerX >= Number(enemyX) - 65
      ) {
        if (Date.now() - armoredStompStartedAt < 1200) {
          await page.keyboard.up("ArrowRight");
          await page.waitForTimeout(50);
        } else {
          armoredStompTarget = "";
          armoredStompStartedAt = 0;
          await page.keyboard.down("ArrowRight");
          await page.waitForTimeout(50);
        }
      } else if (
        enemyX &&
        enemyId &&
        waitForEnemyLanding &&
        level !== "3" &&
        grounded === "false" &&
        playerX >= Number(enemyX) - 300 &&
        (!pitX ||
          playerX < nextPit - 250 ||
          playerX > nextPit + nextPitWidth + 250)
      ) {
        await page.keyboard.up("ArrowRight");
        await page.waitForTimeout(50);
        await page.keyboard.down("ArrowRight");
      } else if (
        obstacleX &&
        grounded === "true" &&
        playerX >= nextObstacle - 160 &&
        playerX < nextObstacle + Number(obstacleWidth) &&
        (handledObstacle !== obstacleKey ||
          (playerX >= nextObstacle - 45 &&
            Date.now() - lastObstacleJumpAt > 350))
      ) {
        handledObstacle = obstacleKey;
        lastObstacleJumpAt = Date.now();
        routeActions.push(
          `obstacle jump x=${playerX} obstacle=${nextObstacle}`,
        );
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
      } else if (
        firebarX &&
        playerX >= nextFirebar - 150 &&
        playerX < nextFirebar + 32 &&
        handledFirebar !== firebarKey
      ) {
        if (firebarActive === "true") {
          await page.keyboard.up("ArrowRight");
          await page.waitForTimeout(200);
          await page.keyboard.down("ArrowRight");
        } else {
          handledFirebar = firebarKey;
          routeActions.push(`fire jump x=${playerX} fire=${nextFirebar}`);
          await page.keyboard.down("Space");
          await page.waitForTimeout(70);
          await page.keyboard.up("Space");
        }
      } else if (
        widePit &&
        onBoat === "true" &&
        onBoatId &&
        onBoatX &&
        onBoatWidth &&
        playerX + 42 >= Number(onBoatX) + Number(onBoatWidth) - 75 &&
        handledBoat !== onBoatId
      ) {
        handledBoat = onBoatId;
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
        airJumpStartedAt = Date.now();
        usedSecondJump = false;
      } else if (
        widePit &&
        onBoat !== "true" &&
        grounded === "false" &&
        jumpsUsed === "1" &&
        airJumpStartedAt !== null &&
        !usedSecondJump &&
        Date.now() - airJumpStartedAt >= 200
      ) {
        usedSecondJump = true;
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
      } else if (
        pitX &&
        nextPit !== skipPitX &&
        playerX >= nextPit - pitLead &&
        playerX < nextPit + nextPitWidth + 24 &&
        handledPit !== pitKey &&
        (widePit || grounded === "true")
      ) {
        handledPit = pitKey;
        routeActions.push(
          `pit jump x=${playerX} pit=${nextPit} wide=${widePit}`,
        );
        await page.keyboard.down("Space");
        await page.waitForTimeout(80);
        await page.keyboard.up("Space");
        if (widePit) {
          airJumpStartedAt = Date.now();
          usedSecondJump = false;
        } else {
          pitJumpStartedAt = Date.now();
        }
      } else {
        if (level === "3") {
          const closeEnemy = Boolean(
            enemyX &&
            enemyId &&
            playerX >= Number(enemyX) - 220 &&
            playerX < Number(enemyX) + 50,
          );
          if (closeEnemy && enemyId && waitedWaterEnemy !== enemyId) {
            waitedWaterEnemy = enemyId;
            waterEnemyWaitStartedAt = Date.now();
          }
          const waitingForWaterEnemy =
            closeEnemy && Date.now() - waterEnemyWaitStartedAt < 500;
          if (waitingForWaterEnemy) {
            await page.keyboard.up("ArrowRight");
          } else {
            await page.keyboard.down("ArrowRight");
          }
          if (Date.now() - lastSwimStrokeAt >= 90) {
            lastSwimStrokeAt = Date.now();
            await page.keyboard.down("Space");
            await page.waitForTimeout(50);
            await page.keyboard.up("Space");
          } else {
            await page.waitForTimeout(50);
          }
        } else if (
          enemyX &&
          enemyId &&
          playerX >= Number(enemyX) - (waitForEnemyLanding ? 200 : 300) &&
          playerX < Number(enemyX) + 50 &&
          (!waitForEnemyLanding || grounded === "true") &&
          (!waitForEnemyLanding || jumpsUsed !== "2") &&
          handledEnemy !== enemyId
        ) {
          handledEnemy = enemyId;
          routeActions.push(
            `enemy jump x=${playerX} enemy=${enemyX}/${enemyId}`,
          );
          if (enemyKind === "armored") {
            armoredStompTarget = enemyId;
            armoredStompStartedAt = Date.now();
          }
          await page.keyboard.down("Space");
          await page.waitForTimeout(50);
          await page.keyboard.up("Space");
        } else {
          await page.waitForTimeout(50);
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
    }
  }
}

test("direct private link requires login and opens a Canvas prototype", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/ilsur-platformer/");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Filsur-platformer%2F$/);

  await page
    .getByLabel("Имя свое скажи, если ты мущщщщина")
    .fill("Игрок третьей игры");
  await page
    .getByLabel("Пароль (знают все четкие пацаны)")
    .fill("browser-test-password");
  await page.getByRole("button", { name: "В пИтушарню" }).click();

  await expect(page).toHaveURL(/\/ilsur-platformer\/$/);
  await expect(page.locator("header")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "В каталог" })).toHaveCount(0);
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#scene")).toHaveAttribute("width", "960");
  await expect(page.locator("#scene")).toHaveAttribute("height", "540");
  await expect(page.locator("[data-action]")).toHaveCount(5);
  await expect(page.locator("#level-name")).toHaveText("Луга");
  await expect(page.locator("#level-time")).toHaveText("04:00");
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
    "6",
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
  await expect(page.locator(".game-card")).toHaveCount(2);
  await expect(page.locator("main")).not.toContainText("Большое приключение");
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
  await expect(page).toHaveScreenshot("third-game-pause-1280x720.png");
  await page.getByRole("link", { name: "В каталог" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".game-card")).toHaveCount(2);
});

test("activates checkpoints, enters the water chapter, and swims with touch", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    isMobile: true,
    hasTouch: true,
    baseURL: test.info().project.use.baseURL as string,
  });
  try {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.request.post("/login", {
      form: {
        nickname: "Игрок кампании",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/");
    const state = page.locator("#game-state");
    const timeBonus = page.locator("#time-bonus");
    await driveRouteUntil(
      page,
      state,
      async () =>
        (await state.getAttribute("data-time-bonus-active")) === "true",
    );
    await expect(timeBonus).toBeVisible();
    await expect(timeBonus).toHaveText("−1 секунда → +10 очков");
    await expect(timeBonus).toHaveScreenshot("third-game-time-bonus-label.png");
    const scoreBeforeBonusTick = Number(await state.getAttribute("data-score"));
    const secondsBeforeBonusTick = Number(
      await state.getAttribute("data-time"),
    );
    await expect
      .poll(async () => Number(await state.getAttribute("data-score")))
      .toBeGreaterThan(scoreBeforeBonusTick);
    await expect
      .poll(async () => Number(await state.getAttribute("data-time")))
      .toBeLessThan(secondsBeforeBonusTick);

    await driveRouteUntil(
      page,
      state,
      async () => (await state.getAttribute("data-level")) === "2",
    );
    await expect(page.locator("#level-time")).toHaveText("04:00");
    await expect(page.locator("#lives")).toHaveText(/^[3-6]$/);
    await expect(state).toHaveAttribute("data-checkpoint", "0");
    await expect(page.locator("#level-name")).toHaveText("Подземелье");
    await driveRouteUntil(
      page,
      state,
      async () => (await state.getAttribute("data-level")) === "3",
    );
    await expect(page.locator("#level-name")).toHaveText("Вода");
    await expect(page.locator("#level-time")).toHaveText("03:00");
    await expect(state).toHaveAttribute("data-underwater", "true");
    await expect(state).toHaveAttribute("data-moving-platform-count", "0");
    await expect(state).toHaveAttribute("data-solid-obstacle-count", "7");
    await expect(state).toHaveAttribute("data-firebar-count", "6");
    await expect(state).toHaveAttribute(
      "data-enemy-kinds",
      /^(fish|jellyfish)(,(fish|jellyfish))*$/,
    );
    await expect
      .poll(async () =>
        Number(await state.getAttribute("data-player-velocity-x")),
      )
      .toBe(0);
    await page.getByRole("button", { name: "Пауза" }).click();
    await page.addStyleTag({
      content: "#campaign-overlay, .game-hud { display: none !important; }",
    });
    await expect(page).toHaveScreenshot("third-game-water-1280x720.png", {
      clip: { x: 320, y: 365, width: 280, height: 80 },
    });
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page).toHaveScreenshot("third-game-water-844x390.png", {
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
      .poll(async () => state.getAttribute("data-grounded"))
      .toBe("true");
    await expect
      .poll(async () => Number(await state.getAttribute("data-player-y")))
      .toBeGreaterThan(195);
    for (let pointerId = 10; pointerId < 13; pointerId += 1) {
      const yBeforeStroke = Number(await state.getAttribute("data-player-y"));
      await jump.dispatchEvent("pointerdown", touch(pointerId));
      await expect(jump).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(async () =>
          Number(await state.getAttribute("data-player-velocity-y")),
        )
        .toBeLessThan(0);
      await jump.dispatchEvent("pointerup", touch(pointerId));
      await expect(jump).toHaveAttribute("aria-pressed", "false");
      await expect
        .poll(async () => Number(await state.getAttribute("data-player-y")))
        .toBeLessThan(yBeforeStroke);
      await page.waitForTimeout(80);
    }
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

test("falling into the hidden meadow room awards points and shows its lower route", async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок подземелья",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-in-secret-room")) === "true",
    5800,
  );
  await expect(state).toHaveAttribute("data-in-secret-room", "true");
  await expect(state).toHaveAttribute("data-camera-y", "170");
  const enemyDefeats = Number(await state.getAttribute("data-enemy-defeats"));
  expect(Number(await state.getAttribute("data-score"))).toBeGreaterThanOrEqual(
    500 + enemyDefeats * 200,
  );
  expect(Number(await state.getAttribute("data-lives"))).toBeGreaterThanOrEqual(
    3,
  );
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
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-player-size")) === "large",
  );
  expect(Number(await state.getAttribute("data-player-x"))).toBeLessThan(500);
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
  await page.request.post("/login", {
    form: {
      nickname: "Игрок новой попытки",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-status")) === "game-over",
    1700,
    false,
  );

  await page.getByRole("button", { name: "Ещё попытка!" }).click();

  await expect(state).toHaveAttribute("data-status", "playing");
  await expect(state).toHaveAttribute("data-lives", "3");
  await expect(state).toHaveAttribute("data-time", "240");
  await expect(state).toHaveAttribute("data-player-size", "small");
});

test("the boss ending offers a harder encore and a route back to the catalog", async ({
  page,
}) => {
  test.setTimeout(480_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.request.post("/login", {
    form: {
      nickname: "Игрок на бис",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/");
  const state = page.locator("#game-state");
  await driveRouteUntil(
    page,
    state,
    async () => (await state.getAttribute("data-status")) === "complete",
  );

  await expect(
    page.getByRole("heading", { name: "Браво, королева! 🌈" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "В каталог" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "На бис: сложнее!" }),
  ).toBeVisible();
  await expect(state).toHaveAttribute("data-encore", "0");
  await expect(state).toHaveAttribute("data-enemy-defeats", /[1-9]\d*/);
  await expect(state).toHaveAttribute("data-time-bonus", /[1-9]\d*/);
  await expect(page).toHaveScreenshot("third-game-complete-1280x720.png");

  await page.getByRole("button", { name: "На бис: сложнее!" }).click();
  await expect(state).toHaveAttribute("data-status", "playing");
  await expect(state).toHaveAttribute("data-encore", "1");
  await expect(state).toHaveAttribute("data-time", "220");
  await expect(page.locator("#level-time")).toHaveText("03:40");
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
    await expect(page.getByRole("status")).toHaveText(
      "Поверните телефон горизонтально",
    );
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-grounded",
      "true",
    );
    await expect(page).toHaveScreenshot("third-game-mobile-portrait.png");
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
    .poll(async () => Number(await state.getAttribute("data-shots-fired")))
    .toBeGreaterThan(shotsBefore);
  await page.keyboard.up("x");
  await expect
    .poll(async () =>
      Number(await state.getAttribute("data-projectile-bounces")),
    )
    .toBeGreaterThan(0);

  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => Number(await state.getAttribute("data-camera-x")))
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
      .poll(async () => Number(await state.getAttribute("data-shots-fired")))
      .toBeGreaterThan(0);
    await expect
      .poll(async () => Number(await state.getAttribute("data-player-x")))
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

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test(`@visual third game ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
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
    }
    await page.getByRole("button", { name: "Пауза" }).click();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "paused",
    );
    await expect(page).toHaveScreenshot(
      `third-game-${viewport.width}x${viewport.height}.png`,
    );
  });
}
