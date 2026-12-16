import { schema, type Query } from "../../packages/application/social.ts";
import { widthFor } from "../../packages/protocol/layout.ts";
import { serve } from "@hono/node-server";
import { DatabaseSync } from "node:sqlite";
import { WebSocketServer } from "ws";
import app from "../../apps/api/src/index.ts";
import { roomId, type Edit } from "../../packages/protocol/index.ts";
import {
  join,
  leave,
  receive,
  type Peer,
} from "../../packages/application/room.ts";
const db = new DatabaseSync(process.env.WORLD_DB ?? "worlds.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS edits(room TEXT,i INTEGER,b INTEGER,PRIMARY KEY(room,i))",
);
schema.forEach((sql) => db.exec(sql));
db.exec("DELETE FROM guests");
const save = db.prepare("INSERT OR REPLACE INTO edits VALUES(?,?,?)");
const all = db.prepare("SELECT i,b FROM edits WHERE room=?");
const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 8787 });
const rooms = new Map<string, Set<Peer>>();
new WebSocketServer({
  server: server as import("node:http").Server,
  maxPayload: 1024,
}).on("connection", (ws, req) => {
  const room = roomId(req.url!);
  if (!room) return ws.close(1008);
  const community = {
    room,
    run: ([sql, ...params]: Query) => db.prepare(sql).all(...params),
  };
  const peers = rooms.get(room) ?? new Set<Peer>();
  rooms.set(room, peers);
  const store = {
    current: (i: number) =>
      db.prepare("SELECT b FROM edits WHERE room=? AND i=?").get(room, i)?.b as
        number | undefined,
    save: ([i, b]: Edit) => save.run(room, i, b),
    all: () => all.all(room).map((r) => [Number(r.i), Number(r.b)] as Edit),
  };
  const peer: Peer = {
    player: { id: crypto.randomUUID() },
    update: (p) => (peer.player = p),
    send: (b) => ws.send(b),
  };
  ws.on("error", () => ws.terminate());
  if (!join(peer, [...peers], store)) return ws.close(1008);
  peers.add(peer);
  ws.on("message", (data, binary) => {
    if (binary && Buffer.isBuffer(data))
      receive(peer, [...peers], store, data, widthFor(room), community);
  });
  ws.on("close", () => {
    peers.delete(peer);
    leave(peer.player.id, [...peers], community);
    if (!peers.size) rooms.delete(room);
  });
});
