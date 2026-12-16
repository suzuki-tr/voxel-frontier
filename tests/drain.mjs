import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") + "/src/flow.ts",
  );
  const rows = await page.evaluate(async () => {
    const l = 96 * 96,
      s = 18 * l + 40 * 96 + 40;
    async function run(id, hole) {
      const w = new Worker("/src/island.worker.ts", { type: "module" });
      const at = new Map();
      const edits = [[s, id], ...[1, -1, 96, -96, -l].map((d) => [s + d, 3])];
      await new Promise((done, fail) => {
        w.onmessage = ({ data }) => {
          if (data.cells) done(true);
          for (const [i, b] of data.patch || []) at.set(i, b);
        };
        w.onerror = (e) => fail(Error(e.message));
        w.postMessage({ seed: 1, width: 96, flat: true, chunks: [], edits });
      });
      const edit = (b) => w.postMessage({ chunks: [], edits: [[s + hole, b]] });
      edit(0);
      await new Promise((r) => setTimeout(r, 850));
      const entered = at.get(s + hole) === 220,
        spread = at.get(s - 2 * l + 2) === 220;
      edit(3);
      await new Promise((r) => setTimeout(r, 350));
      const stopped = at.get(s - 2 * l + 2) === 0;
      w.terminate();
      return { id, hole, entered, spread, stopped };
    }
    return Promise.all(
      [8, 130].flatMap((id) => [1, -l].map((d) => run(id, d))),
    );
  });
  const restored = await page.evaluate(async () => {
    const load = (edits) =>
      new Promise((resolve, reject) => {
        const w = new Worker("/src/island.worker.ts", { type: "module" });
        w.onerror = (e) => reject(Error(e.message));
        w.onmessage = ({ data }) => {
          if (data.cells) {
            w.terminate();
            resolve(data.cells);
          }
        };
        w.postMessage({ seed: 1, width: 192, chunks: [], edits });
      });
    const layer = 192 * 192;
    const cells = await load([]);
    const bed = cells.findIndex((b, i) => b === 5 && cells[i + layer] === 8);
    const bank = cells.findIndex(
      (b, i) =>
        b === 5 &&
        i % 192 > 0 &&
        cells[i - 1] === 8 &&
        cells[i - 1 - layer] === 5,
    );
    if (bed < 0 || bank < 0) throw Error("Missing natural bank or bed");
    return [(await load([[bed, 0]]))[bed], (await load([[bank, 0]]))[bank]];
  });
  assert.deepEqual(restored, [220, 220]);
  console.table(rows);
  assert(rows.every((r) => r.entered && r.spread && r.stopped));
} finally {
  await browser.close();
}
