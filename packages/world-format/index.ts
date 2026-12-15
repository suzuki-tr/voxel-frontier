import type { World } from "../domain/index.ts";

export type WorldManifest = World & {
  formatVersion: 1;
  chunkSize: 16;
  height: 48;
} & ({ width: 96; depth: 96 } | { width: 192; depth: 192 });
