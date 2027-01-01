import { Vector3, Mesh, MeshBasicMaterial, type Group } from "three";
import type { WinterCombo, WinterState } from "./winter.js";
type Animate = (
  name: string,
  p: Vector3,
  start: number,
  life: number,
  step: (g: Group, t: number) => void,
) => unknown;
type Show = (
  key: string,
  id: string,
  p: Vector3,
  visible: boolean,
) => Group | undefined;
export function winterFx(animate: Animate, show: Show) {
  function launch(
    id: string,
    end: Vector3,
    dir: number,
    start: number,
    life: number,
  ) {
    const base = end.clone().setY(0.55);
    if (id === "mandarin") {
      // Each fruit reaches the target at the end of its own free fall.
      for (let i = 0; i < 12; i++) {
        const dx = i === 0 ? 0 : Math.sin(i * 2.41) * (i < 5 ? 0.54 : 1.39);
        const z = end.z + 0.14 * Math.cos(i * 2.3);
        const landing = i < 5 ? Math.max(0.35, end.y + 0.55) : 0.23;
        animate(id, end, start + i * 54, life + 690, (g, t) => {
          const ms = t * (life + 690),
            k = Math.min(1, ms / life);
          const bounce = Math.max(0, (ms - life) / 690);
          const arc = Math.abs(Math.sin(bounce * 2 * Math.PI)) * (1 - bounce);
          g.position.set(
            end.x + dx + (dx < 0 ? -1 : 1) * bounce * 0.86,
            Math.max(
              0.16,
              landing + 4.4 * (1 - k * k) + arc * 0.89 - bounce * bounce * 3,
            ),
            z + 0.31 * bounce,
          );
          g.rotation.set(t * 6, i, t * 7);
          g.scale.setScalar((i ? 0.85 : 1.25) * Math.min(1, 5 * (1 - t)));
        });
      }
      return;
    }
    if (id === "fireGoat") {
      const duration = life + 520;
      animate(id, end, start, duration, (g, t) => {
        const ms = t * duration,
          run = Math.min(1, ms / life),
          recoil = Math.max(0, (ms - life) / 520);
        const phase = run * 18;
        const jump = Math.max(0, (run - 0.66) / 0.34);
        const reach = Math.max(0.69, Math.min(2.76, end.y - 0.44));
        g.position.set(
          end.x - dir * (0.91 + 3.54 * (1 - run ** 1.62) + recoil * 1.48),
          0.686 +
            0.083 * Math.abs(Math.sin(phase)) +
            (reach - 0.686) * jump * (1 - recoil) +
            0.34 * Math.sin(Math.PI * recoil),
          end.z + 0.07,
        );
        g.scale.setScalar(Math.min(1, 5 * (1 - t)));
        g.rotation.order = "YXZ";
        g.rotation.y = dir < 0 ? Math.PI : 0;
        g.rotation.z =
          -0.45 * jump + 0.83 * Math.sin(Math.PI * recoil) + recoil * 0.37;
        for (const part of g.children) {
          const { front, side, length } = part.userData;
          if (length) {
            const a =
              Math.sin(phase + front * 0.82) * side * 0.73 * (1 - jump) +
              front * jump * 0.4;
            part.rotation.z = a;
            part.position.x = front * 0.326 + Math.sin(a) * length;
            part.position.y = -0.088 - Math.cos(a) * length;
          }
          if (part.name === "mane")
            part.scale.y =
              0.45 + 0.17 * Math.sin(phase * 2 + part.position.x * 9);
        }
      });
      for (let i = 0; i < 18; i++) {
        const u = i / 18;
        animate("coal", end, start + u * life, 440, (g, t) => {
          g.position.set(
            end.x - dir * (1.56 + 3.54 * (1 - u ** 1.62) + t * 0.68),
            0.72 + 0.26 * Math.cos(i * 4) + 0.83 * t,
            end.z + Math.sin(i) * 0.18,
          );
          g.scale.setScalar(1 - t);
          g.rotation.z = dir * 0.77;
        });
      }
      return;
    }
    if (id === "cork") {
      const size = 1.58;
      const bottle = end.clone().add(new Vector3(-1.55 * dir, -0.6, 0.12));
      bottle.y = Math.max(0.91, bottle.y);
      const vector = end.clone().sub(bottle).normalize();
      const mouth = bottle.clone().addScaledVector(vector, 0.73 * size);
      animate(id, bottle, start, life + 275, (g, t) => {
        g.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), vector);
        g.position
          .copy(bottle)
          .addScaledVector(vector, -0.19 * Math.sin(Math.PI * t));
        g.scale.setScalar(size * Math.min(1, (1 - t) * 3));
      });
      animate("stopper", mouth, start, life, (g, t) => {
        g.position.lerpVectors(mouth, end, t);
        g.position.y += 0.66 * t * (1 - t);
        g.rotation.z = -dir * (1.2 + t * 5);
      });
      for (let i = 0; i < 14; i++)
        animate("foamPearl", mouth, start + i * 10, 410, (g, t) => {
          g.position.lerpVectors(mouth, end, t);
          g.position.y += Math.sin(i * 7) * t * 0.32 + 0.3 * t - 0.45 * t * t;
          g.scale.setScalar(1 - t * t);
        });
      return;
    }
    if (id === "salute") {
      animate(id, base, start, life + 1100, (g, t) => {
        g.position.y = 0.52 - 0.07 * Math.abs(Math.sin(t * 10));
        g.scale.setScalar(Math.min(1, 6 * (1 - t)));
      });
      for (let i = -1; i < 2; i++)
        animate("sparkGold", base, start + (i + 1) * 442, life, (g, t) => {
          g.position.set(
            base.x + i * (0.35 + 1.02 * t),
            0.85 + t * 1.38,
            base.z,
          );
          g.scale.set(1, 2, 1);
        });
      return;
    }
    animate(id, end, start, life, (g, t) => {
      const rest = 1 - t;
      switch (id) {
        case "snowRoll": {
          const size = 0.37 + t * 0.84;
          g.position.set(end.x - dir * 4 * rest, 0.75 * size, end.z);
          g.scale.setScalar(size);
          g.rotation.z = -dir * Math.log(size / 0.37) * 6.35;
          break;
        }
        case "skyRocket":
          g.position.y = -0.95 + (end.y + 1.75) * t * t;
          g.rotation.z = 0.12 * Math.sin(t * 12);
          break;
        case "shuba":
          g.position.x = end.x - dir * 3 * rest;
          g.position.y = end.y + 4.8 * t * rest;
          g.rotation.z = -dir * t * 1.28;
          break;
        case "snowfall":
          g.position.y = end.y + 2 * rest;
          g.rotation.z = t * 3;
          break;
        default:
          g.position.y = 1.07 + 3.5 * (1 - t * t);
          g.rotation.z = dir * rest * 0.45;
      }
    });
  }
  function burst(p: Vector3, now: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const angle = (2 * Math.PI * i) / n,
        speed = i % 2 ? 1.13 : 1.76;
      animate(
        i % 3 ? color : "sparkGold",
        p,
        now,
        740 + (i % 4) * 70,
        (g, t) => {
          const radius = speed * (1 - (1 - t) ** 3);
          g.position.set(
            p.x + Math.sin(angle) * radius,
            p.y + Math.cos(angle) * radius - 0.81 * t * t,
            p.z + 0.42 * Math.sin(i * 3) * t,
          );
          g.rotation.z = -angle;
          g.scale.setScalar(
            Math.min(1.35, 3 * (1 - t)) * (0.92 + 0.2 * Math.sin(i + t * 32)),
          );
        },
      );
    }
  }
  function impact(
    id: string,
    p: Vector3,
    now: number,
    combo: WinterCombo,
    spray: (id: string, p: Vector3, now: number, n: number, r?: number) => void,
  ) {
    if (combo === "finale" || combo === "charge")
      burst(p, now, 21, combo === "charge" ? "sparkBlue" : "sparkGold");
    if (combo === "shatter" || combo === "avalanche")
      spray("powder", p, now, 23, 1.65);
    if (combo === "rinse") spray("beet", p, now, 16);
    if (combo === "caramel") {
      burst(p, now, 21, "sparkGold");
      spray("segment", p, now, 15, 1.56);
    }
    if (combo === "sorbet") {
      spray("shard", p, now, 13);
      spray("segment", p, now, 9);
    }
    if (combo === "steam" || combo === "quench")
      for (let i = 0; i < 9; i++)
        animate("steamCloud", p, now + i * 34, 790, (g, t) => {
          g.position.y = p.y + t * 1.9;
          g.position.x = p.x + Math.sin(i * 7) * t;
          g.scale.setScalar(Math.sin(Math.PI * t));
        });
    switch (id) {
      case "mandarin":
        spray("segment", p, now, 12);
        spray("peel", p, now, 6);
        break;
      case "fireGoat":
        spray("coal", p, now, 21, 1.42);
        break;
      case "skyRocket":
        burst(p.clone().setY(Math.min(2.53, p.y + 0.8)), now, 28, "sparkPink");
        break;
      case "salute":
        for (let i = -1; i <= 1; i++)
          burst(
            new Vector3(p.x + i * 1.37, 2.23, p.z),
            now + 442 * (i + 1),
            19,
            i === 0 ? "sparkBlue" : "sparkPink",
          );
        break;
      case "fir":
        spray("firTip", p, now, 11);
        spray("bauble", p, now, 8);
        break;
      case "snowfall":
        for (let i = 0; i < 38; i++)
          animate("powder", p, now + 32 * i, 2700 + (i % 5) * 350, (g, t) => {
            g.position.set(
              3.2 * Math.sin(i * 2.4) + 0.35 * Math.sin(t * 8 + i),
              4.4 * (1 - t),
              1.42 * Math.cos(i * 1.3),
            );
            g.scale.setScalar(0.29 + 0.31 * (i % 3));
            g.rotation.x = t * 5;
          });
        break;
      case "snowRoll":
      case "snowman":
        spray("powder", p, now, 14);
        break;
      case "shuba":
        spray("beet", p, now, 14);
        spray("foamPearl", p, now, 8);
        break;
      case "cork":
        spray("foamPearl", p, now, 18);
        break;
    }
  }
  let fading = false;
  function update(w: WinterState, hero: Vector3, now: number) {
    function follow(
      id: string,
      end: number,
      x: number,
      y: number,
      z: number,
      size: number,
    ) {
      const g = show(id, id, new Vector3(hero.x + x, hero.y + y, z), now < end);
      if (g) g.scale.setScalar(size * Math.min(1, (end - now) / 400));
      return g;
    }
    const strand = follow("fairyLights", w.lightsUntil, 0, 1.08, 0.14, 1);
    if (strand) {
      strand.rotation.y = 0.22 * Math.sin(now * 0.002);
      let index = 0;
      for (const bulb of strand.children) {
        if (bulb.name !== "bulb") continue;
        const hue = (now * 0.00036 + index++ * 0.146) % 1;
        if (bulb instanceof Mesh && bulb.material instanceof MeshBasicMaterial)
          bulb.material.color.setHSL(
            hue,
            1,
            0.58 + 0.17 * Math.sin(hue * 12.56),
          );
      }
    }
    const arc = follow("wireArc", w.flashUntil, 0, 1.1, 1.23, 1);
    if (arc) {
      arc.scale.set(1, 1, 1);
      arc.rotation.z = 0.13 * Math.sin(now * 0.09);
    }
    const sticks = follow("sparklers", w.sparkUntil, 0, 0.95, 0.85, 1);
    if (sticks) {
      sticks.rotation.z = Math.sin(now * 0.006) * 0.055;
      for (const ray of sticks.children) {
        if (ray.name !== "spark") continue;
        const { side, i } = ray.userData;
        const t = (now / (270 + i * 9) + i * 0.618 + side * 0.17) % 1;
        const angle = (i * Math.PI) / 8 + Math.sin(i + now * 0.004) * 0.21;
        const r = 0.08 + t * (i % 2 ? 0.58 : 0.44);
        ray.position.set(
          side * 1.09 + r * Math.sin(angle),
          0.53 + r * Math.cos(angle) - 0.33 * t * t,
          0.12 * t,
        );
        ray.rotation.z = -angle;
        ray.scale.y = 0.18 * (1 - t);
      }
    }
    const tree = follow(
      "fir",
      w.tree,
      hero.x > 1 ? -1.28 : 1.28,
      1.17,
      0,
      1.08,
    );
    const chain = follow("garland", w.tree, 0, 0.97, 0.15, 1);
    if (chain) chain.rotation.y = now * 0.002;
    if (tree) tree.rotation.z = Math.sin(now * 0.007) * 0.13;
    const shell = follow("snowman", w.shell, 0, 0.85, 0.69, 0.85);
    if (shell) shell.rotation.z = 0.05 * Math.sin(now * 0.025);
    const salad = follow("shuba", w.salad, 0, 1.94, 0.42, 0.57);
    if (salad) salad.rotation.z = 0.18 * Math.sin(now * 0.008);
    const active = now < Math.max(w.wet, w.snow, w.citrus, w.embers);
    if (!active && !fading) return;
    fading = active;
    for (let i = 0; i < 6; i++) {
      const peel = show(
        "peel" + i,
        "peel",
        new Vector3((i - 2.5) * 0.57, 0.068, 0.4 + 0.47 * Math.sin(i * 4)),
        now < w.citrus,
      );
      if (peel) {
        peel.rotation.y = i * 2.4;
        peel.scale.setScalar(1.52 * Math.min(1, (w.citrus - now) / 400));
      }
      const ember = show(
        "coal" + i,
        "coal",
        new Vector3(
          hero.x + 0.64 * Math.cos(i * 5.2),
          hero.y + 0.42 + ((now * 0.0015 + i * 0.22) % 1.1),
          0.77,
        ),
        now < w.embers,
      );
      if (ember) ember.scale.setScalar(0.7 + 0.4 * Math.sin(i + now * 0.015));
      const drop = show(
        "fizz" + i,
        "foamPearl",
        new Vector3(
          hero.x + Math.sin(i * 5) * 0.52,
          hero.y + 0.54 + ((now * 0.001 + i * 0.26) % 1.3),
          0.91,
        ),
        now < w.wet,
      );
      if (drop) drop.scale.setScalar(0.65 + 0.42 * Math.sin(i + now * 0.01));
      const drift = show(
        "drift" + i,
        "drift",
        new Vector3(i - 2.5, 0.03, 0.45 * Math.sin(i)),
        now < w.snow,
      );
      if (drift)
        drift.scale.set(1.76, 1.4 * Math.min(1, (w.snow - now) / 900), 1.9);
    }
  }
  return { launch, impact, update };
}
