import { prices } from "../../client/games/antistress/progress.js";
import { afterEach, expect, test, vi } from "vitest";
import { hud } from "../../client/games/antistress/hud.js";
import { items } from "../../client/games/antistress/items.js";

afterEach(() => vi.unstubAllGlobals());
function setup(saved: string | null, write = vi.fn(), audio = false) {
  const children: HTMLElement[] = [];
  const node = () =>
    Object.assign(new EventTarget(), {
      focus: vi.fn(),
      append: (child: HTMLElement) => children.push(child),
      remove: vi.fn(),
      setAttribute: vi.fn(),
      classList: { toggle: vi.fn() },
    });
  vi.stubGlobal("window", audio ? { AudioContext: true } : {});
  vi.stubGlobal("document", {
    createElement: node,
    querySelector: () => ({ insertBefore: vi.fn() }),
  });
  vi.stubGlobal("localStorage", { getItem: () => saved, setItem: write });
  const abort = new AbortController();
  const panel = node() as unknown as HTMLElement;
  const buttons = Array.from(
    { length: items.length + 1 },
    node,
  ) as unknown as HTMLButtonElement[];
  const ui = hud(abort.signal, panel, buttons, (item) => ui.choose(item));
  const click = (name: string) =>
    children.find((b) => b.title === name)!.dispatchEvent(new Event("click"));
  const score = () => children[0]!.textContent;
  return { ui, click, score, abort, panel, buttons };
}
test("combo boundary, camera limits, slow motion and reset with unavailable storage", () => {
  const { ui, click, score, abort, panel } = setup(
    "{",
    vi.fn(() => {
      throw Error("quota");
    }),
  );
  ui.hit(0);
  ui.hit(1499);
  expect(score()).toBe("🪙 3  ×2");
  ui.update(2998);
  expect(score()).toBe("🪙 3  ×2");
  ui.hit(2999);
  expect(score()).toBe("🪙 4  ×1");
  ui.update(4499);
  expect(score()).toBe("🪙 4  ×0");
  for (let i = 0; i < 6; i++) click("Камера влево");
  expect(ui.angle).toBeCloseTo((-25 * Math.PI) / 180);
  click("Камера вправо");
  expect(ui.angle).toBeCloseTo((-20 * Math.PI) / 180);
  click("Замедление");
  expect(ui.rate).toBe(0.5);
  click("Скрыть панель");
  expect(panel.hidden).toBe(true);
  click("Показать панель");
  expect(panel.hidden).toBe(false);
  click("Скрыть панель");
  ui.hit(5000);
  ui.reset();
  expect(panel.hidden).toBe(false);
  expect(ui.rate).toBe(1);
  expect(ui.angle).toBe(0);
  expect(score()).toBe("🪙 5  ×0");
  abort.abort();
});

