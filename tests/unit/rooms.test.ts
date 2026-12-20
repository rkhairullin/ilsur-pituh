import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect, vi, afterEach } from "vitest";
import { createApp } from "../../server/app.js";
import { room, seat, play, choices } from "../../server/pituhopoly/room.js";
afterEach(() => {
  vi.restoreAllMocks();
});
test("invite, private seats, retry, concurrent commands and reconnect", async () => {
  const dir = mkdtempSync(join(tmpdir(), "room-"));
  const databasePath = join(dir, "db.sqlite");
  const app = createApp({
    databasePath,
    password: "test-password",
    secureCookie: false,
  });
  try {
    const guests = await Promise.all(
      ["Коля", "Рома", "Витя", "Дима", "Саша"].map(async (nickname) => {
        const response = await app.inject({
          url: "/login",
          method: "POST",
          payload: new URLSearchParams({
            nickname,
            password: "test-password",
          }).toString(),
          headers: { "content-type": "application/x-www-form-urlencoded" },
        });
        return {
          cookie: String(response.headers["set-cookie"]).split(";")[0]!,
          token: crypto.randomUUID(),
        };
      }),
    );
    let id = "missing";
    const send = (i: number, command: unknown, version = 0, extra = {}) =>
      app.inject({
        url: "/api/pituhopoly/room",
        method: "POST",
        headers: { cookie: guests[i]!.cookie },
        payload: { id, command, version, token: guests[i]!.token, ...extra },
      });
    expect((await send(0, "poll")).statusCode).toBe(404);
    for (const extra of [{ token: 1 }, { token: "bad" }, { id: 1 }])
      expect((await send(0, "poll", 0, extra)).statusCode).toBe(400);
    expect(
      (
        await app.inject({
          url: "/api/pituhopoly/room",
          method: "POST",
          headers: { cookie: guests[0]!.cookie },
        })
      ).statusCode,
    ).toBe(400);
    id = (await send(0, "classic")).json().id;
    expect((await send(1, "poll")).statusCode).toBe(403);
    expect((await send(1, "ready")).statusCode).toBe(403);
    expect(
      (await send(0, "join", 0, { token: crypto.randomUUID() })).statusCode,
    ).toBe(409);
    expect((await send(0, "start")).statusCode).toBe(409);
    expect((await send(0, 1)).statusCode).toBe(409);
    expect((await send(1, "join")).json().who).toBe(1);
    expect((await send(1, "leave", 1)).statusCode).toBe(204);
    id = (await send(0, "quick")).json().id;
    for (let i = 1; i < 4; i++)
      expect((await send(i, "join")).json().who).toBe(i);
    expect((await send(4, "join")).statusCode).toBe(409);
    for (let i = 0; i < 4; i++)
      expect((await send(i, "ready", 3 + i)).statusCode).toBe(200);
    expect((await send(0, "start", 7)).json().game.phase).toBe("roll");
    expect((await send(1, "roll", 8)).statusCode).toBe(409);
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 20000);
    const rolled = await send(0, "roll", 8);
    expect(rolled.json().online).toEqual([true, false, false, false]);
    expect((await send(0, "roll", 8)).statusCode).toBe(409);
    expect((await send(0, "join")).json().game).toEqual(rolled.json().game);
    const other = new DatabaseSync(databasePath);
    try {
      other
        .prepare("UPDATE pituhopoly_rooms SET revision=revision+1 WHERE id=?")
        .run(id);
      expect((await send(0, "end", 9)).statusCode).toBe(409);
    } finally {
      other.close();
    }
  } finally {
    await app.close();
    rmSync(dir, { recursive: true });
  }
});
function setup() {
  const r = room("Хозяин", true, 0);
  r.players.push(seat("Гость"));
  r.phase = "roll";
  return r;
}
test("turn authority, estate actions, fees, rent, timeout and final standings", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const r = setup();
  const run = (command: string) => play(r, r.turn, command, 0);
  expect(await run("end")).toBe(false);
  expect(await run("roll")).toBe(true);
  expect(r.dice).toEqual([1, 1]);
  expect(choices(r)).toHaveLength(1);
  expect(await run("Купить:2")).toBe(true);
  expect(await run("Купить:2")).toBe(false);
  await run("end");
  await run("roll");
  expect(r.players.map((p) => p.money)).toEqual([1428, 1492]);
  expect(await run("Сделка:2")).toBe(true);
  expect(r.assets[1]!.owner).toBe(1);
  r.round = 20;
  await run("end");
  expect(r.phase).toBe("done");
  expect(await run("roll")).toBe(false);
  const q = setup();
  q.quick = false;
  q.round = 21;
  q.players[0]!.skip = true;
  await play(q, 0, "roll", 0);
  expect(q.turn).toBe(1);
  await play(q, 1, "roll", 0);
  expect(q.players[1]!.money).toBe(1485);
  q.assets[0]!.owner = 1;
  expect(await play(q, 0, "timeout", 10)).toBe(false);
  expect(await play(q, 0, "timeout", 120000)).toBe(true);
  expect(q.assets[0]!.owner).toBe(-1);
  expect(q.victors).toEqual(["Хозяин"]);
});
test("lobby permissions, leave and skipping a bankrupt seat", async () => {
  const r = room("A", false, 0);
  expect(await play(r, 0, "start", 0)).toBe(false);
  r.players.push(seat("B"), seat("C"), seat("D"));
  expect(await play(r, 1, "start", 0)).toBe(false);
  expect(await play(r, 0, "start", 0)).toBe(false);
  r.phase = "roll";
  await play(r, 1, "leave", 0);
  expect(r.turn).toBe(0);
  expect(await play(r, 1, "roll", 0)).toBe(false);
  await play(r, 0, "leave", 0);
  expect(r.turn).toBe(2);
});
test("crossing start, automatic casino and bankruptcy on rent", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const r = setup();
  r.players[0]!.position = 22;
  await play(r, 0, "roll", 1);
  expect(r.players[0]!.money).toBe(1700);
  await play(r, 0, "end", 1);
  r.players[1]!.position = 7;
  await play(r, 1, "roll", 1);
  expect(r.players[1]!.money).toBe(1680);
  await play(r, 1, "end", 1);
  r.players[0]!.money = 0;
  r.assets[1]!.owner = 1;
  await play(r, 0, "roll", 1);
  expect(r.victors).toEqual(["Гость"]);
});
test.each([2, 4])(
  "all %i players finish 20 rounds with consistent assets",
  async (count) => {
    const r = setup();
    while (r.players.length < count)
      r.players.push(seat("Игрок " + r.players.length));
    vi.spyOn(Math, "random").mockReturnValue(0);
    let commands = 0;
    while (r.phase !== "done" && commands++ < 300) {
      if (r.phase === "roll")
        expect(await play(r, r.turn, "roll", commands)).toBe(true);
      else {
        const buy = choices(r).find((x) => x.label === "Купить");
        if (buy)
          expect(await play(r, r.turn, "Купить:" + buy.index, commands)).toBe(
            true,
          );
        expect(await play(r, r.turn, "end", commands)).toBe(true);
      }
    }
    expect(r.round).toBe(21);
    expect(r.victors.length).toBeGreaterThan(0);
    expect(r.assets.some((e) => e.owner >= 0)).toBe(true);
  },
);
test("logged-out invite keeps the exact room through authentication", async () => {
  const app = createApp({
    databasePath: ":memory:",
    password: "test-password",
    secureCookie: false,
  });
  try {
    const url = "/pituhopoly/friends?room=" + crypto.randomUUID();
    expect((await app.inject(url)).headers.location).toBe(
      "/login?returnTo=" + encodeURIComponent(url),
    );
    const response = await app.inject({
      method: "POST",
      url: "/login",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams({
        nickname: "Друг",
        password: "test-password",
        returnTo: url,
      }).toString(),
    });
    expect(response.headers.location).toBe(url);
  } finally {
    await app.close();
  }
});
