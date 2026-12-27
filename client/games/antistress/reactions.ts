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

const lines: Record<string, string[]> = {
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
  if (kind === "kiss") {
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
      if (["sauce", "cream", "paint", "syrup"].includes(kind))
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
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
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
    pluckedUntil = 0,
    start = -Infinity;
  const head = hero.skeleton.getBoneByName("Head")!;
  const pos = new Vector3();
  function remove() {
    const { sprite } = marks.shift()!;
    sprite.removeFromParent();
    sprite.material.dispose();
  }
  function clean() {
    while (marks.length) remove();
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
    if (marks.length >= 10) remove();
    if (!textures.has(kind)) textures.set(kind, stamp(kind));
    const sprite = new Sprite(
      new SpriteMaterial({
        map: textures.get(kind)!,
        depthWrite: false,
        rotation: marks.length % 2 ? 0.24 : -0.3,
      }),
    );
    sprite.position.copy(spot.point);
    sprite.scale.setScalar(kind === "kiss" ? 0.56 : 0.69);
    hero.skeleton.getBoneByName(spot.part)!.add(sprite);
    marks.push({ sprite, end: now + 15000 });
  }
  return {
    reset,
    get event() {
      return event;
    },
    speaking: (now: number) => now < until,
    plucked: (now: number) =>
      Math.min(1, Math.max(0, (pluckedUntil - now) / 1000)),
    age: (now: number) => (now - start) / 1000,
    hit(id: string, now: number, spot?: Spot) {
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
      const line = speak(id, now);
      if (line) {
        bubble.textContent = line;
        until = now + 1750;
      }
      if (id === "spa" || id === "shower") clean();
      const kind = stains[id];
      if (kind)
        add(
          kind,
          spot ?? { part: "Body", point: new Vector3(0.39, -0.17, 1.04) },
          now,
        );
      if (kind === "bare") pluckedUntil = now + 15000;
      if (kind === "bare")
        add(
          "soot",
          { part: "Body", point: new Vector3(-0.19, 0.19, 1.1) },
          now,
        );
    },
    update(now: number, camera: Camera, minTop = 6) {
      while (marks.length && marks[0]!.end <= now) remove();
      for (const { sprite, end } of marks)
        sprite.material.opacity = Math.min(1, (end - now) / 1300);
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
