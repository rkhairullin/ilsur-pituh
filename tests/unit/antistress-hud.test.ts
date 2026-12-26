import { afterEach, expect, test, vi } from "vitest";
import { hud } from "../../client/games/antistress/hud.js";
import { items } from "../../client/games/antistress/items.js";

afterEach(() => vi.unstubAllGlobals());
test("combo boundary, camera limits, slow motion and reset with unavailable storage", () => {
  const children: HTMLElement[] = [];
  const node = () =>
    Object.assign(new EventTarget(), {
      append: (child: HTMLElement) => children.push(child),
      remove: vi.fn(),
      setAttribute: vi.fn(),
      classList: { toggle: vi.fn() },
    });
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    createElement: node,
    querySelector: () => ({ insertBefore: vi.fn() }),
  });
  vi.stubGlobal("localStorage", {
    getItem: () => "{",
    setItem: () => {
      throw Error("quota");
    },
  });
  const abort = new AbortController();
  const panel = node() as unknown as HTMLElement;
  const buttons = Array.from(
    { length: items.length + 1 },
    node,
  ) as unknown as HTMLButtonElement[];
  const ui = hud(abort.signal, panel, buttons, vi.fn());
  const click = (name: string) =>
    children.find((b) => b.title === name)!.dispatchEvent(new Event("click"));
  const score = () => children[0]!.textContent;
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
  click("Замедление");
  expect(ui.rate).toBe(0.5);
  click("Скрыть панель");
  expect(panel.hidden).toBe(true);
  ui.hit(5000);
  ui.reset();
  expect(panel.hidden).toBe(false);
  expect(ui.rate).toBe(1);
  expect(ui.angle).toBe(0);
  expect(score()).toBe("🪙 5  ×0");
  abort.abort();
});
