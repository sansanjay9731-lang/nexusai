import { getConfig } from '@nexus/common';
import type { ConnectionOptions } from 'bullmq';

let _connectionOpts: ConnectionOptions | null = null;

export function getRedisConnection(): ConnectionOptions {
  if (!_connectionOpts) {
    const config = getConfig();
    _connectionOpts = {
      host: config.REDIS_HOST,
      port: config.REDIS_PORT,
      maxRetriesPerRequest: null,
    };
  }
  return _connectionOpts;
}
