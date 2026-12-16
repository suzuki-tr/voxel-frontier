import test from "node:test";
import assert from "node:assert/strict";
import { flow } from "../apps/web/src/flow.ts";
import { validEdit, slotAddress } from "../packages/protocol/building.ts";
test("flows fall, spread within range and respect walls", () => {
  const cells = new Uint8Array(15 * 15 * 48),
    i = 225 + 112;
  cells[i + 225] = 130;
  cells[i - 1] = 3;
  const sources = new Set([i + 225]);
  const water = flow(cells, sources, 15);
  assert.equal(water.get(i + 5), 220);
  for (const k of [i + 6, i - 1, i + 226]) assert(!water.has(k));
  cells[i + 225] = 131;
  const lava = flow(cells, sources, 15);
  assert.equal(lava.get(i + 3), 221);
  assert(!lava.has(i + 4));
  sources.clear();
  assert.equal(flow(cells, sources, 15).size, 0);
});
test("chest addresses are bounded and transient blocks cannot be saved", () => {
  const last = slotAddress(96 * 96 * 48 - 1, 8);
  assert(validEdit(last, 219, 96));
  assert(!validEdit(last + 1, 219, 96));
  assert(!validEdit(last, 220, 96));
});
test("water descends ledges in order, then runs another five cells", () => {
  const w = 21,
    l = w * w,
    cells = new Uint8Array(l * 48),
    s = 3 * l + 10 * w + 6;
  cells[s] = 130;
  cells[s - l] = 3;
  const waves: number[][] = [];
  const flowMap = flow(cells, new Set([s]), w, waves);
  assert(!flowMap.has(s));
  assert(waves[0].includes(s + 1));
  assert(waves[1].includes(s + 1 - l));
  assert(waves[2].includes(s + 1 - 2 * l));
  assert(waves[7].includes(s + 6 - 2 * l));
  assert(!flowMap.has(s + 7 - 2 * l));
  assert(!flowMap.has(s + 2));
  assert(!flowMap.has(s + l));
  assert.equal(waves.flat().length, flowMap.size);
  cells[s + 1] = 3;
  assert(!flow(cells, new Set([s]), w).has(s + 1));
});
