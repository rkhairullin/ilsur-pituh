import {
  wealth,
  type Estate,
  type Player,
} from "../../../server/pituhopoly/economy.js";
export const chapters = [
  {
    city: "Родной курятник",
    boss: "Боря",
    place: "Клуб «Насест»",
    reward: "Малиновый пиджак",
    goal: "Купи первое заведение",
    story: "Боря скупает гаражи. Пора открыть свой первый клуб!",
  },
  {
    city: "Голубой Оренбург",
    boss: "Феликс",
    place: "Бар «Урал»",
    reward: "Пуховая накидка",
    goal: "Собери два заведения",
    story:
      "На мосту через Урал Феликс развесил пуховые платки. Зажги вторую вывеску на набережной.",
  },
  {
    city: "Москва-Сити",
    boss: "Павлик",
    place: "Башня «Перья»",
    reward: "Деловой костюм",
    goal: "Доведи капитал до 2 000",
    story:
      "Павлик смеётся над твоим бюджетом. Выкупи себе место среди небоскрёбов.",
  },
  {
    city: "Радужный Сочи",
    boss: "Артур",
    place: "Яхт-клуб «Волна»",
    reward: "Морской китель",
    goal: "Собери три заведения",
    story:
      "Артур держит весь пляж. Начни с маленького бара и построй сеть у моря.",
  },
  {
    city: "Питух-Вегас",
    boss: "Эдик",
    place: "Казино «Перо»",
    reward: "Фрак фокусника",
    goal: "Обгони Эдика по капиталу после пяти раундов",
    story: "Эдик ставит на удачу. Докажи, что арендой можно заработать больше.",
  },
  {
    city: "Дубайсур",
    boss: "Павлик",
    place: "Отель «Золотой клюв»",
    reward: "Золотой смокинг",
    goal: "Собери пару и улучши здание",
    story:
      "Павлик приглашает на открытие отеля. Пора устроить собственную премьеру.",
  },
  {
    city: "Райский Прайд",
    boss: "Феликс",
    place: "Дворец облаков",
    reward: "Золотой смокинг и корона",
    goal: "Победи в партии за 20 раундов",
    story:
      "Последняя сцена над облаками. Победитель возглавит парад и станет королём ночной жизни!",
  },
];
export function unlocked(raw: string | null) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= chapters.length ? n : 0;
}
export function goal(
  index: number,
  hero: Player,
  boss: Player,
  board: Estate[],
  round: number,
  won: boolean,
) {
  if (hero.out) return false;
  const owned = board.filter((e) => e.owner === hero);
  switch (index) {
    case 0:
      return owned.length >= 1;
    case 1:
      return owned.length >= 2;
    case 2:
      return wealth(hero, board) >= 2000;
    case 3:
      return owned.length >= 3;
    case 4:
      return round >= 5 && wealth(hero, board) > wealth(boss, board);
    case 5:
      return owned.some((e) => e.level > 0);
    default:
      return won;
  }
}
export const costumes = ["", "🧥", "🧣", "👔", "⚓", "🎩", "🤵", "👑"];
export const trials = [
  ["Лови! Выбери банан среди снарядов", "🍌", "💣", "🧨"],
  [
    "Лабиринт · доберись до звезды<br>🟡 ⬜ 🐷<br>🧱 ⬜ ⭐",
    "→ ↓ →",
    "↓ → →",
    "→ → ↓",
  ],
  [
    "Питушарио · перепрыгни яму перед флагом<br>🐓 🟩 🕳️ 🏁",
    "Шаг · прыжок",
    "Два шага",
    "Шаг · стоп",
  ],
  [
    "Прайд-блоки · закрой пробелы<br>🟪 ⬛ ⬛ ⬛ ⬛ 🟪",
    "🟨🟨🟨🟨",
    "🟦🟦",
    "🟩🟩🟩",
  ],
  ["Дурак · отбей даму пик. Козырь ♥", "6 ♥", "10 ♠", "Т ♣"],
];
export async function challenge(
  index: number,
  ask: (title: string, choices: string[]) => Promise<number>,
) {
  const [text, ...answers] = trials[index % trials.length]!;
  const right = Math.floor(Math.random() * answers.length);
  answers.splice(right, 0, answers.shift()!);
  return (await ask(text!, answers)) === right;
}
