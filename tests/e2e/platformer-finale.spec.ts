import { expect, test } from "@playwright/test";

async function openFinalePreview(
  page: import("@playwright/test").Page,
  viewport: { width: number; height: number },
  fakeTime = true,
) {
  if (fakeTime) await page.clock.install();
  await page.setViewportSize(viewport);
  await page.request.post("/login", {
    form: {
      nickname: "Проверка финальной сцены",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/?finale-preview=1");
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-status",
    "complete",
  );
  await expect(page.locator("#platformer-finale")).toBeVisible();
}

async function expectFinaleTailToPointAt(
  page: import("@playwright/test").Page,
  targetSelector: string,
  tolerance: number,
) {
  await page.waitForTimeout(250);
  const positions = await page
    .locator(".finale-dialogue")
    .evaluate((dialogue, selector) => {
      const target = document.querySelector(selector)!.getBoundingClientRect();
      const tail = getComputedStyle(dialogue, "::after");
      const marker = document.createElement("span");
      marker.style.position = "absolute";
      marker.style.left = tail.left;
      marker.style.right = tail.right;
      marker.style.bottom = tail.bottom;
      marker.style.width = tail.width;
      marker.style.height = tail.height;
      marker.style.transform = tail.transform;
      dialogue.append(marker);
      const markerBounds = marker.getBoundingClientRect();
      marker.remove();
      return {
        tailCenter: markerBounds.left + markerBounds.width / 2,
        targetCenter: target.left + target.width / 2,
      };
    }, targetSelector);
  expect(Math.abs(positions.tailCenter - positions.targetCenter)).toBeLessThan(
    tolerance,
  );
}

async function expectCharacterInFrame(
  character: import("@playwright/test").Locator,
  viewport: { width: number; height: number },
) {
  const bounds = await character.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height);
}

test("shows the wedding, spoken lines, results, a pause, then the existing encore button", async ({
  page,
}) => {
  await openFinalePreview(page, { width: 844, height: 390 });
  const finale = page.locator("#platformer-finale");
  await expect(page.locator("canvas")).toHaveCSS("visibility", "hidden");
  await expect
    .poll(() =>
      finale
        .locator("img")
        .evaluateAll(
          (images) =>
            images.filter(
              (image) =>
                image instanceof HTMLImageElement && image.naturalWidth > 0,
            ).length,
        ),
    )
    .toBe(7);
  expect(await finale.getAttribute("data-phase")).toBe("castle");
  await expectFinaleTailToPointAt(page, ".finale-character--ilsur", 60);
  await expectCharacterInFrame(finale.locator(".finale-character--ilsur"), {
    width: 844,
    height: 390,
  });
  await page.clock.fastForward(2500);
  expect(await finale.getAttribute("data-phase")).toBe("reunion");
  expect(await finale.getAttribute("data-speaker")).toBe("groom");
  await expectFinaleTailToPointAt(page, ".finale-character--groom", 60);
  await expectCharacterInFrame(finale.locator(".finale-character--groom"), {
    width: 844,
    height: 390,
  });
  await expect(
    finale.locator(".finale-character--groom .finale-mouth"),
  ).toHaveCSS("opacity", "1");
  await page.clock.fastForward(2300);
  expect(await finale.getAttribute("data-phase")).toBe("kiss");
  await expect(finale.locator(".finale-dialogue")).toBeHidden();
  await expect(finale.locator(".finale-hearts")).toHaveCSS("opacity", "1");
  await page.clock.fastForward(1900);
  expect(await finale.locator("#finale-line").textContent()).toBe("Я петух!");
  expect(await finale.getAttribute("data-speaker")).toBe("ilsur");
  await expectFinaleTailToPointAt(page, ".finale-character--ilsur", 60);
  await expectCharacterInFrame(finale.locator(".finale-character--ilsur"), {
    width: 844,
    height: 390,
  });
  await expect(
    finale.locator(".finale-character--ilsur .finale-mouth"),
  ).toHaveCSS("opacity", "1");
  await page.clock.fastForward(1900);
  expect(await finale.locator("#finale-line").textContent()).toBe(
    "Я твой глиномес, кукареку!",
  );
  expect(await finale.getAttribute("data-speaker")).toBe("groom");
  await expectFinaleTailToPointAt(page, ".finale-character--groom", 60);
  await expectCharacterInFrame(finale.locator(".finale-character--groom"), {
    width: 844,
    height: 390,
  });
  await page.clock.fastForward(2300);
  expect(await finale.getAttribute("data-phase")).toBe("cheer");
  expect(await finale.locator("#finale-speaker").textContent()).toBe(
    "Гости-петухи",
  );
  await expectFinaleTailToPointAt(page, ".finale-guests", 60);
  await expect(finale.locator(".finale-guest")).toHaveCount(4);
  for (const guest of await finale.locator(".finale-guest").all()) {
    await expectCharacterInFrame(guest, { width: 844, height: 390 });
  }
  await expect(finale.locator(".finale-guest").first()).toHaveCSS(
    "opacity",
    "1",
  );
  expect(await finale.locator("#finale-line").textContent()).toContain(
    "Ильсур гей",
  );
  await page.clock.fastForward(3200);

  await expect(finale.locator(".finale-results")).toBeVisible();
  await expect(finale).toHaveAttribute("data-speaker", "none");
  expect(
    await finale
      .locator(".finale-dialogue")
      .evaluate((dialogue) => getComputedStyle(dialogue, "::after").display),
  ).toBe("none");
  await expect(finale.locator("#finale-score")).toHaveText("12345");
  await expect(finale.locator("#finale-catches")).toHaveText("27");
  await expect(finale.locator("#finale-time")).toHaveText("06:58");
  await expect(
    page.getByRole("button", { name: "На бис: сложнее!" }),
  ).toBeHidden();
  await page.clock.fastForward(3000);
  await expect(
    page.getByRole("button", { name: "На бис: сложнее!" }),
  ).toBeHidden();
  await page.clock.fastForward(1200);
  await expect(finale).toBeHidden();
  await expect(
    page.getByRole("button", { name: "На бис: сложнее!" }),
  ).toBeVisible();
});

for (const viewport of [
  { width: 1280, height: 720, suffix: "desktop" },
  { width: 844, height: 390, suffix: "landscape" },
]) {
  test(`@visual stages the finale celebration at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await openFinalePreview(page, viewport, false);
    await expect(page.locator("#platformer-finale")).toHaveAttribute(
      "data-phase",
      "cheer",
      { timeout: 20_000 },
    );
    await expect(page.locator(".finale-guest").first()).toHaveCSS(
      "opacity",
      "1",
    );
    await page.addStyleTag({
      content:
        "#platformer-finale *, #platformer-finale *::before, #platformer-finale *::after { animation: none !important; transition: none !important; }",
    });
    await expect
      .poll(() =>
        page
          .locator(".finale-character--ilsur img")
          .evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    const finale = page.locator("#platformer-finale");
    const bounds = await finale.boundingBox();
    expect(bounds).not.toBeNull();
    expect(Math.round(bounds!.width)).toBe(viewport.width);
    expect(Math.round(bounds!.height)).toBe(viewport.height);
    await expect(finale).toHaveScreenshot(`finale-${viewport.suffix}.png`, {
      animations: "disabled",
      caret: "hide",
      scale: "css",
    });
  });
}

for (const viewport of [
  { width: 1920, height: 1080 },
  { width: 844, height: 390 },
]) {
  test(`keeps speech on the faces and brings the couple together at ${viewport.width}`, async ({
    page,
  }) => {
    await openFinalePreview(page, viewport);
    await page.addStyleTag({
      content:
        ".finale-character {transition:none!important;animation:none!important}",
    });
    for (const [name, x, y] of [
      ["ilsur", 0.57, 0.33],
      ["groom", 0.59, 0.23],
    ] as const) {
      const actor = page.locator(".finale-character--" + name);
      const face = (await actor.locator("img").boundingBox())!;
      const mouth = (await actor.locator(".finale-mouth").boundingBox())!;
      expect(
        Math.abs(
          (mouth.x + mouth.width / 2 - face.x) / face.width -
            (name === "groom" ? 1 - x : x),
        ),
      ).toBeLessThan(0.025);
      expect(
        Math.abs((mouth.y + mouth.height / 2 - face.y) / face.height - y),
      ).toBeLessThan(0.025);
      await page.clock.fastForward(name === "ilsur" ? 2500 : 2300);
    }
    await expect(page.locator("#platformer-finale")).toHaveAttribute(
      "data-phase",
      "kiss",
    );
    const [hero, groom] = await page
      .locator(".finale-character img")
      .evaluateAll((images) =>
        images.map((i) => i.getBoundingClientRect().toJSON()),
      );
    const dx = groom.x + groom.width * 0.41 - (hero.x + hero.width * 0.57);
    expect(dx).toBeGreaterThan(0);
    expect(dx).toBeLessThan(hero.width * 0.32);
    expect(
      Math.abs(hero.y + hero.height * 0.33 - groom.y - groom.height * 0.23),
    ).toBeLessThan(hero.height * 0.05);
  });
}
