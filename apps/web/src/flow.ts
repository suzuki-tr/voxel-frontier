// Activate only water facing an excavated opening, so untouched lakes stay intact.
// Replaying the saved edits recreates the same outlets without scanning the ocean.
export function outlets(
  cells: Uint8Array,
  width: number,
  openings: Set<number>,
  sources: Set<number>,
) {
  const active = new Set(sources);
  const layer = width * width;
  function add(i: number) {
    if (cells[i] === 8) active.add(i);
  }
  for (const i of openings) {
    const x = i % width,
      z = Math.floor(i / width) % width;
    add(i + layer);
    if (x > 0) add(i - 1);
    if (x < width - 1) add(i + 1);
    if (z > 0) add(i - width);
    if (z < width - 1) add(i + width);
  }
  return active;
}
// Only sources are persisted. Rebuild their bounded downhill paths after edits.
export function flow(
  cells: Uint8Array,
  sources: Set<number>,
  width: number,
  waves?: number[][],
  visible?: Map<number, number>,
) {
  const layer = width * width;
  const result = new Map<number, number>();
  const arrival = new Map<number, number>();
  const remaining = new Map<number, number>();
  const queue = [...sources].sort((a, b) => a - b);
  for (const i of queue) remaining.set(i, cells[i] === 131 ? 3 : 5);
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n],
      depth = remaining.get(i)!;
    const kind = result.get(i) ?? (cells[i] === 131 ? 221 : 220);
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
      if (waves && kind === 220 && !result.has(k) && visible?.get(k) !== kind) {
        const step = (arrival.get(i) ?? 0) + 1;
        arrival.set(k, step);
        (waves[step - 1] ??= []).push(k);
      }
      result.set(k, kind);
      remaining.set(k, left);
      queue.push(k);
    };
    const below = cells[i - layer];
    const support = cells[i - 2 * layer];
    const doorTop =
      support === 125 || support === 126 || (support >= 29 && support <= 36);
    if (i >= 2 * layer && !below && !doorTop) {
      // A waterfall starts a new horizontal run at its foot.
      fill(i - layer, kind === 220 ? 5 : depth);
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
