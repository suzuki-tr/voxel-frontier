import { schema, type Query } from "../../packages/application/social.ts";
import { widthFor } from "../../packages/protocol/layout.ts";
import type {
  DurableObjectNamespace,
  DurableObjectState,
  WebSocket as Socket,
  WebSocketPair as Pair,
  Response as CFResponse,
  ResponseInit as CFInit,
} from "@cloudflare/workers-types";
import app from "../../apps/api/src/index.ts";
import { roomId, type Edit } from "../../packages/protocol/index.ts";
import {
  join,
  receive,
  leave,
  type Peer,
} from "../../packages/application/room.ts";
declare const WebSocketPair: typeof Pair;
declare const Response: typeof CFResponse;

function peer(s: Socket): Peer {
  return {
    player: s.deserializeAttachment(),
    update: (p) =>
      s.serializeAttachment({
        ...p,
        room: s.deserializeAttachment().room,
        width: s.deserializeAttachment().width,
      }),
    send: (b) => s.send(b as Uint8Array<ArrayBuffer>),
  };
}
export class Island {
  ctx: DurableObjectState;
  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
    schema.forEach((sql) => ctx.storage.sql.exec(sql));
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS edits(i INTEGER PRIMARY KEY,b INTEGER)",
    );
  }
  current = (i: number) =>
    this.ctx.storage.sql.exec("SELECT b FROM edits WHERE i=?", i).toArray()[0]
      ?.b as number | undefined;
  all = () =>
    this.ctx.storage.sql
      .exec("SELECT i,b FROM edits")
      .toArray()
      .map((r) => [Number(r.i), Number(r.b)] as Edit);
  save = ([i, b]: Edit) =>
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO edits VALUES(?,?)", i, b);
  peers() {
    return this.ctx
      .getWebSockets()
      .filter((s) => s.readyState === 1)
      .map(peer);
  }
  fetch(req: Request) {
    const [client, s] = Object.values(new WebSocketPair());
    const others = this.peers();
    this.ctx.acceptWebSocket(s);
    s.serializeAttachment({
      id: crypto.randomUUID(),
      room: roomId(req.url),
      width: widthFor(roomId(req.url) ?? ""),
    });
    if (!join(peer(s), others, this)) s.close(1008, "full");
    return new Response(null, { status: 101, webSocket: client } as CFInit);
  }
  community(s: Socket) {
    return {
      room: s.deserializeAttachment().room ?? "legacy",
      run: ([sql, ...params]: Query) =>
        this.ctx.storage.sql.exec(sql, ...params).toArray(),
    };
  }
  webSocketMessage(s: Socket, data: ArrayBuffer | string) {
    if (typeof data !== "string")
      receive(
        peer(s),
        this.peers(),
        this,
        new Uint8Array(data),
        s.deserializeAttachment().width,
        this.community(s),
      );
  }
  webSocketClose(s: Socket) {
    leave(peer(s).player.id, this.peers(), this.community(s));
  }
  webSocketError(s: Socket) {
    s.close(1011);
    this.webSocketClose(s);
  }
}
export default {
  request: app.request.bind(app),
  fetch(req: Request, env: { ROOMS: DurableObjectNamespace }) {
    const id = roomId(req.url);
    if (id && req.headers.get("Upgrade")?.toLowerCase() === "websocket")
      return env.ROOMS.get(env.ROOMS.idFromName(id)).fetch(req.url, {
        headers: Object.fromEntries(req.headers),
      });
    return app.fetch(req);
  },
};
