import { DatabaseSync } from "node:sqlite";
import { expect, test } from "vitest";
import { createLeaderboard } from "../../server/leaderboard.js";

test("limits the ranking, returns a personal place outside the top, and isolates games", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec(
      "CREATE TABLE players (id INTEGER PRIMARY KEY, nickname TEXT)",
    );
    const insert = database.prepare(
      "INSERT INTO players VALUES (?, ?) ON CONFLICT DO NOTHING",
    );
    const board = createLeaderboard(database);
    for (let player = 1; player <= 22; player++) {
      insert.run(player, `Player ${player}`);
      board.start("arcade", String(player), player, "session");
      board.finish(
        "arcade",
        String(player),
        player,
        "session",
        (23 - player) * 10,
        1,
      );
    }
    board.start("other", "22", 22, "session");
    board.finish("other", "22", 22, "session", 50, 2);
    expect(board.ranking("arcade", 5).top.map(({ place }) => place)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(board.ranking("arcade", 20, 22)).toMatchObject({
      personal: { place: 22, score: 10 },
    });
    expect(board.ranking("arcade", 20, 22).top).toHaveLength(20);
    expect(board.ranking("other", 5, 22)).toMatchObject({
      top: [{ place: 1, score: 50 }],
    });
    board.start("arcade", "later", 22, "session");
    expect(board.latest("arcade", 22)).toEqual({
      score: 10,
      caught: 1,
      circle: 1,
      round: 1,
      elapsedMs: null,
      encoreLevel: 0,
    });
    board.finish("arcade", "later", 22, "session", 0, 0);
    expect(board.latest("arcade", 22)).toEqual({
      score: 0,
      caught: 0,
      circle: 1,
      round: 1,
      elapsedMs: null,
      encoreLevel: 0,
    });
    expect(board.latest("empty", 22)).toBeUndefined();
    expect(board.ranking("arcade", 20, 22).personal?.score).toBe(10);
    expect(board.totals("other", 22)).toEqual({
      games: 1,
      score: 50,
      caught: 2,
    });
    expect(board.ranking("empty", 20)).toEqual({
      top: [],
      personal: undefined,
    });
  } finally {
    database.close();
  }
});

test("ranks Packman by catches, then circle, then round, and keeps the best run per player", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec(
      "CREATE TABLE players (id INTEGER PRIMARY KEY, nickname TEXT)",
    );
    const insert = database.prepare(
      "INSERT INTO players VALUES (?, ?) ON CONFLICT DO NOTHING",
    );
    const board = createLeaderboard(database);
    const save = (
      player: number,
      key: string,
      caught: number,
      circle: number,
      round: number,
    ) => {
      insert.run(player, `Player ${player}`);
      board.start("ilsur-pacman", key, player, "session");
      expect(
        board.finish(
          "ilsur-pacman",
          key,
          player,
          "session",
          null,
          caught,
          circle,
          round,
        ),
      ).toBe(true);
    };
    save(1, "first", 30, 1, 7);
    save(2, "second", 30, 2, 1);
    save(3, "third", 31, 1, 1);
    save(1, "best", 30, 2, 2);
    const ranking = board.ranking("ilsur-pacman", 5, 2);
    expect(
      ranking.top.map(({ playerId, place, circle, round }) => ({
        playerId,
        place,
        circle,
        round,
      })),
    ).toEqual([
      { playerId: 3, place: 1, circle: 1, round: 1 },
      { playerId: 1, place: 2, circle: 2, round: 2 },
      { playerId: 2, place: 3, circle: 2, round: 1 },
    ]);
    expect(ranking.personal).toMatchObject({
      place: 3,
      caught: 30,
      circle: 2,
      round: 1,
    });
    expect(board.latest("ilsur-pacman", 1)).toMatchObject({
      caught: 30,
      circle: 2,
      round: 2,
      score: null,
    });
  } finally {
    database.close();
  }
});

