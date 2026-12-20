export const rivals = ["Павлик", "Боря", "Эдик", "Артур", "Феликс"];
export function lineup() {
  const pool = [...rivals];
  return [
    "Ильсур",
    ...Array.from(
      { length: 3 },
      () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!,
    ),
  ];
}
export function player(name: string) {
  return { name, money: 1500, position: 0, out: false };
}
export type Player = ReturnType<typeof player>;
export function estate(price: number, index: number) {
  return {
    price,
    index,
    owner: null as Player | null,
    level: 0,
    pledged: false,
  };
}
export type Estate = ReturnType<typeof estate>;
export function pair(e: Estate, board: Estate[]) {
  return board.find(
    (other) =>
      Math.abs(e.index - other.index) === 1 &&
      other.owner === e.owner &&
      !other.pledged,
  );
}
export function rent(e: Estate, board: Estate[]) {
  if (!e.owner || e.pledged) return 0;
  const base = e.price / 10;
  return (
    base * (e.level ? [0, 3, 7, 15, 30][e.level]! : pair(e, board) ? 2 : 1)
  );
}
export function value(e: Estate) {
  return e.price + e.level * 100 - (e.pledged ? e.price / 2 : 0);
}
export function wealth(p: Player, board: Estate[]) {
  return board.reduce(
    (sum, e) => sum + (e.owner === p ? value(e) : 0),
    p.money,
  );
}
export function sellPrice(e: Estate) {
  return (e.pledged ? 0 : e.price / 2) + 50 * e.level;
}
export function offer(e: Estate) {
  return value(e) * 2;
}
export function actions(p: Player, e: Estate, board: Estate[]) {
  if (p.out) return [];
  if (e.owner !== p) {
    const cost = e.owner ? offer(e) : e.price;
    return p.money >= cost
      ? [
          {
            label: e.owner ? "Сделка" : "Купить",
            cost,
            apply() {
              if (e.owner) e.owner.money += cost;
              e.owner = p;
              p.money -= cost;
            },
          },
        ]
      : [];
  }
  const options = [
    {
      label: "Продать",
      cost: -sellPrice(e),
      apply() {
        p.money += sellPrice(e);
        e.owner = null;
        e.level = 0;
        e.pledged = false;
      },
    },
  ];
  const cost = e.pledged ? e.price / 2 : -e.price / 2;
  if (p.money >= cost)
    options.push({
      label: e.pledged ? "Выкупить" : "Заложить",
      cost,
      apply() {
        p.money -= cost;
        e.pledged = !e.pledged;
      },
    });
  if (!e.pledged && pair(e, board) && e.level < 4 && p.money >= 100)
    options.push({
      label: "Улучшить",
      cost: 100,
      apply() {
        e.level++;
        p.money -= 100;
      },
    });
  return options;
}
export function pay(
  p: Player,
  amount: number,
  board: Estate[],
  recipient?: Player,
) {
  const owned = board
    .filter((e) => e.owner === p)
    .sort((a, b) => a.price - b.price);
  for (const e of owned) {
    if (p.money >= amount) break;
    if (!e.pledged) actions(p, e, board)[1]!.apply();
  }
  for (const e of owned) {
    if (p.money >= amount) break;
    actions(p, e, board)[0]!.apply();
  }
  const paid = Math.min(p.money, amount);
  p.money -= paid;
  if (recipient) recipient.money += paid;
  p.out = paid < amount;
  return paid;
}
export function wants(p: Player, e: Estate, board: Estate[]) {
  const completes = board.some(
    (x) => x.owner === p && Math.abs(x.index - e.index) === 1,
  );
  switch (p.name) {
    case "Павлик":
      return e.price >= 200 || completes;
    case "Эдик":
      return Math.random() < 0.75;
    case "Артур":
      return completes || p.money >= e.price + 200;
    case "Феликс":
      return completes || p.money >= 800;
    default:
      return true;
  }
}
export function winners(
  players: Player[],
  board: Estate[],
  round: number,
  quick: boolean,
) {
  const alive = players.filter((p) => !p.out);
  if (alive.length === 1) return alive;
  if (!quick || round < 20) return [];
  const best = Math.max(...alive.map((p) => wealth(p, board)));
  return alive.filter((p) => wealth(p, board) === best);
}
