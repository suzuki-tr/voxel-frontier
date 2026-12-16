import test from "node:test";
import assert from "node:assert/strict";
import { landscape, daylight } from "../apps/web/src/music.ts";
test("sky cycle and overrides", () => {
  assert.deepEqual(
    [0, 180000, 360000, 540000, 720000].map((t) => daylight("auto", t)),
    ["朝", "昼", "夕方", "夜", "朝"],
  );
  assert.deepEqual(
    ["day", "sunset", "night"].map((mode) => daylight(mode, 0)),
    ["昼", "夕方", "夜"],
  );
});
test("terrain beneath player, caves and expedition boundaries", () => {
  const w = 192,
    layer = w * w,
    cells = new Uint8Array(layer * 48);
  const fill = (h: number, b: number) =>
    cells.fill(b, h * layer, (h + 1) * layer);
  const here = () => landscape(cells, w, 96, 16, 115);
  fill(15, 1);
  assert.equal(here(), "草原");
  assert.equal(landscape(cells, w, 40, 16, 115), "森");
  assert.equal(landscape(cells, w, 150, 16, 115), "砂漠");
  fill(15, 10);
  assert.equal(here(), "雪山");
  fill(15, 8);
  assert.equal(here(), "水辺");
  fill(15, 1);
  fill(20, 3);
  fill(21, 3);
  fill(23, 1);
  assert.equal(here(), "洞窟");
});
