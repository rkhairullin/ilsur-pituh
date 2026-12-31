import { attacks } from "./arsenal.js";

const pairs = [
  ["ice", "hammer", "Ледокол"],
  ["water", "bolt", "Короткое замыкание"],
  ["storm", "egg", "Омлет в вихре"],
  ["spring", "gravity", "На орбиту"],
  ["clone", "blast", "Цепная реакция"],
  ["mini", "vacuum", "Карманный петух"],
  ["oil", "heels", "Скользкий подиум"],
  ["aubergine", "giant", "Баклажанище"],
  ["muscle", "love", "Сила любви"],
  ["closet", "party", "Танцы в шкафу"],
  ["dream", "ring", "Горько!"],
  ["clone", "match", "Двойное свидание"],
  ["apocalypse", "blackhole", "Сингулярность любви"],
] as const;

const aliases = new Map(
  Object.entries({
    shower: "water",
    rain: "water",
    wave: "water",
    spa: "water",
    vortex: "storm",
    wand: "mini",
    butter: "oil",
    disco: "party",
    peach: "blast",
    grenade: "blast",
  }),
);
function ingredient(id: string) {
  const attack = attacks.get(id);
  if (attack?.category === "electric") return "bolt";
  if (attack?.action === "blast") return "blast";
  if (attack?.action === "freeze") return "ice";
  if (attack?.action === "grow") return "giant";
  return aliases.get(id) ?? id;
}

const events = ["Лунная гравитация", "Сверхтяжесть", "Пружинный пол"] as const;
export class Absurdity {
  constructor(private readonly onFull?: () => void) {}
  private previous?: string;
  private last = 0;
  private combo = "";
  private comboEnd = 0;
  private end = 0;
  private event?: (typeof events)[number];
  value = 0;

  hit(id: string, now: number, effectCombo?: string) {
    this.update(now);
    const key = ingredient(id);
    const pair =
      now - this.last <= 8000 &&
      pairs.find(
        ([a, b]) =>
          (this.previous === a && key === b) ||
          (this.previous === b && key === a),
      );
    const combo = effectCombo || (pair && pair[2]);
    this.previous = combo ? undefined : key;
    this.last = now;
    if (combo) {
      this.combo = combo;
      this.comboEnd = now + 2000;
    }
    if (!this.event) {
      this.value = Math.min(100, this.value + (combo ? 25 : 5));
      if (this.value === 100) {
        this.onFull?.();
        this.event = events[Math.floor(Math.random() * events.length)];
        this.end = now + 15000;
        this.previous = undefined;
      }
    }
    return !!combo;
  }

  update(now: number) {
    if (this.event && now >= this.end) {
      this.event = this.previous = undefined;
      this.comboEnd = 0;
      this.value = 0;
    }
  }
  label(now: number) {
    const title = this.event
      ? this.event + " · " + Math.ceil((this.end - now) / 1000) + " с"
      : "Абсурд · " + this.value + "%";
    return now < this.comboEnd ? this.combo + "! " + title : title;
  }
  get gravity() {
    return this.event === events[0] ? 5 : this.event === events[1] ? 30 : 15;
  }
  get rebound() {
    return this.event === events[2] ? 7 : 0;
  }
}
