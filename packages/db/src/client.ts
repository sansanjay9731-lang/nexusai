import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { getConfig } from '@nexus/common';
import * as schema from './schema/index.js';

let _client: postgres.Sql | null = null;
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

function getPostgresClient(): postgres.Sql {
  if (!_client) {
    const config = getConfig();
    _client = postgres(config.DATABASE_URL, {
      max: 20,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return _client;
}

export function getDb() {
  if (!_db) {
    const client = getPostgresClient();
    _db = drizzle(client, { schema });
  }
  return _db;
}

export type Database = ReturnType<typeof getDb>;

export async function withTenantContext<T>(
  db: Database,
  tenantId: string,
  fn: (db: Database) => Promise<T>,
): Promise<T> {
  // Execute SET LOCAL within a transaction to scope the setting
  // This enables PostgreSQL RLS policies to filter by tenant
  await db.execute(`SET LOCAL app.current_tenant_id = '${tenantId}'`);
  return fn(db);
}

export async function closeDb(): Promise<void> {
  if (_client) {
    await _client.end();
    _client = null;
    _db = null;
  }
}