test("restore only known favorites, switch tools and exit an empty filter", () => {
  const write = vi.fn();
  const { ui, click, score, buttons } = setup(
    JSON.stringify({ coins: 8, stars: ["pan", "invalid"] }),
    write,
  );
  expect(score()).toBe("🪙 8  ×0");
  ui.choose();
  click("В избранное");
  expect(write).not.toHaveBeenCalled();
  click("Только избранное");
  expect(buttons[1]!.hidden).toBe(true);
  expect(buttons[3]!.hidden).toBe(false);
  click("Только избранное");
  ui.choose(items[0]);
  click("В избранное");
  expect(JSON.parse(write.mock.lastCall![1]).stars).toEqual(["pan", "fist"]);
  click("Только избранное");
  expect(buttons[2]!.hidden).toBe(true);
  click("В избранное");
  expect(buttons[1]!.hidden).toBe(true);
  click("В избранное");
  expect(buttons[3]!.hidden).toBe(false);
  expect(JSON.parse(write.mock.lastCall![1])).toMatchObject({
    coins: 8,
    stars: [],
  });
});
test.each([null, '{"coins":-1,"stars":false}'])(
  "sound only plays while enabled, closes on exit (%s)",
  async (saved) => {
    const { ui, click, score, abort } = setup(saved, vi.fn(), true);
    expect(score()).toBe("🪙 0  ×0");
    const disconnect = vi.fn(),
      stop = vi.fn(),
      close = vi.fn(),
      resume = vi.fn().mockResolvedValue(undefined);
    let state = "suspended";
    const clips: {
      buffer?: string;
      loop: boolean;
      playbackRate: { value: number };
    }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => ({
        ok: true,
        arrayBuffer: async () => url,
      })),
    );
    class Context {
      get state() {
        return state;
      }
      currentTime = 2;
      suspend = vi.fn().mockResolvedValue(undefined);
      resume = resume;
      close = close;
      decodeAudioData = async (url: string) => url;
      createBufferSource() {
        return {
          loop: false,
          playbackRate: { value: 1 },
          connect: (node: unknown) => node,
          start() {
            clips.push(this);
          },
          stop,
        };
      }
      createGain() {
        return {
          gain: { value: 0, setTargetAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect,
        };
      }
    }
    vi.stubGlobal("AudioContext", Context);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    ui.visibility();
    ui.unlock();
    ui.hit(0);
    await vi.waitFor(() => expect(clips).toHaveLength(1));
    expect(clips[0]!.buffer).toContain("hand.mp3");
    click("Звук");
    expect(disconnect).toHaveBeenCalledOnce();
    ui.hit(100);
    expect(clips).toHaveLength(1);
    click("Звук");
    expect(resume).toHaveBeenCalledTimes(2);
    const ids = [
      "poop",
      "clone",
      "ufo",
      "crow",
      ...items
        .filter(
          (t) =>
            t.category === "cars" ||
            ["rock", "iceberg", "piano", "anvil", "robot"].includes(t.id),
        )
        .flatMap((t) => [t.id + "-approach", t.id]),
    ];
    for (const id of ids) ui.cue(id);
    await vi.waitFor(() => expect(clips.length).toBe(ids.length + 1));
    for (const id of ids)
      expect(
        clips.some((c) => c.buffer?.includes("/" + id + ".mp3")),
        id,
      ).toBe(true);
    state = "running";
    ui.unlock();
    expect(resume).toHaveBeenCalledTimes(2);
    ui.cue("unknown");
    ui.sync(["storm", "love"]);
    ui.sync(["storm", "love"]);
    await vi.waitFor(() => expect(clips.filter((c) => c.loop)).toHaveLength(2));
    await vi.waitFor(() => expect(clips.length).toBe(ids.length + 4));
    click("Замедление");
    ui.sync(["storm", "love"]);
    expect(clips.at(-1)?.playbackRate.value).toBe(0.5);
    stop.mockClear();
    ui.sync(["storm"]);
    expect(stop).toHaveBeenCalledOnce();
    Object.assign(document, { hidden: true });
    ui.visibility();
    expect(stop.mock.calls.length).toBeGreaterThan(1);
    vi.restoreAllMocks();
    ui.unlock();
    Object.assign(document, { hidden: false });
    state = "suspended";
    resume.mockRejectedValueOnce(Error("blocked"));
    ui.visibility();
    expect(resume).toHaveBeenCalledTimes(3);
    abort.abort();
    expect(close).toHaveBeenCalledOnce();
  },
);
test("return from favorites to the selected rainbow page", () => {
  const { ui, click, buttons } = setup(
    JSON.stringify({ stars: ["apocalypse"] }),
  );
  ui.choose();
  click("Только избранное");
  click("Только избранное");
  expect(buttons.at(-1)!.hidden).toBe(false);
  expect(ui.more.textContent).toBe("3/3 ›");
  ui.more.dispatchEvent(new Event("click"));
  expect(buttons.at(-1)!.hidden).toBe(true);
  expect(items.filter((i) => i.rainbow)).toHaveLength(29);
  expect(new Set(items.map((i) => i.id)).size).toBe(207);
});
test("opening rainbow clears the active tool and returning restores the basic catalog", () => {
  const { ui, buttons } = setup(null);
  ui.choose(items[0]);
  const visible = () => items.filter((_, i) => !buttons[i + 1]!.hidden);
  ui.folder.dispatchEvent(new Event("click"));
  ui.categories
    .find((b) => b.title === "Радужные")!
    .dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((item) => item.rainbow).slice(0, 12));
  expect(
    visible()
      .slice(0, 4)
      .map((item) => item.id),
  ).toEqual(["penis", "dildo", "poop", "pee"]);
  expect(ui.folder.title).toBe("Каталог");
  ui.more.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((item) => item.rainbow).slice(12, 24));
  ui.more.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((i) => i.rainbow).slice(24));
  ui.folder.dispatchEvent(new Event("click"));
  expect(visible()).toEqual([]);
  expect(ui.more.textContent).toBe("1/2 ›");
});

