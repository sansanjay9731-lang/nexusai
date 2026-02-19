import type { Job } from 'bullmq';
import { eq } from 'drizzle-orm';
import { createWorker, createQueue } from '@nexus/queue';
import type { DockerBuildJobData, DeploymentJobData, HealthCheckJobData } from '@nexus/queue';
import { getDb, deployments, apps } from '@nexus/db';
import { createLogger, DEPLOYMENT_STATUS, APP_STATUS, HEALTH_CHECK_INTERVAL_MS } from '@nexus/common';
import { buildImage } from './docker-builder.js';
import {
  allocatePort,
  createAndStartContainer,
  checkContainerHealth,
} from './container-manager.js';

const logger = createLogger('deployment-workers');

export function startWorkers(): void {
  // Docker build worker
  createWorker('docker-build', async (job: Job<DockerBuildJobData>) => {
    const { tenantId, appId, deploymentId, generatedPath, imageName } = job.data;
    const db = getDb();

    logger.info({ jobId: job.id, appId, deploymentId }, 'Building Docker image');

    await db
      .update(deployments)
      .set({ status: DEPLOYMENT_STATUS.BUILDING, updatedAt: new Date() })
      .where(eq(deployments.id, deploymentId));

    const result = await buildImage(generatedPath, imageName);

    await db
      .update(deployments)
      .set({
        imageId: result.imageId,
        buildLogs: result.buildLogs,
        updatedAt: new Date(),
      })
      .where(eq(deployments.id, deploymentId));

    // Queue the deployment
    const deployQueue = createQueue('deployment');
    await deployQueue.add('deploy', {
      tenantId,
      appId,
      deploymentId,
      imageId: result.imageId,
      imageName,
    });

    return result;
  }, { concurrency: 2 });

  // Deployment worker
  createWorker('deployment', async (job: Job<DeploymentJobData>) => {
    const { tenantId, appId, deploymentId, imageName } = job.data;
    const db = getDb();

    logger.info({ jobId: job.id, appId, deploymentId }, 'Deploying container');

    await db
      .update(deployments)
      .set({ status: DEPLOYMENT_STATUS.DEPLOYING, updatedAt: new Date() })
      .where(eq(deployments.id, deploymentId));

    const port = allocatePort();
    const containerName = `nexus-app-${appId.slice(0, 12)}`;

    const info = await createAndStartContainer(imageName, containerName, port);

    await db
      .update(deployments)
      .set({
        status: DEPLOYMENT_STATUS.RUNNING,
        containerId: info.containerId,
        containerName: info.containerName,
        port: info.port,
        url: info.url,
        healthStatus: 'healthy',
        lastHealthCheck: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(deployments.id, deploymentId));

    await db
      .update(apps)
      .set({ status: APP_STATUS.RUNNING, updatedAt: new Date() })
      .where(eq(apps.id, appId));

    // Schedule repeatable health checks
    const healthQueue = createQueue('health-check');
    await healthQueue.add(
      'check',
      {
        tenantId,
        deploymentId,
        containerId: info.containerId,
        containerName: info.containerName,
      },
      {
        repeat: { every: HEALTH_CHECK_INTERVAL_MS },
        jobId: `health-${deploymentId}`,
      },
    );

    return info;
  }, { concurrency: 3 });

  // Health check worker
  createWorker('health-check', async (job: Job<HealthCheckJobData>) => {
    const { deploymentId, containerId } = job.data;
    const db = getDb();

    const status = await checkContainerHealth(containerId);

    await db
      .update(deployments)
      .set({
        healthStatus: status,
        lastHealthCheck: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(deployments.id, deploymentId));

    if (status === 'unhealthy') {
      logger.warn({ deploymentId, containerId }, 'Container unhealthy');
    }
  }, { concurrency: 10 });

  logger.info('Deployment workers started');
}
