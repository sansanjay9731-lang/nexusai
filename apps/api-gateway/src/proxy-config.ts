import { getConfig } from '@nexus/common';

export interface ServiceRoute {
  prefix: string;
  upstream: string;
  rewritePrefix?: string;
}

export function getServiceRoutes(): ServiceRoute[] {
  const config = getConfig();
  const isDocker = process.env.DOCKER_ENV === 'true';

  const host = (service: string, port: number) =>
    isDocker ? `http://${service}:${port}` : `http://localhost:${port}`;

  return [
    {
      prefix: '/api/v1/auth',
      upstream: host('auth-service', config.AUTH_SERVICE_PORT),
      rewritePrefix: '/auth',
    },
    {
      prefix: '/api/v1/tenants',
      upstream: host('tenant-service', config.TENANT_SERVICE_PORT),
      rewritePrefix: '/tenants',
    },
    {
      prefix: '/api/v1/templates',
      upstream: host('template-service', config.TEMPLATE_SERVICE_PORT),
      rewritePrefix: '/templates',
    },
    {
      prefix: '/api/v1/agents',
      upstream: host('ai-agent-service', config.AI_AGENT_SERVICE_PORT),
      rewritePrefix: '/agents',
    },
    {
      prefix: '/api/v1/deployments',
      upstream: host('deployment-service', config.DEPLOYMENT_SERVICE_PORT),
      rewritePrefix: '/deployments',
    },
  ];
}
