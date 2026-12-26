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
  taser: ["ray", gold, "zap", 1175, "Я уже заряжен!"],
  tesla: ["ray", violet, "zap", 815, "Перья дыбом!"],
  socket: ["ray", blue, "snap", 711, "Вилку вынь!"],
  emp: ["ray", green, "motor", 325, "Связь пропала!"],
  plasma: ["orbit", pink, "zap", 1660, "Лапы светятся!"],
  rail: ["ray", sea, "metal", 1792, "По рельсам без поезда?!"],
  arc: ["ray", blue, "zap", 2120, "Замкнуло на мне!"],
  matchstick: ["swing", orange, "snap", 604, "Одной спички хватит!"],
  torch: ["swing", gold, "jet", 218, "Олимпийский огонь?"],
  flamer: ["ray", orange, "jet", 134, "Чуть не стал грилем!"],
  lava: ["wave", red, "boom", 129, "Лапки плавятся!"],
  sun: ["ray", gold, "glass", 1211, "Крем от солнца есть?"],
  comet: ["shower", orange, "boom", 178, "Желание загадать успел!"],
  dragon: ["flap", green, "jet", 271, "Свежее дыхание!"],
  inferno: ["orbit", red, "motor", 140, "Вертел отменяется!"],
  snowball: ["throw", snow, "crunch", 720, "Снег за воротник!"],
  icicle: ["drop", blue, "glass", 1735, "Каску подайте!"],
  blizzard: ["wave", blue, "jet", 377, "Сугроб в курятнике!"],
  rink: ["wave", sea, "glass", 976, "А коньки где?"],
  nitrogen: ["arc", blue, "glass", 2051, "На зиму заготовили?!"],
  ice: ["classic", blue, "glass", 1620, "Хочу в тепло!"],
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

  function flame(x: number, y: number, size: number) {
    for (const s of sides)
      k(orange, x + s * 0.19 * size, y, 0, 0.47 * size, 0.93 * size, s * 0.21);
    k(gold, x, y + 0.14 * size, 0.12 * size, 0.62 * size, 1.42 * size, -0.12);
    g(
      snow,
      x,
      y - 0.19 * size,
      0.33 * size,
      0.28 * size,
      0.49 * size,
      0.14 * size,
    ).name = "pulse";
  }
  function coil(x: number, y: number, w: number, tint: number) {
    c(ink, x, y, 0, w * 0.69, 1.19);
    for (let i = -3; i <= 3; i++)
      c(i % 2 ? metal : tint, x, y + i * 0.155, 0, w, 0.092);
  }
  switch (id) {
    case "ice":
      for (let i = -1; i <= 1; i++) {
        c(blue, -0.68 + i * 0.19, 0, 0, 0.63, 0.092, 1.57);
        k(snow, -0.64 + i * 0.17, -0.36, 0, 0.14, 0.37, Math.PI);
      }
      b(sea, 0.28, 0.32, 0, 0.72, 0.21, 0.4);
      return;
    case "taser":
      b(ink, -0.27, 0, 0, 1.34, 0.8, 0.6);
      b(gold, -0.32, 0, 0, 1.12, 0.62, 0.66);
      for (const s of sides) {
        c(metal, 0.64, 0.28 * s, 0, 0.2, 0.74, 1.57);
        g(blue, 1, 0.28 * s, 0, 0.24);
      }
      b(ink, -0.55, -0.57, 0, 0.51, 0.91, 0.46, -0.34);
      break;
    case "tesla":
      coil(0, -0.16, 0.87, orange);
      c(ink, 0, -0.85, 0, 1.5, 0.26);
      o(metal, 0, 0.68, 0, 1.48, 0.76, 1.48);
      g(violet, 0, 1.05, 0, 0.29);
      for (const s of sides) {
        l(blue, 0, 1, s * 0.86, 0.66, 0.09, 0.55);
        l(blue, s * 0.86, 0.66, s * 0.69, 0.33, 0.08, 0.55);
        l(blue, s * 0.69, 0.33, s * 1.1, 0.09, 0.08, 0.55);
      }
      return;
    case "socket":
      b(snow, 0, 0, 0, 1.61, 1.57, 0.52);
      d(metal, 0, 0, 0.26, 1.32);
      d(snow, 0, 0, 0.31, 1.16);
      for (const s of sides) {
        d(ink, s * 0.24, 0, 0.38, 0.22);
        d(metal, s * 0.63, 0.61, 0.27, 0.12);
      }
      return;
    case "emp":
      b(green, 0, -0.49, 0, 1.43, 0.78, 0.78);
      b(ink, 0, -0.43, 0.42, 1.12, 0.5, 0.1);
      for (let i = -2; i <= 2; i++)
        g(green, i * 0.19, -0.44, 0.49, 0.1, 0.25 + 0.08 * i, 0.08);
      o(metal, 0, 0.35, 0, 1.75, 0.56, 1.19, 0.48);
      l(ink, 0, 0.36, -0.36, 0.96, 0.11);
      g(red, -0.36, 0.96, 0, 0.28);
      return;
    case "plasma":
      o(violet, 0, 0, 0, 1.44);
      radial(9, (x, y, i) => {
        l(i % 2 ? pink : blue, 0, 0, x * 0.78, y * 0.78, 0.055, 0.72);
        g(snow, x * 0.79, y * 0.79, 0.72, 0.14);
      });
      g(pink, 0, 0, 0.78, 0.52);
      c(ink, 0, -0.76, 0, 1.07, 0.26);
      return;
    case "rail":
      b(ink, -0.34, 0, 0, 1.27, 0.84, 0.68);
      for (const s of sides) {
        b(sea, 0.63, 0.28 * s, 0, 1.92, 0.26, 0.48);
        b(blue, 0.64, 0.27 * s, 0.24, 1.75, 0.074, 0.052);
      }
      b(ink, -0.44, -0.57, 0, 0.37, 0.83, 0.41, -0.26);
      g(blue, 1.55, 0, 0, 0.25);
      break;
    case "arc":
      for (const s of sides) {
        coil(s * 0.79, -0.26, 0.42, blue);
        o(metal, s * 0.79, 0.48, 0, 0.5);
      }
      for (let i = -3; i <= 2; i++)
        l(
          i % 2 ? snow : blue,
          i * 0.25,
          0.48 + Math.sin(i * 3.91) * 0.27,
          (i + 1) * 0.25,
          0.48 + Math.sin((i + 1) * 3.91) * 0.27,
          0.12,
          0.27,
        );
      b(ink, 0, -0.89, 0, 2.1, 0.17, 0.46);
      return;
    case "matchstick":
      b(tan, 0, -0.29, 0, 0.18, 2.25, 0.18);
      o(red, 0, 0.75, 0, 0.32, 0.52, 0.32);
      flame(0, 1.11, 0.66);
      return;
    case "torch":
      c(wood, 0, -0.42, 0, 0.3, 1.83);
      for (let i = 0; i < 4; i++)
        c(i % 2 ? ink : metal, 0, 0.18 + i * 0.14, 0, 0.48 + i * 0.116, 0.17);
      flame(0, 1, 1.18);
      return;
    case "flamer":
      b(ink, 0, 0, 0, 1.82, 0.55, 0.56);
      for (const x of [-0.68, -0.22]) c(red, x, -0.44, 0, 0.39, 1.12);
      c(metal, 0.85, 0, 0, 0.41, 0.92, 1.57);
      k(orange, 1.41, 0, 0, 0.52, 0.74, -1.57);
      g(gold, 1.61, 0, 0, 0.65, 0.21, 0.21);
      return;
    case "lava":
      for (let i = -3; i <= 3; i++) {
        o(red, 0.39 * i, -0.42, 0, 0.88, 0.91, 0.98);
        flame(i * 0.4, 0.02, 1 + 0.4 * Math.sin(i * 4));
      }
      return;
    case "sun":
      radial(12, (x, y, i, a) =>
        k(i % 2 ? gold : orange, x, y, 0, 0.33, 0.63, a - 1.57),
      );
      g(gold, 0, 0, 0, 1.55);
      eyes(0.13, 0.76, 0.27);
      o(red, 0, -0.27, 0.76, 0.48, 0.19, 0.09);
      return;
    case "comet":
      o(wood, 0, -0.27, 0, 1.33);
      for (let i = -1; i <= 1; i++)
        k(i ? orange : gold, i * 0.34, 0.69, 0, 0.72, 1.95, i * 0.25);
      for (const s of sides) d(ink, s * 0.26, -0.27 + s * 0.21, 0.62, 0.26);
      return;
    case "dragon":
      k(green, -1.24, 0.01, 0, 0.61, 1.11, 1.24);
      for (let i = 0; i < 4; i++)
        k(gold, -1.36 + i * 0.31, 0.36 + 0.085 * i, -0.07, 0.28, 0.46, 0.32);
      for (const side of sides) {
        o(green, -0.36 + side * 0.39, -0.5, 0.18, 0.39, 0.57, 0.42, -0.33);
        o(orange, -0.26 + side * 0.39, -0.73, 0.29, 0.51, 0.23, 0.41);
        for (const toe of sides)
          o(
            snow,
            -0.14 + side * 0.39 + 0.089 * toe,
            -0.74,
            0.48,
            0.1,
            0.14,
            0.21,
          );
      }
      o(0x317627, 0.06, -0.11, 0.48, 0.31, 0.37, 0.12);
      o(green, -0.4, 0, 0, 1.51, 1.17, 0.95);
      o(green, 0.47, 0.35, 0, 1.12);
      o(green, 0.94, 0.13, 0.21, 0.85, 0.51, 0.79);
      for (const s of sides) {
        k(gold, 0.35 + s * 0.29, 0.95, 0, 0.24, 0.72, s * 0.37);
        o(snow, 0.46 + s * 0.21, 0.52, 0.53, 0.26);
        o(ink, 0.51 + s * 0.21, 0.52, 0.65, 0.13);
        o(red, -0.74, 0.56, 0.49 * s, 0.59, 1.48, 0.31, 0.78).name = "wing";
      }
      o(ink, 1.06, 0.21, 0.56, 0.122, 0.091, 0.06);
      o(red, 0.97, -0.043, 0.5, 0.57, 0.089, 0.09);
      k(snow, 0.93, -0.11, 0.56, 0.115, 0.17, Math.PI);
      g(orange, 1.71, 0.04, 0, 0.99, 0.35, 0.41);
      g(gold, 1.55, 0.08, 0.13, 0.55, 0.22, 0.22);
      return;
    case "inferno":
      for (let i = 0; i < 10; i++) {
        const w = 0.64 + i * 0.18;
        r(
          i % 2 ? gold : red,
          0.21 * Math.sin(i),
          i * 0.24 - 1,
          0,
          w,
          w,
          true,
        ).rotation.y = 0.23;
      }
      flame(0, 0, 1.5);
      return;
    case "snowball":
      o(snow, 0, 0, 0, 1.5);
      radial(9, (x, y, i) =>
        o(i % 3 ? snow : 0xccefff, x * 0.59, y * 0.59, 0.32, 0.41),
      );
      return;
    case "icicle":
      for (const s of [-1, 0, 1]) {
        k(
          s ? blue : 0x98faff,
          s * 0.4,
          Math.abs(s) * 0.42,
          0,
          0.61,
          s ? 1.45 : 2.55,
          Math.PI,
        );
        o(snow, s * 0.41, 1.02, 0, 0.74, 0.51, 0.68);
      }
      return;
    case "blizzard":
      for (let i = 0; i < 7; i++)
        r(i % 2 ? blue : snow, 0, i * 0.34 - 1, 0, 2.51, 1.11).rotation.x =
          1.22;
      radial(11, (x, y) => o(snow, x * 1.33, y * 1.15, 0.4, 0.24));
      return;
    case "rink":
      c(blue, 0, -0.86, 0, 3.32, 0.16);
      r(snow, 0, -0.79, 0, 3.23, 3.23, true);
      for (const s of sides) {
        b(sea, 0.6 * s, -0.33, 0, 0.66, 0.91, 0.48);
        o(sea, 0.6 * s + 0.21, -0.56, 0, 1.1, 0.49, 0.48);
        b(metal, 0.6 * s + 0.17, -0.77, 0, 1.09, 0.14, 0.13);
      }
      return;
    case "nitrogen":
      c(sea, 0, 0, 0, 1.06, 1.65);
      for (const y of [-0.82, 0.82]) o(metal, 0, y, 0, 1.08, 0.41, 1.08);
      c(ink, 0, 1.1, 0, 0.25, 0.35);
      r(red, 0, 1.29, 0, 0.74, 0.74, true);
      radial(6, (x, y) => l(snow, 0, 0, x * 0.4, y * 0.4, 0.069, 0.56));
      return;
  }
  l(gold, -0.11, 0.29, -0.29, -0.04, 0.089, 0.37);
  l(gold, -0.29, -0.04, 0.01, 0.031, 0.094, 0.37);
  l(gold, 0.01, 0.031, -0.21, -0.28, 0.081, 0.37);
}
