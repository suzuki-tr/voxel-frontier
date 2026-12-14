import type { World } from '../domain/index.ts'

export type WorldManifest = World & { formatVersion: 1; chunkSize: 16; height: 256 }
