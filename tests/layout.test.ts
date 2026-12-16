import assert from "node:assert/strict";
import test from "node:test";
import { visibleChunks, widthFor } from "../packages/protocol/layout.ts";
import { receive } from "../packages/application/room.ts";
import { encode, type Edit } from "../packages/protocol/index.ts";
import wasm from "../apps/web/src/terrain.generated.ts";
test("legacy rooms preserve coordinate system, nearby columns stream first", () => {
  assert.equal(widthFor("flat123456"), 96);
  assert.equal(widthFor("abc987654"), 96);
  assert.equal(widthFor("wild1abcdef"), 192);
  const near = visibleChunks(192, 96, 115, 2);
  assert.equal(near[0], 90);
  assert.ok(near.length < visibleChunks(192, 96, 115, 5).length);
  assert.ok(visibleChunks(192, 191, 191, 5).every((k) => k >= 0 && k < 144));
});
test("large addresses and new ores survive the server boundary only for large rooms", () => {
  const edits: Edit[] = [];
  const peer = { player: { id: "demo" }, update: () => {}, send: () => {} };
  const store = { all: () => edits, save: (e: Edit) => edits.push(e) };
  const i = 192 * 192 * 48 - 1;
  for (const w of [96, 192])
    for (const e of [
      [i, 123],
      [i + 1, 120],
      [i, 220],
      [0, 1],
    ])
      receive(peer, [peer], store, encode(e), w);
  assert.deepEqual(edits, [[i, 123]]);
});
test("WASM packs the last cell and face without truncating either", async () => {
  const { instance } = await WebAssembly.instantiate(
    Uint8Array.from(Buffer.from(wasm, "base64")),
  );
  const { generate, memory, mesh, free_mesh } = instance.exports as any;
  const ptr = generate(42, 1),
    last = 192 * 192 * 48 - 1;
  new Uint8Array(memory.buffer)[ptr + last] = 123;
  const m = mesh(ptr, 143, 192),
    a = new Uint32Array(memory.buffer, m);
  const faces = a.slice(1, a[0] + 1).filter((f) => (f & 0x1fffff) === last);
  assert.deepEqual(
    [...faces].map((f) => (f >> 21) & 7),
    [0, 1, 2, 3, 4, 5],
  );
  assert.ok(faces.every((f) => f >>> 24 === 123));
  free_mesh(m);
});
