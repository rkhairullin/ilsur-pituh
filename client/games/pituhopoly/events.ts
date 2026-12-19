import { pay, type Player, type Estate } from "./economy.js";
export const pride = [
  "Выиграл конкурс на лучший хвост",
  "Папик оплатил такси",
  "Танец клювом стал мемом",
  "Снялся в рекламе перьевых подушек",
  "В сауне нашли твой кошелёк",
  "Продал курс «Кукареку за неделю»",
  "Бармен вернул сдачу за прошлый год",
  "Прайд выбрал тебя лицом парада",
  "Сдал блёстки на переработку",
  "Стал моделью для флюгера",
  "Подписал контракт с Караоке",
  "Золотое яйцо оказалось настоящим",
  "Стриптиз на насесте собрал аншлаг",
  "Сдал гараж под кабаре",
  "Выграл спор о размере гребня",
  "Спонсор подарил сапоги",
  "День рождения Ильсура! Скидываемся",
  "Все купили фото с петухом",
  "Гости платят за вход на пенную вечеринку",
  "Собираем чаевые за бис",
];
export const trouble = [
  "В сауне прорвало трубу",
  "Порвал латекс на шпагате",
  "Петушиный крик после полуночи",
  "Заказал лимузин вместо такси",
  "Уронил телефон в джакузи",
  "Рогами зацепил люстру",
  "Спалил боа бенгальским огнём",
  "Сломал шест на бис",
  "Перепутал шампанское и счёт",
  "Вызвал стилиста для одного пера",
  "Забыл выключить дым-машину",
  "Потерял золотой каблук",
  "Купил фальшивый билет на прайд",
  "Штраф за парковку на сцене",
  "Ремонт крыш после вечеринки",
  "Отмываем блёстки со всех фасадов",
  "Дезинфекция танцполов",
  "Проспал будильник после караоке",
  "Хвост застрял в лифте",
  "Засиделся в гримёрке",
];
export type Prompt = (title: string, options: string[]) => Promise<number>;
export function events(players: Player[], board: Estate[]) {
  const skip = new Set<Player>();
  const random = (n: number) => Math.floor(Math.random() * n);
  return {
    pot: 0,
    skip,
    async land(p: Player, ask: Prompt) {
      const before = p.money;
      let reason = "";
      if (p.position === 12) {
        p.position = (13 + random(12)) % 24;
        if (!p.position) p.money += 200;
        reason = "Дискотека → ";
      }
      const square = p.position;
      const fine = (n: number) => {
        this.pot += pay(p, n, board);
      };
      if (square === 3 || square === 15) {
        const i = random(20);
        if (square === 3) {
          reason += pride[i];
          if (i < 16) p.money += 50 + 10 * i;
          else
            for (const other of players)
              if (other !== p && !other.out) pay(other, 30, board, p);
        } else {
          reason += trouble[i];
          if (i < 14) fine(40 + 10 * i);
          else if (i < 17)
            fine(20 + board.filter((e) => e.owner === p).length * 30);
          else skip.add(p);
        }
      }
      if (square === 6) {
        reason = "Обезьянник";
        if (
          p.money >= 50 &&
          (await ask(reason, ["Штраф 50", "Пропустить ход"])) === 0
        )
          fine(50);
        else skip.add(p);
      }
      if (square === 21) {
        reason += "Общак";
        p.money += this.pot;
        this.pot = 0;
      }
      if (square === 9) {
        reason = "Казино";
        if (
          p.money >= 20 &&
          (await ask("Казино · три одинаковых 200, пара 30", [
            "Крутить за 20",
            "Пас",
          ])) === 0
        ) {
          const reels = Array.from(
            { length: 3 },
            () => ["🍒", "⭐", "🪩", "🍋"][random(4)]!,
          );
          reason = "🎰 " + reels.join(" ");
          p.money += [0, 200, 30, 0][new Set(reels).size]! - 20;
        }
      }
      if (square === 18) {
        const victims = players.filter((x) => x !== p && !x.out);
        const target = victims[random(victims.length)]!;
        const symbols = ["💎", "💎", "👑", "👑"];
        const boxes = Array.from(
          { length: 4 },
          () => symbols.splice(random(symbols.length), 1)[0]!,
        );
        const labels = boxes.map((_, i) => "Сейф " + (i + 1));
        const first = await ask(
          "Ограбление · " + target.name + " · найди пару",
          labels,
        );
        reason += "Сейфы · " + target.name;
        if (first >= 0) {
          const second = await ask(
            "Первый символ " + boxes[first],
            labels.filter((_, i) => i !== first),
          );
          if (second >= 0) {
            const next = boxes.filter((_, i) => i !== first)[second];
            reason += " " + boxes[first] + next;
            if (boxes[first] === next)
              pay(target, Math.min(100, target.money), board, p);
          }
        }
      }
      if (!reason) return "";
      if (skip.has(p)) return reason + " · пропуск хода";
      const change = p.money - before;
      return (
        reason +
        " " +
        (change >= 0 ? "+" : "") +
        change +
        (p.out ? " · банкрот" : "")
      );
    },
  };
}
