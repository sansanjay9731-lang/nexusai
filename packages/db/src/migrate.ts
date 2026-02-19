import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_URL || 'postgresql://nexus:nexus_dev@localhost:5432/nexus';
  console.log('Running migrations...');

  const client = postgres(databaseUrl, { max: 1 });
  const db = drizzle(client);

  // Create RLS helper function and enable RLS on tenant-scoped tables
  await client`
    -- Enable RLS function for setting tenant context
    CREATE OR REPLACE FUNCTION set_tenant_context(tenant_id TEXT)
    RETURNS VOID AS $$
    BEGIN
      PERFORM set_config('app.current_tenant_id', tenant_id, true);
    END;
    $$ LANGUAGE plpgsql;
  `;

  await migrate(db, { migrationsFolder: './drizzle' });

  // Apply RLS policies after migration
  const tenantScopedTables = [
    'users',
    'apps',
    'deployments',
    'agent_tasks',
    'api_keys',
    'audit_logs',
  ];

  for (const table of tenantScopedTables) {
    await client`
      ALTER TABLE ${client(table)} ENABLE ROW LEVEL SECURITY;
    `;

    // Drop existing policy if it exists, then create
    await client.unsafe(`
      DROP POLICY IF EXISTS tenant_isolation ON ${table};
      CREATE POLICY tenant_isolation ON ${table}
        USING (tenant_id = current_setting('app.current_tenant_id', true)::text);
    `);

    // Allow platform admins to bypass RLS
    await client.unsafe(`
      DROP POLICY IF EXISTS platform_admin_bypass ON ${table};
      CREATE POLICY platform_admin_bypass ON ${table}
        USING (current_setting('app.is_platform_admin', true)::boolean = true);
    `);
  }

  console.log('Migrations complete.');
  await client.end();
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
