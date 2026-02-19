import { Worker, type WorkerOptions, type Job } from 'bullmq';
import { getRedisConnection } from './connection.js';
import { createLogger } from '@nexus/common';
import type { JobDataMap } from './job-types.js';

type ProcessorFn<K extends keyof JobDataMap> = (job: Job<JobDataMap[K]>) => Promise<unknown>;

const workers: Worker[] = [];

export function createWorker<K extends keyof JobDataMap>(
  name: K,
  processor: ProcessorFn<K>,
  opts?: Partial<WorkerOptions>,
): Worker {
  const logger = createLogger(`worker:${name}`);

  const worker = new Worker(name, processor as any, {
    connection: getRedisConnection(),
    concurrency: 5,
    limiter: {
      max: 10,
      duration: 1000,
    },
    ...opts,
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id, name: job.name }, 'Job completed');
  });

  worker.on('failed', (job, error) => {
    logger.error({ jobId: job?.id, name: job?.name, error: error.message }, 'Job failed');
  });

  worker.on('error', (error) => {
    logger.error({ error: error.message }, 'Worker error');
  });

  workers.push(worker);
  return worker;
}

export async function closeAllWorkers(): Promise<void> {
  const closePromises = workers.map((w) => w.close());
  await Promise.all(closePromises);
  workers.length = 0;
}
