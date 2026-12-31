import { test, expect, vi, afterEach } from "vitest";
import { createApp } from "../../server/app.js";
import { loadProgress } from "../../client/games/antistress/cloud.js";
const url = "/api/games/antistress/progress";
const data = {
  coins: 12,
  owned: ["tux"],
  stars: ["pan"],
  wearing: "tux",
  free: false,
  tried: [],
  earned: [],
};
test("shop binds saves to the login and rejects stale or malformed writes", async () => {
  const app = createApp({
    password: "test",
    databasePath: ":memory:",
    secureCookie: false,
  });
  const login = async (nickname: string) => {
    const r = await app.inject({
      method: "POST",
      url: "/login",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams({ nickname, password: "test" }).toString(),
    });
    return "game_session=" + r.cookies[0]!.value;
  };
  try {
    const cookie = await login("Первый");
    const other = await login("Второй");
    const get = async (cookie: string) =>
      (await app.inject({ url, headers: { cookie } })).json();
    const a = "a".repeat(32),
      b = "b".repeat(32);
    const write = async (payload: object = {}, who = cookie) =>
      (
        await app.inject({
          url,
          method: "POST",
          headers: { cookie: who },
          payload: { player: 1, base: "", version: a, data, ...payload },
        })
      ).statusCode;
    expect(await write({}, "")).toBe(401);
    expect(await write({}, other)).toBe(403);
    expect(await write({ version: "bad" })).toBe(400);
    for (const invalid of [
      { coins: -1 },
      { coins: 1.5 },
      { owned: [] },
      { stars: ["pan", "pan"] },
      { free: 1 },
      { earned: ["?"] },
    ])
      expect(await write({ data: { ...data, ...invalid } })).toBe(400);
    expect(await write()).toBe(204);
    expect(await write()).toBe(204);
    expect(await write({ version: b })).toBe(409);
    expect((await get(other)).data).toBeNull();
    expect((await get(await login("первый"))).data).toEqual(data);
    expect(
      await write({
        base: a,
        version: b,
        data: { ...data, coins: 0, stars: [] },
      }),
    ).toBe(204);
    expect(await write()).toBe(409);
    expect((await get(cookie)).data.coins).toBe(0);
  } finally {
    await app.close();
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
test("lost response retries the same version, then sends the latest balance once", async () => {
  vi.useFakeTimers();
  const win = Object.assign(new EventTarget(), { setTimeout, alert: vi.fn() });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", new EventTarget());
  const storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k),
    setItem: (k: string, v: string) => storage.set(k, v),
    removeItem: (k: string) => storage.delete(k),
  });
  const send = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ player: 7, version: "", data }),
    })
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", send);
  const signal = new AbortController().signal;
  const p = await loadProgress(7, signal);
  p.hit(1, "pan");
  p.hit(2, "pan");
  await vi.advanceTimersByTimeAsync(750);
  expect(p.temporary).toBe(true);
  p.hit(3, "pan");
  await vi.advanceTimersByTimeAsync(3000);
  const bodies = send.mock.calls.slice(1).map((c) => JSON.parse(c[1].body));
  expect(bodies[0]).toEqual(bodies[1]);
  expect(bodies[2].base).toBe(bodies[0].version);
  expect(bodies[2].data.coins).toBe(18);
  expect(storage.has("antistress.pending.v1.7")).toBe(false);
  send.mockResolvedValueOnce({ ok: false, status: 409 });
  p.save();
  await vi.advanceTimersByTimeAsync(0);
  expect(win.alert).toHaveBeenCalledOnce();
});
