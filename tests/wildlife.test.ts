import test from "node:test";
import assert from "node:assert/strict";
import { routes } from "../apps/web/src/wildlife.ts";
test("animals patrol level habitat and follow terrain changes", () => {
  const w = 96,
    top = new Uint8Array(w * w).fill(1),
    height = new Uint8Array(w * w).fill(15);
  assert.deepEqual(
    new Set(routes(top, height, w).map((r) => r.kind)),
    new Set([0, 2]),
  );
  top.fill(8, 0, 48 * w);
  height.fill(8, 0, 48 * w);
  const paths = routes(top, height, w);
  assert.deepEqual(new Set(paths.map((r) => r.kind)), new Set([0, 1, 2, 3]));
  assert.deepEqual(paths, routes(top, height, w));
  for (const r of paths)
    for (let j = 0; j <= r.length; j++) {
      const i = Math.floor(r.x) + Math.floor(r.z) * w + j * (r.dx + r.dz * w);
      assert.equal(top[i], r.kind % 2 ? 8 : 1);
      assert.equal(height[i] + 1, r.y);
    }
  top.fill(3);
  assert.equal(routes(top, height, w).length, 0);
});
