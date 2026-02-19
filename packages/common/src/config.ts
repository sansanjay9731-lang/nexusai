import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://nexus:nexus_dev@localhost:5432/nexus'),
  DATABASE_HOST: z.string().default('localhost'),
  DATABASE_PORT: z.coerce.number().default(5432),
  DATABASE_USER: z.string().default('nexus'),
  DATABASE_PASSWORD: z.string().default('nexus_dev'),
  DATABASE_NAME: z.string().default('nexus'),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),

  JWT_SECRET: z.string().min(32).default('change-me-in-production-must-be-at-least-32-chars'),
  JWT_EXPIRES_IN: z.string().default('24h'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  ANTHROPIC_API_KEY: z.string().optional(),

  API_GATEWAY_PORT: z.coerce.number().default(3000),
  AUTH_SERVICE_PORT: z.coerce.number().default(3001),
  TENANT_SERVICE_PORT: z.coerce.number().default(3002),
  AI_AGENT_SERVICE_PORT: z.coerce.number().default(3003),
  DEPLOYMENT_SERVICE_PORT: z.coerce.number().default(3004),
  TEMPLATE_SERVICE_PORT: z.coerce.number().default(3005),
  WEB_PORT: z.coerce.number().default(3010),
});

export type EnvConfig = z.infer<typeof envSchema>;

let _config: EnvConfig | null = null;

export function getConfig(): EnvConfig {
  if (!_config) {
    _config = envSchema.parse(process.env);
  }
  return _config;
}

export function resetConfig(): void {
  _config = null;
}
