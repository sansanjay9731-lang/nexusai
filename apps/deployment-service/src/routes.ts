import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb, deployments, apps } from '@nexus/db';
import { authPlugin, tenantContextPlugin } from '@nexus/auth';
import { createQueue, getFlowProducer } from '@nexus/queue';
import {
  generateId,
  sendSuccess,
  NotFoundError,
  ValidationError,
  DEPLOYMENT_STATUS,
  APP_STATUS,
} from '@nexus/common';
import { stopContainer, removeContainer, getContainerLogs } from './container-manager.js';

const deploySchema = z.object({
  appId: z.string(),
});

export async function deploymentRoutes(fastify: FastifyInstance): Promise<void> {
  const db = getDb();

  await fastify.register(authPlugin);
  await fastify.register(tenantContextPlugin);

  // Trigger deployment for an app
  fastify.post('/', async (request, reply) => {
    const body = deploySchema.parse(request.body);
    const tenantId = request.tenantId;

    if (!tenantId) throw new ValidationError('Tenant context is required');

    const app = await db.query.apps.findFirst({
      where: eq(apps.id, body.appId),
    });
    if (!app) throw new NotFoundError('App', body.appId);

    if (!app.generatedPath) {
      throw new ValidationError('App has no generated code. Run generation first.');
    }

    const deploymentId = generateId('deployment');
    const imageName = `nexus/${tenantId}/${body.appId}:latest`;

    await db.insert(deployments).values({
      id: deploymentId,
      tenantId,
      appId: body.appId,
      status: DEPLOYMENT_STATUS.PENDING,
    });

    // Use FlowProducer for build → deploy chain
    const flowProducer = getFlowProducer();
    await flowProducer.add({
      name: 'deploy',
      queueName: 'deployment',
      data: {
        tenantId,
        appId: body.appId,
        deploymentId,
        imageId: '',
        imageName,
      },
      children: [
        {
          name: 'build',
          queueName: 'docker-build',
          data: {
            tenantId,
            appId: body.appId,
            deploymentId,
            generatedPath: app.generatedPath,
            imageName,
          },
        },
      ],
    });

    sendSuccess(reply, { deploymentId, status: 'queued' }, 202);
  });

  // List deployments
  fastify.get('/', async (request, reply) => {
    const tenantId = request.tenantId;
    if (!tenantId) throw new ValidationError('Tenant context is required');

    const result = await db
      .select()
      .from(deployments)
      .where(eq(deployments.tenantId, tenantId));

    sendSuccess(reply, result);
  });

  // Get deployment by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await db.query.deployments.findFirst({
      where: eq(deployments.id, id),
    });
    if (!deployment) throw new NotFoundError('Deployment', id);
    sendSuccess(reply, deployment);
  });

  // Get deployment logs
  fastify.get('/:id/logs', async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await db.query.deployments.findFirst({
      where: eq(deployments.id, id),
    });
    if (!deployment) throw new NotFoundError('Deployment', id);

    if (!deployment.containerId) {
      throw new ValidationError('Deployment has no running container');
    }

    const logs = await getContainerLogs(deployment.containerId);
    sendSuccess(reply, { logs });
  });

  // Stop deployment
  fastify.post('/:id/stop', async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await db.query.deployments.findFirst({
      where: eq(deployments.id, id),
    });
    if (!deployment) throw new NotFoundError('Deployment', id);

    if (deployment.containerId) {
      await stopContainer(deployment.containerId);
    }

    await db
      .update(deployments)
      .set({ status: DEPLOYMENT_STATUS.STOPPED, updatedAt: new Date() })
      .where(eq(deployments.id, id));

    await db
      .update(apps)
      .set({ status: APP_STATUS.STOPPED, updatedAt: new Date() })
      .where(eq(apps.id, deployment.appId));

    sendSuccess(reply, { status: 'stopped' });
  });

  // Remove deployment
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await db.query.deployments.findFirst({
      where: eq(deployments.id, id),
    });
    if (!deployment) throw new NotFoundError('Deployment', id);

    if (deployment.containerId) {
      await removeContainer(deployment.containerId);
    }

    await db.delete(deployments).where(eq(deployments.id, id));
    sendSuccess(reply, { deleted: true });
  });
}
