import * as T from "three";
import { attacks } from "./arsenal.js";

export const drops = new Set(["anvil", "rock", "iceberg", "piano", "robot"]);
export const crushes = (id: string) => drops.has(id) || id === "tank";
export const road = (id: string) =>
  attacks.get(id)?.action === "drive" || id === "skate";

type Part = (
  shape: string,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  lit?: boolean,
  alpha?: number,
) => T.Mesh;
const tire = 0x171927,
  iron = 0x394355,
  chrome = 0x889bb6,
  cream = 0xfff6dc,
  gold = 0xffb51b,
  red = 0xed293b,
  sky = 0x55cdf4,
  glass = 0x184261,
  green = 0x62a934;
export function heavyModel(id: string, part: Part) {
  const box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part("soft", c, x, y, z, w, h, d);
  const oval = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part("round", c, x, y, z, w, h, d);
  const light = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part("soft", c, x, y, z, w, h, d, true);
  const beam = (
    c: number,
    x: number,
    y: number,
    u: number,
    v: number,
    r: number,
    z = 0,
  ) => {
    box(
      c,
      (x + u) / 2,
      (y + v) / 2,
      z,
      Math.hypot(u - x, v - y),
      r,
      r,
    ).rotation.z = Math.atan2(v - y, u - x);
  };
  const sides = [-1, 1];
  function wheel(x: number, r: number, z: number, hub = chrome) {
    const side = Math.sign(z) || 1;
    const disk = (c: number, radius: number, d: number, depth: number) => {
      const m = part(
        "tube",
        c,
        x,
        r,
        z + d * side,
        2 * radius,
        depth,
        2 * radius,
      );
      m.rotation.x = Math.PI / 2;
    };
    disk(tire, r, 0, 0.21);
    disk(hub, r * 0.66, 0.108, 0.035);
    disk(iron, r * 0.27, 0.135, 0.04);
    const stripe = box(cream, x, r, z + 0.13 * side, r * 1.13, 0.052, 0.02);
    stripe.name = "wheel";
    stripe.userData.radius = r;
  }
  function cab(x: number, w: number, base: number, h: number, c: number) {
    box(c, x, base + h / 2, 0, w, h, 1.22);
    box(glass, x + 0.04, base + h * 0.52, 0, w - 0.12, h * 0.75, 1.25);
    box(sky, x + w / 2, base + h * 0.52, 0, 0.045, h * 0.7, 1.08);
    box(c, x, base + h, 0, w + 0.08, 0.1, 1.32);
    for (const s of sides) {
      box(c, x - 0.13, base + h * 0.5, 0.63 * s, 0.09, h, 0.06);
      beam(
        0x8edbfa,
        x + 0.02,
        base + 0.24 * h,
        x + 0.25,
        base + 0.77 * h,
        0.045,
        0.64 * s,
      );
    }
  }
  if (road(id))
    part(
      "round",
      0x49323c,
      0,
      0.012,
      0,
      id === "bike" || id === "skate" ? 2.4 : 3.74,
      0.016,
      1.38,
      false,
      0.34,
    );
  switch (id) {
    case "dustPuff":
      oval(0xe1bc88, 0, 0, 0, 0.45, 0.32, 0.37);
      oval(0xffdfae, 0.14, 0.1, 0, 0.27, 0.26, 0.27);
      return;
    case "keyChip":
      box(cream, 0, 0, 0, 0.13, 0.09, 0.46);
      box(tire, 0, 0.065, -0.11, 0.08, 0.08, 0.22);
      return;
    case "rubble":
      part("stone", 0x776153, 0, 0, 0, 0.44, 0.39, 0.32);
      return;
    case "anvil":
      box(iron, 0, 0.14, 0, 2, 0.28, 1.25);
      box(chrome, 0, 0.32, 0, 1.5, 0.18, 1);
      oval(iron, 0, 0.74, 0, 1.18, 1.4, 0.95);
      box(iron, 0.14, 1.23, 0, 2.15, 0.54, 1.05);
      box(chrome, 0.14, 1.55, 0, 2.22, 0.16, 1.1);
      part("cone", chrome, -1.4, 1.31, 0, 0.73, 1.12, 0.73).rotation.z =
        Math.PI / 2;
      for (const s of sides)
        box(gold, 0, 0.81, 0.47 * s, 0.31, 0.31, 0.06).rotation.z = 0.785;
      return;
    case "rock":
      part("stone", 0x826958, 0, 1, 0, 2.8, 2.35, 2.25).rotation.z = 0.34;
      part("stone", 0xa38975, -0.53, 1.33, 0.18, 1.63, 1.65, 1.98);
      part("stone", 0x604e48, 0.62, 0.65, 0.2, 1.66, 1.48, 1.9);
      return;
    case "iceberg":
      for (let i = -2; i <= 2; i++) {
        const h = 2.7 - Math.abs(i) * 0.62;
        part(
          "crystal",
          i % 2 ? sky : 0x1ca5e8,
          i * 0.55,
          h / 2,
          (i % 2) * 0.25,
          1.65,
          h,
          1.55,
        ).rotation.z = -i * 0.1;
        part(
          "crystal",
          cream,
          i * 0.55 + i * 0.08,
          h * 0.81,
          (i % 2) * 0.25,
          0.68,
          h * 0.4,
          0.65,
        ).rotation.z = -i * 0.1;
      }
      return;
    case "piano":
      for (const x of [-1.14, 1.14])
        for (const z of [-0.48, 0.48]) {
          box(tire, x, 0.43, z, 0.16, 0.8, 0.16);
          oval(gold, x, 0.1, z, 0.22, 0.2, 0.22);
        }
      box(tire, 0, 1.21, 0, 2.86, 1, 1.32);
      box(gold, 0, 1.69, 0, 2.92, 0.06, 1.38);
      box(iron, 0, 1.79, 0, 3, 0.16, 1.44);
      box(tire, 0, 0.9, 0.8, 2.88, 0.2, 0.64);
      for (let i = 0; i < 22; i++) {
        box(cream, (i - 10.5) * 0.125, 1.05, 0.9, 0.116, 0.12, 0.42);
        if (![2, 6].includes(i % 7))
          box(tire, (i - 10) * 0.125, 1.14, 0.8, 0.072, 0.12, 0.25);
      }
      for (const x of [-0.2, 0, 0.2])
        box(gold, x, 0.16, 0.42, 0.11, 0.12, 0.56);
      box(gold, 0, 1.44, 0.67, 0.42, 0.12, 0.035);
      return;
    case "robot":
      for (const s of sides) {
        box(iron, s * 0.49, 0.65, 0, 0.68, 1.12, 0.75);
        box(gold, s * 0.49, 0.22, 0.12, 0.94, 0.44, 1.07);
        oval(red, s, 1.75, 0, 0.74, 0.77, 0.89);
        box(chrome, s * 1.15, 1.24, 0, 0.46, 0.91, 0.6);
        box(iron, s * 1.15, 0.83, 0.12, 0.65, 0.57, 0.84);
      }
      box(gold, 0, 1.52, 0, 1.58, 1.13, 1);
      box(iron, 0, 2.35, 0, 1.14, 0.72, 0.93);
      light(sky, 0, 2.39, 0.48, 0.9, 0.16, 0.06);
      for (const y of [1.36, 1.56, 1.76])
        box(iron, 0, y, 0.51, 0.76, 0.09, 0.04);
      return;
    case "chopper":
      oval(red, 0.26, 0.88, 0, 2.48, 1.4, 1.24);
      oval(glass, 0.82, 0.98, 0, 1.6, 1.08, 1.29);
      beam(red, -0.38, 0.86, -2, 1.27, 0.28);
      beam(red, -1.9, 1.21, -2.16, 1.94, 0.25);
      box(cream, -2, 1.36, 0.18, 0.13, 1, 0.06).name = "tailRotor";
      box(iron, 0, 1.7, 0, 0.16, 0.54, 0.16);
      box(tire, 0, 1.98, 0, 4.26, 0.07, 0.17).name = "rotor";
      for (const s of sides) {
        box(iron, 0, 0, s * 0.48, 2.2, 0.09, 0.1);
        for (const x of [-0.56, 0.56])
          box(iron, x, 0.26, s * 0.48, 0.08, 0.54, 0.09);
      }
      light(gold, 1.36, 0.63, 0, 0.25, 0.2, 0.24);
      return;
    case "skate":
      box(0x9b48dc, 0, 0.37, 0, 2.28, 0.15, 0.75);
      box(tire, 0, 0.46, 0, 2.23, 0.06, 0.7);
      for (const s of sides) {
        beam(0x9b48dc, s * 1.07, 0.37, s * 1.41, 0.55, 0.14);
        for (const z of sides) wheel(s * 0.8, 0.17, z * 0.28, gold);
      }
      return;
    case "bike":
    case "moto": {
      const bike = id === "bike",
        r = bike ? 0.53 : 0.49;
      for (const s of sides) {
        if (bike) {
          part("ring", tire, s, r, 0, 1.06, 1.06, 1.06);
          for (let i = 0; i < 5; i++) {
            const m = box(chrome, s, r, 0, 1, 0.026, 0.03);
            m.name = "wheel";
            m.userData = { radius: r, angle: (i * Math.PI) / 5 };
            m.rotation.z = m.userData.angle;
          }
        } else wheel(s, r, 0, red);
      }
      beam(red, -1, r, -0.24, 0.5, 0.11);
      beam(red, -0.24, 0.5, 0.6, 1.37, 0.12);
      beam(red, -1, r, -0.36, 1.28, 0.1);
      beam(red, -0.42, 1.28, 0.6, 1.37, 0.13);
      beam(iron, -0.24, 0.5, -0.48, 1.51, 0.11);
      beam(chrome, 1, r, 0.5, 1.69, 0.13);
      box(tire, 0.48, 1.68, 0, 0.17, 0.12, 0.78);
      box(tire, -0.5, 1.51, 0, 0.62, 0.14, 0.37);
      if (!bike) {
        oval(red, 0.18, 1.32, 0, 1, 0.64, 0.75);
        box(iron, 0, 0.83, 0, 0.8, 0.65, 0.7);
        light(cream, 0.86, 1.43, 0, 0.24, 0.32, 0.44);
        beam(chrome, -1.4, 0.92, 0.12, 0.48, 0.18, 0.34);
      }
      return;
    }
    case "tank":
      box(iron, 0, 0.52, 0, 3.9, 0.92, 1.55);
      for (const s of sides) {
        for (let i = -2; i <= 2; i++) wheel(i * 0.73, 0.45, 0.8 * s, 0x959651);
        for (let i = -8; i <= 8; i++)
          box(tire, i * 0.23, 0.95, s * 0.82, 0.17, 0.15, 0.35).name = "track";
      }
      box(0x728139, 0, 1.16, 0, 3.97, 0.53, 1.82);
      box(0x516731, -0.22, 1.67, 0, 2, 0.68, 1.42);
      for (const s of sides) {
        box(iron, -0.26, 1.73, s * 0.72, 1.16, 0.27, 0.08);
        for (const x of [-0.61, -0.26, 0.09])
          light(sky, x, 1.73, s * 0.77, 0.21, 0.095, 0.03);
        for (const x of [-1.64, -1.17, -0.7, -0.23, 0.24, 0.71, 1.18, 1.65])
          box(0x42542b, x, 1.23, s * 0.92, 0.37, 0.32, 0.11);
      }
      box(iron, -0.42, 2.07, 0, 0.87, 0.17, 0.79);
      box(0x899548, 1.37, 1.79, 0, 2.55, 0.26, 0.29);
      box(iron, 2.54, 1.79, 0, 0.45, 0.39, 0.44);
      return;
    case "train":
      box(red, 0, 0.63, 0, 4, 0.31, 1.45);
      cab(-1.27, 1.26, 0.75, 1.56, red);
      part("tube", iron, 0.49, 1.35, 0, 1.19, 2.54, 1.19).rotation.z =
        Math.PI / 2;
      for (const x of [-0.45, 0.35, 1.15, 1.74])
        part("tube", gold, x, 1.35, 0, 1.23, 0.08, 1.23).rotation.z =
          Math.PI / 2;
      box(tire, 1.2, 2.11, 0, 0.41, 0.72, 0.42);
      box(red, 1.2, 2.5, 0, 0.66, 0.18, 0.66);
      light(cream, 1.83, 1.41, 0, 0.23, 0.44, 0.46);
      for (const s of sides)
        for (const x of [-1.35, -0.38, 0.59, 1.56])
          wheel(x, 0.47, 0.69 * s, red);
      for (const x of [-3.65, -6.93]) {
        box(iron, x, 0.54, 0, 3.37, 0.16, 0.35);
        box(0x158482, x, 1.27, 0, 3.04, 1.55, 1.29);
        box(cream, x, 2.09, 0, 3.16, 0.19, 1.44);
        for (const s of sides) {
          for (let i = -2; i <= 2; i++)
            box(sky, x + i * 0.55, 1.56, 0.65 * s, 0.42, 0.52, 0.055);
          for (const j of sides) wheel(x + j, 0.33, 0.56 * s);
        }
      }
      return;
    case "tractor":
      box(green, 0, 0.89, 0, 3, 0.69, 1.24);
      cab(-0.66, 1.45, 1.16, 1.18, green);
      box(green, 0.88, 1.31, 0, 1.54, 0.5, 1.17);
      box(iron, 0.69, 2, 0, 0.15, 1.1, 0.16);
      for (const s of sides) {
        wheel(-0.86, 0.84, 0.71 * s, gold);
        wheel(1.13, 0.46, 0.66 * s, gold);
        for (let i = 0; i < 5; i++)
          box(iron, 0.56 + i * 0.18, 1.31, 0.6 * s, 0.07, 0.34, 0.04);
      }
      return;
    case "taxi":
    case "ambulance":
    case "kamaz": {
      const truck = id === "kamaz",
        med = id === "ambulance",
        c = truck ? 0xff6419 : med ? cream : gold;
      for (const s of sides) {
        box(
          iron,
          truck ? 1.59 : med ? 1.48 : 0.95,
          1.46,
          s * 0.74,
          0.19,
          0.22,
          0.16,
        );
        box(
          iron,
          truck ? 0.93 : med ? 0.68 : 0.23,
          1.18,
          s * 0.697,
          0.28,
          0.06,
          0.03,
        );
      }
      box(iron, 0, 0.54, 0, 4.04, 0.28, 1.21);
      box(c, 0, 0.94, 0, 4, 0.76, 1.35);
      cab(
        truck ? 1.31 : med ? 1.11 : 0,
        truck ? 1.34 : med ? 1.52 : 2.36,
        1.23,
        truck ? 0.98 : 0.68,
        c,
      );
      if (truck) {
        box(0x3368a1, -0.74, 1.69, 0, 2.64, 1.46, 1.48);
        for (let i = 0; i < 7; i++)
          box(0x518ad0, -1.93 + i * 0.39, 1.69, 0, 0.09, 1.41, 1.56);
        box(iron, 0.47, 1.76, 0, 0.14, 1.71, 0.19);
      } else if (med) {
        box(cream, -0.85, 1.71, 0, 2.38, 1.48, 1.36);
        box(red, 0, 1.13, 0, 4.02, 0.21, 1.39);
        box(red, -0.87, 1.86, 0, 0.74, 0.24, 1.4);
        box(red, -0.87, 1.86, 0, 0.24, 0.76, 1.4);
        for (const s of sides)
          light(
            s === 1 ? 0x165aff : red,
            0.96,
            2.05,
            s * 0.37,
            0.36,
            0.22,
            0.63,
          ).name = "beacon";
      } else {
        box(cream, 0, 2.06, 0, 0.72, 0.26, 0.43);
        for (let i = -6; i <= 6; i++)
          box(
            tire,
            i * 0.22,
            0.96 + (i % 2 === 0 ? 0.07 : -0.07),
            0,
            0.21,
            0.15,
            1.38,
          );
      }
      for (const s of sides) {
        for (const x of truck ? [-1.56, -0.61, 1.36] : [-1.34, 1.34])
          wheel(x, truck ? 0.48 : 0.42, s * 0.65);
        light(cream, 2, 0.94, s * 0.48, 0.1, 0.24, 0.33);
        light(red, -2, 0.94, s * 0.5, 0.08, 0.22, 0.23);
      }
      box(chrome, 2.01, 0.59, 0, 0.17, 0.18, 1.49);
      for (const y of [0.8, 0.94, 1.08])
        box(tire, 2.01, y, 0, 0.09, 0.075, 0.56);
      return;
    }
  }
}

// Local +X points towards the front axle. Wheel travel stays continuous
// across the separate approach and departure animations.
export function driveModel(
  g: T.Group,
  dir: number,
  x: number,
  travel: number,
  age: number,
) {
  g.position.set(x, 0, 0.84);
  g.rotation.y = dir < 0 ? Math.PI + 0.11 : -0.11;
  for (const m of g.children) {
    if (m.name === "wheel")
      m.rotation.z = (m.userData.angle ?? 0) - travel / m.userData.radius;
    if (m.name === "beacon")
      m.visible = Math.floor(age / 95) % 2 === (m.position.z > 0 ? 1 : 0);
    if (m.name === "track") {
      m.userData.origin ??= m.position.x;
      m.position.x = m.userData.origin + (travel % 0.23);
    }
  }
}
export function rotors(g: T.Group, t: number) {
  g.getObjectByName("rotor")!.rotation.y = t * 0.039;
  g.getObjectByName("tailRotor")!.rotation.z = t * 0.063;
}
