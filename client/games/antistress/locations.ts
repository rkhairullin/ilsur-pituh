import * as T from "three";

// Horizontal and vertical launch speeds in scene units per second.
export const impacts = [
  undefined,
  { vx: -3, vy: 3, reaction: "bolt" },
  { vx: -8, vy: 3 },
  { vx: -2, vy: 5, reaction: "torch" },
  { vx: -1.5, vy: 2 },
  { vx: -9, vy: 3 },
  { vx: -10, vy: 6, mill: true },
  { vx: -1, vy: 11, reaction: "blast" },
  { vx: -4, vy: 5, reaction: "matchstick" },
  { vx: 2, vy: 7, reaction: "lava" },
  { vx: -3, vy: 2, head: true },
] as const;

export const locations = [
  ["Курятник", ""],
  ["Хрущёвка", "Включить телевизор"],
  ["Гараж", "Раскрутить колесо"],
  ["Баня", "Поддать пару"],
  ["Офис", "Разбросать бумаги"],
  ["Спортзал", "Раскачать грушу"],
  ["Деревня", "Запустить мельницу"],
  ["Космос", "Запустить ракету"],
  ["Лаборатория", "Вспенить реактив"],
  ["Адский курятник", "Разжечь пламя"],
  ["Голубая устрица", "Уронить диско-шар"],
] as const;

type Piece = (
  parent: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape?: T.BufferGeometry,
) => T.Mesh;

