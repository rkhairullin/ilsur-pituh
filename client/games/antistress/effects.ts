import { profile } from "./studio/index.js";
import { perform } from "./studio/motion.js";
import { drops, road, driveModel, rotors } from "./heavy.js";
import { attacks } from "./arsenal.js";
import * as T from "three";
import { models } from "./models.js";
import { flight, type gestures, type Shot, type Charge } from "./gestures.js";
import type { createCoop } from "./coop.js";
import type { Item } from "./items.js";

import { winterFx } from "./winter-fx.js";
const up = new T.Vector3(0, 1, 0);
const clamp = T.MathUtils.clamp;
type Controls = ReturnType<typeof gestures>;
type Motion = ReturnType<Controls["update"]>;
export function effects(
  coop: ReturnType<typeof createCoop>,
  controls: Controls,
  canvas: HTMLCanvasElement,
  body: T.SkinnedMesh,
) {
  const library = models();
  const layer = new T.Group();
  coop.root.add(layer);
  const persistent = new Map<string, T.Group>();
  const bombs = new Map<Charge, T.Group>();
  const marks: T.Group[] = [];
  const moving: {
    model: T.Group;
    start: number;
    life: number;
    landed?: T.Group;
    step: (g: T.Group, t: number) => void;
  }[] = [];
  const light = new T.PointLight(0xffac30, 0, 9);
  layer.add(light);
  function spawn(name: string, p: T.Vector3) {
    const obj = library.get(name);
    obj.position.copy(p);
    layer.add(obj);
    return obj;
  }
  function show(key: string, id: string, p: T.Vector3, visible: boolean) {
    if (!visible) {
      persistent.get(key)?.removeFromParent();
      persistent.delete(key);
      return;
    }
    let obj = persistent.get(key);
    if (!obj) {
      obj = spawn(id, p);
      persistent.set(key, obj);
    }
    obj.position.copy(p);
    return obj;
  }
  function mark(id: string, p: T.Vector3, scale: number) {
    const obj = spawn(id, p);
    obj.scale.setScalar(scale);
    marks.push(obj);
    if (marks.length > 32) marks.shift()!.removeFromParent();
    return obj;
  }
  function animate(
    name: string,
    p: T.Vector3,
    start: number,
    life: number,
    step: (g: T.Group, t: number) => void,
  ) {
    const model = spawn(name, p);
    const entry: (typeof moving)[number] = { model, start, life, step };
    moving.push(entry);
    if (moving.length > 120) moving.shift()!.model.removeFromParent();
    return entry;
  }
  function spray(
    name: string,
    p: T.Vector3,
    now: number,
    count: number,
    r = 1,
  ) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        dx = Math.sin(a) * r * (1 + (i % 3) * 0.36),
        dy = (1 + (i % 4) * 0.43) * r;
      animate(name, p, now, 650 + (i % 4) * 115, (g, t) => {
        g.position.set(
          p.x + dx * t,
          Math.max(0.11, p.y + dy * t * 2 - 4 * t * t),
          p.z + 0.35 + Math.cos(a) * t,
        );
        g.rotation.set(t * 7, a, t * 5 + a);
        g.scale.setScalar(1 - t * t);
      });
    }
  }
  function beam(from: T.Vector3, to: T.Vector3, now: number, life: number) {
    const d = to.clone().sub(from);
    animate("beam", from.clone().lerp(to, 0.5), now, life, (g, t) => {
      g.quaternion.setFromUnitVectors(up, d.clone().normalize());
      g.scale.set(2 - t, d.length(), 2 - t);
    });
  }
  const holiday = winterFx(animate, show);
  function launch({ tool, target, hero, at, dir, bathX }: Shot) {
    const id = tool.id,
      start = at - flight(id);
    const end = target.clone();
    end.z += 0.65;
    if (tool.category === "winter")
      return holiday.launch(id, end, dir, start, at - start);
    const spec = profile(id);
    if (spec && spec[0] !== "classic") {
      perform(id, spec, end, dir, start, at - start, animate, beam);
      return;
    }
    const attack = attacks.get(id);
    if (attack) {
      if (road(id)) {
        const nose =
          id === "bike" || id === "moto" || id === "skate" ? 1.64 : 2.12;
        animate(id, end, start, at - start, (g, t) =>
          driveModel(
            g,
            dir,
            end.x - dir * (nose + 4.8 * (1 - t)),
            4.8 * t,
            t * (at - start),
          ),
        );
        return;
      }
      if (drops.has(id)) {
        animate(id, end, start, at - start, (g, t) => {
          g.position.set(end.x, 5.6 - (hero ? 2.72 : 5.35) * t * t, 0.42);
          g.rotation.set(0.06 * (1 - t), -0.3 * dir, 0.22 * dir * (1 - t));
        });
        return;
      }
      // Only the helicopter and UFO still approach from overhead here.
      const from = new T.Vector3(end.x, 5.4, 1);
      const to = new T.Vector3(
        end.x + 2.55 * dir,
        id === "chopper" ? 1.74 : 2.75,
        0,
      );
      animate(id, from, start, at - start, (g, t) => {
        g.position.lerpVectors(from, to, t);
        if (id === "ufo") g.scale.setScalar(1.31);
        else {
          rotors(g, t * (at - start));
          g.rotation.y = dir > 0 ? Math.PI : 0;
        }
      });
      return;
    }
    if (spec && tool.rainbow && tool.hint) {
      const gun = id === "prism" || id === "kiss";
      const rush = id === "unicorn" || id === "dream";
      if (id === "closet") {
        const flightMs = at - start;
        animate(id, end, start, flightMs + 550, (g, t) => {
          const elapsed = (flightMs + 550) * t;
          const u = Math.min(1, elapsed / flightMs);
          const since = Math.max(0, elapsed - flightMs);
          const squash = T.MathUtils.smoothstep(since, 0, 135);
          const scale = 1.68 * (1 - T.MathUtils.smoothstep(since, 300, 550));
          g.scale.setScalar(scale);
          g.position.set(
            end.x,
            0.81 * scale +
              (hero ? 2.88 * (1 - squash) + 0.33 * squash : 0) +
              3.26 * (1 - u * u),
            0.51,
          );
          g.rotation.y = -dir * 0.22;
          g.rotation.z = 0.22 * (1 - u);
        });
        return;
      }
      const fall = id === "shower" || id === "heels";
      const whirl = id === "vortex" || id === "party" || id === "wand";
      const duration = at - start;
      animate(id, end, start, duration + 210, (g, t) => {
        const u = Math.min(1, (t * (duration + 210)) / duration);
        const v = Math.max(0, (t * (duration + 210) - duration) / 210);
        g.position.copy(end);
        g.position.z = Math.max(1, end.z);
        g.scale.setScalar((rush ? 1.8 : 1.42) * (1 - v * v));
        if (gun) {
          g.position.set(2.5 + 0.22 * Math.sin(v * Math.PI), 1.42, 1.69);
          g.rotation.z = Math.atan2(1.42 - end.y, 2.5 - end.x);
        } else if (fall) {
          g.position.y += 3.63 * (1 - u * u) - v * 0.6;
        } else if (whirl) {
          g.position.x += Math.sin(t * 6.28) * 0.96;
          g.position.y += 1.79 * (1 - u);
          g.rotation.y = t * 5.1;
        } else {
          g.position.x -= dir * (1 - u) * 4.25;
          g.position.y += Math.sin(Math.PI * u) * (rush ? 0.52 : 1.54);
          g.rotation.z = rush
            ? 0.15 * Math.sin(t * 10)
            : 1.43 * (1 - u) - v * 0.42;
          if (rush) {
            g.scale.multiplyScalar(0.83);
            if (dir > 0) g.rotation.y = Math.PI;
          }
        }
      });
      if (gun) beam(new T.Vector3(1.68, 1.59, 1.55), end, start, duration);
      return;
    }
    if (id === "pee") {
      const point = (u: number) =>
        new T.Vector3(6.4, 3.45, 3.7)
          .lerp(end, u)
          .addScaledVector(up, 2.4 * u * (1 - u));
      for (let i = 0; i < 10; i++) {
        const a = point(i / 10),
          b = point((i + 1) / 10),
          d = b.clone().sub(a);
        animate("stream", a.lerp(b, 0.5), start, tool.interval + 60, (g, t) => {
          g.quaternion.setFromUnitVectors(up, d.clone().normalize());
          const width = 0.85 + 0.16 * Math.sin(t * 10 + i);
          g.scale.set(width, d.length() + 0.035, width);
        });
      }
      return;
    }
    if (id === "gravity" && !hero) {
      coop.lift(target);
      return;
    }
    if (["ice", "pistol", "gravity"].includes(id)) {
      const muzzle = new T.Vector3(2.47, 1.4, 1.62);
      animate(id, muzzle, start, Math.min(tool.interval, 430), (g, t) => {
        g.position.x = muzzle.x + 0.22 * Math.sin(Math.PI * t);
        g.rotation.z =
          Math.atan2(muzzle.y - end.y, muzzle.x - end.x) - 0.18 * (1 - t);
      });
      beam(muzzle, end, start, id === "pistol" ? 110 : 350);
      return;
    }
    if (id === "bolt") {
      animate(id, new T.Vector3(end.x, 0, 1.32), start, 300, (g, t) => {
        g.scale.x = 1 + 0.2 * Math.sin(25 * t);
        g.scale.z = 1;
        g.rotation.y = t * 0.6;
      });
      return;
    }
    if (["bat", "pan", "fist", "hand"].includes(id)) {
      animate(id, end, start, tool.interval, (g, t) => {
        const k = Math.min(1, t / 0.22);
        g.position.x = end.x - dir * (1 - k) * 1.65;
        g.position.y = end.y + (1 - k) * 0.62;
        g.position.z = end.z + 0.45 + t * 0.42;
        g.rotation.z = dir * ((1 - k) * 1.7 - 0.7 - t * 0.56);
        g.rotation.y = (1 - k) * 0.66;
        if (bathX !== undefined) {
          const retreat = T.MathUtils.smoothstep(t, 0.22, 0.78);
          g.position.x -= dir * (0.38 + retreat * 1.46);
          g.scale.setScalar(0.68 * (1 - retreat));
        } else g.scale.setScalar(1.12 * (1 - Math.max(0, t - 0.68) * 3));
      });
      return;
    }
    const from = new T.Vector3(-dir * 2.95, id === "melon" ? 0.85 : 1, 2.45);
    animate(id, from, start, flight(id), (g, t) => {
      g.position.lerpVectors(from, end, t);
      if (id === "penis" || id === "dildo") {
        g.rotation.x = 0.62 * Math.sin(t * Math.PI * 2);
        g.rotation.y = dir * 0.8 * Math.sin(t * Math.PI);
      }
      g.position.y +=
        Math.sin(Math.PI * t) * (id === "melon" && end.y < 0.5 ? 0.16 : 1);
      g.rotation.z =
        id === "love"
          ? (dir < 0 ? Math.PI : 0) + 0.35 * Math.cos(Math.PI * t)
          : dir * t * 6;
    });
  }
  let heroX = 0,
    heroY = 0;
  function impact(
    { tool, target, hero, dir, bathX, combo }: Shot,
    now: number,
  ) {
    if (bathX !== undefined) {
      const surface = new T.Vector3(bathX, 1.65, 0.35);
      for (let i = 0; i < 14; i++) {
        const side = i % 3 ? dir : -dir;
        const reach = side * (1.55 + (i % 5) * 0.35);
        const depth = Math.sin(i * 2.4) * 1.9;
        animate("mud", surface, now, 560 + (i % 4) * 80, (drop, t) => {
          drop.position.set(
            bathX + side * (0.52 + (i % 5) * 0.13) + reach * t,
            1.65 * (1 - t) + 4 * t * (1 - t) * (1 + (i % 5) * 0.33),
            0.35 + depth * t,
          );
          drop.scale.setScalar((0.52 + (i % 3) * 0.24) * (1 - t * t));
        });
      }
    }
    const id = tool.id;
    const p = target.clone();
    p.z += 0.55;
    if (tool.category === "winter" || combo)
      holiday.impact(id, p, now, combo, spray);
    if (tool.category === "winter") {
      if (id === "skyRocket" || id === "salute") {
        light.position.copy(p);
        light.intensity = 13;
        light.color.setHex(0xffb453);
        coop.strike(target, 1.45);
      } else if (!hero) coop.strike(target, 0.45);
      return;
    }
    const attack = attacks.get(id);
    if (
      hero &&
      (attack?.action === "spread" ||
        ["axe", "chainsaw", "sword", "saber", "vacuum", "flamer"].includes(id))
    )
      spray("feather", p, now, 7, 1.12);
    if (hero && (id === "bolt" || attack?.category === "electric")) {
      for (let i = 0; i < 5; i++)
        animate("dustPuff", p, now + 180 + i * 115, 860, (g, t) => {
          g.position.set(
            p.x + 0.26 * Math.sin(i * 4 + t * 3),
            p.y + 0.3 + 1.65 * t,
            p.z,
          );
          g.scale.setScalar(Math.sin(Math.PI * t) * (0.42 + 0.08 * i));
        });
    }
    if (attack) {
      const { action, category } = attack;
      const floor = p.clone().setY(0.026).setZ(0);
      const explosive = category === "bombs" || action === "blast";
      if (explosive || !hero)
        coop.strike(target, explosive ? 1 + Math.abs(tool.push) * 0.13 : 0.45);
      if (
        (explosive || action === "burn") &&
        !["smoke", "flash", "confetti", "implosion"].includes(id)
      ) {
        mark("scorch", floor, 1 + Math.abs(tool.push) * 0.14);
        light.position.copy(p);
        light.intensity = 14;
        light.color.setHex(0xffac30);
        animate("flame", p, now, 420, (g, t) =>
          g.scale.setScalar((1 - t) * (explosive ? 2.2 : 0.84)),
        );
      }
      if (drops.has(id)) {
        const fractured = id === "piano" || id === "rock" || id === "iceberg";
        animate(id, floor, now, fractured ? 370 : 530, (g, t) => {
          const age = t * (fractured ? 370 : 530);
          const landing = T.MathUtils.smoothstep(age, 0, 135);
          g.rotation.y = -0.3 * dir;
          g.position.set(
            p.x,
            (hero ? 2.88 : 0.25) * (1 - landing) +
              (0.06 + (hero ? 0.29 : 0)) * landing,
            0.42,
          );
          g.scale.setScalar(1 - T.MathUtils.smoothstep(t, 0.59, 1));
        });
        spray("dustPuff", floor, now + 135, 9, 1.22);
        spray(
          id === "piano"
            ? "keyChip"
            : id === "rock"
              ? "rubble"
              : id === "iceberg"
                ? "shard"
                : "star",
          floor,
          now + 145,
          fractured ? 15 : 6,
          1.55,
        );
        return;
      }
      if (road(id)) {
        const nose =
          id === "bike" || id === "moto" || id === "skate" ? 1.64 : 2.12;
        if (id !== "skate") mark("tread", floor, 1.4);
        const length = id === "train" ? 16 : 10;
        const life = id === "train" ? 1620 : id === "tank" ? 1170 : 780;
        animate(id, p, now, life, (g, t) => {
          const distance =
            length *
            (id === "ambulance" ? t - 0.09 * Math.sin(t * Math.PI) : t);
          driveModel(
            g,
            dir,
            p.x + dir * (distance - nose),
            4.8 + distance,
            flight(id) + t * life,
          );
        });
        spray("dustPuff", floor, now, 7, 0.77);
        if (id === "train" || id === "kamaz" || id === "tractor") {
          for (let i = 0; i < 6; i++) {
            const chimney = id === "train" ? 1.2 : id === "kamaz" ? 0.47 : 0.69;
            animate("dustPuff", p, now + i * 55, 520, (g, t) => {
              g.position.set(
                p.x +
                  dir * (chimney - nose + (i * 55 * length) / life - t * 0.49),
                2.51 + t * 1.46,
                1,
              );
              g.scale.setScalar(Math.sin(t * Math.PI) * 1.38);
            });
          }
        }
      }
      if (action === "slip" && id !== "skate") mark("puddle", floor, 1.3);
      if (action === "splash") {
        const spot = mark("chip-" + id, floor, 1);
        spot.scale.set(4, 0.14, 2.65);
        spray("chip-" + id, p, now, 6, 0.8);
      }
      if (action === "hover" && hero) {
        animate(id, p, now, tool.interval, (g, t) => {
          if (id === "ufo" && profile(id)) g.scale.setScalar(1.31);
          if (id === "chopper") {
            rotors(g, flight(id) + t * tool.interval);
            g.rotation.y = dir > 0 ? Math.PI : 0;
          }
          g.position.set(
            heroX + 2.55 * dir,
            (id === "chopper" ? 1.74 + heroY * 0.56 : heroY + 2.75) +
              Math.sin(t * 9) * 0.1,
            0,
          );
        });
        if (id === "ufo")
          animate("tractorLight", p, now, tool.interval, (g, t) => {
            g.position.set(heroX + 1.33 * dir, heroY + 1.86, 0.18);
            g.rotation.z = -0.94 * dir;
            g.scale.x = g.scale.z = 1 + 0.14 * Math.sin(t * 22);
          });
      }
      if (action === "teleport" && hero) {
        for (const x of [p.x, heroX])
          animate("gate", new T.Vector3(x, 1.4, 0.56), now, 600, (g, t) =>
            g.scale.setScalar(Math.sin(t * Math.PI) * 2),
          );
      }
      if (action === "clone" && hero) {
        for (const side of [-1, 1]) {
          const twin = new T.SkinnedMesh(body.geometry, body.material);
          twin.skeleton = body.skeleton;
          twin.bindMode = T.DetachedBindMode;
          twin.bindMatrix.copy(body.bindMatrix);
          twin.frustumCulled = false;
          animate("double", p, now, 2200, (g, t) => {
            if (!twin.parent) g.add(twin);
            twin.bindMatrixInverse.copy(body.matrixWorld).invert();
            g.position.set(
              heroX +
                side *
                  1.52 *
                  Math.sin(Math.PI * Math.min(t * 2, 0.5, (1 - t) * 2)),
              heroY + 0.18 * Math.sin(t * 14 + side),
              -0.36,
            );
            g.quaternion
              .copy(layer.parent!.quaternion)
              .invert()
              .multiply(body.quaternion);
            g.scale.setScalar(Math.min(0.8, t * 6, (1 - t) * 6));
          });
        }
      }
      const style = profile(id);
      if (style) {
        if (
          [
            "smoke",
            "flash",
            "napalm",
            "atom",
            "fireworks",
            "implosion",
          ].includes(id)
        ) {
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4;
            animate("aura-" + id, p, now + i * 44, 610, (g, t) => {
              const distance = (id === "implosion" ? 1 - t : t) * 1.75;
              g.position.set(
                p.x + distance * Math.sin(a),
                p.y + distance * Math.cos(a),
                p.z + 0.43,
              );
              g.scale.setScalar((1 - t) * (id === "atom" ? 3 : 1.07));
            });
          }
        }
        if (id === "flash" || style[0] === "ray" || style[0] === "blast") {
          light.color.setHex(style[1]);
          light.position.copy(p);
          light.intensity = 6;
        }
      }
      if (
        style &&
        [
          "confetti",
          "fireworks",
          "smoke",
          "soda",
          "snowball",
          "sand",
          "avalanche",
          "soap",
        ].includes(id)
      ) {
        spray("chip-" + id, p, now, id === "confetti" ? 18 : 10, 1.42);
      }
      const particle =
        action === "burn" || category === "fire"
          ? "flame"
          : action === "freeze" || category === "cold"
            ? "shard"
            : action === "splash" || action === "rain"
              ? "chip-" + id
              : category === "guns"
                ? "shell"
                : action === "gust" || category === "birds"
                  ? "feather"
                  : "star";
      spray(
        particle,
        p,
        now,
        action === "spread" ? 12 : explosive ? 14 : 5,
        explosive ? 1.5 : 0.78,
      );
      return;
    }

    if (
      !hero &&
      ["pistol", "bat", "pan", "fist", "melon", "bolt", "slipper"].includes(id)
    )
      coop.strike(target, id === "bolt" ? 0.9 : 0.38);
    if (id === "poop" || id === "pee") {
      const wet = id === "pee";
      spray(wet ? "pee" : "mud", p, now, wet ? 5 : 10, 0.7);
      const pool = mark(
        wet ? "puddle" : "mud",
        new T.Vector3(p.x, 0.035, 0.54),
        1,
      );
      if (!wet) pool.scale.set(4, 0.32, 3);
      return;
    }
    if (id === "penis" || id === "dildo") {
      if (id === "penis") {
        spray("whiteDrop", p, now, 10, 0.68);
        mark("whiteSplash", new T.Vector3(p.x, 0.025, 0.54), 1);
      } else spray("star", p, now, 4, 0.54);
      animate(id, p, now, 760, (g, t) => {
        g.position.x = p.x - dir * t * 1.24;
        g.position.y =
          p.y * (1 - t) + Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t);
        g.rotation.z = dir * (6 + t * 9);
        g.rotation.x = t * 4;
        g.scale.setScalar(1 - t * t);
      });
      return;
    }
    if (tool.hint) {
      const rain = ["bananas", "shower", "apocalypse"].includes(id);
      const hearts = ["kiss", "ring", "match", "dream", "apocalypse"].includes(
        id,
      );
      const blast = ["apocalypse", "peach"].includes(id);
      if (blast) coop.strike(target, id === "peach" ? 1.6 : 5);
      if (rain)
        for (let i = 0; i < 14; i++) {
          const drop = new T.Vector3(((i * 2.37) % 6) - 3, 5 + (i % 3), 1);
          animate(
            id === "bananas" ? id : hearts ? "heart" : "shard",
            drop,
            now,
            820 + i * 55,
            (g, t) => {
              g.position.y = drop.y * (1 - t);
              g.rotation.z = t * 7;
              g.scale.setScalar(id === "bananas" ? 0.48 : 1.6);
            },
          );
        }
      spray(
        hearts ? "heart" : id === "spa" || id === "shower" ? "shard" : "star",
        p,
        now,
        blast ? 20 : 6,
        blast ? 2 : 1,
      );
      if (id === "prism" || id === "party" || id === "vortex")
        spray("vortex", p, now, 5, 0.68);
      if (
        hero &&
        ["glam", "cuffs", "spa", "nails", "heels", "muscle"].includes(id)
      ) {
        animate(id, p, now, 1600, (g, t) => {
          g.position.set(
            heroX + (["muscle", "nails"].includes(id) ? 0.68 : 0),
            heroY +
              (id === "glam"
                ? 2.45
                : ["heels", "spa"].includes(id)
                  ? 0.22
                  : 1.1),
            0.8,
          );
          g.scale.setScalar(
            (id === "spa" ? 1.55 : 0.83) * Math.min(1, 5 * (1 - t)),
          );
        });
      }
      return;
    }
    switch (id) {
      case "pistol":
        spray("shell", new T.Vector3(2.4, 1.4, 1.8), now, 1);
        if (!hero) {
          const scar = mark("scorch", target, 0.32);
          scar.rotation.x = Math.PI / 2;
          scar.position.z = -2.57;
        }
        spray("star", p, now, 3, 0.48);
        break;
      case "slipper":
        animate("slipper", p, now, 780, (g, t) => {
          const wall = dir * 3.11;
          g.position.x =
            t < 0.42
              ? T.MathUtils.lerp(p.x, wall, t / 0.42)
              : wall - dir * (t - 0.42) * 3;
          g.position.y = Math.max(0.22, p.y * (1 - t) + 4 * t * (1 - t));
          g.rotation.z = t * 12;
          g.rotation.x = t * 1.45;
        });
        mark(
          "scorch",
          new T.Vector3(clamp(p.x, -3, 3), 0.03, 0.85),
          0.75,
        ).scale.x = 0.44;
        break;
      case "egg":
        mark("yolk", new T.Vector3(p.x, 0.03, 0.33), 1);
        spray("feather", p, now, 7);
        break;
      case "melon":
        spray("slice", p, now, 13, 1.5);
        for (let i = 0; i < 4; i++)
          mark(
            "slice",
            new T.Vector3(
              clamp(p.x + Math.cos(i * 2), -3, 3),
              0.12,
              0.42 + i * 0.32,
            ),
            0.76,
          ).rotation.z = i;
        break;
      case "love":
        spray("heart", p, now, 6);
        break;
      case "bolt":
        light.color.setHex(0x63cdff);
        light.position.copy(p);
        light.intensity = 16;
        mark("scorch", new T.Vector3(p.x, 0.03, 0), 1.3);
        spray("star", p, now, 8);
        break;
      case "ice":
        spray("shard", p, now, 6);
        break;
      case "gravity":
        break;
      case "pan":
        spray("star", p, now, 8);
        break;
      default:
        spray("feather", p, now, id === "bat" ? 12 : 6);
    }
  }
  let lastIce = false,
    previousTime = 0;
  function update(
    now: number,
    motion: Motion,
    selected?: Item,
    shattered = false,
  ) {
    const { x, height } = motion;
    heroX = x;
    heroY = height;
    const hero = new T.Vector3(x, height, 0);
    const { aim, spring, storm, dancing, icy } = controls;
    light.intensity *= Math.exp(-Math.max(0, now - previousTime) * 0.016);
    previousTime = now;
    for (const shot of controls.shots) launch(shot);
    for (const hit of controls.hits) impact(hit, now);
    holiday.update(controls.winter, hero, now);
    controls.shots.length = controls.hits.length = 0;
    coop.field(aim, controls.grabbingObject, storm, spring);
    const muzzle = new T.Vector3(2.47, 1.4, 1.62);
    const gun = show("tractor", "gravity", muzzle, controls.grabbingObject);
    const tether = show("rope", "beam", aim, controls.grabbingObject);
    if (gun && tether) {
      const d = aim.clone().sub(muzzle);
      gun.rotation.z = Math.atan2(-d.y, -d.x);
      tether.position.lerp(muzzle, 0.5);
      tether.quaternion.setFromUnitVectors(up, d.clone().normalize());
      tether.scale.y = d.length();
    }
    for (const [charge, g] of bombs)
      if (!controls.charges.includes(charge)) {
        g.removeFromParent();
        bombs.delete(charge);
      }
    for (const charge of controls.charges) {
      const local = coop.root.worldToLocal(charge.point.clone());
      let bomb = bombs.get(charge);
      if (!bomb) {
        bomb = spawn("grenade", local);
        bombs.set(charge, bomb);
      }
      bomb.position.copy(local);
      bomb
        .getObjectByName("spark")!
        .scale.setScalar(0.26 + 0.15 * Math.sin(now * 0.03));
    }
    for (const blast of controls.blasts) {
      const p = coop.root.worldToLocal(blast.clone());
      p.y += 0.53;
      light.position.copy(p);
      light.color.setHex(0xff7924);
      light.intensity = 38;
      animate("flame", p, now, 690, (g, t) => {
        g.scale.setScalar(3.75 * Math.sin(Math.PI * Math.sqrt(t)));
        g.position.y = p.y + t * 1.7;
      });
      if (p.distanceTo(hero) < 4)
        spray("feather", hero.clone().setY(height + 1), now, 14, 2);
      spray("star", p, now, 18, 2);
      mark("scorch", new T.Vector3(p.x, 0.024, p.z), 2.4);
    }
    const bathX = controls.takeBrokenBath();
    if (bathX !== undefined) {
      const source = new T.Vector3(bathX, 1.32, 0.25);
      for (let i = 0; i < 44; i++) {
        const glass = i % 2 === 0;
        const a = i * 2.4;
        const dx = clamp(
          bathX + Math.cos(a) * (1.25 + (i % 5) * 0.71),
          -3.45,
          3.45,
        );
        const dz = Math.sin(a) * (1.1 + (i % 4) * 0.49);
        const life = 560 + (i % 7) * 84;
        const start = bathX + Math.cos(a) * 1.24;
        const fragment = animate(
          glass ? "shard" : "mud",
          source,
          now,
          life,
          (g, t) => {
            g.position.set(
              start + (dx - start) * t,
              1.32 * (1 - t) + (0.85 + (i % 5) * 0.35) * 4 * t * (1 - t) + 0.04,
              0.25 + (dz - 0.25) * t,
            );
            g.rotation.set(t * 9, a, t * 12 + a);
            g.scale.setScalar(0.65 + (i % 3) * 0.32);
          },
        );
        if (i < 16) {
          const debris = mark(
            glass ? "shard" : "mud",
            new T.Vector3(dx, 0.042, dz),
            1,
          );
          debris.visible = false;
          debris.rotation.y = a;
          debris.scale.set(glass ? 1 : 2 + (i % 4), 0.18, glass ? 0.65 : 1.7);
          fragment.landed = debris;
        }
      }
    }
    const trampoline = show("pad", "spring", spring ?? hero, !!spring);
    if (trampoline) trampoline.scale.y = 1 - controls.compression * 0.72;
    const funnel = show("wind", "storm", storm ?? hero, !!storm);
    if (funnel) {
      funnel.rotation.y = now * 0.009;
      coop.strike(funnel.position, 0.99);
    }
    for (const id of ["mic", "pole"]) {
      const prop = show(id, id, hero, controls.danceProp === id);
      if (prop) {
        prop.position.set(x + 0.68, height + 1.1, 0.8);
        prop.scale.setScalar(0.83 * controls.danceWeight(now));
      }
    }
    const globe = show("party", "disco", new T.Vector3(0, 3.26, 0.64), dancing);
    if (globe) {
      globe.scale.setScalar(controls.danceWeight(now));
      globe.rotation.y = now * 0.003;
      light.position.set(0, 3, 1);
      light.color.setHSL((now * 0.00048) % 1, 1, 0.5);
      light.intensity = 24 * controls.danceWeight(now);
    }
    const dial = show(
      "clock",
      "clockFace",
      new T.Vector3(x, height + 1.67, 1.03),
      controls.timeStopped,
    );
    if (dial) dial.scale.setScalar(0.94 + 0.018 * Math.cos(now * 0.009));
    const ice = show("freeze", "crystal", hero, icy);
    if (ice)
      ice.scale.setScalar(lastIce ? Math.min(1, ice.scale.x + 0.12) : 0.7);
    if (shattered || (lastIce && !icy))
      spray("shard", new T.Vector3(x, height + 1, 1), now, 14);
    lastIce = icy;
    for (let i = 0; i < 3; i++) {
      const a = now * 0.007 + (i * 2 * Math.PI) / 3;
      const star = show(
        "dizzy" + i,
        "star",
        new T.Vector3(
          x + 0.79 * Math.cos(a),
          height + 2.53,
          0.8 + 0.65 * Math.sin(a),
        ),
        controls.stunned,
      );
      if (star) star.rotation.z = a;
    }
    for (const side of [-1, 1]) {
      const heart = show(
        "love" + side,
        "heart",
        new T.Vector3(
          x + side * 0.44,
          height + 2.8 + 0.1 * Math.sin(now * 0.007),
          1.15,
        ),
        controls.charmed,
      );
      if (heart) heart.scale.setScalar(0.64);
    }
    const preview = show(
      "aim",
      selected?.id ?? "egg",
      new T.Vector3(aim.x, aim.y, 1.23),
      controls.aiming,
    );
    if (preview) preview.scale.setScalar(0.65);
    for (let i = moving.length - 1; i >= 0; i--) {
      const entry = moving[i]!;
      entry.model.visible = now >= entry.start;
      const t = Math.max(0, (now - entry.start) / entry.life);
      if (t >= 1) {
        const landing = entry.landed;
        if (landing) landing.visible = true;
        entry.model.removeFromParent();
        moving.splice(i, 1);
      } else entry.step(entry.model, t);
    }
    canvas.dataset.effects = [...new Set(layer.children.map((g) => g.name))]
      .join(" ")
      .trim();
    canvas.dataset.party = String(dancing);
    return moving.some((entry) => entry.model.name === "stream");
  }
  function clear() {
    layer.clear();
    layer.add(light);
    light.intensity = 0;
    lastIce = false;
    moving.length = marks.length = 0;
    bombs.clear();
    persistent.clear();
    canvas.dataset.effects = "";
    canvas.dataset.party = "false";
  }
  return {
    update,
    clear,
    dispose() {
      clear();
      layer.removeFromParent();
      library.dispose();
    },
  };
}
