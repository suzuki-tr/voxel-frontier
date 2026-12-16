import { flow } from "./flow";
const sources = new Set<number>();
let streams = new Map<number, number>();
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
  if (data.edits.length && (streams.size || sources.size)) {
    const next = flow(cells, sources, width);
    const patch: number[][] = [];
    for (const [i, b] of next) cells[i] = b;
    for (const i of new Set([...streams.keys(), ...next.keys()])) {
      if (streams.get(i) === next.get(i)) continue;
      patch.push([i, cells[i]]);
      for (const j of [i, i - 1, i + 1, i - width, i + width])
        if (j >= 0 && j < cells.length)
          chunks.add(
            Math.floor((j % width) / 16) +
              (Math.floor((Math.floor(j / width) % width) / 16) * width) / 16,
          );
    }
    streams = next;
    if (data.seed === undefined) self.postMessage({ patch });
  }
  if (data.edits.length)
    field = lamps.size ? illuminate(cells, lamps, width) : null;
  const lighting = field;
  if (data.seed !== undefined) self.postMessage({ cells });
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
};
