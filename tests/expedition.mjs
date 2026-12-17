import { encode } from "@msgpack/msgpack";
import WebSocket from "ws";
import { once } from "node:events";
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
      "/?island=wild1" +
      crypto.randomUUID().slice(0, 8),
  );
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  await p.getByLabel("設定", { exact: true }).tap();
  await p.getByLabel("描画距離").selectOption("5");
  await p.locator("select").last().selectOption("day");
  await p.getByLabel("閉じる").tap();
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/expedition.png" });
  const url = new URL(p.url());
  const s = new WebSocket(
    "ws://" + url.host + "/ws/" + url.searchParams.get("island"),
  );
  await once(s, "message");
  for (let y = 16; y <= 21; y++)
    s.send(encode([96 + 115 * 192 + 192 * 192 * y, 8]));
  await p.getByLabel("下降").waitFor({ timeout: 12000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: "/tmp/swim.png" });
  await p.keyboard.down("ShiftLeft");
  await p.waitForTimeout(1300);
  await p.keyboard.up("ShiftLeft");
  assert.ok(
    await p
      .locator("canvas:not(.atlas)")
      .evaluate((c) => c.style.filter.includes("brightness")),
  );
  s.close();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
