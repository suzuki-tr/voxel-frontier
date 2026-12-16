import { flow, outlets } from "./flow";
const openings = new Set<number>();
const sources = new Set<number>();
const streams = new Map<number, number>();
let timer: ReturnType<typeof setTimeout> | undefined;
function dirty(chunks: Set<number>, i: number) {
  const x = i % width,
    z = Math.floor(i / width) % width;
  for (const dx of [-1, 0, 1]) {
    if (x + dx >= 0 && x + dx < width)
      chunks.add(Math.floor((x + dx) / 16) + (Math.floor(z / 16) * width) / 16);
    if (z + dx >= 0 && z + dx < width)
      chunks.add(Math.floor(x / 16) + (Math.floor((z + dx) / 16) * width) / 16);
  }
}
// Only one pending propagation per worker. Every edit replaces the plan.
let pending: number[][] = [];
function propagate() {
  if (!pending.length || timer !== undefined) return;
  timer = setTimeout(() => {
    const cells = new Uint8Array(engine.memory.buffer, ptr, width * width * 48);
    const chunks = new Set<number>(),
      patch: number[][] = [];
    timer = undefined;
    for (const i of pending.shift() ?? []) {
      if (cells[i]) continue;
      cells[i] = 220;
      streams.set(i, 220);
      patch.push([i, 220]);
      dirty(chunks, i);
    }
    if (patch.length) {
      self.postMessage({ patch });
      draw(chunks);
    }
    propagate();
  }, 115);
}
import { illuminate, radius } from "./light";
const lamps = new Set<number>();
import wasm from "./terrain.generated";
type Engine = {
  memory: WebAssembly.Memory;
  generate: (seed: number, wide: number) => number;
  mesh: (p: number, c: number, w: number) => number;
  free_mesh: (p: number) => void;
};
let width = 96;
let field: Uint8Array | null = null;
let engine: Engine, ptr: number;
const ready = WebAssembly.instantiate(
  Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0)),
).then((r) => (engine = r.instance.exports as unknown as Engine));
self.onmessage = async ({ data }) => {
  await ready;
  if (data.seed !== undefined) {
    width = data.width;
    ptr = engine.generate(data.seed, Number(width === 192));
  }
  const layer = width * width;
  const cells = new Uint8Array(engine.memory.buffer, ptr, layer * 48);
  if (data.flat) {
    cells.fill(0);
    cells.fill(3, 0, 13 * layer);
    cells.fill(2, 13 * layer, 15 * layer);
    cells.fill(1, 15 * layer, 16 * layer);
  }
  const chunks = new Set<number>(data.chunks);
  if (data.edits.length) for (const i of streams.keys()) cells[i] = 0;
  for (const [i, b] of data.edits) {
    if (b === 0) openings.add(i);
    else openings.delete(i);
    if (b === 130 || b === 131) sources.add(i);
    else sources.delete(i);
    cells[i] = b;
    const removed = lamps.delete(i);
    if (b >= 117 && b <= 119) lamps.add(i);
    if (data.seed === undefined && (removed || lamps.size)) {
      const x = i % width,
        z = Math.floor(i / width) % width;
      for (const u of [x - radius, x, x + radius])
        for (const v of [z - radius, z, z + radius])
          if (u >= 0 && v >= 0 && u < width && v < width)
            chunks.add(Math.floor(u / 16) + (width / 16) * Math.floor(v / 16));
    }
  }
  if (data.edits.length) {
    // Preserve the next tick even during a burst of unrelated edits.
    const waves: number[][] = [];
    const next = flow(
      cells,
      outlets(cells, width, openings, sources),
      width,
      data.seed === undefined ? waves : undefined,
      streams,
    );
    const patch: number[][] = [];
    for (const [i, b] of streams) {
      if (next.get(i) === b) {
        cells[i] = b;
        continue;
      }
      streams.delete(i);
      if (!cells[i]) patch.push([i, 0]);
      dirty(chunks, i);
    }
    for (const [i, b] of next) {
      if (streams.has(i) || (data.seed === undefined && b === 220)) continue;
      cells[i] = b;
      streams.set(i, b);
      if (data.seed === undefined) {
        patch.push([i, b]);
        dirty(chunks, i);
      }
    }
    if (patch.length) self.postMessage({ patch });
    pending = waves;
    propagate();
  }
  if (data.edits.length)
    field = lamps.size ? illuminate(cells, lamps, width) : null;
  if (data.seed !== undefined) self.postMessage({ cells });
  draw(chunks);
};
function draw(chunks: Set<number>) {
  const layer = width * width,
    lighting = field;
  for (const chunk of chunks) {
    const p = engine.mesh(ptr, chunk, width);
    const view = new Uint32Array(engine.memory.buffer, p);
    const faces = view.slice(1, view[0] + 1);
    engine.free_mesh(p);
    const light = new Uint8Array(faces.length);
    if (lighting) {
      const offsets = [1, -1, layer, -layer, width, -width];
      faces.forEach((face, j) => {
        const i = face & 0x1fffff,
          f = (face >> 21) & 7;
        if (face >>> 24 >= 117 && face >>> 24 <= 119) light[j] = lighting[i];
        else if (!(
          (f === 0 && i % width === width - 1) ||
          (f === 1 && i % width === 0) ||
          (f === 4 && i % layer >= layer - width) ||
          (f === 5 && i % layer < width)
        ))
          light[j] = lighting[i + offsets[f]] || lighting[i];
      });
    }
    self.postMessage(
      { chunk, faces, light },
      { transfer: [faces.buffer, light.buffer] },
    );
  }
}
