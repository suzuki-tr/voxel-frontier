import { once } from "node:events";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { decode } from "@msgpack/msgpack";
const host = (process.env.BASE_URL || "http://127.0.0.1:5173").replace(
  /^http/,
  "ws",
);
const room = crypto.randomUUID().replaceAll("-", "");
const sockets = [];
try {
  for (let i = 0; i < 9; i++) {
    const socket = new WebSocket(host + "/ws/" + room);
    sockets.push(socket);
    const [bytes] = await once(socket, "message", {
      signal: AbortSignal.timeout(5000),
    });
    const event = decode(bytes);
    assert.equal(event.type, i === 8 ? "full" : "hello");
    if (i < 8) assert.equal(event.players.length, i);
  }
  console.log("Eight joined, ninth refused:", host);
} finally {
  for (const s of sockets) s.close();
}
