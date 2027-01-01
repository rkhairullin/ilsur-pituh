import { operate } from "./appliances.js";
import * as T from "three";
import type { MachineRun } from "./gestures.js";
import type { models } from "./models.js";

export function machines(
  scene: T.Scene,
  hero: T.SkinnedMesh,
  library: ReturnType<typeof models>,
) {
  const root = new T.Group();
  scene.add(root);
  const cut = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const material = hero.material as T.Material;
  // Anchor splashes to the original mesh so they follow the animated feathers.
  const stained = material.clone();
  stained.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 featherPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n featherPoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 featherPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    vec3 p=featherPoint;
    float spots=sin(p.x*15.+sin(p.y*19.))*cos(p.y*11.+p.z*9.)+.25*sin(p.z*39.+p.x*31.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.046,.009),smoothstep(.05,.18,spots));
    `,
      );
  };
  const particles = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial(),
    180,
  );
  particles.frustumCulled = false;
  const dot = new T.Object3D(),
    color = new T.Color();
  const mudBase = new T.Color(0x713312);
  const mudPaint = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const stains: Record<string, number> = {
    tomato: 0xbe2317,
    lemon: 0xf7c411,
    berries: 0x942682,
    paintball: 0x24ad73,
  };
  let vessel: T.Group | undefined;
  function clear() {
    stained.clippingPlanes = null;
    if (hero.material === stained) hero.material = material;
    if (!vessel) return;
    root.clear();
    vessel = undefined;
    hero.material = material;
    material.clippingPlanes = null;
    hero.visible = true;
    hero.scale.setScalar(1);
  }
  function update(
    run: MachineRun | undefined,
    now: number,
    dirty: boolean,
    danceWeight = 1,
  ) {
    if (!run) {
      if (vessel) clear();
      hero.material = dirty ? stained : material;
      return;
    }
    const mud = run.id === "mudBath";
    const mix = run.id === "mixer";
    if (vessel?.name !== run.id) {
      clear();
      vessel = library.get(run.id);
      root.add(vessel, particles);
      if (mud) (vessel.getObjectByName("liquid") as T.Mesh).material = mudPaint;
      hero.material = mud ? stained : material;
      hero.material.clippingPlanes = [cut];
    }
    const reaction = run.reaction,
      kind = reaction?.kind;
    const elapsed = reaction
      ? (now - reaction.at) /
        (kind === "dance" ? 4500 : reaction.end - reaction.at)
      : 0;
    const phase =
      kind === "dance" ? elapsed % 1 : T.MathUtils.clamp(elapsed, 0, 1);
    const pulse = Math.sin(Math.PI * phase);
    const wave = Math.sin(phase * Math.PI * 8) * pulse;
    const still = kind === "pause" || kind === "freeze" || kind === "bind";
    const duration = mix ? 4000 : run.end - run.start;
    const t = (now - run.start) / duration;
    const smooth = (a: number, b: number) => T.MathUtils.smoothstep(t, a, b);
    const enter = smooth(0, 0.13),
      exit =
        mud || run.heldMixer
          ? 0
          : T.MathUtils.smoothstep(1 - (run.end - now) / duration, 0.77, 1),
      loss = mud ? 0 : smooth(0.18, 0.65) - exit;
    const scale = enter * (1 - exit);
    root.position.copy(hero.position);
    root.position.y = 1.5 * scale;
    root.scale.setScalar(scale);
    particles.visible = mix || mud || run.id === "acidBath";
    root.rotation.y = 0;
    if (!particles.visible) {
      cut.constant = 10;
      hero.visible = true;
      operate(vessel, root, hero, cut, t, scale, smooth);
      return;
    }
    root.position.z += 0.29 * scale;
    const liquid = vessel.getObjectByName("liquid")!;
    const flow =
      still && reaction ? (reaction.at - run.start) / (run.end - run.start) : t;
    const depth = mix
      ? 0.01 + 1.48 * loss
      : 1.22 +
        (kind === "fill" || kind === "grow" || kind === "surge"
          ? pulse * 0.28
          : 0);
    liquid.scale.y = depth;
    liquid.position.y = -1.08 + depth / 2;
    liquid.rotation.z = Math.sin(45 * t) * 0.055 * loss;
    const spin =
      95 *
      ((run.heldMixer || run.mixerRelease !== undefined) && t >= 0.5
        ? t - 0.25
        : t * t);
    if (mix) {
      vessel.getObjectByName("blade0")!.rotation.y = spin;
      vessel.getObjectByName("blade1")!.rotation.y = spin + Math.PI / 2;
      // Extra turns during a hold must not unwind when the character returns.
      const turns =
        run.mixerRelease !== undefined && exit > 0
          ? 95 * (1 - (run.end - now) / duration) ** 2
          : spin;
      hero.rotateY(turns * (1 - exit));
    }
    hero.scale.setScalar(1 - (mix ? 0.32 : 0.14) * scale);
    hero.position.y = 0.48 * scale - loss * (mix ? 2.5 : 3.3);
    if (mud) {
      hero.position.y = scale * (-0.035 + 0.045 * Math.sin(flow * 14));
      hero.material = kind === "rinse" ? material : stained;
      hero.material.clippingPlanes = [cut];
      mudPaint.color.setHex(0x713312);
      if (kind === "dance")
        mudPaint.color
          .setHSL((phase * 4) % 1, 0.8, 0.48)
          .lerp(mudBase, 1 - danceWeight);
      if (kind === "hearts") mudPaint.color.setHex(0xe64d88);
      if (kind === "stain") mudPaint.color.setHex(stains[reaction!.id]!);
      if (kind === "rinse") mudPaint.color.setHex(0x70cbda);
      if (kind === "freeze") mudPaint.color.setHex(0x9cecff);
      if (kind === "boil") mudPaint.color.setHex(0xbd400e);
      if (kind === "spark") {
        hero.rotation.z = 0.15 * Math.sin(phase * 164);
        if (Math.sin(phase * 75) > 0) mudPaint.color.setHex(0x27d9ff);
      }
      if (kind === "dunk") hero.position.y -= pulse * 1.65;
      if (kind === "jump")
        hero.position.y +=
          Math.abs(Math.sin(phase * Math.PI * 3)) * (1 - phase) * 1.8;
      if (kind === "lift") hero.position.y += pulse * 1.45;
      if (kind === "bob") {
        const rise =
          Math.abs(Math.sin(phase * Math.PI * 3)) * 1.1 * (1 - phase);
        root.position.y += rise;
        hero.position.y += rise;
      }
      if (kind === "whirl")
        hero.rotation.y += Math.PI * 6 * T.MathUtils.smoothstep(phase, 0, 1);
      if (kind === "dance" || kind === "dizzy")
        hero.rotation.z = 0.24 * wave * (kind === "dance" ? danceWeight : 1);
      if (kind === "grow") hero.scale.multiplyScalar(1 + pulse * 0.52);
      if (kind === "shrink") {
        hero.scale.multiplyScalar(1 - pulse * 0.56);
        hero.position.y += pulse * 0.63;
      }
      if (run.flinch) {
        const phase = T.MathUtils.clamp((now - run.flinch.at) / 460, 0, 1);
        const recoil = Math.sin(phase * Math.PI * 2) * (1 - phase) ** 2;
        hero.rotation.z += -run.flinch.dir * 0.29 * recoil;
        hero.position.y -= 0.17 * Math.abs(recoil);
        liquid.rotation.z = run.flinch.dir * 0.12 * recoil;
      }
      if (kind === "surge" || kind === "whirl")
        liquid.rotation.z += 0.26 * wave;
      for (const side of ["L", "R"])
        hero.skeleton.getBoneByName("Leg" + side)!.rotation.x = -1.15 * scale;
    }
    cut.constant = mud
      ? 0.14 * scale - root.position.y
      : -scale * (mix ? 0.63 : 1.36);
    hero.visible = loss < 1;
    const foam = kind === "foam",
      hot = kind === "boil";
    particles.visible = kind !== "freeze";
    particles.count = mix || foam || hot ? 180 : 56;
    for (let i = 0; i < particles.count; i++) {
      const phase =
        (i * 0.75487766 +
          (kind === "pause" ? flow : t) * (mix ? 5 : hot ? 6 : 2)) %
        1;
      const a =
        i * 2.4 +
        (mix
          ? spin
          : kind === "whirl"
            ? phase * 24
            : 3 * (kind === "pause" ? flow : t));
      const radius = (mix ? 0.85 : 1.45) * Math.sqrt(((i * 37) % 101) / 101);
      const height = mix
        ? depth * (0.45 + 0.55 * Math.sin(i)) + 0.95 * Math.sin(phase * Math.PI)
        : depth + phase * phase * (foam ? 0.24 : hot ? 1.25 : 0.68);
      dot.position.set(
        radius * Math.cos(a),
        -1.08 + height,
        0.74 * Math.sin(a),
      );
      dot.scale.setScalar(
        (mix ? 0.018 : foam ? 0.12 : mud ? 0.064 : 0.036) *
          (1 + (i % 4) * 0.45) *
          Math.sin(Math.PI * phase) *
          (mix ? smooth(0.17, 0.37) * (1 - exit) : 1),
      );
      dot.updateMatrix();
      particles.setMatrixAt(i, dot.matrix);
      particles.setColorAt(
        i,
        color.setHex(
          foam
            ? 0xfff9e5
            : hot
              ? i % 2
                ? 0xff8d13
                : 0xffce52
              : mix
                ? [0x87051f, 0xff2944, 0xff9d64, 0xbd0029][i % 4]!
                : mud
                  ? i % 3
                    ? 0x944619
                    : 0xe8974a
                  : i % 3
                    ? 0xbaff29
                    : 0xf5ffac,
        ),
      );
    }
    particles.instanceMatrix.needsUpdate = true;
    particles.instanceColor!.needsUpdate = true;
  }
  return {
    update,
    clear,
    dispose() {
      clear();
      mudPaint.dispose();
      stained.dispose();
      particles.dispose();
      particles.geometry.dispose();
      particles.material.dispose();
    },
  };
}
