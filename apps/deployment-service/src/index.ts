import Fastify from 'fastify';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { deploymentRoutes } from './routes.js';
import { startWorkers } from './workers.js';

const config = getConfig();
const logger = createLogger('deployment-service');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'deployment-service');
registerHealthCheck(app, 'deployment-service');

app.register(deploymentRoutes, { prefix: '/deployments' });

const start = async () => {
  try {
    startWorkers();
    await app.listen({ port: config.DEPLOYMENT_SERVICE_PORT, host: '0.0.0.0' });
    logger.info(`Deployment service running on port ${config.DEPLOYMENT_SERVICE_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start deployment service');
    process.exit(1);
  }
};

start();
