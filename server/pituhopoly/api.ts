import { randomUUID, createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { FastifyInstance } from "fastify";
import { room, play, seat, type Room } from "./room.js";
export function registerRooms(app: FastifyInstance, db: DatabaseSync) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS pituhopoly_rooms (id TEXT PRIMARY KEY, revision INTEGER, data TEXT, updated INTEGER)",
  );
  const read = db.prepare("SELECT data FROM pituhopoly_rooms WHERE id=?");
  const insert = db.prepare("INSERT INTO pituhopoly_rooms VALUES (?,0,?,?)");
  const update = db.prepare(
    "UPDATE pituhopoly_rooms SET revision=?,data=?,updated=? WHERE id=? AND revision=?",
  );
  const seen = new Map<string, number>();
  app.post<{
    Body: { id: string; token: string; command: string; version: number };
  }>("/api/pituhopoly/room", { bodyLimit: 512 }, async (req, reply) => {
    const user = req.player!;
    const now = Date.now();
    if (
      req.headers["sec-fetch-site"] === "cross-site" ||
      !req.body ||
      typeof req.body.token !== "string" ||
      !/^[a-f0-9-]{36}$/.test(req.body.token)
    )
      return reply.code(400).send();
    const { command, token, version } = req.body;
    const member = createHash("sha256")
      .update(user.id + ":" + token)
      .digest("hex");
    const make = command === "quick" || command === "classic";
    const id = make ? randomUUID() : req.body.id;
    if (typeof id !== "string") return reply.code(400).send();
    const row = read.get(id) as { data: string } | undefined;
    if (!row && !make) return reply.code(404).send();
    const data: { game: Room; members: string[]; ids: number[] } = row
      ? JSON.parse(row.data)
      : {
          game: room(user.nickname, command === "quick", now),
          members: [member],
          ids: [user.id],
        };
    const r = data.game;
    let who = data.members.indexOf(member);
    if (make) {
      db.prepare("DELETE FROM pituhopoly_rooms WHERE updated<?").run(
        now - 7 * 86400000,
      );
      insert.run(id, JSON.stringify(data), now);
    } else if (command !== "poll" && !(command === "join" && who >= 0)) {
      const revision = r.version;
      if (command === "join") {
        if (
          r.phase !== "lobby" ||
          r.players.length >= 4 ||
          data.ids.includes(user.id)
        )
          return reply.code(409).send();
        who = data.members.length;
        data.members.push(member);
        data.ids.push(user.id);
        r.players.push(seat(user.nickname));
      } else {
        if (who < 0) return reply.code(403).send();
        if (version !== revision || typeof command !== "string")
          return reply.code(409).send();
        if (command === "leave" && r.phase === "lobby") {
          r.players.splice(who, 1);
          data.members.splice(who, 1);
          data.ids.splice(who, 1);
          who = -1;
        } else if (!(await play(r, who, command, now)))
          return reply.code(409).send();
      }
      r.version++;
      r.changed = now;
      if (
        !update.run(r.version, JSON.stringify(data), now, id, revision).changes
      )
        return reply.code(409).send();
    }
    if (who < 0) return reply.code(command === "leave" ? 204 : 403).send();
    for (const [k, v] of seen) if (now - v > 10000) seen.delete(k);
    seen.set(id + member, now);
    return {
      id,
      who,
      game: r,
      online: data.members.map((m) => seen.has(id + m)),
      canTimeout: now - r.changed >= 120000,
    };
  });
}
