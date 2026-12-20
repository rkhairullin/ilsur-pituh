import { expect, test } from "@playwright/test";

async function openGuide(
  page: import("@playwright/test").Page,
  viewport: { width: number; height: number },
) {
  await page.setViewportSize(viewport);
  await page.request.post("/login", {
    form: {
      nickname: "Проверка инструкции",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/instructions");
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 720 },
  { name: "mobile", width: 390, height: 844 },
]) {
  test(`@visual platformer guide fits ${viewport.name} and lists the full game`, async ({
    page,
  }) => {
    await openGuide(page, viewport);
    await expect(page).toHaveTitle("Как играть — Питушарио");
    await expect(
      page.getByRole("heading", { name: "Питушарио", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".lead")).toContainText("жениха Ильсура");
    await expect(
      page.getByRole("heading", { name: "Секретные комнаты" }),
    ).toBeVisible();
    await expect(
      page.getByText("На каждом из первых пяти уровней — 7 минут."),
    ).toBeVisible();
    await expect(
      page.getByText("финальную арену даётся 9 минут"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Очки и жизни: подробный счёт" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Боссы: шесть свиданий с громким финалом",
      }),
    ).toBeVisible();
    await expect(page.locator(".enemies img")).toHaveCount(19);
    await expect(page.locator(".bosses img")).toHaveCount(6);
    for (const icon of await page.locator(".enemies img, .bosses img").all()) {
      await expect
        .poll(() =>
          icon.evaluate((image) => (image as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    expect(
      await page
        .locator(".guide-footer")
        .evaluate((footer) => getComputedStyle(footer).position),
    ).toBe("fixed");
    await expect(
      page.getByRole("link", { name: "Начать петушить" }).last(),
    ).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]),
    ).toEqual([viewport.width, viewport.width]);
    await expect(page).toHaveScreenshot(
      `platformer-instructions-${viewport.name}.png`,
      { fullPage: true, animations: "disabled" },
    );
  });
}

test("standalone prehistory is removed and the play button is fixed", async ({
  page,
}) => {
  await openGuide(page, { width: 844, height: 390 });
  const catalogLink = page.getByRole("link", { name: "В каталог" });
  await expect(catalogLink).toHaveCount(1);
  await expect(catalogLink).toHaveAttribute("href", "/");
  await expect(
    page.locator(".guide-footer").getByRole("link", { name: "В каталог" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Посмотреть предысторию" }),
  ).toHaveCount(0);
  expect((await page.request.get("/ilsur-platformer/story")).status()).toBe(
    404,
  );
  await expect(
    page.getByRole("link", { name: "Начать петушить" }).last(),
  ).toBeInViewport({
    ratio: 1,
  });
});

test("the platformer guide matches the live levels, rewards, enemies, and bosses", async ({
  page,
}) => {
  await openGuide(page, { width: 844, height: 390 });
  await expect(page.locator(".lead")).toContainText(
    "Грозовой босс похитил жениха Ильсура прямо с их свадьбы",
  );
  await expect(page.getByText("35% быстрее")).toBeAttached();
  const walkthrough = page.locator('section[aria-labelledby="rules-title"]');
  await expect(walkthrough).toContainText("7 минут");
  await expect(walkthrough).toContainText("9 минут");
  await expect(walkthrough).toContainText("секретная труба");
  await expect(walkthrough).not.toContainText("уровень «Небо»");
  const score = page.locator('section[aria-labelledby="score-title"]');
  for (const reward of [
    "100 очков",
    "200 очков",
    "10 000 бонусных очков",
    "50 000 бонусных очков",
    "3 жизни",
    "6",
  ]) {
    await expect(score).toContainText(reward);
  }
  const enemyNames = (await page.locator(".enemies dt").allTextContents()).map(
    (name) => name.replace(/\s+/g, " ").trim(),
  );
  expect(enemyNames).toEqual([
    "Топтун",
    "Метатель",
    "Летун",
    "Землекоп",
    "Бронированный жук",
    "Цветок из трубы",
    "Рыба-пиранья",
    "Медуза",
    "Подземная крыса",
    "Голем",
    "Снежный ком",
    "Снеговик",
    "Ветродуй",
    "Небесный скат",
    "Грозовая сфера",
    "Облачная пушка",
    "Паук логова",
    "Летучая мышь логова",
    "Огненный дракон",
  ]);
  await expect(page.locator(".bosses dt")).toHaveText([
    "Травокруш · Луга",
    "Жароклык · Подземелье",
    "Грозокрыл · Вода",
    "Сугробыч · Горы",
    "Громовой пастух · Небо",
    "Громослав · Логово",
  ]);
  for (const icon of await page.locator(".enemies img, .bosses img").all()) {
    await expect
      .poll(() =>
        icon.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
});

test("all three instruction pages keep the same start action on screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.request.post("/login", {
    form: { nickname: "Проверка кнопок", password: "browser-test-password" },
  });
  for (const path of [
    "/ilsur-lovit-chleny/instructions",
    "/packman/instructions",
    "/ilsur-platformer/instructions",
  ]) {
    await page.goto(path);
    const start = page.getByRole("link", { name: "Начать петушить" }).last();
    await expect(start).toBeVisible();
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(
      await start.evaluate(
        (button) => getComputedStyle(button.closest("footer")!).position,
      ),
    ).toBe("fixed");
  }
});
