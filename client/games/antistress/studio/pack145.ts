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
  slap: ["jab", tan, "snap", 440, "Ладошки разогрел?"],
  uppercut: ["rise", red, "thump", 171, "До потолка достал!"],
  hook: ["jab", sea, "thump", 134, "Левый-то за что?!"],
  kick: ["rise", orange, "snap", 278, "Мой размер поменьше!"],
  elbow: ["jab", blue, "crunch", 367, "Раздвинь пассажиров!"],
  knee: ["rise", violet, "thump", 185, "Наколенники сними!"],
  headbutt: ["jab", red, "thump", 109, "Вот это лоб в лоб!"],
  chop: ["swing", tan, "snap", 364, "Я не доска!"],
  flick: ["jab", gold, "pop", 845, "Из пальца выстрелил?!"],
  sweep: ["jab", green, "snap", 179, "Кто пол убрал?!"],
  throw: ["rise", sea, "motor", 143, "Где у вас приземляются?"],
  hammer: ["swing", metal, "metal", 1170, "Гвоздь в соседней стене!"],
  sword: ["swing", blue, "metal", 1784, "Дуэль до первого пера!"],
  chainsaw: ["swing", orange, "motor", 119, "Я не дрова!"],
  axe: ["swing", red, "crunch", 179, "Пень в другом углу!"],
  broom: ["swing", gold, "jet", 414, "Я ещё живой, не выметай!"],
  racket: ["swing", green, "pop", 590, "А сетка где?"],
  guitar: ["swing", red, "metal", 327, "Ударные в другой группе!"],
  plunger: ["pull", red, "pop", 721, "Отлепи меня!"],
  whip: ["swing", wood, "snap", 830, "Уже бегу!"],
  shovel: ["swing", metal, "metal", 622, "Копать отсюда?!"],
  club: ["swing", wood, "thump", 112, "Кора в перьях!"],
  chain: ["pull", metal, "metal", 1976, "Я не на привязи!"],
  bat: ["classic", gold, "crunch", 274, "До стадиона долечу!"],
  pan: ["classic", red, "metal", 1457, "Без масла пригораю!"],
  slipper: ["classic", blue, "snap", 512, "Второй потерял?"],
  fist: ["classic", red, "thump", 124, "Гонг уже был!"],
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

  if (id === "chainsaw") {
    // Two-tone guide bar, sprocket, staggered cutters and a guarded grip.
    b(ink, 0, 0.54, 0, 0.58, 1.68, 0.16);
    d(ink, 0, 1.37, 0, 0.58, 0.16);
    b(metal, 0, 0.54, 0, 0.45, 1.68, 0.19);
    d(metal, 0, 1.37, 0, 0.45, 0.19);
    d(ink, 0, 1.37, 0.1, 0.18);
    d(gold, 0, 1.37, 0.155, 0.08);
    for (const s of sides) {
      for (let i = 0; i < 8; i++)
        b(
          i % 2 ? metal : snow,
          s * 0.298,
          -0.04 + i * 0.19,
          0,
          0.105,
          0.115,
          0.16,
          -s * 0.35,
        );
      b(ink, s * 0.43, -0.81, 0, 0.13, 0.83, 0.42);
    }
    b(ink, 0, -1.22, 0, 0.96, 0.16, 0.4);
    b(orange, 0, -0.54, 0, 1.13, 0.77, 0.58);
    b(ink, 0, -0.2, 0, 1.26, 0.14, 0.69);
    d(ink, -0.2, -0.55, 0.32, 0.52);
    d(gold, -0.2, -0.55, 0.38, 0.32);
    for (let i = 0; i < 4; i++)
      b(ink, 0.29, -0.76 + i * 0.126, 0.3, 0.32, 0.054, 0.05);
    return;
  }
  if (id === "fist") {
    for (let i = -2; i <= 2; i++)
      b(snow, 0.085 * i, -0.4, 0.474, 0.031, 0.108, 0.04, 0.51);
    return;
  }
  if (id === "bat") {
    for (const y of [0.38, 0.49]) c(red, 0, y, 0, 0.413, 0.048);
    return;
  }
  if (id === "pan") {
    for (const x of [-0.08, 0.08]) d(metal, x, -0.59, 0.14, 0.09, 0.04);
    return;
  }
  if (id === "slipper") {
    for (let i = -2; i <= 2; i++)
      b(snow, 0, -0.51 + i * 0.113, 0.21, 0.36, 0.04, 0.03);
    return;
  }
  function mitt(x: number, y: number, size: number) {
    o(color, x, y, 0, 1.12 * size, 1.07 * size, 0.88 * size);
    for (let j = -1; j <= 2; j++)
      o(
        color,
        x + 0.36 * size,
        y + (j - 0.5) * 0.204 * size,
        0.22 * size,
        0.55 * size,
        0.31 * size,
        0.54 * size,
      );
    o(
      color,
      x - 0.01,
      y - 0.27 * size,
      0.36 * size,
      0.55 * size,
      0.34 * size,
      0.37 * size,
      -0.31,
    );
    b(ink, x - 0.6 * size, y, 0, 0.34 * size, 0.82 * size, 0.74 * size);
    b(snow, x - 0.66 * size, y, 0, 0.075 * size, 0.84 * size, 0.76 * size);
  }
  switch (id) {
    case "uppercut":
    case "hook":
      mitt(0, 0, 1.32);
      return;
    case "throw":
      for (const s of sides) mitt(s * 0.74, s * 0.34, 0.88);
      l(gold, -0.87, -0.87, 0.87, 0.54, 0.17, -0.33);
      return;
    case "slap":
    case "chop":
    case "flick": {
      const a = id === "chop" ? 0.28 : 0.74;
      o(tan, -0.2, 0, 0, 1.08, a + 0.17, 0.52);
      b(sea, -0.88, 0, 0, 0.46, a + 0.08, 0.57);
      b(snow, -0.76, 0, 0, 0.09, a + 0.1, 0.61);
      for (let i = 0; i < 4; i++) {
        const y = (i - 1.5) * a * 0.29;
        o(
          tan,
          0.47,
          y,
          0,
          1.29 - Math.abs(i - 1.4) * 0.19,
          0.235,
          0.29,
          id === "slap" ? y * 0.5 : 0,
        );
      }
      o(tan, 0.02, 0.41, 0.15, 0.84, 0.3, 0.3, 0.58);
      if (id === "flick") r(tan, 0.52, 0.34, 0.19, 0.6, 0.67).scale.z = 2;
      return;
    }
    case "kick":
    case "sweep":
      o(color, 0, 0, 0, 1.93, 0.76, 0.75);
      o(color, -0.51, 0.36, 0, 0.86, 0.88, 0.78);
      b(snow, 0, -0.32, 0, 2, 0.19, 0.84);
      for (let i = 0; i < 6; i++)
        b(ink, i * 0.31 - 0.8, -0.44, 0, 0.21, 0.09, 0.77);
      for (let i = 0; i < 3; i++)
        l(snow, -0.29 + i * 0.22, 0.4, -0.12 + i * 0.22, 0.11, 0.07, 0.32);
      return;
    case "knee":
    case "elbow":
      l(color, -1, 0.88, 0.27, 0, 0.68);
      l(tan, 0.27, 0, -0.86, -0.74, 0.62);
      o(ink, 0.22, 0, 0, 1, 0.88, 0.77);
      o(color, 0.4, 0, 0.18, 0.81, 0.7, 0.55);
      d(snow, 0.39, 0, 0.46, 0.29);
      return;
    case "headbutt":
      o(red, 0, 0.14, 0, 1.71, 1.61, 1.53);
      o(ink, 0.39, 0.06, 0.14, 1.42, 0.77, 1.4);
      b(gold, 0.29, -0.38, 0.4, 1.21, 0.14, 1);
      d(metal, -0.31, 0.05, 0.76, 0.31);
      g(blue, 0.58, 0.14, 0.85, 0.61, 0.09, 0.07);
      return;
    case "whip":
    case "chain":
      for (let i = 0; i < 14; i++) {
        const x = i * 0.21 - 1.43,
          y = Math.sin(i * 0.51) * 0.45;
        if (id === "chain")
          r(i % 2 ? ink : metal, x, y, 0, 0.43, 0.32).rotation.z = Math.cos(
            i * 0.51,
          );
        else
          l(
            wood,
            x,
            y,
            x + 0.21,
            Math.sin((i + 1) * 0.51) * 0.45,
            0.17 - i * 0.009,
          );
      }
      c(ink, -1.49, -0.11, 0, 0.28, 0.91, -0.69);
      return;
    case "guitar":
      o(red, 0, -0.49, 0, 1.39, 1.3, 0.45);
      o(red, 0, 0.02, 0, 1.07, 0.86, 0.44);
      d(gold, 0, -0.37, 0.23, 0.54);
      d(ink, 0, -0.37, 0.26, 0.43);
      b(wood, 0, 0.83, 0, 0.28, 1.55, 0.21);
      b(red, 0, 1.56, 0, 0.46, 0.49, 0.22);
      for (let i = -2; i <= 2; i++) {
        l(snow, i * 0.047, -0.78, i * 0.047, 1.54, 0.014, 0.34);
        b(gold, 0, 1.05 + i * 0.13, 0.12, 0.33, 0.026, 0.05);
      }
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          o(metal, 0.26 * s, 1.42 + i * 0.12, 0, 0.112);
      return;
  }
  c(wood, 0, -0.28, 0, 0.19, 2.21);
  c(ink, 0, -1.05, 0, 0.25, 0.65);
  for (let i = 0; i < 3; i++) c(gold, 0, -1.28 + i * 0.2, 0, 0.27, 0.051);
  switch (id) {
    case "hammer":
      b(ink, 0, 0.69, 0, 1.3, 0.6, 0.55);
      for (const s of sides) c(metal, 0.66 * s, 0.69, 0, 0.77, 0.26, 1.57);
      d(gold, 0, 0.69, 0.3, 0.24);
      break;
    case "sword":
      b(metal, 0, 0.37, 0, 0.38, 1.98, 0.19);
      b(snow, 0.12, 0.37, 0.09, 0.11, 1.97, 0.03);
      k(metal, 0, 1.55, 0, 0.43, 0.47);
      b(gold, 0, -0.6, 0, 1.1, 0.18, 0.36);
      d(blue, 0, -0.58, 0.21, 0.28);
      break;
    case "axe":
      b(red, 0.18, 0.73, 0, 1.21, 0.65, 0.41);
      for (let i = -4; i <= 4; i++) {
        const w = 0.85 - 0.015 * i * i;
        b(metal, w, 0.73 + 0.14 * i, 0, 0.31, 0.18, 0.24);
        b(red, w - 0.21, 0.73 + 0.14 * i, 0, 0.31, 0.18, 0.29);
      }
      b(ink, 0, 0.74, 0.21, 0.24, 0.54, 0.06);
      break;
    case "racket":
      r(green, 0, 0.58, 0, 1.5, 1.99);
      for (let i = -3; i <= 3; i++) {
        const a = Math.sqrt(1 - (i * i) / 16);
        l(snow, i * 0.17, 0.58 - a * 0.89, i * 0.17, 0.58 + a * 0.89, 0.028);
        l(snow, -a * 0.7, 0.58 + i * 0.22, a * 0.7, 0.58 + i * 0.22, 0.028);
      }
      break;
    case "broom":
      for (let i = -5; i <= 5; i++)
        l(i % 2 ? gold : tan, i * 0.04, 0.36, i * 0.126, 1.44, 0.155);
      c(red, 0, 0.48, 0, 0.71, 0.15);
      break;
    case "plunger":
      o(red, 0, 0.8, 0, 1.19, 0.77, 1.19);
      c(red, 0, 1.1, 0, 1.44, 0.19);
      c(ink, 0, 1.21, 0, 1.21, 0.04);
      break;
    case "shovel":
      b(metal, 0, 0.79, 0, 0.91, 0.87, 0.22);
      o(metal, 0, 1.16, 0, 0.91, 0.58, 0.22);
      b(ink, 0, 0.62, 0.11, 0.09, 0.74, 0.12);
      r(red, 0, -1.4, 0, 0.61, 0.56);
      break;
    case "club":
      o(wood, 0, 0.47, 0, 0.81, 2, 0.82);
      for (const s of sides)
        for (let i = 0; i < 4; i++)
          k(metal, s * 0.44, 0.02 + i * 0.3, 0, 0.23, 0.42, -s * 1.57);
      c(ink, 0, 0.85, 0, 0.8, 0.15);
      break;
  }
}
