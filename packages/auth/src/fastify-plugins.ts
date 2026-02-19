import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken } from './jwt.js';
import { UnauthorizedError, ForbiddenError } from '@nexus/common';
import type { JwtPayload, Role } from '@nexus/common';

// Extend Fastify request with auth data
declare module 'fastify' {
  interface FastifyRequest {
    user?: JwtPayload;
    tenantId?: string;
  }
}

export async function authPlugin(fastify: FastifyInstance): Promise<void> {
  fastify.decorateRequest('user', undefined);
  fastify.decorateRequest('tenantId', undefined);

  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    // Skip auth for health check and public routes
    if (request.url === '/health' || request.url.startsWith('/public/')) {
      return;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7);
    const payload = verifyToken(token);

    request.user = payload;
    request.tenantId = payload.tenantId ?? undefined;
  });
}

export async function tenantContextPlugin(fastify: FastifyInstance): Promise<void> {
  fastify.addHook('onRequest', async (request: FastifyRequest) => {
    // Skip for non-authenticated requests
    if (!request.user) return;

    // Allow tenant override via header for platform admins
    const headerTenantId = request.headers['x-tenant-id'] as string | undefined;
    if (headerTenantId && request.user.roles.includes('platform_admin' as Role)) {
      request.tenantId = headerTenantId;
    }
  });
}

export function requireRole(...roles: Role[]) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.user) {
      throw new UnauthorizedError();
    }
    const hasRole = request.user.roles.some((r) => roles.includes(r));
    if (!hasRole) {
      throw new ForbiddenError(`Required roles: ${roles.join(', ')}`);
    }
  };
}
