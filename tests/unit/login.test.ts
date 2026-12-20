import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { createApp } from "../../server/app.js";
import { readLoginConfig } from "../../server/config.js";

const options = {
  password: "ПаРоль",
  databasePath: ":memory:",
  secureCookie: false,
};
const apps: ReturnType<typeof createApp>[] = [];
function makeApp(overrides = {}) {
  const app = createApp({ ...options, ...overrides });
  apps.push(app);
  return app;
}
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  vi.restoreAllMocks();
});

function enter(
  app: ReturnType<typeof createApp>,
  nickname: string,
  password = options.password,
  cookie = "",
) {
  return app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie },
    payload: new URLSearchParams({ nickname, password }).toString(),
  });
}

test("gates the game, alternate paths and private API", async () => {
  const app = makeApp();
  for (const url of ["/", "/index.html"]) {
    expect((await app.inject(url)).headers.location).toBe("/login");
  }
  expect((await app.inject("/ilsur-lovit-chleny/")).headers.location).toBe(
    "/login?returnTo=%2Filsur-lovit-chleny%2F",
  );
  expect((await app.inject("/%69ndex.html")).headers.location).toBe("/login");
  expect(
    (await app.inject("/ilsur-platformer/boss-preview")).headers.location,
  ).toBe("/login?returnTo=%2Filsur-platformer%2Fboss-preview");
  expect((await app.inject("/api/session")).statusCode).toBe(401);
  expect((await app.inject("/%61pi/session")).statusCode).toBe(401);
  expect((await app.inject("/api/missing")).statusCode).toBe(401);
  expect((await app.inject("/api/health")).statusCode).toBe(200);
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/login",
        headers: { "sec-fetch-site": "cross-site" },
      })
    ).statusCode,
  ).toBe(403);
});

test("validates input and rate-limits incorrect passwords with recovery", async () => {
  let now = 1000;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  const app = makeApp();
  expect((await app.inject({ method: "POST", url: "/login" })).statusCode).toBe(
    400,
  );
  expect(
    (await app.inject({ method: "POST", url: "/login", payload: {} }))
      .statusCode,
  ).toBe(400);
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/login",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        payload: "unrelated=value",
      })
    ).statusCode,
  ).toBe(400);
  for (const [name, password] of [
    [" ", "a"],
    ["x".repeat(33), "a"],
    ["a\u0000b", "a"],
    ["a", ""],
    ["a", "x".repeat(129)],
  ] as const) {
    expect((await enter(app, name, password)).statusCode).toBe(400);
  }
  for (let attempt = 0; attempt < 10; attempt++) {
    const result = await enter(app, "Ринат", "пароль");
    expect(result.statusCode).toBe(401);
    expect(result.body).toContain("Неверный пароль");
  }
  const blocked = await enter(app, "Ринат");
  expect(blocked.statusCode).toBe(429);
  expect(blocked.headers["retry-after"]).toBe("60");
  expect((await app.inject({ method: "POST", url: "/login" })).statusCode).toBe(
    429,
  );
  now += 60_000;
  expect((await enter(app, "Ринат")).statusCode).toBe(303);
});

