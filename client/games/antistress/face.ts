import { MathUtils, type SkinnedMesh } from "three";

// The portrait uses vertex colours. Keep the rest pose and sample the same
// landmarks every frame so successive expressions never accumulate distortion.
export function face(mesh: SkinnedMesh) {
  const position = mesh.geometry.getAttribute("position"),
    color = mesh.geometry.getAttribute("color");
  function mask(x: number, y: number, w: number, h: number) {
    return 1 - MathUtils.smoothstep((x / w) ** 2 + (y / h) ** 2, 0, 1);
  }
  const points = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (z < 0.96 || y < 1.76 || y > 3.04) continue;
    const side = x < 0 ? -1 : 1;
    const dx = Math.abs(x) - 0.245,
      dy = y - (2.65 - 0.01 * side);
    const lip = y - 2.145 + 0.026 * x;
    const eye = mask(dx, dy, 0.218, 0.139),
      brow = mask(dx, dy - 0.132, 0.26, 0.142);
    const cheek = mask(dx - 0.065, dy + 0.19, 0.21, 0.17);
    const jaw = mask(x, lip + 0.06, 0.41, 0.32),
      corner = mask(dx, lip, 0.22, 0.2);
    const nose = mask(x, y - 2.39, 0.19, 0.245);
    if (!(nose || eye || brow || cheek || jaw || corner)) continue;
    points.push({
      i,
      x,
      y,
      z,
      side,
      nose,
      bruise: mask(dx, dy + 0.04, 0.255, 0.194) * (1 - 0.55 * eye),
      eye,
      dy,
      brow,
      cheek,
      jaw,
      corner,
      lipMotion: 0.044 * Math.tanh(lip / 0.025) - 0.03,
      r: color.getX(i),
      g: color.getY(i),
      b: color.getZ(i),
      iris: mask(dx, dy, 0.094, 0.067),
      seam: mask(x, lip, 0.23, 0.037),
    });
  }
  const vertices = points;
  let neutral = true,
    lastLeft = 0,
    lastRight = 0,
    lastNose = 0;
  return (
    t: number,
    id: string,
    age: number,
    speaking: boolean,
    dancing: boolean,
    dodge: number,
    icy: boolean,
    left = 0,
    right = 0,
    nose = 0,
  ) => {
    const strength = 1 - MathUtils.smoothstep(age, 1.2, 1.95);
    const blush = ["kiss", "love", "dream", "ring", "match"].includes(id)
      ? strength
      : 0;
    const dazed = ["blast", "apocalypse", "bolt", "pan", "storm"].includes(id)
      ? strength
      : 0;
    const happy = dancing ? 1 : blush;
    const fear = Math.abs(dodge);
    const hurt =
      happy || dazed || icy ? 0 : 1 - MathUtils.smoothstep(age, 0.19, 0.57);
    const idle =
      age > 3 && !dancing && !fear ? mask(0, (t % 7) - 5.6, 1, 0.86) : 0;
    const blink =
      1 - MathUtils.smoothstep(Math.abs((t % 2.35) - 1.4), 0, 0.115);
    const wink = dancing
      ? 1 - MathUtils.smoothstep(Math.abs((t % 1.8) - 0.6), 0.06, 0.23)
      : 0;
    const talk = speaking
      ? 0.52 + 0.33 * Math.sin(t * 24) + 0.15 * Math.sin(t * 39)
      : 0;
    const open = icy
      ? 0.52 + 0.48 * Math.sin(t * 55)
      : Math.max(talk, 0.65 * dazed, 0.65 * fear);
    const still = !(happy || dazed || hurt || fear || idle || blink || open);
    if (
      still &&
      neutral &&
      left === lastLeft &&
      right === lastRight &&
      nose === lastNose
    )
      return;
    lastLeft = left;
    lastRight = right;
    lastNose = nose;
    neutral = still;
    for (const p of vertices) {
      const {
        i,
        x,
        y,
        z,
        side,
        eye,
        dy,
        brow,
        cheek,
        jaw,
        corner,
        lipMotion,
        iris,
        seam,
        r,
        g,
        b,
      } = p;
      const damage = side < 0 ? left : right;
      const close = Math.max(
        0.78 * damage,
        blink,
        hurt,
        0.45 * blush,
        0.55 * idle,
        side === 1 ? wink : 0,
      );
      const gaze = side * dazed;
      const stretch = (0.95 * fear + 0.75 * dazed) * (1 - close) - 0.94 * close;
      const grin = 0.107 * happy - 0.073 * hurt;
      const gap = open * jaw;
      position.setXYZ(
        i,
        x +
          0.108 * nose * p.nose +
          corner * side * (happy * 0.052 - hurt * 0.035) +
          iris * gaze * 0.044,
        y +
          -0.052 * nose * p.nose +
          eye * dy * stretch +
          brow *
            (0.067 * fear +
              0.045 * dazed +
              (side < 0 ? 0.076 : -0.023) * idle -
              0.044 * hurt) +
          iris * gaze * 0.023 +
          corner * grin +
          cheek * happy * 0.03 +
          gap * lipMotion,
        z +
          eye * 0.044 * (fear + dazed) +
          cheek * 0.025 * happy +
          damage * p.bruise * 0.055,
      );
      const bruise = Math.max(damage * p.bruise, 0.55 * nose * p.nose);
      const shade = (1 - 0.88 * seam * open) * (1 - 0.92 * bruise);
      color.setXYZ(
        i,
        r * shade + 0.09 * bruise + cheek * blush * 0.32,
        g * shade * (1 - 0.5 * cheek * blush),
        b * shade + 0.145 * bruise + cheek * blush * 0.035,
      );
    }
    position.needsUpdate = color.needsUpdate = true;
  };
}
