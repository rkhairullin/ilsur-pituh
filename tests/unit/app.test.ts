import { afterEach, expect, test, vi } from "vitest";
import { createApp } from "../../server/app.js";

const apps: ReturnType<typeof createApp>[] = [];
afterEach(async () => {
  await Promise.all(apps.map((app) => app.close()));
  apps.length = 0;
});

test("serves health, page and stylesheet; rejects missing routes", async () => {
  const app = createApp({
    password: "test-pass",
    databasePath: ":memory:",
    secureCookie: false,
  });
  apps.push(app);
  expect((await app.inject("/antistress/")).statusCode).toBe(302);
  const health = await app.inject("/api/health");
  expect(health.statusCode).toBe(200);
  expect(health.json()).toEqual({ status: "ok" });
  const page = await app.inject("/login");
  expect(page.statusCode).toBe(200);
  expect(page.headers["content-type"]).toContain("text/html");
  expect(page.body).toContain("<title>Ильсур</title>");
  expect(page.body).toContain("<button>Войти</button>");
  expect(page.body).toContain('<label>Логин <input name="nickname"');
  expect(page.body).toContain('<label>Пароль <input name="password"');
  expect(page.body).not.toContain("<h1");
  expect(page.body).not.toContain("<img");
  const css = await app.inject("/games/ilsur-lovit-chleny/style.css");
  expect(css.statusCode).toBe(200);
  expect(css.headers["content-type"]).toContain("text/css");
  for (const path of [
    "/games/ilsur-lovit-chleny/index.html",
    "/missing",
    "/package.json",
    "/.env",
  ]) {
    expect((await app.inject(path)).statusCode).toBe(404);
  }
});

test.each([
  ["development", 302],
  ["production", 302],
] as const)("antistress requires login in %s", async (mode, expected) => {
  vi.stubEnv("ANTISTRESS_DEV", undefined);
  vi.stubEnv("NODE_ENV", mode);
  vi.resetModules();
  try {
    const { createApp } = await import("../../server/app.js");
    const app = createApp({
      password: "test-pass",
      databasePath: ":memory:",
      secureCookie: false,
    });
    apps.push(app);
    for (const path of ["/antistress/", "/antistress/instructions"]) {
      const res = await app.inject(path);
      expect(res.statusCode).toBe(expected);
      expect(res.headers.location).toBe(
        "/login?returnTo=" + encodeURIComponent(path),
      );
    }
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
