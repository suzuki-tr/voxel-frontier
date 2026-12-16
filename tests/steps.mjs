import { chromium } from "playwright-core";
import { encode, decode } from "@msgpack/msgpack";
import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
const room = "flat" + crypto.randomUUID().slice(0, 8);
const base = process.env.BASE_URL || "http://127.0.0.1:5173";
const socket = new WebSocket(base.replace("http", "ws") + "/ws/" + room);
await once(socket, "message");
const row = (y, z, b) => {
  for (let x = 46; x <= 51; x++)
    socket.send(encode([x + 96 * z + 9216 * y, b]));
};
row(16, 66, 3);
row(17, 66, 3);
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
  p.on("websocket", (w) => {
    if (w.url().includes("/ws/"))
      w.on("framesent", ({ payload }) => {
        const a = decode(payload);
        if (Array.isArray(a) && a.length === 4) poses.push(a);
      });
  });
  await p.goto(base + "/?island=" + room);
  await p.waitForSelector("footer");
  await p.waitForSelector("aside", { state: "hidden" });
  await p.keyboard.down("w");
  await p.waitForTimeout(1550);
  assert(poses.length && poses.every((a) => a[1] === 16), "two-block wall");
  row(19, 67, 3);
  row(17, 66, 0);
  await p.waitForTimeout(1200);
  assert(
    poses.every((a) => a[1] === 16),
    "ceiling",
  );
  row(19, 67, 0);
  await p.waitForTimeout(1800);
  await p.keyboard.up("w");
  assert(
    poses.some((a) => a[1] > 17) && poses.at(-1)[2] < 66,
    "one-block step",
  );
  console.log("Two-block wall, low ceiling and one-block climb passed");
} finally {
  socket.close();
  await browser.close();
}
