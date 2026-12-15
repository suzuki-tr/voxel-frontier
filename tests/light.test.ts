import assert from "node:assert/strict";
import test from "node:test";
import { illuminate, phase, radius } from "../apps/web/src/light.ts";
test("light crosses a chunk boundary and glass, respects walls and world edges", () => {
  const cells = new Uint8Array(96 * 96 * 3);
  const i = 9216 + 15;
  cells[i] = 118;
  cells[i + 1] = 37;
  cells[i + 2] = 3;
  const field = illuminate(cells, new Set([i]));
  assert.equal(field[i + 1], 16 + radius - 1);
  assert.equal(field[i + 2], 0);
  assert.equal(field[i - 96], 0);
  assert.equal(illuminate(cells, new Set())[i], 0);
});
test("shared 12 minute cycle and fixed modes", () => {
  assert.deepEqual(phase("auto", 1200), phase("auto", 721200));
  assert.equal(phase("day", 0).day, 1);
  assert.equal(phase("night", 0).day, 0);
  assert.ok(phase("sunset", 0).dusk > 0.8);
});
