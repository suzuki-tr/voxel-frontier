import test from "node:test";
import assert from "node:assert/strict";
import { catalog, parts, labels, palette } from "../apps/web/src/blocks.ts";
test("unique creative inventory and legacy IDs", () => {
  assert.equal(catalog.length, 207);
  assert.equal(new Set(catalog.map((c) => c.name)).size, 207);
  assert.equal(labels[22], "赤花");
  assert.equal(labels.length, palette.length);
});
test("construction footprints", () => {
  const a = new Uint8Array(9216 * 3);
  const i = 9216 + 50;
  assert.equal(parts(27, a, i)[0][4], 0.5);
  assert.equal(
    new Set([23, 24, 25, 26].map((b) => JSON.stringify(parts(b, a, i)))).size,
    4,
  );
  assert.equal(parts(29, a, i)[0][4], 2);
  assert.notDeepEqual(parts(29, a, i), parts(33, a, i));
  a[i + 1] = 28;
  assert.equal(parts(28, a, i).length, 3);
});
