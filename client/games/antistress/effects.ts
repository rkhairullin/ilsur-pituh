import { attacks } from "./arsenal.js";
import * as T from "three";
import { models } from "./models.js";
import { flight, type gestures, type Shot, type Charge } from "./gestures.js";
import type { createCoop } from "./coop.js";
import type { Item } from "./items.js";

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
    moving.push({ model, start, life, step });
    if (moving.length > 120) moving.shift()!.model.removeFromParent();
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
  function launch({ tool, target, hero, at, dir }: Shot) {
    const id = tool.id,
      start = at - flight(id);
    const end = target.clone();
    end.z += 0.65;
    const attack = attacks.get(id);
    if (attack) {
      const { action, category } = attack;
      const from = new T.Vector3(-dir * 4, 1.1, 1.5);
      const overhead = ["rain", "peck", "squash", "hover"].includes(action);
      if (overhead) from.set(end.x, 5.4, 1);
      if (action === "drive") {
        from.y = end.y = 0.62;
        end.z = 1.2;
      }
      const count = action === "rain" ? 5 : action === "spread" ? 7 : 1;
      for (let i = 0; i < count; i++) {
        const offset = i - (count - 1) / 2;
        const to = end.clone();
        if (overhead) to.x += offset * 0.51;
        else to.y += offset * 0.17;
        if (action === "hover") to.set(end.x + 2.55 * dir, 2.75, 0);
        if (category === "guns") {
          from.set(-dir * 2.5, 1.55, 1.65);
          if (!i)
            animate(id, from, start, 165, (g, t) => {
              g.rotation.y = dir > 0 ? Math.PI : 0;
              g.position.x = from.x - dir * 0.2 * Math.sin(t * Math.PI);
              g.scale.setScalar(0.72);
            });
          beam(from, to, start, 115);
          continue;
        }
        if (action === "shot" || action === "shock") beam(from, to, start, 135);
        animate(id, from, start, at - start, (g, t) => {
          g.position.lerpVectors(from, to, t);
          if (action === "drive") g.rotation.y = dir < 0 ? Math.PI : 0;
          if (category === "food" || category === "bombs")
            g.position.y += Math.sin(t * Math.PI);
          if (count > 1) g.scale.setScalar(0.48);
        });
      }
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
        g.scale.setScalar(1.12 * (1 - Math.max(0, t - 0.68) * 3));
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
  function impact({ tool, target, hero, dir }: Shot, now: number) {
    const id = tool.id;
    const p = target.clone();
    p.z += 0.55;
    const attack = attacks.get(id);
    if (attack) {
      const { action, category } = attack;
      const floor = p.clone().setY(0.026).setZ(0);
      const explosive = category === "bombs" || action === "blast";
      if (explosive || !hero)
        coop.strike(target, explosive ? 1 + Math.abs(tool.push) * 0.13 : 0.45);
      if (explosive || action === "burn") {
        mark("scorch", floor, 1 + Math.abs(tool.push) * 0.14);
        light.position.copy(p);
        light.intensity = 14;
        animate("flame", p, now, 420, (g, t) =>
          g.scale.setScalar((1 - t) * (explosive ? 2.2 : 0.84)),
        );
      }
      if (action === "drive") {
        mark("tread", floor, 1.4);
        animate(id, p, now, 420, (g, t) => {
          g.position.set(p.x + dir * t * 6, 0.62, 1.2);
          g.rotation.y = dir < 0 ? Math.PI : 0;
        });
      }
      if (action === "slip") mark("puddle", floor, 1.3);
      if (action === "splash")
        mark(id === "tomato" ? "slice" : "whiteSplash", floor, 1);
      if (action === "hover" && hero) {
        animate(id, p, now, tool.interval, (g, t) =>
          g.position.set(
            heroX + 2.55 * dir,
            heroY + 2.75 + Math.sin(t * 9) * 0.1,
            0,
          ),
        );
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
      const particle =
        action === "burn" || category === "fire"
          ? "flame"
          : action === "freeze" || category === "cold"
            ? "shard"
            : action === "splash" || action === "rain"
              ? id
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
        [
          "glam",
          "cuffs",
          "spa",
          "pole",
          "closet",
          "nails",
          "mic",
          "heels",
          "muscle",
        ].includes(id)
      ) {
        animate(id, p, now, 1600, (g, t) => {
          g.position.set(
            heroX +
              (["mic", "muscle", "pole", "nails"].includes(id) ? 0.68 : 0),
            heroY +
              (id === "glam"
                ? 2.45
                : ["heels", "spa"].includes(id)
                  ? 0.22
                  : 1.1),
            0.8,
          );
          g.scale.setScalar(
            (id === "spa" || id === "closet" ? 1.55 : 0.83) *
              Math.min(1, 5 * (1 - t)),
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
  function update(now: number, motion: Motion, selected?: Item) {
    const { x, height } = motion;
    heroX = x;
    heroY = height;
    const hero = new T.Vector3(x, height, 0);
    const { aim, spring, storm, dancing, icy } = controls;
    light.intensity *= Math.exp(-Math.max(0, now - previousTime) * 0.016);
    previousTime = now;
    for (const shot of controls.shots) launch(shot);
    for (const hit of controls.hits) impact(hit, now);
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
    const trampoline = show("pad", "spring", spring ?? hero, !!spring);
    if (trampoline) trampoline.scale.y = 1 - controls.compression * 0.72;
    const funnel = show("wind", "storm", storm ?? hero, !!storm);
    if (funnel) {
      funnel.rotation.y = now * 0.009;
      coop.strike(funnel.position, 0.99);
    }
    const globe = show("party", "disco", new T.Vector3(0, 3.73, 0.64), dancing);
    if (globe) {
      globe.rotation.y = now * 0.003;
      light.position.set(0, 3, 1);
      light.color.setHSL((now * 0.00048) % 1, 1, 0.5);
      light.intensity = 24;
    }
    const ice = show("freeze", "crystal", hero, icy);
    if (ice)
      ice.scale.setScalar(lastIce ? Math.min(1, ice.scale.x + 0.12) : 0.7);
    if (lastIce && !icy)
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
      const t = Math.max(0, (now - entry.start) / entry.life);
      if (t >= 1) {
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
