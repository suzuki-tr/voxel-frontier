import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const base = process.env.BASE_URL || "http://127.0.0.1:5173";
  const page = async (url) => {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    await p.goto(url);
    await p.locator("footer").waitFor();
    await p.waitForSelector("aside", { state: "hidden" });
    return p;
  };
  const tap = (p, label) => p.getByLabel(label, { exact: true }).tap();
  const a = await page(base);
  await tap(a, "参加者");
  await a.getByLabel("島の名前").fill("波の丘");
  await a.getByText("変更", { exact: true }).tap();
  await a.getByText(/波の丘/).waitFor();
  const b = await page(a.url());
  await b.getByText("見学中").waitFor();
  assert.ok(await b.getByText("置く").isDisabled());
  await tap(b, "参加者");
  await b.getByLabel("ニックネーム").fill("そら");
  await tap(b, "スキン3");
  await b.getByText("保存", { exact: true }).tap();
  await a.getByLabel("そらの権限").selectOption("editor");
  await tap(b, "閉じる");
  await b.getByText("見学中").waitFor({ state: "hidden" });
  await tap(a, "閉じる");
  await tap(b, "チャット");
  await b.getByLabel("メッセージ").fill("一緒に建てよう");
  await b.getByText("送信", { exact: true }).tap();
  await tap(a, "チャット");
  await a.getByText(/一緒に建てよう/).waitFor();
  await tap(a, "閉じる");
  await b.reload();
  await b.locator("footer").waitFor();
  await b.waitForSelector("aside", { state: "hidden" });
  await b.getByText("見学中").waitFor({ state: "hidden" });
  assert.ok(await b.getByText("置く").isEnabled());
  await tap(b, "三人称視点");
  await b.keyboard.down("KeyW");
  await b.waitForTimeout(1200);
  await b.keyboard.up("KeyW");
  await b.screenshot({ path: "/tmp/third.png" });
  await tap(a, "参加者");
  await a.getByLabel("そらの権限").selectOption("viewer");
  await b.getByText("見学中").waitFor();
  assert.deepEqual(errors, []);
  console.log("Social browser checks passed");
} finally {
  await browser.close();
}
