export const SERVICE_NAMES = {
  API_GATEWAY: 'api-gateway',
  AUTH_SERVICE: 'auth-service',
  TENANT_SERVICE: 'tenant-service',
  AI_AGENT_SERVICE: 'ai-agent-service',
  DEPLOYMENT_SERVICE: 'deployment-service',
  TEMPLATE_SERVICE: 'template-service',
  WEB: 'web',
} as const;

export const QUEUE_NAMES = {
  APP_GENERATION: 'app-generation',
  CODE_VALIDATION: 'code-validation',
  DOCKER_BUILD: 'docker-build',
  DEPLOYMENT: 'deployment',
  HEALTH_CHECK: 'health-check',
  TENANT_SETUP: 'tenant-setup',
  NOTIFICATIONS: 'notifications',
} as const;

export const ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  TENANT_ADMIN: 'tenant_admin',
  TENANT_USER: 'tenant_user',
} as const;

export const PERMISSIONS = {
  TENANTS_CREATE: 'tenants:create',
  TENANTS_READ: 'tenants:read',
  TENANTS_UPDATE: 'tenants:update',
  TENANTS_DELETE: 'tenants:delete',
  APPS_CREATE: 'apps:create',
  APPS_READ: 'apps:read',
  APPS_UPDATE: 'apps:update',
  APPS_DELETE: 'apps:delete',
  DEPLOYMENTS_CREATE: 'deployments:create',
  DEPLOYMENTS_READ: 'deployments:read',
  DEPLOYMENTS_MANAGE: 'deployments:manage',
  TEMPLATES_CREATE: 'templates:create',
  TEMPLATES_READ: 'templates:read',
  TEMPLATES_UPDATE: 'templates:update',
  TEMPLATES_DELETE: 'templates:delete',
  USERS_CREATE: 'users:create',
  USERS_READ: 'users:read',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  AGENT_TASKS_CREATE: 'agent_tasks:create',
  AGENT_TASKS_READ: 'agent_tasks:read',
  API_KEYS_CREATE: 'api_keys:create',
  API_KEYS_READ: 'api_keys:read',
  API_KEYS_DELETE: 'api_keys:delete',
  AUDIT_LOGS_READ: 'audit_logs:read',
} as const;

export const APP_STATUS = {
  DRAFT: 'draft',
  GENERATING: 'generating',
  VALIDATING: 'validating',
  BUILDING: 'building',
  DEPLOYING: 'deploying',
  RUNNING: 'running',
  STOPPED: 'stopped',
  FAILED: 'failed',
} as const;

export const DEPLOYMENT_STATUS = {
  PENDING: 'pending',
  BUILDING: 'building',
  DEPLOYING: 'deploying',
  RUNNING: 'running',
  STOPPED: 'stopped',
  FAILED: 'failed',
} as const;

export const AGENT_TASK_STATUS = {
  QUEUED: 'queued',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export const MAX_FIX_ITERATIONS = 3;
export const HEALTH_CHECK_INTERVAL_MS = 30_000;
export const DEFAULT_CONTAINER_PORT_RANGE = { min: 10000, max: 20000 };
