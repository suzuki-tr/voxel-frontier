import test from "node:test";
import assert from "node:assert/strict";
import { join, receive, type Peer } from "../packages/application/room.ts";
import { encode, decode, type Edit } from "../packages/protocol/index.ts";
test("room limits, validation and replay", () => {
  const edits: Edit[] = [],
    messages: unknown[] = [];
  const peer: Peer = {
    player: { id: "a" },
    send: (b) => messages.push(decode(b)),
    update: () => {},
  };
  const store = { save: (e: Edit) => edits.push(e), all: () => edits };
  assert.equal(join(peer, Array(8).fill(peer), store), false);
  for (const packet of [
    [9216, 3],
    [-1, 1],
    [9216, 117],
    [0, 1],
    [1.5, 1],
  ])
    receive(peer, [peer], store, encode(packet));
  assert.deepEqual(edits, [[9216, 3]]);
  assert.ok(join(peer, [], store));
  assert.deepEqual(messages.at(-1), {
    type: "hello",
    players: [],
    id: "a",
    edits,
  });
});
