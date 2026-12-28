import { items } from "./items.js";

export const outfits = [
  ["tux", "Смокинг", 10, "191d39 fff6dd ff426e"],
  ["mint", "Мохито", 25, "086657 41ebaf e4ff85"],
  ["bi", "Би-шик", 40, "dc177b 983bb4 2956ff"],
  ["ice-prince", "Ледяной принц", 60, "4698ff ffffff 8ef7ff"],
  ["tiger", "Тигр на выгуле", 80, "ff922b 27162a ffd977"],
  ["rose", "Дрэг-королева", 100, "82075c ff4bab ffe497"],
  ["night", "После полуночи", 130, "211952 773eee 57ebff"],
  ["gold", "Золотой гребень", 160, "a24808 ffaf14 fff099"],
  ["pride", "Прайд пера", 200, "ff3859 ff922e ffe550 32d674 269dff ab52ff"],
] as const;
export const prices = new Map<string, number>([
  ["dice", 15],
  ["bell", 25],
  ["hen", 40],
  ["vacuum", 60],
  ["mirror", 80],
  ["flock", 120],
  ["acidBath", 300],
  ["mudBath", 350],
  ["mixer", 450],
  ["washer", 400],
  ["press", 500],
  ["cryo", 550],
  ["grinder", 600],
]);
for (const [id, , price] of outfits) prices.set(id, price);
export const badges = [
  ["mix", "Лаборатория", "Попади тремя разными предметами", 15],
  ["combo", "Без антракта", "Собери серию ×8", 25],
  ["ten", "Дегустатор", "Попади десятью разными предметами", 40],
  [
    "date",
    "Это было свидание",
    "Попади стрелой Купидона и поцелуйной базукой",
    35,
  ],
  ["closet", "Каминг-аут из шкафа", "Собери все девять костюмов", 100],
] as const;
const key = "antistress.catalog.v1";
export class Progress {
  coins = 0;
  stars = new Set<string>();
  owned = new Set<string>();
  tried = new Set<string>();
  earned = new Set<string>();
  wearing = "";
  free = false;
  temporary = false;
  #key = key;
  constructor(player?: number) {
    try {
      // Keep the legacy save for its first player, isolate other logins on the same device.
      if (player) {
        const owner = localStorage.getItem(key + ".owner");
        if (!owner) localStorage.setItem(key + ".owner", String(player));
        else if (owner !== String(player)) this.#key = key + "." + player;
      }
      const data = JSON.parse(localStorage.getItem(this.#key) ?? "{}") ?? {};
      const has = (field: string, id: string) =>
        Array.isArray(data[field]) && data[field].includes(id);
      if (Number.isSafeInteger(data.coins) && data.coins > 0)
        this.coins = data.coins;
      this.free = data.free === true;
      for (const id of prices.keys()) if (has("owned", id)) this.owned.add(id);
      for (const { id } of items) {
        if (has("stars", id)) this.stars.add(id);
        if (has("tried", id) && this.unlocked(id)) this.tried.add(id);
      }
      for (const [id] of badges) if (has("earned", id)) this.earned.add(id);
      if (outfits.some(([id]) => id === data.wearing && this.owned.has(id)))
        this.wearing = data.wearing;
    } catch {
      this.temporary = true;
    }
  }
  save() {
    try {
      localStorage.setItem(
        this.#key,
        JSON.stringify(this, (k, v) =>
          k === "temporary" ? undefined : v instanceof Set ? [...v] : v,
        ),
      );
      this.temporary = false;
    } catch {
      this.temporary = true;
    }
  }
  unlocked(id: string) {
    return !prices.has(id) || this.owned.has(id);
  }
  private award(combo: number) {
    const results: string[] = [];
    const conditions = {
      mix: this.tried.size >= 3,
      combo: combo >= 8,
      ten: this.tried.size >= 10,
      date: this.tried.has("love") && this.tried.has("kiss"),
      closet: outfits.every(([id]) => this.owned.has(id)),
    };
    for (const [id, name, , bonus] of badges)
      if (conditions[id] && !this.earned.has(id)) {
        this.earned.add(id);
        this.coins += bonus;
        results.push(name + " +" + bonus);
      }
    this.coins = Math.min(Number.MAX_SAFE_INTEGER, this.coins);
    this.save();
    return results.join(" · ");
  }
  hit(combo: number, id: string) {
    if (this.free || !this.unlocked(id)) return "";
    this.coins += combo;
    if (items.some((i) => i.id === id)) this.tried.add(id);
    return this.award(combo);
  }
  use(id: string) {
    if (!this.unlocked(id)) {
      const price = prices.get(id)!;
      if (this.free || price > this.coins) return "";
      this.coins -= price;
      this.owned.add(id);
    }
    if (outfits.some(([key]) => key === id))
      this.wearing = this.wearing === id ? "" : id;
    return this.award(0);
  }
}
