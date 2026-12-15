import { illuminate, radius } from "./light";
const lamps = new Set<number>();
import wasm from "./terrain.generated";
type Engine = {
  memory: WebAssembly.Memory;
  generate: (seed: number) => number;
  mesh: (p: number, c: number) => number;
  free_mesh: (p: number) => void;
};
let engine: Engine, ptr: number;
const ready = WebAssembly.instantiate(
  Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0)),
).then((r) => (engine = r.instance.exports as unknown as Engine));
self.onmessage = async ({ data }) => {
  await ready;
  if (data.seed !== undefined) ptr = engine.generate(data.seed);
  const cells = new Uint8Array(engine.memory.buffer, ptr, 96 * 96 * 48);
  if (data.flat) {
    cells.fill(0);
    cells.fill(3, 0, 13 * 9216);
    cells.fill(2, 13 * 9216, 15 * 9216);
    cells.fill(1, 15 * 9216, 16 * 9216);
  }
  const chunks = new Set<number>(data.chunks);
  for (const [i, b] of data.edits) {
    cells[i] = b;
    const removed = lamps.delete(i);
    if (b >= 117) lamps.add(i);
    if (data.seed === undefined && (removed || lamps.size)) {
      const x = i % 96,
        z = Math.floor(i / 96) % 96;
      for (const u of [x - radius, x, x + radius])
        for (const v of [z - radius, z, z + radius])
          if (u >= 0 && v >= 0 && u < 96 && v < 96)
            chunks.add(Math.floor(u / 16) + 6 * Math.floor(v / 16));
    }
  }
  const field = lamps.size ? illuminate(cells, lamps) : null;
  if (data.seed !== undefined) self.postMessage({ cells });
  for (const chunk of chunks) {
    const p = engine.mesh(ptr, chunk);
    const view = new Uint32Array(engine.memory.buffer, p);
    const faces = view.slice(1, view[0] + 1);
    engine.free_mesh(p);
    const light = new Uint8Array(faces.length);
    if (field) {
      const offsets = [1, -1, 9216, -9216, 96, -96];
      faces.forEach((face, j) => {
        const i = face & 0xfffff,
          f = (face >> 20) & 7;
        if (face >>> 24 >= 117) light[j] = field[i];
        else if (!(
          (f === 0 && i % 96 === 95) ||
          (f === 1 && i % 96 === 0) ||
          (f === 4 && i % 9216 >= 9120) ||
          (f === 5 && i % 9216 < 96)
        ))
          light[j] = field[i + offsets[f]] || field[i];
      });
    }
    self.postMessage(
      { chunk, faces, light },
      { transfer: [faces.buffer, light.buffer] },
    );
  }
};
