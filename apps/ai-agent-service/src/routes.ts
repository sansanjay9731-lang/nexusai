import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import { getDb, apps, agentTasks } from '@nexus/db';
import { authPlugin, tenantContextPlugin } from '@nexus/auth';
import { createQueue } from '@nexus/queue';
import {
  generateId,
  sendSuccess,
  NotFoundError,
  ValidationError,
  APP_STATUS,
  AGENT_TASK_STATUS,
} from '@nexus/common';

const generateAppSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  templateId: z.string().optional(),
  parameters: z.record(z.unknown()).optional(),
});

export async function agentRoutes(fastify: FastifyInstance): Promise<void> {
  const db = getDb();

  await fastify.register(authPlugin);
  await fastify.register(tenantContextPlugin);

  // Trigger app generation
  fastify.post('/generate', async (request, reply) => {
    const body = generateAppSchema.parse(request.body);
    const user = request.user!;
    const tenantId = request.tenantId;

    if (!tenantId) {
      throw new ValidationError('Tenant context is required');
    }

    // Create the app record
    const appId = generateId('app');
    await db.insert(apps).values({
      id: appId,
      tenantId,
      name: body.name,
      description: body.description,
      templateId: body.templateId,
      parameters: body.parameters || {},
      status: APP_STATUS.DRAFT,
      createdBy: user.sub,
    });

    // Create agent task
    const taskId = generateId('task');
    await db.insert(agentTasks).values({
      id: taskId,
      tenantId,
      appId,
      type: 'generation',
      status: AGENT_TASK_STATUS.QUEUED,
      input: { ...body, userId: user.sub },
    });

    // Queue the job
    const queue = createQueue('app-generation');
    await queue.add('generate', {
      tenantId,
      appId,
      templateId: body.templateId || '',
      parameters: body.parameters || {},
      userId: user.sub,
      taskId,
    } as any);

    sendSuccess(reply, { appId, taskId, status: 'queued' }, 202);
  });

  // Get agent task status
  fastify.get('/tasks/:taskId', async (request, reply) => {
    const { taskId } = request.params as { taskId: string };

    const task = await db.query.agentTasks.findFirst({
      where: eq(agentTasks.id, taskId),
    });
    if (!task) {
      throw new NotFoundError('AgentTask', taskId);
    }

    sendSuccess(reply, task);
  });

  // List agent tasks for an app
  fastify.get('/apps/:appId/tasks', async (request, reply) => {
    const { appId } = request.params as { appId: string };

    const tasks = await db
      .select()
      .from(agentTasks)
      .where(eq(agentTasks.appId, appId));

    sendSuccess(reply, tasks);
  });

  // List all apps for tenant
  fastify.get('/apps', async (request, reply) => {
    const tenantId = request.tenantId;
    if (!tenantId) {
      throw new ValidationError('Tenant context is required');
    }

    const result = await db
      .select()
      .from(apps)
      .where(eq(apps.tenantId, tenantId));

    sendSuccess(reply, result);
  });

  // Get app by ID
  fastify.get('/apps/:appId', async (request, reply) => {
    const { appId } = request.params as { appId: string };

    const app = await db.query.apps.findFirst({
      where: eq(apps.id, appId),
    });
    if (!app) {
      throw new NotFoundError('App', appId);
    }

    sendSuccess(reply, app);
  });
}
