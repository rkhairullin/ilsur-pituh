import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Курятник", password: "browser-test-password" },
  });
});

for (const viewport of [
  { width: 852, height: 393 },
  { width: 1280, height: 720 },
]) {
  test(`@visual antistress instructions ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/antistress/instructions");
    await expect(page.locator("header img")).toHaveJSProperty(
      "naturalWidth",
      viewport.width <= 960 ? 640 : 1200,
    );
    await expect(page).toHaveScreenshot(`instructions-${viewport.width}.png`);
  });
}

test("antistress: instructions stay usable after scrolling and rotation", async ({
  page,
}) => {
  await page.goto("/antistress/instructions");
  const start = page.getByRole("link", { name: "Начать петушить" });
  for (const [width, height] of [
    [390, 844],
    [667, 375],
    [852, 393],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(
      await page
        .locator("section p")
        .last()
        .evaluate(
          (el) =>
            el.getBoundingClientRect().bottom <=
            document.querySelector("footer")!.getBoundingClientRect().top,
        ),
    ).toBe(true);
  }
  await page.getByRole("link", { name: "В каталог" }).click();
  await expect(page).toHaveURL("/");
});

test("antistress: compressed model loads once before the first frame", async ({
  page,
}) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith(".glb")) requests++;
  });
  const pending = page.waitForResponse((res) => res.url().endsWith(".glb"));
  await page.goto("/antistress/");
  const model = await pending;
  const headers = await model.allHeaders();
  expect(headers["content-encoding"]).toBe("gzip");
  expect(headers["cache-control"]).toContain("immutable");
  expect(Number(headers["x-file-size"])).toBeGreaterThan(
    Number(headers["content-length"]),
  );
  await expect(page.locator("nav > button")).toBeEnabled({ timeout: 15000 });
  await expect(page.getByRole("status")).toBeHidden();
  expect(requests).toBe(1);
  expect(
    await page.evaluate(
      () =>
        performance.getEntriesByName("scene-ready")[0]!.startTime >
        performance.getEntriesByName("first-render")[0]!.startTime,
    ),
  ).toBe(true);
});

test("antistress: mobile catalog and instructions use only the small cover", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const covers: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/catalog/antistress-"))
      covers.push(new URL(r.url()).pathname);
  });
  await page.goto("/");
  const card = page.getByRole("link", {
    name: "Открыть игру Ильсур — Антистресс",
  });
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator("img")).toHaveJSProperty("naturalWidth", 640);
  await card.click();
  await expect(page.locator("header img")).toHaveJSProperty(
    "naturalWidth",
    640,
  );
  expect([...new Set(covers)]).toEqual(["/catalog/antistress-mobile.webp"]);
});
