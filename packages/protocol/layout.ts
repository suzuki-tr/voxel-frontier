export function widthFor(room: string) {
  return room.startsWith("wild1") ? 192 : 96;
}
export function visibleChunks(width: number, x: number, z: number, r: number) {
  const side = width / 16,
    cx = Math.floor(x / 16),
    cz = Math.floor(z / 16);
  const result: number[] = [];
  for (let dz = -r; dz <= r; dz++)
    for (let dx = -r; dx <= r; dx++) {
      const u = cx + dx,
        v = cz + dz;
      if (
        u >= 0 &&
        v >= 0 &&
        u < side &&
        v < side &&
        Math.hypot(dx, dz) <= r + 0.5
      )
        result.push(u + v * side);
    }
  const distance = (k: number) =>
    Math.hypot((k % side) - cx, Math.floor(k / side) - cz);
  return result.sort((a, b) => distance(a) - distance(b));
}