test("reuses persisted nicknames, escapes markup, rotates and revokes sessions", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ilsur-login-"));
  try {
    const databasePath = join(dir, "db", "game.sqlite");
    const app = makeApp({ databasePath, secureCookie: true });
    const nickname = "<B>Ё & \"' $&</B>";
    const first = await enter(app, `  ${nickname}  `);
    expect(first.statusCode).toBe(303);
    expect(first.headers["set-cookie"]).toContain(
      "HttpOnly; SameSite=Strict; Secure; Max-Age=604800",
    );
    const cookie = String(first.headers["set-cookie"]).split(";")[0]!;
    const headers = { cookie };
    const profile = (await app.inject({ url: "/api/session", headers })).json();
    expect(profile).toEqual({ id: expect.any(Number), nickname });
    const game = await app.inject({ url: "/", headers });
    expect(game.statusCode).toBe(200);
    expect(game.headers["cache-control"]).toBe("no-store");
    expect(game.body).toContain("Ильсур - пИтух");
    expect(game.body).toContain(
      "&lt;B&gt;Ё &amp; &quot;&#39; $&amp;&lt;/B&gt;",
    );
    expect(game.body).toContain('href="/ilsur-lovit-chleny/instructions"');
    expect(game.body).toContain("Пока нет результатов");
    const gamePage = await app.inject({ url: "/ilsur-lovit-chleny/", headers });
    expect(gamePage.statusCode).toBe(200);
    expect(gamePage.headers["cache-control"]).toBe("no-store");
    expect(gamePage.body).toContain("&#60;B&#62;Ё &#38; &#34;&#39;");
    expect(gamePage.body).toContain('href="/"');
    const bossPreview = await app.inject({
      url: "/ilsur-platformer/boss-preview",
      headers,
    });
    expect(bossPreview.statusCode).toBe(200);
    expect(bossPreview.headers["cache-control"]).toBe("no-store");
    expect(bossPreview.body).toContain('data-boss="final"');
    expect(bossPreview.body).toContain(
      'name="robots" content="noindex, nofollow"',
    );
    expect(
      (await app.inject({ url: "/login", headers })).headers.location,
    ).toBe("/");
    expect(
      (
        await app.inject({
          url: "/login?returnTo=%2Filsur-lovit-chleny%2F",
          headers,
        })
      ).headers.location,
    ).toBe("/ilsur-lovit-chleny/");
    expect(
      (
        await app.inject({
          url: "/login?returnTo=%2Filsur-platformer%2Fboss-preview",
          headers,
        })
      ).headers.location,
    ).toBe("/ilsur-platformer/boss-preview");
    expect(
      (await app.inject({ url: "/api/missing", headers })).statusCode,
    ).toBe(404);
    await app.close();
    apps.pop();

    const reopened = makeApp({ databasePath });
    expect(
      (await reopened.inject({ url: "/api/session", headers })).json(),
    ).toEqual(profile);
    const second = await enter(
      reopened,
      nickname.toLowerCase().normalize("NFD"),
      options.password,
      cookie,
    );
    const newCookie = String(second.headers["set-cookie"]).split(";")[0]!;
    expect(newCookie).not.toBe(cookie);
    expect(
      (await reopened.inject({ url: "/api/session", headers })).statusCode,
    ).toBe(401);
    const newHeaders = { cookie: newCookie };
    expect(
      (
        await reopened.inject({ url: "/api/session", headers: newHeaders })
      ).json(),
    ).toEqual(profile);
    const logout = await reopened.inject({
      method: "POST",
      url: "/logout",
      headers: newHeaders,
    });
    expect(logout.headers.location).toBe("/login");
    expect(logout.headers["set-cookie"]).toContain("Max-Age=0");
    expect(
      (await reopened.inject({ url: "/api/session", headers: newHeaders }))
        .statusCode,
    ).toBe(401);
    await reopened.close();
    apps.pop();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("expires a session after seven days", async () => {
  const now = vi.spyOn(Date, "now").mockReturnValue(1000);
  const app = makeApp();
  const result = await enter(app, "Игрок");
  const cookie = String(result.headers["set-cookie"]).split(";")[0]!;
  now.mockReturnValue(1000 + 604800 * 1000);
  expect(
    (await app.inject({ url: "/api/session", headers: { cookie } })).statusCode,
  ).toBe(401);
});

test("a protected game visit returns to the game after login and rejects open redirects", async () => {
  const app = makeApp();
  const login = await app.inject("/login?returnTo=%2Filsur-lovit-chleny%2F");
  expect(login.statusCode).toBe(200);
  expect(login.body).toContain('name="returnTo" value="/ilsur-lovit-chleny/"');
  const result = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Пилот",
      password: options.password,
      returnTo: "/ilsur-lovit-chleny/",
    }).toString(),
  });
  expect(result.statusCode).toBe(303);
  expect(result.headers.location).toBe("/ilsur-lovit-chleny/");
  const invalid = await app.inject(
    "/login?returnTo=https%3A%2F%2Fevil.example",
  );
  expect(invalid.body).toContain('name="returnTo" value="/"');
  const rejected = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Пилот",
      password: "wrong",
      returnTo: "https://evil.example",
    }).toString(),
  });
  expect(rejected.body).toContain('name="returnTo" value="/"');
});

