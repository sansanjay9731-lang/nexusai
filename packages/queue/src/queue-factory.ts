import { Queue, type QueueOptions } from 'bullmq';
import { getRedisConnection } from './connection.js';
import { QUEUE_NAMES } from '@nexus/common';
import type { JobDataMap } from './job-types.js';

const queues = new Map<string, Queue>();

export function createQueue<K extends keyof JobDataMap>(
  name: K,
  opts?: Partial<QueueOptions>,
): Queue<JobDataMap[K]> {
  const existing = queues.get(name);
  if (existing) return existing as unknown as Queue<JobDataMap[K]>;

  const queue = new Queue(name, {
    connection: getRedisConnection(),
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: {
        count: 1000,
        age: 24 * 3600,
      },
      removeOnFail: {
        count: 5000,
        age: 7 * 24 * 3600,
      },
    },
    ...opts,
  });

  queues.set(name, queue);
  return queue as unknown as Queue<JobDataMap[K]>;
}

export function getQueue<K extends keyof JobDataMap>(name: K): Queue<JobDataMap[K]> | undefined {
  return queues.get(name) as unknown as Queue<JobDataMap[K]> | undefined;
}

export async function closeAllQueues(): Promise<void> {
  const closePromises = Array.from(queues.values()).map((q) => q.close());
  await Promise.all(closePromises);
  queues.clear();
}

export { QUEUE_NAMES };
