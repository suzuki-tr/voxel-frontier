import type { World } from '../domain/index.ts'

export interface WorldRepository {
  getWorld(id: string): Promise<World | undefined>
}

export interface RealtimeGateway {
  broadcast(worldId: string, payload: Uint8Array): Promise<void>
}
