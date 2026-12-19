import { validEdit } from "../protocol/building.ts";
import {
  commands,
  snapshot,
  canEdit,
  socialResult,
  type Community,
} from "./social.ts";
import { managed, type Command } from "../protocol/social.ts";
import {
  encode,
  decode,
  type Event,
  type Player,
  type Edit,
  type Position,
} from "../protocol/index.ts";
export interface Peer {
  player: Player;
  send: (bytes: Uint8Array) => void;
  update: (p: Player) => void;
}
export interface Storage {
  current?: (i: number) => number | undefined;
  all: () => Edit[];
  save: (edit: Edit) => void;
}
function broadcast(peers: Peer[], event: Event, skip?: string) {
  const bytes = encode(event);
  for (const p of peers) if (p.player.id !== skip) p.send(bytes);
}
export function join(peer: Peer, others: Peer[], store: Storage) {
  if (others.length >= 8) {
    peer.send(encode({ type: "full" }));
    return false;
  }
  peer.send(
    encode({
      type: "hello",
      players: others.map((p) => p.player),
      id: peer.player.id,
      edits: store.all(),
    }),
  );
  broadcast(others, { type: "player", player: peer.player });
  return true;
}
function refresh(c: Community, peers: Peer[]) {
  const state = socialResult(snapshot(c.room).map(c.run));
  state.members = state.members.filter((m) =>
    peers.some((p) => p.player.id === m.id),
  );
  broadcast(peers, { type: "social", state });
}
export function leave(id: string, peers: Peer[], c?: Community) {
  if (c) {
    c.run(["DELETE FROM guests WHERE r=? AND sid=?", c.room, id]);
    refresh(
      c,
      peers.filter((p) => p.player.id !== id),
    );
  }

  broadcast(peers, { type: "leave", id }, id);
}
export function receive(
  peer: Peer,
  peers: Peer[],
  store: Storage,
  bytes: Uint8Array,
  width = 96,
  c?: Community,
) {
  if (bytes.length > 1024) return;
  let a: unknown;
  try {
    a = decode(bytes);
  } catch {
    return;
  }
  if (c && a && typeof a === "object" && !Array.isArray(a)) {
    const ops = commands(c.room, peer.player.id, a as Command);
    if (ops.length) {
      ops.forEach(c.run);
      refresh(c, peers);
    }
    return;
  }
  if (!Array.isArray(a) || !a.every(Number.isFinite)) return;
  if (a.length === 4) {
    const [x, y, z, yaw] = a;
    if (
      x < 0 ||
      x >= width ||
      z < 0 ||
      z >= width ||
      y < 0 ||
      y > 52 ||
      Math.abs(yaw) > 7
    )
      return;
    const player = { id: peer.player.id, pos: a as Position };
    peer.update(player);
    broadcast(peers, { type: "player", player }, player.id);
  } else if ((a.length === 2 || a.length === 3) && a.every(Number.isInteger)) {
    const [i, b] = a;
    if (!validEdit(i, b, width)) return;
    const edit: Edit = [i, b];
    if (
      c &&
      managed(c.room) &&
      !c.run(["SELECT 1 WHERE " + canEdit, c.room, peer.player.id]).length
    ) {
      peer.send(encode({ type: "denied" }));
      return;
    }
    if (a.length === 3 && a[2] === -1 && (b === 4 || b === 6)) {
      if (store.current?.(i)) return;
    } else if (a.length === 3 && store.current?.(i) !== a[2]) {
      if (store.current?.(i) === b && b !== 0) return;
      peer.send(encode({ type: "denied" }));
      return;
    }
    store.save(edit);
    if (b === 0 && [226, 229, 232, 235].includes(a[2]))
      peer.send(encode({ type: "harvest", crop: a[2] }));
    broadcast(peers, { type: "swing", id: peer.player.id }, peer.player.id);
    broadcast(peers, { type: "edit", edit });
  }
}
