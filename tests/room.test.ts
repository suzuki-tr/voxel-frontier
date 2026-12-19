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
    [9216, 220],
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
test("conditional undo preserves a collaborator's replacement", () => {
  let current = 219;
  const peer: Peer = { player: { id: "a" }, send: () => {}, update: () => {} };
  const store = {
    current: () => current,
    all: () => [],
    save: ([, b]: Edit) => {
      current = b;
    },
  };
  receive(peer, [peer], store, encode([9216, 0, 124]));
  assert.equal(current, 219);
  receive(peer, [peer], store, encode([9216, 0, 219]));
  assert.equal(current, 0);
});
test("two harvest attempts grant only one basket credit", () => {
  let current = 235;
  const messages: unknown[] = [];
  const peer: Peer = {
    player: { id: "farm" },
    send: (b) => messages.push(decode(b)),
    update: () => {},
  };
  const store = {
    current: () => current,
    all: () => [],
    save: ([, b]: Edit) => {
      current = b;
    },
  };
  for (let j = 0; j < 2; j++)
    receive(peer, [peer], store, encode([9216, 0, 235]));
  assert.deepEqual(
    messages.filter((m) => (m as { type: string }).type === "harvest"),
    [{ type: "harvest", crop: 235 }],
  );
});
