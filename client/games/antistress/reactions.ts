import { paintTrauma, detailSize } from "./trauma.js";
import { profile } from "./studio/index.js";
import { attacks } from "./arsenal.js";
import {
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type SkinnedMesh,
  type Camera,
} from "three";
import type { Spot } from "./gestures.js";

import type { WinterCombo } from "./winter.js";
const winterLines: Record<NonNullable<WinterCombo>, string> = {
  caramel: "А я просил без сахара!",
  sorbet: "Сорбет прямо в клюв!",
  quench: "Веник давай!",
  finale: "Ёлочка, гори-и-и!",
  charge: "Так вот откуда искры в бокале!",
  avalanche: "Это уже лавина!",
  steam: "А где мой сугроб?!",
  rinse: "С меня хватит майонеза!",
  shatter: "Снеговик вдребезги!",
};
const lines: Record<string, string[]> = {
  mandarin: ["Мне дольку, а не весь ящик!", "Уже пахнет Новым годом!"],
  fireGoat: ["С кем я вообще забодался?!", "Уберите рогатый обогреватель!"],
  fairyLights: ["Я тебе что, ёлка?!", "Снимите с меня напряжение!"],
  sparklers: ["Пахнет жареным… Это я?!", "Я просил огоньки, а не гриль!"],
  cork: ["За меня уже открыли!", "Бокал-то где?!"],
  snowRoll: ["Я сам теперь начинка!", "Тормози, сугроб!"],
  fir: ["Я просил подарок ПОД ёлку!", "Иголки везде!"],
  snowman: ["Морковка вместо клюва?!", "Весной разбудите!"],
  shuba: ["Шуба есть, где селёдка?", "Майонез в перьях!"],
  salute: ["Ура! А уши где?", "Ку-ка-ре-бах!"],
  skyRocket: ["До звезды и обратно!", "Снимите с орбиты!"],
  snowfall: ["У меня лапы летние!", "Закройте морозилку!"],
  train: ["Я на следующей!", "Билет у контролёра!"],
  ambulance: ["Вот теперь вызывайте вторую!", "Доктор, я плоский?"],
  bike: ["Звони заранее!", "Кто тут без шлема?!"],
  moto: ["Глушитель потерял?!", "Я теперь с пробегом!"],
  taxi: ["Счётчик выключи!", "Я отменил поездку!"],
  tractor: ["Вспахали вместе с грядкой!", "Я вам не картошка!"],
  tank: ["Я теперь блинчик!", "Лапы по швам!"],
  chopper: ["Винт от гребешка убери!", "Заберите меня отсюда!"],
  skate: ["Кто подложил доску?!", "А где скейтер?"],
  piano: ["Фа-диез по голове!", "Тише, я сам спою!"],
  rock: ["Камень с души… на голову!", "Вы меня откопаете?"],
  robot: ["Верните заводские настройки!", "Уберите эту железяку!"],
  iceberg: ["Я же не Титаник!", "Подайте плед!"],
  anvil: ["Подкову забыли!", "Меня в монетку расплющило!"],
  kamaz: ["Номер запомнили?!", "Я же на зелёный!"],
  ufo: ["Передайте, что я не марсианин!", "Земля, приём!"],
  clone: ["Кто из нас теперь главный?", "На троих зерна не хватит!"],
  hands: ["По гребешку не бей!", "Тайм-аут, судья!"],
  melee: ["Всё, сдаю металлолом!", "Кто открыл сарай?!"],
  guns: ["Мишень левее!", "Перья пуленепробиваемые!"],
  bombs: ["Меня до соседей слышно!", "Уши ещё звенят!"],
  electric: ["Теперь я ночник!", "Хвост искрит!"],
  fire: ["Я ещё не гриль!", "Где огнетушитель?!"],
  cold: ["Клюв примёрз!", "Мороз по крыльям!"],
  space: ["Верните гравитацию!", "Земля ушла из-под лап!"],
  nature: ["Прогноз был без осадков!", "Закройте форточку!"],
  cars: ["Права покажи!", "Тут вообще-то переход!"],
  food: ["А вилку дадут?", "На вынос просил!"],
  fun: ["Очень смешно!", "Теперь моя очередь!"],
  birds: ["Свои же!", "Кто тут раскукарекался?!"],
  penis: ["Опять первая серия?!", "Ловить уже не надо!"],
  dildo: ["А гарантия есть?", "Кто включил турборежим?!"],
  poop: ["Я заказывал шоколад!", "Открывай окно!"],
  pee: ["Это точно не лимонад!", "Где тут душ?!"],
  egg: ["Мам, это ты?!", "Я просил всмятку!", "Завтрак на мне!"],
  melon: ["Я косточку проглотил!", "А дыня будет?", "Теперь я полосатый!"],
  pan: ["У меня в голове звонок!", "Я ещё сырой!"],
  love: ["А он симпатичный, кстати…", "Сердце пошло вразнос!"],
  kiss: ["Помада стойкая?", "Только не на паспорт!", "Ещё в левую щёчку!"],
  blast: ["Откуда у тебя танк?!", "А хвост на месте?!"],
  ice: ["Ко-ко-колотун!", "Разморозь к ужину!"],
  bolt: ["Теперь я с зарядкой!", "Искра между нами!"],
  disco: ["Лапки сами!", "Диджей, дай зерна!"],
  spring: ["Я умею летать!", "Посадку отменяем!"],
  storm: ["Кто включил отжим?!", "Перо верните!"],
  shower: ["Смываю улики!", "А полотенце?"],
  spa: ["Вот это антистресс!", "Пузырьки щекочут!"],
  pistol: ["Я тебе не тир!", "Мимо перьев, прошу!"],
  ring: ["Сначала познакомь с мамой!", "А кольцо на лапу?"],
  glam: ["Царь курятника!", "Корона не жмёт!"],
  nails: ["Коготки огонь!", "Френч на все лапки!"],
  mic: ["Ку-ка-ре… где текст?", "Раз, два, ко-ко!"],
  bananas: ["Кто тут натёр паркет?", "Лапы разъезжаются!"],
  hand: ["Эй, я тут главный!", "Лапы прочь!", "Клюну ведь!", "Перья поштучно!"],
};
const groups: Record<string, string> = {
  party: "disco",
  pole: "disco",
  dream: "love",
  match: "love",
  apocalypse: "blast",
  peach: "blast",
  vortex: "storm",
  oil: "bananas",
  gravity: "spring",
  unicorn: "spring",
  heels: "spring",
  prism: "bolt",
  wand: "glam",
};
export function dialogue() {
  const counts = new Map<string, number>();
  let next = 0;
  return (id: string, now: number) => {
    if (now < next) return;
    const group = groups[id] ?? id;
    const key = lines[group] ? group : (attacks.get(id)?.category ?? "hand");
    const phrase = profile(id)?.[4];
    const choices = phrase ? [phrase, ...lines[key]!] : lines[key]!;
    const counter = phrase ? id : key;
    const index = counts.get(counter) ?? 0;
    counts.set(counter, (index + 1) % choices.length);
    next = now + 2100;
    return choices[index];
  };
}
export const recovery = 30000;
const stains: Record<string, string> = {
  penis: "whiteSplash",
  pee: "pee",
  poop: "poop",
  egg: "egg",
  pan: "egg",
  melon: "melon",
  kiss: "kiss",
  love: "kiss",
  blast: "bare",
  apocalypse: "bare",
  storm: "bare",
  vortex: "bare",
  bolt: "soot",
  closet: "soot",
  oil: "soot",
  impact: "soot",
  bat: "bruise",
  fist: "bruise",
  slipper: "bruise",
  muscle: "bruise",
};
const residue: Record<string, string> = {
  winter: "soot",
  hands: "bruise",
  melee: "bruise",
  guns: "soot",
  bombs: "soot",
  fire: "soot",
  cold: "frost",
  electric: "soot",
  cars: "tire",
  nature: "bare",
  birds: "bare",
  food: "cream",
  space: "plasma",
  fun: "bruise",
};
for (const a of attacks.values()) {
  stains[a.id] =
    a.action === "burn"
      ? "soot"
      : a.action === "freeze"
        ? "frost"
        : a.action === "gust"
          ? "bare"
          : residue[a.category]!;
}
Object.assign(stains, {
  mandarin: "syrup",
  fireGoat: "soot",
  cork: "cream",
  shuba: "beetroot",
  snowRoll: "frost",
  snowfall: "frost",
  snowman: "frost",
  fir: "bruise",
  salute: "soot",
  tomato: "sauce",
  pizza: "sauce",
  paintball: "paint",
  berries: "plasma",
  lemon: "syrup",
  honey: "syrup",
  butter: "syrup",
  rain: "frost",
  hail: "frost",
  sand: "syrup",
});
function stamp(kind: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!;
  function oval(color: string, x: number, y: number, w: number, h = w, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    c.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  if (paintTrauma(c, kind)) return texture;
  if (kind === "blood" || kind === "eye" || kind === "ear" || kind === "bone") {
    const shape = (color: string, path: string) => {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    };
    shape(
      "#820d24",
      "M27 42 Q43 31 53 37 Q78 17 94 32 L86 44 Q82 49 83 80 C85 96 71 97 74 81 L71 58 Q55 44 51 68 L49 99 C54 124 29 123 37 100 L36 61 Z",
    );
    shape("#ed233b", "M34 41 Q47 36 67 37 Q45 42 44 58 L42 104 L39 52 Z");
    oval("#ff9090", 42, 107, 3, 5);
    oval("#ac0925", 98, 64, 5, 8);
    if (kind === "bone") {
      for (const [color, w] of [
        ["#612537", 13],
        ["#ffdfaf", 10],
        ["#fff8df", 7],
      ] as const) {
        oval(color, 76, 32, w, 31, 0.81);
        oval(color, 87, 12, w);
        oval(color, 101, 24, w);
      }
      oval("#9c1325", 57, 51, 21, 8, -0.32);
      oval("#ff4350", 51, 50, 13, 3, -0.32);
    }
    if (kind === "eye") {
      oval("#511633", 60, 32, 47, 27, -0.13);
      oval("#210e23", 60, 33, 37, 19, -0.13);
      shape("#c62547", "M52 31 Q89 47 73 82 L63 80 Q75 52 48 37 Z");
      oval("#8e2c47", 69, 87, 30);
      oval("#f5c8bc", 69, 85, 27);
      oval("#fff5df", 65, 80, 22);
      oval("#428b88", 76, 91, 14);
      oval("#21152b", 78, 93, 9);
      oval("#fff", 72, 86, 5);
    }
    if (kind === "ear") {
      shape(
        "#722640",
        "M26 17 Q106 -1 99 47 L79 53 L100 60 Q98 104 57 101 Q17 88 26 17",
      );
      shape("#ec887c", "M32 21 Q95 7 92 42 L61 57 L93 66 Q80 112 46 86 Z");
      shape("#a44456", "M39 30 Q67 14 81 37 L48 57 L65 79 Q42 77 39 30");
      oval("#ffbf96", 68, 72, 18, 7, -0.5);
    }
  } else if (kind === "kiss") {
    c.fillStyle = "#e50850";
    c.fill(
      new Path2D(
        "M5 57 Q42 22 53 31 L64 39 L76 30 Q87 24 123 55 Q96 53 67 63 Q39 54 5 57 M8 62 Q64 79 120 60 Q67 132 8 62",
      ),
    );
    oval("#ff96aa", 46, 81, 12, 3, 0.35);
  } else {
    const color = (
      {
        cream: "#fff2da",
        sauce: "#e03623",
        syrup: "#ffba17",
        paint: "#65e53b",
        beetroot: "#bb175f",
        plasma: "#954bfc",
        frost: "#a8e8ff",
        tire: "#372d32",
        whiteSplash: "#f4f4ec",
        poop: "#713519",
        pee: "#ffbf0c",
        egg: "#fff9e4",
        melon: "#ff3350",
        bare: "#fca98b",
        soot: "#432e29",
        bruise: "#75458c",
      } as Record<string, string>
    )[kind]!;
    if (kind === "tire") {
      for (let i = 0; i < 6; i++)
        for (const side of [-1, 1])
          oval(color, 64 + side * 13, 19 + i * 17, 16, 5, side * 0.44);
    } else {
      if (["sauce", "cream", "paint", "syrup", "beetroot"].includes(kind))
        oval(color, 55, 88, 7, 36);
      oval(color, 64, 63, 43, 36);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        oval(
          color,
          64 + Math.cos(a) * 41,
          63 + Math.sin(a) * 34,
          12 + (i % 6),
          7,
          a,
        );
        if (i % 2) oval(color, 64 + Math.cos(a) * 58, 63 + Math.sin(a) * 54, 4);
      }
      if (kind === "frost" || kind === "plasma")
        for (let i = 0; i < 4; i++)
          oval("#fff", 64, 64, 42, 3, (i * Math.PI) / 4);
    }
    if (kind === "whiteSplash") {
      oval(color, 43, 91, 6, 24);
      oval(color, 77, 94, 5, 30);
      oval("#ffffff", 53, 47, 18, 6, -0.38);
      oval("#d5d7dd", 68, 84, 13, 3, -0.2);
    }
    if (kind === "pee" || kind === "poop") {
      oval(color, 47, 94, 6, 25);
      oval(color, 81, 93, 4, 16);
      oval(kind === "pee" ? "#fff08a" : "#b56530", 47, 45, 14, 5, -0.5);
    }
    if (kind === "egg") {
      oval("#ff9700", 66, 58, 26);
      oval("#ffce18", 65, 54, 23);
      oval("#fff5be", 56, 44, 8, 4, -0.5);
      oval(color, 44, 98, 5, 21);
    }
    if (kind === "melon") {
      oval(color, 74, 98, 6, 25);
      for (let i = 0; i < 5; i++)
        oval("#381327", 36 + i * 14, 50 + ((i * 23) % 34), 4, 8, i * 0.7);
      oval("#ffabb4", 54, 39, 13, 4);
    }
    if (kind === "bare")
      for (let i = 0; i < 13; i++) {
        const x = 34 + ((i * 23) % 61),
          y = 43 + ((i * 13) % 41);
        oval("#bb6051", x, y, 3);
        oval("#fff2cb", x + 2, y - 4, 1.7, 6, 0.45);
      }
    if (kind === "bruise") {
      oval("#a773bf", 62, 60, 30, 22);
      for (let i = 0; i < 3; i++) oval("#543868", 48 + i * 12, 60, 2, 12, 0.45);
    }
  }
  return texture;
}
export function reactions(hero: SkinnedMesh, signal: AbortSignal) {
  const bubble = document.createElement("output");
  bubble.hidden = true;
  document.body.append(bubble);
  const textures = new Map<string, CanvasTexture>();
  const marks: { sprite: Sprite; end: number }[] = [];
  let event = "",
    speak = dialogue(),
    until = 0,
    shattered = false,
    pluckedUntil = 0,
    start = -Infinity;
  const healthy = {
    cutL: 0,
    cutR: 0,
    burn: 0,
    flat: 0,
    frost: 0,
    nose: 0,
    wingL: 0,
    wingR: 0,
    left: 0,
    right: 0,
    leg: 0,
    head: 0,
    side: 1,
  };
  const injuries = { ...healthy };
  const head = hero.skeleton.getBoneByName("Head")!;
  const pos = new Vector3();
  function remove(index = 0) {
    const { sprite } = marks.splice(index, 1)[0]!;
    sprite.removeFromParent();
    sprite.material.dispose();
  }
  function clean(keepBruises = false) {
    for (let i = marks.length - 1; i >= 0; i--) {
      if (keepBruises && /^(bruise|eye)/.test(marks[i]!.sprite.name)) continue;
      remove(i);
    }
    shattered = false;
    const { left, right } = injuries;
    Object.assign(injuries, healthy);
    if (keepBruises) Object.assign(injuries, { left, right });
    pluckedUntil = 0;
  }
  function reset() {
    clean();
    event = "";
    speak = dialogue();
    until = 0;
    pluckedUntil = 0;
    start = -Infinity;
    bubble.hidden = true;
  }
  signal.addEventListener("abort", () => {
    reset();
    bubble.remove();
    textures.forEach((t) => t.dispose());
  });
  function add(kind: string, spot: Spot, now: number) {
    const key = kind + spot.part + Math.sign(spot.point.x);
    if (detailSize[kind]) {
      const index = marks.findIndex((m) => m.sprite.name === key);
      if (index >= 0) remove(index);
    }
    if (marks.length >= 10) remove();
    if (!textures.has(kind)) textures.set(kind, stamp(kind));
    const sprite = new Sprite(
      new SpriteMaterial({
        map: textures.get(kind)!,
        depthWrite: false,
        rotation: marks.length % 2 ? 0.24 : -0.3,
      }),
    );
    const detail = detailSize[kind];
    if (detail) sprite.material.rotation = 0;
    if (kind === "bone" && spot.part === "WingL")
      sprite.material.rotation = 1.55;
    sprite.name = key;
    sprite.position.copy(spot.point);
    sprite.scale.setScalar(detail ?? (kind === "kiss" ? 0.56 : 0.69));
    hero.skeleton.getBoneByName(spot.part)!.add(sprite);
    marks.push({ sprite, end: now + (kind === "ribs" ? 1650 : recovery) });
  }
  return {
    reset,
    injuries,
    takeShatter() {
      const pending = shattered;
      shattered = false;
      return pending;
    },
    get event() {
      return event;
    },
    speaking: (now: number) => now < until,
    plucked: (now: number) =>
      Math.min(1, Math.max(0, (pluckedUntil - now) / 1000)),
    age: (now: number) => (now - start) / 1000,
    hit(id: string, now: number, spot?: Spot, combo?: WinterCombo) {
      if (id === "washer") {
        clean(true);
        event = "";
        until = 0;
        return;
      }
      if (id === "singe" || id === "scorch") {
        const n = marks.filter((m) => m.sprite.name.startsWith("soot")).length;
        add(
          "soot",
          {
            part: "Body",
            point: new Vector3(
              n % 2 ? 0.38 : -0.38,
              -0.32 + 0.18 * (n % 4),
              1.04,
            ),
          },
          now,
        );
        if (id === "scorch") injuries.burn = now + recovery;
        return;
      }
      const action = attacks.get(id)?.action;
      const response = profile(id)?.[2];
      event =
        response === "zap"
          ? "bolt"
          : response === "boom"
            ? "blast"
            : response === "metal"
              ? "pan"
              : action &&
                  [
                    "blast",
                    "shock",
                    "drive",
                    "stun",
                    "spin",
                    "squash",
                  ].includes(action)
                ? "blast"
                : id;
      start = now;
      const line = combo ? winterLines[combo] : speak(id, now);
      if (combo === "rinse" || combo === "steam" || combo === "shatter") {
        const prefix = combo === "rinse" ? "beetroot" : "frost";
        for (let i = marks.length - 1; i >= 0; i--)
          if (marks[i]!.sprite.name.startsWith(prefix)) remove(i);
      }
      if (line) {
        bubble.textContent = line;
        until = now + 1750;
      }
      if (id === "fairyLights" || id === "sparklers") return;
      if (id === "spa" || id === "shower") clean();
      const kind = stains[id];
      const category = attacks.get(id)?.category;
      const end = now + recovery;
      const chest = { part: "Body", point: new Vector3(0.36, 0.035, 1.02) };
      const blast = [
        "blast",
        "apocalypse",
        "tnt",
        "missile",
        "atom",
        "cannon",
        "barrel",
        "grenade",
        "mine",
        "airstrike",
        "cluster",
        "torpedo",
        "implosion",
      ].includes(id);
      const blade = ["chainsaw", "axe", "sword", "saber"].includes(id);
      const heavy = [
        "tank",
        "train",
        "kamaz",
        "tractor",
        "piano",
        "rock",
        "anvil",
        "robot",
        "iceberg",
        "closet",
        "avalanche",
      ].includes(id);
      const cold =
        id === "ice" ||
        category === "cold" ||
        id === "hail" ||
        id === "avalanche";
      const violent =
        blast ||
        blade ||
        heavy ||
        [
          "hand",
          "pan",
          "pistol",
          "coconut",
          "beak",
          "flock",
          "impact",
          "boomerang",
        ].includes(id) ||
        kind === "bruise" ||
        kind === "tire" ||
        (category === "guns" && kind === "soot");
      const shatter = injuries.frost > now && (violent || cold);
      if (heavy) injuries.flat = end;
      if (shatter) {
        shattered = true;
        injuries.frost = 0;
        for (let i = marks.length - 1; i >= 0; i--)
          if (marks[i]!.sprite.name.startsWith("cracks")) remove(i);
      } else if (cold) {
        injuries.frost = end;
        add("cracks", chest, now);
        return;
      }
      if (category === "electric" || id === "bolt") {
        add("soot", spot ?? chest, now);
        add("ribs", chest, now);
        return;
      }
      if (category === "fire" || action === "burn" || id === "laser") {
        if (id !== "pepper" && id !== "matchstick" && id !== "laser") {
          injuries.burn = pluckedUntil = end;
        }
        add("burn", spot ?? chest, now);
        return;
      }
      if (
        id === "vacuum" ||
        id === "plunger" ||
        id === "gravity" ||
        id === "blackhole"
      ) {
        pluckedUntil = end;
        add("bare", spot ?? chest, now);
        return;
      }
      if (action === "spread") {
        pluckedUntil = end;
        add("pellets", spot ?? chest, now);
        if (!shatter) return;
      }
      if ((blade || shatter) && !spot?.part.startsWith("Leg")) {
        const left =
          spot?.part === "WingL" ||
          (spot?.part !== "WingR" &&
            (injuries.cutR > now ||
              ((spot?.point.x ?? 1) < 0 && injuries.cutL <= now)));
        const key = left ? "cutL" : "cutR";
        if (injuries[key] <= now) injuries[key] = end;
        add(
          shatter ? "cracks" : "cut",
          { part: "Body", point: new Vector3(left ? -0.71 : 0.82, 0.02, 0.74) },
          now,
        );
        return;
      }
      if (heavy || kind === "tire") {
        add(kind === "tire" ? "tire" : "bruise", chest, now);
        if (heavy) return;
      }
      if (id === "whip" || id === "beak" || id === "flock") {
        add("cut", spot ?? chest, now);
        return;
      }
      if (violent && (spot?.part === "WingR" || spot?.part === "WingL")) {
        const side = spot.part === "WingR" ? 1 : -1;
        injuries[side > 0 ? "wingR" : "wingL"] = now + recovery;
        add(
          "bone",
          { part: spot.part, point: new Vector3(side * 0.45, -0.16, 0.42) },
          now,
        );
      } else if (
        violent &&
        spot?.part === "Head" &&
        Math.abs(spot.point.x) < 0.15 &&
        spot.point.y < 0.02
      ) {
        injuries.nose = now + recovery;
        add(
          "blood",
          { part: "Head", point: new Vector3(0.085, -0.42, 0.81) },
          now,
        );
      } else if (violent && spot?.part === "Head") {
        const side = spot.point.x < 0 ? -1 : 1;
        const key = side < 0 ? "left" : "right";
        const repeat = injuries[key] > now;
        injuries[key] = now + recovery;
        const ear = Math.abs(spot.point.x) > 0.47;
        add(
          ear ? "ear" : repeat ? "eye" : "blood",
          {
            part: "Head",
            point: ear
              ? new Vector3(side * 0.55, -0.09, 0.32)
              : repeat
                ? new Vector3(side * 0.24, -0.1, 0.76)
                : new Vector3(side * 0.14, -0.53, 0.72),
          },
          now,
        );
      } else if (violent && (blast || spot?.part.startsWith("Leg"))) {
        if (injuries.leg <= now) {
          injuries.side = spot?.part === "LegL" ? -1 : 1;
          injuries.leg = now + recovery;
        } else if (blast && injuries.head <= now)
          injuries.head = now + recovery;
        add(
          "blood",
          {
            part: "Body",
            point: new Vector3(injuries.side * 0.4, -0.47, 0.66),
          },
          now,
        );
      } else if (kind || violent)
        add(
          violent ? "blood" : kind!,
          spot ?? { part: "Body", point: new Vector3(0.39, -0.17, 1.04) },
          now,
        );
      if (kind === "bare" || blast) pluckedUntil = now + recovery;
      if (kind === "bare")
        add(
          "bare",
          { part: "Body", point: new Vector3(-0.19, 0.19, 1.1) },
          now,
        );
    },
    update(now: number, camera: Camera, minTop = 6) {
      for (let i = marks.length - 1; i >= 0; i--) {
        const { sprite, end } = marks[i]!;
        if (end <= now) {
          remove(i);
          continue;
        }
        const pulse = sprite.name.startsWith("ribs")
          ? 0.83 + 0.17 * Math.cos((end - now) * 0.024)
          : 1;
        sprite.material.opacity = pulse * Math.min(1, (end - now) / 1300);
      }
      bubble.hidden = now >= until;
      if (!bubble.hidden) {
        head.getWorldPosition(pos).project(camera);
        const margin = bubble.offsetWidth / 2 + 6;
        bubble.style.left =
          Math.max(
            margin,
            Math.min(innerWidth - margin, ((1 + pos.x) * innerWidth) / 2),
          ) + "px";
        bubble.style.top =
          Math.max(
            minTop,
            ((1 - pos.y) * innerHeight) / 2 -
              innerHeight * (hero.scale.y < 0.5 ? 0.58 : 0.17) -
              bubble.offsetHeight,
          ) + "px";
      }
    },
  };
}
