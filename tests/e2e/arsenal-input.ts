import { test, expect } from "@playwright/test";
import { items } from "../../client/games/antistress/items.js";
import { groups } from "../../client/games/antistress/arsenal.js";
// The game queues its frame before the probe. Sample once per clock change
// to avoid rendering identical WebGL frames on software renderers.
export function checkInput(
  pack: number,
  profiles: Record<string, readonly [string, ...unknown[]]>,
) {
  for (const touch of [true, false]) {
    test(
      "antistress: arsenal " + pack + " " + (touch ? "touch" : "mouse"),
      async ({ page }) => {
        test.setTimeout(240000);
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.request.post("/login", {
          form: {
            nickname:
              test.info().testId.slice(-20) + "-" + test.info().project.name,
            password: "browser-test-password",
          },
        });
        await page.addInitScript(() => {
          localStorage.setItem(
            "antistress.catalog.v1",
            JSON.stringify({ free: true }),
          );
          const clock = Object.assign(window, { sceneTime: 1000 }),
            frame = requestAnimationFrame;
          Object.defineProperty(performance, "now", {
            value: () => clock.sceneTime,
          });
          window.requestAnimationFrame = (fn) =>
            frame(() => fn(clock.sceneTime));
        });
        await page.goto("/antistress/");
        await expect(page.locator("nav > button")).toBeEnabled();
        // Reset is enabled before the renderer has positioned the camera.
        await expect(page.locator("canvas")).toHaveAttribute(
          "data-broken",
          "0",
          { timeout: 15000 },
        );
        for (const id of Object.keys(profiles)) {
          const tool = items.find((i) => i.id === id)!;
          await page.evaluate(
            ([category, name]) => {
              const button = (title: string) =>
                Array.from(document.querySelectorAll("section button")).find(
                  (b) => b.getAttribute("title") === title,
                ) as HTMLButtonElement;
              if (button(category!).hidden)
                button("Следующая страница").click();
              button(category!).click();
              const item = button(name!);
              for (let i = 0; i < 3 && item.hidden; i++)
                button("Следующая страница").click();
              if (item.hidden) throw Error(name);
              item.click();
            },
            [groups[tool.category!][0], tool.name],
          );
          if (touch) await page.touchscreen.tap(350, 190);
          else await page.mouse.click(350, 190);
          await expect(page.locator("canvas"), id).toHaveAttribute(
            "data-uses",
            "1",
          );
          const state = await page.evaluate(async () => {
            const canvas = document.querySelector("canvas")!;
            const step = async (ms: number) => {
              (window as unknown as { sceneTime: number }).sceneTime += ms;
              await new Promise<void>((resolve) =>
                requestAnimationFrame(() => resolve()),
              );
              return canvas.dataset.effects;
            };
            const active = await step(55);
            const impact = await step(430);
            const count = canvas.dataset.uses;
            document.querySelector<HTMLButtonElement>("nav > button")!.click();
            return { active, impact, reset: await step(35), count };
          });
          if (id === "time") {
            expect(state.impact).toContain("clockFace");
            expect(state.impact).not.toContain("crystal");
          }
          expect(state.count, id).toBe("1");
          expect(state.active || state.impact, id).toBeTruthy();
          if (profiles[id]![0] !== "classic")
            expect(state.active?.split(" "), id).toContain(id);
          expect(state.reset, id).toBe("");
          expect(errors, id).toEqual([]);
        }
      },
    );
  }
}
