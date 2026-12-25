import { createHash } from "node:crypto";
import { expect, test, vi, afterEach } from "vitest";
import { createApp } from "../../server/app.js";

afterEach(() => vi.unstubAllEnvs());
test.each([true, false])(
  "secret preview requires both a valid link and login (secure %s)",
  async (secureCookie) => {
    const key = "a".repeat(64);
    vi.stubEnv(
      "ANTISTRESS_PREVIEW_SHA256",
      createHash("sha256").update(key).digest("hex"),
    );
    const app = createApp({
      password: "test-pass",
      databasePath: ":memory:",
      secureCookie,
    });
    try {
      const post = (url: string, body: string) =>
        app.inject({
          method: "POST",
          url,
          headers: { "content-type": "application/x-www-form-urlencoded" },
          payload: body,
        });
      const get = (cookie: string) =>
        app.inject({ url: "/preview/game/", headers: { cookie } });
      expect((await app.inject("/preview/")).body).toContain("location.hash");
      expect(
        (await app.inject({ method: "POST", url: "/preview/" })).statusCode,
      ).toBe(404);
      for (const input of ["", "key=wrong", "key=" + "b".repeat(64)]) {
        expect((await post("/preview/", input)).statusCode).toBe(404);
      }
      expect((await app.inject("/preview/game/")).statusCode).toBe(404);
      expect((await get("preview=" + "b".repeat(64))).statusCode).toBe(404);
      const granted = await post("/preview/", "key=" + key);
      expect(granted.statusCode).toBe(303);
      expect(granted.headers.location).toBe("/preview/game/");
      expect(granted.cookies[0]).toMatchObject({
        name: "preview",
        httpOnly: true,
        path: "/preview/game/",
        maxAge: 3600,
      });
      expect(Boolean(granted.cookies[0]?.secure)).toBe(secureCookie);
      const cookie = "preview=" + key;
      expect((await get(cookie)).headers.location).toBe(
        "/login?returnTo=%2Fpreview%2Fgame%2F",
      );
      const login = await post(
        "/login",
        "nickname=preview&password=test-pass&returnTo=%2Fpreview%2Fgame%2F",
      );
      expect(login.headers.location).toBe("/preview/game/");
      const session = "game_session=" + login.cookies[0]!.value;
      expect((await get(session)).statusCode).toBe(404);
      const result = await get(session + "; " + cookie);
      expect(result.headers["cache-control"]).toBe("no-store");
      expect(result.body).toContain("Антистресс");
    } finally {
      await app.close();
    }
  },
);

test("default preview rejects a development link", async () => {
  vi.stubEnv("ANTISTRESS_PREVIEW_SHA256", undefined);
  const app = createApp({
    password: "test-pass",
    databasePath: ":memory:",
    secureCookie: true,
  });
  try {
    expect(
      (
        await app.inject({
          url: "/preview/game/",
          headers: { cookie: "preview=" + "a".repeat(64) },
        })
      ).statusCode,
    ).toBe(404);
  } finally {
    await app.close();
  }
});
