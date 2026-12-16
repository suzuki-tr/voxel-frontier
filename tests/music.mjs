import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const original = AudioContext.prototype.createOscillator;
    window.notes = 0;
    AudioContext.prototype.createOscillator = function () {
      window.notes++;
      return original.call(this);
    };
  });
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") +
      "/?island=flat" +
      crypto.randomUUID().slice(0, 8),
  );
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  assert.equal(await p.evaluate(() => window.notes), 0);
  await p.getByLabel("設定").tap();
  await p.getByLabel("空の時間帯").selectOption("night");
  await p.getByText(/草原.*夜/).waitFor();
  await p.waitForFunction(() => window.notes > 0);
  await p.getByLabel("BGM 音量").fill("55");
  await p.getByLabel("BGM", { exact: true }).tap();
  const count = await p.evaluate(() => window.notes);
  await p.waitForTimeout(1300);
  assert.equal(await p.evaluate(() => window.notes), count);
  await p.reload();
  await p.getByLabel("設定").tap();
  assert.equal(await p.getByLabel("BGM", { exact: true }).isChecked(), false);
  await p.getByLabel("BGM", { exact: true }).tap();
  assert.equal(await p.getByLabel("BGM 音量").inputValue(), "55");
  const ranges = await p.evaluate(async () => {
    const { score } = await import("/src/music.ts");
    const result = [];
    for (const area of ["草原", "森", "水辺", "砂漠", "雪山", "洞窟"])
      for (const sky of ["朝", "昼", "夕方", "夜"]) {
        const ctx = new OfflineAudioContext(1, 16000 * 126, 16000);
        const { out, step } = score(ctx);
        out.connect(ctx.destination);
        let t = 0,
          bar = 0,
          i = 0;
        while (t < 125) {
          const { beat, end } = step(area, sky, bar, i, t);
          t += beat;
          if (end) {
            i = 0;
            bar++;
          } else i++;
        }
        const a = (await ctx.startRendering()).getChannelData(0);
        let peak = 0,
          sum = 0;
        for (const x of a) {
          peak = Math.max(peak, Math.abs(x));
          sum += x * x;
        }
        result.push([peak, Math.sqrt(sum / a.length)]);
      }
    return result;
  });
  console.log(
    "Peak",
    Math.max(...ranges.map((r) => r[0])),
    "minimum RMS",
    Math.min(...ranges.map((r) => r[1])),
  );
  assert(ranges.every(([peak, rms]) => peak < 0.95 && rms > 0.01));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
