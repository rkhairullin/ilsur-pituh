import { actions, estate, pay, player, rent, winners } from "./economy.js";
import { events } from "./events.js";
import { tiles, titles } from "./map.js";
export function seat(name: string) {
  return { ...player(name), ready: false, skip: false };
}
export function room(name: string, quick: boolean, now: number) {
  return {
    version: 0,
    quick,
    players: [seat(name)],
    phase: "lobby" as "lobby" | "roll" | "manage" | "done",
    turn: 0,
    round: 1,
    pot: 0,
    changed: now,
    message: "Ждём друзей",
    dice: [0, 0],
    victors: [] as string[],
    assets: tiles.flatMap((price, index) =>
      typeof price === "number"
        ? [{ index, price, owner: -1, level: 0, pledged: false }]
        : [],
    ),
  };
}
export type Room = ReturnType<typeof room>;
export function holdings(r: Room) {
  return r.assets.map((a) => ({
    ...estate(a.price, a.index),
    ...a,
    owner: r.players[a.owner] ?? null,
  }));
}
export function choices(r: Room) {
  const p = r.players[r.turn]!;
  const board = holdings(r);
  return board.flatMap((e) => {
    if (!e.owner && (r.phase !== "manage" || e.index !== p.position)) return [];
    return actions(p, e, board).map((o) => ({
      index: e.index,
      label: o.label,
      cost: o.cost,
    }));
  });
}
export async function play(r: Room, who: number, command: string, now: number) {
  const { players } = r;
  const p = players[who]!;
  if (r.phase === "done" || p.out) return false;
  if (r.phase === "lobby") {
    if (command === "ready") p.ready = !p.ready;
    else if (
      command === "start" &&
      who === 0 &&
      players.length >= 2 &&
      players.every((x) => x.ready)
    ) {
      r.phase = "roll";
      r.message = "Игра началась";
    } else return false;
    return true;
  }
  const board = holdings(r);
  const active = players[r.turn]!;
  const kick = command === "timeout" && now - r.changed >= 120000;
  const depart = command === "leave" || kick;
  if (!depart && r.turn !== who) return false;
  if (depart) {
    const leaver = kick ? active : p;
    leaver.out = true;
    for (const e of board)
      if (e.owner === leaver) Object.assign(e, estate(e.price, e.index));
    r.message = leaver.name + " покидает игру";
  } else if (command === "roll" && r.phase === "roll") {
    if (p.skip) {
      p.skip = false;
      r.message = p.name + " пропускает ход";
    } else {
      r.dice = [
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ];
      p.position += r.dice[0]! + r.dice[1]!;
      if (p.position >= 24) {
        p.position -= 24;
        p.money += 200;
      }
      const event = events(players, board);
      event.pot = r.pot;
      let detail = await event.land(p, async () => 0);
      r.pot = event.pot;
      p.skip = event.skip.has(p);
      const e = board.find((x) => x.index === p.position);
      if (e?.owner && e.owner !== p)
        detail += " Аренда −" + pay(p, rent(e, board), board, e.owner);
      if (!r.quick && r.round > 20 && !p.out)
        detail += " Сбор −" + pay(p, 15 * (r.round - 20), board);
      r.message = p.name + " · " + titles[p.position] + " " + detail;
      if (!p.out) r.phase = "manage";
    }
  } else if (command === "end" && r.phase === "manage") r.phase = "roll";
  else {
    const choice = choices(r).find((x) => x.label + ":" + x.index === command);
    if (!choice) return false;
    const asset = board.find((e) => e.index === choice.index)!;
    actions(p, asset, board)
      .find((o) => o.label === choice.label)!
      .apply();
    r.message = p.name + " · " + choice.label + " · " + titles[choice.index];
  }
  r.assets = board.map((e) => ({ ...e, owner: players.indexOf(e.owner!) }));
  const advance =
    active.out ||
    command === "end" ||
    (command === "roll" && r.phase === "roll");
  if (advance) {
    do {
      r.turn = (r.turn + 1) % players.length;
      if (!r.turn) r.round++;
    } while (players[r.turn]!.out);
    r.phase = "roll";
  }
  const best = winners(players, board, r.round - 1, r.quick);
  if (best.length) {
    r.phase = "done";
    r.victors = best.map((x) => x.name);
  }
  return true;
}
