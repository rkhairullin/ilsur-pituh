import { winterModel } from "./winter-models.js";
import { appliance } from "./appliances.js";
import { decorate, profile } from "./studio/index.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { heavyModel, drops } from "./heavy.js";
import { attacks } from "./arsenal.js";
import * as T from "three";

// Prototypes share geometry and materials, including transient particles.
export function models() {
  const shapes = new Map<string, T.BufferGeometry>();
  const paints = new Map<string, T.Material>();
  const prototypes = new Map<string, T.Group>();
  function build(id: string) {
    const g = new T.Group();
    g.name = id;
    const dark = 0x17263f,
      steel = 0x889bb6,
      gold = 0xffbe32,
      red = 0xe93446,
      white = 0xfef8ec,
      blue = 0x16caff;
    function part(
      shape: string,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      lit = false,
      alpha = 1,
    ) {
      if (!shapes.has(shape)) {
        const geometry =
          shape === "soft"
            ? new RoundedBoxGeometry(1, 1, 1, 1, 0.09)
            : shape === "stone"
              ? new T.DodecahedronGeometry(0.5)
              : shape === "crystal"
                ? new T.ConeGeometry(0.5, 1, 5)
                : shape === "round"
                  ? new T.SphereGeometry(0.5, 20, 14)
                  : shape === "tube"
                    ? new T.CylinderGeometry(0.5, 0.5, 1, 24)
                    : shape === "ring"
                      ? new T.TorusGeometry(0.46, 0.04, 8, 36)
                      : shape === "gem"
                        ? new T.OctahedronGeometry(0.5)
                        : shape === "cone"
                          ? new T.ConeGeometry(0.5, 1, 16)
                          : new T.BoxGeometry();
        shapes.set(shape, geometry);
      }
      const key = [
        color,
        lit,
        alpha,
        id === "fairyLights" && lit ? g.children.length : "",
      ].join("/");
      if (!paints.has(key)) {
        const params = {
          color,
          transparent: alpha < 1,
          opacity: alpha,
          depthWrite: alpha === 1,
        };
        paints.set(
          key,
          lit
            ? new T.MeshBasicMaterial(params)
            : new T.MeshStandardMaterial({
                ...params,
                roughness: 0.45,
                metalness: color === steel ? 0.54 : 0.04,
              }),
        );
      }
      const m = new T.Mesh(shapes.get(shape)!, paints.get(key)!);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      g.add(m);
      return m;
    }
    function orb(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h = w,
      d = w,
    ) {
      return part("round", c, x, y, z, w, h, d);
    }
    function rod(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
    ) {
      return part("tube", c, x, y, z, w, h, w);
    }
    function bar(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) {
      return part("box", c, x, y, z, w, h, d);
    }
    function loop(c: number, y: number, w: number) {
      const ring = part("ring", c, 0, y, 0, w, w, w);
      ring.rotation.x = Math.PI / 2;
      return ring;
    }
    const pink = 0xff338c,
      purple = 0x9633db,
      green = 0x48dc88;
    const spectrum = [red, 0xff871b, gold, green, blue, purple];
    if (id === "clockFace") {
      part("ring", gold, 0, 0, 0, 3.27, 3.27, 1, true);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        part(
          "box",
          i % 3 === 0 ? gold : white,
          1.38 * Math.cos(a),
          1.38 * Math.sin(a),
          0,
          i % 3 === 0 ? 0.31 : 0.18,
          0.065,
          0.05,
          true,
        ).rotation.z = a;
      }
      for (const x of [-0.16, 0.16]) bar(gold, x, -0.62, 0, 0.18, 0.64, 0.09);
      return g;
    }
    if (id === "cannonball") {
      orb(dark, 0, 0, 0, 0.52);
      orb(steel, -0.08, 0.09, 0.22, 0.1);
      return g;
    }
    if (id.startsWith("chip-")) {
      const color = profile(id.slice(5))![1];
      if (id === "chip-confetti" || id === "chip-fireworks") {
        bar(color, 0, 0, 0, 0.12, 0.37, 0.045);
        bar(gold, 0, 0.12, 0.04, 0.12, 0.09, 0.045);
      } else if (id === "chip-smoke") orb(color, 0, 0, 0, 0.73, 0.64, 0.57);
      else orb(color, 0, 0, 0, 0.28, 0.37, 0.24);
      orb(white, -0.04, 0.07, 0.09, 0.07);
      return g;
    }
    if (id.startsWith("aura-")) {
      const color = profile(id.slice(5))![1];
      part("ring", color, 0, 0, 0, 1, 1, 1, true);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        part(
          "box",
          color,
          Math.cos(a) * 0.6,
          Math.sin(a) * 0.6,
          0,
          0.22,
          0.045,
          0.04,
          true,
        ).rotation.z = a;
      }
      return g;
    }
    if (id === "steamCloud") {
      part("round", 0xe5faff, 0, 0, 0, 0.77, 0.68, 0.65, true, 0.36);
      return g;
    }
    if (winterModel(id, part) || appliance(id, part)) return g;
    if (decorate(id, part)) return g;
    const attack = attacks.get(id);
    if (
      attack?.category === "cars" ||
      drops.has(id) ||
      ["dustPuff", "keyChip", "rubble"].includes(id)
    ) {
      heavyModel(id, part);
      return g;
    }
    switch (id) {
      case "mudBath":
      case "acidBath":
      case "mixer": {
        const mix = id === "mixer",
          w = mix ? 2.05 : 3.25,
          h = mix ? 2.65 : 1.42;
        const color = mix ? 0xd30830 : id === "mudBath" ? 0x713312 : 0x8cf61a;
        const bottom = -1.08,
          top = bottom + h;
        part("soft", mix ? red : dark, 0, -1.29, 0, w + 0.2, 0.42, 1.9);
        part("soft", dark, 0, -1.29, 0.96, 1.12, 0.27, 0.08);
        for (let i = -1; i <= 1; i++)
          orb(i === 1 ? green : gold, i * 0.31, -1.28, 1.02, 0.16);
        part("soft", 0x96edff, 0, bottom + h / 2, 0, w, h, 1.76, true, 0.16);
        part("soft", steel, 0, bottom, 0, w + 0.1, 0.105, 1.86);
        for (const z of [-0.9, 0.9])
          part("soft", steel, 0, top, z, w + 0.1, 0.1, 0.1);
        for (const side of [-1, 1])
          part("soft", steel, (side * w) / 2, top, 0, 0.1, 0.1, 1.8);
        for (const side of [-1, 1]) {
          part(
            "box",
            white,
            side * (w / 2 - 0.08),
            bottom + h / 2,
            0.86,
            0.035,
            h,
            0.04,
            true,
            0.6,
          );
          for (let i = 1; i < 6; i++)
            part(
              "box",
              white,
              side * (w / 2 - 0.23),
              bottom + (i * h) / 6,
              0.89,
              i % 2 ? 0.14 : 0.24,
              0.026,
              0.03,
              true,
            );
        }
        if (mix) {
          part("soft", dark, 0, top + 0.08, 0, w + 0.14, 0.18, 1.95);
          part("tube", red, 0, top + 0.21, 0, 0.65, 0.18, 0.65);
          for (const y of [0.83, -0.34])
            part("soft", dark, 1.25, y, 0, 0.62, 0.15, 0.23);
          part("soft", dark, 1.52, 0.25, 0, 0.17, 1.31, 0.23);
          for (let i = 0; i < 2; i++)
            part("soft", white, 0, bottom + 0.23, 0, 1.65, 0.09, 0.22).name =
              "blade" + i;
        } else {
          for (let i = -4; i <= 4; i++)
            part(
              "box",
              gold,
              i * 0.33,
              -0.51,
              0.92,
              0.16,
              0.31,
              0.04,
            ).rotation.z = -0.45;
        }
        part(
          "soft",
          color,
          0,
          bottom + 0.45,
          0,
          w - 0.08,
          0.9,
          1.68,
          true,
          0.78,
        ).name = "liquid";
        break;
      }
      case "gate":
        part("ring", purple, 0, 0, 0, 0.85, 1.45, 0.8, true);
        part("ring", blue, 0, 0, 0.03, 0.72, 1.34, 0.8, true);
        break;
      case "ufo":
        orb(blue, 0, 0.17, 0, 0.96, 0.69, 0.96);
        orb(steel, 0, 0, 0, 1.98, 0.37, 1.38);
        for (let i = -2; i <= 2; i++)
          orb(green, i * 0.35, 0, 0.65 - i * i * 0.05, 0.14);
        break;
      case "tractorLight":
        part("cone", green, 0, 0, 0, 1.95, 3.1, 1.95, true, 0.25);
        break;
      case "tread":
        for (let i = -4; i <= 4; i++)
          for (const z of [-0.42, 0.42])
            bar(dark, i * 0.22, 0, z, 0.13, 0.025, 0.21).rotation.y = 0.32;
        break;
      case "aubergine":
        orb(purple, 0, -0.13, 0, 0.65, 1.1, 0.6);
        orb(purple, 0.1, 0.28, 0, 0.42, 0.7, 0.4);
        rod(green, 0.1, 0.64, 0, 0.29, 0.21);
        g.rotation.z = -0.48;
        break;
      case "prism":
      case "kiss":
        bar(dark, 0.25, -0.25, 0, 0.23, 0.63, 0.23);
        spectrum.forEach(
          (c, i) =>
            (rod(
              id === "kiss" ? pink : c,
              (i - 2.5) * 0.2,
              0.15,
              0,
              id === "kiss" ? 0.66 : 0.44,
              0.21,
            ).rotation.z = 1.57),
        );
        rod(steel, -0.65, 0.15, 0, 0.69, 0.1).rotation.z = 1.57;
        if (id === "kiss")
          for (const k of [-1, 1])
            orb(red, 0, 0.15 + k * 0.07, 0.32, 0.48, 0.15, 0.09);
        break;
      case "unicorn":
      case "dream":
        orb(white, 0, 0, 0, 0.83, 1, 0.7);
        orb(id === "dream" ? gold : pink, -0.35, -0.13, 0.18, 0.58, 0.34, 0.42);
        for (const k of [-1, 1])
          orb(dark, -0.15, 0.14, k * 0.32, 0.13, 0.14, 0.11);
        spectrum.forEach((c, i) =>
          orb(
            id === "dream" ? red : c,
            0.38 - i * 0.09,
            0.28 + i * 0.066,
            0,
            0.23,
            0.36,
            0.3,
          ),
        );
        if (id === "unicorn")
          part("gem", gold, -0.25, 0.63, 0, 0.19, 0.78, 0.19);
        else
          for (const k of [-1, 1])
            orb(red, -0.24, -0.39, 0.13 * k, 0.17, 0.32, 0.19);
        break;
      case "party":
      case "vortex":
        spectrum.forEach((c, i) =>
          loop(
            c,
            (i - 2.5) * 0.19,
            id === "party"
              ? 1.18 - Math.pow(i - 2.5, 2) * 0.085
              : 0.22 + i * 0.21,
          ),
        );
        break;
      case "nails":
        rod(pink, 0, -0.25, 0, 0.66, 0.63);
        rod(dark, 0, 0.33, 0, 0.29, 0.65);
        bar(white, 0, -0.2, 0.33, 0.32, 0.22, 0.03);
        break;
      case "heels":
        orb(red, -0.28, -0.32, 0, 0.74, 0.25, 0.45);
        bar(red, 0.12, 0, 0, 0.84, 0.16, 0.41).rotation.z = 0.87;
        rod(dark, 0.39, -0.09, 0, 0.09, 0.74);
        break;
      case "peach":
        for (const k of [-1, 1]) orb(0xff8459, k * 0.2, 0, 0, 0.72, 0.98, 0.86);
        orb(green, 0.2, 0.54, 0, 0.55, 0.19, 0.22).rotation.z = 0.5;
        rod(dark, 0, 0.55, 0, 0.07, 0.34);
        break;
      case "muscle":
        rod(steel, 0, 0, 0, 0.12, 1.52).rotation.z = 1.57;
        for (const k of [-1, 1])
          rod(dark, k * 0.54, 0, 0, 0.9, 0.31).rotation.z = 1.57;
        break;
      case "oil":
        rod(gold, 0, -0.14, 0, 0.53, 0.94);
        rod(green, 0, 0.47, 0, 0.25, 0.31);
        bar(white, 0, -0.16, 0.26, 0.35, 0.33, 0.04);
        break;
      case "glam":
        loop(gold, -0.23, 1);
        for (let i = 0; i < 6; i++)
          part(
            "gem",
            i % 2 ? gold : pink,
            0.46 * Math.cos(i),
            0.03,
            0.46 * Math.sin(i),
            0.26,
            0.86,
            0.26,
          );
        break;
      case "bananas":
        for (let i = -4; i <= 4; i++)
          orb(
            Math.abs(i) === 4 ? green : gold,
            i * 0.14,
            i * i * 0.028 - 0.16,
            0,
            0.26,
            0.31,
            0.27,
          );
        break;
      case "spa":
        rod(white, 0, -0.18, 0, 1.35, 0.59);
        rod(blue, 0, 0.13, 0, 1.25, 0.07);
        for (let i = 0; i < 7; i++)
          orb(
            white,
            0.42 * Math.cos(i),
            0.21 + i * 0.04,
            0.38 * Math.sin(i),
            0.21,
            0.21,
            0.21,
          );
        break;
      case "match":
        bar(dark, 0, 0, 0, 0.77, 1.34, 0.13);
        bar(pink, 0, 0.03, 0.08, 0.66, 1.08, 0.02);
        g.add(build("heart"));
        break;
      case "ring":
      case "cuffs":
        for (const k of id === "ring" ? [0] : [-1, 1])
          part(
            "ring",
            k ? pink : gold,
            k * 0.33,
            0,
            0,
            k ? 0.68 : 1,
            k ? 0.68 : 1,
            0.66,
          );
        if (id === "ring") part("gem", blue, 0, 0.54, 0, 0.41, 0.47, 0.4);
        else bar(steel, 0, 0, 0, 0.27, 0.15, 0.16);
        break;
      case "pole":
        rod(steel, 0, 0, 0, 0.1, 1.8);
        rod(pink, 0, -0.87, 0, 1, 0.12);
        orb(gold, 0, 0.88, 0, 0.22, 0.22, 0.22);
        break;
      case "mic":
      case "wand":
        rod(dark, 0, -0.19, 0, id === "mic" ? 0.21 : 0.11, 1.13);
        if (id === "mic") orb(steel, 0, 0.44, 0, 0.59, 0.61, 0.59);
        else
          for (let i = 0; i < 4; i++)
            bar(gold, 0, 0.41, 0, 0.12, 0.72, 0.13).rotation.z = i * 0.785;
        break;
      case "shower":
        rod(steel, 0.39, 0, 0, 0.14, 1.34);
        bar(steel, 0.08, 0.61, 0, 0.73, 0.14, 0.14);
        rod(steel, -0.23, 0.47, 0, 0.62, 0.19);
        for (let i = -1; i <= 1; i++)
          rod(blue, -0.23 + i * 0.19, 0, 0, 0.055, 0.6);
        break;
      case "closet":
        bar(0x713828, 0, 0, 0, 1.16, 1.59, 0.54);
        for (const k of [-1, 1]) {
          bar(0xbd7042, k * 0.28, 0, 0.29, 0.51, 1.47, 0.07);
          orb(gold, k * 0.1, 0, 0.36, 0.1, 0.1, 0.1);
        }
        break;
      case "apocalypse":
        for (const k of [-1, 0, 1]) {
          const heart = build("heart");
          heart.position.set(k * 0.42, k * k * 0.43, 0);
          heart.scale.setScalar(2);
          g.add(heart);
        }
        break;

      case "hand": {
        const skin = 0xffc18c;
        orb(skin, 0, -0.08, 0, 0.85, 0.84, 0.32);
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * 0.2,
            h = [0.62, 0.75, 0.69, 0.51][i]!;
          orb(skin, x, 0.22 + h * 0.32, 0, 0.2, h, 0.21).rotation.z = -x * 0.52;
        }
        orb(skin, -0.45, 0.01, 0.03, 0.26, 0.62, 0.27).rotation.z = 0.78;
        rod(skin, 0, -0.46, 0, 0.48, 0.32);
        rod(blue, 0, -0.62, 0, 0.56, 0.17);
        break;
      }
      case "penis":
        rod(0xffc9ac, 0, 0.05, 0, 0.39, 0.84);
        orb(0xff928d, 0, 0.47, 0, 0.45, 0.39, 0.45);
        for (const side of [-1, 1])
          orb(0xffcfb8, 0.19 * side, -0.37, 0, 0.46, 0.5, 0.45);
        break;
      case "dildo":
        // A single curved tube joins the unequal arms of the original sprite.
        {
          // build runs once per cached prototype.
          const path = new T.CatmullRomCurve3([
            new T.Vector3(-0.2, 0.32, 0.04),
            new T.Vector3(-0.21, -0.18, 0),
            new T.Vector3(-0.16, -0.32, 0),
            new T.Vector3(0, -0.39, 0),
            new T.Vector3(0.16, -0.32, 0),
            new T.Vector3(0.22, -0.16, 0),
            new T.Vector3(0.21, 0.24, 0),
            new T.Vector3(0.18, 0.58, 0.1),
          ]);
          shapes.set(
            "doubleCurve",
            new T.TubeGeometry(path, 48, 0.112, 16, false),
          );
        }
        part("doubleCurve", 0xff57ce, 0, 0, 0, 1, 1, 1);
        orb(0xff82df, -0.2, 0.32, 0.04, 0.235, 0.32, 0.24);
        orb(0xff82df, 0.18, 0.58, 0.1, 0.255, 0.35, 0.25).rotation.x = 0.28;
        rod(0xf743ce, 0, -0.49, 0, 0.27, 0.19);
        orb(0xff73e3, 0, -0.59, 0, 0.59, 0.13, 0.56);
        break;
      case "poop":
        for (let i = 0; i < 3; i++)
          orb(
            0x814121,
            i * 0.04,
            i * 0.23 - 0.23,
            0,
            1 - i * 0.23,
            0.43,
            0.78 - i * 0.17,
          );
        part("cone", 0x814121, 0.1, 0.43, 0, 0.34, 0.36, 0.34).rotation.z =
          0.45;
        for (const side of [-1, 1]) {
          orb(white, side * 0.16, 0.01, 0.29, 0.2, 0.24, 0.1);
          orb(dark, side * 0.16, 0.02, 0.35, 0.09, 0.13, 0.06);
        }
        break;
      case "whiteDrop":
        orb(white, 0, 0, 0, 0.105, 0.21, 0.105);
        break;
      case "whiteSplash":
        orb(white, 0, 0, 0, 0.73, 0.036, 0.44);
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4;
          orb(
            white,
            Math.cos(a) * 0.39,
            0,
            Math.sin(a) * 0.23,
            0.1 + i * 0.013,
            0.03,
            0.11,
          );
        }
        break;
      case "mud":
        orb(0x763b20, 0, 0, 0, 0.21, 0.19, 0.23);
        break;
      case "pee":
        orb(0xffc408, 0, 0, 0, 0.14, 0.24, 0.14);
        break;
      case "stream":
        rod(0xffd32b, 0, 0, 0, 0.074, 1);
        break;
      case "puddle":
        orb(0xffc21c, 0, 0, 0, 1, 0.035, 0.66);
        break;
      case "fist":
        orb(red, 0, 0.05, 0, 1.28, 1.15, 1.06);
        for (let i = 0; i < 4; i++)
          orb(0xff4451, (i - 1.5) * 0.26, 0.24, 0.28, 0.4, 0.73, 0.59);
        orb(red, 0.49, -0.15, 0.18, 0.56, 0.72, 0.53).rotation.z = -0.54;
        rod(dark, 0, -0.58, 0, 0.95, 0.38);
        rod(white, 0, -0.62, 0, 0.98, 0.13);
        break;
      case "slipper":
        for (const [z, c] of [
          [0, 0x134778],
          [0.08, 0x19d7d9],
        ] as const) {
          orb(c, 0, 0.15, z, 0.98, 1.38, 0.2);
          orb(c, 0, -0.4, z, 0.8, 1, 0.2);
        }
        for (const sign of [-1, 1])
          bar(gold, 0.2 * sign, 0.17, 0.23, 0.13, 0.68, 0.12).rotation.z =
            sign * 0.7;
        orb(white, 0, 0.43, 0.26, 0.18);
        break;
      case "pan":
        for (const [z, c, w] of [
          [0, steel, 1.55],
          [0.09, dark, 1.43],
          [0.15, 0x34465f, 1.2],
        ] as const)
          rod(c, 0, 0, z, w, 0.15).rotation.x = Math.PI / 2;
        bar(steel, 0, -0.85, 0, 0.18, 0.36, 0.12);
        bar(red, 0, -1.42, 0, 0.25, 0.99, 0.22);
        orb(dark, 0, -1.78, 0.12, 0.12);
        break;
      case "bat":
        rod(0xe09c52, 0, -0.62, 0, 0.22, 1.34);
        rod(0xffca74, 0, 0.46, 0, 0.4, 1.45);
        orb(0xffca74, 0, 1.18, 0, 0.4);
        for (let j = 0; j < 6; j++)
          rod(dark, 0, -1.24 + j * 0.105, 0, 0.27, 0.09);
        rod(red, 0, -1.32, 0, 0.34, 0.13);
        rod(red, 0, 0.84, 0, 0.41, 0.16);
        break;
      case "egg":
        orb(0xffecc6, 0, 0, 0, 0.9, 1.21, 0.9);
        orb(0xffecc6, 0, -0.11, 0, 0.94, 0.99, 0.94);
        break;
      case "melon":
        orb(0x70c433, 0, 0, 0, 1.64, 1.54, 1.64);
        for (let j = 0; j < 9; j++) {
          const a = (j * Math.PI) / 9;
          const stripe = orb(0x15764a, 0, 0, 0, 1.66, 1.56, 0.35);
          stripe.rotation.y = a;
        }
        rod(0x795023, 0, 0.8, 0, 0.09, 0.2).rotation.z = 0.5;
        break;
      case "pistol":
      case "gravity":
      case "ice": {
        const c =
          id === "pistol" ? 0xff803c : id === "gravity" ? 0xa75bff : blue;
        bar(dark, 0.25, -0.38, 0, 0.32, 0.82, 0.38).rotation.z = 0.27;
        bar(c, 0, 0, 0, 1.46, 0.5, 0.49);
        bar(dark, 0, 0.24, 0, 1.29, 0.13, 0.44);
        for (let j = 0; j < 4; j++)
          bar(white, 0.16 + j * 0.13, 0, 0.25, 0.058, 0.25, 0.02).rotation.z =
            -0.29;
        rod(dark, -0.81, 0, 0, 0.38, 0.31).rotation.z = Math.PI / 2;
        if (id !== "pistol")
          for (let j = 0; j < 3; j++)
            part(
              "ring",
              c,
              -0.78 - j * 0.16,
              0,
              0,
              0.7,
              0.7,
              0.7,
              true,
            ).rotation.y = Math.PI / 2;
        break;
      }
      case "grenade":
        orb(0x35442a, 0, 0.41, 0, 0.88, 0.84, 0.88);
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 3; j++) {
            const a = (i * Math.PI * 2) / 9,
              r = j === 1 ? 0.409 : 0.35;
            bar(
              0x79923b,
              r * Math.sin(a),
              0.19 + j * 0.234,
              r * Math.cos(a),
              0.24,
              0.205,
              0.1,
            ).rotation.y = a;
          }
        rod(steel, 0, 0.89, 0, 0.32, 0.21);
        bar(dark, 0.18, 1, 0, 0.65, 0.12, 0.2);
        part("ring", gold, -0.28, 1.08, 0, 0.4, 0.4, 0.4);
        part("gem", 0xff5411, 0.39, 1.11, 0, 0.28, 0.44, 0.28, true).name =
          "spark";
        loop(0xff7425, 0.035, 1.29);
        break;
      case "spring":
        rod(dark, 0, 0.19, 0, 1.82, 0.13);
        loop(blue, 0.25, 1.95);
        loop(gold, 0.26, 1.12);
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          rod(steel, 0.79 * Math.sin(a), 0.11, 0.79 * Math.cos(a), 0.09, 0.22);
        }
        break;
      case "storm":
        for (let j = 0; j < 21; j++) {
          const r = 0.47 + j * 0.129;
          const ring = part(
            "ring",
            j % 3 === 0 ? 0xb2edff : 0x5378aa,
            0.26 * Math.sin(j * 0.38),
            j * 0.21,
            0,
            r,
            r,
            r * 1.65,
            true,
            0.86,
          );
          ring.rotation.set(1.44, 0, 0.12 * j);
          ring.rotation.y = 0.17 * Math.sin(j);
          const a = j * 2.4;
          bar(
            j % 2 ? gold : 0xc8884a,
            Math.sin(a) * r * 0.5,
            j * 0.21,
            Math.cos(a) * r * 0.5,
            0.33,
            0.08,
            0.1,
          ).rotation.z = a;
        }
        break;
      case "bolt": {
        function arc(
          x: number,
          y: number,
          toX: number,
          toY: number,
          w: number,
        ) {
          const len = Math.hypot(toX - x, toY - y);
          for (const [size, c] of [
            [w * 3, 0x289bff],
            [w, 0xfffbe3],
          ] as const) {
            const m = part(
              "box",
              c,
              (x + toX) / 2,
              (y + toY) / 2,
              size === w ? 0.18 : 0,
              size,
              len + w,
              0.06,
              true,
            );
            m.rotation.z = -Math.atan2(toX - x, toY - y);
          }
        }
        let x = 0;
        for (let j = 0; j < 10; j++) {
          const y = j * 0.57,
            n = Math.sin(j * 2.7) * 0.48;
          arc(x, y, n, y + 0.57, 0.092);
          if (j % 3 === 1) {
            const side = j % 2 ? 1 : -1;
            arc(x, y, x + 0.73 * side, y - 0.38, 0.038);
            arc(x + 0.73 * side, y - 0.38, x + 1.02 * side, y - 1.14, 0.028);
          }
          x = n;
        }
        break;
      }
      case "love":
        rod(gold, 0, 0, 0, 0.072, 1.96).rotation.z = Math.PI / 2;
        for (const s of [-1, 1]) {
          bar(white, -0.85, 0.1 * s, 0, 0.5, 0.18, 0.12).rotation.z = -0.45 * s;
          orb(red, 0.84, 0.13 * s, 0, 0.38);
        }
        part("cone", red, 1.04, 0, 0, 0.62, 0.52, 0.34).rotation.z =
          -Math.PI / 2;
        break;
      case "heart":
        for (const s of [-1, 1]) orb(0xff2071, 0.16 * s, 0.15, 0, 0.45);
        part("cone", 0xff2071, 0, -0.13, 0, 0.72, 0.55, 0.3).rotation.x =
          Math.PI;
        break;
      case "disco":
        rod(steel, 0, 1, 0, 0.055, 1.8);
        orb(0x364269, 0, 0, 0, 1.22);
        for (let row = -3; row <= 3; row++) {
          const a = row * 0.39,
            n = Math.round(16 * Math.cos(a));
          for (let j = 0; j < n; j++) {
            const b = (j * 2 * Math.PI) / n;
            const tile = part(
              "box",
              [0xa3eaff, 0x8d95f7, 0xfdf0ff, 0xf579cb][(j + row + 4) % 4]!,
              Math.sin(b) * Math.cos(a) * 0.61,
              Math.sin(a) * 0.61,
              Math.cos(b) * Math.cos(a) * 0.61,
              0.206,
              0.208,
              0.07,
              true,
            );
            tile.rotation.set(-a, b, 0, "YXZ");
          }
        }
        break;
      case "crystal":
        part("box", 0x67dcff, 0, 1.82, 0, 2.18, 3.7, 1.96, true, 0.34);
        for (const s of [-1, 1]) {
          part("box", 0xd5faff, 1.08 * s, 1.82, 1, 0.06, 3.7, 0.06, true);
          part("box", 0xd5faff, 0, 1.82 + s * 1.85, 1, 2.22, 0.06, 0.06, true);
        }
        for (let j = 0; j < 5; j++)
          part(
            "cone",
            0xaeefff,
            j * 0.45 - 0.9,
            0.36,
            1,
            0.4,
            0.55 + (j % 2) * 0.6,
            0.35,
            true,
          );
        break;
      case "yolk":
        orb(white, 0, 0, 0, 1.5, 0.045, 1);
        orb(0xffb714, 0, 0.025, 0, 0.72, 0.11, 0.6);
        break;
      case "scorch":
        orb(0x42242a, 0, 0, 0, 0.77, 0.034, 0.54);
        break;
      case "beam":
        part("tube", blue, 0, 0, 0, 0.05, 1, 0.05, true);
        break;
      case "star":
        for (let j = 0; j < 3; j++)
          part("gem", gold, 0, 0, 0, 0.14, 0.57, 0.11, true).rotation.z =
            (j * Math.PI) / 3;
        break;
      case "shell":
        rod(gold, 0, 0, 0, 0.085, 0.24);
        break;
      case "slice":
        part("gem", red, 0, 0, 0, 0.47, 0.55, 0.21);
        orb(0x318739, 0, -0.19, 0, 0.42, 0.14, 0.22);
        break;
      case "feather":
        orb(white, 0, 0, 0, 0.13, 0.48, 0.08);
        break;
      case "flame":
        part("round", 0xff6a18, 0, 0, 0, 1, 1, 1, true);
        part("round", 0xffe457, 0, 0, 0.2, 0.81, 0.81, 0.81, true);
        break;
      case "shard":
        part("gem", 0xa6f5ff, 0, 0, 0, 0.24, 0.39, 0.19, true);
        break;
    }
    return g;
  }
  return {
    get(id: string) {
      if (!prototypes.has(id)) prototypes.set(id, build(id));
      return prototypes.get(id)!.clone();
    },
    dispose() {
      for (const g of shapes.values()) g.dispose();
      for (const m of paints.values()) m.dispose();
    },
  };
}