test("requires a configured password", () => {
  expect(() => readLoginConfig({})).toThrow("GAME_PASSWORD");
  expect(() => readLoginConfig({ GAME_PASSWORD: "x".repeat(129) })).toThrow(
    "GAME_PASSWORD",
  );
  expect(readLoginConfig({ GAME_PASSWORD: "x" })).toEqual({
    password: "x",
    databasePath: "./data/game.sqlite",
    secureCookie: false,
  });
  expect(
    readLoginConfig({
      GAME_PASSWORD: "x",
      DATABASE_PATH: "custom",
      NODE_ENV: "production",
    }),
  ).toEqual({ password: "x", databasePath: "custom", secureCookie: true });
});

test("saves a round once, preserves the best result, and persists personal totals", async () => {
  const directory = mkdtempSync(join(tmpdir(), "arcade-results-"));
  const databasePath = join(directory, "game.sqlite");
  const app = makeApp({ databasePath });
  const ranking = "/ilsur-lovit-chleny/rating";
  const path = (id: number) =>
    `/api/games/ilsur-lovit-chleny/rounds/00000000-0000-0000-0000-${String(id).padStart(12, "0")}`;
  const login = async (nickname: string) =>
    String((await enter(app, nickname)).headers["set-cookie"]).split(";")[0]!;
  try {
    const alice = await login("<Alice>");
    const otherSession = await login("<ALICE>");
    const bob = await login("Bob");
    const post = (url: string, cookie: string, payload?: object) =>
      app.inject({ method: "POST", url, headers: { cookie }, payload });
    expect((await app.inject(ranking)).headers.location).toBe("/login");
    expect(
      (await app.inject({ url: ranking, headers: { cookie: alice } })).body,
    ).toContain("У тебя пока нет результата");
    expect((await post(path(1), "", {})).statusCode).toBe(401);
    expect((await post(path(1), alice)).statusCode).toBe(400);
    expect((await post(path(1), alice, [])).statusCode).toBe(400);
    expect((await post(path(1) + "invalid", alice, {})).statusCode).toBe(400);
    expect(
      (await post(path(1), alice, { score: 40, caught: 2 })).statusCode,
    ).toBe(409);
    expect((await post(path(1), alice, {})).statusCode).toBe(204);
    expect((await post(path(1), bob, {})).statusCode).toBe(409);
    expect(
      (await post(path(1), otherSession, { score: 40, caught: 2 })).statusCode,
    ).toBe(409);
    for (const payload of [
      { score: "40", caught: 2 },
      { score: 40, caught: "2" },
      { score: 0.5, caught: 0 },
      { score: 40, caught: 0.5 },
      { score: 11, caught: 1 },
      { score: 0, caught: -1 },
      { score: 0, caught: 1_000_001 },
      { score: 10, caught: 2 },
      { score: 60, caught: 1 },
    ])
      expect((await post(path(1), alice, payload)).statusCode).toBe(400);
    const result = { score: 40, caught: 2 };
    const retries = await Promise.all([
      post(path(1), alice, result),
      post(path(1), alice, result),
    ]);
    expect(retries.map((response) => response.statusCode)).toEqual([204, 204]);
    expect(
      (await post(path(1), alice, { score: 40, caught: 4 })).statusCode,
    ).toBe(409);
    for (const [key, cookie, score, caught] of [
      [2, alice, 10, 1],
      [3, bob, 40, 3],
      [4, alice, 40, 3],
    ] as const) {
      expect((await post(path(key), cookie, {})).statusCode).toBe(204);
      expect(
        (await post(path(key), cookie, { score, caught })).statusCode,
      ).toBe(204);
    }
    const catalog = await app.inject({ url: "/", headers: { cookie: alice } });
    expect(catalog.body).toContain(
      "<li>Bob · Очков: 40 · Членов напихано: 3</li><li>&lt;Alice&gt; · Очков: 40 · Членов напихано: 3</li>",
    );
    const restarted = makeApp({ databasePath });
    const page = await restarted.inject({
      url: ranking,
      headers: { cookie: otherSession },
    });
    expect(page.headers["cache-control"]).toBe("no-store");
    expect(page.body).toContain(
      "<h2>Твоё место</h2><p>Место: 2 · Очков: 40 · Членов напихано: 3</p>",
    );
    expect(page.body).toMatch(
      /Сыграно партий:<\/dt><dd>3<\/dd>\s*<dt>Очков:<\/dt><dd>90<\/dd>\s*<dt>Членов напихано:<\/dt><dd>6/,
    );
  } finally {
    await Promise.all(apps.splice(0).map((running) => running.close()));
    rmSync(directory, { recursive: true, force: true });
  }
});

