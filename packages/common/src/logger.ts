import pino from 'pino';
import { getConfig } from './config.js';

export function createLogger(name: string): pino.Logger {
  const config = getConfig();
  return pino({
    name,
    level: config.LOG_LEVEL,
    transport:
      config.NODE_ENV === 'development'
        ? {
            target: 'pino/file',
            options: { destination: 1 },
          }
        : undefined,
    formatters: {
      level(label) {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}

export const logger = createLogger('nexus');
