export { encode, decode } from "@msgpack/msgpack";
export const protocolVersion = 1;

export type Edit = [number, number];
export type Position = [number, number, number, number];
export type Player = { id: string; pos?: Position };
export type Event =
  | { type: "social"; state: import("./social.ts").Social }
  | { type: "swing"; id: string }
  | { type: "denied" }
  | { type: "harvest"; crop: number }
  | { type: "hello"; id: string; players: Player[]; edits: Edit[] }
  | { type: "player"; player: Player }
  | { type: "leave"; id: string }
  | { type: "edit"; edit: Edit }
  | { type: "full" };
export function roomId(url: string) {
  return new URL(url, "http://localhost").pathname.match(
    /^\/ws\/([a-z0-9]{8,32})$/,
  )?.[1];
}
