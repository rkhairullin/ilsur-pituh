import * as T from "three";
import type { Part } from "./studio/kit.js";
import { ink, metal, snow, gold, red, blue } from "./studio/kit.js";
type Draw = (...args: [...Parameters<Part>, alpha?: number]) => T.Mesh;

export function appliance(id: string, part: Draw) {
  if (!["press", "washer", "grinder", "cryo"].includes(id)) return false;
  const box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part("soft", c, x, y, z, w, h, d);
  function disc(
    c: number,
    x: number,
    y: number,
    z: number,
    size: number,
    depth: number,
  ) {
    const m = part("tube", c, x, y, z, size, depth, size);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  if (id === "press") {
    for (const x of [-1.47, 1.47]) {
      box(ink, x, 0, -0.26, 0.27, 3, 0.47);
      part("tube", metal, x, 0, 0.11, 0.13, 2.95, 0.13);
      for (const y of [-1.31, 1.56]) disc(ink, x, y, 0.93, 0.14, 0.08);
    }
    box(gold, 0, -1.34, 0, 3.45, 0.32, 1.8);
    box(gold, 0, 1.57, 0, 3.45, 0.31, 1.8);
    box(ink, 0, 1.04, 0, 2.66, 0.17, 1.73).name = "plate";
    part("tube", metal, 0, 1.28, 0, 0.66, 0.35, 0.66).name = "piston";
    disc(ink, 0, 1.59, 1, 0.48, 0.14);
    disc(snow, 0, 1.59, 1.09, 0.38, 0.05);
    box(red, 0, 1.59, 1.13, 0.04, 0.32, 0.03).name = "needle";
    for (let i = -5; i <= 5; i++)
      box(ink, i * 0.24, -1.34, 0.91, 0.11, 0.27, 0.045).rotation.z = -0.43;
  } else if (id === "washer") {
    box(snow, 0, 0, -0.77, 2.85, 2.97, 0.56);
    for (const x of [-1.3, 1.3]) box(snow, x, 0, 0, 0.25, 2.95, 1.82);
    for (const y of [-1.31, 1.31]) box(snow, 0, y, 0, 2.83, 0.36, 1.85);
    disc(ink, 0, -0.06, -0.44, 2.5, 0.12);
    part("ring", metal, 0, -0.06, 0.81, 2.47, 2.47, 1);
    part("ring", ink, 0, -0.06, 0.84, 2.2, 2.2, 1);
    part("round", blue, 0, -0.06, 0.86, 2.08, 2.08, 0.26, true, 0.19);
    box(ink, 0.71, 1.31, 0.95, 1, 0.26, 0.09);
    for (let i = 0; i < 6; i++)
      box(blue, 0.37 + 0.136 * i, 1.31, 1.005, 0.08, 0.13, 0.02);
    disc(metal, -0.93, 1.31, 0.96, 0.32, 0.21);
    box(ink, -0.93, 1.37, 1.08, 0.04, 0.14, 0.03);
    for (let i = 0; i < 24; i++)
      part(
        "round",
        i % 3 ? snow : blue,
        0,
        0,
        0.74,
        0.09,
        0.09,
        0.09,
        true,
        0.86,
      ).name = "foam" + i;
  } else if (id === "cryo") {
    for (const y of [-1.33, 1.38]) {
      part("tube", ink, 0, y, 0, 2.72, 0.3, 2.72);
      part("tube", blue, 0, y + 0.105, 0, 2.76, 0.06, 2.76, true);
    }
    for (const x of [-1.13, 1.13]) {
      box(metal, x, 0, -0.25, 0.2, 2.53, 0.38);
      part("box", 0xb5ffff, x, 0, -0.04, 0.08, 2.35, 0.05, true);
    }
    part("tube", blue, 0, 0, 0, 2.44, 2.48, 2.44, true, 0.17);
    part("soft", 0x7dedff, 0, 0, 0, 1.9, 2.44, 1.94, true, 0.58).name =
      "iceBlock";
    for (let i = 0; i < 48; i++)
      part(
        "gem",
        i % 3 ? 0x6bdfff : 0xe0ffff,
        0,
        0,
        0,
        0.2,
        0.38,
        0.2,
        true,
      ).name = "frost" + i;
  } else {
    box(red, -0.28, -0.85, -0.17, 2.1, 1.22, 1.32);
    box(ink, 0, -1.39, 0.21, 3, 0.22, 1.9);
    for (let i = 0; i < 6; i++)
      box(ink, -1.13 + i * 0.1, -0.8, 0.51, 0.046, 0.55, 0.05);
    part("tube", metal, 0, -0.05, 0, 1.38, 0.72, 1.38);
    part("tube", ink, 0, 0.33, 0, 2, 0.16, 2);
    part("tube", metal, 0, 0.43, 0, 2.12, 0.1, 2.12);
    part("tube", ink, 0, 0.49, 0, 1.63, 0.025, 1.63);
    disc(metal, 0.29, -0.58, 0.65, 1.13, 0.75);
    disc(ink, 0.29, -0.58, 1.05, 0.95, 0.08);
    for (let i = 0; i < 12; i++) {
      const x = 0.29 + 0.29 * Math.cos(i * 2.4) * Math.sqrt(i / 11),
        y = -0.58 + 0.29 * Math.sin(i * 2.4) * Math.sqrt(i / 11);
      disc(metal, x, y, 1.1, 0.11, 0.03);
      const strand = part(
        "tube",
        i % 2 ? 0xe96260 : 0xff9690,
        x,
        y,
        1.31,
        0.077,
        0.45,
        0.077,
      );
      strand.rotation.x = Math.PI / 2;
      strand.name = "mince" + i;
    }
    box(metal, 0.34, -1.21, 1.48, 2.2, 0.13, 1.2);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const curl = part(
        "ring",
        i % 2 ? 0xf27372 : 0xcf424a,
        0.29 + 0.31 * Math.cos(a),
        -1.09 + i * 0.013,
        1.36 + 0.16 * Math.sin(a),
        0.34,
        0.16,
        0.66,
      );
      curl.rotation.set(1.16, a, 0.23);
      curl.name = "curl" + i;
    }
    for (let i = 0; i < 6; i++) {
      const link = part(
        "round",
        i % 2 ? 0xb93521 : 0xf56c37,
        0.29 + ((i % 3) - 1) * 0.66,
        -1.04,
        1.6 + 0.26 * Math.floor(i / 3),
        0.56,
        0.2,
        0.2,
      );
      link.name = "link" + i;
    }
  }
  return true;
}

