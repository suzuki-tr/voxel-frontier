// Only sources are persisted. Rebuild their bounded downhill paths after edits.
export function flow(cells: Uint8Array, sources: Set<number>, width: number) {
  const layer = width * width;
  const result = new Map<number, number>();
  const remaining = new Map<number, number>();
  const queue = [...sources].sort((a, b) => a - b);
  for (const i of queue) remaining.set(i, cells[i] === 130 ? 5 : 3);
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n],
      depth = remaining.get(i)!;
    const kind = result.get(i) ?? (cells[i] === 130 ? 220 : 221);
    const fill = (k: number, left: number) => {
      if (
        cells[k] ||
        cells[k - layer] === 125 ||
        cells[k - layer] === 126 ||
        (cells[k - layer] >= 29 && cells[k - layer] <= 36)
      )
        return;
      if (
        result.has(k) &&
        (kind !== result.get(k) || remaining.get(k)! >= left)
      )
        return;
      result.set(k, kind);
      remaining.set(k, left);
      queue.push(k);
    };
    if (i >= 2 * layer && !cells[i - layer]) {
      fill(i - layer, depth);
      continue;
    }
    if (!depth) continue;
    const x = i % width,
      z = Math.floor(i / width) % width;
    if (x > 0) fill(i - 1, depth - 1);
    if (x < width - 1) fill(i + 1, depth - 1);
    if (z > 0) fill(i - width, depth - 1);
    if (z < width - 1) fill(i + width, depth - 1);
  }
  return result;
}
