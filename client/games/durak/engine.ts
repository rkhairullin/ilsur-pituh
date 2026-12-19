export const suits = ["hearts", "clubs", "diamonds", "spades"];
export const ranks = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];
export const pack = Array.from({ length: 36 }, (_, i) => i);
export const suit = (c: number) => Math.floor(c / 9);
export const rank = (c: number) => c % 9;
export const file = (c: number) =>
  "/durak/" + suits[suit(c)] + "-" + ranks[rank(c)] + ".webp";
export const name = (c: number) =>
  ["6", "7", "8", "9", "10", "В", "Д", "К", "Т"][rank(c)]! + "♥♣♦♠"[suit(c)];
export function shuffle(random = Math.random) {
  const a = [...pack];
  for (let i = 35; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export type Side = 0 | 1;
export const other = (i: Side): Side => (i === 0 ? 1 : 0);
export type State = {
  hands: [number[], number[]];
  deck: number[];
  trump: number;
  attack: Side;
  table: number[];
  out: number[];
  limit: number;
  known: number[];
  taking: number;
  result: Side | "draw" | null;
};
export function deal(cards = shuffle()): State {
  const hands: [number[], number[]] = [[], []];
  for (let i = 0; i < 12; i++) hands[i % 2]!.push(cards[i]!);
  const trump = suit(cards[35]!);
  const low = (i: Side) =>
    Math.min(...hands[i].filter((c) => suit(c) === trump));
  return {
    hands,
    deck: cards.slice(12),
    trump,
    attack: low(1) < low(0) ? 1 : 0,
    table: [],
    out: [],
    limit: 6,
    known: [],
    taking: 0,
    result: null,
  };
}
export function defending(s: State) {
  return !s.taking && s.table.length % 2 === 1;
}
export function turn(s: State) {
  return defending(s) ? other(s.attack) : s.attack;
}
export const pass = -1;
export function moves(s: State) {
  if (s.result !== null) return [];
  const hand = s.hands[turn(s)];
  if (!s.table.length) return [...hand];
  const top = s.table.at(-1)!;
  const count = s.taking
    ? s.table.length - Math.floor(s.taking / 2)
    : s.table.length / 2;
  const allowed = defending(s)
    ? hand.filter((c) =>
        suit(c) === suit(top) ? c > top : suit(c) === s.trump,
      )
    : count >= s.limit
      ? []
      : hand.filter((c) => s.table.some((t) => rank(t) === rank(c)));
  return [...allowed, pass];
}
export function play(s: State, c: number) {
  if (!moves(s).includes(c)) throw Error("Недопустимый ход");
  if (c !== pass) {
    const h = s.hands[turn(s)];
    h.splice(h.indexOf(c), 1);
    if (turn(s) === 0) s.known = s.known.filter((x) => x !== c);
    s.table.push(c);
    return;
  }
  if (defending(s)) {
    s.taking = s.table.length;
    return;
  }
  const defender = other(s.attack);
  if (s.taking && defender === 0) s.known = s.known.concat(s.table);
  if (s.taking) s.hands[defender].push(...s.table);
  else s.out.push(...s.table);
  for (const i of [s.attack, defender]) {
    while (s.deck.length && s.hands[i].length < 6)
      s.hands[i].push(s.deck.shift()!);
  }
  if (!s.taking) s.attack = defender;
  s.table = [];
  s.taking = 0;
  s.limit = Math.min(6, s.hands[other(s.attack)].length);
  const [a, b] = s.hands;
  if (!a.length || !b.length) s.result = a.length ? 1 : b.length ? 0 : "draw";
}
// Once the stock is empty all remaining cards follow from the public history.
function search(s: State, depth: number, alpha: number, beta: number): number {
  if (s.result !== null)
    return s.result === "draw"
      ? 0
      : s.result === 1
        ? 500 + depth
        : -500 - depth;
  const value = (i: Side) =>
    s.hands[i].reduce(
      (a, c) => a - 15 + rank(c) + (suit(c) === s.trump ? 6 : 0),
      0,
    );
  if (!depth) return value(1) - value(0);
  const max = turn(s) === 1;
  let best = max ? -Infinity : Infinity;
  for (const c of moves(s)) {
    const child: State = {
      ...s,
      table: [...s.table],
      out: [],
      hands: [[...s.hands[0]], [...s.hands[1]]],
    };
    play(child, c);
    const score = search(child, depth - 1, alpha, beta);
    best = max ? Math.max(best, score) : Math.min(best, score);
    if (max) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}
export function bot(s: State) {
  const hand = s.hands[1],
    choices = moves(s);

  if (choices.length === 1) return choices[0]!;
  const remaining = hand.length + s.hands[0].length;
  if (!s.deck.length && remaining <= 15) {
    const unseen = pack.filter(
      (c) => !hand.includes(c) && !s.out.includes(c) && !s.table.includes(c),
    );
    const depth =
      remaining <= 6 ? 18 : remaining <= 10 ? 11 : remaining <= 12 ? 8 : 6;
    let best = -Infinity,
      pick = choices[0]!;
    for (const c of choices) {
      const copy: State = {
        ...s,
        table: [...s.table],
        hands: [[...unseen], [...hand]],
        out: [],
      };
      play(copy, c);
      const score = search(copy, depth, best, Infinity);
      if (score > best) {
        best = score;
        pick = c;
      }
    }
    return pick;
  }
  if (s.deck.length && s.deck.length <= 8) {
    // Compare each move in the same sample of plausible deals.
    const bottom = s.deck.at(-1)!;
    const unknown = pack.filter(
      (c) =>
        c !== bottom &&
        !hand.includes(c) &&
        !s.known.includes(c) &&
        !s.out.includes(c) &&
        !s.table.includes(c),
    );
    let seed = hand.reduce((v, c) => (v * 31 + c) | 0, 1);
    const totals = choices.map(() => 0);
    for (let k = 0; k < 24; k++) {
      for (let i = unknown.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = seed % (i + 1);
        [unknown[i], unknown[j]] = [unknown[j]!, unknown[i]!];
      }
      const split = s.deck.length - 1;
      choices.forEach((c, i) => {
        const copy: State = {
          ...s,
          deck: [...unknown.slice(0, split), bottom],
          hands: [s.known.concat(unknown.slice(split)), [...hand]],
          table: [...s.table],
          out: [],
        };
        play(copy, c);
        for (let step = 0; step < 70 && copy.result === null; step++)
          play(copy, greedy(copy));
        totals[i]! += copy.result === 1 ? 1 : copy.result === 0 ? -1 : 0;
      });
    }
    return choices[totals.indexOf(Math.max(...totals))]!;
  }
  return greedy(s);
}
function greedy(s: State) {
  const choices = moves(s),
    hand = s.hands[turn(s)];
  const cost = (c: number) => {
    if (c === pass)
      return defending(s) ? (s.table.length > 1 ? 40 : 21) : s.taking ? 14 : 12;
    const trump = suit(c) === s.trump;
    const pairs = hand.filter((x) => rank(x) === rank(c)).length - 1;
    const invites = s.table.some((x) => rank(x) === rank(c)) ? 0 : 2;
    return (
      rank(c) +
      (trump ? (s.deck.length > 5 ? 12 : 8) : 0) +
      (defending(s) ? invites : -pairs * 1.5)
    );
  };
  return choices.sort((a, b) => cost(a) - cost(b))[0]!;
}
