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
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.addInitScript(() => (localStorage.skyMode = "day"));
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:5173") +
      "/?island=wild1" +
      crypto.randomUUID().slice(0, 8),
  );
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: "/tmp/fauna.png" });
  const map = () => p.getByLabel("地図を開く").tap();
  await map();
  await p.screenshot({ path: "/tmp/exmap.png" });
  console.log(await p.locator(".expedition").innerText());
  for (const name of [
    "ライオン",
    "ヘビ",
    "ワニ",
    "魚",
    "ゾウ",
    "キリン",
    "パンダ",
    "ペンギン",
    "サメ",
  ])
    await p.locator(".legend").getByText(name).waitFor({ timeout: 4000 });
  await p.locator(".legend").getByText("キリン").tap();
  await p.getByText("キリンの生息地を指定しました").waitFor();
  await p.getByText("目的地を消す").tap();
  await p.locator(".atlas").tap({ position: { x: 35, y: 65 } });
  await p.getByText("目的地を消す").waitFor();
  await p.getByText("ここを復帰地点にする").tap();
  await p.getByText("この場所を保存しました").waitFor({ timeout: 3000 });
  await p.getByLabel("閉じる").tap();
  await p.keyboard.down("w");
  await p.waitForTimeout(1100);
  await p.keyboard.up("w");
  await map();
  await p.getByText("復帰地点に戻る").tap();
  await p.waitForTimeout(500);
  assert.match(await p.locator(".radar").innerText(), /96 16 115/);
  await p.setViewportSize({ width: 390, height: 844 });
  await map();
  await p.screenshot({ path: "/tmp/exportrait.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
