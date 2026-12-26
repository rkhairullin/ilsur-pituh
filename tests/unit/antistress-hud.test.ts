import { afterEach, expect, test, vi } from "vitest";
import { hud } from "../../client/games/antistress/hud.js";
import { items } from "../../client/games/antistress/items.js";

afterEach(() => vi.unstubAllGlobals());
function setup(saved: string | null, write = vi.fn(), audio = false) {
  const children: HTMLElement[] = [];
  const node = () =>
    Object.assign(new EventTarget(), {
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
  expect(buttons[1]!.hidden).toBe(false);
  expect(JSON.parse(write.mock.lastCall![1])).toEqual({ coins: 8, stars: [] });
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
    const param = {
      setValueAtTime: vi.fn().mockReturnThis(),
      exponentialRampToValueAtTime: vi.fn().mockReturnThis(),
      linearRampToValueAtTime: vi.fn().mockReturnThis(),
    };
    class Context {
      currentTime = 2;
      resume = resume;
      close = close;
      sampleRate = 100;
      createBuffer() {
        return { getChannelData: () => new Float32Array(100) };
      }
      createBufferSource() {
        return { connect: (node: unknown) => node, start: vi.fn() };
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
  expect(new Set(items.map((i) => i.id)).size).toBe(43);
});
test("opening rainbow clears the active tool and returning restores the basic catalog", () => {
  const { ui, buttons } = setup(null);
  ui.choose(items[0]);
  const visible = () => items.filter((_, i) => !buttons[i + 1]!.hidden);
  ui.folder.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((item) => item.rainbow).slice(0, 12));
  expect(
    visible()
      .slice(0, 4)
      .map((item) => item.id),
  ).toEqual(["penis", "dildo", "poop", "pee"]);
  expect(ui.folder.title).toBe("Основные");
  ui.more.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((item) => item.rainbow).slice(12, 24));
  ui.more.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((i) => i.rainbow).slice(24));
  ui.folder.dispatchEvent(new Event("click"));
  expect(visible()).toEqual(items.filter((item) => !item.rainbow));
  expect(ui.more.hidden).toBe(true);
});