test("saves Packman progress separately and refreshes both catalog rankings", async () => {
  const app = makeApp();
  const alice = String(
    (await enter(app, "Пакманист")).headers["set-cookie"],
  ).split(";")[0]!;
  const bob = String(
    (await enter(app, "Другой игрок")).headers["set-cookie"],
  ).split(";")[0]!;
  const url = (id: string) =>
    `/api/games/ilsur-pacman/rounds/00000000-0000-0000-0000-${id}`;
  const post = (path: string, cookie: string, payload?: object) =>
    app.inject({ method: "POST", url: path, headers: { cookie }, payload });
  try {
    expect(
      (await app.inject({ url: "/packman/rating", headers: { cookie: alice } }))
        .body,
    ).toContain("У тебя пока нет результата");
    expect((await post(url("000000000001"), alice, {})).statusCode).toBe(204);
    for (const payload of [
      { caught: 2, circle: 0, round: 1 },
      { caught: 2, circle: 1, round: 8 },
      { caught: 2, circle: 1, round: 1.5 },
      { caught: -1, circle: 1, round: 1 },
      { caught: 1, circle: "2", round: 1 },
    ])
      expect((await post(url("000000000001"), alice, payload)).statusCode).toBe(
        400,
      );
    const result = { caught: 120, circle: 3, round: 6 };
    expect((await post(url("000000000001"), alice, result)).statusCode).toBe(
      204,
    );
    expect((await post(url("000000000001"), alice, result)).statusCode).toBe(
      204,
    );
    expect(
      (await post(url("000000000001"), alice, { ...result, round: 5 }))
        .statusCode,
    ).toBe(409);
    expect((await post(url("000000000002"), bob, {})).statusCode).toBe(204);
    expect(
      (
        await post(url("000000000002"), bob, {
          caught: 120,
          circle: 3,
          round: 4,
        })
      ).statusCode,
    ).toBe(204);
    expect((await post(url("000000000003"), alice, {})).statusCode).toBe(204);
    expect(
      (
        await post(
          "/api/games/ilsur-lovit-chleny/rounds/00000000-0000-0000-0000-000000000003",
          alice,
          {},
        )
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await post(
          "/api/games/ilsur-lovit-chleny/rounds/00000000-0000-0000-0000-000000000003",
          alice,
          { score: 40, caught: 2 },
        )
      ).statusCode,
    ).toBe(204);

    const catalog = await app.inject({ url: "/", headers: { cookie: alice } });
    expect(catalog.body).toContain(
      "Пакманист · Членов напихано: 120 · Круг: 3 · Раунд: 6",
    );
    expect(catalog.body).toContain(
      "Пакманист · Очков: 40 · Членов напихано: 2",
    );
    expect(catalog.body).toContain('href="/packman/rating"');

    const rating = await app.inject({
      url: "/packman/rating",
      headers: { cookie: alice },
    });
    expect(rating.body).toContain(
      "Место: 1 · Членов напихано: 120 · Круг: 3 · Раунд: 6",
    );
    expect(rating.body).toContain(
      "Последняя игра · Членов напихано: 120 · Круг: 3 · Раунд: 6",
    );
    expect(rating.body).toContain("Сыграно партий:</dt><dd>1</dd>");
    expect(rating.body).not.toContain("Очков:");
    expect(rating.body).not.toContain("40");
    expect((await post(url("000000000004"), alice, {})).statusCode).toBe(204);
    expect(
      (
        await post(url("000000000004"), alice, {
          caught: 1_000_001,
          circle: 9_000,
          round: 7,
        })
      ).statusCode,
    ).toBe(204);
  } finally {
    await Promise.all(apps.splice(0).map((running) => running.close()));
  }
});

