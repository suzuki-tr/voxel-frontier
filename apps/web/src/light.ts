// Each byte stores the source hue and the remaining Manhattan distance.
export const radius = 9;
export const emitters = [
  [1, 0.54, 0.14],
  [0.28, 0.78, 1],
  [1, 0.26, 0.5],
];
export function illuminate(
  cells: Uint8Array,
  sources: Set<number>,
  width = 96,
) {
  const layer = width * width;
  const field = new Uint8Array(cells.length);
  const queue: number[] = [];
  for (const i of sources) {
    field[i] = ((cells[i] - 117) << 4) | radius;
    queue.push(i);
  }
  for (let j = 0; j < queue.length; j++) {
    const i = queue[j],
      level = field[i] & 15;
    if (level <= 1) continue;
    for (const d of [1, -1, width, -width, layer, -layer]) {
      if (
        (d === 1 && i % width === width - 1) ||
        (d === -1 && i % width === 0) ||
        (d === width && i % layer >= layer - width) ||
        (d === -width && i % layer < width)
      )
        continue;
      const k = i + d,
        b = cells[k];
      if (k < 0 || k >= cells.length || (field[k] & 15) >= level - 1) continue;
      if (b !== 0 && b !== 8 && (b < 21 || b > 52 || (b >= 29 && b <= 32)))
        continue;
      field[k] = field[i] - 1;
      queue.push(k);
    }
  }
  return field;
}
let dawn = 0;
export function wake() {
  dawn = Date.now() - 12000;
}
export function phase(mode: string, time: number) {
  const angle =
    mode === "day"
      ? 1.35
      : mode === "night"
        ? 4.55
        : mode === "sunset"
          ? 3.09
          : (((time - dawn) % 720000) / 720000) * 2 * Math.PI;
  const height = Math.sin(angle);
  return {
    angle,
    height,
    day: Math.min(1, Math.max(0, (height + 0.25) * 1.65)),
    dusk: Math.max(0, 1 - Math.abs(height) * 3.3),
  };
}
