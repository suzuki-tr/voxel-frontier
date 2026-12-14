import test from 'node:test'
import assert from 'node:assert/strict'
import app from '../adapters/cloudflare/worker.ts'
import { encode, decode } from '../packages/protocol/index.ts'

test('Worker health', async () => {
  const response = await app.request('/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, protocolVersion: 1 })
})

test('MessagePack round trip', () => {
  const packet = { version: 1, world: '島' }
  assert.deepEqual(decode(encode(packet)), packet)
})
