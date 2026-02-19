import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import Handlebars from 'handlebars';
import { getDb, templates } from '@nexus/db';
import { authPlugin } from '@nexus/auth';
import {
  generateId,
  sendSuccess,
  NotFoundError,
  ConflictError,
  ValidationError,
} from '@nexus/common';

const createTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  category: z.string().min(1).max(100),
  promptTemplate: z.string().min(1),
  parameterSchema: z.record(z.unknown()).optional(),
  defaultFiles: z.record(z.string()).optional(),
});

const updateTemplateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  category: z.string().min(1).max(100).optional(),
  promptTemplate: z.string().min(1).optional(),
  parameterSchema: z.record(z.unknown()).optional(),
  defaultFiles: z.record(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const renderSchema = z.object({
  templateId: z.string(),
  parameters: z.record(z.unknown()),
});

export async function templateRoutes(fastify: FastifyInstance): Promise<void> {
  const db = getDb();

  await fastify.register(authPlugin);

  // List all active templates
  fastify.get('/', async (_request, reply) => {
    const result = await db.select().from(templates).where(eq(templates.isActive, true));
    sendSuccess(reply, result);
  });

  // Get template by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const template = await db.query.templates.findFirst({
      where: eq(templates.id, id),
    });
    if (!template) {
      throw new NotFoundError('Template', id);
    }
    sendSuccess(reply, template);
  });

  // Get template by slug
  fastify.get('/slug/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const template = await db.query.templates.findFirst({
      where: eq(templates.slug, slug),
    });
    if (!template) {
      throw new NotFoundError('Template', slug);
    }
    sendSuccess(reply, template);
  });

  // Create template
  fastify.post('/', async (request, reply) => {
    const body = createTemplateSchema.parse(request.body);

    const existing = await db.query.templates.findFirst({
      where: eq(templates.slug, body.slug),
    });
    if (existing) {
      throw new ConflictError(`Template with slug '${body.slug}' already exists`);
    }

    const templateId = generateId('template');

    await db.insert(templates).values({
      id: templateId,
      ...body,
    });

    const template = await db.query.templates.findFirst({
      where: eq(templates.id, templateId),
    });

    sendSuccess(reply, template, 201);
  });

  // Update template
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateTemplateSchema.parse(request.body);

    const existing = await db.query.templates.findFirst({
      where: eq(templates.id, id),
    });
    if (!existing) {
      throw new NotFoundError('Template', id);
    }

    await db
      .update(templates)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(templates.id, id));

    const updated = await db.query.templates.findFirst({
      where: eq(templates.id, id),
    });

    sendSuccess(reply, updated);
  });

  // Delete template
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const existing = await db.query.templates.findFirst({
      where: eq(templates.id, id),
    });
    if (!existing) {
      throw new NotFoundError('Template', id);
    }

    if (existing.isBuiltIn) {
      throw new ValidationError('Cannot delete built-in templates');
    }

    await db.delete(templates).where(eq(templates.id, id));
    sendSuccess(reply, { deleted: true });
  });

  // Render a template prompt with parameters
  fastify.post('/render', async (request, reply) => {
    const body = renderSchema.parse(request.body);

    const template = await db.query.templates.findFirst({
      where: eq(templates.id, body.templateId),
    });
    if (!template) {
      throw new NotFoundError('Template', body.templateId);
    }

    const compiled = Handlebars.compile(template.promptTemplate);
    const rendered = compiled(body.parameters);

    sendSuccess(reply, { prompt: rendered, templateName: template.name });
  });
}
