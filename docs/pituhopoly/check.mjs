import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
      });
      await p.goto(new URL("./index.html", import.meta.url).href);
      const buttons = p.locator("button");
      for (const [state, key, expected] of [
        ["turn", 1, "Купить"],
        ["buy", 1, "1 380"],
        ["owned", 1, "БРОСИТЬ"],
        ["turn", 0, "Улучшить"],
        ["build", 1, "1 400"],
        ["built", 1, "БРОСИТЬ"],
        ["turn", 1, "Купить"],
        ["buy", 0, "БРОСИТЬ"],
        ["turn", 0, "Улучшить"],
        ["build", 0, "БРОСИТЬ"],
      ]) {
        assert.equal(await p.locator(".cell").count(), 24);
        assert.equal(await p.locator(".token").count(), 4);
        if (width === 360 && engine === chromium)
          await p.screenshot({ path: "/tmp/pitu-" + state + ".png" });
        assert.ok(
          await p.evaluate(
            () =>
              document.body.scrollWidth <= innerWidth &&
              document.body.scrollHeight <= innerHeight + 1 &&
              [...document.querySelectorAll("button")].every(
                (b) => b.offsetHeight >= 44 && b.scrollWidth <= b.clientWidth,
              ),
          ),
        );
        await buttons.nth(key).tap();
        assert.ok((await p.locator("body").innerText()).includes(expected));
      }
      console.log(engine.name(), width, "OK");
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