export function operate(
  model: T.Group,
  root: T.Group,
  hero: T.SkinnedMesh,
  cut: T.Plane,
  t: number,
  scale: number,
  smooth: (a: number, b: number) => number,
) {
  const yaw = Math.atan2(3.8, 6.3);
  root.rotation.y = yaw;
  const part = (name: string) => model.getObjectByName(name)!;
  const lerp = T.MathUtils.lerp;
  if (model.name === "press") {
    const crush = smooth(0.19, 0.45) - smooth(0.66, 0.88);
    const stroke = 2.03 * crush;
    part("plate").position.y = 1.04 - stroke;
    part("piston").position.y = 1.28 - stroke / 2;
    part("piston").scale.y = 0.35 + stroke;
    part("needle").rotation.z = 1.2 - 2.45 * crush;
    const w = 1 - 0.22 * scale + 0.56 * crush;
    hero.scale.set(w, 1 - 0.24 * scale - 0.71 * crush, w);
    hero.position.y = 0.32 * scale;
  } else if (model.name === "washer") {
    // Integrate a smooth acceleration and braking ramp over whole revolutions.
    const angle = 2 * Math.PI * 13 * smooth(0.1, 0.93);
    const wobble = Math.sin(angle) * scale * 0.055;
    root.position.x += wobble;
    hero.position.copy(root.position);
    const radius = 0.18 * scale;
    hero.position.y -= scale * 0.06 + Math.cos(angle) * radius;
    hero.rotation.set(0, lerp(0.09, yaw, scale), angle, "YXZ");
    hero.scale.setScalar(1 - 0.53 * scale);
    hero.position.y -= 1.46 * hero.scale.y * Math.cos(angle);
    const swing = 1.46 * hero.scale.y * Math.sin(angle);
    hero.position.x += Math.cos(yaw) * swing;
    hero.position.z -= Math.sin(yaw) * swing;
    hero.position.y += 1.46 * (1 - scale);
    for (let i = 0; i < 24; i++) {
      const foam = part("foam" + i),
        a = angle + i * 2.4;
      const r = 0.82 + 0.15 * Math.cos(i);
      foam.position.set(r * Math.cos(a), -0.06 + r * Math.sin(a), 0.77);
      foam.scale.setScalar(0.06 + 0.041 * (i % 4));
    }
  } else if (model.name === "cryo") {
    const freeze = smooth(0.12, 0.41),
      burst = smooth(0.48, 0.83);
    hero.position.y = 0.32 * scale;
    hero.scale.setScalar(1 - 0.25 * scale);
    hero.visible = t < 0.48 || t >= 0.82;
    const block = part("iceBlock");
    block.visible = t < 0.48;
    block.scale.y = 2.44 * freeze;
    block.position.y = 1.22 * (freeze - 1);
    if (!hero.visible)
      for (let i = 0; i < 48; i++) {
        const shard = part("frost" + i),
          a = i * 2.4;
        const radius = 0.45 + burst * (0.8 + (i % 6) * 0.58);
        shard.visible = true;
        shard.position.set(
          radius * Math.sin(a),
          Math.max(
            -1.36,
            Math.sin(i * 12) + burst * (2 + (i % 4)) - 6 * burst * burst,
          ),
          radius * Math.cos(a) * 0.54,
        );
        shard.rotation.set(a + burst * 7, burst * 6, a);
        shard.scale
          .set(0.16, 0.26 + 0.085 * (i % 4), 0.19)
          .multiplyScalar(1 - burst * 0.78);
      }
    else for (let i = 0; i < 48; i++) part("frost" + i).visible = false;
  } else {
    const feed = smooth(0.2, 0.56) - smooth(0.78, 1);
    hero.scale.setScalar(1 - 0.55 * scale - 0.24 * feed);
    hero.position.y = scale * (1.84 - 1.28 * feed);
    hero.rotateY(Math.sin(38 * t) * 0.24 * scale);
    hero.visible = feed < 1;
    cut.constant = -1.94 * scale;
    for (let i = 0; i < 12; i++) {
      const length =
        smooth(0.3 + i * 0.009, 0.53) * (0.51 + 0.13 * Math.sin(39 * t + i));
      const strand = part("mince" + i);
      strand.scale.y = length;
      strand.position.z = 1.11 + length * 0.46;
      strand.rotation.x = 1.91 + Math.sin(i + 20 * t) * 0.14;
    }
    for (let i = 0; i < 18; i++) {
      const size = smooth(0.38 + i * 0.011, 0.5 + i * 0.011);
      part("curl" + i)
        .scale.set(0.34, 0.16, 0.66)
        .multiplyScalar(size);
    }
    for (let i = 0; i < 6; i++) {
      const link = part("link" + i),
        p = smooth(0.4 + 0.054 * i, 0.58 + 0.054 * i);
      link.scale.set(0.59, 0.21, 0.21).multiplyScalar(p);
      link.position.set(
        0.29 + p * ((i % 3) - 1) * 0.66,
        -0.58 - 0.46 * p * p,
        1.17 + (0.43 + 0.26 * Math.floor(i / 3)) * p,
      );
      link.rotation.z = (1 - p) * 2;
    }
  }
}
