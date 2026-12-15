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
export function leave(id: string, peers: Peer[]) {
  broadcast(peers, { type: "leave", id }, id);
}
export function receive(
  peer: Peer,
  peers: Peer[],
  store: Storage,
  bytes: Uint8Array,
  width = 96,
) {
  if (bytes.length > 128) return;
  let a: unknown;
  try {
    a = decode(bytes);
  } catch {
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
  } else if (a.length === 2 && a.every(Number.isInteger)) {
    const [i, b] = a;
    if (i < width * width || i >= width * width * 48 || b < 0 || b > 123)
      return;
    const edit: Edit = [i, b];
    store.save(edit);
    broadcast(peers, { type: "edit", edit });
  }
}