test("saves and ranks platformer campaigns separately by score and time", async () => {
  const app = makeApp();
  const login = async (nickname: string) =>
    String((await enter(app, nickname)).headers["set-cookie"]).split(";")[0]!;
  const alice = await login("Финишер");
  const bob = await login("Быстрый финишер");
  const round = (id: string) =>
    `/api/games/ilsur-platformer/rounds/00000000-0000-4000-8000-${id}`;
  const post = (url: string, cookie: string, payload?: object) =>
    app.inject({ method: "POST", url, headers: { cookie }, payload });

  try {
    expect((await app.inject("/ilsur-platformer/")).headers.location).toBe(
      "/login?returnTo=%2Filsur-platformer%2F",
    );
    const unauthorizedRating = await app.inject("/ilsur-platformer/rating");
    expect(unauthorizedRating.headers.location).toBe("/login");
    expect(
      (
        await app.inject({
          url: "/ilsur-platformer/rating",
          headers: { cookie: alice },
        })
      ).body,
    ).toContain("У тебя пока нет результата");

    const invalidRound = round("000000000001");
    expect(
      (await post(invalidRound, alice, { encoreLevel: 0 })).statusCode,
    ).toBe(204);
    for (const payload of [
      { score: -1, caught: 0, elapsedMs: 1000, encoreLevel: 0 },
      { score: 100, caught: 0, elapsedMs: 0, encoreLevel: 0 },
      { score: 100, caught: 0, elapsedMs: 86_400_001, encoreLevel: 0 },
      { score: "100", caught: 0, elapsedMs: 1000, encoreLevel: 0 },
      { score: 100, caught: 0, elapsedMs: 1.5, encoreLevel: 0 },
      { score: 100, caught: 0, elapsedMs: 1000, encoreLevel: -1 },
    ])
      expect((await post(invalidRound, alice, payload)).statusCode).toBe(400);

    const slow = {
      score: 1000,
      caught: 2,
      elapsedMs: 90_000,
      encoreLevel: 0,
    };
    expect((await post(round("000000000001"), alice, slow)).statusCode).toBe(
      204,
    );
    expect((await post(round("000000000001"), alice, slow)).statusCode).toBe(
      204,
    );
    expect(
      (
        await post(round("000000000001"), alice, {
          ...slow,
          elapsedMs: 80_000,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await post(round("000000000002"), bob, { encoreLevel: 0 })).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000002"), bob, {
          score: 1000,
          caught: 0,
          elapsedMs: 60_000,
          encoreLevel: 0,
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000002"), bob, {
          score: 3000,
          caught: 3,
          elapsedMs: 100_000,
          encoreLevel: 2,
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (await post(round("000000000003"), alice, { encoreLevel: 0 })).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000003"), alice, {
          score: 900,
          caught: 1,
          elapsedMs: 30_000,
          encoreLevel: 0,
        })
      ).statusCode,
    ).toBe(204);

    expect(
      (await post(round("000000000004"), alice, { encoreLevel: 1 })).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000004"), alice, {
          score: 1000,
          caught: 2,
          elapsedMs: 90_000,
          encoreLevel: 0,
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000004"), alice, {
          score: 2300,
          caught: 4,
          elapsedMs: 120_000,
          encoreLevel: 1,
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await post(round("000000000004"), alice, {
          score: 2300,
          caught: 4,
          elapsedMs: 120_000,
          encoreLevel: 1,
        })
      ).statusCode,
    ).toBe(204);

    const catalog = await app.inject({ url: "/", headers: { cookie: alice } });
    expect(catalog.body).toContain('href="/ilsur-platformer/rating"');
    expect(catalog.body).toContain(
      "Быстрый финишер · Очков: 3000 · Время: 01:40 · На бис до уровня 2",
    );
    expect(catalog.body).toContain("На бис до уровня 1");

    const rating = await app.inject({
      url: "/ilsur-platformer/rating",
      headers: { cookie: alice },
    });
    expect(rating.body).toContain(
      "🥇 Быстрый финишер · Очков: 3000 · Время: 01:40 · На бис до уровня 2",
    );
    expect(rating.body).toContain(
      "Место: 2 · Очков: 2300 · Время прохождения: 02:00 · На бис до уровня 1",
    );
    expect(rating.body).toContain(
      "Последняя игра · Очков: 2300 · Время прохождения: 02:00 · На бис до уровня 1",
    );
    expect(rating.body).not.toContain("Членов напихано:");
    expect(rating.body).toContain("<h2>Топ-20</h2>");
    expect(rating.body).not.toContain("На бис · круг");
    expect(rating.body).toContain("Быстрый финишер");
    expect(rating.body).toContain("<h2>Завершено серий</h2><p>3</p>");
  } finally {
    await Promise.all(apps.splice(0).map((running) => running.close()));
  }
});

