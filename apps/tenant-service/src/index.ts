import Fastify from 'fastify';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { tenantRoutes } from './routes.js';

const config = getConfig();
const logger = createLogger('tenant-service');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'tenant-service');
registerHealthCheck(app, 'tenant-service');

app.register(tenantRoutes, { prefix: '/tenants' });

const start = async () => {
  try {
    await app.listen({ port: config.TENANT_SERVICE_PORT, host: '0.0.0.0' });
    logger.info(`Tenant service running on port ${config.TENANT_SERVICE_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start tenant service');
    process.exit(1);
  }
};

start();
