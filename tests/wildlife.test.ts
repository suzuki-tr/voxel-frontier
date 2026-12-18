import test from "node:test";
import assert from "node:assert/strict";
import { routes } from "../apps/web/src/wildlife.ts";
test("animals patrol level habitat and follow terrain changes", () => {
  const w = 96,
    top = new Uint8Array(w * w).fill(1),
    height = new Uint8Array(w * w).fill(15);
  assert.deepEqual(
    new Set(routes(top, height, w).map((r) => r.kind)),
    new Set([0, 2, 4, 5]),
  );
  top.fill(8, 0, 48 * w);
  height.fill(8, 0, 48 * w);
  const paths = routes(top, height, w);
  assert.deepEqual(
    new Set(paths.map((r) => r.kind)),
    new Set([0, 1, 2, 3, 4, 5]),
  );
  assert.deepEqual(paths, routes(top, height, w));
  for (const r of paths)
    for (let j = 0; j <= r.length; j++) {
      const i = Math.floor(r.x) + Math.floor(r.z) * w + j * (r.dx + r.dz * w);
      assert.equal(top[i], [1, 3].includes(r.kind) ? 8 : 1);
      assert.equal(height[i] + 1, r.y);
    }
  top.fill(3);
  assert.equal(routes(top, height, w).length, 0);
});
test("specialists only occupy nearby forest, snow or deep water", () => {
  const w = 96,
    top = new Uint8Array(w * w).fill(1),
    height = new Uint8Array(w * w).fill(15),
    deep = new Uint8Array(w * w);
  top.fill(8, 0, 24 * w);
  top.fill(10, 24 * w, 48 * w);
  top[70 * w + 45] = 6;
  const paths = routes(top, height, w, deep);
  assert(!paths.some((r) => r.kind === 8));
  deep.fill(1, 0, 12 * w);
  const all = routes(top, height, w, deep);
  assert.equal(new Set(all.map((a) => a.kind)).size, 9);
  for (const a of all) {
    if (a.kind === 6)
      assert(Math.abs(a.x - 45.5) <= 4 && Math.abs(a.z - 70.5) <= 4);
    if (a.kind === 7) assert(a.z >= 24 && a.z < 48);
    if (a.kind === 8) assert(a.z < 12);
  }
});
