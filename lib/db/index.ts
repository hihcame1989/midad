import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import * as schema from './schema'

// Cached on globalThis so dev hot reloads reuse one pool instead of leaking connections.
const globalForDb = globalThis as unknown as { pool?: Pool }

export const pool = globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL })

if (!globalForDb.pool) globalForDb.pool = pool

export const db = drizzle(pool, { schema })
