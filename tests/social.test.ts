import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import assert from "node:assert/strict";
import { schema, type Query } from "../packages/application/social.ts";
import { receive, type Peer } from "../packages/application/room.ts";
import { encode, decode, type Edit } from "../packages/protocol/index.ts";

test("server enforces island ownership and never broadcasts browser keys", () => {
  const db = new DatabaseSync(":memory:");
  schema.forEach((s) => db.exec(s));
  const c = {
    room: "wild1v7" + "b".repeat(20),
    run: ([s, ...p]: Query) => db.prepare(s).all(...p),
  };
  const edits: Edit[] = [],
    events: unknown[] = [];
  const store = { all: () => edits, save: (e: Edit) => edits.push(e) };
  const peers: Peer[] = ["a", "b"].map((id) => ({
    player: { id },
    send: (b) => events.push(decode(b)),
    update: () => {},
  }));
  const post = (who: number, data: unknown) =>
    receive(peers[who], peers, store, encode(data), 192, c);
  const edit = [500000, 23];
  post(1, edit);
  for (const i of [0, 1])
    post(i, {
      action: "profile",
      key: peers[i].player.id.repeat(40),
      name: "user" + i,
      skin: i,
    });
  post(1, { action: "role", id: "b", role: "editor" });
  post(1, { action: "rename", text: "denied" });
  post(1, edit);
  assert.equal(edits.length, 0);
  assert.equal(c.run(["SELECT title FROM islands"])[0].title, "");
  post(0, { action: "role", id: "b", role: "editor" });
  post(1, edit);
  post(0, { action: "role", id: "b", role: "viewer" });
  post(1, edit);
  assert.deepEqual(edits, [edit]);
  for (let i = 0; i < 34; i++) post(1, { action: "chat", text: String(i) });
  assert.equal(c.run(["SELECT * FROM chat"]).length, 30);
  assert.doesNotMatch(JSON.stringify(events), /a{40}|b{40}/);
  db.close();
});
