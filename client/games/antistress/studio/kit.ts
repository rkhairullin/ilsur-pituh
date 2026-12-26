import type { Mesh } from "three";
export type Part = (
  shape: string,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  lit?: boolean,
) => Mesh;
export const ink = 0x17263f,
  metal = 0x889bb6,
  snow = 0xfff7df,
  gold = 0xffbd21,
  red = 0xe93342,
  blue = 0x20ccff,
  green = 0x61cd40,
  violet = 0x8941e9,
  pink = 0xff4891,
  wood = 0x9c4922,
  tan = 0xffb377,
  orange = 0xff6717,
  sea = 0x1764b8;
export const sides = [-1, 1];
export function kit(part: Part) {
  const box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) => {
    const m = part("box", c, x, y, z, w, h, d);
    m.rotation.z = angle;
    return m;
  };
  const ball = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    angle = 0,
  ) => {
    const m = part("round", c, x, y, z, w, h, d);
    m.rotation.z = angle;
    return m;
  };
  const cylinder = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    a = 0,
  ) => {
    const m = part("tube", c, x, y, z, w, h, w);
    m.rotation.z = a;
    return m;
  };
  const disc = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = 0.1,
  ) => {
    const m = cylinder(c, x, y, z, w, h);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const ring = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    flat = false,
  ) => {
    const m = part("ring", c, x, y, z, w, h, w);
    if (flat) m.rotation.x = Math.PI / 2;
    return m;
  };
  const cone = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    a = 0,
  ) => {
    const m = part("cone", c, x, y, z, w, h, w);
    m.rotation.z = a;
    return m;
  };
  const line = (
    c: number,
    x: number,
    y: number,
    u: number,
    v: number,
    r: number,
    z = 0,
  ) =>
    cylinder(
      c,
      (x + u) / 2,
      (y + v) / 2,
      z,
      r,
      Math.hypot(u - x, v - y),
      -Math.atan2(u - x, v - y),
    );
  const light = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) => part("round", c, x, y, z, w, h, d, true);
  function eyes(y: number, z: number, r = 0.2) {
    for (const s of sides) {
      ball(snow, s * r * 0.9, y, z, r, r * 1.22, r * 0.7);
      ball(ink, s * r * 0.9, y, z + r * 0.3, r * 0.6, r * 0.83, r * 0.4);
      light(snow, s * r * 0.9 - r * 0.1, y + r * 0.18, z + r * 0.5, r * 0.19);
    }
  }
  function radial(
    count: number,
    fn: (x: number, y: number, i: number, a: number) => void,
  ) {
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
      fn(Math.cos(a), Math.sin(a), i, a);
    }
  }
  return {
    box,
    ball,
    cylinder,
    disc,
    ring,
    cone,
    line,
    light,
    eyes,
    radial,
    part,
  };
}
export type Kit = ReturnType<typeof kit>;
export type Motion =
  | "swing"
  | "jab"
  | "rise"
  | "arc"
  | "twirl"
  | "throw"
  | "gun"
  | "blast"
  | "shower"
  | "orbit"
  | "wave"
  | "ray"
  | "flap"
  | "drop"
  | "pull"
  | "classic";
export type Profile = [
  motion: Motion,
  accent: number,
  sound:
    | "snap"
    | "metal"
    | "thump"
    | "glass"
    | "jet"
    | "zap"
    | "pop"
    | "motor"
    | "tweet"
    | "crunch"
    | "boom"
    | "splash",
  frequency: number,
  line: string,
];
export type Pack = {
  profiles: Record<string, Profile>;
  draw: (id: string, k: Kit) => void;
};
