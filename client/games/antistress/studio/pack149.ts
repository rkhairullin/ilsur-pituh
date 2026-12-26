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
  tomato: ["throw", red, "splash", 569, "Салат без меня!"],
  cake: ["arc", pink, "splash", 464, "Мне кусочек, не весь!"],
  lemon: ["throw", gold, "pop", 1050, "Кисло-то как!"],
  pepper: ["twirl", red, "jet", 184, "Молока скорее!"],
  soda: ["arc", red, "splash", 1220, "Я же просил не трясти!"],
  pizza: ["twirl", orange, "crunch", 238, "С доставкой в клюв!"],
  honey: ["arc", gold, "pop", 311, "Клюв склеился!"],
  butter: ["throw", gold, "snap", 225, "Пол натёрли?"],
  coconut: ["throw", wood, "thump", 154, "Скорлупа крепче лба!"],
  berries: ["shower", violet, "splash", 937, "Вот это компот!"],
  pillow: ["arc", snow, "thump", 91, "Ещё пять минут!"],
  balloon: ["arc", pink, "pop", 1125, "Куда канат привязали?"],
  soap: ["twirl", blue, "splash", 1295, "За ушами уже мыл!"],
  magnet: ["pull", red, "motor", 173, "Меня к тебе тянет!"],
  banana: ["throw", gold, "snap", 185, "Тормоза отказали!"],
  duck: ["arc", gold, "pop", 1370, "Кря? Я не такой!"],
  boomerang: ["pull", orange, "jet", 382, "Он ещё вернётся?!"],
  confetti: ["blast", pink, "pop", 699, "Наконец-то праздник!"],
  clown: ["flap", violet, "tweet", 422, "Нос-то настоящий?"],
  bell: ["swing", gold, "metal", 847, "Звон в обоих ушах!"],
  yoyo: ["orbit", red, "motor", 338, "Хватит дёргать!"],
  pump: ["jab", orange, "jet", 129, "Надувай понемногу!"],
  vacuum: ["pull", blue, "motor", 284, "Перья из мешка верни!"],
  glove: ["jab", red, "thump", 122, "Пружину кто взвёл?"],
  fish: ["twirl", blue, "snap", 519, "Не первой свежести!"],
  dice: ["twirl", snow, "crunch", 343, "Опять единица?"],
  mirror: ["arc", blue, "glass", 1346, "Это я такой широкий?"],
  spring: ["classic", blue, "pop", 374, ""],
  egg: ["classic", snow, "crunch", 432, ""],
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

  function leaves(y: number) {
    radial(
      5,
      (x, z) =>
        (o(green, 0.32 * x, y, 0.32 * z, 0.65, 0.14, 0.26).rotation.y =
          -Math.atan2(z, x)),
    );
    c(0x358849, 0, y + 0.11, 0, 0.14, 0.37);
  }
  switch (id) {
    case "spring":
      c(sea, 0, 0.12, 0, 2.32, 0.22);
      r(red, 0, 0.24, 0, 2.35, 2.35, true);
      radial(12, (x, y, i) =>
        o(i % 2 ? gold : snow, 1.1 * x, 0.23, 1.1 * y, 0.14),
      );
      return;
    case "egg":
      for (let j = -2; j <= 2; j++)
        o(
          0xd9a770,
          j * 0.12,
          -0.09 + Math.cos(6 * j + 1) * 0.16,
          0.434,
          0.051,
          0.083,
          0.051,
        );
      return;
    case "tomato":
      o(red, 0, 0, 0, 1.66, 1.37, 1.57);
      for (const x of [-0.31, 0.31]) o(red, x, 0, 0.21, 0.97, 1.27, 1.22);
      leaves(0.64);
      g(snow, -0.37, 0.31, 0.73, 0.21, 0.1, 0.04);
      return;
    case "cake":
      c(tan, 0, -0.19, 0, 1.99, 0.91);
      for (const y of [-0.26, 0.25]) c(pink, 0, y, 0, 2.02, 0.15);
      c(snow, 0, 0.37, 0, 2.1, 0.23);
      radial(10, (x, y, i) => {
        o(snow, 0.84 * x, 0.52, 0.84 * y, 0.31);
        if (i % 2) o(red, x * 0.82, 0.69, 0.82 * y, 0.24);
      });
      c(blue, 0, 0.78, 0, 0.12, 0.73);
      g(orange, 0, 1.28, 0, 0.23, 0.34, 0.23);
      return;
    case "lemon":
      d(gold, 0, 0, 0, 1.76, 0.79);
      d(snow, 0, 0, 0.4, 1.51);
      d(gold, 0, 0, 0.46, 1.34);
      radial(9, (x, y) => l(snow, 0, 0, x * 0.69, y * 0.69, 0.049, 0.52));
      return;
    case "pepper":
      for (let j = 0; j < 9; j++)
        o(
          red,
          0.56 * Math.cos(j * 0.31) - 0.37,
          0.66 - 0.2 * j,
          0,
          0.85 - 0.077 * j,
        );
      leaves(0.92);
      return;
    case "soda":
      c(red, 0, -0.1, 0, 1.09, 1.65);
      for (const y of [-0.91, 0.72]) c(metal, 0, y, 0, 1.15, 0.12);
      b(snow, 0, 0, 0.51, 0.92, 0.27, 0.11, 0.38);
      l(blue, 0.15, 0.61, -0.07, 1.25, 0.12);
      l(blue, -0.07, 1.25, 0.4, 1.46, 0.12);
      for (let i = 0; i < 5; i++)
        o(snow, -0.31 + 0.26 * Math.sin(i * 3), 0.78 + 0.17 * i, 0.18, 0.13);
      return;
    case "pizza":
      d(wood, 0, 0, 0, 2.21, 0.31);
      d(tan, 0, 0, 0.14, 2.18, 0.25);
      d(red, 0, 0, 0.27, 1.92);
      d(gold, 0, 0, 0.32, 1.81);
      radial(7, (x, y) => {
        d(red, 0.64 * x, 0.64 * y, 0.41, 0.35);
        r(ink, x * 0.37, y * 0.37, 0.405, 0.17);
      });
      d(red, 0, 0, 0.42, 0.39);
      return;
    case "honey":
      o(orange, 0, -0.14, 0, 1.61, 1.58, 1.51);
      c(wood, 0, 0.59, 0, 1.13, 0.27);
      d(snow, 0, -0.12, 0.71, 0.87);
      o(gold, 0, -0.09, 0.81, 0.65, 0.39, 0.14);
      for (const x of [-0.12, 0.12]) b(ink, x, -0.08, 0.87, 0.086, 0.36, 0.051);
      o(gold, 0.51, 0.39, 0.36, 0.21, 0.68, 0.33);
      return;
    case "butter":
      b(gold, 0, 0, 0, 2.08, 0.91, 1.14);
      b(snow, -0.5, 0, 0, 1.15, 0.97, 1.19);
      b(sea, -0.5, 0, 0.62, 1.14, 0.46, 0.03);
      o(gold, -0.49, 0, 0.68, 0.44, 0.31, 0.08);
      b(metal, -1, 0.52, 0, 0.63, 0.13, 1.18, 0.4);
      return;
    case "coconut":
      o(wood, 0, 0, 0, 1.68);
      radial(3, (x, y) => d(0x48221b, x * 0.26, y * 0.26, 0.79, 0.24));
      for (const s of sides)
        o(tan, 0.56 * s, 0.21, 0.55, 0.086, 0.59, 0.1, 0.41 * s);
      return;
    case "berries":
      for (const x of [-0.39, 0.39, 0]) {
        o(violet, x, x ? 0 : -0.58, 0, 0.95);
        o(ink, x, x ? 0 : -0.58, 0.47, 0.21);
      }
      leaves(0.45);
      return;
    case "pillow":
      o(snow, 0, 0, 0, 2.22, 1.59, 0.96);
      for (const x of sides)
        for (const y of sides)
          o(snow, 0.86 * x, 0.56 * y, 0, 0.66, 0.42, 0.51, 0.64 * x * y);
      r(blue, 0, 0, 0, 2.23, 1.51);
      d(blue, 0, 0, 0.47, 0.18);
      return;
    case "balloon":
      o(pink, 0, 0.41, 0, 1.56, 1.95, 1.49);
      k(red, 0, -0.62, 0, 0.31, 0.28);
      g(snow, -0.32, 0.84, 0.59, 0.24, 0.49, 0.11);
      for (let i = 0; i < 6; i++)
        l(
          ink,
          0.12 * Math.sin(i),
          -0.72 - 0.16 * i,
          0.12 * Math.sin(i + 1),
          -0.88 - 0.16 * i,
          0.033,
        );
      return;
    case "soap":
      o(blue, 0, 0, 0, 2.16, 1.16, 1.17);
      r(snow, 0, 0, 0.51, 1.17, 0.57);
      for (let j = 0; j < 7; j++)
        r(
          j % 2 ? snow : pink,
          Math.sin(j) * 0.9,
          0.51 + j * 0.12,
          0.21,
          0.32 + 0.12 * Math.cos(j),
        );
      return;
    case "magnet":
      r(red, -0.42, 0, 0, 1.66).scale.z = 6;
      for (const s of sides) {
        b(red, 0.2, s * 0.72, 0, 1.47, 0.41, 0.48);
        b(metal, 1, s * 0.72, 0, 0.46, 0.42, 0.5);
        b(snow, 0.39, s * 0.72, 0.26, 0.31, 0.073, 0.043);
      }
      b(snow, 0.39, 0.72, 0.26, 0.071, 0.28, 0.04);
      return;
    case "banana":
      for (const s of sides) {
        l(gold, 0, 0.31, 0.78 * s, -0.53, 0.34);
        o(gold, s * 0.91, -0.55, 0, 0.75, 0.31, 0.38, s * 0.34);
      }
      l(gold, 0, 0.16, 0.12, 0.86, 0.29);
      o(wood, 0.12, 0.88, 0, 0.31, 0.16, 0.3);
      o(snow, 0, -0.21, 0.27, 0.39, 1.01, 0.4);
      return;
    case "duck":
      o(gold, -0.1, -0.31, 0, 1.87, 1.13, 1.25);
      o(gold, 0.34, 0.44, 0, 1.25);
      o(orange, 0.89, 0.32, 0.34, 0.84, 0.28, 0.59);
      o(ink, 0.51, 0.55, 0.57, 0.19);
      g(snow, 0.54, 0.59, 0.65, 0.067);
      o(orange, -0.29, -0.32, 0.54, 1.07, 0.58, 0.33, -0.21);
      k(gold, -0.83, -0.09, 0, 0.47, 0.72, 0.78);
      return;
    case "boomerang":
      for (const s of sides) {
        l(orange, 0, 0.53, s * 1.18, -0.53, 0.37);
        l(snow, s * 0.8, -0.19, s * 0.98, -0.36, 0.4);
        o(sea, s * 1.17, -0.53, 0, 0.44);
      }
      o(orange, 0, 0.49, 0, 0.49);
      return;
    case "confetti":
      k(violet, 0, 0, 0, 1.18, 1.9, Math.PI);
      for (let j = 0; j < 4; j++)
        c(j % 2 ? gold : pink, 0, j * 0.38 - 0.56, 0, 0.28 + j * 0.24, 0.125);
      radial(8, (x, y, i, a) =>
        b(i % 2 ? blue : red, x, 0.89 + y * 0.43, 0, 0.15, 0.35, 0.07, a),
      );
      return;
    case "clown":
      o(snow, 0, 0, 0, 1.64);
      for (const s of sides) {
        o(red, 0.83 * s, 0, 0, 0.74);
        o(pink, 0.44 * s, -0.26, 0.64, 0.36);
      }
      eyes(0.16, 0.74, 0.29);
      o(red, 0, -0.11, 0.86, 0.46);
      o(ink, 0, -0.48, 0.64, 0.49, 0.21, 0.08);
      k(violet, 0, 1, 0, 1.04, 0.94);
      o(gold, 0, 1.51, 0, 0.29);
      return;
    case "bell":
      o(gold, 0, 0.33, 0, 1.34, 1.51, 1.34);
      c(gold, 0, -0.14, 0, 1.41, 0.87);
      c(orange, 0, -0.52, 0, 1.78, 0.25);
      o(ink, 0, -0.76, 0, 0.44);
      r(wood, 0, 1.21, 0, 0.43);
      return;
    case "yoyo":
      for (const z of [-0.28, 0.28]) {
        d(red, 0, 0, z, 1.56, 0.4);
        r(gold, 0, 0, z * 1.76, 1.14);
      }
      d(ink, 0, 0, 0, 0.41, 0.67);
      d(snow, 0, 0, 0.51, 0.33);
      l(ink, 0, 0, 0.29, 1.5, 0.05);
      return;
    case "pump":
      c(orange, 0, 0, 0, 0.64, 1.52);
      c(metal, 0, 0.89, 0, 0.21, 0.63);
      b(ink, 0, 1.22, 0, 1.42, 0.18, 0.22);
      b(ink, 0, -0.79, 0, 1.41, 0.17, 0.58);
      r(ink, 0.53, -0.07, 0, 1.12, 1.52);
      d(snow, 0, 0.24, 0.33, 0.5);
      l(red, 0, 0.24, 0.15, 0.35, 0.05, 0.42);
      return;
    case "vacuum":
      o(blue, -0.57, -0.23, 0, 1.44, 1.19, 1.16);
      d(ink, -0.68, -0.55, 0.55, 0.68);
      d(metal, -0.68, -0.55, 0.63, 0.34);
      r(ink, -0.39, 0.45, 0, 1.35, 1.26);
      l(metal, 0.24, 0.68, 1.05, -0.49, 0.22);
      b(ink, 1, -0.56, 0, 0.83, 0.26, 0.83);
      return;
    case "glove":
      for (let i = 0; i < 8; i++)
        r(metal, -1.34 + i * 0.19, 0, 0, 0.53, 0.74).rotation.y = 0.72;
      o(red, 0.55, 0, 0, 1.37, 1.29, 1.11);
      o(red, 0.41, -0.41, 0.32, 0.83, 0.48, 0.62);
      b(snow, 0, 0, 0, 0.27, 1, 1);
      return;
    case "fish":
      o(sea, 0, 0, 0, 2.04, 1.04, 0.78);
      o(blue, 0, -0.19, 0.22, 1.76, 0.59, 0.38);
      for (const s of sides)
        o(sea, -1.07, s * 0.21, 0, 0.74, 0.37, 0.26, -s * 0.62);
      d(snow, 0.64, 0.11, 0.36, 0.39);
      d(ink, 0.7, 0.12, 0.44, 0.19);
      k(sea, -0.16, 0.53, 0, 0.6, 0.56, 0.45);
      return;
    case "dice":
      b(snow, 0, 0, 0, 1.52, 1.52, 1.52);
      for (const s of sides)
        for (const t of sides) {
          d(ink, s * 0.42, t * 0.42, 0.79, 0.23);
          o(ink, 0.78 * s, 0.34 * t, 0, 0.12, 0.21, 0.21);
        }
      d(ink, 0, 0, 0.79, 0.24);
      o(ink, 0, 0.78, 0, 0.29, 0.086, 0.29);
      return;
    case "mirror":
      o(gold, 0, 0.26, 0, 1.71, 2, 0.35);
      o(blue, 0, 0.26, 0.09, 1.48, 1.76, 0.36);
      l(snow, -0.48, 0.21, 0.11, 0.87, 0.09, 0.29);
      l(snow, -0.19, 0.23, 0.12, 0.57, 0.05, 0.3);
      c(wood, 0, -1, 0, 0.28, 0.84);
      return;
  }
}
