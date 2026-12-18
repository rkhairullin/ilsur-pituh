import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("only normal launches show feedback and returning clears it", async () => {
  const start = new EventTarget();
  const loading = { hidden: true };
  const window = new EventTarget();
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      selector === "[data-start-game]" ? start : loading,
  });
  await import("../../client/shared/start-game.js");
  for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
    start.dispatchEvent(Object.assign(new Event("click"), { [key]: true }));
    expect(loading.hidden).toBe(true);
  }
  const cancelled = new Event("click", { cancelable: true });
  cancelled.preventDefault();
  start.dispatchEvent(cancelled);
  expect(loading.hidden).toBe(true);
  start.dispatchEvent(new Event("click"));
  expect(loading.hidden).toBe(false);
  window.dispatchEvent(new Event("pageshow"));
  expect(loading.hidden).toBe(true);
});
