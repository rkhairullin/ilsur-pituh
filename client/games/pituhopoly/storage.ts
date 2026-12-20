import {
  rivals,
  type Estate,
  type Player,
} from "../../../server/pituhopoly/economy.js";
import type { events } from "../../../server/pituhopoly/events.js";
type Events = ReturnType<typeof events>;
function integer(n: number, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(n) || n < 0 || n > max)
    throw new Error("Некорректный счётчик");
  return n;
}
function flag(b: boolean) {
  if (typeof b !== "boolean") throw new Error("Некорректный флаг");
  return b;
}
export function checkpoint(
  players: Player[],
  board: Estate[],
  state: Events,
  round: number,
  next: number,
  mode: string,
  key: string,
) {
  return {
    players,
    assets: board.map((e) => ({
      owner: players.indexOf(e.owner!),
      level: e.level,
      pledged: e.pledged,
    })),
    pot: state.pot,
    skip: players.map((p) => state.skip.has(p)),
    round,
    next,
    mode,
    key,
  };
}
export function restore(
  raw: string,
  players: Player[],
  board: Estate[],
  state: Events,
) {
  const data: ReturnType<typeof checkpoint> = JSON.parse(raw);
  if (
    data.players.length !== 4 ||
    data.assets.length !== board.length ||
    data.skip.length !== 4 ||
    !["quick", "classic"].includes(data.mode) ||
    !/^[a-f0-9-]{36}$/.test(data.key) ||
    !integer(data.round)
  )
    throw new Error("Неизвестная партия");
  const seats = data.players.map(({ name, money, position, out }, i) => {
    if (i ? !rivals.includes(name) : name !== "Ильсур")
      throw new Error("Неизвестный игрок");
    return {
      name,
      money: integer(money),
      position: integer(position, 23),
      out: flag(out),
    };
  });
  const assets = data.assets.map((e) => ({
    owner: e.owner === -1 ? null : players[integer(e.owner, 3)]!,
    pledged: flag(e.pledged),
    level: integer(e.level, 4),
  }));
  const skip = data.skip.map(flag);
  const next = integer(data.next, 4);
  state.pot = integer(data.pot);
  players.forEach((p, i) => {
    Object.assign(p, seats[i]);
    if (skip[i]) state.skip.add(p);
  });
  board.forEach((e, i) => Object.assign(e, assets[i]));
  return { round: data.round, next, mode: data.mode, key: data.key };
}
