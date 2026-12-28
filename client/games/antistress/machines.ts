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
  function update(run: MachineRun | undefined, now: number, dirty: boolean) {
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
      hero.material = mud ? stained : material;
      hero.material.clippingPlanes = [cut];
    }
    const t = (now - run.start) / (run.end - run.start);
    const smooth = (a: number, b: number) => T.MathUtils.smoothstep(t, a, b);
    const enter = smooth(0, 0.13),
      exit = mud ? 0 : smooth(0.77, 1),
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
    const depth = mix ? 0.01 + 1.48 * loss : 1.22;
    liquid.scale.y = depth;
    liquid.position.y = -1.08 + depth / 2;
    liquid.rotation.z = Math.sin(45 * t) * 0.055 * loss;
    const spin = 95 * t * t;
    if (mix) {
      vessel.getObjectByName("blade0")!.rotation.y = spin;
      vessel.getObjectByName("blade1")!.rotation.y = spin + Math.PI / 2;
      hero.rotateY(spin * (1 - exit));
    }
    hero.scale.setScalar(1 - (mix ? 0.32 : 0.14) * scale);
    hero.position.y = 0.48 * scale - loss * (mix ? 2.5 : 3.3);
    if (mud) {
      hero.position.y = scale * (-0.035 + 0.045 * Math.sin(t * 14));
      if (run.flinch) {
        const phase = T.MathUtils.clamp((now - run.flinch.at) / 460, 0, 1);
        const recoil = Math.sin(phase * Math.PI * 2) * (1 - phase) ** 2;
        hero.rotation.z = -run.flinch.dir * 0.29 * recoil;
        hero.position.y -= 0.17 * Math.abs(recoil);
        liquid.rotation.z = run.flinch.dir * 0.12 * recoil;
      }
      for (const side of ["L", "R"])
        hero.skeleton.getBoneByName("Leg" + side)!.rotation.x = -1.15 * scale;
    }
    cut.constant = -scale * (mix ? 0.63 : 1.36);
    hero.visible = loss < 1;
    particles.count = mix ? 180 : 56;
    for (let i = 0; i < particles.count; i++) {
      const phase = (i * 0.75487766 + t * (mix ? 5 : 2)) % 1;
      const a = i * 2.4 + (mix ? spin : 3 * t);
      const radius = (mix ? 0.85 : 1.45) * Math.sqrt(((i * 37) % 101) / 101);
      const height = mix
        ? depth * (0.45 + 0.55 * Math.sin(i)) + 0.95 * Math.sin(phase * Math.PI)
        : depth + phase * phase * 0.68;
      dot.position.set(
        radius * Math.cos(a),
        -1.08 + height,
        0.74 * Math.sin(a),
      );
      dot.scale.setScalar(
        (mix ? 0.018 : mud ? 0.064 : 0.036) *
          (1 + (i % 4) * 0.45) *
          Math.sin(Math.PI * phase) *
          (mix ? smooth(0.17, 0.37) * (1 - exit) : 1),
      );
      dot.updateMatrix();
      particles.setMatrixAt(i, dot.matrix);
      particles.setColorAt(
        i,
        color.setHex(
          mix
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
      stained.dispose();
      particles.dispose();
      particles.geometry.dispose();
      particles.material.dispose();
    },
  };
}
