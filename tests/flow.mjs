import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") + "/src/flow.ts",
  );
  const result = await p.evaluate(async () => {
    const w = new Worker("/src/island.worker.ts", { type: "module" });
    const l = 96 * 96,
      s = 20 * l + 40 * 96 + 40;
    const patches = [];
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const start = new Promise((resolve, reject) => {
      w.onerror = (e) => reject(Error(e.message));
      w.onmessage = ({ data }) => {
        if (data.cells) resolve(true);
        if (data.patch) patches.push(data.patch);
      };
      setTimeout(() => reject(Error("worker timeout")), 5000);
    });
    w.postMessage({ seed: 1, width: 96, flat: true, chunks: [], edits: [] });
    await start;
    const edit = (i, b) => w.postMessage({ edits: [[i, b]], chunks: [] });
    edit(s, 130);
    const activity = setInterval(() => edit(s + 20, 3), 55);
    await wait(870);
    clearInterval(activity);
    const during = patches.length;
    edit(s, 0);
    await wait(650);
    w.terminate();
    return { during, patches, s, l };
  });
  const { during, patches, s, l } = result;
  assert(during >= 4);
  for (let j = 0; j < 4; j++)
    assert.deepEqual(patches[j], [[s - (j + 1) * l, 220]]);
  const shown = patches
    .slice(0, during)
    .flat()
    .map(([i]) => i)
    .sort();
  assert.deepEqual(
    patches
      .slice(during)
      .flat()
      .map(([i, b]) => {
        assert.equal(b, 0);
        return i;
      })
      .sort(),
    shown,
  );
  console.log("Worker gravity, simultaneous edits and source removal passed");
} finally {
  await browser.close();
}
