import {
  kit,
  type Part,
  ink,
  gold,
  red,
  orange,
  wood,
  sides,
} from "./studio/kit.js";
const white = 0xf5fcff,
  ice = 0xafe3ff,
  pine = 0x087354,
  berry = 0xac1555;
const bulbs = [0xff375d, 0xffcc39, 0x45faff, 0xe990ff];
export function winterModel(id: string, part: Part) {
  const { ball, box, cone, cylinder, light, line, radial, disc } = kit(part);
  function star(x: number, y: number, z: number, r: number) {
    radial(5, (u, v, i, a) => {
      part(
        "crystal",
        gold,
        x - v * r * 0.27,
        y + u * r * 0.27,
        z,
        r * 0.48,
        r * 0.7,
        r * 0.24,
        true,
      ).rotation.z = a;
    });
    light(gold, x, y, z, r * 0.59);
  }
  function flake(r: number) {
    radial(6, (x, y, i, a) => {
      line(white, 0, 0, x * r, y * r, r * 0.14);
      for (const sign of sides)
        line(
          ice,
          x * r * 0.55,
          y * r * 0.55,
          r * (x * 0.73 + sign * y * 0.2),
          r * (y * 0.73 - sign * x * 0.2),
          r * 0.09,
        );
    });
    light(white, 0, 0, 0, r * 0.35);
  }
  switch (id) {
    case "mandarin":
      ball(0xf9820b, 0, 0, 0, 0.44, 0.376, 0.44);
      radial(9, (x, z, i) =>
        ball(
          i % 2 ? 0xff9315 : 0xff8311,
          x * 0.094,
          0,
          z * 0.094,
          0.265,
          0.357,
          0.265,
        ),
      );
      ball(0x8d4e19, 0, 0.187, 0, 0.047, 0.07, 0.045);
      ball(0x37902a, 0.079, 0.218, 0, 0.21, 0.072, 0.101, 0.32);
      line(0x91cb30, 0, 0.19, 0.143, 0.24, 0.014, 0.046);
      break;
    case "peel":
      for (const s of sides)
        ball(orange, 0.074 * s, 0.03, 0, 0.211, 0.075, 0.148, s * 0.35);
      ball(0xffedbc, 0, 0.055, 0, 0.185, 0.044, 0.132);
      break;
    case "segment":
      ball(0xff9317, 0, 0, 0, 0.213, 0.121, 0.111);
      ball(0xffedab, 0, 0.033, 0.02, 0.182, 0.07, 0.1);
      break;
    case "coal":
      light(0xff5611, 0, 0, 0, 0.066, 0.163, 0.061);
      light(0xffed4e, 0, -0.034, 0.018, 0.049, 0.067, 0.051);
      break;
    case "fireGoat": {
      const scarlet = 0xd51622,
        dark = 0x7a1129,
        cream = 0xffe3ae;
      // The goat faces +X. Each leg swings around its upper joint.
      for (const side of sides)
        for (const front of sides) {
          const x = 0.326 * front,
            z = 0.172 * side;
          const leg = cylinder(dark, x, -0.292, z, 0.147, 0.454);
          const hoof = ball(ink, x, -0.545, z, 0.203, 0.166, 0.174);
          const cuff = cylinder(gold, x, -0.448, z, 0.16, 0.054);
          for (const [mesh, length] of [
            [leg, 0.204],
            [hoof, 0.457],
            [cuff, 0.36],
          ] as const) {
            mesh.userData = { front, side, length };
          }
        }
      ball(scarlet, -0.042, 0.042, 0, 1.18, 0.719, 0.696);
      ball(red, 0.331, 0.103, 0, 0.592, 0.754, 0.638, -0.43);
      ball(cream, 0.19, -0.09, 0, 0.617, 0.426, 0.562);
      for (let i = 0; i < 5; i++) {
        const h = 0.315 + 0.136 * Math.sin(1.5 * i);
        const mane = cone(
          i % 2 ? orange : 0xff3d09,
          -0.453 + i * 0.173,
          0.392,
          0,
          0.27,
          h + 0.2,
          0.56,
        );
        mane.name = "mane";
      }
      for (const s of sides) {
        const tail = cone(
          s === 1 ? orange : red,
          -0.713,
          0.227,
          s * 0.07,
          0.262,
          0.662,
          1.024 + s * 0.18,
        );
        tail.name = "mane";
      }
      cylinder(gold, 0.427, 0.312, 0, 0.633, 0.103, -0.65);
      ball(gold, 0.634, 0.068, 0.25, 0.192);
      ball(ink, 0.665, 0.065, 0.335, 0.046);
      ball(scarlet, 0.618, 0.51, 0, 0.69, 0.664, 0.636, -0.21);
      ball(cream, 0.841, 0.388, 0, 0.465, 0.321, 0.475, -0.13);
      cone(cream, 0.729, 0.158, 0, 0.214, 0.36, 2.93);
      for (const s of sides) {
        const z = 0.242 * s;
        ball(ink, 0.993, 0.415, z * 0.52, 0.066, 0.066, 0.072);
        ball(red, 0.345, 0.614, z * 1.24, 0.383, 0.159, 0.17, -0.37);
        ball(0xff9385, 0.353, 0.613, z * 1.49, 0.246, 0.083, 0.054, -0.37);
        ball(white, 0.772, 0.586, z, 0.161, 0.18, 0.113);
        ball(ink, 0.811, 0.588, z * 1.14, 0.091, 0.121, 0.076);
        light(white, 0.837, 0.615, z * 1.255, 0.034);
        box(dark, 0.776, 0.682, z, 0.215, 0.046, 0.092, -0.32);
        // Tapered, backward-curving horns with gold ridges.
        let x = 0.64,
          y = 0.723;
        for (let j = 1; j <= 6; j++) {
          const a = j * 0.328,
            xx = 0.277 + 0.363 * Math.cos(a),
            yy = 0.723 + 0.45 * Math.sin(a);
          line(j % 2 ? gold : cream, x, y, xx, yy, 0.198 - j * 0.023, z);
          ball(gold, xx, yy, z, 0.181 - j * 0.023);
          x = xx;
          y = yy;
        }
      }
      star(0.876, 0.699, 0, 0.133);
      break;
    }
    case "santaHat":
      ball(0xc11234, 0, 0.139, 0, 0.85, 0.41, 0.81);
      cone(red, 0, 0.3, 0, 0.83, 0.57, -0.18);
      cone(0xc11234, 0.22, 0.39, 0, 0.38, 0.46, -1.75);
      radial(16, (x, z) =>
        ball(white, 0.395 * x, 0, 0.37 * z, 0.204, 0.19, 0.19),
      );
      ball(white, 0.445, 0.31, 0, 0.235);
      star(-0.14, 0.16, 0.36, 0.17);
      break;
    case "cork":
      cylinder(0x084930, 0, -0.16, 0, 0.39, 0.77);
      ball(0x085435, 0, 0.2, 0, 0.39, 0.31, 0.39);
      cylinder(pine, 0, 0.42, 0, 0.158, 0.45);
      cylinder(gold, 0, 0.55, 0, 0.17, 0.27);
      cylinder(gold, 0, 0.69, 0, 0.205, 0.056);
      cylinder(0xffedbb, 0, -0.18, 0, 0.405, 0.36);
      for (const y of [-0.37, 0.01]) cylinder(gold, 0, y, 0, 0.416, 0.035);
      disc(berry, 0, -0.17, 0.2, 0.25, 0.03);
      star(0, -0.17, 0.23, 0.157);
      break;
    case "stopper":
      cylinder(0xb97c3d, 0, 0, 0, 0.135, 0.23);
      cylinder(0xffca77, 0, 0.09, 0, 0.2, 0.12);
      cylinder(red, 0, 0.1, 0, 0.205, 0.025);
      break;
    case "fir":
      cylinder(wood, 0, -0.86, 0, 0.21, 0.53);
      for (let j = 0; j < 3; j++) {
        const y = j * 0.47 - 0.49,
          w = 1.76 - j * 0.38;
        cone(j === 1 ? 0x159362 : pine, 0, y, 0, w, 1.08);
        cone(white, 0, y + 0.15, 0, w * 0.76, 0.86);
        radial(9, (x, z, i) => {
          const h = y - 0.31 + 0.06 * Math.cos(i * 2.1);
          ball(i % 2 ? red : gold, x * w * 0.39, h, z * w * 0.39, 0.14);
          light(
            bulbs[(i + j) % 4]!,
            x * w * 0.445,
            h + 0.065,
            z * w * 0.445,
            0.082,
          );
        });
      }
      star(0, 1.06, 0, 0.42);
      break;
    case "snowman":
      ball(white, 0, -0.44, 0, 1.26, 1.12, 1.13);
      ball(white, 0, 0.19, 0, 1, 0.89, 0.99);
      ball(white, 0, 0.79, 0, 0.78);
      cylinder(red, 0, 0.515, 0, 0.91, 0.13);
      box(red, 0.24, 0.276, 0.46, 0.169, 0.49, 0.088, 0.25);
      for (const s of sides) {
        ball(ink, s * 0.145, 0.83, 0.358, 0.074);
        line(wood, s * 0.35, 0.15, s * 0.85, 0.46, 0.065);
        line(wood, s * 0.7, 0.36, s * 0.72, 0.55, 0.047);
        box(gold, 0.27, 0.13 + s * 0.051, 0.51, 0.175, 0.034, 0.03, 0.25);
      }
      for (let i = 0; i < 3; i++) ball(ink, 0, 0.32 - i * 0.232, 0.49, 0.088);
      cone(orange, 0.064, 0.749, 0.46, 0.129, 0.35, -0.45).rotation.x = 1.52;
      cylinder(0x254675, 0, 1.22, 0, 0.57, 0.32, 0.11);
      cylinder(ink, 0, 1.062, 0, 0.72, 0.067, 0.11);
      cylinder(gold, 0, 1.126, 0, 0.59, 0.045, 0.11);
      break;
    case "snowRoll":
      ball(white, 0, 0, 0, 1.49);
      for (let i = 0; i < 26; i++) {
        const y = 1 - (2 * i) / 25,
          r = 0.68 * Math.sqrt(1 - y * y);
        part(
          "stone",
          i % 4 ? white : ice,
          Math.sin(i * 2.4) * r,
          0.68 * y,
          Math.cos(i * 2.4) * r,
          0.3,
          0.28,
          0.33,
        );
      }
      break;
    case "snowfall":
      flake(0.57);
      break;
    case "shuba":
      ball(white, 0, -0.25, 0, 1.46, 0.2, 1.46);
      cylinder(0x457db8, 0, -0.29, 0, 1.15, 0.06);
      [0xffcf73, 0x876598, white, orange, 0xffeded, berry, 0xed5193].forEach(
        (c, i) => cylinder(c, 0, -0.155 + i * 0.061, 0, 1.11, 0.065),
      );
      radial(13, (x, z, i) => {
        ball(
          i % 2 ? white : gold,
          0.43 * x,
          0.26,
          0.43 * z,
          0.094,
          0.069,
          0.093,
        );
      });
      for (const s of sides)
        ball(pine, s * 0.104, 0.27, 0, 0.28, 0.066, 0.133).rotation.y =
          s * 0.57;
      ball(red, 0, 0.3, 0, 0.184);
      break;
    case "skyRocket":
      cylinder(red, 0, 0, 0, 0.34, 0.81);
      cone(red, 0, 0.56, 0, 0.49, 0.38);
      for (const y of [-0.34, -0.27, 0.26, 0.36])
        cylinder(gold, 0, y, 0, 0.36, 0.048);
      star(0, 0, 0.18, 0.21);
      for (const s of sides)
        box(0x3471cd, s * 0.184, -0.341, 0, 0.14, 0.32, 0.08, s * 0.38);
      cylinder(wood, 0, -0.66, 0, 0.043, 0.62);
      cone(orange, 0, -0.55, 0, 0.22, 0.42, Math.PI);
      light(gold, 0, -0.49, 0.03, 0.135, 0.26, 0.13);
      break;
    case "salute":
      box(ink, 0, -0.32, 0, 1.16, 0.34, 0.54);
      for (let i = -1; i <= 1; i++) {
        const a = -i * 0.24;
        cylinder(i ? red : 0x4137ad, i * 0.36, 0, 0, 0.31, 0.75, a);
        cylinder(gold, i * 0.435, 0.34, 0, 0.34, 0.084, a);
        cylinder(ink, i * 0.446, 0.383, 0, 0.24, 0.02, a);
        star(i * 0.36, 0, 0.17, 0.173);
      }
      break;
    case "drift":
      ball(0xb3d5f6, 0, 0, 0, 1, 0.22, 0.77);
      ball(white, 0, 0.064, 0, 0.92, 0.153, 0.69);
      break;
    case "beet":
      box(berry, 0, 0, 0, 0.139, 0.105, 0.122);
      break;
    case "foamPearl":
      ball(0xffefae, 0, 0, 0, 0.1);
      break;
    case "powder":
      part("stone", white, 0, 0, 0, 0.158, 0.147, 0.16);
      break;
    case "firTip":
      cone(pine, 0, 0, 0, 0.14, 0.34);
      break;
    case "fairyLights": {
      // Two loops with a continuous dark cable and glass bulbs.
      const point = (i: number) => {
        const a = (i * Math.PI) / 9;
        return [
          Math.cos(a) * 1.04,
          0.52 - i / 34 + 0.09 * Math.sin(a * 3),
          Math.sin(a) * 1.06,
        ] as const;
      };
      for (let i = 0; i < 36; i++) {
        const [x, y, z] = point(i),
          [u, v, w] = point(i + 1);
        const cable = ball(
          pine,
          (x + u) / 2,
          (y + v) / 2,
          (z + w) / 2,
          0.044,
          Math.hypot(u - x, v - y, w - z) + 0.04,
          0.044,
        );
        cable.quaternion.setFromUnitVectors(
          cable.position.clone().set(0, 1, 0),
          cable.position
            .clone()
            .set(u - x, v - y, w - z)
            .normalize(),
        );
        if (i % 2) continue;
        cylinder(ink, x, y - 0.04, z, 0.078, 0.1);
        light(bulbs[(i / 2) % 4]!, x, y - 0.14, z, 0.14, 0.19, 0.14).name =
          "bulb";
        light(white, x - 0.025, y - 0.12, z + 0.063, 0.04);
      }
      break;
    }
    case "sparklers":
      for (const side of sides) {
        const x = side * 0.84;
        cylinder(ink, x, -0.18, 0, 0.041, 0.92, -side * 0.35);
        cylinder(0xbeb6a3, x + side * 0.156, 0.25, 0, 0.069, 0.6, -side * 0.35);
        light(orange, x + side * 0.25, 0.53, 0, 0.21);
        light(white, x + side * 0.25, 0.53, 0.06, 0.156);
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8;
          const ray = part(
            "box",
            i % 3 ? gold : white,
            x + side * 0.25 + 0.23 * Math.sin(a),
            0.53 + 0.23 * Math.cos(a),
            0,
            0.018,
            0.18,
            0.018,
            true,
          );
          ray.rotation.z = -a;
          ray.name = "spark";
          ray.userData = { i, side };
        }
      }
      break;
    case "wireArc":
      for (const side of sides) {
        let x = side * 1.05,
          y = 0.46;
        for (let i = 1; i <= 7; i++) {
          const xx = side * (1.05 - i * 0.115 + (i % 2) * 0.16),
            yy = 0.46 - i * 0.14;
          for (const width of [0.064, 0.024]) {
            const arc = part(
              "box",
              width > 0.03 ? 0x19afff : white,
              (x + xx) / 2,
              (y + yy) / 2,
              0.07 - width,
              width,
              Math.hypot(xx - x, yy - y) + 0.02,
              width,
              true,
            );
            arc.rotation.z = Math.atan2(x - xx, yy - y);
          }
          x = xx;
          y = yy;
        }
      }
      break;
    case "garland":
      for (let i = 0; i < 15; i++) {
        const a = i * 0.36 + 0.62,
          x = Math.cos(a) * 1.02,
          z = Math.sin(a) * 0.92;
        light(bulbs[i % 4]!, x, 0.22 * Math.sin(a * 3), z, 0.094);
      }
      break;
    case "bauble":
      ball(red, 0, 0, 0, 0.157);
      cylinder(gold, 0, 0.087, 0, 0.07, 0.045);
      break;
    case "sparkGold":
    case "sparkPink":
    case "sparkBlue":
      light(
        id === "sparkGold" ? gold : id === "sparkPink" ? bulbs[0]! : bulbs[2]!,
        0,
        0,
        0,
        0.048,
        0.214,
        0.048,
      );
      break;
    default:
      return false;
  }
  return true;
}
