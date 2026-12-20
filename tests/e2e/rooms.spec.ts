import { test, expect } from "@playwright/test";
for (const count of [2, 4]) {
  test(
    "private room, reconnect and finish with " + count + " players",
    async ({ browser, browserName }) => {
      test.setTimeout(90000);
      const pages = await Promise.all(
        Array.from({ length: count }, async (_, i) => {
          const p = await browser.newPage({
            viewport: { width: i % 2 ? 390 : 360, height: i % 2 ? 844 : 640 },
            hasTouch: true,
          });
          await p.request.post("/login", {
            form: {
              nickname: browserName + count + "Гость" + i,
              password: "browser-test-password",
            },
          });
          return p;
        }),
      );
      try {
        const host = pages[0]!;
        await host.goto("/pituhopoly/instructions");
        await host.getByText("С друзьями").click();
        await host
          .getByText(count === 2 ? "20 раундов" : "Классика", { exact: true })
          .click();
        const invite = await host.getByLabel("Ссылка").inputValue();
        for (const guest of pages.slice(1)) {
          await guest.goto(invite);
          await expect(guest.getByText("Готов", { exact: true })).toBeVisible();
        }
        for (const p of pages) {
          await expect(p.locator(".seat")).toHaveCount(count);
          await expect(async () => {
            if (
              (await p.locator("[data-command=ready]").textContent()) ===
              "Готов"
            )
              await p.locator("[data-command=ready]").tap();
            await expect(p.locator("[data-command=ready]")).toHaveText(
              "Не готов",
              { timeout: 1800 },
            );
          }).toPass({ timeout: 8000 });
        }
        await host.getByText("Начать партию").tap();
        const last = pages[count - 1]!;
        await expect(last.locator(".board")).toBeVisible();
        await last.context().setOffline(true);
        await host.locator("[data-command=roll]").tap();
        await expect(host.locator("[data-command=end]")).toBeVisible();
        const buy = host.locator('[data-command^="Купить"]');
        if (await buy.count()) {
          await buy.tap();
          await expect(host.locator(".tile small")).toHaveCount(1);
        }
        await host.locator("[data-command=end]").tap();
        await expect(host.locator("[data-command=end]")).toHaveCount(0);
        await last.context().setOffline(false);
        await last.reload();
        await expect(last.locator(".board")).toHaveText(
          (await host.locator(".board").textContent())!,
        );
        for (const p of pages.slice(1)) {
          await expect(p.locator("[data-command=roll]")).toBeVisible();
          p.on("dialog", (d) => d.accept());
          await p.locator("[data-command=leave]").tap();
          await expect(p.getByText("Создать комнату")).toBeVisible();
        }
        await expect(host.getByText(/Победа ·/)).toBeVisible();
        await host.reload();
        await expect(host.getByText(/Победа ·/)).toBeVisible();
      } finally {
        await Promise.all(pages.map((p) => p.close()));
      }
    },
  );
}
