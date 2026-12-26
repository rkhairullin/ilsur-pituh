import {
  type Kit,
  type Profile,
  ink,
  metal,
  snow,
  gold,
  red,
  blue,
  green,
  violet,
  pink,
  wood,
  tan,
  orange,
  sea,
  sides,
} from "./kit.js";
export const profiles: Record<string, Profile> = {
  beak: ["jab", gold, "snap", 654, "Кто кого клюёт?"],
  wing: ["swing", snow, "jet", 134, "Перья по ветру!"],
  crow: ["ray", red, "tweet", 1660, "Мой будильник громче!"],
  chicks: ["shower", gold, "tweet", 1330, "Дети, по одному!"],
  grain: ["shower", tan, "crunch", 266, "Завтрак с неба!"],
  nest: ["throw", wood, "thump", 104, "Дом с доставкой!"],
  roost: ["rise", wood, "snap", 218, "Спать ещё рано!"],
  hen: ["flap", red, "tweet", 871, "Мам, я всё объясню!"],
  feathers: ["orbit", snow, "jet", 368, "Это мои вообще?!"],
  flock: ["flap", orange, "tweet", 1131, "Курятник на выезде!"],
  aubergine: ["classic", violet, "pop", 487, "Вот это урожай!"],
  prism: ["classic", blue, "zap", 1467, "Семь цветов в глазах!"],
  kiss: ["classic", red, "pop", 612, "Губы вытри!"],
  unicorn: ["classic", pink, "glass", 857, "Куда поскакали?!"],
  party: ["classic", violet, "motor", 148, "Музыку соседям слышно!"],
  nails: ["classic", pink, "glass", 2100, "Когти не трогай!"],
  heels: ["classic", red, "snap", 988, "На шпильках по зерну?!"],
  peach: ["classic", orange, "boom", 152, "Переспел!"],
  vortex: ["classic", blue, "jet", 401, "Радуга закрутилась!"],
  muscle: ["classic", metal, "thump", 162, "Я без разминки!"],
  oil: ["classic", gold, "splash", 501, "Опять без тормозов!"],
  dream: ["classic", gold, "tweet", 960, ""],
  glam: ["classic", gold, "glass", 946, "Корона жмёт!"],
  bananas: ["classic", gold, "crunch", 327, "Осторожно, кожура!"],
  spa: ["classic", blue, "splash", 1078, "Пены побольше!"],
  match: ["classic", pink, "pop", 952, "Листай дальше!"],
  ring: ["classic", blue, "metal", 1587, "А где гости?"],
  pole: ["classic", pink, "metal", 670, "Слезать-то как?"],
  mic: ["classic", metal, "snap", 792, "Проверка, раз-два!"],
  wand: ["classic", gold, "glass", 1721, "Колдуй обратно!"],
  shower: ["classic", blue, "splash", 1440, "Только не в уши!"],
  cuffs: ["classic", pink, "metal", 1190, "Я требую адвоката!"],
  closet: ["classic", wood, "thump", 127, "В шкафу занято!"],
  apocalypse: ["classic", pink, "boom", 96, "Всем любви хватит!"],
  love: ["classic", red, "pop", 583, ""],
};
export function draw(
  id: string,
  {
    box: b,
    ball: o,
    cylinder: c,
    disc: d,
    ring: r,
    cone: k,
    line: l,
    light: g,
    eyes,
    radial,
    part,
  }: Kit,
) {
  const color = profiles[id]![1];

  function bird(x: number, y: number, size: number, hen = false) {
    const plumage = hen ? snow : gold;
    o(
      plumage,
      x - 0.13 * size,
      y - 0.16 * size,
      0,
      1.36 * size,
      1.11 * size,
      1.04 * size,
    );
    o(plumage, x + 0.29 * size, y + 0.32 * size, 0, 0.98 * size);
    o(ink, x + 0.52 * size, y + 0.42 * size, 0.39 * size, 0.17 * size);
    g(snow, x + 0.53 * size, y + 0.45 * size, 0.47 * size, 0.054 * size);
    k(
      orange,
      x + 0.88 * size,
      y + 0.21 * size,
      0.19 * size,
      0.36 * size,
      0.57 * size,
      -1.57,
    );
    for (const s of sides) {
      o(
        hen ? tan : orange,
        x - 0.27 * size,
        y - 0.08 * size,
        s * 0.46 * size,
        0.96 * size,
        0.51 * size,
        0.25 * size,
        -0.48,
      ).name = "wing";
      o(
        orange,
        x + 0.26 * size * s,
        y - 0.71 * size,
        0.05 * size,
        0.43 * size,
        0.14 * size,
        0.22 * size,
      );
      o(
        red,
        x + (0.28 + s * 0.14) * size,
        y + 0.82 * size,
        0,
        0.31 * size,
        0.42 * size,
        0.29 * size,
      );
    }
  }
  switch (id) {
    case "hen":
    case "chicks":
    case "flock":
      bird(
        0,
        0,
        id === "hen" ? 1.27 : id === "flock" ? 1.01 : 0.84,
        id !== "chicks",
      );
      return;
    case "beak":
      o(snow, -0.28, 0, 0, 1.49, 1.46, 1.26);
      o(red, -0.33, 0.79, 0, 0.47, 0.7, 0.42);
      o(red, -0.04, -0.73, 0, 0.42, 0.48, 0.35);
      d(ink, 0.063, 0.19, 0.61, 0.26);
      k(gold, 0.76, -0.11, 0.14, 0.71, 1.49, -1.47);
      k(orange, 0.76, -0.34, 0.13, 0.41, 1.01, -1.76);
      return;
    case "wing":
      for (let j = 0; j < 8; j++)
        o(
          j % 2 ? snow : 0xbbe2ff,
          0.33 * Math.sin(j),
          0.28 * j - 0.87,
          0.057 * j,
          0.43,
          1.38,
          0.33,
          -0.22 - 0.17 * j,
        );
      o(snow, -0.46, -0.17, 0.26, 1.23, 1.4, 0.52);
      return;
    case "crow":
      k(red, 0.11, 0, 0, 1.57, 1.88, 1.57);
      c(ink, -0.79, 0, 0, 0.66, 0.63, 1.57);
      c(snow, 0.96, 0, 0, 1.71, 0.15, 1.57);
      b(ink, -0.51, -0.59, 0, 0.32, 0.91, 0.3, -0.31);
      for (let i = 0; i < 3; i++)
        r(gold, 1.23 + 0.26 * i, 0, 0, 0.46 + 0.32 * i).rotation.y = 1.17;
      return;
    case "grain":
      for (let i = 0; i < 11; i++)
        o(
          i % 2 ? gold : tan,
          0.58 * Math.cos(i * 2.4),
          0.53 * Math.sin(i * 2.4),
          i * 0.046,
          0.26,
          0.43,
          0.26,
          i * 0.62,
        );
      return;
    case "nest":
      for (let i = 0; i < 7; i++) {
        const w = 1.44 + i * 0.18;
        r(i % 2 ? wood : tan, 0, i * 0.09 - 0.55, 0, w, w, true).rotation.y =
          Math.sin(i) * 0.13;
      }
      for (const x of [-0.62, 0, 0.62])
        o(snow, x, 0.19, 0, 0.68, 0.89, 0.71, x * 0.31);
      return;
    case "roost":
      c(wood, 0, 0, 0, 0.39, 2.84, 1.57);
      for (const s of sides) {
        c(tan, s * 0.93, -0.54, 0, 0.26, 1.32);
        c(gold, s * 0.93, 0, 0, 0.44, 0.14, 1.57);
      }
      bird(0.13, 0.63, 0.74);
      return;
    case "feathers":
      radial(12, (x, y, i, a) => {
        o(i % 2 ? snow : tan, x, y, 0, 0.94, 0.26, 0.15, a + 0.53);
        l(wood, x * 0.77, y * 0.77, x * 1.21, y * 1.21, 0.032, 0.06);
      });
      return;
    case "aubergine":
      for (const s of sides)
        o(green, s * 0.14, 0.54, 0, 0.21, 0.55, 0.29, -s * 0.89);
      g(snow, -0.16, -0.04, 0.28, 0.055, 0.43, 0.041);
      return;
    case "prism":
    case "kiss":
      for (const s of sides) {
        c(color, s * 0.38, 0.15, 0, 0.78, 0.097, 1.57);
        g(gold, s * 0.38, 0.19, 0.41, 0.09);
      }
      return;
    case "unicorn":
    case "dream": {
      const horse = id === "unicorn";
      o(horse ? snow : gold, 0.66, -0.4, -0.09, 1.28, 0.84, 0.73);
      o(horse ? pink : orange, -0.38, -0.09, 0.19, 0.59, 0.35, 0.48);
      for (let i = 0; i < 5; i++)
        o(
          [red, orange, gold, green, blue][i]!,
          1.29 + i * 0.053,
          -0.31 + i * (horse ? -0.083 : 0.105),
          0,
          0.66,
          0.14,
          0.18,
          horse ? -0.46 : 0.67,
        );
      for (const s of sides) {
        o(
          horse ? snow : orange,
          0.66 + 0.34 * s,
          -0.86,
          0.1,
          0.18,
          0.63,
          0.19,
          s * 0.31,
        );
        o(horse ? violet : red, 0.66 + 0.41 * s, -1.13, 0.1, 0.23, 0.15, 0.22);
        o(horse ? pink : orange, 0.77, -0.34, s * 0.31, 0.74, 0.42, 0.26, 0.37);
        if (horse) k(snow, s * 0.27, 0.49, 0, 0.21, 0.44, 0.28 * s);
      }
      return;
    }
    case "party":
    case "vortex":
      if (id === "party") {
        o(violet, 0, 0, 0, 1.1);
        radial(8, (x, y, i) =>
          g(i % 2 ? blue : gold, x * 0.39, y * 0.39, 0.39, 0.16),
        );
      }
      radial(
        9,
        (x, y, i) =>
          (g(i % 2 ? gold : blue, 0.86 * x, 0.84 * y, 0.17, 0.14).name =
            "pulse"),
      );
      return;
    case "nails":
      d(pink, 0, -0.17, 0.38, 0.14);
      c(gold, 0, 0.13, 0, 0.46, 0.14);
      return;
    case "heels":
      for (let i = 0; i < 5; i++)
        o(snow, -0.54 + i * 0.081, -0.18, 0.15, 0.083);
      o(gold, 0.38, -0.45, 0, 0.14);
      return;
    case "peach":
      g(gold, 0, 0.77, 0, 0.26).name = "pulse";
      for (const s of sides) o(pink, s * 0.31, 0.02, 0.41, 0.17, 0.081, 0.06);
      return;
    case "muscle":
      for (const s of sides) {
        c(red, 0.43 * s, 0, 0, 1.01, 0.1, 1.57);
        c(metal, s * 0.81, 0, 0, 0.29, 0.25, 1.57);
      }
      return;
    case "oil":
      o(gold, 0, -0.16, 0.28, 0.18, 0.22, 0.08);
      c(red, 0, 0.66, 0, 0.31, 0.13);
      return;
    case "glam":
      for (const s of sides) d(red, 0.31 * s, -0.09, 0.39, 0.18);
      return;
    case "bananas":
      for (const s of sides) o(wood, 0.46 * s, 0.2, 0, 0.14);
      return;
    case "spa":
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          r(snow, 0.42 * s, 0.29 + 0.17 * i, 0.24, 0.21);
      return;
    case "match":
      d(snow, 0, -0.51, 0.092, 0.11);
      b(ink, 0, 0.49, 0.11, 0.27, 0.045, 0.04);
      return;
    case "ring":
    case "cuffs":
      for (const s of sides) g(snow, 0.35 * s, 0.28, 0.09, 0.094);
      return;
    case "pole":
      for (let i = -3; i <= 3; i++)
        c(i % 2 ? pink : gold, 0, i * 0.23, 0, 0.155, 0.066);
      return;
    case "mic":
      for (let i = -2; i <= 2; i++)
        c(ink, 0, 0.44 + i * 0.093, 0, 0.62 - i * i * 0.027, 0.038);
      c(pink, 0, 0.11, 0, 0.34, 0.11);
      return;
    case "wand":
      radial(5, (x, y) => g(snow, x * 0.49, 0.41 + y * 0.49, 0.14, 0.12));
      return;
    case "shower":
      for (let i = -2; i <= 2; i++)
        o(
          blue,
          -0.23 + 0.19 * i,
          -0.39 + (i % 2) * 0.12,
          0,
          0.095,
          0.19,
          0.095,
        );
      return;
    case "closet":
      for (const s of sides) {
        b(wood, 0.29 * s, 0, 0.33, 0.32, 1.26, 0.044);
        b(gold, 0.095 * s, 0, 0.39, 0.047, 0.22, 0.053);
      }
      b(wood, 0, 0.81, 0, 1.28, 0.11, 0.63);
      return;
    case "apocalypse":
      radial(8, (x, y) => g(pink, 1.11 * x, 0.81 * y, 0, 0.21));
      return;
    case "love":
      for (const s of sides)
        o(pink, -0.76, 0.13 * s, 0.08, 0.63, 0.17, 0.15, -0.42 * s);
      return;
  }
}
