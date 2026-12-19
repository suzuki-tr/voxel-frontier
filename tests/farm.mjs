import { chromium } from "playwright-core";
import { WebSocket } from "ws";
import { once } from "node:events";
import { encode, decode } from "@msgpack/msgpack";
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
  p.setDefaultTimeout(12000);
  const errors = [],
    edits = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on("websocket", (w) => {
    if (w.url().includes("/ws/"))
      w.on("framereceived", ({ payload }) => {
        const e = decode(payload);
        if (e.type === "edit") {
          edits.push(e.edit);
          console.log(e.edit);
        }
      });
  });
  const tap = (name) => p.getByLabel(name, { exact: true }).tap();
  const pick = async (name) => {
    await tap("ブロック一覧");
    await p.getByPlaceholder("ブロックを検索").fill(name);
    await p.locator(".grid button").first().tap();
  };
  const use = () => p.touchscreen.tap(422, 195);
  const base = process.env.BASE_URL || "http://127.0.0.1:5173",
    room = "flat" + crypto.randomUUID().slice(0, 8);
  const socket = new WebSocket(base.replace("http", "ws") + "/ws/" + room);
  await once(socket, "message");
  const sapling = 16 * 9216 + 60 * 96 + 39;
  socket.send(encode([sapling, 134]));
  await once(socket, "message");
  socket.close();
  await p.goto(base + "/?island=" + room);
  await p.locator("footer").waitFor();
  await p.waitForSelector("aside", { state: "hidden" });
  await tap("設定");
  await p.getByLabel("天候").selectOption("rain");
  await p.getByLabel("空の時間帯").selectOption("day");
  await tap("閉じる");
  await pick("クワ");
  await use();
  await p.getByText(/耕地にしました/).waitFor();
  await pick("トマトの種");
  await use();
  await p.getByText(/を植えました/).waitFor();
  await p.waitForTimeout(22000);
  await p.screenshot({ path: "/tmp/tomato.png" });
  assert(edits.some((e) => e[1] === 235));
  await use();
  await p.getByText(/トマトを収穫/).waitFor();
  await tap("ブロック一覧");
  await p.getByText("農業", { exact: true }).tap();
  await p.screenshot({ path: "/tmp/farm.png" });
  await p.getByText("トマト ×1").waitFor();
  await p.getByText("餌かご", { exact: true }).tap();
  await p.keyboard.down("w");
  await p.waitForTimeout(680);
  await p.keyboard.up("w");
  await use();
  await p.getByText(/あげました/).waitFor();
  await p.getByLabel("地図を開く").tap();
  await p.getByText("復帰地点に戻る").tap();
  await p.waitForTimeout(800);
  await pick("樫のベッド");
  await use();
  await p.waitForTimeout(450);
  await tap("設定");
  await p.getByLabel("天候").selectOption("snow");
  await p.getByLabel("空の時間帯").selectOption("night");
  await tap("閉じる");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/snowbed.png" });
  await use();
  await p.getByText(/おはようございます/).waitFor();
  assert(edits.some(([i, b]) => i === sapling && b === 4));
  assert(edits.some(([i, b]) => i === sapling + 4 * 9216 && b === 6));
  assert.deepEqual(errors, []);
  console.log("Farm, tree, feeding and sleep OK");
} finally {
  await browser.close();
}
