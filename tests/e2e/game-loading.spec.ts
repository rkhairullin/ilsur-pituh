import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    feedbackVisible(): Promise<void>;
    waitForArtwork(): Promise<void>;
  }
}

function gate() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

for (const game of [
  "pride",
  "ilsur-platformer",
  "packman",
  "ilsur-lovit-chleny",
]) {
  test(`loading during navigation and script download for ${game}`, async ({
    page,
  }) => {
    await page.request.post("/login", {
      form: {
        nickname: "Проверка загрузки",
        password: "browser-test-password",
      },
    });
    await page.goto(`/${game}/instructions`);
    const start = page.getByRole("link", {
      name: game === "pride" ? "На танцпол!" : "Начать петушить",
    });
    const loading = page.locator(".game-loading");
    const scripts = gate();
    const feedback = gate();
    await page.exposeFunction("feedbackVisible", feedback.resolve);
    await start.evaluate((link) =>
      link.addEventListener("click", () => {
        if (
          document.querySelector(".game-loading")!.getBoundingClientRect()
            .width === innerWidth
        )
          void window.feedbackVisible();
      }),
    );
    await page.route("**/*.js", async (route) => {
      await scripts.promise;
      await route.continue();
    });
    try {
      await start.press("Enter", { noWaitAfter: true });
      await feedback.promise;
      await page.waitForURL(`**/${game}/`, { waitUntil: "commit" });
      await expect(loading).toBeVisible();
      await expect(loading).toBeInViewport();
    } finally {
      scripts.resolve();
    }
    await expect(loading).toBeHidden();
    await page.goBack();
    await expect(start).toBeVisible();
    await expect(loading).toBeHidden();
  });
}

test("@visual skipping the intro waits for the player artwork", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.request.post("/login", {
    form: { nickname: "Проверка загрузки", password: "browser-test-password" },
  });
  const artwork = gate();
  await page.exposeFunction("waitForArtwork", () => artwork.promise);
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      if (this.src.includes("player-atlas")) {
        await window.waitForArtwork();
        throw new Error("Decode failed");
      }
      return decode.call(this);
    };
  });
  const loading = page.locator(".game-loading");
  try {
    await page.goto("/ilsur-platformer/?intro=1", {
      waitUntil: "domcontentloaded",
    });
    await expect(loading).toBeHidden();
    await page.locator("#intro-skip").click();
    await expect(loading).toBeVisible();
    await expect(page).toHaveScreenshot("loading.png", {
      animations: "disabled",
    });
  } finally {
    artwork.resolve();
  }
  await expect(loading).toBeHidden();
});
