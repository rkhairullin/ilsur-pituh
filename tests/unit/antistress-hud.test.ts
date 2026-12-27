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
  (saved) => {
    const { ui, click, score, abort } = setup(saved, vi.fn(), true);
    expect(score()).toBe("🪙 0  ×0");
    const disconnect = vi.fn(),
      start = vi.fn(),
      stop = vi.fn(),
      close = vi.fn(),
      resume = vi.fn().mockResolvedValue(undefined);
    const bufferStart = vi.fn();
    let state = "suspended";
    const param = {
      cancelScheduledValues: vi.fn(),
      setTargetAtTime: vi.fn(),
      setValueAtTime: vi.fn().mockReturnThis(),
      exponentialRampToValueAtTime: vi.fn().mockReturnThis(),
      linearRampToValueAtTime: vi.fn().mockReturnThis(),
    };
    class Context {
      get state() {
        return state;
      }
      currentTime = 2;
      resume = resume;
      close = close;
      sampleRate = 100;
      createBuffer() {
        return { getChannelData: () => new Float32Array(100) };
      }
      createBufferSource() {
        return { connect: (node: unknown) => node, start: bufferStart, stop };
      }
      createBiquadFilter() {
        return { connect: (node: unknown) => node, frequency: param };
      }
      createGain() {
        return { gain: param, connect: vi.fn(), disconnect };
      }
      createOscillator() {
        return {
          frequency: param,
          connect: (gain: unknown) => gain,
          start,
          stop,
        };
      }
    }
    vi.stubGlobal("AudioContext", Context);
    ui.visibility();
    ui.unlock();
    ui.hit(0);
    expect(start).toHaveBeenCalledWith(2);
    expect(stop).toHaveBeenCalledWith(2.24);
    click("Звук");
    expect(disconnect).toHaveBeenCalledOnce();
    ui.hit(100);
    expect(start).toHaveBeenCalledTimes(1);
    click("Звук");
    expect(resume).toHaveBeenCalledTimes(2);
    ui.cue("poop");
    const envelope = param.linearRampToValueAtTime.mock.calls;
    expect(envelope.length).toBeGreaterThan(3);
    expect(envelope[0]![0]).toBeGreaterThan(envelope.at(-2)![0]);
    expect(envelope.at(-1)).toEqual([0, 2.48]);
    expect(stop).toHaveBeenLastCalledWith(2.48);
    const curves = param.exponentialRampToValueAtTime;
    for (const id of ["kamaz", "clone", "ufo", "crow", "ambulance"]) {
      curves.mockClear();
      start.mockClear();
      ui.cue(id);
      expect(start).toHaveBeenCalledTimes(2);
      const frequencies = curves.mock.calls
        .filter(([value]) => value > 1)
        .map(([value]) => value);
      if (id === "kamaz") expect(frequencies).toContain(48);
      if (id === "clone") expect(frequencies).toContain(630 * 0.46);
      if (id === "ufo")
        expect(frequencies.filter((value) => value === 720)).toHaveLength(12);
      if (id === "crow" || id === "ambulance")
        expect(frequencies.length).toBeGreaterThan(5);
    }
    const profiles = new Set<string>();
    const heavy = items.filter(
      (t) =>
        t.category === "cars" ||
        ["rock", "iceberg", "piano", "anvil", "robot"].includes(t.id),
    );
    for (const tool of heavy) {
      curves.mockClear();
      start.mockClear();
      ui.cue(tool.id + "-approach");
      expect(start).toHaveBeenCalled();
      const before = start.mock.calls.length;
      ui.cue(tool.id);
      expect(start.mock.calls.length).toBeGreaterThan(before);
      profiles.add(JSON.stringify(curves.mock.calls));
    }
    expect(profiles.size).toBe(heavy.length);
    state = "running";
    ui.unlock();
    expect(resume).toHaveBeenCalledTimes(2);
    start.mockClear();
    stop.mockClear();
    ui.cue("unknown");
    expect(stop).toHaveBeenCalledWith(2.24);
    start.mockClear();
    stop.mockClear();
    ui.sync(["storm", "love"]);
    ui.sync(["storm", "love"]);
    expect(start).toHaveBeenCalledTimes(3);
    expect(bufferStart).toHaveBeenLastCalledWith(2);
    ui.sync(["storm"]);
    expect(stop).toHaveBeenCalledTimes(2);
    Object.assign(document, { hidden: true });
    ui.visibility();
    expect(stop).toHaveBeenCalledTimes(4);
    expect(param.setTargetAtTime).toHaveBeenCalledWith(0, 2, 0.009);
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
  expect(new Set(items.map((i) => i.id)).size).toBe(189);
});
test("opening rainbow clears the active tool and returning restores the basic catalog", () => {
  const { ui, buttons } = setup(null);
  ui.choose(items[0]);
  const visible = () => items.filter((_, i) => !buttons[i + 1]!.hidden);
  ui.folder.dispatchEvent(new Event("click"));
  ui.categories.at(-1)!.dispatchEvent(new Event("click"));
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
  expect(ui.more.hidden).toBe(true);
});

test("all 160 main tools and 29 extras are reachable exactly once, including last pages", () => {
  const { ui, buttons } = setup(null);
  ui.choose();
  const seen: string[] = [];
  const counts = [];
  for (const category of ui.categories) {
    expect(category.hidden).toBe(false);
    category.dispatchEvent(new Event("click"));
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
  expect(counts).toEqual([12, 15, 18, 15, 8, 8, 7, 15, 10, 10, 12, 20, 10, 29]);
  expect(new Set(seen).size).toBe(189);
  expect(new Set(items.map((i) => i.name)).size).toBe(189);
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
