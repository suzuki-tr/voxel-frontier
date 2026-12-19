import test from "node:test";
import assert from "node:assert/strict";
import {
  bed,
  tree,
  climate,
  irrigated,
  seed,
  stage,
  variety,
} from "../apps/web/src/farm.ts";
import { validEdit, slotAddress } from "../packages/protocol/building.ts";
test("tools and plants have distinct storage rules", () => {
  for (const id of [222, 236]) {
    assert(!validEdit(12000, id, 96));
    assert(validEdit(slotAddress(12000, 0), id, 96));
  }
  for (let k = 0; k < 4; k++) {
    const id = 224 + 3 * k;
    assert(seed(id));
    assert.equal(variety(id + 2), k);
    assert.equal(stage(id + 2), 2);
    assert(validEdit(12000, id + 2, 96));
  }
  assert(bed(144) && bed(216) && !bed(145));
});
test("trees need soil, vertical clearance, and empty canopy", () => {
  const w = 16,
    l = w * w,
    i = l * 12 + 130,
    cells = new Uint8Array(l * 48);
  cells[i] = 134;
  assert.deepEqual(tree(cells, i, w), []);
  cells[i - l] = 1;
  assert.equal(tree(cells, i, w).length, 21);
  cells[i + 3 * l + 1] = 3;
  assert.deepEqual(tree(cells, i, w), []);
  cells[i + 3 * l + 1] = 0;
  cells[i + 4 * l] = 3;
  assert.deepEqual(tree(cells, i, w), []);
});
test("irrigation respects edges and snow follows cold terrain", () => {
  const cells = new Uint8Array(256);
  cells[63] = 8;
  assert(!irrigated(cells, 64, 16));
  assert(irrigated(cells, 59, 16));
  assert.equal(climate("auto", 180000, true), "snow");
  assert.equal(climate("auto", 180000, false), "rain");
});
