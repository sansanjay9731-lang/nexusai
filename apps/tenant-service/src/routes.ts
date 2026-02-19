import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb, tenants, users, userRoles, roles } from '@nexus/db';
import { authPlugin, tenantContextPlugin } from '@nexus/auth';
import {
  generateId,
  sendSuccess,
  NotFoundError,
  ConflictError,
  ROLES,
} from '@nexus/common';

const createTenantSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
});

const updateTenantSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  config: z.record(z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

export async function tenantRoutes(fastify: FastifyInstance): Promise<void> {
  const db = getDb();

  await fastify.register(authPlugin);
  await fastify.register(tenantContextPlugin);

  // List tenants (platform admins see all, others see their own)
  fastify.get('/', async (request, reply) => {
    const user = request.user!;
    let result: any[];

    if (user.roles.includes(ROLES.PLATFORM_ADMIN)) {
      result = await db.select().from(tenants);
    } else if (user.tenantId) {
      result = await db.select().from(tenants).where(eq(tenants.id, user.tenantId));
    } else {
      result = [];
    }

    sendSuccess(reply, result);
  });

  // Get tenant by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const tenant = await db.query.tenants.findFirst({
      where: eq(tenants.id, id),
    });
    if (!tenant) {
      throw new NotFoundError('Tenant', id);
    }
    sendSuccess(reply, tenant);
  });

  // Create tenant
  fastify.post('/', async (request, reply) => {
    const body = createTenantSchema.parse(request.body);

    // Check slug uniqueness
    const existing = await db.query.tenants.findFirst({
      where: eq(tenants.slug, body.slug),
    });
    if (existing) {
      throw new ConflictError(`Tenant with slug '${body.slug}' already exists`);
    }

    const tenantId = generateId('tenant');

    await db.insert(tenants).values({
      id: tenantId,
      name: body.name,
      slug: body.slug,
      description: body.description,
    });

    // Assign tenant to the creating user and make them tenant_admin
    const userId = request.user!.sub;
    await db.update(users).set({ tenantId }).where(eq(users.id, userId));

    const tenantAdminRole = await db.query.roles.findFirst({
      where: eq(roles.name, ROLES.TENANT_ADMIN),
    });
    if (tenantAdminRole) {
      await db
        .insert(userRoles)
        .values({ userId, roleId: tenantAdminRole.id })
        .onConflictDoNothing();
    }

    const tenant = await db.query.tenants.findFirst({
      where: eq(tenants.id, tenantId),
    });

    sendSuccess(reply, tenant, 201);
  });

  // Update tenant
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateTenantSchema.parse(request.body);

    const existing = await db.query.tenants.findFirst({
      where: eq(tenants.id, id),
    });
    if (!existing) {
      throw new NotFoundError('Tenant', id);
    }

    await db
      .update(tenants)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(tenants.id, id));

    const updated = await db.query.tenants.findFirst({
      where: eq(tenants.id, id),
    });

    sendSuccess(reply, updated);
  });

  // Delete tenant
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const existing = await db.query.tenants.findFirst({
      where: eq(tenants.id, id),
    });
    if (!existing) {
      throw new NotFoundError('Tenant', id);
    }

    await db.delete(tenants).where(eq(tenants.id, id));
    sendSuccess(reply, { deleted: true });
  });
}