test("all 178 main tools and 29 extras are reachable exactly once, including last pages", () => {
  const { ui, buttons } = setup(null);
  ui.choose();
  const seen: string[] = [];
  const counts = [];
  for (const category of ui.categories) {
    expect(buttons[0]!.hidden).toBe(true);
    if (category.hidden) ui.more.dispatchEvent(new Event("click"));
    expect(category.hidden).toBe(false);
    category.dispatchEvent(new Event("click"));
    expect(buttons[0]!.hidden).toBe(false);
    const start = seen.length;
    for (let n = 0; n < 3; n++) {
      expect(ui.folder.hidden).toBe(false);
      const page = items.filter((_, i) => !buttons[i + 1]!.hidden);
      seen.push(...page.map((i) => i.id));
      if (
        ui.more.hidden ||
        ui.more.textContent?.startsWith("2/2") ||
        ui.more.textContent?.startsWith("3/3")
      )
        break;
      ui.more.dispatchEvent(new Event("click"));
    }
    counts.push(seen.length - start);
    ui.folder.dispatchEvent(new Event("click"));
    expect(ui.folder.hidden).toBe(true);
  }
  expect(counts).toEqual([
    12, 16, 18, 15, 8, 8, 7, 15, 10, 10, 27, 10, 29, 10, 12, 0, 0,
  ]);
  expect(new Set(seen).size).toBe(207);
  expect(new Set(items.map((i) => i.name)).size).toBe(207);
});

test("audio initialization failure disables further attempts without breaking hits", () => {
  const { ui, score } = setup(null, vi.fn(), true);
  let attempts = 0;
  vi.stubGlobal(
    "AudioContext",
    class {
      constructor() {
        attempts++;
        throw Error("audio denied");
      }
    },
  );
  ui.unlock();
  ui.unlock();
  ui.hit(10);
  expect(attempts).toBe(1);
  expect(score()).toBe("🪙 1  ×1");
});

test("a stalled clock is replaced once, while a healthy or muted output stays intact", async () => {
  vi.useFakeTimers();
  const { ui, click, abort } = setup(null, vi.fn(), true);
  const contexts: Context[] = [];
  class Context {
    constructor() {
      contexts.push(this);
    }
    currentTime = 3;
    state = "running";
    close = vi.fn(async () => {
      this.state = "closed";
    });
    suspend = vi.fn(async () => {
      this.state = "suspended";
    });
    resume = vi.fn(async () => {
      this.state = "running";
    });
    createGain() {
      return { connect: vi.fn(), disconnect: vi.fn() };
    }
  }
  vi.stubGlobal("AudioContext", Context);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false })),
  );
  const visible = (show: boolean) => {
    Object.assign(document, { hidden: !show });
    ui.visibility();
  };
  try {
    ui.unlock();
    ui.sync([]);
    const initial = contexts[0]!;
    visible(false);
    expect(initial.suspend).toHaveBeenCalledOnce();
    visible(true);
    initial.currentTime += 0.5;
    await vi.advanceTimersByTimeAsync(1000);
    expect(contexts).toHaveLength(1);
    initial.state = "interrupted";
    visible(false);
    visible(true);
    visible(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(contexts).toHaveLength(2);
    expect(initial.close).toHaveBeenCalledOnce();
    const current = contexts[1]!;
    click("Звук");
    visible(false);
    visible(true);
    ui.unlock();
    await vi.advanceTimersByTimeAsync(1000);
    expect(current.resume).not.toHaveBeenCalled();
    expect(contexts).toHaveLength(2);
    click("Звук");
    expect(current.resume).toHaveBeenCalledOnce();
    visible(true);
    abort.abort();
    await vi.advanceTimersByTimeAsync(1000);
    expect(contexts).toHaveLength(2);
    expect(current.close).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

test("14 purchases leave room for the shop and have their own page counter", () => {
  const owned = items
    .filter((i) => prices.has(i.id))
    .slice(0, 14)
    .map((i) => i.id);
  const { ui, buttons } = setup(JSON.stringify({ owned }));
  ui.choose();
  const next = () => ui.more.dispatchEvent(new Event("click"));
  next();
  ui.categories
    .find((b) => b.title === "Купленные")!
    .dispatchEvent(new Event("click"));
  expect(ui.shopButton.hidden).toBe(false);
  expect(ui.more.textContent).toBe("1/2 ›");
  const visible = () =>
    items.filter((_, i) => !buttons[i + 1]!.hidden).map((i) => i.id);
  expect(visible()).toEqual(owned.slice(0, 12));
  next();
  expect(visible()).toEqual(owned.slice(12));
  next();
  ui.folder.dispatchEvent(new Event("click"));
  expect(ui.more.textContent).toBe("2/2 ›");
  ui.reset();
  ui.choose();
  expect(ui.more.textContent).toBe("1/2 ›");
});

test("coin counter includes rewards and keeps the actual balance during free play", () => {
  const { ui } = setup(JSON.stringify({ coins: 40000 }));
  expect(ui.coins.textContent).toMatch(/^40\s000$/);
  for (let i = 0; i < 8; i++) ui.hit(i * 200);
  expect(ui.coins.textContent).toMatch(/^40\s061$/);
  ui.progress.free = true;
  ui.reset();
  ui.hit(2000);
  expect(ui.coins.textContent).toMatch(/^40\s061$/);
});
