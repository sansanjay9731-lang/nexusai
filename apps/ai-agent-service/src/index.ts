import Fastify from 'fastify';
import { getConfig, createLogger, registerErrorHandler, registerHealthCheck } from '@nexus/common';
import { agentRoutes } from './routes.js';
import { startWorkers } from './workers.js';

const config = getConfig();
const logger = createLogger('ai-agent-service');

const app = Fastify({
  logger: false,
});

registerErrorHandler(app, 'ai-agent-service');
registerHealthCheck(app, 'ai-agent-service');

app.register(agentRoutes, { prefix: '/agents' });

const start = async () => {
  try {
    // Start BullMQ workers
    startWorkers();

    await app.listen({ port: config.AI_AGENT_SERVICE_PORT, host: '0.0.0.0' });
    logger.info(`AI Agent service running on port ${config.AI_AGENT_SERVICE_PORT}`);
  } catch (err) {
    logger.fatal(err, 'Failed to start AI agent service');
    process.exit(1);
  }
};

start();
