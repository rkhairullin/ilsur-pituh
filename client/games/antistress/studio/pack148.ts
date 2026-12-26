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
  clone: ["orbit", blue, "glass", 813, "Только двойника не корми!"],
  portal: ["orbit", blue, "zap", 921, "Я где вышел?"],
  giant: ["ray", green, "motor", 135, "Семечки тоже увеличь!"],
  mini: ["ray", violet, "zap", 1860, "Верни мой рост!"],
  blackhole: ["orbit", violet, "motor", 99, "Затянуло с головой!"],
  laser: ["ray", red, "zap", 2184, "По глазам не свети!"],
  saber: ["swing", blue, "jet", 411, "Перо пополам!"],
  time: ["arc", gold, "metal", 1460, "Кто поставил на паузу?"],
  alien: ["flap", green, "tweet", 650, "Передайте им привет!"],
  satellite: ["shower", orange, "metal", 825, "Связь прямо с небес!"],
  jetpack: ["arc", orange, "jet", 149, "Посадка предусмотрена?"],
  warp: ["orbit", violet, "zap", 1488, "Я уже здесь?!"],
  wave: ["wave", blue, "splash", 885, "Круг подкинь!"],
  quake: ["wave", orange, "thump", 74, "Пол под лапами ходит!"],
  rain: ["shower", blue, "splash", 1844, "Хоть зонт раскрой!"],
  hail: ["shower", snow, "glass", 1410, "Лёд за шиворот!"],
  sand: ["wave", gold, "crunch", 418, "Песок в зубах!"],
  vine: ["pull", green, "snap", 250, "Отпусти хвост!"],
  geyser: ["rise", blue, "splash", 1313, "Подогрев выключи!"],
  avalanche: ["wave", snow, "boom", 82, "Хорошо хоть снег мягкий!"],
  ufo: ["classic", green, "zap", 700, ""],
  gravity: ["classic", violet, "zap", 320, "Куда меня тянет?!"],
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

  function star(x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 3; i++) b(snow, x, y, z, size, 0.062, 0.056, i * 1.047);
  }
  switch (id) {
    case "ufo":
      r(gold, 0, 0, 0, 2.41, 1.87, true);
      o(ink, 0, -0.12, 0, 1.62, 0.43, 1.24);
      g(green, 0, -0.32, 0, 0.74, 0.19, 0.66);
      o(blue, 0, 0.26, 0, 1.19, 0.9, 1.18);
      for (const x of [-0.4, 0, 0.4]) d(ink, x, 0.32, 0.51, 0.24);
      return;
    case "gravity":
      for (const s of sides) {
        b(violet, -0.83, 0.31 * s, 0, 0.87, 0.16, 0.3, 0.31 * s);
        g(blue, -1.25, 0.18 * s, 0, 0.23);
      }
      r(blue, 0.1, 0, 0.28, 0.46);
      return;
    case "clone":
      for (const s of sides) {
        o(s < 0 ? blue : violet, 0.51 * s, 0, 0, 0.92, 1.12, 0.83);
        o(snow, 0.51 * s, 0.51, 0, 0.86);
        for (const j of sides) o(ink, 0.51 * s + 0.16 * j, 0.57, 0.41, 0.122);
        k(gold, 0.51 * s, 0.38, 0.54, 0.25, 0.39, Math.PI);
        o(red, 0.51 * s, 0.98, 0, 0.39, 0.31, 0.24);
        r(s < 0 ? blue : violet, 0.51 * s, -0.65, 0, 1.1, 1.1, true);
      }
      return;
    case "portal":
    case "warp":
    case "blackhole": {
      const hole = id === "blackhole";
      if (hole) o(0x060415, 0, 0, 0, 1.63);
      for (let i = 0; i < 5; i++) {
        const w = 2.69 - i * 0.32;
        const m = r(
          i % 2 ? (hole ? orange : blue) : violet,
          0,
          0,
          -i * 0.14,
          w,
          hole ? 0.82 : 2.78 - i * 0.34,
        );
        m.rotation.z = hole ? 0.36 : i * 0.24;
        m.rotation.y = i * 0.14;
      }
      radial(9, (x, y, i) =>
        g(i % 2 ? snow : gold, x * 1.25, y * 1.24, 0.3, 0.097),
      );
      if (id === "warp")
        for (const s of sides)
          for (let i = -1; i <= 1; i++)
            l(snow, i * 0.51 - 0.17, 0.36 * s, i * 0.51 + 0.2, 0, 0.12, 0.55);
      return;
    }
    case "giant":
    case "mini":
      r(color, 0, 0.29, 0, 1.81);
      r(metal, 0, 0.29, 0, 1.62);
      l(ink, -0.45, -0.37, -1.12, -1.08, 0.3);
      l(color, -0.45, 0.29, 0.45, 0.29, 0.16);
      if (id === "giant") l(color, 0, -0.16, 0, 0.75, 0.16);
      g(snow, 0.47, 0.81, 0.06, 0.22);
      return;
    case "laser":
      c(ink, 0, 0, 0, 0.63, 2.11, 1.57);
      for (let i = 0; i < 4; i++)
        c(red, i * 0.21 - 0.26, 0, 0, 0.68, 0.083, 1.57);
      k(metal, 1.24, 0, 0, 0.77, 0.59, -1.57);
      g(red, 1.59, 0, 0, 0.31);
      b(ink, -0.57, -0.53, 0, 0.31, 0.64, 0.32, -0.31);
      return;
    case "saber":
      c(ink, 0, -0.97, 0, 0.33, 1.02);
      for (let i = -2; i <= 2; i++)
        c(metal, 0, -0.93 + i * 0.17, 0, 0.36, 0.063);
      c(blue, 0, 0.57, 0, 0.27, 2.23);
      g(snow, 0, 0.57, 0.12, 0.08, 2.22, 0.06);
      o(blue, 0, 1.68, 0, 0.27);
      return;
    case "time":
      d(gold, 0, 0, 0, 1.93, 0.48);
      d(snow, 0, 0, 0.26, 1.68);
      radial(12, (x, y, i, a) =>
        b(ink, 0.68 * x, 0.68 * y, 0.34, 0.18, 0.054, 0.04, a),
      );
      l(red, 0, 0, 0.01, 0.64, 0.07, 0.38);
      l(ink, 0, 0, 0.39, -0.2, 0.09, 0.39);
      d(gold, 0, 0, 0.41, 0.19);
      r(gold, 0, 1.14, 0, 0.42);
      return;
    case "alien":
      o(green, 0, 0.27, 0, 1.59, 1.31, 1.3);
      o(violet, 0, -0.65, 0, 1.14, 0.94, 0.89);
      for (const s of sides) {
        o(ink, s * 0.35, 0.27, 0.56, 0.39, 0.56, 0.21, -0.51 * s);
        g(snow, s * 0.35, 0.34, 0.69, 0.1);
        l(green, 0.42 * s, 0.65, 0.75 * s, 1.11, 0.063);
        g(gold, 0.75 * s, 1.12, 0, 0.21);
        o(green, 0.81 * s, -0.5, 0, 0.78, 0.22, 0.26, 0.47 * s).name = "wing";
      }
      return;
    case "satellite":
      b(gold, 0, 0, 0, 0.85, 1.1, 0.85);
      for (const s of sides) {
        b(ink, s * 1.04, 0, 0, 1.22, 0.88, 0.22);
        for (let i = 0; i < 3; i++)
          for (const y of [-0.19, 0.19])
            b(sea, s * (0.64 + i * 0.39), y, 0.14, 0.36, 0.35, 0.06);
      }
      o(metal, 0, 0.62, 0, 1.03, 0.43, 0.92);
      l(ink, 0, 0.63, 0.15, 1.1, 0.08);
      g(red, 0.15, 1.11, 0, 0.19);
      return;
    case "jetpack":
      b(ink, 0, 0, 0, 1.27, 1, 0.63);
      for (const s of sides) {
        c(metal, 0.51 * s, 0, 0, 0.62, 1.18);
        o(red, 0.51 * s, 0.58, 0, 0.64);
        c(ink, 0.51 * s, -0.63, 0, 0.73, 0.24);
        k(orange, 0.51 * s, -1.19, 0, 0.62, 1.02, Math.PI);
        g(gold, 0.51 * s, -1, 0.24, 0.31, 0.61, 0.22);
      }
      return;
    case "wave":
      for (let i = 0; i < 9; i++) {
        const a = i * 0.341;
        o(
          i % 2 ? sea : blue,
          -0.81 * Math.sin(a),
          -0.38 - 0.9 * Math.cos(a),
          0,
          0.86,
          1.25,
          1,
        );
        o(snow, -0.78 * Math.sin(a), 0.26 - 0.93 * Math.cos(a), 0.41, 0.43);
      }
      for (let i = -2; i <= 2; i++)
        o(blue, i * 0.6, -0.91, 0, 0.99, 0.58, 1.12);
      return;
    case "quake":
      for (let i = -3; i <= 3; i++) {
        const h = 1.28 + 0.61 * Math.sin(i * 5);
        b(wood, 0.45 * i, h / 2, 0, 0.43, h, 1.03, i * 0.026);
        b(orange, 0.45 * i, h, 0, 0.44, 0.091, 1.07);
        b(gold, 0.45 * i, h * 0.6, 0.55, 0.06, h * 0.53, 0.044, -0.22);
      }
      return;
    case "rain":
      o(blue, 0, -0.13, 0, 0.71, 0.93, 0.71);
      k(blue, 0, 0.43, 0, 0.69, 0.92);
      g(snow, 0.1, 0, 0.32, 0.12, 0.33, 0.11);
      return;
    case "hail":
      part("gem", blue, 0, 0, 0, 1.38, 1.43, 1.45);
      part("gem", snow, 0.18, 0.13, 0.28, 0.88, 1.14, 0.86);
      star(-0.25, 0.12, 0.5, 0.47);
      return;
    case "sand":
      for (let j = -3; j <= 3; j++) {
        const y = j * 0.29;
        r(
          j % 2 ? gold : tan,
          0.45 * Math.sin(y * 2),
          y,
          0,
          2.24,
          0.63,
        ).rotation.x = 0.94;
        for (const s of sides)
          o(wood, 0.91 * s + 0.17 * Math.sin(j), y, 0.23, 0.17);
      }
      return;
    case "vine":
      for (let i = -6; i <= 6; i++) {
        const y = 0.34 * Math.sin(i * 0.65);
        l(
          green,
          i * 0.23,
          y,
          (i + 1) * 0.23,
          0.34 * Math.sin((i + 1) * 0.65),
          0.18,
        );
        if (i % 2)
          o(0x288339, i * 0.23, y + 0.28, 0.09, 0.33, 0.75, 0.21, i * 0.7);
      }
      return;
    case "geyser":
      for (let j = -3; j <= 3; j++) {
        const h = 2.86 - Math.abs(j) * 0.51;
        l(j % 2 ? blue : sea, 0, 0, j * 0.35, h, 0.31);
        o(snow, j * 0.35, h, 0, 0.53, 0.41, 0.48);
        g(blue, j * 0.39, h + 0.37, 0.11, 0.21);
      }
      r(snow, 0, 0.18, 0, 2, 2, true);
      return;
    case "avalanche":
      for (let i = -2; i <= 2; i++) {
        o(snow, i * 0.56, -0.56, 0, 1.28);
        o(0xbceafa, i * 0.51, 0.04, -0.28, 0.94);
        o(snow, i * 0.46, 0.9 - Math.abs(i) * 0.32, 0.06, 1.08);
      }
      star(0, 0.91, 0.59, 0.58);
      return;
  }
}
