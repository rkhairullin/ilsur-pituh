import { test, expect } from "@playwright/test";
test.use({ hasTouch: true, viewport: { width: 740, height: 360 } });
test("audio recovers after background suspension and loss of the output context", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.request.post("/login", {
    form: { nickname: "Проверка звука", password: "browser-test-password" },
  });
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    const state = Object.assign(window, {
      contexts: [] as AudioContext[],
      decoded: 0,
      hits: 0,
    });
    window.AudioContext = class extends Real {
      constructor() {
        super();
        state.contexts.push(this);
      }
      override async decodeAudioData(
        ...args: Parameters<AudioContext["decodeAudioData"]>
      ) {
        const b = await super.decodeAudioData(...args);
        state.decoded++;
        return b;
      }
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      // WebKit can queue the first impact before resume() completes.
      if (!args.length && !this.loop) {
        const probe = this.context.createAnalyser();
        this.connect(probe);
        const samples = new Float32Array(probe.fftSize);
        const poll = setInterval(() => {
          probe.getFloatTimeDomainData(samples);
          if (samples.some((x) => Math.abs(x) > 0.001)) {
            state.hits++;
            clearInterval(poll);
          }
        }, 10);
        this.addEventListener("ended", () => clearInterval(poll));
      }
    };
  });
  await page.goto("/antistress/");
  const stats = () =>
    page.evaluate(() => {
      const w = window as unknown as {
        contexts: AudioContext[];
        decoded: number;
        hits: number;
      };
      return {
        count: w.contexts.length,
        state: w.contexts.at(-1)?.state,
        decoded: w.decoded,
        hits: w.hits,
      };
    });
  await expect.poll(stats, { timeout: 30000 }).toMatchObject({ decoded: 235 });
  await page.getByTitle("Рукопашные", { exact: true }).tap();
  await page.getByTitle("Кулак", { exact: true }).tap();
  await expect.poll(stats).toMatchObject({ state: "running" });
  for (const close of [false, true]) {
    await page.evaluate(async (close) => {
      const ctx = (
        window as unknown as { contexts: AudioContext[] }
      ).contexts.at(-1)!;
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      if (close) await ctx.close();
      else await ctx.suspend();
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    }, close);
    await page.touchscreen.tap(350, 190);
    await expect.poll(stats).toMatchObject({
      state: "running",
      hits: close ? 2 : 1,
      count: close ? 2 : 1,
      decoded: 235,
    });
  }
});
