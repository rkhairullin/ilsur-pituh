import { test, expect } from "@playwright/test";
test("sale shows 100 for all items and charges once per purchase", async ({
  browser,
}) => {
  test.slow();
  const builtApp = new URL("../../dist/server/app.js", import.meta.url);
  const { createApp } = (await import(
    builtApp.href
  )) as typeof import("../../server/app.js");
  const app = createApp({
    password: "sale",
    databasePath: ":memory:",
    secureCookie: false,
  });
  const baseURL = await app.listen({ host: "127.0.0.1", port: 0 });
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 740, height: 360 },
  });
  try {
    await page.request.post("/login", {
      form: { nickname: "Sale", password: "sale" },
    });
    await page.addInitScript(() =>
      localStorage.setItem("antistress.catalog.v1", '{"coins":200}'),
    );
    await page.goto("/antistress/");
    await page.locator("summary").tap();
    await page.locator(".wallet").tap();
    const cards = page.getByRole("button", { name: /Купить за 100 монет$/ });
    await expect(cards).toHaveCount(10);
    await page.getByText("Смокинг").tap();
    await expect(page.locator("dialog b")).toHaveText("🪙 100");
    await page.getByText("Арсенал", { exact: true }).tap();
    await expect(cards).toHaveCount(23);
    await page.getByText("Кубик", { exact: true }).tap();
    await expect(page.locator("dialog b")).toHaveText("🪙 0");
    await expect(cards.first()).toBeDisabled();
  } finally {
    await page.close();
    await app.close();
  }
});
