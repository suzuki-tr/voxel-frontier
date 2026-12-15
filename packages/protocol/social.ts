export type Role = "owner" | "editor" | "viewer";
export type Member = { id: string; name: string; skin: number; role: Role };
export type Social = {
  title: string;
  members: Member[];
  messages: { seq: number; name: string; body: string }[];
};
export type Command =
  | { action: "profile"; name: string; skin: number; key: string }
  | { action: "chat" | "rename"; text: string }
  | { action: "role"; id: string; role: "viewer" | "editor" };
export const managed = (r: string) => /^(?:flat|wild1)?v7[a-f0-9]{20}$/.test(r);
export const skins = [
  "#15aca1",
  "#f07942",
  "#8770ec",
  "#4589e9",
  "#de5c97",
  "#e9b520",
];
export const roles = { owner: "オーナー", editor: "編集者", viewer: "見学者" };
