import { Hono } from 'hono'
import { protocolVersion } from '../../../packages/protocol/index.ts'

const app = new Hono()
app.get('/api/health', c => c.json({ ok: true, protocolVersion }))
export default app
