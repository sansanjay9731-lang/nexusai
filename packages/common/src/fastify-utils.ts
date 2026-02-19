import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from './errors.js';
import { createLogger } from './logger.js';
import type { ApiResponse } from './types.js';

export function sendSuccess<T>(reply: FastifyReply, data: T, statusCode: number = 200): void {
  const response: ApiResponse<T> = { success: true, data };
  reply.status(statusCode).send(response);
}

export function sendError(reply: FastifyReply, error: AppError): void {
  const response: ApiResponse = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      details: error instanceof AppError && 'details' in error ? (error as any).details : undefined,
    },
  };
  reply.status(error.statusCode).send(response);
}

export function registerErrorHandler(fastify: FastifyInstance, serviceName: string): void {
  const logger = createLogger(serviceName);

  fastify.setErrorHandler((error: Error, request: FastifyRequest, reply: FastifyReply) => {
    if (error instanceof AppError) {
      logger.warn(
        { code: error.code, message: error.message, url: request.url },
        'Application error',
      );
      sendError(reply, error);
      return;
    }

    // Fastify validation error
    if ('validation' in error) {
      const appError = new AppError(error.message, 400, 'VALIDATION_ERROR');
      sendError(reply, appError);
      return;
    }

    logger.error({ error: error.message, stack: error.stack, url: request.url }, 'Unhandled error');
    const appError = new AppError('Internal server error', 500, 'INTERNAL_ERROR', false);
    sendError(reply, appError);
  });
}

export function registerHealthCheck(
  fastify: FastifyInstance,
  serviceName: string,
  version: string = '0.1.0',
): void {
  const startTime = Date.now();

  fastify.get('/health', async () => ({
    service: serviceName,
    status: 'healthy',
    version,
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
  }));
}
