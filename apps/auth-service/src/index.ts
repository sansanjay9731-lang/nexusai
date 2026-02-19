import Fastify from 'fastify';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { authRoutes } from './routes.js';

const config = getConfig();
const logger = createLogger('auth-service');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'auth-service');
registerHealthCheck(app, 'auth-service');

app.register(authRoutes, { prefix: '/auth' });

const start = async () => {
  try {
    await app.listen({ port: config.AUTH_SERVICE_PORT, host: '0.0.0.0' });
    logger.info(`Auth service running on port ${config.AUTH_SERVICE_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start auth service');
    process.exit(1);
  }
};

start();
