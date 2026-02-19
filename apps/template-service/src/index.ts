import Fastify from 'fastify';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { templateRoutes } from './routes.js';

const config = getConfig();
const logger = createLogger('template-service');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'template-service');
registerHealthCheck(app, 'template-service');

app.register(templateRoutes, { prefix: '/templates' });

const start = async () => {
  try {
    await app.listen({ port: config.TEMPLATE_SERVICE_PORT, host: '0.0.0.0' });
    logger.info(`Template service running on port ${config.TEMPLATE_SERVICE_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start template service');
    process.exit(1);
  }
};

start();
