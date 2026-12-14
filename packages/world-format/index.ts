import type { World } from '../domain/index.ts'

export type WorldManifest = World & { formatVersion: 1; chunkSize: 16; width: 96; depth: 96; height: 48 }
