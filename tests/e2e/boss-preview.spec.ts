import { expect, test } from "@playwright/test";

test("private boss preview starts at the checkpoint and selects every boss", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/ilsur-platformer/boss-preview");
  await expect(page).toHaveURL(
    /\/login\?returnTo=%2Filsur-platformer%2Fboss-preview$/,
  );
  await page.request.post("/login", {
    form: { nickname: "Игрок", password: "browser-test-password" },
  });
  await page.goto("/ilsur-platformer/boss-preview?boss=final");

  await expect(
    page.getByRole("main", { name: "Закрытый прототип боссов" }),
  ).toBeVisible();
  await expect(page.locator("#preview-state")).toHaveAttribute(
    "data-boss",
    "final",
  );
  await expect(page.locator("#boss-name")).toHaveText("Директор скуки");
  await expect(page.locator("#health-bar")).toHaveAttribute("max", "9");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await expect(page.getByRole("button", { name: "Прыжок" })).toBeVisible();

  for (const [label, id, name, health] of [
    ["Луг", "meadow", "Травокруш", "5"],
    ["Дракон", "dungeon", "Жароклык", "5"],
    ["Скат", "water", "Грозокрыл", "5"],
    ["Горы", "mountains", "Сугробыч", "5"],
    ["Главный", "final", "Директор скуки", "9"],
  ] as const) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.locator("#preview-state")).toHaveAttribute(
      "data-boss",
      id,
    );
    await expect(page.locator("#preview-state")).toHaveAttribute(
      "data-boss-phase",
      "intro",
    );
    await expect(page.locator("#boss-name")).toHaveText(name);
    await expect(page.locator("#health-bar")).toHaveAttribute("max", health);
    await expect(page.locator("#preview-state")).toHaveAttribute(
      "data-player-x",
      "132",
    );
  }
});