test("persists total platformer time and uses it to break score ties", async () => {
  const app = makeApp();
  const login = async (nickname: string) =>
    String((await enter(app, nickname)).headers["set-cookie"]).split(";")[0]!;
  const fastPlayer = await login("Быстрый по времени");
  const slowPlayer = await login("Медленный по времени");
  const round = (id: string) =>
    `/api/games/ilsur-platformer/rounds/00000000-0000-4000-8000-${id}`;
  const save = async (cookie: string, id: string, elapsedMs: number) => {
    const url = round(id);
    await app.inject({
      method: "POST",
      url,
      headers: { cookie },
      payload: { encoreLevel: 0 },
    });
    return app.inject({
      method: "POST",
      url,
      headers: { cookie },
      payload: { score: 500, caught: 1, elapsedMs, encoreLevel: 0 },
    });
  };

  expect((await save(fastPlayer, "000000000011", 60_000)).statusCode).toBe(204);
  expect((await save(slowPlayer, "000000000012", 120_000)).statusCode).toBe(
    204,
  );

  const rating = await app.inject({
    url: "/ilsur-platformer/rating",
    headers: { cookie: fastPlayer },
  });
  expect(
    rating.body.indexOf("Быстрый по времени · Очков: 500 · Время: 01:00"),
  ).toBeLessThan(
    rating.body.indexOf("Медленный по времени · Очков: 500 · Время: 02:00"),
  );
});

test("requires login for instructions and returns to them after login", async () => {
  const app = makeApp();
  const url = "/ilsur-lovit-chleny/instructions";
  const guest = await app.inject(url);
  expect(guest.headers.location).toBe(
    `/login?returnTo=${encodeURIComponent(url)}`,
  );
  expect(guest.headers["cache-control"]).toBe("no-store");
  expect(
    (await app.inject("/games/ilsur-lovit-chleny/instructions.html"))
      .statusCode,
  ).toBe(404);

  const login = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Игрок",
      password: options.password,
      returnTo: url,
    }).toString(),
  });
  expect(login.statusCode).toBe(303);
  expect(login.headers.location).toBe(url);
  const cookie = String(login.headers["set-cookie"]).split(";")[0]!;
  const instructions = await app.inject({ url, headers: { cookie } });
  expect(instructions.statusCode).toBe(200);
  expect(instructions.headers["cache-control"]).toBe("no-store");
  expect(instructions.body).toContain('href="/ilsur-lovit-chleny/"');
  expect(instructions.body).toContain("У Ильсура есть право сказать «нет».");
});

test("opens Packman and its instructions after shared login", async () => {
  const app = makeApp();
  expect((await app.inject("/packman/")).headers.location).toBe(
    "/login?returnTo=%2Fpackman%2F",
  );
  const instructionPath = "/packman/instructions";
  expect((await app.inject(instructionPath)).headers.location).toBe(
    `/login?returnTo=${encodeURIComponent(instructionPath)}`,
  );
  expect((await app.inject("/games/packman/index.html")).statusCode).toBe(404);
  expect((await app.inject("/maze/")).statusCode).toBe(404);
  const login = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Игрок",
      password: options.password,
      returnTo: instructionPath,
    }).toString(),
  });
  expect(login.headers.location).toBe(instructionPath);
  const cookie = login.cookies[0]!;
  const maze = await app.inject({
    url: "/packman/",
    headers: { cookie: `${cookie.name}=${cookie.value}` },
  });
  expect(maze.statusCode).toBe(200);
  expect(maze.body).toContain("<h1>Ильсур-Пакман-Членоед</h1>");
  const instructions = await app.inject({
    url: instructionPath,
    headers: { cookie: `${cookie.name}=${cookie.value}` },
  });
  expect(instructions.statusCode).toBe(200);
  expect(instructions.body).toContain('href="/packman/">Начать петушить</a>');
  expect(instructions.body).toContain("Дилдо");
  const directLogin = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Игрок",
      password: options.password,
      returnTo: "/packman/",
    }).toString(),
  });
  expect(directLogin.headers.location).toBe("/packman/");
});

