import { test, expect } from "@playwright/test";
import { items } from "../../client/games/antistress/items.js";
test.use({ hasTouch: true, viewport: { width: 740, height: 360 } });
test("machine audio follows slow motion, mute, impacts, glass and reset", async ({
  page,
}) => {
  test.slow();
  await page.request.post("/login", {
    form: {
      nickname: test.info().testId.slice(-20) + "-" + test.info().project.name,
      password: "browser-test-password",
    },
  });
  await page.addInitScript(() => {
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ free: true }),
    );
    const state = Object.assign(window, {
      sceneTime: 1000,
      clips: [] as AudioBufferSourceNode[],
      stopped: [] as AudioBufferSourceNode[],
    });
    const frame = requestAnimationFrame;
    Object.defineProperty(performance, "now", { value: () => state.sceneTime });
    window.requestAnimationFrame = (fn) => frame(() => fn(state.sceneTime));
    const proto = AudioBufferSourceNode.prototype;
    const start = proto.start,
      stop = proto.stop;
    proto.start = function (...args) {
      start.apply(this, args);
      if (
        this.buffer &&
        this.buffer.getChannelData(0).some((x) => Math.abs(x) > 0.01)
      )
        state.clips.push(this);
    };
    proto.stop = function (...args) {
      stop.apply(this, args);
      state.stopped.push(this);
    };
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  const pick = (title: string) => page.getByTitle(title, { exact: true }).tap();
  const sounds = () =>
    page.evaluate(() => {
      const state = window as unknown as {
        clips: AudioBufferSourceNode[];
        stopped: AudioBufferSourceNode[];
      };
      return state.clips.map((s) => ({
        duration: s.buffer!.duration,
        rate: s.playbackRate.value,
        loop: s.loop,
        loopStart: s.loopStart,
        loopEnd: s.loopEnd,
        stopped: state.stopped.includes(s),
      }));
    });
  const advance = async (ms: number) =>
    page.evaluate(async (delay) => {
      (window as unknown as { sceneTime: number }).sceneTime += delay;
      await new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      );
    }, ms);
  const menu = page.locator("summary");
  const startMachine = async (id: string) => {
    await pick("Приколы");
    const tool = items.find((i) => i.id === id)!;
    for (
      let i = 0;
      i < 2 && !(await page.getByTitle(tool.name, { exact: true }).isVisible());
      i++
    )
      await pick("Следующая страница");
    await pick(tool.name);
    if (id === "mixer") {
      await page.mouse.move(350, 190);
      await page.mouse.down();
    } else await page.touchscreen.tap(350, 190);
  };
  await startMachine("mudBath");
  // WebKit can include extra MP3 padding in the decoded duration.
  const loops = async () =>
    (await sounds()).filter((s) => s.loop && s.duration > 5 && !s.stopped);
  await expect.poll(loops).toHaveLength(1);
  await menu.tap();
  await pick("Замедление");
  await expect.poll(async () => (await loops())[0]?.rate).toBe(0.5);
  await pick("Звук");
  await expect.poll(loops).toHaveLength(0);
  await advance(13000);
  await pick("Звук");
  await expect.poll(loops).toHaveLength(1);
  await pick("Замедление");
  await menu.tap();
  await pick("Каталог");
  await pick("Рукопашные");
  await pick("Кулак");
  await advance(0);
  await page.touchscreen.tap(312, 142);
  await expect
    .poll(async () =>
      (await sounds()).some((s) => Math.abs(s.duration - 0.62) < 0.06),
    )
    .toBe(true);
  await pick("Каталог");
  await pick("Огнестрельные");
  await pick("Пистолет");
  await page.touchscreen.tap(409, 226);
  await advance(300);
  await expect.poll(loops).toHaveLength(0);
  await expect
    .poll(async () =>
      (await sounds()).some((s) => Math.abs(s.duration - 1.42) < 0.06),
    )
    .toBe(true);
  for (const id of [
    "washer",
    "press",
    "cryo",
    "mixer",
    "grinder",
    "acidBath",
  ]) {
    await menu.tap();
    await page.getByText("Сбросить сцену", { exact: true }).tap();
    await advance(100);
    await startMachine(id);
    const active = async () =>
      (await sounds()).filter(
        (s) => Math.abs(s.duration - 4) < 0.06 && !s.stopped,
      );
    await expect.poll(active, { message: id }).toHaveLength(1);
    await advance(4100);
    if (id === "mixer") {
      await expect.poll(active).toHaveLength(1);
      const [motor] = await active();
      expect(motor!.loop).toBe(true);
      expect(motor!.loopStart).toBeGreaterThan(0.5);
      expect(motor!.loopEnd).toBeLessThan(2);
      await page.waitForTimeout(350);
      const beforeRelease = (await sounds()).length;
      await page.mouse.up();
      await advance(50);
      await expect.poll(active).toHaveLength(1);
      expect((await active())[0]?.loop).toBe(false);
      await advance(1400);
      await expect(page.locator("canvas").first()).toHaveAttribute(
        "data-machine",
        "mixer",
      );
      await advance(600);
      const outro = (await sounds())
        .slice(beforeRelease)
        .filter((s) => Math.abs(s.duration - 4) < 0.06);
      expect(outro).toHaveLength(1);
      expect(outro[0]?.stopped).toBe(true);
    }
    await expect.poll(active).toHaveLength(0);
    if (id === "mixer") {
      await advance(100);
      await page.touchscreen.tap(350, 190);
      await advance(1000);
      await expect.poll(active).toHaveLength(1);
      expect((await active())[0]?.loop).toBe(false);
      await expect(page.locator("canvas").first()).toHaveAttribute(
        "data-machine",
        "mixer",
      );
      await advance(3100);
      await expect.poll(active).toHaveLength(0);
    }
  }
  await menu.tap();
  await page.getByText("Сбросить сцену", { exact: true }).tap();
  await advance(100);
  await startMachine("mudBath");
  await expect.poll(loops).toHaveLength(1);
  await menu.tap();
  await page.getByText("Сбросить сцену", { exact: true }).tap();
  await expect.poll(loops).toHaveLength(0);
});
