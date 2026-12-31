import { items } from "./items.js";

import { winter } from "./winter.js";
export const outfits = [
  ["tux", "Смокинг", 2000, "191d39 fff6dd ff426e"],
  ["mint", "Мохито", 3500, "086657 41ebaf e4ff85"],
  ["bi", "Би-шик", 5000, "dc177b 983bb4 2956ff"],
  ["ice-prince", "Ледяной принц", 7000, "4698ff ffffff 8ef7ff"],
  ["tiger", "Тигр на выгуле", 8500, "ff922b 27162a ffd977"],
  ["rose", "Дрэг-королева", 10000, "82075c ff4bab ffe497"],
  ["night", "После полуночи", 12500, "211952 773eee 57ebff"],
  ["gold", "Золотой гребень", 18000, "a24808 ffaf14 fff099"],
  ["santa", "Дед Мороз", 15000, "b91032 fff8e2 e52443 ffc44a"],
  ["pride", "Прайд пера", 24000, "ff3859 ff922e ffe550 32d674 269dff ab52ff"],
] as const;
export const prices = new Map<string, number>([
  ["dice", 1500],
  ["bell", 2500],
  ["hen", 4000],
  ["vacuum", 6000],
  ["mirror", 8500],
  ["flock", 11000],
  ["acidBath", 15000],
  ["mudBath", 17500],
  ["mixer", 22500],
  ["washer", 20000],
  ["press", 25000],
  ["cryo", 30000],
  ["grinder", 35000],
]);
for (const [id, [price]] of Object.entries(winter)) prices.set(id, price);
for (const [id, , price] of outfits) prices.set(id, price);
export function catalogPrices(sale: boolean): ReadonlyMap<string, number> {
  return sale ? new Map([...prices.keys()].map((id) => [id, 100])) : prices;
}
export const badges = [
  ["mix", "Лаборатория", "Попади тремя разными предметами", 500],
  ["combo", "Без антракта", "Собери серию ×8", 750],
  ["ten", "Дегустатор", "Попади десятью разными предметами", 1000],
  [
    "date",
    "Это было свидание",
    "Попади стрелой Купидона и поцелуйной базукой",
    750,
  ],
  ["encore", "На бис", "Собери серию ×25", 1500],
  ["variety", "Удиви меня", "Попади 50 разными предметами", 2000],
  [
    "feast",
    "Тазик на двоих",
    "Попади мандаринами, шампанским и селёдкой под шубой",
    2500,
  ],
  [
    "snow",
    "Снежная банда",
    "Попади снегопадом, снежным комом и снеговиком",
    3000,
  ],
  [
    "midnight",
    "Пробило полночь",
    "Попади полночным салютом в костюме Деда Мороза",
    3500,
  ],
  ["closet", "Каминг-аут из шкафа", "Собери все костюмы", 5000],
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
  hasLocal = false;
  onSave?: (data: string, immediate: boolean) => void;
  readonly catalog: ReadonlyMap<string, number>;
  constructor(
    player?: number,
    snapshot?: string,
    sale = globalThis.document?.documentElement?.dataset?.sale === "on",
  ) {
    this.catalog = catalogPrices(sale);
    try {
      // Keep the legacy save for its first player, isolate other logins on the same device.
      if (player) {
        const owner = localStorage.getItem(key + ".owner");
        if (!owner) localStorage.setItem(key + ".owner", String(player));
        else if (owner !== String(player)) this.#key = key + "." + player;
      }
    } catch {
      this.temporary = true;
    }
    try {
      const raw = snapshot ?? localStorage.getItem(this.#key);
      const data = JSON.parse(raw ?? "{}") ?? {};
      this.hasLocal = !!raw;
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
  save(immediate = true) {
    const { coins, stars, owned, tried, earned, wearing, free } = this;
    const json = JSON.stringify({
      coins,
      stars: [...stars],
      owned: [...owned],
      tried: [...tried],
      earned: [...earned],
      wearing,
      free,
    });
    try {
      localStorage.setItem(this.#key, json);
      if (!this.onSave) this.temporary = false;
    } catch {
      this.temporary = true;
    }
    this.onSave?.(json, immediate);
  }

  unlocked(id: string) {
    return !prices.has(id) || this.owned.has(id);
  }
  private award(combo: number, hit?: string) {
    if (this.free) {
      this.save();
      return "";
    }
    const results: string[] = [];
    const conditions = {
      mix: this.tried.size >= 3,
      combo: combo >= 8,
      ten: this.tried.size >= 10,
      date: this.tried.has("love") && this.tried.has("kiss"),
      encore: combo >= 25,
      variety: this.tried.size >= 50,
      feast: ["mandarin", "cork", "shuba"].every((id) => this.tried.has(id)),
      snow: ["snowfall", "snowRoll", "snowman"].every((id) =>
        this.tried.has(id),
      ),
      midnight: hit === "salute" && this.wearing === "santa",
      closet: outfits.every(([id]) => this.owned.has(id)),
    };
    for (const [id, name, , bonus] of badges)
      if (conditions[id] && !this.earned.has(id)) {
        this.earned.add(id);
        this.coins += bonus;
        results.push(name + " +" + bonus);
      }
    this.coins = Math.min(Number.MAX_SAFE_INTEGER, this.coins);
    this.save(!hit || results.length > 0);
    return results.join(" · ");
  }
  hit(combo: number, id: string) {
    if (this.free || !this.unlocked(id)) return "";
    this.coins += combo;
    if (items.some((i) => i.id === id)) this.tried.add(id);
    return this.award(combo, id);
  }
  use(id: string) {
    if (!this.unlocked(id)) {
      const price = this.catalog.get(id)!;
      if (this.free || price > this.coins) return "";
      this.coins -= price;
      this.owned.add(id);
    }
    if (outfits.some(([key]) => key === id))
      this.wearing = this.wearing === id ? "" : id;
    return this.award(0);
  }
}
