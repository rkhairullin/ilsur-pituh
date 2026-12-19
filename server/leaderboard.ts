import type { DatabaseSync } from "node:sqlite";

export const durakMinimum = 10;

export type RecordEntry = {
  place: number;
  wins?: number;
  games?: number;
  nickname: string;
  score: number | null;
  caught: number;
  circle: number;
  round: number;
  elapsedMs: number | null;
  encoreLevel: number;
  finishedAt: number;
};

export function createLeaderboard(database: DatabaseSync) {
  database.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS game_rounds (
      id INTEGER PRIMARY KEY,
      game TEXT NOT NULL,
      round_key TEXT NOT NULL,
      player_id INTEGER NOT NULL REFERENCES players(id),
      session_hash TEXT NOT NULL,
      score INTEGER,
      caught INTEGER,
      circle INTEGER NOT NULL DEFAULT 1,
      round INTEGER NOT NULL DEFAULT 1,
      elapsed_ms INTEGER,
      encore_level INTEGER NOT NULL DEFAULT 0,
      finished_at INTEGER,
      UNIQUE (game, round_key)
    );
    CREATE INDEX IF NOT EXISTS game_rounds_rank
      ON game_rounds (game, player_id, score DESC, caught DESC, finished_at, id)
      WHERE finished_at IS NOT NULL;
  `);
  const columns = database
    .prepare("PRAGMA table_info(game_rounds)")
    .all() as Array<{ name: string }>;
  if (!columns.some(({ name }) => name === "circle"))
    database.exec(
      "ALTER TABLE game_rounds ADD COLUMN circle INTEGER NOT NULL DEFAULT 1",
    );
  if (!columns.some(({ name }) => name === "round"))
    database.exec(
      "ALTER TABLE game_rounds ADD COLUMN round INTEGER NOT NULL DEFAULT 1",
    );
  if (!columns.some(({ name }) => name === "elapsed_ms"))
    database.exec("ALTER TABLE game_rounds ADD COLUMN elapsed_ms INTEGER");
  if (!columns.some(({ name }) => name === "encore_level"))
    database.exec(
      "ALTER TABLE game_rounds ADD COLUMN encore_level INTEGER NOT NULL DEFAULT 0",
    );
  const start = database.prepare(`
    INSERT INTO game_rounds (game, round_key, player_id, session_hash)
    VALUES (?, ?, ?, ?) ON CONFLICT (game, round_key) DO NOTHING
  `);
  const owner = database.prepare(`
    SELECT 1 FROM game_rounds
    WHERE game = ? AND round_key = ? AND player_id = ? AND session_hash = ?
  `);
  const finish = database.prepare(`
    UPDATE game_rounds SET score = ?, caught = ?, circle = ?, round = ?, elapsed_ms = ?, encore_level = ?, finished_at = ?
    WHERE game = ? AND round_key = ? AND player_id = ? AND session_hash = ?
      AND finished_at IS NULL
  `);
  const extend = database.prepare(`
    UPDATE game_rounds SET score = ?, caught = ?, elapsed_ms = ?, encore_level = ?, finished_at = ?
    WHERE game = 'ilsur-platformer' AND round_key = ? AND player_id = ? AND session_hash = ?
      AND finished_at IS NOT NULL AND score <= ? AND caught <= ?
      AND elapsed_ms <= ? AND encore_level <= ?
  `);
  const submitted = database.prepare(`
    SELECT score, caught, circle, round, elapsed_ms AS elapsedMs,
      encore_level AS encoreLevel FROM game_rounds
    WHERE game = ? AND round_key = ? AND player_id = ? AND session_hash = ?
  `);
  const rankings = (game: string) =>
    database.prepare(`
    WITH personal AS (
      SELECT *,
        ${
          game === "durak"
            ? `COUNT(*) OVER (PARTITION BY player_id) AS games,
        SUM(score > 50) OVER (PARTITION BY player_id) AS wins,`
            : ""
        }
        ROW_NUMBER() OVER (
        PARTITION BY player_id ORDER BY ${game === "ilsur-pacman" ? "caught DESC, circle DESC, round DESC" : game.startsWith("ilsur-platformer") ? "score DESC, elapsed_ms ASC" : "score DESC, caught DESC"}, finished_at, id
      ) AS result_number
      FROM game_rounds WHERE game = ? AND finished_at IS NOT NULL
    ), ranked AS (
      SELECT ${game === "durak" ? `wins, games, CASE WHEN games >= ${durakMinimum} THEN` : ""}
        ROW_NUMBER() OVER (ORDER BY
          ${game === "durak" ? `(games >= ${durakMinimum}) DESC, 1.0 * wins / games DESC,` : ""}
          ${game === "ilsur-pacman" ? "caught DESC, circle DESC, round DESC" : game.startsWith("ilsur-platformer") ? "score DESC, elapsed_ms ASC" : "score DESC, caught DESC"}, finished_at, personal.id) ${game === "durak" ? "ELSE 0 END" : ""} AS place,
        players.nickname, player_id AS playerId, score, caught, circle, round,
        elapsed_ms AS elapsedMs, encore_level AS encoreLevel,
        finished_at AS finishedAt
      FROM personal JOIN players ON players.id = personal.player_id
      WHERE result_number = 1
    )
    SELECT * FROM ranked WHERE place BETWEEN 1 AND ? OR playerId = ? ORDER BY place
  `);
  const latest = database.prepare(`
    SELECT score, caught, circle, round, elapsed_ms AS elapsedMs,
      encore_level AS encoreLevel FROM game_rounds
    WHERE game = ? AND player_id = ? AND finished_at IS NOT NULL
    ORDER BY finished_at DESC, id DESC LIMIT 1
  `);
  const totals = database.prepare(`
    SELECT COUNT(*) AS games, COALESCE(SUM(score), 0) AS score,
      COALESCE(SUM(caught), 0) AS caught
    FROM game_rounds WHERE game = ? AND player_id = ? AND finished_at IS NOT NULL
  `);

  return {
    start(game: string, key: string, player: number, session: string) {
      start.run(game, key, player, session);
      return Boolean(owner.get(game, key, player, session));
    },
    finish(
      game: string,
      key: string,
      player: number,
      session: string,
      score: number | null,
      caught: number,
      circle = 1,
      round = 1,
      elapsedMs: number | null = null,
      encoreLevel = 0,
    ) {
      const matches = () => {
        const saved = submitted.get(game, key, player, session) as
          | (Pick<
              RecordEntry,
              | "score"
              | "caught"
              | "circle"
              | "round"
              | "elapsedMs"
              | "encoreLevel"
            > & { elapsedMs: number | null })
          | undefined;
        return (
          saved?.score === score &&
          saved?.caught === caught &&
          saved?.circle === circle &&
          saved?.round === round &&
          saved?.elapsedMs === elapsedMs &&
          saved?.encoreLevel === encoreLevel
        );
      };
      if (matches()) return true;
      const now = Date.now();
      const firstSave = finish.run(
        score,
        caught,
        circle,
        round,
        elapsedMs,
        encoreLevel,
        now,
        game,
        key,
        player,
        session,
      );
      if (firstSave.changes === 0 && game === "ilsur-platformer") {
        extend.run(
          score,
          caught,
          elapsedMs,
          encoreLevel,
          now,
          key,
          player,
          session,
          score,
          caught,
          elapsedMs,
          encoreLevel,
        );
      }
      return matches();
    },
    ranking(game: string, limit: number, player = 0) {
      const rows = rankings(game).all(game, limit, player) as Array<
        RecordEntry & { playerId: number }
      >;
      return {
        top: rows.filter((row) => row.place > 0).slice(0, limit),
        personal: rows.find((row) => row.playerId === player),
      };
    },
    latest(game: string, player: number) {
      return latest.get(game, player) as
        | Pick<
            RecordEntry,
            | "score"
            | "caught"
            | "circle"
            | "round"
            | "elapsedMs"
            | "encoreLevel"
          >
        | undefined;
    },
    totals(game: string, player: number) {
      return totals.get(game, player) as {
        games: number;
        score: number;
        caught: number;
      };
    },
  };
}