test("opens the third game by private direct link after shared login", async () => {
  const app = makeApp();
  const path = "/ilsur-platformer/";
  const guest = await app.inject(path);
  expect(guest.statusCode).toBe(302);
  expect(guest.headers.location).toBe(
    `/login?returnTo=${encodeURIComponent(path)}`,
  );
  expect(guest.headers["cache-control"]).toBe("no-store");

  const login = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "Игрок платформера",
      password: options.password,
      returnTo: path,
    }).toString(),
  });
  expect(login.statusCode).toBe(303);
  expect(login.headers.location).toBe(path);
  const cookie = login.cookies[0]!;
  const game = await app.inject({
    url: path,
    headers: { cookie: `${cookie.name}=${cookie.value}` },
  });
  expect(game.statusCode).toBe(200);
  expect(game.headers["cache-control"]).toBe("no-store");
  expect(game.body).toContain("<canvas");
  expect(game.body).toContain("Игровой мир платформера с Ильсуром");
  expect(game.body).toContain("<title>Ильсур — Питушарио</title>");

  const catalog = await app.inject({
    url: "/",
    headers: { cookie: `${cookie.name}=${cookie.value}` },
  });
  expect(catalog.statusCode).toBe(200);
  expect(catalog.body).toContain('href="/ilsur-platformer/instructions"');
  expect(catalog.body).toContain("Ильсур — Питушарио");

  expect(
    (await app.inject("/games/ilsur-platformer/index.html")).statusCode,
  ).toBe(404);
});

test("protects the current platformer guide and removes the standalone prehistory", async () => {
  const app = makeApp();
  const path = "/ilsur-platformer/instructions";
  const guest = await app.inject(path);
  expect(guest.statusCode).toBe(302);
  expect(guest.headers.location).toBe(
    `/login?returnTo=${encodeURIComponent(path)}`,
  );
  expect(guest.headers["cache-control"]).toBe("no-store");
  expect((await app.inject("/ilsur-platformer/story")).statusCode).toBe(404);
  const login = await app.inject({
    method: "POST",
    url: "/login",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({
      nickname: "История платформера",
      password: options.password,
      returnTo: path,
    }).toString(),
  });
  expect(login.statusCode).toBe(303);
  expect(login.headers.location).toBe(path);
  const cookie = login.cookies[0]!;
  const instructions = await app.inject({
    url: path,
    headers: { cookie: `${cookie.name}=${cookie.value}` },
  });
  expect(instructions.statusCode).toBe(200);
  expect(instructions.body).toContain("Управление");
  expect(instructions.body).not.toContain("Посмотреть предысторию");
  expect(instructions.body).toContain('href="/ilsur-platformer/"');
  expect(instructions.body).toContain("Начать петушить");
  expect(instructions.body).toContain("жениха Ильсура");
  expect(instructions.body).toContain("Секретные комнаты");
  expect(instructions.body).toContain("10&nbsp;000 бонусных очков");
  expect(instructions.body).toContain("9 минут");
  expect(
    (
      await app.inject({
        url: "/ilsur-platformer/story",
        headers: { cookie: `${cookie.name}=${cookie.value}` },
      })
    ).statusCode,
  ).toBe(404);
});

test("pride pages require login and ranks use lines and score", async () => {
  const app = makeApp();
  const cookie = String(
    (await enter(app, "Диско")).headers["set-cookie"],
  ).split(";")[0]!;
  for (const url of ["/pride/", "/pride/instructions"]) {
    expect((await app.inject(url)).headers.location).toBe(
      "/login?returnTo=" + encodeURIComponent(url),
    );
    expect((await app.inject({ url, headers: { cookie } })).statusCode).toBe(
      200,
    );
  }
  const post = (payload: object) =>
    app.inject({
      method: "POST",
      url: "/api/games/pride/rounds/12345678-1234-1234-1234-123456789abc",
      headers: { cookie },
      payload,
    });
  expect((await post({})).statusCode).toBe(204);
  for (const score of [0, 101, 900])
    expect((await post({ score, caught: 4 })).statusCode).toBe(400);
  expect((await post({ score: 800, caught: 4 })).statusCode).toBe(204);
  const html = (await app.inject({ url: "/pride/rating", headers: { cookie } }))
    .body;
  expect(html).toContain("Диско · Очков: 800 · Линий: 4");
  expect(html).not.toContain("Членов");
});
test("durak pages require login and show personal stats before qualification", async () => {
  const app = makeApp();
  const cookie = String(
    (await enter(app, "Диско")).headers["set-cookie"],
  ).split(";")[0]!;
  for (const url of ["/durak/", "/durak/instructions"]) {
    expect((await app.inject(url)).headers.location).toBe(
      "/login?returnTo=" + encodeURIComponent(url),
    );
    expect((await app.inject({ url, headers: { cookie } })).statusCode).toBe(
      200,
    );
  }
  const post = (payload: object) =>
    app.inject({
      method: "POST",
      url: "/api/games/durak/rounds/12345678-1234-1234-1234-123456789abc",
      headers: { cookie },
      payload,
    });
  expect((await post({})).statusCode).toBe(204);
  for (const payload of [
    { caught: 37, score: 470 },
    { caught: 0, score: 100 },
  ])
    expect((await post(payload)).statusCode).toBe(400);
  for (const score of [0, 101, 900])
    expect((await post({ score, caught: 4 })).statusCode).toBe(400);
  expect((await post({ score: 140, caught: 4 })).statusCode).toBe(204);
  const html = (await app.inject({ url: "/durak/rating", headers: { cookie } }))
    .body;
  expect(html).toContain("100% побед (1 из 1) · Рекорд: 140");
  expect(html).not.toContain("Членов");
});

