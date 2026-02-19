import Fastify from 'fastify';
import proxy from '@fastify/http-proxy';
import rateLimit from '@fastify/rate-limit';
import cors from '@fastify/cors';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { getServiceRoutes } from './proxy-config.js';

const config = getConfig();
const logger = createLogger('api-gateway');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'api-gateway');
registerHealthCheck(app, 'api-gateway');

// CORS
app.register(cors, {
  origin: true,
  credentials: true,
});

// Rate limiting
app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

// Register proxies for each service
const routes = getServiceRoutes();
for (const route of routes) {
  app.register(proxy, {
    upstream: route.upstream,
    prefix: route.prefix,
    rewritePrefix: route.rewritePrefix || route.prefix,
    http2: false,
  });
  logger.info(`Proxy: ${route.prefix} → ${route.upstream}`);
}

// Catch-all for unmatched API routes
app.all('/api/*', async (_request, reply) => {
  reply.status(404).send({
    success: false,
    error: { code: 'NOT_FOUND', message: 'API route not found' },
  });
});

const start = async () => {
  try {
    await app.listen({ port: config.API_GATEWAY_PORT, host: '0.0.0.0' });
    logger.info(`API Gateway running on port ${config.API_GATEWAY_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start API gateway');
    process.exit(1);
  }
};

start();
