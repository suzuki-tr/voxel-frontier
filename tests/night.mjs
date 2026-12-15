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
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") +
      "/?island=flat" +
      crypto.randomUUID().slice(0, 8),
  );
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  await p.getByLabel("設定", { exact: true }).tap();
  await p.locator("select").last().selectOption("night");
  await p.getByLabel("閉じる").tap();
  await p.getByLabel("ブロック一覧").tap();
  await p.getByText("照明", { exact: true }).tap();
  assert.equal(await p.locator(".grid button").count(), 3);
  await p.getByText("琥珀ランプ").tap();
  await p.touchscreen.tap(422, 195);
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "/tmp/night.png" });
  await p.reload();
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  assert.equal(await p.evaluate(() => localStorage.skyMode), "night");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "/tmp/vertical.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
