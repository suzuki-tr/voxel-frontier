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
  for (const [i, b] of data.edits) cells[i] = b;
  if (data.seed !== undefined) self.postMessage({ cells });
  for (const chunk of data.chunks) {
    const p = engine.mesh(ptr, chunk);
    const view = new Uint32Array(engine.memory.buffer, p);
    const faces = view.slice(1, view[0] + 1);
    engine.free_mesh(p);
    self.postMessage({ chunk, faces }, { transfer: [faces.buffer] });
  }
};
