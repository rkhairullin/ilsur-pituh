import type { DatabaseSync } from "node:sqlite";
import type { FastifyInstance } from "fastify";

const route = "/api/games/antistress/progress";
type Save = { version: string; data: string };
const token = /^[a-f0-9]{32}$/;
function valid(data: Record<string, unknown>) {
  const id = (v: unknown): v is string =>
    typeof v === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(v);
  return (
    data &&
    Object.keys(data).length === 7 &&
    Number.isSafeInteger(data.coins) &&
    Number(data.coins) >= 0 &&
    typeof data.free === "boolean" &&
    (data.wearing === "" || id(data.wearing)) &&
    ["stars", "owned", "earned", "tried"].every((k) => {
      const list = data[k];
      return (
        Array.isArray(list) &&
        list.length <= 512 &&
        list.every(id) &&
        new Set(list).size === list.length
      );
    }) &&
    (!data.wearing || (data.owned as string[]).includes(data.wearing))
  );
}
export function registerProgress(app: FastifyInstance, db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS antistress_progress (
 player_id INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
 version TEXT NOT NULL, data TEXT NOT NULL)`);
  const read = db.prepare(
    "SELECT version,data FROM antistress_progress WHERE player_id=?",
  );
  const insert = db.prepare(
    "INSERT OR IGNORE INTO antistress_progress VALUES(?,?,?)",
  );
  const update = db.prepare(
    "UPDATE antistress_progress SET version=?,data=? WHERE player_id=? AND version=?",
  );
  app.get(route, async (req) => {
    const player = req.player!.id;
    const row = read.get(player) as Save | undefined;
    return {
      player,
      version: row?.version ?? "",
      data: row ? JSON.parse(row.data) : null,
    };
  });
  app.post<{
    Body: {
      player: number;
      base: string;
      version: string;
      data: Record<string, unknown>;
    };
  }>(route, { bodyLimit: 32768 }, async (req, res) => {
    const player = req.player!.id;
    if (
      req.headers["sec-fetch-site"] === "cross-site" ||
      req.body?.player !== player
    )
      return res.code(403).send();
    const { base, version, data } = req.body;
    if (
      typeof base !== "string" ||
      (base !== "" && !token.test(base)) ||
      typeof version !== "string" ||
      !token.test(version) ||
      base === version ||
      !valid(data)
    )
      return res.code(400).send();
    const json = JSON.stringify(data);
    const result = base
      ? update.run(version, json, player, base)
      : insert.run(player, version, json);
    if (!result.changes) {
      const row = read.get(player) as Save | undefined;
      if (row?.version !== version || row.data !== json)
        return res.code(409).send();
    }
    return res.code(204).send();
  });
}