test("Durak rating and catalog count all finishes beyond ten games", async () => {
  const app = makeApp();
  const cookie = String((await enter(app, "Туз")).headers["set-cookie"]).split(
    ";",
  )[0]!;
  const headers = { cookie };
  const rating = async () =>
    (await app.inject({ url: "/durak/rating", headers })).body;
  expect(await rating()).toContain("0 из 10 партий завершено");
  for (let i = 0; i < 11; i++) {
    const url = "/api/games/durak/rounds/" + crypto.randomUUID();
    for (const payload of [
      {},
      i === 0 ? { score: 210, caught: 11 } : { score: 0, caught: 0 },
    ])
      expect(
        (await app.inject({ method: "POST", url, headers, payload }))
          .statusCode,
      ).toBe(204);
  }
  const html = await rating();
  expect(html).toContain("Место: 1");
  for (const page of [html, (await app.inject({ url: "/", headers })).body])
    expect(page).toContain("Туз · 9,09% побед (1 из 11) · Рекорд: 210");
});
test("Pituhopoly keeps rankings separate and retries idempotent", async () => {
  const app = makeApp();
  const cookie = String(
    (await enter(app, "Империя")).headers["set-cookie"],
  ).split(";")[0]!;
  const headers = { cookie };
  const read = async (url: string) => (await app.inject({ url, headers })).body;
  expect(await read("/pituhopoly/classic/rating")).toContain("Заверши первую");
  for (let i = 0; i < 5; i++) {
    const url = "/api/games/pituhopoly/rounds/" + crypto.randomUUID();
    const post = (payload: object) =>
      app.inject({ url, headers, method: "POST", payload });
    expect((await post({})).statusCode).toBe(204);
    for (const payload of [
      { score: -1, caught: 0 },
      { score: 10, caught: 2 },
    ])
      expect((await post(payload)).statusCode).toBe(400);
    for (let j = 0; j < 2; j++)
      expect((await post({ score: 2000, caught: 1 })).statusCode).toBe(204);
  }
  expect(await read("/pituhopoly/rating")).toContain("Партий — 5 · Побед — 5");
  expect(await read("/pituhopoly/rating")).toContain("Магнат");
  expect(await read("/pituhopoly/classic/rating")).toContain("Партий — 0");
  expect(await read("/pituhopoly/rating")).toContain(
    "Империя · Очков: 2000 · Побед: 1",
  );
});

test.each(["/pituhopoly/", "/pituhopoly/instructions"])(
  "returns to the unlisted game at %s after login",
  async (path) => {
    const app = makeApp();
    expect((await app.inject(path)).headers.location).toBe(
      `/login?returnTo=${encodeURIComponent(path)}`,
    );
    const login = await app.inject({
      method: "POST",
      url: "/login",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams({
        nickname: "Игрок",
        password: options.password,
        returnTo: path,
      }).toString(),
    });
    expect(login.headers.location).toBe(path);
    const cookie = login.cookies[0]!;
    const page = await app.inject({
      url: path,
      headers: { cookie: `${cookie.name}=${cookie.value}` },
    });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("Питухополия");
  },
);