test("sums an encore series and ranks it by total score then elapsed time", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec(
      "CREATE TABLE players (id INTEGER PRIMARY KEY, nickname TEXT)",
    );
    const insert = database.prepare(
      "INSERT OR IGNORE INTO players VALUES (?, ?)",
    );
    const board = createLeaderboard(database);
    const save = (
      player: number,
      key: string,
      score: number,
      elapsedMs: number,
      encoreLevel = 0,
      caught = 0,
    ) => {
      insert.run(player, `Player ${player}`);
      expect(board.start("ilsur-platformer", key, player, "session")).toBe(
        true,
      );
      expect(
        board.finish(
          "ilsur-platformer",
          key,
          player,
          "session",
          score,
          caught,
          1,
          1,
          elapsedMs,
          encoreLevel,
        ),
      ).toBe(true);
    };
    save(1, "alice-slower", 1000, 91_000, 0, 3);
    save(1, "alice-series", 1000, 70_000, 0, 4);
    expect(
      board.finish(
        "ilsur-platformer",
        "alice-series",
        1,
        "session",
        2550,
        9,
        1,
        1,
        150_000,
        2,
      ),
    ).toBe(true);
    expect(
      board.finish(
        "ilsur-platformer",
        "alice-series",
        1,
        "session",
        2550,
        9,
        1,
        1,
        150_000,
        2,
      ),
    ).toBe(true);
    expect(
      board.finish(
        "ilsur-platformer",
        "alice-series",
        1,
        "session",
        1000,
        4,
        1,
        1,
        70_000,
        0,
      ),
    ).toBe(false);
    save(2, "bob", 1000, 80_000, 0, 3);
    save(3, "cara", 1500, 120_000, 0, 4);

    expect(
      board
        .ranking("ilsur-platformer", 10)
        .top.map(({ playerId, place, score, elapsedMs, encoreLevel }) => ({
          playerId,
          place,
          score,
          elapsedMs,
          encoreLevel,
        })),
    ).toEqual([
      {
        playerId: 1,
        place: 1,
        score: 2550,
        elapsedMs: 150_000,
        encoreLevel: 2,
      },
      {
        playerId: 3,
        place: 2,
        score: 1500,
        elapsedMs: 120_000,
        encoreLevel: 0,
      },
      {
        playerId: 2,
        place: 3,
        score: 1000,
        elapsedMs: 80_000,
        encoreLevel: 0,
      },
    ]);
    expect(board.latest("ilsur-platformer", 1)).toMatchObject({
      score: 2550,
      elapsedMs: 150_000,
      encoreLevel: 2,
    });
    expect(board.ranking("ilsur-platformer", 10).top).toHaveLength(3);
    expect(board.totals("ilsur-platformer", 1).games).toBe(2);
    expect(board.ranking("ilsur-lovit-chleny", 10).top).toEqual([]);
  } finally {
    database.close();
  }
});

test("adds progress columns when opening an existing leaderboard database", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec(`CREATE TABLE players (id INTEGER PRIMARY KEY, nickname TEXT);
      CREATE TABLE game_rounds (
        id INTEGER PRIMARY KEY, game TEXT NOT NULL, round_key TEXT NOT NULL,
        player_id INTEGER NOT NULL REFERENCES players(id), session_hash TEXT NOT NULL,
        score INTEGER, caught INTEGER, finished_at INTEGER,
        UNIQUE (game, round_key)
      );`);
    const board = createLeaderboard(database);
    database.prepare("INSERT INTO players VALUES (1, 'Legacy')").run();
    board.start("ilsur-pacman", "new", 1, "session");
    expect(
      board.finish("ilsur-pacman", "new", 1, "session", null, 2, 1, 3),
    ).toBe(true);
    expect(board.ranking("ilsur-pacman", 5).top[0]).toMatchObject({
      circle: 1,
      round: 3,
      elapsedMs: null,
    });
  } finally {
    database.close();
  }
});

test("Durak ranks historical wins from ten finishes, breaking ties by record", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE players (id INTEGER PRIMARY KEY, nickname TEXT)");
    const board = createLeaderboard(db);
    for (const [id, games, wins, best] of [
      [1, 9, 9, 300],
      [2, 10, 6, 200],
      [3, 10, 7, 120],
      [4, 10, 6, 250],
    ] as const) {
      db.prepare("INSERT INTO players VALUES (?,?)").run(id, String(id));
      for (let i = 0; i <= games; i++) {
        const key = id + "-" + i;
        board.start("durak", key, id, "session");
        if (i === games) continue;
        const score = i < wins ? best : i === wins ? 50 : 0;
        board.finish(
          "durak",
          key,
          id,
          "session",
          score,
          score > 50 ? (score - 100) / 10 : 0,
        );
      }
    }
    const history = createLeaderboard(db);
    expect(history.ranking("durak", 5, 1)).toMatchObject({
      personal: { place: 0, games: 9, wins: 9, score: 300 },
      top: [
        { place: 1, wins: 7, score: 120 },
        { place: 2, wins: 6, score: 250 },
        { place: 3, wins: 6, score: 200 },
      ],
    });
    board.finish("durak", "1-9", 1, "session", 0, 0);
    expect(history.ranking("durak", 1, 2)).toMatchObject({
      top: [{ games: 10, wins: 9, score: 300 }],
      personal: { place: 4 },
    });
  } finally {
    db.close();
  }
});
