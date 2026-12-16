import { chromium } from "playwright-core";
import { encode, decode } from "@msgpack/msgpack";
import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
const room = "flat" + crypto.randomUUID().slice(0, 8);
const base = process.env.BASE_URL || "http://127.0.0.1:5173";
const socket = new WebSocket(base.replace("http", "ws") + "/ws/" + room);
await once(socket, "message");
for (let x = 47; x <= 49; x++)
  for (let z = 60; z <= 68; z++)
    for (let y = 14; y <= 16; y++)
      socket.send(encode([x + 96 * z + 9216 * y, z < 67 ? 3 : y < 16 ? 8 : 0]));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const poses = [];
  p.on("websocket", (w) =>
    w.on("framesent", ({ payload }) => {
      const a = decode(payload);
      if (Array.isArray(a) && a.length === 4) poses.push(a);
    }),
  );
  await p.goto(base + "/?island=" + room);
  const tap = (name) => p.getByLabel(name, { exact: true }).tap();
  await p.getByLabel("下降").waitFor();
  await tap("設定");
  await p.getByLabel("移動コントローラ").selectOption("pad");
  await tap("閉じる");
  await tap("ブロック一覧");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    const box = await p.locator(".toolbox").boundingBox();
    assert.equal(box.width, width);
    assert.equal(box.height, height);
    await p.screenshot({ path: "/tmp/gear" + width + ".png" });
  }
  await p.locator(".belt button").nth(4).tap();
  await p.locator(".grid button").first().tap();
  assert.equal(
    await p.locator("footer button.active").getAttribute("aria-label"),
    "草地",
  );
  await p.reload();
  await p.getByLabel("下降").waitFor();
  const pad = await p.locator(".dpad").boundingBox();
  const jump = await p.getByLabel("ジャンプ", { exact: true }).boundingBox();
  const session = await p.context().newCDPSession(p);
  const press = (points) =>
    session.send("Input.dispatchTouchEvent", {
      type: points.length ? "touchStart" : "touchEnd",
      touchPoints: points,
    });
  const up = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 1 };
  await p.waitForTimeout(2000);
  poses.length = 0;
  await press([up]);
  await p.waitForTimeout(3500);
  await press([]);
  console.log(
    "swim",
    poses.map((a) => a[1]),
  );
  assert(poses.some((a) => a[1] > 17));
  assert(poses.at(-1)[1] < 15);
  assert.equal(
    poses.filter((a, i) => a[1] > 16 && !(poses[i - 1]?.[1] > 16)).length,
    1,
  );
  await p.waitForTimeout(350);
  await press([{ x: pad.x + pad.width / 2, y: pad.y + 14, id: 0 }, up]);
  await p.waitForTimeout(850);
  await press([]);
  await p.waitForTimeout(750);
  console.log("shore", poses.slice(-5));
  assert(poses.at(-1)[2] < 67 && poses.at(-1)[1] >= 17);
} finally {
  socket.close();
  await browser.close();
}
