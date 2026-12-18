export type Cell = { x: number; y: number; tile: number };
const shapes = [
  "....####",
  "#..###",
  ".#.###",
  "..####",
  ".####.",
  "####",
  "##..##",
];
export function shape(id: number) {
  const size = id === 0 ? 4 : id === 5 ? 2 : 3;
  let tile = id * 4;
  const cells: Cell[] = [];
  Array.from(shapes[id]!).forEach((v, i) => {
    if (v === "#")
      cells.push({ x: i % size, y: Math.floor(i / size), tile: tile++ });
  });
  return { size, cells };
}
const empty = () => Array<number>(10).fill(-1);
export class Game {
  board = Array.from({ length: 20 }, empty);
  bag: number[] = [];
  draw() {
    if (!this.bag.length) this.bag = shapes.map((_, i) => i);
    return this.bag.splice(Math.floor(Math.random() * this.bag.length), 1)[0]!;
  }
  next = this.draw();
  cells: Cell[] = [];
  x = 0;
  y = 0;
  size = 0;
  lines = 0;
  score = 0;
  over = false;
  get level() {
    return 1 + Math.floor(this.lines / 10);
  }
  constructor() {
    this.spawn();
  }
  spawn() {
    const { size, cells } = shape(this.next);
    this.next = this.draw();
    this.size = size;
    this.cells = cells;
    this.x = Math.floor((10 - size) / 2);
    this.y = size === 4 ? -1 : 0;
    this.over = !this.fits(this.x, this.y);
  }
  fits(x: number, y: number, cells = this.cells) {
    return cells.every(
      (c) =>
        x + c.x >= 0 &&
        x + c.x < 10 &&
        (y + c.y < 0 || this.board[y + c.y]?.[x + c.x] === -1),
    );
  }
  move(dx: number, dy: number) {
    if (this.over || !this.fits(this.x + dx, this.y + dy)) return false;
    this.x += dx;
    this.y += dy;
    return true;
  }
  rotate() {
    if (this.over || this.size === 2) return;
    const turned = this.cells.map((c) => ({
      ...c,
      x: this.size - 1 - c.y,
      y: c.x,
    }));
    for (const dy of [0, -1, -2])
      for (const dx of [0, -1, 1, -2, 2]) {
        if (this.fits(this.x + dx, this.y + dy, turned)) {
          this.cells = turned;
          this.x += dx;
          this.y += dy;
          return;
        }
      }
  }
  landing() {
    let y = this.y;
    while (this.fits(this.x, y + 1)) y++;
    return y;
  }
  lock() {
    if (this.over || this.cells.some((c) => c.y + this.y < 0)) {
      this.over = true;
      return;
    }
    for (const c of this.cells)
      this.board[this.y + c.y]![this.x + c.x] = c.tile;
    this.board = this.board.filter((row) => row.includes(-1));
    const count = 20 - this.board.length;
    this.score += [0, 100, 300, 500, 800][count]! * this.level;
    this.lines += count;
    while (this.board.length < 20) this.board.unshift(empty());
    this.spawn();
  }
}
