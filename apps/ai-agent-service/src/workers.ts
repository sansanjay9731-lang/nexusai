import { createWorker } from '@nexus/queue';
import type { Job } from 'bullmq';
import type { AppGenerationJobData, CodeValidationJobData } from '@nexus/queue';
import { createLogger } from '@nexus/common';
import { runGenerationPipeline } from './pipeline.js';

const logger = createLogger('ai-workers');

export function startWorkers(): void {
  // App generation worker
  createWorker('app-generation', async (job: Job<AppGenerationJobData>) => {
    const { tenantId, appId, userId } = job.data;
    logger.info({ jobId: job.id, appId, tenantId }, 'Processing app generation job');

    // The taskId should be stored in job.data or created beforehand
    const taskId = (job.data as any).taskId;
    await runGenerationPipeline(tenantId, appId, taskId);
  }, { concurrency: 2 });

  // Code validation worker (for standalone validation requests)
  createWorker('code-validation', async (job: Job<CodeValidationJobData>) => {
    const { appId, generatedPath, iteration } = job.data;
    logger.info({ jobId: job.id, appId, generatedPath, iteration }, 'Processing validation job');
    // Validation happens inline in the pipeline, but this worker
    // can be used for re-validation requests
  }, { concurrency: 5 });

  logger.info('AI workers started');
}
