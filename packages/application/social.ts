import { managed, type Command, type Social } from "../protocol/social.ts";
export const schema = [
  "CREATE TABLE IF NOT EXISTS islands(r TEXT PRIMARY KEY,owner TEXT,title TEXT DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS guests(r TEXT,sid TEXT,k TEXT,name TEXT,skin INTEGER,PRIMARY KEY(r,sid))",
  "CREATE TABLE IF NOT EXISTS grants_v7(r TEXT,k TEXT,role TEXT,PRIMARY KEY(r,k))",
  "CREATE TABLE IF NOT EXISTS chat(seq INTEGER PRIMARY KEY AUTOINCREMENT,r TEXT,name TEXT,body TEXT)",
  "CREATE INDEX IF NOT EXISTS chat_room ON chat(r,seq)",
];
export type Query = [string, ...(string | number)[]];
function clean(s: unknown, max: number) {
  return typeof s === "string"
    ? Array.from(
        s.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, "").trim(),
      )
        .slice(0, max)
        .join("")
    : "";
}
export function commands(room: string, id: string, c: Command): Query[] {
  const owner =
    "EXISTS(SELECT 1 FROM islands i JOIN guests g ON g.r=i.r AND g.k=i.owner WHERE i.r=? AND g.sid=?)";
  if (
    c.action === "profile" &&
    typeof c.key === "string" &&
    /^[a-f0-9]{40}$/.test(c.key) &&
    Number.isInteger(c.skin) &&
    c.skin >= 0 &&
    c.skin < 6
  ) {
    return [
      [
        "INSERT OR IGNORE INTO islands(r,owner) VALUES(?,?)",
        room,
        managed(room) ? c.key : "",
      ],
      [
        "INSERT INTO guests VALUES(?,?,?,?,?) ON CONFLICT(r,sid) DO UPDATE SET name=excluded.name,skin=excluded.skin WHERE k=excluded.k",
        room,
        id,
        c.key,
        clean(c.name, 12) || "ゲスト",
        c.skin,
      ],
    ];
  }
  if (c.action === "chat" || c.action === "rename") {
    const text = clean(c.text, c.action === "chat" ? 120 : 20);
    if (!text) return [];
    if (c.action === "rename")
      return [
        [
          "UPDATE islands SET title=? WHERE r=? AND " + owner,
          text,
          room,
          room,
          id,
        ],
      ];
    return [
      [
        "INSERT INTO chat(r,name,body) SELECT r,name,? FROM guests WHERE r=? AND sid=?",
        text,
        room,
        id,
      ],
      [
        "DELETE FROM chat WHERE r=? AND seq NOT IN (SELECT seq FROM chat WHERE r=? ORDER BY seq DESC LIMIT 30)",
        room,
        room,
      ],
    ];
  }
  if (
    c.action === "role" &&
    typeof c.id === "string" &&
    ["editor", "viewer"].includes(c.role)
  )
    return [
      [
        "INSERT OR REPLACE INTO grants_v7 SELECT r,k,? FROM guests WHERE r=? AND sid=? AND " +
          owner,
        c.role,
        room,
        c.id,
        room,
        id,
      ],
    ];
  return [];
}
const members =
  "SELECT g.sid id,g.name,g.skin,CASE WHEN i.owner='' THEN 'editor' WHEN i.owner=g.k THEN 'owner' ELSE coalesce(a.role,'viewer') END role FROM guests g JOIN islands i ON i.r=g.r LEFT JOIN grants_v7 a ON a.r=g.r AND a.k=g.k WHERE g.r=?";
export const canEdit =
  "EXISTS(SELECT 1 FROM (" + members + ") WHERE id=? AND role!='viewer')";
export function snapshot(r: string): Query[] {
  return [
    ["SELECT title FROM islands WHERE r=?", r],
    [members, r],
    ["SELECT seq,name,body FROM chat WHERE r=? ORDER BY seq", r],
  ];
}
export function socialResult(rows: any[][]): Social {
  return {
    title: rows[0][0]?.title || "",
    members: rows[1],
    messages: rows[2],
  };
}
export type Community = { room: string; run: (q: Query) => any[] };
