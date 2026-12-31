import { test, expect, vi, afterEach } from "vitest";
import { createApp } from "../../server/app.js";
import { trackRanking } from "../../client/games/antistress/ranking.js";
import { Absurdity } from "../../client/games/antistress/absurdity.js";
import { Progress, badges } from "../../client/games/antistress/progress.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("ranking counts each visit once and isolates players, including after re-login", async () => {
  const app = createApp({
    password: "test",
    databasePath: ":memory:",
    secureCookie: false,
  });
  const login = async (nickname: string) => {
    const res = await app.inject({
      method: "POST",
      url: "/login",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams({ nickname, password: "test" }).toString(),
    });
    return "game_session=" + res.cookies[0]!.value;
  };
  const url = "/antistress/rating";
  const post = (cookie: string, body: object, key = "a".repeat(32)) =>
    app.inject({
      method: "POST",
      url: "/api/games/antistress/sessions/" + key,
      headers: { cookie },
      payload: body,
    });
  const body = {
    player: 1,
    hits: 2,
    combo: 2,
    meters: 0,
    points: 3,
    badges: ["mix"],
  };
  try {
    expect((await app.inject(url)).headers.location).toBe(
      "/login?returnTo=%2Fantistress%2Frating",
    );
    expect((await post("", body)).statusCode).toBe(401);
    const cookie = await login("А<1>");
    const get = (path = url) => app.inject({ url: path, headers: { cookie } });
    expect((await get()).body).toContain("У тебя пока нет результата");
    expect((await post(cookie, body, "wrong")).statusCode).toBe(400);
    for (const patch of [
      { hits: -1 },
      { hits: 0.5 },
      { combo: 0 },
      { combo: 3 },
      { meters: -1 },
      { points: 1 },
      { points: 10 },
      { badges: ["mix", "mix"] },
      { badges: ["bad"] },
      { badges: 1 },
      { hits: 0, combo: 0, points: 0, badges: [] },
    ]) {
      expect((await post(cookie, { ...body, ...patch })).statusCode).toBe(400);
    }
    expect((await post(cookie, body)).statusCode).toBe(204);
    const later = {
      ...body,
      hits: 3,
      combo: 3,
      points: 6,
      meters: 1,
      badges: badges.map(([id]) => id),
    };
    for (const update of [later, later, body])
      expect((await post(cookie, update)).statusCode).toBe(204);
    const other = await login("Б");
    expect((await post(other, body)).statusCode).toBe(403);
    expect((await post(other, { ...body, player: 2 })).statusCode).toBe(409);
    const next = await login("А<1>");
    expect(
      (await post(next, { ...body, meters: 1 }, "b".repeat(32))).statusCode,
    ).toBe(204);
    expect((await get()).body).toContain(
      "Место: 1 · Очков: 9 · Ударов: 5 · Комбо: ×3 · Полных шкал: 2 · Достижений: 10",
    );
    expect((await get("/")).body).toContain(
      "А&lt;1&gt; · Очков: 9 · Ударов: 5",
    );
    for (let i = 2; i <= 24; i++) {
      const user = i === 2 ? other : await login("Петух " + i);
      // Player 1 earned 9 points with 5 hits across two sessions.
      const hits = i === 2 ? 8 : i === 3 ? 9 : i === 4 ? 6 : i + 5;
      const combo = i === 4 ? 3 : 1;
      const points = i === 4 ? 9 : hits;
      expect(
        (
          await post(
            user,
            { ...body, player: i, hits, combo, points },
            String(i).padStart(32, "0"),
          )
        ).statusCode,
      ).toBe(204);
      if (i <= 4) {
        const page = (await get()).body;
        expect(page).toContain("Место: 1 · Очков: 9 · Ударов: 5");
        expect(page).toContain("🥇 А&lt;1&gt;");
        expect((await get("/")).body).toContain(
          "<ol><li>А&lt;1&gt; · Очков: 9 · Ударов: 5</li>",
        );
      }
    }
    const rating = (await get()).body;
    expect(rating).toContain("Место: 21 · Очков: 9 · Ударов: 5");
    expect(rating.match(/<li>/g)).toHaveLength(20);
    expect(rating).toContain("🥇 Петух 24");
    expect((await get("/")).body.match(/<li>/g)).toHaveLength(5);
  } finally {
    await app.close();
  }
});

