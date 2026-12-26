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
  revolver: ["gun", wood, "snap", 371, "На дуэль не подписывался!"],
  rifle: ["gun", wood, "thump", 141, "По мишени давай!"],
  sniper: ["gun", sea, "metal", 1021, "В прицеле мой гребень?"],
  uzi: ["gun", ink, "snap", 690, "Да понял я с первого!"],
  ak: ["gun", wood, "crunch", 244, "Весь курятник на ушах!"],
  minigun: ["gun", metal, "motor", 206, "Вентилятор сломался?!"],
  shotgun: ["gun", wood, "thump", 97, "Дробь считать будем?"],
  doublebarrel: ["gun", red, "boom", 161, "Оба сразу?!"],
  sawn: ["gun", tan, "thump", 208, "Коротко и громко!"],
  musket: ["gun", gold, "metal", 571, "А век какой сейчас?"],
  cannon: ["gun", ink, "boom", 86, "За борт не надо!"],
  nailer: ["gun", orange, "metal", 2430, "Стройка за стенкой!"],
  rubber: ["gun", blue, "pop", 344, "От меня отскочит!"],
  paintball: ["gun", green, "splash", 865, "Зелёный мне идёт?"],
  flare: ["gun", red, "jet", 102, "Нас и так заметили!"],
  silencer: ["gun", violet, "pop", 207, "Тихо подкрался!"],
  turret: ["gun", metal, "motor", 311, "Цель потеряна, ясно?!"],
  tnt: ["blast", red, "boom", 139, "Фитиль потуши!"],
  mine: ["drop", green, "boom", 91, "Шаг назад уже поздно?"],
  cracker: ["blast", pink, "snap", 812, "Праздник во дворе!"],
  fireworks: ["shower", violet, "glass", 913, "Салют прямо в клюв!"],
  missile: ["blast", red, "jet", 217, "Конечная — курятник!"],
  airstrike: ["shower", sea, "motor", 192, "Вылет задержите!"],
  barrel: ["blast", wood, "boom", 114, "Тут же порох!"],
  atom: ["blast", gold, "boom", 68, "Грибочек вырос!"],
  flash: ["blast", snow, "glass", 2217, "Я моргнуть не успел!"],
  implosion: ["orbit", blue, "zap", 326, "Всё к себе тащит!"],
  napalm: ["blast", orange, "jet", 151, "Уже поджарился!"],
  cluster: ["shower", green, "crunch", 273, "Опять по частям!"],
  torpedo: ["twirl", blue, "motor", 189, "Сухопутная торпеда?"],
  smoke: ["arc", metal, "jet", 88, "В тумане даже я красивый!"],
  pistol: ["classic", metal, "snap", 583, "Холостыми можно?"],
  grenade: ["classic", gold, "metal", 1479, "Чека у кого?"],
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

  if (id === "pistol") {
    b(metal, 0, 0.15, 0, 1.5, 0.21, 0.54);
    b(red, -0.55, 0.31, 0, 0.115, 0.11, 0.16);
    r(ink, -0.14, -0.42, 0, 0.44, 0.38);
    return;
  }
  if (id === "grenade") {
    r(gold, -0.31, 1.07, 0, 0.45, 0.47);
    return;
  }
  if (profiles[id]![0] === "gun") {
    if (id === "cannon") {
      c(ink, 0.14, 0.22, 0, 0.86, 2.42, 1.57);
      c(metal, 1.29, 0.22, 0, 1, 0.22, 1.57);
      for (const s of sides) {
        d(wood, -0.51, -0.28, s * 0.47, 1.12, 0.22);
        d(gold, -0.51, -0.28, s * 0.61, 0.31);
        r(ink, -0.51, -0.28, s * 0.58, 1.08);
        radial(8, (x, y) =>
          l(
            gold,
            -0.51,
            -0.28,
            x * 0.47 - 0.51,
            y * 0.47 - 0.28,
            0.055,
            s * 0.6,
          ),
        );
      }
      return;
    }
    const long = [
      "sniper",
      "rifle",
      "musket",
      "ak",
      "shotgun",
      "doublebarrel",
    ].includes(id);
    const spread = ["doublebarrel", "shotgun", "sawn"].includes(id);
    const tip = long ? 1.79 : id === "sawn" ? 0.84 : 1.18;
    b(ink, -0.07, 0, 0, 1.52, 0.54, 0.46);
    b(color, -0.14, 0.05, 0, 1.28, 0.34, 0.49);
    b(ink, -0.51, -0.5, 0, 0.36, 0.83, 0.4, -0.3);
    r(metal, -0.16, -0.34, 0, 0.47, 0.35);
    if (long) {
      b(color, -1.13, -0.18, 0, 0.93, 0.47, 0.41, 0.18);
      b(ink, -1.56, -0.23, 0, 0.15, 0.65, 0.5);
      b(wood, 0.69, -0.14, 0, 0.78, 0.26, 0.52);
    }
    c(metal, (tip + 0.41) / 2, 0, 0, 0.26, tip - 0.41, 1.57);
    c(ink, tip, 0, 0, 0.36, 0.17, 1.57);
    if (spread) c(ink, (tip + 0.37) / 2, 0.24, 0, 0.26, tip - 0.27, 1.57);
    for (let i = 0; i < 3; i++)
      b(metal, -0.61 + 0.1 * i, 0.07, 0.26, 0.052, 0.29, 0.046, -0.19);
    if (["ak", "uzi", "minigun", "turret"].includes(id)) {
      b(ink, 0.28, -0.62, 0, 0.34, 0.88, 0.39, 0.16);
      for (let i = 0; i < 4; i++)
        b(gold, 0.24 + i * 0.024, -0.42 - i * 0.146, 0.21, 0.26, 0.036, 0.02);
    }
    switch (id) {
      case "rifle":
      case "sniper":
        if (id === "sniper") {
          for (const s of sides)
            l(ink, 0.86, 0, 0.86 + s * 0.39, -0.78, 0.088, 0.25);
          c(ink, 1.85, 0, 0, 0.36, 0.42, 1.57);
        }
        c(ink, -0.1, 0.48, 0, 0.22, 1.17, 1.57);
        for (const s of sides)
          c(
            id === "sniper" ? sea : metal,
            -0.1 + s * 0.55,
            0.48,
            0,
            0.4,
            0.28,
            1.57,
          );
        g(red, 0.62, 0.48, 0, 0.1);
        break;
      case "revolver":
        d(metal, -0.18, 0, 0.21, 0.69, 0.34);
        radial(6, (x, y) => d(ink, x * 0.22 - 0.18, y * 0.22, 0.4, 0.12));
        break;
      case "minigun":
        d(gold, -0.21, 0.08, 0.26, 0.46).name = "rotor";
        b(ink, -0.21, 0.08, 0.34, 0.38, 0.11, 0.05).name = "rotor";
        radial(6, (x, y) => c(metal, 1, y * 0.32, x * 0.32, 0.16, 1.64, 1.57));
        for (const x of [0.58, 1.48]) c(ink, x, 0, 0, 0.87, 0.16, 1.57);
        break;
      case "turret":
        for (const s of sides) l(metal, 0, -0.29, s * 0.83, -1.06, 0.17);
        o(ink, -0.26, 0.36, 0, 0.69);
        g(red, -0.21, 0.39, 0.34, 0.29);
        break;
      case "paintball":
        o(green, -0.33, 0.61, 0, 1.06, 0.68, 0.62);
        c(violet, -0.93, -0.48, 0, 0.43, 1.03, 1.57);
        break;
      case "rubber":
        for (let i = 0; i < 4; i++) o(orange, 0.33 * i - 0.45, 0.37, 0, 0.33);
        break;
      case "flare":
        c(red, 0.71, 0.09, 0, 0.66, 1.49, 1.57);
        c(gold, 1.37, 0.09, 0, 0.72, 0.14, 1.57);
        break;
      case "silencer":
        c(ink, 1.43, 0, 0, 0.44, 1.17, 1.57);
        break;
      case "musket":
        b(gold, -0.21, 0.42, 0, 0.15, 0.42, 0.25, 0.36);
        for (const x of [0.35, 0.94, 1.48]) c(gold, x, 0, 0, 0.42, 0.11, 1.57);
        break;
      case "nailer":
        b(orange, 0, 0.28, 0, 1.34, 0.63, 0.58);
        b(ink, 0.43, -0.57, 0, 0.22, 1.05, 0.31);
        for (let i = 0; i < 6; i++)
          b(metal, 0.44, -0.36 - 0.12 * i, 0.16, 0.23, 0.04, 0.03);
        break;
      case "uzi":
        b(ink, 0, 0.44, 0, 0.79, 0.11, 0.18);
        for (const x of [-0.35, 0.35]) b(ink, x, 0.31, 0, 0.12, 0.34, 0.19);
        break;
      case "ak":
        b(wood, -0.01, 0.28, 0, 1.26, 0.12, 0.5);
        break;
      case "doublebarrel":
        c(gold, 0.78, 0.13, 0, 0.64, 0.16, 1.57);
        break;
      case "shotgun":
        for (let i = 0; i < 6; i++)
          b(ink, 0.39 + i * 0.11, -0.14, 0.26, 0.038, 0.25, 0.04);
        break;
      case "sawn":
        b(tan, -0.54, -0.51, 0, 0.41, 0.65, 0.43, -0.3);
        break;
    }
    return;
  }
  switch (id) {
    case "tnt":
      for (let i = -1; i <= 1; i++) c(red, 0.47 * i, 0, 0, 0.5, 1.58);
      for (const y of [-0.48, 0.48]) b(ink, 0, y, 0, 1.54, 0.2, 0.63);
      b(snow, 0, 0, 0.37, 1.07, 0.58, 0.17);
      d(red, 0, 0, 0.51, 0.42);
      break;
    case "mine":
      c(ink, 0, -0.22, 0, 1.94, 0.48);
      c(green, 0, 0.08, 0, 1.54, 0.3);
      c(red, 0, 0.26, 0, 0.71, 0.16);
      radial(9, (x, y) => o(gold, x * 0.8, 0.03, y * 0.8, 0.14));
      return;
    case "barrel":
      o(wood, 0, 0, 0, 1.59, 2.01, 1.59);
      for (const y of [-0.6, 0.6]) c(ink, 0, y, 0, 1.38, 0.17);
      c(wood, 0, 0, 0, 1.39, 1.52);
      b(gold, 0, 0, 0.8, 0.55, 0.55, 0.07, 0.79);
      break;
    case "atom":
      o(green, 0, 0.07, 0, 1.53, 1.93, 1.53);
      d(gold, 0, 0.06, 0.74, 0.9);
      radial(3, (x, y, i, a) =>
        b(ink, x * 0.24, 0.06 + y * 0.24, 0.83, 0.31, 0.25, 0.06, a),
      );
      d(ink, 0, 0.06, 0.84, 0.15);
      for (const s of sides)
        b(ink, 0.36 * s, -0.87, 0, 0.33, 0.75, 0.21, s * 0.27);
      return;
    case "implosion":
      o(ink, 0, 0, 0, 1.21);
      for (let i = 0; i < 3; i++)
        r(i === 1 ? violet : blue, 0, 0, 0, 2.21, 1.17).rotation.z = i * 1.04;
      g(snow, 0, 0, 0.59, 0.27);
      return;
    case "airstrike":
      o(sea, 0, 0, 0, 2.66, 0.52, 0.41);
      for (const s of sides) {
        b(metal, -0.28, 0.62 * s, 0, 0.53, 1.33, 0.2, s * 0.47);
        b(red, -1, 0.28 * s, 0, 0.29, 0.65, 0.23, s * 0.33);
      }
      o(blue, 0.46, 0, 0.15, 0.86, 0.33, 0.41);
      return;
    case "torpedo":
    case "missile":
      c(metal, 0, 0, 0, 0.73, 1.93, 1.57);
      k(color, 1.23, 0, 0, 0.76, 0.84, -1.57);
      for (const s of sides)
        b(color, -0.82, s * 0.41, 0, 0.44, 0.61, 0.19, s * 0.44);
      c(ink, -0.94, 0, 0, 0.84, 0.26, 1.57);
      g(orange, -1.42, 0, 0, 0.88, 0.43, 0.41);
      return;
    case "cluster":
      radial(6, (x, y) => o(green, x * 0.6, y * 0.6, 0, 0.74));
      o(ink, 0, 0, 0.24, 1);
      g(red, 0, 0, 0.77, 0.24);
      return;
    case "napalm":
      o(orange, 0, 0, 0, 1.4, 1.75, 1.4);
      for (let i = -1; i <= 1; i++)
        k(red, i * 0.36, 0.67, 0, 0.48, 1.25, i * 0.41);
      break;
    case "smoke":
    case "flash":
      c(color, 0, 0, 0, 0.98, 1.6);
      for (const y of [-0.68, 0.68]) c(ink, 0, y, 0, 1.05, 0.19);
      r(gold, 0.23, 0.92, 0, 0.42);
      for (const y of [-0.25, 0, 0.25])
        b(id === "flash" ? gold : ink, 0, y, 0.49, 0.55, 0.13, 0.1);
      return;
    case "fireworks":
    case "cracker":
      c(color, 0, 0, 0, 0.76, 1.53);
      k(red, 0, 0.98, 0, 1, 0.66);
      for (let i = -2; i <= 2; i++)
        b(gold, 0, 0.26 * i, 0.36, 0.65, 0.11, 0.12, 0.37);
      l(wood, 0.11, 0, 0.11, -1.37, 0.08);
      return;
  }
  l(ink, 0, 0.74, 0.35, 1.16, 0.08);
  g(gold, 0.37, 1.17, 0, 0.33).name = "pulse";
}
