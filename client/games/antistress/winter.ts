// One entry drives the shop, preview, flight timing and in-game hint.
export const winter = {
  mandarin: [7500, 510, "Сначала мандарины, потом заморозка или коза"],
  fireGoat: [20270, 790, "Огненный таран. Остуди козу снегом или душем"],
  cork: [4000, 310, "Пробка намочит перья. Добавь молнию!"],
  snowfall: [5500, 420, "Снег усилит ком. Огонь растопит сугроб"],
  shuba: [6500, 430, "Салат липнет. Смой душем или шампанским"],
  snowRoll: [8000, 580, "Разгони ком по свежему снегу"],
  snowman: [10000, 480, "Разбей снежную броню битой"],
  fir: [12500, 520, "Зажги гирлянду разрядом"],
  skyRocket: [15000, 450, "Запусти ракету под лапы"],
  fairyLights: [
    8500,
    410,
    "Потрескивает и бьёт током. Шампанское усилит разряд",
  ],
  sparklers: [
    6500,
    360,
    "Постепенно поджаривают перья. Потуши снегом или душем",
  ],
  salute: [18000, 560, "Три залпа. По ёлке — золотой финал!"],
} as const;
export function winterItem(id: string) {
  return Object.hasOwn(winter, id)
    ? winter[id as keyof typeof winter]
    : undefined;
}
export class WinterState {
  citrus = 0;
  embers = 0;
  snow = 0;
  wet = 0;
  salad = 0;
  shell = 0;
  tree = 0;
  lightsUntil = 0;
  sparkUntil = 0;
  nextZap = 0;
  nextSinge = 0;
  flashUntil = 0;
  heat = 0;
  tick(now: number) {
    const zap = now < this.lightsUntil && now >= this.nextZap;
    const singe = now < this.sparkUntil && now >= this.nextSinge;
    if (zap) {
      this.flashUntil = now + 220;
      this.nextZap = now + 1450 + Math.random() * 900;
    }
    if (singe) {
      this.heat++;
      this.nextSinge = now + 1150;
    }
    return { zap, singe };
  }
  hit(id: string, category: string | undefined, now: number) {
    if (id === "washer") {
      Object.assign(this, new WinterState());
      return;
    }
    const wire = id === "fairyLights",
      spark = id === "sparklers";
    const water = ["rain", "shower", "spa", "cork"].includes(id);
    const cancelSpark =
      this.sparkUntil > now &&
      (water || category === "cold" || id === "snowfall" || id === "snowman");
    if (cancelSpark) this.sparkUntil = 0;
    if (id === "spa" || id === "shower") this.lightsUntil = this.flashUntil = 0;
    if (wire) {
      if (now >= this.lightsUntil) this.nextZap = now + 1100;
      this.lightsUntil = now + 8200;
    }
    const fire =
      spark ||
      id === "fireGoat" ||
      category === "fire" ||
      id === "skyRocket" ||
      id === "salute" ||
      id === "fireworks";
    const electric = wire || id === "bolt" || category === "electric";
    const live = this.lightsUntil > now;
    const short =
      live &&
      (id === "cork" ||
        id === "rain" ||
        (electric && !wire) ||
        spark ||
        (wire && this.sparkUntil > now));
    if (short || (wire && this.wet > now)) this.nextZap = now;
    const snow = this.snow > now || this.shell > now;
    if (spark && !snow) {
      if (now >= this.sparkUntil) {
        this.heat = 0;
        this.nextSinge = now + 850;
      }
      this.sparkUntil = now + 5700;
    }
    const power = short || (this.wet > now && electric);
    const lights = this.tree > now && (electric || fire);
    const wash =
      this.salad > now && ["shower", "rain", "spa", "cork"].includes(id);
    const smash =
      this.shell > now &&
      (category === "melee" || category === "hands" || category === "bombs");
    const frozenFruit = this.citrus > now && category === "cold";
    const caramel = this.citrus > now && fire;
    const quench =
      this.embers > now &&
      ["rain", "shower", "snowfall", "cork", "ice"].includes(id);
    if (caramel || frozenFruit || wash || id === "shower") this.citrus = 0;
    if (quench) this.embers = 0;
    if (fire) this.snow = this.shell = this.wet = 0;
    if (power) this.wet = 0;
    if (lights) this.tree = 0;
    if (wash) this.salad = 0;
    if (smash) this.shell = 0;
    if (id === "snowfall") this.snow = now + 7300;
    if (id === "snowman") this.shell = now + 4700;
    if (id === "fir") this.tree = now + 6500;
    if (id === "cork" && !power) this.wet = now + 6500;
    if (id === "shuba") this.salad = now + 6500;
    if (id === "mandarin") this.citrus = now + 6400;
    if (id === "fireGoat" && !snow) this.embers = now + 5900;
    if (caramel) return "caramel";
    if (frozenFruit) return "sorbet";
    if ((cancelSpark && !power && !wash) || quench) return "quench";
    if (lights) return "finale";
    if (power) return "charge";
    if (wash) return "rinse";
    if (smash) return "shatter";
    if (fire && snow) return "steam";
    if (id === "snowRoll" && snow) {
      this.snow = this.shell = 0;
      return "avalanche";
    }
    return undefined;
  }
}
export type WinterCombo = ReturnType<WinterState["hit"]>;
export const winterNames: Record<NonNullable<WinterCombo>, string> = {
  caramel: "Цукаты",
  sorbet: "Мандариновый лёд",
  quench: "Парилка",
  finale: "Ёлочка, гори",
  charge: "Брызги тока",
  rinse: "Шуба смыта",
  shatter: "Снежный нокаут",
  steam: "С лёгким паром",
  avalanche: "Лавина",
};
