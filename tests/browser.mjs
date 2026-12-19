import { chromium } from "playwright-core";
import { decode } from "@msgpack/msgpack";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const url =
  (process.env.BASE_URL || "http://127.0.0.1:5173") +
  "/?island=" +
  (process.env.WIDE ? "wild1" : "flat") +
  crypto.randomUUID().replaceAll("-", "").slice(0, 20);
try {
  const pages = await Promise.all(
    [0, 1].map(() =>
      browser.newPage({
        viewport: { width: 740, height: 375 },
        hasTouch: true,
      }),
    ),
  );
  const errors = [];
  const events = [[], []];
  for (const [i, p] of pages.entries()) {
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    p.on("websocket", (ws) => {
      if (ws.url().includes("/ws/"))
        ws.on("framereceived", (f) => events[i].push(decode(f.payload)));
    });
    await p.goto(url);
    await p.waitForSelector("footer");
    await p.waitForSelector("aside", { state: "hidden", timeout: 15000 });
  }
  const [a, b] = pages;
  await a.getByText("2/8").waitFor();
  await a.touchscreen.tap(370, 188);
  await b.waitForTimeout(1200);
  const first = events[1].find((e) => e.type === "edit");
  assert.equal(first?.edit[1], 1);
  await b.reload();
  await b.waitForSelector("footer");
  await b.waitForSelector("aside", { state: "hidden" });
  assert.deepEqual(events[1].filter((e) => e.type === "hello").at(-1).edits, [
    first.edit,
  ]);
  const touch = await a.context().newCDPSession(a);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 370, y: 188 }],
  });
  await a.waitForTimeout(440);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await b.waitForTimeout(1100);
  assert.deepEqual(events[1].filter((e) => e.type === "edit")[1].edit, [
    first.edit[0],
    0,
  ]);
  await a.getByLabel("飛行").tap();
  await a.getByLabel("飛行").evaluate((el) => {
    if (!el.classList.contains("active")) throw Error("flight");
  });
  const start = events[1].length;
  const pad = await a.locator(".stick").boundingBox();
  await a.mouse.move(pad.x + pad.width / 2, pad.y + 10);
  await a.mouse.down();
  await a.waitForTimeout(1100);
  await a.mouse.up();
  assert.ok(
    events[1]
      .slice(start)
      .some(
        (e) =>
          e.type === "player" &&
          e.player.pos?.[2] < (process.env.WIDE ? 115.4 : 67.4),
      ),
  );
  await a.getByLabel("ブロック一覧").tap();
  assert.equal(await a.locator(".grid button").count(), 213);
  await a.getByPlaceholder("ブロックを検索").fill("水晶");
  await a.getByText("水晶", { exact: true }).tap();
  await a.locator("footer b").waitFor();
  assert.equal(await a.locator("footer b").innerText(), "水晶");
  await a.reload();
  await a.locator("footer b").waitFor();
  assert.equal(await a.locator("footer b").innerText(), "水晶");
  await a.getByText("招待").tap();
  await a.locator("section input").waitFor();
  assert.equal(await a.locator("section input").inputValue(), url);
  assert.deepEqual(errors, []);
  console.log(
    "Two clients joined, placed, reloaded, removed and invited successfully.",
  );
} finally {
  await browser.close();
}
