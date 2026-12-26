import { expect, test } from "vitest";
import { createApp } from "../../server/app.js";

test.each([true, false])(
  "preview needs only a game session (secure %s)",
  async (secureCookie) => {
    const app = createApp({
      password: "test-pass",
      databasePath: ":memory:",
      secureCookie,
    });
    try {
      const url = "/preview/game/";
      const get = (cookie: string) => app.inject({ url, headers: { cookie } });
      for (const cookie of [
        "",
        "preview=" + "a".repeat(64),
        "game_session=expired",
      ]) {
        const guest = await get(cookie);
        expect(guest.statusCode).toBe(302);
        expect(guest.headers.location).toBe(
          "/login?returnTo=%2Fpreview%2Fgame%2F",
        );
      }
      const login = await app.inject({
        method: "POST",
        url: "/login",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        payload:
          "nickname=preview&password=test-pass&returnTo=%2Fpreview%2Fgame%2F",
      });
      expect(login.headers.location).toBe(url);
      const session = "game_session=" + login.cookies[0]!.value;
      for (const cookie of [session, session + "; preview=expired"]) {
        const result = await get(cookie);
        expect(result.statusCode).toBe(200);
        expect(result.headers["cache-control"]).toBe("no-store");
        expect(result.headers["x-robots-tag"]).toBe("noindex");
        expect(result.cookies).toHaveLength(0);
        expect(result.body).toContain("Антистресс");
      }
      expect((await app.inject("/preview/")).headers.location).toBe(url + "#");
    } finally {
      await app.close();
    }
  },
);
