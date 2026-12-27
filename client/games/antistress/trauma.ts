// Marks use 128px textures and are painted once on first use.
export const detailSize: Record<string, number> = {
  ribs: 1.32,
  cracks: 1.05,
  pellets: 0.84,
  burn: 0.85,
  cut: 0.72,
  eye: 0.49,
  ear: 0.41,
  blood: 0.52,
  bone: 0.69,
};
export function paintTrauma(c: CanvasRenderingContext2D, kind: string) {
  function dot(color: string, x: number, y: number, w: number, h = w, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    c.fill();
  }
  function shape(color: string, path: string) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  switch (kind) {
    case "ribs": {
      // Dark negative space keeps the cyan silhouette legible on white feathers.
      dot("#123052dd", 64, 63, 47, 52);
      dot("#091933", 64, 60, 39, 43);
      c.shadowColor = "#3efaff";
      c.shadowBlur = 6;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(64, 0);
        c.scale(side, 1);
        shape("#91faff", "M0 31 Q23 9 41 33 L38 38 Q24 23 0 39Z");
        for (let i = 0; i < 5; i++) {
          const y = 37 + 10 * i,
            w = 36 - Math.abs(1 - i) * 3;
          shape(
            "#edffff",
            `M3 ${y} Q${w + 14} ${y - 8} ${w} ${y + 14} Q${w} ${y + 1} 4 ${y + 6}Z`,
          );
        }
        shape("#b6fcff", "M2 104 Q26 76 32 95 L16 110Z");
        c.restore();
      }
      for (let i = 0; i < 11; i++) dot("#fff", 64, 21 + 8 * i, 6, 3.4);
      c.shadowBlur = 0;
      return true;
    }
    case "cracks":
      shape("#58c5ec88", "M8 55L39 14L86 6L120 47L109 99L72 122L20 98Z");
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(61, 59);
        c.rotate(i * 1.047);
        shape("#165184", "M-4 0L5 -22L0 -30L10 -56L5 -31L10 -22L3 -4Z");
        shape("#fff", "M0 0L8 -22L3 -30L10 -56L6 -29L10 -22L22 -31L9 -18Z");
        c.restore();
      }
      dot("#d2ffff", 62, 58, 7);
      return true;
    case "pellets":
      for (const [x, y] of [
        [29, 39],
        [67, 24],
        [88, 51],
        [50, 61],
        [104, 86],
        [69, 99],
        [22, 83],
      ] as const) {
        dot("#ba362c", x, y, 11, 8, -0.5);
        dot("#ff8e60", x, y + 4, 7, 5);
        dot("#401426", x, y, 7);
        dot("#901028", x - 3, y + 10, 2, 8);
      }
      return true;
    case "burn":
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4,
          x = 64 + Math.cos(a) * 36,
          y = 64 + Math.sin(a) * 34;
        dot("#6f291edd", x, y, 21, 15, a);
        dot("#301d28", x, y, 16, 12, a);
        if (i % 3 === 0) dot("#ff9740", x + 8, y, 6, 2, a);
      }
      dot("#190f19", 62, 62, 37, 34);
      shape(
        "#ff7029",
        "M23 72L53 48L50 65L96 32L64 65L81 66L45 91L60 70L37 77L47 61Z",
      );
      dot("#ffed87", 56, 65, 12, 2, -0.6);
      return true;
    case "cut":
      for (let i = 0; i < 3; i++) {
        dot("#ffb598", 45 + i * 19, 62, 7, 44, 0.63);
        dot("#79132b", 44 + i * 19, 60, 5, 43, 0.63);
        dot("#ec2941", 39 + i * 19, 70, 2, 29, 0.63);
      }
      return true;
    default:
      return false;
  }
}
