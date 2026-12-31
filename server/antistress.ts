import { registerProgress } from "./antistress-progress.js";
import type { DatabaseSync } from "node:sqlite";
import type { FastifyInstance } from "fastify";
export type AntistressRecord = {
  player_id: number;
  nickname: string;
  place: number;
  hits: number;
  points: number;
  meters: number;
  combo: number;
  achievements: number;
};

const badges = new Set([
  "mix",
  "combo",
  "ten",
  "date",
  "closet",
  "encore",
  "variety",
  "feast",
  "snow",
  "midnight",
]);

export function registerAntistress(app: FastifyInstance, db: DatabaseSync) {
  registerProgress(app, db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS antistress_sessions (
      run TEXT PRIMARY KEY,
      player_id INTEGER NOT NULL REFERENCES players(id),
      hits INTEGER NOT NULL,
      points INTEGER NOT NULL,
      meters INTEGER NOT NULL,
      combo INTEGER NOT NULL,
      badges TEXT NOT NULL,
      updated INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS antistress_by_player ON antistress_sessions(player_id);
  `);
  // A checkpoint replaces the cumulative values of one visit, never increments them.
  const save = db.prepare(`
    INSERT INTO antistress_sessions VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(run) DO UPDATE SET
      hits=excluded.hits, points=excluded.points, meters=excluded.meters,
      combo=excluded.combo, badges=excluded.badges, updated=excluded.updated
    WHERE player_id=excluded.player_id AND hits<=excluded.hits
      AND points<=excluded.points AND meters<=excluded.meters AND combo<=excluded.combo
      AND NOT EXISTS(SELECT value FROM json_each(antistress_sessions.badges)
                     EXCEPT SELECT value FROM json_each(excluded.badges))
      AND (hits<excluded.hits OR meters<excluded.meters OR json_array_length(badges)<json_array_length(excluded.badges))
  `);
  const owner = db.prepare(
    "SELECT 1 FROM antistress_sessions WHERE run=? AND player_id=?",
  );
  app.post<{
    Params: { run: string };
    Body: {
      player: number;
      hits: number;
      points: number;
      meters: number;
      combo: number;
      badges: string[];
    };
  }>(
    "/api/games/antistress/sessions/:run",
    { bodyLimit: 1024 },
    async (request, reply) => {
      const { run } = request.params;
      const body = request.body;
      if (!body || !/^[a-f0-9]{32}$/.test(run)) return reply.code(400).send();
      if (body.player !== request.player!.id) return reply.code(403).send();
      const { hits, points, meters, combo, badges: earned } = body;
      if (
        ![hits, points, meters, combo].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ) ||
        hits > 10_000_000 ||
        meters > 1_000_000 ||
        combo > hits ||
        (hits > 0 && combo === 0) ||
        points < hits + (combo * (combo - 1)) / 2 ||
        points > hits * combo - (combo * (combo - 1)) / 2 ||
        !Array.isArray(earned) ||
        earned.some((id) => !badges.has(id)) ||
        new Set(earned).size !== earned.length ||
        !(hits || meters || earned.length)
      )
        return reply.code(400).send();
      const saved = save.run(
        run,
        body.player,
        hits,
        points,
        meters,
        combo,
        JSON.stringify(earned),
        Date.now(),
      );
      if (!saved.changes && !owner.get(run, body.player))
        return reply.code(409).send();
      return reply.code(204).send();
    },
  );

  const ranking = db.prepare(`
    WITH totals AS (
      SELECT player_id, SUM(hits) AS hits, SUM(points) AS points,
          MAX(combo) AS combo, SUM(meters) AS meters, MAX(updated) AS finishedAt
      FROM antistress_sessions GROUP BY player_id
    ), ranked AS (
      SELECT *, ROW_NUMBER() OVER (ORDER BY points DESC, combo DESC, hits ASC, player_id) AS place
      FROM totals WHERE hits>0 OR meters>0
    )
    SELECT ranked.*, players.nickname,
      (SELECT COUNT(DISTINCT b.value) FROM antistress_sessions s, json_each(s.badges) b
       WHERE s.player_id=ranked.player_id) AS achievements
    FROM ranked JOIN players ON players.id=ranked.player_id
    WHERE place<=? OR player_id=? ORDER BY place
  `);
  return (limit: number, player = 0) => {
    const rows = ranking.all(limit, player) as AntistressRecord[];
    return {
      top: rows.slice(0, limit),
      personal: rows.find((row) => row.player_id === player),
    };
  };
}
