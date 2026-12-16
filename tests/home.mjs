import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const base = process.env.BASE_URL || "http://127.0.0.1:5173";
  const url = base + "/?island=flat" + crypto.randomUUID().slice(0, 8);
  const errors = [];
  const make = async () => {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => {
      console.log(e);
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
  const a = await make();
  const pick = async (name) => {
    await tap(a, "ブロック一覧");
    await a.getByPlaceholder("ブロックを検索").fill(name);
    await a.locator(".grid button").first().tap();
  };
  await tap(a, "ブロック一覧");
  await a.getByText("家具", { exact: true }).tap();
  await a.screenshot({ path: "/tmp/catalog.png" });
  await a.getByText("お気に入りを編集").tap();
  await a.getByText("収納箱", { exact: true }).tap();
  await a.getByText("登録を終了").tap();
  await a.getByText("★", { exact: true }).tap();
  assert.equal(await a.locator(".grid button").count(), 1);
  await a.getByText("収納箱", { exact: true }).tap();
  const place = (p) => p.touchscreen.tap(422, 195);
  await place(a);
  await tap(a, "元に戻す");
  await tap(a, "やり直す");
  await a.waitForTimeout(700);
  await a.screenshot({ path: "/tmp/chest.png" });
  await a.locator("footer button").nth(1).tap();
  await place(a);
  await tap(a, "空き枠1");
  await tap(a, "閉じる");
  const b = await make();
  await place(b);
  await tap(b, "岩を取り出す");
  assert.equal(await b.locator("footer b").innerText(), "岩");
  await tap(a, "元に戻す");
  await pick("水源");
  await place(a);
  await a.waitForTimeout(900);
  await a.screenshot({ path: "/tmp/current.png" });
  await tap(a, "元に戻す");
  await pick("白樺の椅子");
  await place(a);
  await a.waitForTimeout(900);
  await a.screenshot({ path: "/tmp/seat.png" });
  assert.deepEqual(errors, []);
  console.log("Home checks passed");
} finally {
  await browser.close();
}