export function decorate(
  id: number,
  piece: Piece,
  sphere: T.BufferGeometry,
  { tube, cone, ring }: Record<"tube" | "cone" | "ring", T.BufferGeometry>,
) {
  const room = new T.Group(),
    prop = new T.Group();
  room.add(prop);
  const box = (
    c: number,
    x: number,
    y: number,
    w: number,
    h: number,
    z = -2.4,
    d = 0.2,
  ) => piece(room, c, x, y, z, w, h, d);
  const orb = (c: number, x: number, y: number, r: number, z = -2) =>
    piece(room, c, x, y, z, r, r, r, sphere);
  const white = 0xfff3db,
    dark = 0x232338,
    steel = 0x8493a8,
    wood = 0x914b31,
    gold = 0xffbb32,
    pink = 0xff408a,
    blue = 0x38deff;
  const wall = [
    0, 0xcc956a, 0x536275, 0xbc7941, 0x8dbac9, 0x383956, 0x70ccfa, 0x111333,
    0x40838b, 0x580e25, 0x221047,
  ][id]!;
  box(wall, 0, 3, 8, 6, -2.9);
  box(dark, 0, -0.13, 7.2, 0.24, 0, 6);
  const floor = [
    0,
    wood,
    0x383f53,
    wood,
    0x504258,
    0x25233e,
    0x73b947,
    0x181333,
    0x285764,
    0x572332,
    0x230938,
  ][id]!;
  for (let i = 0; i < 12; i++)
    box(floor, (i - 5.5) * 0.6, -0.06, 0.59, 0.12, 0, 5.9);
  for (const side of [-1, 1]) {
    box(wall, side * 3.6, 3, 0.14, 6, -1, 3.8);
    if (id === 6 || id === 7) continue;
    for (const z of [-1.8, 0.72]) {
      box(floor, side * 3.48, 2.5, 0.16, 5, z, 0.18);
      for (const y of [1.1, 3.6])
        box(id === 10 ? pink : steel, side * 3.46, y, 0.2, 0.12, z, 0.2);
    }
    box(floor, side * 3.46, 0.29, 0.18, 0.58, -0.54, 2.8);
  }
  box(dark, 0, 0.13, 7.2, 0.26, -2.65);
  prop.position.set(2.12, 1.6, 0);
  const part = (
    c: number,
    x: number,
    y: number,
    w: number,
    h: number,
    d = 0.2,
    z = 0,
  ) => piece(prop, c, x, y, z, w, h, d);
  // Probe points follow the moving parts in the same plane as the hero.
  const probes: T.Vector3[] = [];
  let radius = 0.25;
  function probe(x: number, y: number, r: number) {
    probes.push(new T.Vector3(x, y, 0));
    radius = r;
  }
  let animate: (t: number) => void;
  switch (id) {
    case 1: {
      box(0x9b433d, -1.6, 0.48, 3, 1, -1, 1.4);
      for (const x of [-2.35, -0.85])
        box(0xdb7760, x, 0.98, 1.45, 0.85, -1.45, 0.5);
      box(wood, 2.12, 0.45, 1.85, 0.9, 0, 1);
      part(dark, 0, 0, 1.7, 1.32, 0.8);
      for (const s of [-1, 1])
        part(steel, s * 0.22, 0.89, 0.04, 0.8).rotation.z = -s * 0.6;
      for (let i = 0; i < 6; i++)
        part(
          [0xfa2347, 0xff8724, gold, 0x24c669, 0x1797ff, 0x903bea][i]!,
          (i - 2.5) * 0.23,
          0,
          0.23,
          0.97,
          0.05,
          0.43,
        );
      const screen = part(0x394455, 0, 0, 1.4, 1, 0.04, 0.49);
      const spark = part(gold, 0, 0, 0.34, 0.12, 0.1, 0.6);
      probes.push(spark.position);
      animate = (t) => {
        spark.visible = t > 0.01 && t < 0.9;
        spark.position.x = -6 * t;
        spark.rotation.z = Math.sin(45 * t);
        screen.visible = !t;
      };
      break;
    }
    case 2: {
      box(0xb32f28, -2, 0.76, 2, 1.52, -1, 1);
      for (let i = 0; i < 4; i++)
        box(dark, -2, 0.3 + i * 0.33, 1.7, 0.08, -0.48);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        part(
          0x15152b,
          Math.sin(a) * 0.91,
          Math.cos(a) * 0.91,
          0.29,
          0.15,
          0.43,
        ).rotation.z = -a;
      }
      prop.position.y = 1;
      piece(prop, dark, 0, 0, 0, 2, 2, 0.75, sphere);
      for (let i = 0; i < 3; i++)
        part(steel, 0, 0, 0.16, 1.38, 0.1, 0.38).rotation.z = (i * Math.PI) / 3;
      piece(prop, steel, 0, 0, 0.38, 1.38, 1.38, 0.65, ring);
      piece(prop, gold, 0, 0, 0.46, 0.28, 0.28, 0.16, sphere);
      part(gold, 0, 0.65, 0.22, 0.18, 0.1, 0.45);
      probe(0, 0, 1);
      animate = (t) => {
        prop.position.x = 2.12 - 4.6 * Math.sin((Math.min(t, 2) * Math.PI) / 2);
        prop.rotation.z = 2.12 - prop.position.x;
      };
      break;
    }
    case 3: {
      probe(0, 0, 0.55);
      for (let i = 0; i < 4; i++)
        box(0xe6aa66, -1.4, 0.23 + i * 0.32, 3.8, 0.26, -1.6, 1.7);
      box(dark, 2.12, 0.55, 1.5, 1.1, 0, 1);
      box(0xff6320, 2.12, 0.5, 1, 0.57, 0.52);
      for (let i = 0; i < 6; i++) orb(steel, 1.56 + i * 0.22, 1.14, 0.4, 0);
      for (let i = 0; i < 12; i++)
        piece(
          prop,
          white,
          Math.sin(i) * 0.56,
          i * 0.15,
          0,
          0.45,
          0.45,
          0.45,
          sphere,
        );
      animate = (t) => {
        prop.visible = t > 0;
        prop.position.x = 2.12 - Math.min(t * 4, 4);
        prop.position.y = 1.4 + (t % 1.8);
      };
      break;
    }
    case 4: {
      box(wood, 0, 1, 6, 0.16, -0.8, 1.5);
      for (const x of [-2.65, 2.65]) box(dark, x, 0.5, 0.14, 1, -0.8, 1);
      box(dark, -2, 1.82, 1.8, 1.3, -0.8);
      box(blue, -2, 1.82, 1.62, 1.12, -0.66);
      for (let i = 0; i < 6; i++) {
        box(
          [0xff3355, 0xff9231, gold, 0x39c781, blue, 0x985af3][i]!,
          -2.56 + i * 0.22,
          1.7 + i * 0.049,
          0.17,
          0.3 + i * 0.098,
          -0.54,
          0.05,
        );
      }
      box(dark, -2, 1.17, 0.23, 0.28, -0.8);
      box(dark, -2, 1.11, 1.02, 0.06, -0.8, 0.6);
      prop.position.y = 1.1;
      const papers = Array.from({ length: 12 }, () =>
        part(white, 0, 0, 0.76, 0.018, 0.53),
      );
      probes.push(...papers.map((p) => p.position));
      animate = (t) =>
        papers.forEach((p, i) => {
          const a = Math.min(t, 1);
          p.position.set(
            -a * i * 0.37,
            i * 0.022 + Math.sin(a * Math.PI) * (0.85 + i * 0.07),
            a * Math.sin(i),
          );
          p.rotation.z = a * Math.PI * 2;
        });
      break;
    }
    case 5: {
      probe(0, -2.76, 0.5);
      for (const y of [0.55, 1.45]) {
        box(steel, -1.9, y, 2.55, 0.09, -1);
        for (const x of [-2.9, -0.9]) box(dark, x, y, 0.33, 0.87, -1, 0.86);
      }
      prop.position.y = 4.6;
      part(steel, 0, -0.8, 0.07, 1.6);
      piece(prop, 0xc62a41, 0, -2.76, 0, 1, 2.4, 1, tube);
      for (const x of [-0.32, 0.32])
        part(dark, x, -1.37, 0.066, 0.72).rotation.z = x * 1.55;
      for (const x of [-0.1, 0.1])
        piece(prop, white, x, -2.48, 0.5, 0.18, 0.51, 0.05, sphere).rotation.z =
          -x * 4;
      for (const y of [-1.8, -3.7])
        piece(prop, dark, 0, y, 0, 1.04, 0.24, 1.04, tube);
      animate = (t) => {
        prop.rotation.z = -Math.sin(t * 4) * 0.91 * Math.exp(-t * 0.3);
      };
      break;
    }
    case 6: {
      box(white, -2, 1, 1.8, 2, -1, 1);
      box(wood, -2, 0.65, 0.68, 1.3, -0.42);
      box(0xce4734, -2, 2, 1.55, 1.55, -1, 1.2).rotation.z = Math.PI / 4;
      box(white, 2.12, 1.18, 1.1, 2.36, -0.8, 1);
      for (const x of [-2.62, -1.38]) {
        box(blue, x, 0.84, 0.37, 0.52, -0.42);
        box(white, x, 0.84, 0.042, 0.52, -0.3);
        box(white, x, 0.84, 0.37, 0.045, -0.3);
      }
      orb(gold, -2, 1.97, 0.52, -0.3);
      for (const x of [-3.13, 3.14]) {
        piece(room, wood, x, 0.76, -1.67, 0.24, 1.52, 0.24, tube);
        for (const y of [1.48, 2.1, 2.65])
          piece(
            room,
            y > 2 ? 0x448b56 : 0x27704a,
            x,
            y,
            -1.67,
            1.48 - y * 0.22,
            1.45,
            1.48 - y * 0.22,
            cone,
          );
      }
      prop.position.y = 2.33;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        part(
          0xaf6240,
          -Math.sin(a) * 0.78,
          Math.cos(a) * 0.78,
          0.36,
          1.45,
        ).rotation.z = a;
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        probe(-Math.sin(a) * 1.46, Math.cos(a) * 1.46, 0.19);
        for (const r of [0.65, 0.92, 1.19, 1.46])
          part(
            white,
            -Math.sin(a) * r,
            Math.cos(a) * r,
            0.3,
            0.17,
            0.04,
            0.13,
          ).rotation.z = a;
      }
      piece(prop, gold, 0, 0, 0.14, 0.49, 0.49, 0.34, sphere);
      animate = (t) => {
        prop.rotation.z = -t * Math.PI;
      };
      break;
    }
    case 7: {
      probe(0, 0, 0.48);
      orb(0xb587ff, -1.9, 2.56, 1.65);
      piece(room, gold, -1.9, 2.56, -1.84, 2.94, 2.94, 0.66, ring).rotation.set(
        1.32,
        0,
        0.29,
        "ZXY",
      );
      orb(0xff97c1, -2.93, 1.73, 0.38, -1.3);
      piece(prop, white, 0, 0, 0, 0.88, 1.72, 0.88, tube);
      piece(prop, 0xf54732, 0, 1.22, 0, 0.92, 0.77, 0.92, cone);
      piece(prop, blue, 0, 0.32, 0.42, 0.51, 0.51, 0.15, sphere);
      piece(prop, dark, 0, 0.32, 0.45, 0.56, 0.56, 0.64, ring);
      for (const [i, c] of [blue, pink, white, pink, blue].entries())
        piece(prop, c, 0, -0.23 - i * 0.07, 0, 0.89, 0.07, 0.89, tube);
      for (const x of [-0.5, 0.5]) part(0xf54732, x, -0.66, 0.25, 0.72);
      const flame = part(gold, 0, -1.18, 0.42, 0.72);
      animate = (t) => {
        const flight = Math.min(t, 1.5);
        prop.position.x = 2.12 - 2.12 * Math.min(1, flight * 1.8);
        prop.position.y = 1.25 + flight * flight * 3;
        flame.visible = t > 0;
      };
      break;
    }
    case 8: {
      probe(0, 0, 0.46);
      box(white, 0, 0.5, 6, 1, -0.75, 1.5);
      for (let i = 0; i < 4; i++) {
        const x = -2.8 + i * 0.52;
        piece(room, white, x, 1.66, -0.7, 0.38, 1.32, 0.38, tube);
        piece(room, steel, x, 2.34, -0.7, 0.43, 0.13, 0.43, tube);
        box(i % 2 ? blue : pink, -2.8 + i * 0.52, 1.4, 0.3, 0.78, -0.55);
      }
      orb(0x88ff44, 2.12, 1.62, 1.28, 0);
      piece(room, white, 2.12, 2.28, 0, 0.56, 0.7, 0.56, tube);
      piece(room, blue, 2.12, 2.6, 0, 0.68, 0.13, 0.68, tube);
      orb(white, 1.89, 1.86, 0.18, 0.54);
      orb(white, 1.75, 1.7, 0.09, 0.53);
      for (let i = 0; i < 15; i++)
        piece(
          prop,
          i % 2 ? 0xc7ff48 : 0x61fa82,
          Math.cos(i) * i * 0.058,
          i * 0.13,
          0,
          0.36,
          0.36,
          0.36,
          sphere,
        );
      animate = (t) => {
        prop.visible = t > 0;
        prop.position.x = 2.12 - t * 4;
        prop.position.y = 2.6 + 1.6 * t - 5 * t * t;
      };
      break;
    }
    case 9: {
      for (const x of [-2, 2]) {
        orb(0xff6731, x, 1, 1.74, 0);
        for (const s of [-1, 1]) {
          piece(
            room,
            white,
            x + s * 0.64,
            1.85,
            0,
            0.51,
            1.1,
            0.51,
            cone,
          ).rotation.z = -s * 0.5;
          box(dark, x + s * 0.31, 1.15, 0.37, 0.16, 0.83).rotation.z = s * 0.4;
        }
        box(gold, x, 0.78, 0.36, 0.36, 0.9).rotation.z = 0.785;
      }
      prop.position.set(0, 0, -1.6);
      for (let i = 0; i < 23; i++)
        part(
          i % 2 ? gold : 0xff3813,
          (i - 11) * 0.3,
          0,
          0.39,
          2 + (i % 5),
        ).rotation.z = 0.08;
      animate = (t) => {
        prop.scale.y = t ? 0.82 + 0.2 * Math.sin(t * 10) : 0.13;
      };
      break;
    }
    default: {
      const colors = [pink, blue, 0x8051ff, gold];
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 8; j++)
          box(
            colors[(i + j * 3) % 4]!,
            i * 0.7 - 3.15,
            0,
            0.66,
            0.04,
            j * 0.7 - 2.45,
            0.66,
          );
      }
      for (const side of [-1, 1]) {
        const x = side * 2.95;
        box(0x141129, x, 0.9, 0.92, 1.8, -0.73, 0.7);
        for (const y of [0.44, 1.32]) {
          piece(
            room,
            side === 1 ? pink : blue,
            x,
            y,
            -0.32,
            0.81,
            0.81,
            0.54,
            ring,
          );
          orb(0x453478, x, y, 0.57, -0.33);
          orb(0x17172b, x, y, 0.29, -0.1);
        }
        box(side === 1 ? pink : blue, side * 3.38, 2.4, 0.07, 4.6, 0.72);
      }
      const wire = box(steel, 1.78, 4.45, 0.035, 2.4, 0);
      probe(0, 0, 0.66);
      piece(prop, steel, 0, 0, 0, 1.32, 1.32, 1.32, sphere);
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 14; j++) {
          const a = (j * Math.PI) / 7,
            b = (i - 3) * 0.39,
            r = 0.67 * Math.cos(b);
          part(
            [white, blue, 0xb68aff][(i + j) % 3]!,
            r * Math.sin(a),
            0.67 * Math.sin(b),
            0.245 * Math.cos(b),
            0.22,
            0.05,
            r * Math.cos(a),
          ).rotation.set(-b, a, 0, "YXZ");
        }
      animate = (t) => {
        wire.visible = !t;
        prop.position.x = 1.78 - Math.min(t * 4.8, 2.8);
        prop.rotation.y = t * 3;
        prop.position.y =
          t < 0.6
            ? 3.22 - 7 * t * t
            : 0.7 +
              Math.abs(Math.sin((t - 0.6) * 9)) * Math.exp(-4 * (t - 0.6));
      };
    }
  }
  animate(0);
  const point = new T.Vector3();
  function touches(x: number, height: number) {
    if (id === 6 && prop.rotation.z > -0.5) return false;
    if (id === 9) return height < prop.scale.y * 2;
    for (const probe of probes) {
      point.copy(probe).applyQuaternion(prop.quaternion).add(prop.position);
      const dy =
        point.y - T.MathUtils.clamp(point.y, height + 0.5, height + 2.1);
      if ((point.x - x) ** 2 + dy ** 2 <= (0.55 + radius) ** 2) return true;
    }
    return false;
  }
  return { room, animate, touches };
}
