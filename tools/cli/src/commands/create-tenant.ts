import { getDb, tenants } from '@nexus/db';
import { generateId } from '@nexus/common';
import { eq } from 'drizzle-orm';

interface CreateTenantOpts {
  name: string;
  slug: string;
  description?: string;
}

export default async function createTenant(opts: CreateTenantOpts): Promise<void> {
  const db = getDb();

  const existing = await db.query.tenants.findFirst({
    where: eq(tenants.slug, opts.slug),
  });

  if (existing) {
    console.error(`Tenant with slug '${opts.slug}' already exists.`);
    process.exit(1);
  }

  const id = generateId('tenant');
  await db.insert(tenants).values({
    id,
    name: opts.name,
    slug: opts.slug,
    description: opts.description,
  });

  console.log(`Tenant created successfully:`);
  console.log(`  ID:   ${id}`);
  console.log(`  Name: ${opts.name}`);
  console.log(`  Slug: ${opts.slug}`);

  process.exit(0);
}
