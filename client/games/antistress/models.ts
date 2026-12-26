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
          shape === "round"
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
      const key = [color, lit, alpha].join("/");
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
    switch (id) {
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