function setup() {
  vi.useFakeTimers();
  const w = Object.assign(new EventTarget(), { setInterval });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const store = new Map<string, string>();
  const exit = Object.assign(new EventTarget(), { href: "/" });
  const fetch = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("window", w);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("location", { assign: vi.fn() });
  vi.stubGlobal("localStorage", {
    get length() {
      return store.size;
    },
    key: (i: number) => [...store.keys()][i],
    getItem: (k: string) => store.get(k),
    removeItem: (k: string) => store.delete(k),
    setItem: (k: string, v: string) => store.set(k, v),
  });
  const signal = new AbortController();
  const earned = new Set<string>();
  const start = (player = 1) =>
    trackRanking(
      player,
      earned,
      signal.signal,
      exit as unknown as HTMLAnchorElement,
    );
  return { w, doc, store, exit, fetch, signal, earned, start };
}
test("checkpoint at 30s, reset, hidden, reconnect, exit and abort", async () => {
  const { start, fetch, w, doc, exit, signal, store, earned } = setup();
  const stats = start();
  await vi.advanceTimersByTimeAsync(30000);
  expect(fetch).not.toHaveBeenCalled();
  stats.hit(1);
  stats.hit(2);
  stats.hit(1);
  const meter = new Absurdity(() => stats.meters++);
  for (let i = 0; i < 23; i++) meter.hit("hand", i);
  earned.add("mix");
  fetch.mockRejectedValueOnce(new Error("offline"));
  await vi.advanceTimersByTimeAsync(29999);
  expect(fetch).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(store.size).toBe(1);
  const [url, request] = fetch.mock.calls[0]!;
  expect(JSON.parse(request.body)).toEqual({
    hits: 3,
    combo: 2,
    points: 4,
    meters: 1,
    badges: ["mix"],
    player: 1,
  });
  expect(request.keepalive).toBe(true);
  w.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch.mock.calls[1]).toEqual([url, request]);
  expect(store.size).toBe(0);
  stats.hit(2);
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(fetch).toHaveBeenCalledTimes(2);
  doc.hidden = true;
  doc.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(0);
  stats.hit(3);
  exit.dispatchEvent(Object.assign(new Event("click"), { metaKey: true }));
  expect(fetch).toHaveBeenCalledTimes(3);
  exit.dispatchEvent(new Event("click", { cancelable: true }));
  await vi.advanceTimersByTimeAsync(0);
  expect(location.assign).toHaveBeenCalledWith("/");
  expect(fetch).toHaveBeenCalledTimes(4);
  stats.hit(4);
  signal.abort();
  await vi.advanceTimersByTimeAsync(60000);
  expect(fetch).toHaveBeenCalledTimes(5);
});
test("a late response cannot lose a more recent offline snapshot or charge another account", async () => {
  const { start, fetch, store, signal } = setup();
  let done!: (result: { ok: boolean }) => void;
  fetch
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    )
    .mockResolvedValueOnce({ ok: false });
  const stats = start();
  stats.hit(1);
  await vi.advanceTimersByTimeAsync(30000);
  stats.hit(2);
  signal.abort();
  done({ ok: true });
  await vi.advanceTimersByTimeAsync(0);
  expect(JSON.parse([...store.values()][0]!).hits).toBe(2);
  start(2);
  expect(fetch).toHaveBeenCalledTimes(2);
  start();
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch.mock.calls[2]).toEqual(fetch.mock.calls[1]);
  expect(store.size).toBe(0);
});
test("legacy achievements stay with one player", () => {
  setup();
  const p = new Progress(1);
  p.hit(8, "hand");
  expect(new Progress(2).earned.size).toBe(0);
  expect(new Progress(1).earned.has("combo")).toBe(true);
});
test("ignores invalid local keys and does not redirect after leaving the page", async () => {
  const { store, fetch, start, exit, signal } = setup();
  store.set("antistress.pending.1." + "0".repeat(32), "");
  store.set("antistress.pending.1.invalid", "{}");
  const stats = start();
  expect(fetch).not.toHaveBeenCalled();
  stats.hit(1);
  fetch.mockImplementation(() => new Promise(() => {}));
  exit.dispatchEvent(new Event("click", { cancelable: true }));
  signal.abort();
  await vi.advanceTimersByTimeAsync(1600);
  expect(location.assign).not.toHaveBeenCalled();
});
test("menu navigation has a deadline even when storage and network fail", async () => {
  const { start, fetch, exit } = setup();
  vi.stubGlobal("localStorage", undefined);
  const stats = start();
  stats.hit(1);
  fetch.mockImplementation(() => new Promise(() => {}));
  exit.dispatchEvent(new Event("click", { cancelable: true }));
  await vi.advanceTimersByTimeAsync(1499);
  expect(location.assign).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(location.assign).toHaveBeenCalledWith("/");
  expect(fetch).toHaveBeenCalledTimes(1);
});
